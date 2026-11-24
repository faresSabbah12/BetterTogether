import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Loader2, Pencil, RefreshCw, Save, Send, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Callout, PageHero, Section } from '@/components/common/Page';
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
  type RequestStatus,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { adminContactApi, ApiError, isApiConfigured, type ContactRequestDto } from '@/lib/api';
import { notify } from '@/lib/notify';
import { formatServerDate, paginate, parseServerDate } from '@/lib/utils';

// Mirrors ContactReply in the API's Contracts.cs.
const REPLY_MIN = 2;
const REPLY_MAX = 2000;

type Filter = 'new' | 'all' | 'answered';
const FILTERS: { id: Filter; labelKey: string }[] = [
  { id: 'all', labelKey: 'REQUESTS_FILTER_ALL' },
  { id: 'new', labelKey: 'ADMIN_REQUESTS_STATUS_NEW' },
  { id: 'answered', labelKey: 'REQUESTS_STATUS_HANDLED' },
];
const statusOf = (r: ContactRequestDto): RequestStatus =>
  r.handled ? 'answered' : r.seenAt ? 'waiting' : 'new';
const inFilter = (r: ContactRequestDto, filter: Filter) =>
  filter === 'all' || statusOf(r) === (filter === 'new' ? 'new' : 'answered');

// ponytail: the whole inbox is loaded and paged in the browser. Fine for hundreds of
// requests; page on the server (skip/take + status filter) past a few thousand.
const PAGE_SIZE = 10;

const errorKey = (error: unknown) =>
  ({ 401: 'ADMIN_ERROR_401', 403: 'ADMIN_ERROR_403' })[
    error instanceof ApiError ? error.status : -1
  ] ?? 'ADMIN_ERROR_GENERIC';

/**
 * Every user's contact requests, at `/admin/requests` behind `RequireAdmin`.
 * Opening one marks it seen; a reply answers it, locks it, and notifies its sender.
 */
