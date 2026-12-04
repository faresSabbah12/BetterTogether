import { useEffect, useState } from 'react';
import { Pencil, SendHorizontal, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Section } from '@/components/common/Page';
import { Pagination } from '@/components/common/Pagination';
import {
  Detail,
  FilterTabs,
  MODAL,
  MODAL_FOOTER,
  ReplyBox,
  RequestRow,
  StatusBadge,
  TextBlock,
} from '@/components/requests/RequestParts';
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
import { trimmedStory, useStoryFields } from '@/hooks/useStoryFields';
import { useTranslate } from '@/i18n';
import {
  ApiError,
  canAuthorChange,
  type MyStoryDto,
  type StoryInput,
  type StoryStatus,
} from '@/lib/api';
import { notify } from '@/lib/notify';
import { storyBadge, storyRow } from '@/lib/stories';
import { cn, formatServerDate, paginate } from '@/lib/utils';

type Filter = 'all' | StoryStatus;
const FILTERS: { id: Filter; labelKey: string }[] = [
  { id: 'all', labelKey: 'MINE_FILTER_ALL' },
  { id: 'pending', labelKey: 'STATUS_PENDING' },
  { id: 'returned', labelKey: 'STATUS_RETURNED' },
  { id: 'approved', labelKey: 'STATUS_APPROVED' },
  { id: 'rejected', labelKey: 'STATUS_REJECTED' },
];
const inFilter = (story: MyStoryDto, filter: Filter) => filter === 'all' || story.status === filter;

// ponytail: filtering and paging happen in the browser over the author's own list — a handful each.
const PAGE_SIZE = 5;

type Active = { id: string; mode: 'view' | 'edit'; fromView: boolean };

/**
 * "Your stories" — shown once the signed-in user has submitted one. A pending story can be
 * edited or withdrawn. One returned for changes opens as a single "revise and resend" modal:
 * the team's note on top, the story's fields under it. Approved or rejected, it is locked,
 * and a rejected one shows the reason.
 *
 * `focusId` asks for one story from outside — just sent, or opened from a notification
 * (`openFocused`). Once handled, the section calls `onFocusDone`. Same flow as RequestsSection.
 */
