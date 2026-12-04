import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import {
  ArrowLeft,
  History,
  Info,
  Loader2,
  LogIn,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NoorAvatar } from '@/components/assistant/NoorAvatar';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { toKey, useTranslate } from '@/i18n';
import { chatsApi, isApiConfigured, type ChatSummaryDto } from '@/lib/api';
import { ask, fromSavedTurn, toSavedTurn, type AssistantAnswer } from '@/lib/assistant';
import { NOOR_GUEST_QUESTIONS, NOOR_GUEST_STORAGE_KEY, type NoorState } from '@/lib/noor';
import { noorProfile } from '@/lib/profile';
import { NAV_ITEMS } from '@/lib/site';
import { listen, speak, stopSpeaking, voiceInputSupported } from '@/lib/speech';
import { cn } from '@/lib/utils';

type Turn = { id: number; question: string; answer: AssistantAnswer };

const FALLBACK_LINKS = ['/journey', '/symptoms', '/management', '/faq'];

/** How many past question/answer pairs Noor is shown, so she knows the conversation so far. */
const HISTORY_TURNS = 12;

const DAY = 24 * 60 * 60 * 1000;

/** Today / last 7 days / last 30 days, newest first; empty groups are left out. */
function groupChats(chats: ChatSummaryDto[], now = new Date()) {
  const today = new Date(now).setHours(0, 0, 0, 0);
  const groups: [string, ChatSummaryDto[]][] = [
    ['HISTORY_TODAY', []],
    ['HISTORY_WEEK', []],
    ['HISTORY_MONTH', []],
  ];
  for (const chat of chats) {
    const time = Date.parse(chat.updatedAt);
    groups[time >= today ? 0 : time >= today - 6 * DAY ? 1 : 2][1].push(chat);
  }
  return groups.filter(([, list]) => list.length > 0);
}

/** The history list sits beside the chat on wide screens, and over it on phones. */
const isWide = () =>
  typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches;

/**
 * Which face Noor wears, derived from what is already happening — there is no
 * separate avatar state to keep in sync. Order matters: what she is doing right
 * now outranks how the last answer turned out.
 */
function noorState({
  listening,
  speaking,
  pending,
  failed,
  turns,
}: {
  listening: boolean;
  speaking: boolean;
  pending: string | null;
  failed: string | null;
  turns: Turn[];
}): NoorState {
  if (listening) return 'listening';
  if (pending) return 'thinking';
  if (speaking) return 'speaking';
  if (failed) return 'attention';
  return turns[turns.length - 1]?.answer.safety ? 'attention' : 'idle';
}

