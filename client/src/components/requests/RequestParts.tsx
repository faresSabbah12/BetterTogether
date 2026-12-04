import { CircleCheck, CircleX, Clock, Eye, MessageSquareReply, Sparkle, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/i18n';
import type { ContactRequestDto } from '@/lib/api';
import { cn, formatServerDate } from '@/lib/utils';

/**
 * Pieces shared by the request lists: contact ("Your requests" on /about, /admin/requests)
 * and stories ("Your stories" on /stories, /admin/stories).
 */

export type RequestStatus = 'new' | 'waiting' | 'answered' | 'approved' | 'rejected' | 'returned';

/** What a row shows. Stories map title/body onto subject/message. */
export type RowItem = Pick<
  ContactRequestDto,
  'id' | 'name' | 'subject' | 'message' | 'createdAt' | 'updatedAt'
>;

export const MODAL = 'max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-6 sm:max-w-lg';
export const MODAL_FOOTER = '-mx-6 -mb-6 px-6 py-4';

const STATUS = {
  new: { icon: Sparkle, key: 'ADMIN_REQUESTS_STATUS_NEW', className: 'bg-brand-soft text-primary' },
  waiting: { icon: Clock, key: 'REQUESTS_STATUS_PENDING', className: '' },
  answered: {
    icon: CircleCheck,
    key: 'REQUESTS_STATUS_HANDLED',
    className: 'bg-success-soft text-success',
  },
  approved: {
    icon: CircleCheck,
    key: 'REQUESTS_STATUS_APPROVED',
    className: 'bg-success-soft text-success',
  },
  rejected: {
    icon: CircleX,
    key: 'REQUESTS_STATUS_REJECTED',
    className: 'bg-destructive/10 text-destructive',
  },
  returned: {
    icon: Undo2,
    key: 'REQUESTS_STATUS_RETURNED',
    className: 'bg-warning-soft text-warning',
  },
} as const;

export function StatusBadge({ status }: { status: RequestStatus }) {
  const { t } = useTranslate('about');
  const { icon: Icon, key, className } = STATUS[status];

  return (
    <Badge variant="secondary" className={className}>
      <Icon aria-hidden />
      {t(key)}
    </Badge>
  );
}

export function FilterTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string; count: number }[];
  onChange: (id: T) => void;
}) {
  const { t } = useTranslate('about');

  return (
    <div
      role="group"
      aria-label={t('REQUESTS_FILTER_LABEL')}
      className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1"
    >
      {options.map(({ id, label, count }) => {
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(id)}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
              selected
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-foreground/75 hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {label}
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
  );
}

/**
 * One request as a list row. The subject is the click target for the whole row;
 * `children` are extra icon buttons after the view one.
 */
export function RequestRow({
  request,
  status,
  lang,
  highlighted = false,
  showSender = false,
  onView,
  children,
}: {
  request: RowItem;
  status: RequestStatus;
  lang: string;
  highlighted?: boolean;
  showSender?: boolean;
  onView: () => void;
  children?: React.ReactNode;
}) {
  const { t } = useTranslate('about');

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
          <StatusBadge status={status} />
          <span className="text-xs text-muted-foreground">
            {showSender && `${request.name} · `}
            {formatServerDate(request.createdAt, lang)}
            {request.updatedAt && ` · ${t('REQUESTS_EDITED')}`}
          </span>
        </div>
        <h3 className="mt-1.5 text-sm font-semibold">
          {/* Its ::after stretches over the row, so the whole row opens the request. */}
          <button
            type="button"
            onClick={onView}
            className="cursor-pointer text-start wrap-anywhere outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/40 focus-visible:after:ring-inset"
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
          aria-label={`${t('REQUESTS_VIEW')}: ${request.subject}`}
          className="hover:text-primary"
        >
          <Eye aria-hidden />
        </Button>
        {children}
      </div>
    </li>
  );
}

export function Detail({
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

/** Long text in a scroll box; `wrap-anywhere` so a run with no spaces still wraps. */
export function TextBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1.5 max-h-64 overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-muted/40 p-4 text-sm leading-[1.9] wrap-anywhere whitespace-pre-wrap">
        {children}
      </div>
    </div>
  );
}

const TONES = {
  good: { box: 'border-success/30 bg-success-soft/40', title: 'text-success' },
  bad: { box: 'border-destructive/30 bg-destructive/5', title: 'text-destructive' },
  warn: { box: 'border-warning/35 bg-warning-soft/45', title: 'text-warning' },
} as const;

/**
 * The team's answer under the message — or, with `title` and `tone="bad"`/`"warn"`, a
 * rejection reason or a request for changes.
 */
export function ReplyBox({
  request,
  lang,
  title,
  tone = 'good',
}: {
  request: Pick<ContactRequestDto, 'reply' | 'repliedAt'>;
  lang: string;
  title?: string;
  tone?: keyof typeof TONES;
}) {
  const { t } = useTranslate('about');
  if (!request.reply) return null;

  return (
    <section className={cn('rounded-xl border p-4', TONES[tone].box)}>
      <h3
        className={cn(
          'flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold',
          TONES[tone].title,
        )}
      >
        <MessageSquareReply aria-hidden className="size-4" />
        {title ?? t('REQUESTS_REPLY_TITLE')}
        {request.repliedAt && (
          <span className="text-xs font-normal text-muted-foreground">
            {formatServerDate(request.repliedAt, lang, true)}
          </span>
        )}
      </h3>
      <p className="mt-2 max-h-64 overflow-x-hidden overflow-y-auto text-sm leading-[1.9] wrap-anywhere whitespace-pre-wrap">
        {request.reply}
      </p>
    </section>
  );
}
