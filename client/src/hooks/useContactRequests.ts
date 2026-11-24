import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { NOTIFICATIONS_NEW_EVENT } from '@/hooks/useNotifications';
import { useTranslate } from '@/i18n';
import { contactApi, isApiConfigured, type ContactInput, type ContactRequestDto } from '@/lib/api';
import { notify } from '@/lib/notify';

/**
 * The signed-in user's contact requests, kept on the server so they follow the
 * account to any device. `send`, `update` and `remove` throw on failure — the caller
 * owns the wording of its own error toast.
 */
export function useContactRequests() {
  const { t } = useTranslate('about');
  const { isSignedIn, userId, getToken } = useAuth();
  // Tagged with its owner, so after an account switch the previous list never shows.
  const [state, setState] = useState<{ owner: string; items: ContactRequestDto[] }>({
    owner: '',
    items: [],
  });
  const loaded = Boolean(isSignedIn && userId && state.owner === userId);
  const requests = loaded ? state.items : [];

  useEffect(() => {
    if (!isApiConfigured || !isSignedIn || !userId) return;

    let stale = false;
    const load = async () => {
      try {
        const items = await contactApi(await getToken()).list();
        if (!stale) setState({ owner: userId, items });
      } catch {
        if (!stale) notify({ kind: 'error', title: t('REQUESTS_LOAD_ERROR') });
      }
    };
    void load();
    // A new notification means a status changed: show it without a reload.
    window.addEventListener(NOTIFICATIONS_NEW_EVENT, load);
    return () => {
      stale = true;
      window.removeEventListener(NOTIFICATIONS_NEW_EVENT, load);
    };
  }, [isSignedIn, userId, getToken, t]);

  /** Resolves with the new request's id. */
  const send = useCallback(
    async (input: ContactInput) => {
      const saved = await contactApi(await getToken()).send(input);
      setState((current) => ({
        owner: userId ?? '',
        items: [saved, ...(current.owner === userId ? current.items : [])],
      }));
      return saved.id;
    },
    [getToken, userId],
  );

  const update = useCallback(
    async (id: string, input: ContactInput) => {
      const saved = await contactApi(await getToken()).update(id, input);
      setState((current) => ({
        ...current,
        items: current.items.map((r) => (r.id === id ? saved : r)),
      }));
    },
    [getToken],
  );

  const remove = useCallback(
    async (id: string) => {
      await contactApi(await getToken()).remove(id);
      setState((current) => ({ ...current, items: current.items.filter((r) => r.id !== id) }));
    },
    [getToken],
  );

  return { requests, loaded, send, update, remove };
}