export default function AdminRequests() {
  const { t, lang } = useTranslate('about');
  const { t: ta } = useTranslate('auth');
  const { t: tc } = useTranslate();
  const { getToken } = useAuth();
  const [items, setItems] = useState<ContactRequestDto[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // bump to reload
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [nameInput, setNameInput] = useState('');
  const [name, setName] = useState(''); // nameInput, debounced and normalised
  const [date, setDate] = useState(''); // YYYY-MM-DD, '' = any day
  const [openId, setOpenId] = useState<string | null>(null);
  const [editOnOpen, setEditOnOpen] = useState(false); // row's pencil: open straight into edit mode
  // Unsent replies, per request: closing the modal by accident loses nothing.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  usePageMeta(`${t('ADMIN_REQUESTS_TITLE')} — ${tc('BRAND_NAME')}`);

  useEffect(() => {
    if (!isApiConfigured) return;
    let stale = false;
    (async () => {
      try {
        const list = await adminContactApi(await getToken()).list();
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

  // Debounced: the list filters 300 ms after the last keystroke, not on every one.
  useEffect(() => {
    const id = window.setTimeout(() => {
      setName(nameInput.trim().toLowerCase());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [nameInput]);

  const matching = items.filter(
    (r) =>
      r.name.toLowerCase().includes(name) &&
      // en-CA formats as YYYY-MM-DD, the value format of <input type="date">; local day, like the picker.
      (!date || parseServerDate(r.createdAt).toLocaleDateString('en-CA') === date),
  );
  const paged = paginate(
    matching.filter((r) => inFilter(r, filter)),
    page,
    PAGE_SIZE,
  );
  const current = items.find((r) => r.id === openId);
  const filtered = nameInput !== '' || date !== '';

  function clearFilters() {
    setNameInput('');
    setName(''); // don't wait for the debounce
    setDate('');
    setPage(1);
  }

  async function open(request: ContactRequestDto, edit = false) {
    setEditOnOpen(edit);
    setOpenId(request.id);
    if (request.seenAt) return;
    // Optimistic: it leaves "New" at once. If the call fails it is simply new again next load.
    const now = new Date().toISOString();
    setItems((list) => list.map((r) => (r.id === request.id ? { ...r, seenAt: now } : r)));
    try {
      await adminContactApi(await getToken()).seen(request.id);
    } catch {
      /* see above */
    }
  }

  function replied(updated: ContactRequestDto) {
    setItems((list) => list.map((r) => (r.id === updated.id ? updated : r)));
    setDrafts((all) => {
      const next = { ...all };
      delete next[updated.id];
      return next;
    });
  }

  return (
    <>
      <PageHero
        eyebrow={t('ADMIN_REQUESTS_EYEBROW')}
        title={t('ADMIN_REQUESTS_TITLE')}
        lead={t('ADMIN_REQUESTS_LEAD')}
      />
      <Section>
        {!isApiConfigured ? (
          <Callout variant="warn" title={ta('ADMIN_API_MISSING_TITLE')} className="max-w-3xl">
            <p>{ta('ADMIN_API_MISSING_BODY')}</p>
          </Callout>
        ) : status === 'loading' ? (
          <p className="flex items-center gap-2 text-muted-foreground" aria-live="polite">
            <Loader2 aria-hidden className="size-4 animate-spin" />
            {t('ADMIN_REQUESTS_LOADING')}
          </p>
        ) : status === 'error' ? (
          <Callout variant="urgent" title={t('ADMIN_REQUESTS_ERROR_TITLE')} className="max-w-3xl">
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
                  count: matching.filter((r) => inFilter(r, id)).length,
                }))}
              />
              <Button variant="outline" onClick={() => setVersion((v) => v + 1)}>
                <RefreshCw aria-hidden />
                {ta('REFRESH')}
              </Button>
            </div>

            <div className="mt-4 grid gap-3 sm:max-w-2xl sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="filter-name">{t('ADMIN_REQUESTS_FILTER_NAME')}</Label>
                <Input
                  id="filter-name"
                  type="search"
                  value={nameInput}
                  onChange={(event) => setNameInput(event.target.value)}
                  placeholder={t('ADMIN_REQUESTS_FILTER_NAME_PH')}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="filter-date">{t('ADMIN_REQUESTS_FILTER_DATE')}</Label>
                <Input
                  id="filter-date"
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <Button
                variant="outline"
                className="self-end"
                disabled={!filtered}
                onClick={clearFilters}
              >
                <X aria-hidden />
                {t('ADMIN_REQUESTS_FILTER_CLEAR')}
              </Button>
            </div>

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
                    showSender
                    onView={() => open(request)}
                  >
                    {request.handled && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => open(request, true)}
                        aria-label={`${t('ADMIN_REQUESTS_EDIT')}: ${request.subject}`}
                        className="hover:text-primary"
                      >
                        <Pencil aria-hidden />
                      </Button>
                    )}
                  </RequestRow>
                ))}
              </ul>
            )}

            <Pagination page={paged.page} pageCount={paged.pageCount} onChange={setPage} />
          </>
        )}
      </Section>

      {current && (
        <RequestDialog
          request={current}
          lang={lang}
          startEditing={editOnOpen}
          draft={drafts[current.id] ?? ''}
          setDraft={(text) => setDrafts((all) => ({ ...all, [current.id]: text }))}
          onClose={() => setOpenId(null)}
          onReplied={replied}
          onConflict={() => setVersion((v) => v + 1)}
        />
      )}
    </>
  );
}

