import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { ContactFields } from '@/components/about/ContactFields';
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
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CONTACT_KEYS, trimmedContact, useContactFields } from '@/hooks/useContactFields';
import { useTranslate } from '@/i18n';
import { ApiError, type ContactInput, type ContactRequestDto } from '@/lib/api';
import { notify } from '@/lib/notify';
import { formatServerDate, paginate } from '@/lib/utils';

type Filter = 'all' | 'waiting' | 'answered';
const FILTERS: { id: Filter; labelKey: string }[] = [
  { id: 'all', labelKey: 'REQUESTS_FILTER_ALL' },
  { id: 'waiting', labelKey: 'REQUESTS_STATUS_PENDING' },
  { id: 'answered', labelKey: 'REQUESTS_STATUS_HANDLED' },
];
const inFilter = (request: ContactRequestDto, filter: Filter) =>
  filter === 'all' || (filter === 'answered') === request.handled;
const statusOf = (request: ContactRequestDto) => (request.handled ? 'answered' : 'waiting');

// ponytail: filtering and paging happen in the browser over the user's whole list. Fine for
// a few dozen requests each; move both to the API if someone ever has hundreds.
const PAGE_SIZE = 5;

type Active = { id: string; mode: 'view' | 'edit'; fromView: boolean };

/**
 * "Your requests" — its own section, shown once the signed-in user has sent one.
 * One row per request, filtered by status and paged. A row opens a details modal;
 * a waiting request can be edited or deleted, an answered one is read-only.
 *
 * `focusId` asks for one request from outside — just sent, or opened from a
 * notification (`openFocused`). Once handled, the section calls `onFocusDone`.
 */
