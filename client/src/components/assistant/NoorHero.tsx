import { MessageCircle, Mic } from 'lucide-react';
import { NoorAvatar } from '@/components/assistant/NoorAvatar';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/i18n';
import { openNoor } from '@/lib/noor';
import { voiceInputSupported } from '@/lib/speech';
import { cn } from '@/lib/utils';

/**
 * Noor on the home page: her portrait starts a spoken conversation, the button
 * under it starts a written one. Both open the same panel the floating launcher
 * owns (see `openNoor` in `lib/noor.ts`).
 *
 * The caption stays: she is an AI tool, not the digital nurse and not a person.
 * Browsers without speech recognition get the written entry only — never a
 * microphone that cannot listen.
 */
export function NoorHero({ className }: { className?: string }) {
  const { t } = useTranslate('home');
  const { t: ta } = useTranslate('assistant');
  const voice = voiceInputSupported();

  return (
    <figure className={cn('w-full', className)}>
      <div className="overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-brand-soft/70 to-secondary/40">
        <button
          type="button"
          onClick={() => openNoor(voice)}
          aria-label={voice ? t('NOOR_VOICE_ARIA') : ta('LAUNCHER_ARIA')}
          className="group relative block w-full cursor-pointer focus-visible:outline-offset-4"
        >
          <div className="aspect-4/5 w-full transition-transform duration-300 group-hover:scale-[1.02]">
            <NoorAvatar state="welcome" size="xl" className="bg-transparent" />
          </div>
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-card/85 px-4 py-3 text-sm font-medium backdrop-blur-sm">
            {voice ? <Mic aria-hidden className="size-4 text-primary" /> : null}
            {voice ? t('NOOR_VOICE_CTA') : ta('LAUNCHER')}
          </span>
        </button>
      </div>

      <Button variant="outline" className="mt-3 w-full" onClick={() => openNoor()}>
        <MessageCircle aria-hidden />
        {ta('LAUNCHER')}
      </Button>

      <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {t('NOOR_CAPTION')}
      </figcaption>
    </figure>
  );
}
