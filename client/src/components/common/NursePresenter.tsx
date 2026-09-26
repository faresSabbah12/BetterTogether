import { useState } from 'react';
import { UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The digital nurse presenter.
 *
 * Drop an image at `client/public/media/nurse.png` and it appears automatically;
 * until then a clearly labelled placeholder is shown. She is an illustrated
 * character for health education — never presented as a real person endorsing
 * anything.
 */
export function NursePresenter({
  src = '/media/nurse.png',
  alt,
  caption,
  placeholderTitle,
  placeholderHint,
  className,
}: {
  src?: string;
  alt: string;
  caption: string;
  placeholderTitle: string;
  placeholderHint: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={cn('w-full', className)}>
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-brand-soft/70 to-secondary/40">
        <div className="aspect-4/5 w-full">
          {failed ? (
            <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
              <span className="flex size-16 items-center justify-center rounded-full bg-card/80">
                <UserRound aria-hidden className="size-8 text-primary" />
              </span>
              <p className="text-sm font-medium">{placeholderTitle}</p>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                {placeholderHint}
              </p>
            </div>
          ) : (
            <img
              src={src}
              alt={alt}
              className="size-full object-cover"
              loading="lazy"
              onError={() => setFailed(true)}
            />
          )}
        </div>
      </div>
      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}
