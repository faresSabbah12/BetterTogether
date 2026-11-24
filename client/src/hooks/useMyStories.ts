import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { NOTIFICATIONS_NEW_EVENT } from '@/hooks/useNotifications';
import { useTranslate } from '@/i18n';
import { isApiConfigured, storiesApi, type MyStoryDto, type StoryInput } from '@/lib/api';
import { notify } from '@/lib/notify';

/**
 * The signed-in user's submitted stories, like `useContactRequests`. `send`, `update`
 * and `remove` throw on failure — the caller owns the wording of its own error toast.
 */
export function useMyStories() {
  const { t } = useTranslate('stories');
  const { isSignedIn, userId, getToken } = useAuth();
  // Tagged with its owner, so after an account switch the previous list never shows.
  const [state, setState] = useState<{ owner: string; items: MyStoryDto[] }>({
    owner: '',
    items: [],
  });
  const loaded = Boolean(isSignedIn && userId && state.owner === userId);
  const stories = loaded ? state.items : [];

  useEffect(() => {
    if (!isApiConfigured || !isSignedIn || !userId) return;

    let stale = false;
    const load = async () => {
      try {
        const items = await storiesApi(await getToken()).mine();
        if (!stale) setState({ owner: userId, items });
      } catch {
        if (!stale) notify({ kind: 'error', title: t('MINE_LOAD_ERROR') });
      }
    };
    void load();
    // A new notification means a story was reviewed: show it without a reload.
    window.addEventListener(NOTIFICATIONS_NEW_EVENT, load);
    return () => {
      stale = true;
      window.removeEventListener(NOTIFICATIONS_NEW_EVENT, load);
    };
  }, [isSignedIn, userId, getToken, t]);

  /** Resolves with the new story's id. */
  const send = useCallback(
    async (input: StoryInput) => {
      const saved = await storiesApi(await getToken()).submit(input);
      setState((current) => ({
        owner: userId ?? '',
        items: [saved, ...(current.owner === userId ? current.items : [])],
      }));
      return saved.id;
    },
    [getToken, userId],
  );

  const update = useCallback(
    async (id: string, input: StoryInput) => {
      const saved = await storiesApi(await getToken()).update(id, input);
      setState((current) => ({
        ...current,
        items: current.items.map((s) => (s.id === id ? saved : s)),
      }));
    },
    [getToken],
  );

  const remove = useCallback(
    async (id: string) => {
      await storiesApi(await getToken()).remove(id);
      setState((current) => ({ ...current, items: current.items.filter((s) => s.id !== id) }));
    },
    [getToken],
  );

  return { stories, loaded, send, update, remove };
}
