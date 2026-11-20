import { useCallback, useEffect, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { Loader2, RefreshCw, ShieldCheck, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Callout, PageHero, Section } from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { toKey, useTranslate } from '@/i18n';
import { api, ApiError, isApiConfigured } from '@/lib/api';
import { notify } from '@/lib/notify';
import type { Role } from '@/lib/profile';

/** What `GET /api/admin/users` returns — see `UserAdminView` in the API's Contracts.cs. */
type AdminUser = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  role: Role;
  createdAt: string;
  lastSignInAt: string | null;
};

type UserPage = { users: AdminUser[]; totalCount: number };

/** Server status -> what went wrong, in words an admin can act on. */
const ERROR_KEYS: Record<number, string> = {
  401: 'ADMIN_ERROR_401',
  403: 'ADMIN_ERROR_403',
  409: 'ADMIN_ERROR_SELF',
  502: 'ADMIN_ERROR_502',
  503: 'ADMIN_ERROR_503',
};

const errorKey = (error: unknown) =>
  ERROR_KEYS[error instanceof ApiError ? error.status : -1] ?? 'ADMIN_ERROR_GENERIC';

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '—');

/**
 * User management, at `/admin` behind `RequireAdmin`. Every call carries the
 * Clerk session token and the API re-checks the admin role itself — hiding this
 * page is a convenience, not the protection.
 */
export default function Admin() {
  const { t } = useTranslate('auth');
  const { t: tc } = useTranslate();
  const { getToken } = useAuth();
  const { user: me } = useUser();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  usePageMeta(`${t('ADMIN_TITLE')} — ${tc('BRAND_NAME')}`);

  const call = useCallback(
    async <T,>(path: string, init?: RequestInit) =>
      api<T>(path, { ...init, headers: { Authorization: `Bearer ${await getToken()}` } }),
    [getToken],
  );

  /** Loads a page of users; offset 0 replaces the list, anything else appends. */
  const load = useCallback(
    (offset: number) =>
      call<UserPage>(`/api/admin/users?offset=${offset}`).then(
        (page) => {
          setUsers((list) => (offset ? [...list, ...page.users] : page.users));
          setTotal(page.totalCount);
          setStatus('ready');
        },
        (err: unknown) => {
          setError(t(errorKey(err)));
          setStatus('error');
        },
      ),
    [call, t],
  );

  useEffect(() => {
    if (isApiConfigured) load(0);
  }, [load]);

  async function changeRole(target: AdminUser, role: Role) {
    const name = [target.firstName, target.lastName].filter(Boolean).join(' ') || target.email;
    if (
      !window.confirm(
        t(role === 'admin' ? 'CONFIRM_PROMOTE' : 'CONFIRM_DEMOTE', { name: name ?? '' }),
      )
    )
      return;

    setBusyId(target.id);
    try {
      await call<void>(`/api/admin/users/${encodeURIComponent(target.id)}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      });
      setUsers((list) => list.map((user) => (user.id === target.id ? { ...user, role } : user)));
      notify({
        kind: 'success',
        title: t('ROLE_UPDATED'),
        description: t('ROLE_UPDATED_BODY', { name: name ?? '', role: t(toKey('ROLE', role)) }),
      });
    } catch (err) {
      notify({ kind: 'error', title: t('ROLE_UPDATE_FAILED'), description: t(errorKey(err)) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHero eyebrow={t('ADMIN_EYEBROW')} title={t('ADMIN_TITLE')} lead={t('ADMIN_LEAD')} />
      <Section>
        {!isApiConfigured ? (
          <Callout variant="warn" title={t('ADMIN_API_MISSING_TITLE')} className="max-w-3xl">
            <p>{t('ADMIN_API_MISSING_BODY')}</p>
          </Callout>
        ) : status === 'loading' ? (
          <p className="flex items-center gap-2 text-muted-foreground" aria-live="polite">
            <Loader2 aria-hidden className="size-4 animate-spin" />
            {t('ADMIN_LOADING')}
          </p>
        ) : status === 'error' ? (
          <Callout variant="urgent" title={t('ADMIN_ERROR_TITLE')} className="max-w-3xl">
            <p>{error}</p>
            <Button
              variant="outline"
              className="mt-3"
              onClick={() => {
                setStatus('loading');
                load(0);
              }}
            >
              <RefreshCw aria-hidden />
              {t('RETRY')}
            </Button>
          </Callout>
        ) : (
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{t('ADMIN_COUNT', { count: total })}</p>
              <Button variant="outline" onClick={() => load(0)}>
                <RefreshCw aria-hidden />
                {t('REFRESH')}
              </Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] text-start text-sm">
                <caption className="sr-only">{t('ADMIN_TITLE')}</caption>
                <thead>
                  <tr className="border-b border-border">
                    {['COL_NAME', 'COL_EMAIL', 'COL_ROLE', 'COL_JOINED', 'COL_LAST_SIGN_IN'].map(
                      (key) => (
                        <th key={key} scope="col" className="p-3 text-start font-semibold">
                          {t(key)}
                        </th>
                      ),
                    )}
                    <th scope="col" className="p-3 text-start font-semibold">
                      <span className="sr-only">{t('COL_ACTIONS')}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const self = user.id === me?.id;
                    const promote = user.role !== 'admin';
                    return (
                      <tr key={user.id} className="border-b border-border/70 last:border-0">
                        <td className="p-3 font-medium">
                          {[user.firstName, user.lastName].filter(Boolean).join(' ') || '—'}
                        </td>
                        <td dir="ltr" className="latin p-3 text-start">
                          {user.email ?? '—'}
                        </td>
                        <td className="p-3">
                          <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                            {user.role === 'admin' ? (
                              <ShieldCheck aria-hidden />
                            ) : (
                              <UserRound aria-hidden />
                            )}
                            {t(toKey('ROLE', user.role))}
                          </Badge>
                        </td>
                        <td className="latin p-3 text-start">{day(user.createdAt)}</td>
                        <td className="latin p-3 text-start">{day(user.lastSignInAt)}</td>
                        <td className="p-3 text-end">
                          {self ? (
                            <span className="text-xs text-muted-foreground">{t('ADMIN_YOU')}</span>
                          ) : (
                            <Button
                              variant={promote ? 'outline' : 'destructive'}
                              size="sm"
                              disabled={busyId !== null}
                              onClick={() => changeRole(user, promote ? 'admin' : 'user')}
                            >
                              {busyId === user.id && (
                                <Loader2 aria-hidden className="animate-spin" />
                              )}
                              {t(promote ? 'MAKE_ADMIN' : 'MAKE_USER')}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {users.length < total && (
              <Button variant="outline" className="mt-4 w-full" onClick={() => load(users.length)}>
                {t('LOAD_MORE')}
              </Button>
            )}
          </div>
        )}
      </Section>
    </>
  );
}
