import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { notificationsApi, type NotificationDto } from '@/lib/api';

/** Fired when a new notification arrives, so data it is about (e.g. contact requests) can refetch. */
export const NOTIFICATIONS_NEW_EVENT = 'bt:notifications-new';

// ponytail: polling once a minute (and when the tab comes back). Push it over SSE or
// WebSockets if notifications ever need to land within seconds.
const POLL_MS = 60_000;

/** The signed-in user's notifications. Mount once — the header's bell owns it. */
export function useNotifications() {
  const { getToken, userId } = useAuth();
  const [items, setItems] = useState<NotificationDto[]>([]);

  useEffect(() => {
    let known: Set<string> | null = null; // per account: the first load is never "new"
    let stale = false;

    const load = async () => {
      try {
        const list = await notificationsApi(await getToken()).list();
        if (stale) return;
        if (known && list.some((n) => !known?.has(n.id))) {
          window.dispatchEvent(new Event(NOTIFICATIONS_NEW_EVENT));
        }
        known = new Set(list.map((n) => n.id));
        setItems(list);
      } catch {
        /* offline or API down: the next tick tries again */
      }
    };

    void load();
    const tick = () => document.visibilityState === 'visible' && void load();
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      stale = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [getToken, userId]);

  // Both marks are optimistic: the dot goes at once, the server catches up.
  const markRead = useCallback(
    async (id: string) => {
      setItems((current) => current.map((n) => (n.id === id ? { ...n, read: true } : n)));
      try {
        await notificationsApi(await getToken()).markRead(id);
      } catch {
        /* stays unread on the server; the next poll shows it again */
      }
    },
    [getToken],
  );

  const markAllRead = useCallback(async () => {
    setItems((current) => current.map((n) => ({ ...n, read: true })));
    try {
      await notificationsApi(await getToken()).markAllRead();
    } catch {
      /* as above */
    }
  }, [getToken]);

  return { items, unread: items.filter((n) => !n.read).length, markRead, markAllRead };
}
