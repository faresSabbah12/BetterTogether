import { NOOR_PORTRAIT_URL, type NoorState } from '@/lib/noor';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'size-7',
  md: 'size-10',
  lg: 'size-16',
  /** Fills its container — for the home hero and the panel's opening stage. */
  xl: 'size-full',
} as const;

/**
 * Noor, as a rendered portrait: a semi-realistic 3D character, upper body, in a
 * teal jacket. She is the assistant's visual identity, so she has to read as a
 * person, and the interface must never fall back to a robot glyph.
 *
 * One image serves every size. Large, she is shown head to waist; small (the
 * launcher, the panel header), the image zooms on her face so she is still
 * recognisable at 28px. Her state shows through motion around the portrait —
 * she breathes, tilts while thinking, leans in for attention, and a ring pulses
 * while she listens or speaks. See `public/media/noor/README.md` for the rigged
 * 3D model that could later replace the image: the props are the contract, so
 * nothing outside this file has to change.
 *
 * Two constraints the artwork must keep, both of them promises the assistant's
 * own copy makes to visitors — she must not look like a real photographed
 * person, and she must not look like clinical staff. No coat, no scrubs, no
 * stethoscope, no badge.
 *
 * Always `aria-hidden`: Noor's name is written next to her wherever she appears,
 * and every state she can be in is also stated in words by the panel.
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
  return (
    <span aria-hidden className={cn('relative flex shrink-0', SIZES[size], className)}>
      {/* Listening and speaking read from across the room, not only up close. */}
      {(state === 'listening' || state === 'speaking') && (
        <span
          className={cn(
            'animate-noor-listen absolute inset-0 rounded-full border-2',
            state === 'listening' ? 'border-primary' : 'border-accent-teal',
          )}
        />
      )}

      <span
        className={cn(
          'size-full overflow-hidden rounded-full transition-transform duration-500',
          state === 'thinking' && 'animate-noor-think',
          state === 'attention' && 'scale-105',
        )}
      >
        <img
          src={NOOR_PORTRAIT_URL}
          alt=""
          width={600}
          height={600}
          decoding="async"
          className={cn(
            // A touch of overscan so breathing never shows the circle's edge.
            'animate-noor-breathe size-full object-cover',
            size === 'xl' ? 'scale-[1.04]' : 'origin-[48%_36%] scale-[1.8]',
          )}
        />
      </span>
    </span>
  );
}
