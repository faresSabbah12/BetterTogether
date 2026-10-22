import { MessageCircle, Mic } from 'lucide-react';
import { NoorAvatar } from '@/components/assistant/NoorAvatar';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/i18n';
import { openNoor } from '@/lib/noor';
import { voiceInputSupported } from '@/lib/speech';
import { cn } from '@/lib/utils';

/**
 * Noor on the home page. She is the whole panel — no card, no border, no icon:
 * a figure standing in open space with her name under her, then one way to
 * speak to her and one way to write to her. Both open the panel the floating
 * launcher owns (see `openNoor` in `lib/noor.ts`).
 *
 * The caption stays: she is an AI tool, not the digital nurse and not a person.
 * Browsers without speech recognition get the written entry only — never a
 * microphone that cannot listen.
 */
export function NoorHero({ className }: { className?: string }) {
  const { t } = useTranslate('home');
  const { t: ta } = useTranslate('assistant');
  // Firefox has no speech recognition: show the written entry only, never a
  // microphone that cannot listen.
  const voice = voiceInputSupported();

  return (
    <figure className={cn('flex w-full flex-col items-center text-center', className)}>
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
        {ta('BADGE')}
      </p>
      <h2 className="text-gradient mt-1 text-2xl font-semibold">{ta('PANEL_TITLE')}</h2>
      <p className="text-sm text-muted-foreground">{ta('PANEL_SUBTITLE')}</p>

      <button
        type="button"
        onClick={() => openNoor(voice)}
        aria-label={voice ? t('NOOR_VOICE_ARIA') : ta('LAUNCHER_ARIA')}
        className="group mt-4 w-full max-w-72 cursor-pointer rounded-full transition-transform duration-300 hover:scale-[1.02] focus-visible:outline-offset-4"
      >
        <NoorAvatar state="idle" size="xl" className="aspect-square" />
      </button>

      <p className="mt-4 max-w-sm text-base leading-[1.9] text-foreground/85">
        {ta('GREETING_SHORT')}
      </p>

      <div className="mt-5 flex w-full max-w-72 flex-col gap-2">
        {voice && (
          <Button size="lg" className="h-11" onClick={() => openNoor(true)}>
            <Mic aria-hidden />
            {t('NOOR_VOICE_CTA')}
          </Button>
        )}
        <Button variant="outline" className="h-11" onClick={() => openNoor()}>
          <MessageCircle aria-hidden />
          {ta('LAUNCHER')}
        </Button>
      </div>

      <figcaption className="mt-4 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {t('NOOR_CAPTION')}
      </figcaption>
    </figure>
  );
}
