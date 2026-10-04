import { useState } from 'react';
import { Bot } from 'lucide-react';
import { NOOR_IMAGES, type NoorState } from '@/lib/noor';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'size-7 rounded-lg',
  md: 'size-10 rounded-xl',
  lg: 'size-14 rounded-2xl',
  /** Fills its container — for the home hero. */
  xl: 'size-full rounded-none',
} as const;

/**
 * Noor's avatar. Shows her character art for the current state when the file
 * exists (see `lib/noor.ts`), and an icon avatar until then — so the interface
 * is never waiting on artwork.
 *
 * Always decorative: Noor's name is written next to her wherever she appears.
 */
export function NoorAvatar({
  state = 'idle',
  size = 'md',
  className,
}: {
  state?: NoorState;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden bg-brand-soft/70 text-primary',
        // The global reduced-motion rule cancels this for visitors who ask for it.
        state === 'thinking' && 'animate-pulse',
        SIZES[size],
        className,
      )}
    >
      {failed ? (
        <Bot className="size-1/2" />
      ) : (
        <img
          src={NOOR_IMAGES[state]}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
