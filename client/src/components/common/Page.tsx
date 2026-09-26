import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Info, Printer, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslate } from '@/i18n';
import { PROJECT_INFO } from '@/lib/site';

/** Page-wide top area: eyebrow + H1 + lead + optional note. */
export function PageHero({
  eyebrow,
  title,
  lead,
  note,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  note?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b border-border bg-gradient-to-bl from-brand-soft/60 via-background to-secondary/40">
      <div className="container-page py-10 sm:py-14">
        {eyebrow && (
          <p className="mb-3 text-sm font-medium tracking-wide text-primary">{eyebrow}</p>
        )}
        <h1 className="max-w-3xl text-3xl sm:text-4xl lg:text-[2.6rem]">{title}</h1>
        {lead && (
          <p className="mt-5 max-w-2xl text-base leading-[1.95] text-foreground/80">{lead}</p>
        )}
        {note && (
          <p className="mt-5 max-w-2xl rounded-xl border border-border bg-card/70 px-4 py-3 text-sm text-muted-foreground">
            {note}
          </p>
        )}
        {children && <div className="mt-7">{children}</div>}
      </div>
    </header>
  );
}

/** A titled content block with a stable anchor id for deep links. */
export function Section({
  id,
  title,
  lead,
  className,
  muted,
  children,
}: {
  id?: string;
  title?: string;
  lead?: string;
  className?: string;
  muted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn('scroll-mt-24 border-b border-border last:border-0', muted && 'bg-muted/40')}
    >
      <div className={cn('container-page py-10 sm:py-14', className)}>
        {title && <h2 className="text-2xl sm:text-3xl">{title}</h2>}
        {lead && <p className="mt-3 max-w-2xl text-foreground/75">{lead}</p>}
        {(title || lead) && <div className="mt-7">{children}</div>}
        {!title && !lead && children}
      </div>
    </section>
  );
}

const calloutStyles = {
  info: {
    box: 'border-primary/25 bg-brand-soft/40',
    icon: 'text-primary',
    Icon: Info,
  },
  warn: {
    box: 'border-secondary-foreground/25 bg-secondary/50',
    icon: 'text-secondary-foreground',
    Icon: TriangleAlert,
  },
  urgent: {
    box: 'border-destructive/40 bg-destructive/8',
    icon: 'text-destructive',
    Icon: TriangleAlert,
  },
  good: {
    box: 'border-sage/30 bg-sage-soft/50',
    icon: 'text-accent-foreground',
    Icon: CheckCircle2,
  },
} as const;

export function Callout({
  variant = 'info',
  title,
  children,
  className,
}: {
  variant?: keyof typeof calloutStyles;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const style = calloutStyles[variant];
  const Icon = style.Icon;

  return (
    <div className={cn('rounded-2xl border p-5 print-block', style.box, className)}>
      <div className="flex gap-3">
        <Icon aria-hidden className={cn('mt-0.5 size-5 shrink-0', style.icon)} />
        <div className="min-w-0">
          {title && <p className="mb-1.5 font-semibold">{title}</p>}
          <div className="text-sm leading-[1.9] text-foreground/85">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Shows the medical-review date, or an explicit "awaiting review" state. */
export function ReviewBadge({ date, className }: { date?: string; className?: string }) {
  const { t } = useTranslate('common');
  const reviewed = date || PROJECT_INFO.lastReviewed;

  return (
    <p className={cn('text-xs text-muted-foreground', className)}>
      {reviewed ? (
        <>
          {t('labels.lastReviewed')}: <span className="latin">{reviewed}</span>
        </>
      ) : (
        <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
          {t('labels.notReviewedYet')}
        </span>
      )}
    </p>
  );
}

export function SourceList({ items }: { items: string[] }) {
  const { t } = useTranslate('common');
  if (!items.length) return null;

  return (
    <details className="rounded-xl border border-border bg-card/60 px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium">{t('labels.sources')}</summary>
      <ul className="mt-3 space-y-1.5 ps-5 text-muted-foreground" style={{ listStyle: 'disc' }}>
        {items.map((item) => (
          <li key={item} className="latin text-start">
            {item}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function RelatedPages({ links }: { links: { to: string; label: string }[] }) {
  const { t } = useTranslate('common');
  if (!links.length) return null;

  return (
    <nav aria-label={t('labels.relatedPages')}>
      <h2 className="mb-4 text-lg font-semibold">{t('labels.relatedPages')}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm transition-colors hover:border-primary/40 hover:bg-brand-soft/50"
            >
              {link.label}
              <ArrowLeft aria-hidden className="size-3.5 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The short disclaimer strip used at the foot of every health page. */
export function MedicalDisclaimer({ className }: { className?: string }) {
  const { t } = useTranslate('common');

  return (
    <Callout variant="info" title={t('disclaimer.title')} className={className}>
      <p>{t('disclaimer.body')}</p>
    </Callout>
  );
}

/** Red-flag box: when to seek urgent care. Wording is fixed content, not generated. */
export function UrgentCareBox({ className }: { className?: string }) {
  const { t, list } = useTranslate('common');

  return (
    <Callout variant="urgent" title={t('urgent.title')} className={className}>
      <p className="mb-2">{t('urgent.intro')}</p>
      <ul className="mb-3 space-y-1 ps-5" style={{ listStyle: 'disc' }}>
        {list<string>('urgent.items').map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="font-medium">
        {t('urgent.callLabel')}:{' '}
        <a className="latin underline underline-offset-4" href="tel:911">
          {t('urgent.callValue')}
        </a>
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{t('urgent.note')}</p>
    </Callout>
  );
}

/** Opens the browser print dialog — used for activities, trackers and worksheets. */
export function PrintButton({
  label,
  className,
  variant = 'outline',
}: {
  label?: string;
  className?: string;
  variant?: 'outline' | 'secondary' | 'default';
}) {
  const { t } = useTranslate('common');

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={cn(
        'no-print inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted',
        variant === 'secondary' && 'bg-secondary text-secondary-foreground',
        variant === 'default' && 'border-transparent bg-primary text-primary-foreground',
        className,
      )}
    >
      <Printer aria-hidden className="size-4" />
      {label ?? t('actions.printOrSave')}
    </button>
  );
}
