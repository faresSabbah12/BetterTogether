import { Check, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LANGUAGE_LABEL, LANGUAGES } from '@/i18n/resources';
import { useLanguage } from '@/i18n/useLanguage';
import { useTranslate } from '@/i18n';

export function LanguageToggle() {
  const { lang, setLang, available } = useLanguage();
  const { t } = useTranslate('common');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={t('language.toggle')}>
          <Languages aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel>{t('language.label')}</DropdownMenuLabel>
        {LANGUAGES.map((value) => {
          const enabled = available.includes(value);
          return (
            <DropdownMenuItem
              key={value}
              disabled={!enabled}
              onSelect={() => setLang(value)}
              aria-current={lang === value}
              className={lang === value ? 'bg-muted' : undefined}
            >
              <span className="flex-1">{LANGUAGE_LABEL[value]}</span>
              {lang === value && <Check aria-hidden className="size-4 text-primary" />}
              {!enabled && (
                <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[0.7rem] text-warning">
                  {t('language.soon')}
                </span>
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
