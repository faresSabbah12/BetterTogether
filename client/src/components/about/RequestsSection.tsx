import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleCheck, Clock, Eye, Pencil, Trash2 } from 'lucide-react';
import { ContactFields } from '@/components/about/ContactFields';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Section } from '@/components/common/Page';
import { Badge } from '@/components/ui/badge';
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
import { cn, parseServerDate } from '@/lib/utils';

const formatDate = (iso: string, lang: string, withTime = false) =>
  parseServerDate(iso).toLocaleString(lang, {
    dateStyle: 'medium',
    ...(withTime && { timeStyle: 'short' }),
  });

type Filter = 'all' | 'waiting' | 'answered';
const FILTERS: { id: Filter; labelKey: string }[] = [
  { id: 'all', labelKey: 'REQUESTS_FILTER_ALL' },
  { id: 'waiting', labelKey: 'REQUESTS_STATUS_PENDING' },
  { id: 'answered', labelKey: 'REQUESTS_STATUS_HANDLED' },
];
const inFilter = (request: ContactRequestDto, filter: Filter) =>
  filter === 'all' || (filter === 'answered') === request.handled;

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

  const visible = requests.filter((r) => inFilter(r, filter));
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount); // a delete can empty the last page
  const rows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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
      <div
        role="group"
        aria-label={t('REQUESTS_FILTER_LABEL')}
        className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1"
      >
        {FILTERS.map(({ id, labelKey }) => {
          const selected = filter === id;
          const count = requests.filter((r) => inFilter(r, id)).length;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => chooseFilter(id)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
                selected
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-foreground/75 hover:bg-accent hover:text-accent-foreground',
              )}
            >
              {t(labelKey)}
              <span
                className={cn(
                  'latin rounded-full px-1.5 text-xs',
                  selected ? 'bg-primary-foreground/20' : 'bg-muted text-muted-foreground',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-10 text-center text-sm text-muted-foreground">
          {t('REQUESTS_EMPTY_FILTER')}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((request) => (
            <RequestRow
              key={request.id}
              request={request}
              lang={lang}
              highlighted={highlight?.id === request.id}
              onView={() => setActive({ id: request.id, mode: 'view', fromView: false })}
              onEdit={() => setActive({ id: request.id, mode: 'edit', fromView: false })}
              onDelete={() => setDeleteId(request.id)}
            />
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <nav
          aria-label={t('REQUESTS_PAGES_LABEL')}
          className="mt-4 flex items-center justify-between gap-3"
        >
          <Button
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
            {t('REQUESTS_PREV')}
          </Button>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {t('REQUESTS_PAGE_OF', { page: currentPage, pages: pageCount })}
          </p>
          <Button
            variant="outline"
            disabled={currentPage === pageCount}
            onClick={() => setPage(currentPage + 1)}
          >
            {t('REQUESTS_NEXT')}
            <ChevronRight aria-hidden className="rtl:-scale-x-100" />
          </Button>
        </nav>
      )}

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

function StatusBadge({ handled }: { handled: boolean }) {
  const { t } = useTranslate('about');
  const Icon = handled ? CircleCheck : Clock;

  return (
    <Badge
      variant={handled ? 'default' : 'secondary'}
      className={cn(handled && 'bg-success-soft text-success')}
    >
      <Icon aria-hidden />
      {handled ? t('REQUESTS_STATUS_HANDLED') : t('REQUESTS_STATUS_PENDING')}
    </Badge>
  );
}

function RequestRow({
  request,
  lang,
  highlighted,
  onView,
  onEdit,
  onDelete,
}: {
  request: ContactRequestDto;
  lang: string;
  highlighted: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslate('about');
  const label = (key: string) => `${t(key)}: ${request.subject}`;

  return (
    <li
      id={`request-${request.id}`}
      className={cn(
        'relative flex scroll-mt-24 flex-col gap-3 px-5 py-4 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:gap-5',
        highlighted && 'animate-row-flash',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge handled={request.handled} />
          <span className="text-xs text-muted-foreground">
            {formatDate(request.createdAt, lang)}
            {request.updatedAt && ` · ${t('REQUESTS_EDITED')}`}
          </span>
        </div>
        <h3 className="mt-1.5 text-sm font-semibold">
          {/* The subject is the row's one big click target: its ::after stretches over the row. */}
          <button
            type="button"
            onClick={onView}
            className="cursor-pointer text-start break-words outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/40 focus-visible:after:ring-inset"
          >
            {request.subject}
          </button>
        </h3>
        <p className="mt-0.5 truncate text-sm text-foreground/70">{request.message}</p>
      </div>

      {/* z-10: above the stretched subject button, so each icon is its own target. */}
      <div className="relative z-10 flex shrink-0 items-center gap-0.5 self-end text-muted-foreground sm:self-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onView}
          aria-label={label('REQUESTS_VIEW')}
          className="hover:text-primary"
        >
          <Eye aria-hidden />
        </Button>
        {/* Answered requests are part of the record: no editing, no deleting. */}
        {!request.handled && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onEdit}
              aria-label={label('REQUESTS_EDIT')}
              className="hover:text-primary"
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onDelete}
              aria-label={label('REQUESTS_DELETE')}
              className="hover:text-destructive"
            >
              <Trash2 aria-hidden />
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

const MODAL = 'max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-6 sm:max-w-lg';
const MODAL_FOOTER = '-mx-6 -mb-6 px-6 py-4';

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
            <StatusBadge handled={request.handled} />
          </div>
          <DialogTitle className="text-xl leading-snug font-semibold break-words">
            {request.subject}
          </DialogTitle>
          <DialogDescription>
            {t('REQUESTS_SENT_ON', { date: formatDate(request.createdAt, lang, true) })}
            {request.updatedAt &&
              ` · ${t('REQUESTS_EDITED_ON', { date: formatDate(request.updatedAt, lang, true) })}`}
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 sm:grid-cols-2">
          <Detail label={t('CONTACT_FIELDS_NAME')}>{request.name}</Detail>
          <Detail label={t('CONTACT_FIELDS_EMAIL')} latin>
            {request.email}
          </Detail>
        </dl>

        <div>
          <p className="text-xs text-muted-foreground">{t('CONTACT_FIELDS_MESSAGE')}</p>
          <div className="mt-1.5 max-h-64 overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-muted/40 p-4 text-sm leading-[1.9] break-all whitespace-pre-wrap">
            {request.message}
          </div>
        </div>

        {request.handled && (
          <p className="rounded-xl bg-success-soft/60 px-4 py-3 text-sm text-success">
            {t('REQUESTS_LOCKED_NOTE')}
          </p>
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

function Detail({
  label,
  latin,
  children,
}: {
  label: string;
  latin?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/50 px-3.5 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('mt-0.5 text-sm font-medium break-words', latin && 'latin break-all')}>
        {children}
      </dd>
    </div>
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
