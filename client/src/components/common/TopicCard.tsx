import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Spelled out in full so Tailwind's scanner sees each class — `tone-${tone}` is invisible to it. */
const TONE_CLASS = {
  brand: 'tone-brand',
  sage: 'tone-sage',
  lavender: 'tone-lavender',
  peach: 'tone-peach',
  amber: 'tone-amber',
} as const;

export type Tone = keyof typeof TONE_CLASS;

/** Linked card used for the topic grids on the homepage and section pages. */
export function TopicCard({
  to,
  title,
  description,
  icon: Icon,
  tone = 'brand',
  className,
}: {
  to: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-xs transition-[translate,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-(--tone)/35 hover:shadow-lg active:translate-y-0 active:duration-100',
        TONE_CLASS[tone],
        className,
      )}
    >
      {/* Grows from the reading start edge. */}
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-(--tone) transition-transform duration-500 ease-out group-hover:scale-x-100 rtl:origin-right"
      />
      {Icon && (
        <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-(--tone-soft) text-(--tone) transition-transform duration-300 ease-out group-hover:scale-105">
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 grow text-sm leading-[1.85] text-foreground/75">{description}</p>
      )}
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-(--tone)">
        <ArrowLeft
          aria-hidden
          className="size-4 transition-transform duration-300 ease-out ltr:-scale-x-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
        />
      </span>
    </Link>
  );
}
