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
  className,
}: {
  to: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-sm',
        className,
      )}
    >
      {Icon && (
        <span className="mb-4 flex size-10 items-center justify-center rounded-xl bg-brand-soft/70 text-primary">
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      {description && (
        <p className="mt-2 grow text-sm leading-[1.85] text-foreground/70">{description}</p>
      )}
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
        <ArrowLeft
          aria-hidden
          className="size-4 transition-transform group-hover:-translate-x-0.5"
        />
      </span>
    </Link>
  );
}
