import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Check, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Callout, PageHero, Section } from '@/components/common/Page';
import { Pagination } from '@/components/common/Pagination';
import {
  Detail,
  FilterTabs,
  MODAL,
  MODAL_FOOTER,
  RequestRow,
  StatusBadge,
} from '@/components/requests/RequestParts';
import { StoryDetails } from '@/components/stories/MyStoriesSection';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import {
  adminStoriesApi,
  ApiError,
  isApiConfigured,
  type AdminStoryDto,
  type StoryStatus,
} from '@/lib/api';
import { notify } from '@/lib/notify';
import { storyBadge, storyRow } from '@/lib/stories';
import { formatServerDate, paginate } from '@/lib/utils';

// Mirrors RejectDecision in the API's Contracts.cs.
const REASON_MIN = 5;
const REASON_MAX = 500;

type Filter = 'all' | StoryStatus;
const FILTERS: { id: Filter; labelKey: string }[] = [
  { id: 'pending', labelKey: 'STATUS_PENDING' },
  { id: 'approved', labelKey: 'STATUS_APPROVED' },
  { id: 'rejected', labelKey: 'STATUS_REJECTED' },
  { id: 'all', labelKey: 'MINE_FILTER_ALL' },
];
const inFilter = (s: AdminStoryDto, filter: Filter) => filter === 'all' || s.status === filter;

// ponytail: the whole queue is loaded and paged in the browser, like /admin/requests.
// Page on the server (skip/take + status) past a few thousand stories.
const PAGE_SIZE = 10;

const errorKey = (error: unknown) =>
  ({ 401: 'ADMIN_ERROR_401', 403: 'ADMIN_ERROR_403' })[
    error instanceof ApiError ? error.status : -1
  ] ?? 'ADMIN_ERROR_GENERIC';

/**
 * The story moderation queue, at `/admin/stories` behind `RequireAdmin`.
 * A pending story can be approved (published) or rejected with a required reason;
 * either way its author is notified. Any story can be deleted.
 */
export default function AdminStories() {
  const { t, lang } = useTranslate('stories');
  const { t: ta } = useTranslate('auth');
  const { t: tc } = useTranslate();
  const { getToken } = useAuth();
  const [items, setItems] = useState<AdminStoryDto[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // bump to reload
  const [filter, setFilter] = useState<Filter>('pending');
  const [page, setPage] = useState(1);
  const [nameInput, setNameInput] = useState('');
  const [name, setName] = useState(''); // nameInput, debounced and normalised
  const [openId, setOpenId] = useState<string | null>(null);
  usePageMeta(`${t('ADMIN_TITLE')} — ${tc('BRAND_NAME')}`);

  useEffect(() => {
    if (!isApiConfigured) return;
    let stale = false;
    (async () => {
      try {
        const list = await adminStoriesApi(await getToken()).list();
        if (stale) return;
        setItems(list);
        setStatus('ready');
      } catch (err) {
        if (stale) return;
        setError(ta(errorKey(err)));
        setStatus('error');
      }
    })();
    return () => {
      stale = true;
    };
  }, [getToken, ta, version]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setName(nameInput.trim().toLowerCase());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [nameInput]);

  // Matches the real name and the public one.
  const matching = items.filter((s) =>
    `${s.authorName ?? ''} ${s.displayName}`.toLowerCase().includes(name),
  );
  const paged = paginate(
    matching.filter((s) => inFilter(s, filter)),
    page,
    PAGE_SIZE,
  );
  const current = items.find((s) => s.id === openId);

  return (
    <>
      <PageHero eyebrow={t('ADMIN_EYEBROW')} title={t('ADMIN_TITLE')} lead={t('ADMIN_LEAD')} />
      <Section>
        {!isApiConfigured ? (
          <Callout variant="warn" title={ta('ADMIN_API_MISSING_TITLE')} className="max-w-3xl">
            <p>{ta('ADMIN_API_MISSING_BODY')}</p>
          </Callout>
        ) : status === 'loading' ? (
          <p className="flex items-center gap-2 text-muted-foreground" aria-live="polite">
            <Loader2 aria-hidden className="size-4 animate-spin" />
            {t('LIST_LOADING')}
          </p>
        ) : status === 'error' ? (
          <Callout variant="urgent" title={t('ADMIN_ERROR_TITLE')} className="max-w-3xl">
            <p>{error}</p>
            <Button
              variant="outline"
              className="mt-3"
              onClick={() => {
                setStatus('loading');
                setVersion((v) => v + 1);
              }}
            >
              <RefreshCw aria-hidden />
              {ta('RETRY')}
            </Button>
          </Callout>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterTabs
                value={filter}
                onChange={(next) => {
                  setFilter(next);
                  setPage(1);
                }}
                options={FILTERS.map(({ id, labelKey }) => ({
                  id,
                  label: t(labelKey),
                  count: matching.filter((s) => inFilter(s, id)).length,
                }))}
              />
              <Button variant="outline" onClick={() => setVersion((v) => v + 1)}>
                <RefreshCw aria-hidden />
                {ta('REFRESH')}
              </Button>
            </div>

            <div className="mt-4 grid gap-1.5 sm:max-w-xs">
              <Label htmlFor="filter-name">{t('ADMIN_FILTER_NAME')}</Label>
              <Input
                id="filter-name"
                type="search"
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
              />
            </div>

            {paged.rows.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center text-sm text-muted-foreground">
                {t('MINE_EMPTY_FILTER')}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {paged.rows.map((story) => (
                  <RequestRow
                    key={story.id}
                    request={storyRow(story)}
                    status={storyBadge(story.status)}
                    lang={lang}
                    showSender
                    onView={() => setOpenId(story.id)}
                  />
                ))}
              </ul>
            )}

            <Pagination page={paged.page} pageCount={paged.pageCount} onChange={setPage} />
          </>
        )}
      </Section>

      {current && (
        <StoryDialog
          story={current}
          lang={lang}
          onClose={() => setOpenId(null)}
          onChanged={(updated) =>
            setItems((list) => list.map((s) => (s.id === updated.id ? updated : s)))
          }
          onDeleted={() => {
            setItems((list) => list.filter((s) => s.id !== current.id));
            setOpenId(null);
          }}
          onConflict={() => setVersion((v) => v + 1)}
        />
      )}
    </>
  );
}

