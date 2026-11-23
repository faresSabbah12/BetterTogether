import { useState } from 'react';
import { CircleCheck, Clock, Eye, Pencil, Trash2 } from 'lucide-react';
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
import { cn } from '@/lib/utils';

/** The server stores UTC but sends it without a "Z"; without one the browser would read it as local. */
const toDate = (iso: string) => new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`);

const formatDate = (iso: string, lang: string, withTime = false) =>
  toDate(iso).toLocaleString(lang, {
    dateStyle: 'medium',
    ...(withTime && { timeStyle: 'short' }),
  });

type Active = { id: string; mode: 'view' | 'edit'; fromView: boolean };

/**
 * "Your requests" — its own section, shown once the signed-in user has sent one.
 * A card opens a details modal; from there (or straight from the card) a request
 * can be edited until the team handles it, or deleted.
 */
export function RequestsSection({
  requests,
  update,
  remove,
}: {
  requests: ContactRequestDto[];
  update: (id: string, input: ContactInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
}) {
  const { t, lang } = useTranslate('about');
  const [active, setActive] = useState<Active | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const current = requests.find((r) => r.id === active?.id);
  const toDelete = requests.find((r) => r.id === deleteId);

  async function confirmDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await remove(deleteId);
      notify({ kind: 'success', title: t('REQUESTS_DELETED') });
    } catch {
      notify({ kind: 'error', title: t('REQUESTS_DELETE_ERROR') });
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  }

  if (requests.length === 0) return null;

  return (
    <Section id="requests" muted title={t('REQUESTS_TITLE')} lead={t('REQUESTS_LEAD')}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {requests.map((request) => (
          <RequestCard
            key={request.id}
            request={request}
            lang={lang}
            onView={() => setActive({ id: request.id, mode: 'view', fromView: false })}
            onEdit={() => setActive({ id: request.id, mode: 'edit', fromView: false })}
            onDelete={() => setDeleteId(request.id)}
          />
        ))}
      </ul>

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

function RequestCard({
  request,
  lang,
  onView,
  onEdit,
  onDelete,
}: {
  request: ContactRequestDto;
  lang: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslate('about');
  const label = (key: string) => `${t(key)}: ${request.subject}`;

  return (
    <li className="relative min-w-0 rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-sm font-semibold">
          {/* The title is the card's one big click target: its ::after stretches over the card. */}
          <button
            type="button"
            onClick={onView}
            className="cursor-pointer break-words text-start outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/40"
          >
            {request.subject}
          </button>
        </h3>
        <StatusBadge handled={request.handled} />
      </div>

      <p className="mt-2 line-clamp-3 break-words text-sm leading-[1.9] text-foreground/80">
        {request.message}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{formatDate(request.createdAt, lang)}</p>
        {/* z-10: above the stretched title button, so each icon is its own target. */}
        <div className="relative z-10 flex items-center gap-0.5 text-muted-foreground">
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
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onEdit}
            disabled={request.handled}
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
        </div>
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
          <DialogTitle className="break-words text-xl leading-snug font-semibold">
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
          <div className="mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-border bg-muted/40 p-4 text-sm leading-[1.9] break-words whitespace-pre-wrap">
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
          <Button onClick={onEdit} disabled={request.handled}>
            <Pencil aria-hidden />
            {t('REQUESTS_EDIT')}
          </Button>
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
      // 409: the team handled it after this page loaded.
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
