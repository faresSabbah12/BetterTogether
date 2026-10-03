import { useEffect, useRef, useState } from 'react';
import { MessagesSquare } from 'lucide-react';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import { useTranslate } from '@/i18n';

/**
 * Floating launcher, present on every page. Unobtrusive on desktop, thumb-reachable
 * on mobile, and hidden when printing.
 */
export function AssistantLauncher() {
  const { t } = useTranslate('assistant');
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Return focus to the launcher after the panel closes.
  useEffect(() => {
    if (!open) triggerRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('LAUNCHER_ARIA')}
        aria-expanded={open}
        hidden={open}
        className="no-print fixed bottom-5 start-5 z-40 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary px-4 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] focus-visible:outline-offset-4"
      >
        <MessagesSquare aria-hidden className="size-5" />
        <span className="hidden sm:inline">{t('LAUNCHER')}</span>
      </button>

      {open && <AssistantPanel onClose={() => setOpen(false)} />}
    </>
  );
}
