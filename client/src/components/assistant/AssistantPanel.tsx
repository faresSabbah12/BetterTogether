import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Bot, Info, Send, Sparkles, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/i18n';
import { ask, type AssistantAnswer } from '@/lib/assistant';
import { NAV_ITEMS } from '@/lib/site';
import { cn } from '@/lib/utils';

type Turn = { id: number; question: string; answer: AssistantAnswer };

const FALLBACK_LINKS = ['/journey', '/symptoms', '/management', '/faq'];

export function AssistantPanel({ onClose }: { onClose: () => void }) {
  const { t, list } = useTranslate('assistant');
  const { t: tc } = useTranslate('common');
  const location = useLocation();
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const current = NAV_ITEMS.find((item) => item.to === location.pathname);
  const topic = current?.topic ?? 'default';
  const presets = list<string>(`presets.${topic}`);
  const pageLabel = current ? tc(current.labelKey) : tc('nav.home');

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [turns]);

  // Escape closes; focus stays inside the panel while it is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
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
  }, [onClose]);

  function submit(text: string) {
    const value = text.trim();
    if (!value) return;
    setTurns((previous) => [...previous, { id: Date.now(), question: value, answer: ask(value) }]);
    setQuestion('');
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-title"
      className="fixed inset-0 z-50 flex flex-col bg-card shadow-2xl sm:inset-auto sm:bottom-24 sm:start-6 sm:h-[min(42rem,calc(100vh-8rem))] sm:w-[26rem] sm:rounded-3xl sm:border sm:border-border"
    >
      <div className="flex items-start gap-3 border-b border-border p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft/70 text-primary">
          <Bot aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 grow">
          <div className="flex items-center gap-2">
            <h2 id="assistant-title" className="text-base font-semibold">
              {t('panelTitle')}
            </h2>
            <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[0.65rem] font-medium text-secondary-foreground">
              {t('badge')}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{t('panelSubtitle')}</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label={t('close')} onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>

      <div ref={logRef} className="grow overflow-y-auto p-4">
        <div className="rounded-xl border border-primary/20 bg-brand-soft/30 p-3 text-xs leading-[1.85] text-foreground/80">
          <p className="flex gap-2">
            <Info aria-hidden className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span>{t('identity')}</span>
          </p>
          <p className="mt-2 ps-5.5">{t('demoNotice')}</p>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {t('contextLine', { page: pageLabel })}
        </p>

        <div aria-live="polite" className="mt-4 space-y-4" role="log" aria-label={t('panelTitle')}>
          {turns.length === 0 && <p className="text-sm text-foreground/75">{t('greeting')}</p>}

          {turns.map((turn) => (
            <div key={turn.id} className="space-y-2">
              <p className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-se-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                {turn.question}
              </p>
              <AnswerBubble answer={turn.answer} />
            </div>
          ))}
        </div>

        {presets.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">{t('presetsTitle')}</p>
            <ul className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <li key={preset}>
                  <button
                    type="button"
                    onClick={() => submit(preset)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-start text-xs transition-colors hover:border-primary/40 hover:bg-brand-soft/40"
                  >
                    {preset}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <details className="mt-5 rounded-xl border border-border bg-muted/50 p-3 text-xs">
          <summary className="cursor-pointer font-medium">{t('limits.title')}</summary>
          <ul className="mt-2 space-y-1 ps-4 text-muted-foreground" style={{ listStyle: 'disc' }}>
            {list<string>('limits.items').map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      </div>

      <form
        className="border-t border-border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          submit(question);
        }}
      >
        <div className="flex items-center gap-2">
          <label htmlFor="assistant-input" className="sr-only">
            {t('inputLabel')}
          </label>
          <Input
            id="assistant-input"
            ref={inputRef}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={t('inputPlaceholder')}
            className="h-10"
            autoComplete="off"
          />
          <Button type="submit" size="icon-lg" aria-label={t('send')} disabled={!question.trim()}>
            <Send aria-hidden />
          </Button>
        </div>
        {turns.length > 0 && (
          <button
            type="button"
            onClick={() => setTurns([])}
            className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <Trash2 aria-hidden className="size-3.5" />
            {t('clear')}
          </button>
        )}
      </form>
    </div>
  );
}

function AnswerBubble({ answer }: { answer: AssistantAnswer }) {
  const { t } = useTranslate('assistant');
  const { t: tc } = useTranslate('common');

  const safetyBlock = answer.safety && (
    <div
      className={cn(
        'rounded-2xl border p-3',
        answer.safety === 'urgent' || answer.safety === 'selfHarm' || answer.safety === 'coercion'
          ? 'border-destructive/40 bg-destructive/8'
          : 'border-border bg-muted/60',
      )}
    >
      <p className="mb-1 text-sm font-semibold">{t(`safety.${answer.safety}.title`)}</p>
      <p className="text-sm leading-[1.85]">{t(`safety.${answer.safety}.body`)}</p>
    </div>
  );

  return (
    <div className="space-y-2">
      {safetyBlock}

      {answer.matches.length > 0 ? (
        <div className="w-fit max-w-[92%] space-y-2 rounded-2xl rounded-ss-sm bg-muted px-3.5 py-3">
          <p className="text-sm">{t('answerIntro')}</p>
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
                <ArrowLeft aria-hidden className="size-3" />
                {match.page}
              </Link>
            </div>
          ))}
          <p className="text-[0.7rem] text-muted-foreground">{tc('disclaimer.short')}</p>
        </div>
      ) : (
        !answer.safety && (
          <div className="w-fit max-w-[92%] space-y-2 rounded-2xl rounded-ss-sm bg-muted px-3.5 py-3">
            <p className="text-sm leading-[1.85]">{t('fallback')}</p>
            <p className="text-xs font-medium text-muted-foreground">{t('fallbackLinksLabel')}</p>
            <ul className="flex flex-wrap gap-1.5">
              {FALLBACK_LINKS.map((to) => {
                const item = NAV_ITEMS.find((navItem) => navItem.to === to);
                if (!item) return null;
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-xs hover:border-primary/40"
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
        <p className="text-xs text-muted-foreground">{t('individualCare')}</p>
      )}
    </div>
  );
}