export function MyStoriesSection({
  stories,
  loaded,
  update,
  remove,
  focusId,
  openFocused,
  onFocusDone,
}: {
  stories: MyStoryDto[];
  loaded: boolean;
  update: (id: string, input: StoryInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
  focusId: string | null;
  openFocused: boolean;
  onFocusDone: () => void;
}) {
  const { t, lang } = useTranslate('stories');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Active | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [highlight, setHighlight] = useState<{ id: string } | null>(null);
  const [handledFocus, setHandledFocus] = useState<string | null>(null);

  // Show the asked-for story: its page under "All", flashed, and opened if wanted.
  const focusIndex = focusId ? stories.findIndex((s) => s.id === focusId) : -1;
  if (!focusId && handledFocus) setHandledFocus(null);
  if (focusId && focusId !== handledFocus && focusIndex >= 0) {
    setHandledFocus(focusId);
    setFilter('all');
    setPage(Math.floor(focusIndex / PAGE_SIZE) + 1);
    setHighlight({ id: focusId });
    if (openFocused) setActive({ id: focusId, mode: 'view', fromView: false });
  }

  useEffect(() => {
    if (!highlight) return;
    document
      .getElementById(`request-${highlight.id}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlight]);

  useEffect(() => {
    if (focusId && (handledFocus === focusId || (loaded && focusIndex < 0))) onFocusDone();
  }, [focusId, handledFocus, loaded, focusIndex, onFocusDone]);

  const current = stories.find((s) => s.id === active?.id);
  const toDelete = stories.find((s) => s.id === deleteId);
  const paged = paginate(
    stories.filter((s) => inFilter(s, filter)),
    page,
    PAGE_SIZE,
  );

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await remove(deleteId);
      notify({ kind: 'success', title: t('MINE_DELETED') });
    } catch (error) {
      const locked = error instanceof ApiError && error.status === 409;
      notify({ kind: 'error', title: t(locked ? 'MINE_LOCKED_ERROR' : 'MINE_DELETE_ERROR') });
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  }

  if (stories.length === 0) return null;

  return (
    <Section id="my-stories" title={t('MINE_TITLE')} lead={t('MINE_LEAD')}>
      <FilterTabs
        value={filter}
        onChange={(next) => {
          setFilter(next);
          setPage(1);
          setHighlight(null);
        }}
        options={FILTERS.map(({ id, labelKey }) => ({
          id,
          label: t(labelKey),
          count: stories.filter((s) => inFilter(s, id)).length,
        }))}
      />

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
              highlighted={highlight?.id === story.id}
              onView={() =>
                setActive({
                  id: story.id,
                  // A returned story has nothing to "view" first: the note and the form are one modal.
                  mode: story.status === 'returned' ? 'edit' : 'view',
                  fromView: false,
                })
              }
            >
              {/* Approved or rejected stories are part of the record: no editing, no withdrawing. */}
              {canAuthorChange(story.status) && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setActive({ id: story.id, mode: 'edit', fromView: false })}
                    aria-label={`${t('MINE_EDIT')}: ${story.title}`}
                    className="hover:text-primary"
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeleteId(story.id)}
                    aria-label={`${t('MINE_DELETE')}: ${story.title}`}
                    className="hover:text-destructive"
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </>
              )}
            </RequestRow>
          ))}
        </ul>
      )}

      <Pagination page={paged.page} pageCount={paged.pageCount} onChange={setPage} />

      {current && active?.mode === 'view' && (
        <ViewDialog
          story={current}
          lang={lang}
          onClose={() => setActive(null)}
          onEdit={() => setActive({ id: current.id, mode: 'edit', fromView: true })}
        />
      )}
      {current && active?.mode === 'edit' && (
        <EditDialog
          story={current}
          update={update}
          onSaved={() => setActive({ id: current.id, mode: 'view', fromView: true })}
          onCancel={() =>
            setActive(active.fromView ? { id: current.id, mode: 'view', fromView: true } : null)
          }
        />
      )}

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title={t('MINE_DELETE_TITLE')}
        description={t('MINE_DELETE_BODY', { title: toDelete?.title ?? '' })}
        confirmLabel={deleting ? t('MINE_DELETING') : t('MINE_DELETE')}
        cancelLabel={t('CANCEL')}
        onConfirm={confirmDelete}
        destructive
        busy={deleting}
      />
    </Section>
  );
}

/** Shared by the author's and the moderator's view of one story. */
export function StoryDetails({ story, lang }: { story: MyStoryDto; lang: string }) {
  const { t } = useTranslate('stories');

  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Detail label={t('DETAIL_PUBLIC_NAME')}>
          {story.isAnonymous ? t('DETAIL_ANONYMOUS') : story.displayName}
        </Detail>
        <Detail label={t('SUBMIT_FIELDS_AGE_RANGE')}>{story.ageRange || '—'}</Detail>
      </dl>

      <TextBlock label={t('SUBMIT_FIELDS_BODY')}>{story.body}</TextBlock>

      <ReviewNote story={story} lang={lang} />
    </>
  );
}

/**
 * The team's note: why it was rejected, what to change, or — on a resent story, for
 * moderators — what was asked last time. Nothing for a story never reviewed.
 */
export function ReviewNote({ story, lang }: { story: MyStoryDto; lang: string }) {
  const { t } = useTranslate('stories');
  if (story.status === 'approved') return null;

  return (
    <ReplyBox
      request={{ reply: story.moderatorNote, repliedAt: story.reviewedAt }}
      lang={lang}
      title={t(
        story.status === 'rejected'
          ? 'DETAIL_REJECT_REASON'
          : story.status === 'returned'
            ? 'DETAIL_RETURN_REASON'
            : 'DETAIL_PREVIOUS_NOTE',
      )}
      tone={story.status === 'rejected' ? 'bad' : 'warn'}
    />
  );
}

function ViewDialog({
  story,
  lang,
  onClose,
  onEdit,
}: {
  story: MyStoryDto;
  lang: string;
  onClose: () => void;
  onEdit: () => void;
}) {
  const { t } = useTranslate('stories');
  const pending = canAuthorChange(story.status);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={MODAL}>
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

        <StoryDetails story={story} lang={lang} />

        <p className="text-xs text-muted-foreground">
          {t(
            pending
              ? 'MINE_PENDING_NOTE'
              : story.status === 'approved'
                ? 'MINE_APPROVED_NOTE'
                : 'MINE_REJECTED_NOTE',
          )}
        </p>

        <DialogFooter className={MODAL_FOOTER}>
          <Button variant="outline" onClick={onClose}>
            {t('CLOSE')}
          </Button>
          {pending && (
            <Button onClick={onEdit}>
              <Pencil aria-hidden />
              {t('MINE_EDIT')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditDialog({
  story,
  update,
  onSaved,
  onCancel,
}: {
  story: MyStoryDto;
  update: (id: string, input: StoryInput) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t, lang } = useTranslate('stories');
  // Sent back for changes: saving resends it, so the modal says so and leads with the note.
  const revising = story.status === 'returned';
  const [values, setValues] = useState<StoryInput>({
    displayName: story.displayName,
    ageRange: story.ageRange ?? '',
    title: story.title,
    body: story.body,
    isAnonymous: story.isAnonymous,
  });
  const form = useStoryFields(values, setValues, 'edit-story');
  const [saving, setSaving] = useState(false);
  const next = trimmedStory(values);
  const changed =
    next.isAnonymous !== story.isAnonymous ||
    next.displayName !== story.displayName ||
    next.ageRange !== (story.ageRange ?? '') ||
    next.title !== story.title ||
    next.body !== story.body;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.valid || !changed || saving) return;

    setSaving(true);
    try {
      await update(story.id, next);
      notify({ kind: 'success', title: t(revising ? 'MINE_RESENT' : 'MINE_SAVED') });
      onSaved();
    } catch (error) {
      // 409: it was reviewed after this page loaded.
      const locked = error instanceof ApiError && error.status === 409;
      notify({ kind: 'error', title: t(locked ? 'MINE_LOCKED_ERROR' : 'MINE_EDIT_ERROR') });
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className={cn(MODAL, revising && 'sm:max-w-2xl')} showCloseButton={!saving}>
        <form noValidate onSubmit={onSubmit} className="grid min-w-0 gap-5">
          <DialogHeader className={cn('pe-8', revising && 'gap-3')}>
            {revising && (
              <div>
                <StatusBadge status="returned" />
              </div>
            )}
            <DialogTitle className="text-xl leading-snug font-semibold">
              {t(revising ? 'MINE_REVISE_TITLE' : 'MINE_EDIT_TITLE')}
            </DialogTitle>
            <DialogDescription>
              {revising
                ? t('MINE_REVISE_LEAD', { date: formatServerDate(story.createdAt, lang, true) })
                : t('MINE_EDIT_LEAD')}
            </DialogDescription>
          </DialogHeader>

          {revising && (
            <>
              <ReviewNote story={story} lang={lang} />
              {/* A labelled rule between what was asked and the answer to it. */}
              <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground">
                <span className="h-px grow bg-border" />
                <span className="flex items-center gap-1.5">
                  <Pencil aria-hidden className="size-3.5 text-primary" />
                  {t('MINE_REVISE_DIVIDER')}
                </span>
                <span className="h-px grow bg-border" />
              </div>
            </>
          )}

          <fieldset
            disabled={saving}
            className={cn(
              'min-w-0 space-y-4',
              revising && 'rounded-2xl border border-border bg-muted/25 p-4 sm:p-5',
            )}
          >
            <StoryFields form={form} idPrefix="edit-story" />
          </fieldset>

          {revising && !changed && (
            <p className="-mt-2 text-xs text-muted-foreground">{t('MINE_REVISE_HINT')}</p>
          )}

          <DialogFooter className={MODAL_FOOTER}>
            <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
              {t('CANCEL')}
            </Button>
            <Button type="submit" disabled={!form.valid || !changed || saving}>
              {revising && <SendHorizontal aria-hidden className="rtl:-scale-x-100" />}
              {saving
                ? t(revising ? 'MINE_RESENDING' : 'MINE_SAVING')
                : t(revising ? 'MINE_RESEND' : 'MINE_SAVE')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
