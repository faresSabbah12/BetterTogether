import { useEffect, useState } from 'react';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { useTranslate } from '@/i18n';
import { NOTIFY_EVENT, type Notice } from '@/lib/notify';
import { cn } from '@/lib/utils';

type Toast = Notice & { id: number; closing?: boolean };

const STYLES = {
  success: { Icon: CheckCircle2, icon: 'text-success', ring: 'ring-success/30' },
  error: { Icon: TriangleAlert, icon: 'text-destructive', ring: 'ring-destructive/35' },
  info: { Icon: Info, icon: 'text-primary', ring: 'ring-primary/25' },
} as const;

/** Errors stay long enough to read twice. */
const DURATION = { success: 5000, info: 5000, error: 9000 } as const;

let nextId = 0;

/** Renders what `notify()` sends. Mounted once, in the layout. */
export function Toaster() {
  const { t } = useTranslate();
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const dismissLater = (id: number, ms: number) =>
      window.setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), ms);

    const onNotice = (event: Event) => {
      const notice = (event as CustomEvent<Notice>).detail;
      const id = ++nextId;
      // Newest first, and never a wall of them.
      setToasts((list) => [{ ...notice, id }, ...list].slice(0, 4));
      dismissLater(id, DURATION[notice.kind]);
    };
    window.addEventListener(NOTIFY_EVENT, onNotice);
    return () => window.removeEventListener(NOTIFY_EVENT, onNotice);
  }, []);

  const dismiss = (id: number) => setToasts((list) => list.filter((toast) => toast.id !== id));

  return (
    // Above dialogs (z-50), so a result is visible even while a modal is open.
    <ol
      aria-label={t('NOTIFICATIONS')}
      className="no-print pointer-events-none fixed inset-x-4 top-20 z-[60] flex flex-col gap-2 sm:start-auto sm:end-4 sm:w-96"
    >
      {toasts.map((toast) => {
        const style = STYLES[toast.kind];
        return (
          <li
            key={toast.id}
            role={toast.kind === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex animate-message-in items-start gap-3 rounded-2xl bg-popover p-4 text-popover-foreground shadow-lg ring-1',
              style.ring,
            )}
          >
            <style.Icon aria-hidden className={cn('mt-0.5 size-5 shrink-0', style.icon)} />
            <div className="min-w-0 grow">
              <p className="text-sm font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="mt-1 text-sm leading-relaxed text-foreground/75">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label={t('ACTIONS_CLOSE')}
              className="-me-1 -mt-1 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden className="size-4" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
