import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/hooks/useTheme';
import type { Theme } from '@/components/theme/ThemeProvider';
import { useTranslate } from '@/i18n';

const OPTIONS: { value: Theme; icon: typeof Sun; labelKey: string }[] = [
  { value: 'light', icon: Sun, labelKey: 'THEME_LIGHT' },
  { value: 'dark', icon: Moon, labelKey: 'THEME_DARK' },
  { value: 'system', icon: Monitor, labelKey: 'THEME_SYSTEM' },
];

export function ThemeToggle() {
  const { theme, resolved, setTheme } = useTheme();
  const { t } = useTranslate();
  const Icon = resolved === 'dark' ? Moon : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={t('THEME_TOGGLE')}>
          <Icon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel>{t('THEME_LABEL')}</DropdownMenuLabel>
        {OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => setTheme(option.value)}
            aria-current={theme === option.value}
            className={theme === option.value ? 'bg-muted' : undefined}
          >
            <option.icon aria-hidden />
            {t(option.labelKey)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