export function RequestsSection({
  requests,
  loaded,
  update,
  remove,
  focusId,
  openFocused,
  onFocusDone,
}: {
  requests: ContactRequestDto[];
  loaded: boolean;
  update: (id: string, input: ContactInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
  focusId: string | null;
  openFocused: boolean;
  onFocusDone: () => void;
}) {
  const { t, lang } = useTranslate('about');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<Active | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  // A fresh object each time, so the scroll runs again even for the same request.
  const [highlight, setHighlight] = useState<{ id: string } | null>(null);
  const [handledFocus, setHandledFocus] = useState<string | null>(null);

  // Show the asked-for request: its page under "All", flashed, and opened if wanted.
  // Adjusted during render (not in an effect) so it lands in the same paint.
  const focusIndex = focusId ? requests.findIndex((r) => r.id === focusId) : -1;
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

  // Done with it — or it does not exist (deleted, or someone else's link): let it go.
  useEffect(() => {
    if (focusId && (handledFocus === focusId || (loaded && focusIndex < 0))) onFocusDone();
  }, [focusId, handledFocus, loaded, focusIndex, onFocusDone]);

  const current = requests.find((r) => r.id === active?.id);
  const toDelete = requests.find((r) => r.id === deleteId);
  const paged = paginate(
    requests.filter((r) => inFilter(r, filter)),
    page,
    PAGE_SIZE,
  );

  function chooseFilter(next: Filter) {
    setFilter(next);
    setPage(1);
    setHighlight(null);
  }

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await remove(deleteId);
      notify({ kind: 'success', title: t('REQUESTS_DELETED') });
    } catch (error) {
      const locked = error instanceof ApiError && error.status === 409;
      notify({
        kind: 'error',
        title: t(locked ? 'REQUESTS_LOCKED_ERROR' : 'REQUESTS_DELETE_ERROR'),
      });
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  }

  if (requests.length === 0) return null;

  return (
    <Section id="requests" muted title={t('REQUESTS_TITLE')} lead={t('REQUESTS_LEAD')}>
      <FilterTabs
        value={filter}
        onChange={chooseFilter}
        options={FILTERS.map(({ id, labelKey }) => ({
          id,
          label: t(labelKey),
          count: requests.filter((r) => inFilter(r, id)).length,
        }))}
      />

      {paged.rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center text-sm text-muted-foreground">
          {t('REQUESTS_EMPTY_FILTER')}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {paged.rows.map((request) => (
            <RequestRow
              key={request.id}
              request={request}
              status={statusOf(request)}
              lang={lang}
              highlighted={highlight?.id === request.id}
              onView={() => setActive({ id: request.id, mode: 'view', fromView: false })}
            >
              {/* Answered requests are part of the record: no editing, no deleting. */}
              {!request.handled && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setActive({ id: request.id, mode: 'edit', fromView: false })}
                    aria-label={`${t('REQUESTS_EDIT')}: ${request.subject}`}
                    className="hover:text-primary"
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setDeleteId(request.id)}
                    aria-label={`${t('REQUESTS_DELETE')}: ${request.subject}`}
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
          request={current}
          lang={lang}
          onClose={() => setActive(null)}
          onEdit={() => setActive({ id: current.id, mode: 'edit', fromView: true })}
        />
      )}
      {current && active?.mode === 'edit' && (
        <EditDialog
          request={current}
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
        title={t('REQUESTS_DELETE_TITLE')}
        description={t('REQUESTS_DELETE_BODY', { subject: toDelete?.subject ?? '' })}
        confirmLabel={deleting ? t('REQUESTS_DELETING') : t('REQUESTS_DELETE')}
        cancelLabel={t('CONTACT_CONFIRM_CANCEL')}
        onConfirm={confirmDelete}
        destructive
        busy={deleting}
      />
    </Section>
  );
}

function ViewDialog({
  request,
  lang,
  onClose,
  onEdit,
}: {
  request: ContactRequestDto;
  lang: string;
  onClose: () => void;
  onEdit: () => void;
}) {
  const { t } = useTranslate('about');

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={MODAL}>
        <DialogHeader className="gap-3 pe-8">
          <div>
            <StatusBadge status={statusOf(request)} />
          </div>
          <DialogTitle className="text-xl leading-snug font-semibold wrap-anywhere">
            {request.subject}
          </DialogTitle>
          <DialogDescription>
            {t('REQUESTS_SENT_ON', { date: formatServerDate(request.createdAt, lang, true) })}
            {request.updatedAt &&
              ` · ${t('REQUESTS_EDITED_ON', { date: formatServerDate(request.updatedAt, lang, true) })}`}
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label={t('CONTACT_FIELDS_NAME')}>{request.name}</Detail>
          <Detail label={t('CONTACT_FIELDS_EMAIL')} latin>
            {request.email}
          </Detail>
        </dl>

        <TextBlock label={t('CONTACT_FIELDS_MESSAGE')}>{request.message}</TextBlock>

        <ReplyBox request={request} lang={lang} />

        {request.handled && (
          <p className="text-xs text-muted-foreground">{t('REQUESTS_LOCKED_NOTE')}</p>
        )}

        <DialogFooter className={MODAL_FOOTER}>
          <Button variant="outline" onClick={onClose}>
            {t('REQUESTS_CLOSE')}
          </Button>
          {!request.handled && (
            <Button onClick={onEdit}>
              <Pencil aria-hidden />
              {t('REQUESTS_EDIT')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditDialog({
  request,
  update,
  onSaved,
  onCancel,
}: {
  request: ContactRequestDto;
  update: (id: string, input: ContactInput) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslate('about');
  const [values, setValues] = useState<ContactInput>({
    name: request.name,
    email: request.email,
    subject: request.subject,
    message: request.message,
  });
  const form = useContactFields(values, setValues, 'edit-request');
  const [saving, setSaving] = useState(false);
  const changed = CONTACT_KEYS.some((key) => values[key].trim() !== request[key]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.valid || !changed || saving) return;

    setSaving(true);
    try {
      await update(request.id, trimmedContact(values));
      notify({ kind: 'success', title: t('REQUESTS_SAVED') });
      onSaved();
    } catch (error) {
      // 409: the team answered it after this page loaded.
      const locked = error instanceof ApiError && error.status === 409;
      notify({
        kind: 'error',
        title: t(locked ? 'REQUESTS_LOCKED_ERROR' : 'REQUESTS_EDIT_ERROR'),
      });
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className={MODAL} showCloseButton={!saving}>
        <form noValidate onSubmit={onSubmit} className="grid gap-5">
          <DialogHeader className="pe-8">
            <DialogTitle className="text-xl leading-snug font-semibold">
              {t('REQUESTS_EDIT_TITLE')}
            </DialogTitle>
            <DialogDescription>{t('REQUESTS_EDIT_LEAD')}</DialogDescription>
          </DialogHeader>

          <fieldset disabled={saving} className="min-w-0 space-y-4">
            <ContactFields form={form} idPrefix="edit-request" />
          </fieldset>

          <DialogFooter className={MODAL_FOOTER}>
            <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
              {t('CONTACT_CONFIRM_CANCEL')}
            </Button>
            <Button type="submit" disabled={!form.valid || !changed || saving}>
              {saving ? t('REQUESTS_SAVING') : t('REQUESTS_SAVE')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
