import { useId, useState } from 'react';
import { FileText, Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslate } from '@/i18n';

type VideoBlockProps = {
  title: string;
  description?: string;
  /** Path under /public, e.g. "/media/welcome.mp4" */
  src?: string;
  /** WebVTT captions track, e.g. "/media/welcome.ar.vtt" */
  captions?: string;
  poster?: string;
  /** Full written transcript — always provided, never optional for published video. */
  transcript: string;
  transcriptTitle?: string;
  className?: string;
};

/**
 * Video with captions plus a full written transcript.
 * With no `src` it renders a clearly labelled placeholder instead of a dead player.
 */
export function VideoBlock({
  title,
  description,
  src,
  captions,
  poster,
  transcript,
  transcriptTitle,
  className,
}: VideoBlockProps) {
  const { t } = useTranslate('common');
  const [open, setOpen] = useState(false);
  const transcriptId = useId();

  return (
    <div className={cn('overflow-hidden rounded-2xl border border-border bg-card', className)}>
      <div className="relative aspect-video bg-muted">
        {src ? (
          <video
            className="size-full"
            controls
            preload="metadata"
            poster={poster}
            aria-label={title}
          >
            <source src={src} type="video/mp4" />
            {captions && (
              <track kind="captions" src={captions} srcLang="ar" label="العربية" default />
            )}
          </video>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
            <Film aria-hidden className="size-9 text-muted-foreground" />
            <p className="text-sm font-medium">{t('labels.placeholder')}</p>
            <p className="max-w-sm text-xs text-muted-foreground">{t('labels.placeholderHint')}</p>
          </div>
        )}
      </div>

      <div className="p-5">
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && <p className="mt-2 text-sm text-foreground/75">{description}</p>}

        <Button
          variant="outline"
          size="lg"
          className="mt-4"
          aria-expanded={open}
          aria-controls={transcriptId}
          onClick={() => setOpen((value) => !value)}
        >
          <FileText aria-hidden />
          {open ? t('actions.hideTranscript') : t('actions.showTranscript')}
        </Button>

        <div id={transcriptId} hidden={!open} className="mt-4">
          <h4 className="mb-2 text-sm font-semibold">{transcriptTitle ?? title}</h4>
          <div className="max-h-80 overflow-y-auto rounded-xl bg-muted/60 p-4 text-sm leading-[1.95] whitespace-pre-line text-foreground/85">
            {transcript}
          </div>
        </div>
      </div>
    </div>
  );
}
