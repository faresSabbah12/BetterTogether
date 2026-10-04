import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import { NoorAvatar } from '@/components/assistant/NoorAvatar';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useTranslate } from '@/i18n';
import { NOOR_HINT_STORAGE_KEY, NOOR_OPEN_EVENT } from '@/lib/noor';

/**
 * Noor's floating launcher, present on every page. Unobtrusive on desktop,
 * thumb-reachable on mobile, and hidden when printing.
 *
 * `showHint` offers the one-line "need help?" prompt. Once the visitor dismisses
 * it — or opens Noor — it stays gone on this browser.
 */
export function AssistantLauncher({ showHint = true }: { showHint?: boolean }) {
  const { t } = useTranslate('assistant');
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
      <div className="no-print fixed bottom-5 start-5 z-40 flex flex-col items-start gap-2">
        {hintVisible && (
          <div className="animate-fade-up flex max-w-56 items-center gap-1.5 rounded-2xl rounded-es-sm border border-border bg-card px-3 py-2 shadow-md">
            <p className="text-xs leading-snug text-foreground/80">{t('HINT')}</p>
            <button
              type="button"
              onClick={() => setHintDismissed(true)}
              aria-label={t('HINT_DISMISS')}
              className="-me-1 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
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
          hidden={open}
          className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary p-2 text-sm font-medium text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] focus-visible:outline-offset-4 sm:pe-4"
        >
          <NoorAvatar
            state={hintVisible ? 'welcome' : 'idle'}
            size="sm"
            className="rounded-full bg-primary-foreground/15 text-primary-foreground"
          />
          <span className="hidden sm:inline">{t('LAUNCHER')}</span>
        </button>
      </div>

      {open && <AssistantPanel autoVoice={withVoice} onClose={() => setOpen(false)} />}
    </>
  );
}
