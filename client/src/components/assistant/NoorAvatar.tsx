import { useId } from 'react';
import type { NoorState } from '@/lib/noor';
import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'size-7',
  md: 'size-10',
  lg: 'size-16',
  /** Fills its container — for the home hero and the panel's opening stage. */
  xl: 'size-full',
} as const;

/**
 * Noor, drawn. A calm woman rather than an icon: she is the assistant's visual
 * identity, so she has to read as a person, and the interface must never fall
 * back to a robot glyph.
 *
 * Deliberately vector art rather than an image file — she is always present,
 * downloads nothing, stays sharp from 28px in the launcher to the full-width
 * portrait on the home page, and animates per state. See `NOOR_MODEL_URL` in
 * `lib/noor.ts` and the asset specification in `public/media/noor/README.md`
 * for the 3D model meant to replace the figure inside this component: the
 * props are the contract, so nothing outside this file has to change.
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
  // Gradient and filter ids must be unique: several Noors share one page.
  const uid = useId().replace(/:/g, '');
  const at = (name: string) => `${uid}-${name}`;
  const ref = (name: string) => `url(#${at(name)})`;

  return (
    <span
      aria-hidden
      className={cn('relative flex shrink-0 items-center justify-center', SIZES[size], className)}
    >
      {/* Listening reads from across the room, not only up close. */}
      {state === 'listening' && (
        <span className="animate-noor-listen absolute inset-0 rounded-full border-2 border-primary" />
      )}

      <svg
        viewBox="0 0 200 200"
        className={cn('size-full rounded-full', state === 'thinking' && 'animate-noor-think')}
      >
        <defs>
          <radialGradient id={at('halo')} cx="50%" cy="40%" r="62%">
            <stop offset="0%" stopColor="var(--brand-soft)" />
            <stop offset="68%" stopColor="var(--brand-soft)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--brand-soft)" stopOpacity="0" />
          </radialGradient>
          {/* Skin and hair are fixed across themes: a face does not invert. */}
          <linearGradient id={at('skin')} x1="20%" y1="5%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="oklch(0.915 0.04 65)" />
            <stop offset="45%" stopColor="oklch(0.872 0.052 58)" />
            <stop offset="100%" stopColor="oklch(0.79 0.06 48)" />
          </linearGradient>
          <linearGradient id={at('hair')} x1="15%" y1="0%" x2="88%" y2="95%">
            <stop offset="0%" stopColor="oklch(0.44 0.05 55)" />
            <stop offset="55%" stopColor="oklch(0.31 0.04 45)" />
            <stop offset="100%" stopColor="oklch(0.23 0.03 38)" />
          </linearGradient>
          {/* Her top borrows the site's palette, so she belongs to the page. */}
          <linearGradient id={at('tunic')} x1="8%" y1="0%" x2="92%" y2="100%">
            <stop offset="0%" stopColor="var(--accent-teal)" />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
          {/* Blurred shapes do the shading. Without them she is a flat sticker. */}
          <filter id={at('soft')} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          <filter id={at('softer')} x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        <circle cx="100" cy="100" r="100" fill={ref('halo')} />

        {/* Everything below breathes together, very slightly. */}
        <g className="animate-noor-breathe">
          <path
            d="M100 28c32 0 51 23 51 56 0 25-3 48-8 69h-17c4-23 6-44 6-61 0-22-12-35-32-35s-32 13-32 35c0 17 2 38 6 61H57c-5-21-8-44-8-69 0-33 19-56 51-56z"
            fill={ref('hair')}
          />

          <path d="M85 110h30v40H85z" fill="oklch(0.79 0.058 48)" />
          <ellipse
            cx="100"
            cy="116"
            rx="23"
            ry="12"
            fill="oklch(0.66 0.06 42)"
            opacity="0.55"
            filter={ref('soft')}
          />

          {/* Shoulders. A plain soft top: nothing that reads as a uniform.
              Wide enough that a circular crop cuts their sides rather than
              leaving them floating as a lens in the middle of the frame. */}
          <path d="M0 200c2-34 44-52 100-52s98 18 100 52z" fill={ref('tunic')} />
          <path
            d="M82 150c4 13 11 20 18 20s14-7 18-20"
            fill="none"
            stroke="oklch(0 0 0 / 0.18)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M14 200c4-24 22-38 46-44"
            fill="none"
            stroke="oklch(1 0 0 / 0.28)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <ellipse cx="67" cy="92" rx="6" ry="9" fill="oklch(0.84 0.055 52)" />
          <ellipse cx="133" cy="92" rx="6" ry="9" fill="oklch(0.84 0.055 52)" />

          <path
            d="M100 46c20 0 34 15 34 36 0 11-1 21-4 30-4 14-15 23-30 23s-26-9-30-23c-3-9-4-19-4-30 0-21 14-36 34-36z"
            fill={ref('skin')}
          />
          {/* Temple shadow, forehead light, chin light. */}
          <ellipse
            cx="72"
            cy="88"
            rx="10"
            ry="22"
            fill="oklch(0.68 0.06 42)"
            opacity="0.4"
            filter={ref('softer')}
          />
          <ellipse
            cx="100"
            cy="72"
            rx="20"
            ry="9"
            fill="oklch(0.97 0.02 70)"
            opacity="0.4"
            filter={ref('softer')}
          />
          <ellipse
            cx="100"
            cy="124"
            rx="11"
            ry="7"
            fill="oklch(0.95 0.025 70)"
            opacity="0.35"
            filter={ref('soft')}
          />

          {/* The crown, ending in a soft hairline, plus one sweeping lock. */}
          <path
            d="M64 90C64 48 78 28 100 28s36 20 36 62c-2-20-16-32-36-32S66 70 64 90z"
            fill={ref('hair')}
          />
          <path
            d="M66 86c3-15 10-24 21-27 9-3 19-1 26 4-13-2-25 1-34 8-6 5-10 10-13 15z"
            fill={ref('hair')}
          />
          <ellipse
            cx="100"
            cy="64"
            rx="26"
            ry="5"
            fill="oklch(0.28 0.03 40)"
            opacity="0.3"
            filter={ref('soft')}
          />

          {/* Brows lift a little when something matters. */}
          <g className={cn(state === 'attention' && '-translate-y-0.5')} fill="oklch(0.33 0.04 45)">
            <path d="M77 77c5-4 13-4 18-1 1 1 0 3-1 2-5-2-11-2-16 1-1 1-2-1-1-2z" />
            <path d="M123 77c-5-4-13-4-18-1-1 1 0 3 1 2 5-2 11-2 16 1 1 1 2-1 1-2z" />
          </g>

          {/* The whole eye squashes to blink: one transform, no eyelid to mask. */}
          <g className="animate-noor-blink">
            <ellipse cx="85" cy="89" rx="8.5" ry="5.4" fill="oklch(0.985 0.005 240)" />
            <ellipse cx="115" cy="89" rx="8.5" ry="5.4" fill="oklch(0.985 0.005 240)" />
            <circle cx="85" cy="89" r="3.9" fill="oklch(0.38 0.07 230)" />
            <circle cx="115" cy="89" r="3.9" fill="oklch(0.38 0.07 230)" />
            <circle cx="85" cy="89" r="1.7" fill="oklch(0.18 0.03 250)" />
            <circle cx="115" cy="89" r="1.7" fill="oklch(0.18 0.03 250)" />
            <circle cx="86.6" cy="87.2" r="1.3" fill="oklch(1 0 0)" />
            <circle cx="116.6" cy="87.2" r="1.3" fill="oklch(1 0 0)" />
            {/* The lash line gives the eye a lid, which is what reads as a person. */}
            <path
              d="M76.5 87c4-4 13-4 17 0"
              fill="none"
              stroke="oklch(0.28 0.035 45)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M123.5 87c-4-4-13-4-17 0"
              fill="none"
              stroke="oklch(0.28 0.035 45)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>

          <path
            d="M100 92v8c0 2-1.5 3.5-3.5 3.5"
            fill="none"
            stroke="oklch(0.71 0.055 45)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <ellipse
            cx="100"
            cy="103"
            rx="6"
            ry="3"
            fill="oklch(0.7 0.06 44)"
            opacity="0.35"
            filter={ref('soft')}
          />
          <ellipse
            cx="76"
            cy="103"
            rx="8"
            ry="5"
            fill="oklch(0.74 0.11 22)"
            opacity="0.3"
            filter={ref('soft')}
          />
          <ellipse
            cx="124"
            cy="103"
            rx="8"
            ry="5"
            fill="oklch(0.74 0.11 22)"
            opacity="0.3"
            filter={ref('soft')}
          />

          {/* Mouth. Resting it is a gentle smile; speaking, it opens and closes.
              A real viseme track would replace this group — see the docs. */}
          <g className={cn(state === 'speaking' && 'animate-noor-talk')}>
            {state === 'speaking' ? (
              <>
                <ellipse cx="100" cy="113" rx="7.5" ry="5.5" fill="oklch(0.42 0.08 18)" />
                <path d="M92.5 113c3-3 12-3 15 0-3-2-12-2-15 0z" fill="oklch(0.62 0.1 20)" />
              </>
            ) : (
              <>
                <path
                  d="M92 112c3-2 5-2 8-2s5 0 8 2c-2 4-5 6-8 6s-6-2-8-6z"
                  fill="oklch(0.55 0.11 20)"
                />
                <path
                  d="M92 112c3 1 13 1 16 0"
                  fill="none"
                  stroke="oklch(0.42 0.09 18)"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        </g>
      </svg>
    </span>
  );
}
