import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import {
  Check,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  Star,
  StarOff,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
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
import { StoryFields } from '@/components/stories/StoryFields';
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
import { trimmedStory, useStoryFields } from '@/hooks/useStoryFields';
import { useTranslate } from '@/i18n';
import {
  adminStoriesApi,
  ApiError,
  isApiConfigured,
  MAX_FEATURED,
  type AdminStoryDto,
  type StoryInput,
  type StoryStatus,
} from '@/lib/api';
import { notify } from '@/lib/notify';
import { storyBadge, storyRow } from '@/lib/stories';
import { cn, formatServerDate, paginate } from '@/lib/utils';

// Mirrors RejectDecision in the API's Contracts.cs.
const REASON_MIN = 5;
const REASON_MAX = 500;
/** Fewer than this and the home slider looks empty; the server only caps the maximum. */
const MIN_FEATURED = 3;

type Filter = 'all' | StoryStatus;
const FILTERS: { id: Filter; labelKey: string }[] = [
  { id: 'pending', labelKey: 'ADMIN_TAB_NEW' },
  { id: 'returned', labelKey: 'STATUS_RETURNED' },
  { id: 'approved', labelKey: 'ADMIN_TAB_SHARED' },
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
 * Shared stories, at `/admin/stories` behind `RequireAdmin`: everything women sent, by
 * review state, plus the 3–5 published ones pinned to the home page slider.
 *
 * A pending story can be approved (published), returned for changes, or rejected for good —
 * the last two need a reason the author sees. An anonymous story's text can be edited by a
 * moderator; one published under the author's name cannot. Any story can be deleted.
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
  const [pinning, setPinning] = useState<string | null>(null);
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

  const replace = (updated: AdminStoryDto) =>
    setItems((list) => list.map((s) => (s.id === updated.id ? updated : s)));

  const featured = items.filter((s) => s.featured && s.status === 'approved');
  const full = featured.length >= MAX_FEATURED;

  /** Pin or unpin from a row or the dialog; the server enforces the cap too. */
  async function toggleFeatured(story: AdminStoryDto) {
    setPinning(story.id);
    try {
      replace(await adminStoriesApi(await getToken()).feature(story.id, !story.featured));
      notify({ kind: 'success', title: t(story.featured ? 'ADMIN_UNPINNED' : 'ADMIN_PINNED') });
    } catch (err) {
      const capped = err instanceof ApiError && err.status === 422;
      notify({
        kind: 'error',
        title: capped ? t('ADMIN_PIN_FULL', { max: MAX_FEATURED }) : t('ADMIN_ACTION_ERROR'),
      });
    } finally {
      setPinning(null);
    }
  }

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
      {!isApiConfigured ? (
        <Section>
          <Callout variant="warn" title={ta('ADMIN_API_MISSING_TITLE')} className="max-w-3xl">
            <p>{ta('ADMIN_API_MISSING_BODY')}</p>
          </Callout>
        </Section>
      ) : status === 'loading' ? (
        <Section>
          <p className="flex items-center gap-2 text-muted-foreground" aria-live="polite">
            <Loader2 aria-hidden className="size-4 animate-spin" />
            {t('LIST_LOADING')}
          </p>
        </Section>
      ) : status === 'error' ? (
        <Section>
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
        </Section>
      ) : (
        <>
          <Section id="home-page" muted title={t('ADMIN_HOME_TITLE')} lead={t('ADMIN_HOME_LEAD')}>
            <p
              className={cn(
                'mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium',
                featured.length < MIN_FEATURED
                  ? 'bg-warning-soft text-warning'
                  : 'bg-success-soft text-success',
              )}
            >
              <Star aria-hidden className="size-3.5" />
              {t('ADMIN_HOME_COUNT', {
                count: featured.length,
                min: MIN_FEATURED,
                max: MAX_FEATURED,
              })}
            </p>
            {featured.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-8 text-center text-sm text-muted-foreground">
                {t('ADMIN_HOME_EMPTY')}
              </p>
            ) : (
              <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((story, i) => (
                  <li
                    key={story.id}
                    className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-card p-4"
                  >
                    <span className="latin flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-primary">
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenId(story.id)}
                      className="min-w-0 grow text-start"
                    >
                      <span className="block truncate text-sm font-semibold hover:text-primary">
                        {story.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {story.isAnonymous ? t('DETAIL_ANONYMOUS') : story.displayName}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={pinning === story.id}
                      onClick={() => toggleFeatured(story)}
                      aria-label={`${t('ADMIN_UNPIN')}: ${story.title}`}
                      className="hover:text-destructive"
                    >
                      <StarOff aria-hidden />
                    </Button>
                  </li>
                ))}
              </ol>
            )}
          </Section>

          <Section title={t('ADMIN_QUEUE_TITLE')}>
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
                  >
                    {story.status === 'approved' && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-pressed={story.featured}
                        disabled={pinning === story.id || (!story.featured && full)}
                        onClick={() => toggleFeatured(story)}
                        aria-label={`${t(story.featured ? 'ADMIN_UNPIN' : 'ADMIN_PIN')}: ${story.title}`}
                        className={cn('hover:text-primary', story.featured && 'text-amber-500')}
                      >
                        <Star aria-hidden className={cn(story.featured && 'fill-current')} />
                      </Button>
                    )}
                  </RequestRow>
                ))}
              </ul>
            )}

            <Pagination page={paged.page} pageCount={paged.pageCount} onChange={setPage} />
          </Section>
        </>
      )}

      {current && (
        <StoryDialog
          key={current.id}
          story={current}
          lang={lang}
          canPin={!full}
          pinning={pinning === current.id}
          onTogglePin={() => toggleFeatured(current)}
          onClose={() => setOpenId(null)}
          onChanged={replace}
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

type Mode = 'view' | 'reject' | 'return' | 'edit';

function StoryDialog({
  story,
  lang,
  canPin,
  pinning,
  onTogglePin,
  onClose,
  onChanged,
  onDeleted,
  onConflict,
}: {
  story: AdminStoryDto;
  lang: string;
  canPin: boolean;
  pinning: boolean;
  onTogglePin: () => void;
  onClose: () => void;
  onChanged: (updated: AdminStoryDto) => void;
  onDeleted: () => void;
  onConflict: () => void;
}) {
  const { t } = useTranslate('stories');
  const { getToken } = useAuth();
  const [confirm, setConfirm] = useState<'approve' | 'delete' | null>(null);
  const [mode, setMode] = useState<Mode>('view');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = story.status === 'pending';
  // Only an anonymous story may be touched up: a named one speaks in its author's name.
  const editable = story.isAnonymous && story.status !== 'rejected';

  const [draft, setDraft] = useState<StoryInput>(() => ({
    displayName: '',
    isAnonymous: true,
    ageRange: story.ageRange ?? '',
    title: story.title,
    body: story.body,
  }));
  const form = useStoryFields(draft, setDraft, 'moderate-story');

  async function act(action: 'approve' | 'reject' | 'return' | 'edit' | 'delete') {
    setBusy(true);
    try {
      const api = adminStoriesApi(await getToken());
      if (action === 'delete') {
        await api.remove(story.id);
        onDeleted();
      } else {
        const { ageRange, title, body } = trimmedStory(draft);
        onChanged(
          await (action === 'approve'
            ? api.approve(story.id)
            : action === 'edit'
              ? api.edit(story.id, { ageRange, title, body })
              : api.decide(story.id, action, reason.trim())),
        );
        setMode('view');
        setReason('');
      }
      notify({
        kind: 'success',
        title: t(
          {
            approve: 'ADMIN_APPROVED',
            reject: 'ADMIN_REJECTED',
            return: 'ADMIN_RETURNED',
            edit: 'ADMIN_EDITED',
            delete: 'ADMIN_DELETED',
          }[action],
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

  const deciding = mode === 'reject' || mode === 'return';

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className={cn(MODAL, 'sm:max-w-2xl')} showCloseButton={!busy}>
        <DialogHeader className="gap-3 pe-8">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={storyBadge(story.status)} />
            {story.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                <Star aria-hidden className="size-3 fill-current" />
                {t('ADMIN_ON_HOME')}
              </span>
            )}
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

        {mode === 'edit' ? (
          <fieldset
            disabled={busy}
            className="min-w-0 space-y-4 rounded-2xl border border-border bg-muted/25 p-4"
          >
            <legend className="px-1 text-sm font-semibold">{t('ADMIN_EDIT_TITLE')}</legend>
            <StoryFields form={form} idPrefix="moderate-story" lockAuthor />
          </fieldset>
        ) : (
          <StoryDetails story={story} lang={lang} />
        )}

        {!editable && story.status !== 'rejected' && mode === 'view' && (
          <p className="flex items-start gap-2 rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs leading-[1.8] text-muted-foreground">
            <Lock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {t('ADMIN_NAMED_LOCKED')}
          </p>
        )}

        {deciding && (
          <div className="grid gap-2">
            <Label htmlFor="decision-reason">
              {t(mode === 'reject' ? 'ADMIN_REJECT_REASON_LABEL' : 'ADMIN_RETURN_REASON_LABEL')}
            </Label>
            <Textarea
              id="decision-reason"
              rows={4}
              maxLength={REASON_MAX}
              value={reason}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
              aria-describedby="decision-reason-hint"
              className="max-h-60 resize-y wrap-anywhere"
              autoFocus
            />
            <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
              <p id="decision-reason-hint">{t('ADMIN_REJECT_REASON_HINT', { min: REASON_MIN })}</p>
              <span className="latin shrink-0" aria-live="polite">
                {reason.length}/{REASON_MAX}
              </span>
            </div>
          </div>
        )}

        <DialogFooter className={`${MODAL_FOOTER} flex-wrap`}>
          {deciding ? (
            <>
              <Button variant="outline" disabled={busy} onClick={() => setMode('view')}>
                {t('CANCEL')}
              </Button>
              <Button
                variant={mode === 'reject' ? 'destructive' : 'default'}
                disabled={busy || reason.trim().length < REASON_MIN}
                onClick={() => act(mode)}
              >
                {busy ? (
                  <Loader2 aria-hidden className="animate-spin" />
                ) : mode === 'reject' ? (
                  <X aria-hidden />
                ) : (
                  <Undo2 aria-hidden />
                )}
                {t(mode === 'reject' ? 'ADMIN_REJECT_CONFIRM' : 'ADMIN_RETURN_CONFIRM')}
              </Button>
            </>
          ) : mode === 'edit' ? (
            <>
              <Button variant="outline" disabled={busy} onClick={() => setMode('view')}>
                {t('CANCEL')}
              </Button>
              <Button disabled={busy || !form.valid} onClick={() => act('edit')}>
                {busy && <Loader2 aria-hidden className="animate-spin" />}
                {t('MINE_SAVE')}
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
              {editable && (
                <Button variant="outline" disabled={busy} onClick={() => setMode('edit')}>
                  <Pencil aria-hidden />
                  {t('MINE_EDIT')}
                </Button>
              )}
              {story.status === 'approved' && (
                <Button
                  variant="outline"
                  disabled={busy || pinning || (!story.featured && !canPin)}
                  onClick={onTogglePin}
                  title={
                    !story.featured && !canPin
                      ? t('ADMIN_PIN_FULL', { max: MAX_FEATURED })
                      : undefined
                  }
                >
                  {story.featured ? <StarOff aria-hidden /> : <Star aria-hidden />}
                  {t(story.featured ? 'ADMIN_UNPIN' : 'ADMIN_PIN')}
                </Button>
              )}
              {pending ? (
                <>
                  <Button variant="outline" disabled={busy} onClick={() => setMode('reject')}>
                    <X aria-hidden />
                    {t('ADMIN_REJECT')}
                  </Button>
                  <Button variant="outline" disabled={busy} onClick={() => setMode('return')}>
                    <Undo2 aria-hidden />
                    {t('ADMIN_RETURN')}
                  </Button>
                  <Button disabled={busy} onClick={() => setConfirm('approve')}>
                    <Check aria-hidden />
                    {t('ADMIN_APPROVE')}
                  </Button>
                </>
              ) : (
                <Button variant="outline" disabled={busy} onClick={onClose}>
                  {t('CLOSE')}
                </Button>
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