function StoryDialog({
  story,
  lang,
  onClose,
  onChanged,
  onDeleted,
  onConflict,
}: {
  story: AdminStoryDto;
  lang: string;
  onClose: () => void;
  onChanged: (updated: AdminStoryDto) => void;
  onDeleted: () => void;
  onConflict: () => void;
}) {
  const { t } = useTranslate('stories');
  const { getToken } = useAuth();
  const [confirm, setConfirm] = useState<'approve' | 'delete' | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = story.status === 'pending';

  async function act(action: 'approve' | 'reject' | 'delete') {
    setBusy(true);
    try {
      const api = adminStoriesApi(await getToken());
      if (action === 'delete') {
        await api.remove(story.id);
        onDeleted();
      } else {
        onChanged(
          await (action === 'approve'
            ? api.approve(story.id)
            : api.reject(story.id, reason.trim())),
        );
        setRejecting(false);
      }
      notify({
        kind: 'success',
        title: t(
          action === 'approve'
            ? 'ADMIN_APPROVED'
            : action === 'reject'
              ? 'ADMIN_REJECTED'
              : 'ADMIN_DELETED',
        ),
      });
    } catch (error) {
      const taken = error instanceof ApiError && error.status === 409;
      notify({ kind: 'error', title: t(taken ? 'ADMIN_ALREADY' : 'ADMIN_ACTION_ERROR') });
      if (taken) onConflict(); // reload: shows the other admin's decision
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className={MODAL} showCloseButton={!busy}>
        <DialogHeader className="gap-3 pe-8">
          <div>
            <StatusBadge status={storyBadge(story.status)} />
          </div>
          <DialogTitle className="text-xl leading-snug font-semibold wrap-anywhere">
            {story.title}
          </DialogTitle>
          <DialogDescription>
            {t('MINE_SENT_ON', { date: formatServerDate(story.createdAt, lang, true) })}
            {story.updatedAt &&
              ` · ${t('MINE_EDITED_ON', { date: formatServerDate(story.updatedAt, lang, true) })}`}
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label={t('ADMIN_REAL_NAME')}>{story.authorName || '—'}</Detail>
          <Detail label={t('ADMIN_REPORTS')}>{story.reportCount}</Detail>
        </dl>

        <StoryDetails story={story} lang={lang} />

        {rejecting && (
          <div className="grid gap-2">
            <Label htmlFor="reject-reason">{t('ADMIN_REJECT_REASON_LABEL')}</Label>
            <Textarea
              id="reject-reason"
              rows={4}
              maxLength={REASON_MAX}
              value={reason}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
              aria-describedby="reject-reason-hint"
              className="max-h-60 resize-y wrap-anywhere"
              autoFocus
            />
            <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
              <p id="reject-reason-hint">{t('ADMIN_REJECT_REASON_HINT', { min: REASON_MIN })}</p>
              <span className="latin shrink-0" aria-live="polite">
                {reason.length}/{REASON_MAX}
              </span>
            </div>
          </div>
        )}

        <DialogFooter className={`${MODAL_FOOTER} flex-wrap`}>
          {rejecting ? (
            <>
              <Button variant="outline" disabled={busy} onClick={() => setRejecting(false)}>
                {t('CANCEL')}
              </Button>
              <Button
                variant="destructive"
                disabled={busy || reason.trim().length < REASON_MIN}
                onClick={() => act('reject')}
              >
                {busy ? <Loader2 aria-hidden className="animate-spin" /> : <X aria-hidden />}
                {t('ADMIN_REJECT_CONFIRM')}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirm('delete')}
                className="text-destructive hover:text-destructive sm:me-auto"
              >
                <Trash2 aria-hidden />
                {t('ADMIN_DELETE')}
              </Button>
              <Button variant="outline" disabled={busy} onClick={onClose}>
                {t('CLOSE')}
              </Button>
              {pending && (
                <>
                  <Button variant="outline" disabled={busy} onClick={() => setRejecting(true)}>
                    <X aria-hidden />
                    {t('ADMIN_REJECT')}
                  </Button>
                  <Button disabled={busy} onClick={() => setConfirm('approve')}>
                    <Check aria-hidden />
                    {t('ADMIN_APPROVE')}
                  </Button>
                </>
              )}
            </>
          )}
        </DialogFooter>

        <ConfirmDialog
          open={confirm !== null}
          onOpenChange={(open) => !open && setConfirm(null)}
          title={t(confirm === 'delete' ? 'ADMIN_DELETE_TITLE' : 'ADMIN_APPROVE_TITLE')}
          description={t(confirm === 'delete' ? 'ADMIN_DELETE_BODY' : 'ADMIN_APPROVE_BODY')}
          confirmLabel={t(confirm === 'delete' ? 'ADMIN_DELETE' : 'ADMIN_APPROVE')}
          cancelLabel={t('CANCEL')}
          onConfirm={() => confirm && act(confirm)}
          destructive={confirm === 'delete'}
          busy={busy}
        />
      </DialogContent>
    </Dialog>
  );
}