export function AssistantPanel({
  autoVoice = false,
  onClose,
}: {
  /** Opened by voice (the home hero): start listening as soon as we mount. */
  autoVoice?: boolean;
  onClose: () => void;
}) {
  const { t, list, lang } = useTranslate('assistant');
  const { t: tc } = useTranslate();
  const { t: ta } = useTranslate('auth');
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  // Guests get a short preview, counted on this browser. Past it the input gives way
  // to a sign-in card; signing in keeps the panel, and the conversation, as it is.
  const [guestAsked, setGuestAsked] = useLocalStorage(NOOR_GUEST_STORAGE_KEY, 0);
  const guest = isLoaded && !isSignedIn;
  const guestLeft = Math.max(0, NOOR_GUEST_QUESTIONS - guestAsked);
  const gated = guest && guestLeft === 0;
  const [authOpen, setAuthOpen] = useState(false);
  // Closes by itself the moment sign-in succeeds.
  const authShown = authOpen && guest;
  const location = useLocation();
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  /** The question being answered right now; also the guard against double submits. */
  const [pending, setPending] = useState<string | null>(null);
  /** The question whose answer failed, kept so it can be retried. */
  const [failed, setFailed] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  /** True while the browser is actually reading an answer aloud. */
  const [speaking, setSpeaking] = useState(false);
  /** Set when the microphone never opened — denied, or no device. */
  const [voiceError, setVoiceError] = useState(false);
  const [micSupported] = useState(voiceInputSupported);
  /** Playing the exit animation; `onClose` runs when it ends. */
  const [closing, setClosing] = useState(false);
  const requestClose = useCallback(() => setClosing(true), []);
  /** The caller's saved chats; null while loading. */
  const [chats, setChats] = useState<ChatSummaryDto[] | null>(null);
  const [chatsFailed, setChatsFailed] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(() => isApiConfigured && isWide());
  const showHistory = historyOpen && isSignedIn;
  /** The saved chat on screen, for highlighting it in the list. */
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  /**
   * Saves run one after another on this chain, which resolves to the chat's id. So a
   * second question asked before the first save returns appends instead of starting
   * a duplicate chat. `chatGeneration` bumps on "new chat" or opening another chat, so
   * a late save of the old chat never takes over the screen.
   */
  const saveChainRef = useRef<Promise<string | null>>(Promise.resolve(null));
  const chatGenerationRef = useRef(0);
  const cancelListenRef = useRef<(() => void) | null>(null);
  const submitRef = useRef<(text: string, aloud?: boolean) => void>(() => {});
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const current = NAV_ITEMS.find((item) => item.to === location.pathname);
  const topic = current?.topic ?? 'default';
  const presets = list<string>(toKey('PRESETS', topic));
  const pageLabel = current ? tc(current.labelKey) : tc('NAV_HOME');
  const state = noorState({ listening, speaking, pending, failed, turns });
  const profile = noorProfile(user);
  // The name is only ever used here, in the browser: it is never sent to the model.
  const firstName = user?.firstName?.trim();
  const greeting = firstName
    ? t(profile.gender === 'male' ? 'GREETING_NAMED_MALE' : 'GREETING_NAMED_FEMALE', {
        name: firstName,
      })
    : t('GREETING');

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isApiConfigured || !isSignedIn) return;
    let live = true;
    getToken()
      .then((token) => chatsApi(token).list())
      .then(
        (list) => live && setChats(list),
        () => live && setChatsFailed(true),
      );
    return () => {
      live = false;
    };
  }, [getToken, isSignedIn]);

  /** Saves one turn in the background. The chat keeps working if saving fails. */
  function saveTurn(question: string, answer: AssistantAnswer) {
    if (!isApiConfigured || !isSignedIn) return;
    const turn = toSavedTurn(question, answer);
    const generation = chatGenerationRef.current;
    saveChainRef.current = saveChainRef.current.then(async (id) => {
      try {
        const api = chatsApi(await getToken());
        const now = new Date().toISOString();
        if (id) {
          await api.append(id, turn);
          setChats((list) => {
            const chat = list?.find((item) => item.id === id);
            return chat && list
              ? [{ ...chat, updatedAt: now }, ...list.filter((item) => item !== chat)]
              : list;
          });
          return id;
        }
        const chat = await api.create(turn);
        setChats((list) => [chat, ...(list ?? [])]);
        if (generation === chatGenerationRef.current) setActiveChatId(chat.id);
        return generation === chatGenerationRef.current ? chat.id : null;
      } catch {
        return id;
      }
    });
  }

  /** Points the save chain at another chat (or none), dropping any late save of the old one. */
  function switchChat(id: string | null) {
    chatGenerationRef.current += 1;
    saveChainRef.current = Promise.resolve(id);
    setActiveChatId(id);
    setFailed(null);
    hush();
  }

  function newChat() {
    switchChat(null);
    setTurns([]);
    if (!isWide()) setHistoryOpen(false);
    inputRef.current?.focus();
  }

  async function openChat(id: string) {
    if (pending) return;
    try {
      const chat = await chatsApi(await getToken()).get(id);
      switchChat(chat.id);
      setTurns(chat.turns.map((turn, index) => ({ id: index, ...fromSavedTurn(turn) })));
      if (!isWide()) setHistoryOpen(false);
    } catch {
      setChatsFailed(true);
    }
  }

  async function deleteChat(id: string) {
    try {
      await chatsApi(await getToken()).remove(id);
      setChats((list) => list?.filter((chat) => chat.id !== id) ?? list);
      if (id === activeChatId) newChat();
    } catch {
      setChatsFailed(true);
    }
  }

  async function deleteAllChats() {
    if (!window.confirm(t('HISTORY_DELETE_ALL_CONFIRM'))) return;
    try {
      await chatsApi(await getToken()).clear();
      setChats([]);
      newChat();
    } catch {
      setChatsFailed(true);
    }
  }

  // Follow the conversation as it grows — but not on open, where scrolling to
  // the bottom would skip straight past Noor to the empty end of the panel.
  useEffect(() => {
    if (!turns.length && !pending && !failed) return;
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns, pending, failed]);

  // Escape closes; focus stays inside the panel while it is open. The sign-in
  // dialog, when it is up, handles both itself.
  useEffect(() => {
    if (authShown) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose();
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [requestClose, authShown]);

  /** What Noor says out loud — the model's reply, or the same text the panel shows. */
  function spokenAnswer(answer: AssistantAnswer) {
    if (answer.safety) return t(toKey('SAFETY', answer.safety, 'BODY'));
    if (answer.text) return answer.text;
    if (answer.matches.length) return `${t('ANSWER_INTRO')} ${answer.matches[0].text}`;
    return t('FALLBACK');
  }

  /** Silence Noor. `stopSpeaking` detaches the callbacks, so clear the flag here. */
  function hush() {
    stopSpeaking();
    setSpeaking(false);
  }

  async function submit(text: string, aloud = false) {
    const value = text.trim();
    if (!value || pending || gated) return;

    hush();
    setQuestion('');
    setFailed(null);
    setVoiceError(false);
    setPending(value);
    try {
      // Only turns the model actually answered: a safety or offline-search turn was never its words.
      const history = turns
        .filter((turn) => turn.answer.text)
        .slice(-HISTORY_TURNS)
        .flatMap((turn) => [
          { role: 'user' as const, content: turn.question },
          { role: 'assistant' as const, content: turn.answer.text! },
        ]);
      const token = isSignedIn ? await getToken() : null;
      const answer = await ask(value, token, history, profile);
      setTurns((previous) => [...previous, { id: Date.now(), question: value, answer }]);
      if (guest) setGuestAsked((n) => n + 1);
      else saveTurn(value, answer);
      if (aloud) {
        speak(
          spokenAnswer(answer),
          lang,
          token,
          () => setSpeaking(true),
          () => setSpeaking(false),
        );
      }
    } catch {
      // Never surface the underlying error to the visitor — offer the retry instead.
      setFailed(value);
    } finally {
      setPending(null);
    }
  }

  // Kept current so the speech callback below always reaches the latest `submit`.
  useEffect(() => {
    submitRef.current = submit;
  });

  const startListening = useCallback(() => {
    stopSpeaking();
    // The microphone going live is the only proof it was allowed: if `onEnd`
    // arrives without it, the visitor was never heard and should be told so.
    // Clearing the other flags there too keeps this function free of
    // synchronous state updates, so the auto-start effect below is safe.
    let live = false;
    cancelListenRef.current = listen(lang, {
      onStart: () => {
        live = true;
        setListening(true);
        setSpeaking(false);
        setVoiceError(false);
      },
      onResult: (transcript) => submitRef.current(transcript, true),
      onEnd: () => {
        setListening(false);
        if (!live) setVoiceError(true);
      },
    });
  }, [lang]);

  /**
   * The microphone button's five states. Each one names itself out loud, so the
   * button is never a mystery icon whose meaning depends on an animation.
   */
  const mic = pending
    ? ({
        Icon: Loader2,
        label: t('VOICE_PROCESSING'),
        variant: 'outline',
        animate: 'animate-spin',
        onClick: () => {},
      } as const)
    : listening
      ? ({
          Icon: Square,
          label: t('VOICE_STOP'),
          variant: 'default',
          animate: 'animate-pulse',
          onClick: () => cancelListenRef.current?.(),
        } as const)
      : speaking
        ? ({
            Icon: VolumeX,
            label: t('VOICE_STOP_SPEAKING'),
            variant: 'default',
            animate: '',
            onClick: hush,
          } as const)
        : ({
            Icon: voiceError ? MicOff : Mic,
            label: t('VOICE_START'),
            variant: voiceError ? 'destructive' : 'outline',
            animate: '',
            onClick: startListening,
          } as const);

  // Opened by voice? Start listening. Leaving always stops the mic and the voice.
  useEffect(() => {
    if (autoVoice && voiceInputSupported()) startListening();
    return () => {
      cancelListenRef.current?.();
      stopSpeaking();
    };
  }, [autoVoice, startListening]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-title"
      // Grows out of the launcher's corner (bottom-start) and sinks back into it.
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'fixed inset-0 z-50 flex origin-bottom-left flex-col overflow-hidden bg-card shadow-2xl sm:inset-auto sm:bottom-24 sm:start-6 sm:h-[min(42rem,calc(100dvh-8rem))] sm:w-[26rem] sm:rounded-3xl sm:border sm:border-border rtl:origin-bottom-right',
        showHistory && 'sm:w-[min(44rem,calc(100vw-3rem))]',
        closing ? 'animate-panel-out' : 'animate-panel-in',
      )}
    >
      <div className="flex items-center gap-3 border-b border-border bg-[linear-gradient(120deg,color-mix(in_oklch,var(--sage)_30%,var(--card)),color-mix(in_oklch,var(--lavender)_28%,var(--card)))] p-4">
        <NoorAvatar state={state} className="rounded-full shadow-sm ring-2 ring-card" />
        <div className="min-w-0 grow">
          <div className="flex items-center gap-2">
            <h2 id="assistant-title" className="text-base font-semibold">
              {t('PANEL_TITLE')}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">{t('PANEL_SUBTITLE')}</p>
        </div>
        {isApiConfigured && isSignedIn && (
          <Button
            variant="ghost"
            size="icon-sm"
            className={cn(
              'rounded-full hover:bg-card/70',
              showHistory && 'bg-card/70 text-primary',
            )}
            aria-label={t('HISTORY_TOGGLE')}
            aria-expanded={showHistory}
            aria-controls="assistant-history"
            onClick={() => setHistoryOpen((open) => !open)}
          >
            <History aria-hidden />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full hover:bg-card/70"
          aria-label={t('CLOSE')}
          onClick={requestClose}
        >
          <X aria-hidden />
        </Button>
      </div>

      <div className="relative flex min-h-0 grow">
        {showHistory && (
          <nav
            id="assistant-history"
            aria-label={t('HISTORY_TOGGLE')}
            className="absolute inset-0 z-10 flex flex-col overflow-y-auto bg-card p-3 sm:static sm:w-64 sm:shrink-0 sm:border-e sm:border-border sm:bg-muted/30"
          >
            <Button variant="outline" size="sm" className="mb-3 justify-start" onClick={newChat}>
              <SquarePen aria-hidden />
              {t('NEW_CHAT')}
            </Button>

            {chatsFailed && (
              <p className="mb-2 px-2 text-xs text-muted-foreground">{t('HISTORY_LOAD_ERROR')}</p>
            )}
            {chats === null ? (
              !chatsFailed && (
                <Loader2
                  aria-hidden
                  className="mx-auto mt-2 size-4 animate-spin text-muted-foreground"
                />
              )
            ) : chats.length === 0 ? (
              <p className="px-2 text-xs text-muted-foreground">{t('HISTORY_EMPTY')}</p>
            ) : (
              groupChats(chats).map(([key, list]) => (
                <div key={key} className="mb-3">
                  <h3 className="mb-1 px-2 text-[0.7rem] font-semibold text-muted-foreground">
                    {t(key)}
                  </h3>
                  <ul className="space-y-0.5">
                    {list.map((chat) => (
                      <li key={chat.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openChat(chat.id)}
                          disabled={Boolean(pending)}
                          aria-current={chat.id === activeChatId ? 'true' : undefined}
                          className={cn(
                            'min-w-0 grow truncate rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-brand-soft/50 hover:text-primary disabled:pointer-events-none disabled:opacity-50',
                            chat.id === activeChatId && 'bg-brand-soft/60 font-medium text-primary',
                          )}
                        >
                          {chat.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteChat(chat.id)}
                          aria-label={t('HISTORY_DELETE', { title: chat.title })}
                          className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <Trash2 aria-hidden className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}

            <div className="mt-auto space-y-2 px-2 pt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
              <p>{t('HISTORY_RETENTION')}</p>
              {Boolean(chats?.length) && (
                <button
                  type="button"
                  onClick={deleteAllChats}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-destructive"
                >
                  <Trash2 aria-hidden className="size-3" />
                  {t('HISTORY_DELETE_ALL')}
                </button>
              )}
            </div>
          </nav>
        )}

        <div className="flex min-w-0 grow flex-col">
          <div ref={logRef} className="grow overflow-y-auto p-4">
            {/* Before the first question Noor herself opens the panel — she is the
            identity, so she comes before the words about her. She disappears
            as soon as there is a conversation to make room for. */}
            {turns.length === 0 && !pending && !failed && (
              <div className="animate-fade-up mb-4 flex flex-col items-center text-center">
                <NoorAvatar state={state} size="xl" className="aspect-square max-w-40" />
                <p className="mt-3 text-sm leading-[1.85] text-foreground/75">{greeting}</p>
              </div>
            )}

            <div className="rounded-xl border border-primary/20 bg-brand-soft/30 p-3 text-xs leading-[1.85] text-foreground/80">
              <p className="flex gap-2">
                <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>{t('IDENTITY')}</span>
              </p>
              <p className="mt-2 ps-5.5">{t('DEMO_NOTICE')}</p>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              {t('CONTEXT_LINE', { page: pageLabel })}
            </p>

            <div
              aria-live="polite"
              className="mt-4 space-y-4"
              role="log"
              aria-label={t('PANEL_TITLE')}
            >
              {turns.map((turn) => (
                <div key={turn.id} className="space-y-2">
                  <UserBubble>{turn.question}</UserBubble>
                  <AnswerBubble answer={turn.answer} />
                </div>
              ))}

              {pending && (
                <div className="space-y-2">
                  <UserBubble>{pending}</UserBubble>
                  <div className="flex animate-message-in items-center gap-2.5">
                    <NoorAvatar
                      state="thinking"
                      size="sm"
                      className="rounded-full ring-2 ring-card"
                    />
                    <TypingIndicator label={t('THINKING')} />
                  </div>
                </div>
              )}

              {failed && (
                <div className="space-y-2">
                  <UserBubble>{failed}</UserBubble>
                  <div className="flex animate-message-in items-start gap-2.5">
                    <NoorAvatar
                      state="attention"
                      size="sm"
                      className="mt-0.5 rounded-full ring-2 ring-card"
                    />
                    <div className="w-fit max-w-[92%] rounded-2xl rounded-ss-md border border-border/70 bg-muted px-4 py-3">
                      <p className="text-sm leading-[1.85]">{t('ERROR')}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => submit(failed)}
                      >
                        <RotateCcw aria-hidden />
                        {t('RETRY')}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* What Noor is doing, in words. Her animation says the same thing, but
              it is cancelled under reduced motion and invisible to a screen reader. */}
              {listening && (
                <p className="flex items-center gap-2 text-xs font-medium text-primary">
                  <Mic aria-hidden className="size-3.5 animate-pulse" />
                  {t('VOICE_LISTENING')}
                </p>
              )}

              {speaking && (
                <p className="flex items-center gap-2 text-xs font-medium text-primary">
                  <Volume2 aria-hidden className="size-3.5" />
                  {t('VOICE_SPEAKING')}
                </p>
              )}

              {voiceError && <p className="text-xs text-muted-foreground">{t('VOICE_ERROR')}</p>}
            </div>

            {presets.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-medium text-muted-foreground">
                  {t('PRESETS_TITLE')}
                </p>
                <ul className="flex flex-wrap gap-1.5">
                  {presets.map((preset) => (
                    <li key={preset}>
                      <button
                        type="button"
                        onClick={() => submit(preset)}
                        disabled={Boolean(pending) || gated}
                        className="rounded-full border border-border bg-card px-3 py-1.5 text-start text-xs shadow-xs transition-[translate,border-color,background-color,color] duration-200 hover:-translate-y-px hover:border-primary/35 hover:bg-brand-soft/50 hover:text-primary active:translate-y-0 disabled:pointer-events-none disabled:opacity-50"
                      >
                        {preset}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <details className="mt-5 rounded-xl border border-border bg-muted/50 p-3 text-xs">
              <summary className="cursor-pointer font-medium transition-colors hover:text-primary">
                {t('LIMITS_TITLE')}
              </summary>
              <ul
                className="mt-2 space-y-1 ps-4 text-muted-foreground"
                style={{ listStyle: 'disc' }}
              >
                {list<string>('LIMITS_ITEMS').map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          </div>

          {gated ? (
            // The preview is used up: the input gives way to one clear next step. The
            // conversation above stays, and continues here once they are signed in.
            <div className="animate-message-in border-t border-border bg-[linear-gradient(120deg,color-mix(in_oklch,var(--sage)_25%,var(--card)),color-mix(in_oklch,var(--lavender)_22%,var(--card)))] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-start gap-3">
                <NoorAvatar size="md" className="rounded-full shadow-sm ring-2 ring-card" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{t('GUEST_GATE_TITLE')}</p>
                  <p className="mt-1 text-xs leading-[1.8] text-foreground/75">
                    {t('GUEST_GATE_BODY')}
                  </p>
                </div>
              </div>
              <Button className="mt-3 h-10 w-full rounded-full" onClick={() => setAuthOpen(true)}>
                <LogIn aria-hidden className="rtl:-scale-x-100" />
                {t('GUEST_GATE_CTA')}
              </Button>
            </div>
          ) : (
            <form
              className="border-t border-border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
              onSubmit={(event) => {
                event.preventDefault();
                submit(question);
              }}
            >
              {guest && (
                <p className="mb-2 flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
                  <span aria-live="polite">{t('GUEST_LEFT', { count: guestLeft })}</span>
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="shrink-0 font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t('GUEST_SIGN_IN')}
                  </button>
                </p>
              )}
              <div className="flex items-center gap-2">
                <label htmlFor="assistant-input" className="sr-only">
                  {t('INPUT_LABEL')}
                </label>
                <Input
                  id="assistant-input"
                  ref={inputRef}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder={t('INPUT_PLACEHOLDER')}
                  className="h-10 rounded-full px-4"
                  autoComplete="off"
                />
                {micSupported && (
                  <Button
                    type="button"
                    size="icon-lg"
                    variant={mic.variant}
                    aria-label={mic.label}
                    aria-pressed={Boolean(pending || listening || speaking)}
                    // No repeat presses while an answer is in flight; stopping the
                    // microphone or Noor's voice stays available at every other point.
                    disabled={Boolean(pending)}
                    onClick={mic.onClick}
                  >
                    <mic.Icon aria-hidden className={mic.animate} />
                  </Button>
                )}
                <Button
                  type="submit"
                  size="icon-lg"
                  className="rounded-full"
                  aria-label={pending ? t('SENDING') : t('SEND')}
                  disabled={!question.trim() || Boolean(pending)}
                >
                  <Send aria-hidden />
                </Button>
              </div>
              {turns.length > 0 && (
                <button
                  type="button"
                  onClick={newChat}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-md px-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  <SquarePen aria-hidden className="size-3.5" />
                  {t('NEW_CHAT')}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
      <AuthDialog open={authShown} reason={ta('REASON_NOOR')} onClose={() => setAuthOpen(false)} />
    </div>
  );
}

function UserBubble({ children }: { children: string }) {
  return (
    <p className="ms-auto w-fit max-w-[85%] animate-message-in rounded-2xl rounded-se-md bg-primary px-4 py-2.5 text-sm text-primary-foreground shadow-xs">
      {children}
    </p>
  );
}

/** Three dots for sighted visitors, a sentence for screen readers. */
function TypingIndicator({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-2xl rounded-ss-md border border-border/70 bg-muted px-4 py-3.5">
      <span className="sr-only">{label}</span>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden
          className="size-1.5 animate-noor-typing rounded-full bg-primary/70"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

function AnswerBubble({ answer }: { answer: AssistantAnswer }) {
  const { t } = useTranslate('assistant');
  const { t: tc } = useTranslate();

  const safetyBlock = answer.safety && (
    <div
      className={cn(
        'rounded-2xl border p-3',
        answer.safety === 'urgent' || answer.safety === 'selfHarm' || answer.safety === 'coercion'
          ? 'border-destructive/40 bg-destructive/8'
          : 'border-border bg-muted/60',
      )}
    >
      <p className="mb-1 text-sm font-semibold">{t(toKey('SAFETY', answer.safety, 'TITLE'))}</p>
      <p className="text-sm leading-[1.85]">{t(toKey('SAFETY', answer.safety, 'BODY'))}</p>
    </div>
  );

  // Her small portrait sits beside every reply, so the column reads as hers.
  return (
    <div className="flex animate-message-in items-start gap-2.5">
      <NoorAvatar
        state={answer.safety ? 'attention' : 'idle'}
        size="sm"
        className="mt-0.5 rounded-full ring-2 ring-card"
      />
      <div className="min-w-0 grow space-y-2">
        {safetyBlock}

        {answer.text ? (
          <div className="w-fit max-w-[92%] space-y-2 rounded-2xl rounded-ss-md border border-border/70 bg-muted px-4 py-3">
            <p className="whitespace-pre-line text-sm leading-[1.85]">{answer.text}</p>
            {answer.matches.length > 0 && (
              <>
                <p className="text-xs font-medium text-muted-foreground">{t('SOURCES_LABEL')}</p>
                <ul className="flex flex-wrap gap-1.5">
                  {answer.matches.map((match) => (
                    <li key={match.id}>
                      <Link
                        to={match.to}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        <Sparkles aria-hidden className="size-3 text-primary" />
                        {match.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="text-[0.7rem] text-muted-foreground">{tc('DISCLAIMER_SHORT')}</p>
          </div>
        ) : answer.matches.length > 0 ? (
          <div className="w-fit max-w-[92%] space-y-2 rounded-2xl rounded-ss-md border border-border/70 bg-muted px-4 py-3">
            <p className="text-sm">{t('ANSWER_INTRO')}</p>
            {answer.matches.map((match) => (
              <div key={match.id} className="rounded-xl border border-border bg-card p-3">
                <p className="text-sm font-semibold">{match.title}</p>
                <p className="mt-1 line-clamp-4 text-xs leading-[1.8] text-foreground/75">
                  {match.text}
                </p>
                <Link
                  to={match.to}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
                >
                  <ArrowLeft aria-hidden className="size-3 ltr:-scale-x-100" />
                  {match.page}
                </Link>
              </div>
            ))}
            <p className="text-[0.7rem] text-muted-foreground">{tc('DISCLAIMER_SHORT')}</p>
          </div>
        ) : (
          !answer.safety && (
            <div className="w-fit max-w-[92%] space-y-2 rounded-2xl rounded-ss-md border border-border/70 bg-muted px-4 py-3">
              <p className="text-sm leading-[1.85]">{t('FALLBACK')}</p>
              <p className="text-xs font-medium text-muted-foreground">
                {t('FALLBACK_LINKS_LABEL')}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {FALLBACK_LINKS.map((to) => {
                  const item = NAV_ITEMS.find((navItem) => navItem.to === to);
                  if (!item) return null;
                  return (
                    <li key={to}>
                      <Link
                        to={to}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        <Sparkles aria-hidden className="size-3 text-primary" />
                        {tc(item.labelKey)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )
        )}

        {answer.safety && answer.matches.length === 0 && (
          <p className="text-xs text-muted-foreground">{t('INDIVIDUAL_CARE')}</p>
        )}
      </div>
    </div>
  );
}