function RequestDialog({
  request,
  lang,
  startEditing,
  draft,
  setDraft,
  onClose,
  onReplied,
  onConflict,
}: {
  request: ContactRequestDto;
  lang: string;
  startEditing: boolean;
  draft: string;
  setDraft: (text: string) => void;
  onClose: () => void;
  onReplied: (updated: ContactRequestDto) => void;
  onConflict: () => void;
}) {
  const { t } = useTranslate('about');
  const { getToken } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  // Editing an answered request: the textarea holds the new text, seeded from the old reply.
  const [editing, setEditing] = useState(startEditing && request.handled);
  const [editText, setEditText] = useState(request.reply ?? '');
  const composing = !request.handled || editing;
  const text = request.handled ? editText : draft;
  const valid = text.trim().length >= REPLY_MIN;

  async function send() {
    setSending(true);
    try {
      const api = adminContactApi(await getToken());
      onReplied(
        await (request.handled
          ? api.editReply(request.id, text.trim())
          : api.reply(request.id, text.trim())),
      );
      notify({
        kind: 'success',
        title: t(request.handled ? 'ADMIN_REQUESTS_EDIT_SAVED' : 'ADMIN_REQUESTS_SENT'),
      });
      setEditing(false);
    } catch (error) {
      const taken = error instanceof ApiError && error.status === 409;
      notify({
        kind: 'error',
        title: t(taken ? 'ADMIN_REQUESTS_ALREADY' : 'ADMIN_REQUESTS_SEND_ERROR'),
      });
      if (taken) onConflict(); // reload: shows the other admin's reply
    } finally {
      setSending(false);
      setConfirming(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !sending && onClose()}>
      <DialogContent className={MODAL} showCloseButton={!sending}>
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
            <a href={`mailto:${request.email}`} className="hover:text-primary hover:underline">
              {request.email}
            </a>
          </Detail>
        </dl>

        <TextBlock label={t('ADMIN_REQUESTS_MESSAGE')}>{request.message}</TextBlock>

        {!composing ? (
          <ReplyBox request={request} lang={lang} />
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="admin-reply">{t('ADMIN_REQUESTS_REPLY_LABEL')}</Label>
            <Textarea
              id="admin-reply"
              rows={5}
              maxLength={REPLY_MAX}
              value={text}
              disabled={sending}
              onChange={(event) =>
                request.handled ? setEditText(event.target.value) : setDraft(event.target.value)
              }
              aria-describedby="admin-reply-hint"
              className="max-h-72 resize-y wrap-anywhere"
            />
            <div className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
              <p id="admin-reply-hint">{!request.handled && t('ADMIN_REQUESTS_REPLY_HINT')}</p>
              <span className="latin shrink-0" aria-live="polite">
                {text.length}/{REPLY_MAX}
              </span>
            </div>
          </div>
        )}

        <DialogFooter className={MODAL_FOOTER}>
          <Button
            variant="outline"
            disabled={sending}
            onClick={editing ? () => setEditing(false) : onClose}
          >
            {editing ? t('CONTACT_CONFIRM_CANCEL') : t('REQUESTS_CLOSE')}
          </Button>
          {!request.handled && (
            <Button disabled={!valid || sending} onClick={() => setConfirming(true)}>
              <Send aria-hidden className="rtl:-scale-x-100" />
              {t('ADMIN_REQUESTS_REPLY_SEND')}
            </Button>
          )}
          {request.handled && !editing && (
            <Button
              onClick={() => {
                setEditText(request.reply ?? '');
                setEditing(true);
              }}
            >
              <Pencil aria-hidden />
              {t('ADMIN_REQUESTS_EDIT')}
            </Button>
          )}
          {editing && (
            <Button disabled={!valid || sending || text.trim() === request.reply} onClick={send}>
              {sending ? <Loader2 aria-hidden className="animate-spin" /> : <Save aria-hidden />}
              {t('ADMIN_REQUESTS_EDIT_SAVE')}
            </Button>
          )}
        </DialogFooter>

        <ConfirmDialog
          open={confirming}
          onOpenChange={(open) => !open && setConfirming(false)}
          title={t('ADMIN_REQUESTS_CONFIRM_TITLE')}
          description={t('ADMIN_REQUESTS_CONFIRM_BODY', { name: request.name })}
          confirmLabel={
            sending ? t('ADMIN_REQUESTS_REPLY_SENDING') : t('ADMIN_REQUESTS_REPLY_SEND')
          }
          cancelLabel={t('CONTACT_CONFIRM_CANCEL')}
          onConfirm={send}
          busy={sending}
        />
      </DialogContent>
    </Dialog>
  );
}
