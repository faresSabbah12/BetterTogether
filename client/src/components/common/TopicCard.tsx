import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Linked card used for the topic grids on the homepage and section pages. */
export function TopicCard({
  to,
  title,
  description,
  icon: Icon,
  tone = 'blue',
  className,
}: {
  to: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  tone?: 'blue' | 'teal' | 'violet' | 'rose' | 'amber';
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-(--tone)/45 hover:shadow-lg hover:shadow-(--tone)/15',
        `tone-${tone}`,
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-(--tone) transition-transform duration-500 ease-out group-hover:scale-x-100 rtl:origin-right"
      />
      {Icon && (
        <span className="mb-4 flex size-10 items-center justify-center rounded-xl bg-(--tone-soft) text-(--tone) transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 grow text-sm leading-[1.85] text-foreground/70">{description}</p>
      )}
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-(--tone)">
        <ArrowLeft
          aria-hidden
          className="size-4 transition-transform group-hover:-translate-x-1.5"
        />
      </span>
    </Link>
  );
}
