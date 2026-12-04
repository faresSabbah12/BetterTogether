import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { Bell, CheckCheck, CircleCheck, CircleX, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNotifications } from '@/hooks/useNotifications';
import { useTranslate } from '@/i18n';
import { isApiConfigured, type NotificationDto } from '@/lib/api';
import { cn, parseServerDate } from '@/lib/utils';

/** The header's bell, beside the avatar. Signed-in users only. */
export function NotificationBell() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isApiConfigured || !isLoaded || !isSignedIn) return null;
  // Its own component, so polling starts on sign-in and stops on sign-out.
  return <BellMenu />;
}

/** How each kind reads, looks, and where it leads. */
const KINDS = {
  'contact-answered': {
    key: 'NOTIF_CONTACT_ANSWERED',
    icon: CircleCheck,
    tone: 'bg-success-soft text-success',
    to: (id: string) => `/contact?request=${id}`,
  },
  'story-approved': {
    key: 'NOTIF_STORY_APPROVED',
    icon: CircleCheck,
    tone: 'bg-success-soft text-success',
    to: (id: string) => `/stories?story=${id}`,
  },
  'story-rejected': {
    key: 'NOTIF_STORY_REJECTED',
    icon: CircleX,
    tone: 'bg-destructive/10 text-destructive',
    to: (id: string) => `/stories?story=${id}`,
  },
  'story-returned': {
    key: 'NOTIF_STORY_RETURNED',
    icon: Undo2,
    tone: 'bg-warning-soft text-warning',
    to: (id: string) => `/stories?story=${id}`,
  },
} as const;

/** "5 minutes ago", "yesterday"; a plain date after a week. */
function timeAgo(iso: string, lang: string) {
  const date = parseServerDate(iso);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const minutes = Math.round((date.getTime() - Date.now()) / 60_000);
  if (minutes > -60) return rtf.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours > -24) return rtf.format(hours, 'hour');
  const days = Math.round(hours / 24);
  if (days > -7) return rtf.format(days, 'day');
  return date.toLocaleDateString(lang, { dateStyle: 'medium' });
}

function BellMenu() {
  const { t, lang } = useTranslate();
  const navigate = useNavigate();
  const { items, unread, markRead, markAllRead } = useNotifications();
  // After jumping to a request its modal takes focus; the menu must not pull it back.
  const navigated = useRef(false);

  function open(notification: NotificationDto) {
    if (!notification.read) void markRead(notification.id);
    if (!notification.refId) return;
    navigated.current = true;
    navigate(KINDS[notification.kind].to(notification.refId));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative"
          aria-label={unread ? t('NOTIF_BELL_UNREAD', { count: unread }) : t('NOTIFICATIONS')}
        >
          <Bell aria-hidden />
          {unread > 0 && (
            <span
              aria-hidden
              className="latin absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-none font-semibold text-white"
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
        onCloseAutoFocus={(event) => {
          if (navigated.current) event.preventDefault();
          navigated.current = false;
        }}
      >
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <DropdownMenuLabel className="p-0 text-sm font-semibold text-foreground">
            {t('NOTIFICATIONS')}
          </DropdownMenuLabel>
          {unread > 0 && (
            <DropdownMenuItem
              // Keeps the menu open: the list just loses its dots.
              onSelect={(event) => {
                event.preventDefault();
                void markAllRead();
              }}
              className="h-7 px-2 text-xs font-medium text-primary"
            >
              <CheckCheck aria-hidden className="size-3.5" />
              {t('NOTIF_MARK_ALL')}
            </DropdownMenuItem>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
            <Bell aria-hidden className="size-6 opacity-40" />
            {t('NOTIF_EMPTY')}
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto p-1.5">
            {items.map((notification) => {
              const kind = KINDS[notification.kind];
              return (
                <DropdownMenuItem
                  key={notification.id}
                  onSelect={() => open(notification)}
                  className={cn(
                    'cursor-pointer items-start gap-3 px-3 py-2.5',
                    !notification.read && 'bg-brand-soft/50',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                      kind.tone,
                    )}
                  >
                    <kind.icon aria-hidden className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-snug break-words whitespace-normal">
                      {t(kind.key, { subject: notification.title })}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {timeAgo(notification.createdAt, lang)}
                    </span>
                  </span>
                  {!notification.read && (
                    <>
                      <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-primary" />
                      <span className="sr-only">{t('NOTIF_UNREAD')}</span>
                    </>
                  )}
                </DropdownMenuItem>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
