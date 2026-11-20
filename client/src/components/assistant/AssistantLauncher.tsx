import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { X } from 'lucide-react';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { NoorAvatar } from '@/components/assistant/NoorAvatar';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useTranslate } from '@/i18n';
import { NOOR_HINT_STORAGE_KEY, NOOR_OPEN_EVENT } from '@/lib/noor';

/**
 * Noor's floating launcher, present on every page. Unobtrusive on desktop,
 * thumb-reachable on mobile, and hidden when printing.
 *
 * `showHint` offers the one-line "need help?" prompt. Once the visitor dismisses
 * it — or opens Noor — it stays gone on this browser, and so does the slow
 * ripple that invites a first click: returning visitors get a still launcher.
 *
 * Talking with Noor needs an account. `open` means "the visitor wants Noor":
 * signed in, that is the panel; signed out, the sign-in dialog — and the moment
 * they sign in, the dialog gives way to the panel they asked for.
 */
export function AssistantLauncher({ showHint = true }: { showHint?: boolean }) {
  const { t } = useTranslate('assistant');
  const { t: ta } = useTranslate('auth');
  const { isLoaded, isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  /** Set when the panel was opened by voice, so it starts listening on mount. */
  const [withVoice, setWithVoice] = useState(false);
  const [hintDismissed, setHintDismissed] = useLocalStorage(NOOR_HINT_STORAGE_KEY, false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Return focus to the launcher after the panel closes.
  useEffect(() => {
    if (!open) triggerRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Anything on the page can open Noor — see `openNoor` in `lib/noor.ts`.
  useEffect(() => {
    const onOpen = (event: Event) => {
      setWithVoice(Boolean((event as CustomEvent<{ voice?: boolean }>).detail?.voice));
      setOpen(true);
      setHintDismissed(true);
    };
    window.addEventListener(NOOR_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(NOOR_OPEN_EVENT, onOpen);
  }, [setHintDismissed]);

  const hintVisible = showHint && !hintDismissed && !open;

  return (
    <>
      <div className="no-print fixed bottom-5 start-5 z-40 flex animate-fade-up flex-col items-start gap-2 [animation-delay:400ms]">
        {hintVisible && (
          <div className="flex max-w-60 animate-message-in items-center gap-1.5 rounded-2xl rounded-es-sm border border-border bg-card/95 px-3.5 py-2.5 shadow-lg backdrop-blur-sm [animation-delay:1200ms]">
            <p className="text-xs leading-snug text-foreground/85">{t('HINT')}</p>
            <button
              type="button"
              onClick={() => setHintDismissed(true)}
              aria-label={t('HINT_DISMISS')}
              className="-me-1 rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden className="size-3.5" />
            </button>
          </div>
        )}

        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            setWithVoice(false);
            setOpen(true);
            setHintDismissed(true);
          }}
          aria-label={t('LAUNCHER_ARIA')}
          aria-expanded={open}
          // Stays visible until Clerk has loaded and something can replace it.
          hidden={open && isLoaded}
          className="group relative inline-flex items-center gap-2.5 rounded-full border border-primary/20 bg-primary p-1.5 text-sm font-medium text-primary-foreground shadow-lg transition-[translate,box-shadow,scale] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-offset-4 active:scale-[0.96] active:duration-100 sm:pe-5"
        >
          <NoorAvatar size="sm" className="rounded-full bg-primary-foreground/15" />
          <span className="hidden sm:inline">{t('LAUNCHER')}</span>
        </button>
      </div>

      {open && isSignedIn && (
        <AssistantPanel autoVoice={withVoice} onClose={() => setOpen(false)} />
      )}
      <AuthDialog
        open={open && isLoaded && !isSignedIn}
        reason={ta('REASON_NOOR')}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
