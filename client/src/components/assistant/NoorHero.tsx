import { MessageCircle, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/i18n';
import { NOOR_PORTRAIT_URL, openNoor } from '@/lib/noor';
import { voiceInputSupported } from '@/lib/speech';
import { cn } from '@/lib/utils';

/**
 * Noor's photo for the home hero's end side: solid at the page edge, dissolving
 * into the theme toward the text (`noor-fade`). Wide screens only — phones get the
 * photo inside `NoorHero` instead. Place it inside a `relative` section.
 */
export function NoorHeroBackdrop() {
  return (
    <img
      src={NOOR_PORTRAIT_URL}
      alt=""
      aria-hidden
      width={598}
      height={566}
      fetchPriority="high"
      className="noor-fade pointer-events-none absolute inset-y-0 end-0 hidden h-full w-[min(52%,46rem)] object-cover object-[50%_18%] select-none lg:block dark:brightness-[0.88]"
    />
  );
}

/**
 * Noor's card on the home page: her name, one way to speak to her and one way to
 * write to her. Both open the panel the floating launcher owns (see `openNoor` in
 * `lib/noor.ts`). On wide screens it floats over `NoorHeroBackdrop`; on phones her
 * photo sits above it and fades into the page.
 *
 * The caption stays: she is an AI tool, not a nurse and not a person — all the more
 * important now that her photo looks like one. Browsers without speech recognition
 * get the written entry only, never a microphone that cannot listen.
 */
export function NoorHero({ className }: { className?: string }) {
  const { t } = useTranslate('home');
  const { t: ta } = useTranslate('assistant');
  const voice = voiceInputSupported();

  return (
    <figure className={cn('relative flex w-full flex-col', className)}>
      <img
        src={NOOR_PORTRAIT_URL}
        alt=""
        aria-hidden
        width={598}
        height={566}
        className="noor-fade-down mx-auto w-full max-w-md rounded-t-3xl object-cover lg:hidden"
      />

      <div className="relative -mt-24 rounded-3xl border border-border/60 bg-card/75 p-5 shadow-lg backdrop-blur-md sm:p-6 lg:ms-auto lg:mt-0 lg:max-w-sm">
        <div className="flex items-center gap-3">
          <span aria-hidden className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-success" />
          </span>
          <div className="min-w-0">
            <h2 className="text-gradient text-xl font-semibold">{ta('PANEL_TITLE')}</h2>
            <p className="text-xs text-muted-foreground">{ta('PANEL_SUBTITLE')}</p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-[1.9] text-foreground/85">{ta('GREETING_SHORT')}</p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {voice && (
            <Button size="lg" className="h-11 sm:flex-1" onClick={() => openNoor(true)}>
              <Mic aria-hidden />
              {t('NOOR_VOICE_CTA')}
            </Button>
          )}
          <Button
            variant="outline"
            className="h-11 bg-card/60 sm:flex-1"
            onClick={() => openNoor()}
          >
            <MessageCircle aria-hidden />
            {ta('LAUNCHER')}
          </Button>
        </div>

        <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {t('NOOR_CAPTION')}
        </figcaption>
      </div>
    </figure>
  );
}
