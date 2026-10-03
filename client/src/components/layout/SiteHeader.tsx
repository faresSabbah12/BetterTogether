import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { LanguageToggle } from '@/components/theme/LanguageToggle';
import { useTranslate } from '@/i18n';
import { NAV_ITEMS, PRIMARY_NAV, SECONDARY_NAV } from '@/lib/site';
import { cn } from '@/lib/utils';

function linkClasses({ isActive }: { isActive: boolean }) {
  return cn(
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-muted',
    isActive && 'bg-brand-soft/70 text-primary',
  );
}

export function SiteHeader() {
  const { t } = useTranslate('common');
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-2">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg px-1 py-1 font-semibold"
        >
          <span
            aria-hidden
            className="flex size-9 items-center justify-center rounded-xl bg-primary text-[0.95rem] font-bold text-primary-foreground"
          >
            م
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[0.95rem]">{t('brand.name')}</span>
            <span className="latin text-[0.65rem] font-normal text-muted-foreground">
              Better Together
            </span>
          </span>
        </Link>

        <nav aria-label={t('nav.mainNav')} className="mx-auto hidden lg:block">
          <ul className="flex items-center gap-0.5">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={linkClasses}>
                  {t(item.labelKey)}
                </NavLink>
              </li>
            ))}
            <li>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="lg" className="text-sm font-medium">
                    {t('nav.more')}
                    <ChevronDown aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-56">
                  {SECONDARY_NAV.map((item) => (
                    <DropdownMenuItem key={item.to} asChild>
                      <Link to={item.to}>
                        <item.icon aria-hidden />
                        {t(item.labelKey)}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <LanguageToggle />
          <ThemeToggle />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                className="lg:hidden"
                aria-label={t('nav.openMenu')}
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[88%] max-w-sm p-0 sm:max-w-sm">
              <div className="flex h-16 items-center justify-between border-b border-border px-5">
                <SheetTitle className="text-base">{t('nav.sections')}</SheetTitle>
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={t('nav.closeMenu')}
                  onClick={() => setOpen(false)}
                >
                  <X aria-hidden />
                </Button>
              </div>
              <nav
                aria-label={t('nav.mainNav')}
                className="overflow-y-auto p-3"
                onClick={() => setOpen(false)}
              >
                <ul className="space-y-1">
                  <li>
                    <NavLink
                      to="/"
                      end
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-muted',
                          isActive && 'bg-brand-soft/70 text-primary',
                        )
                      }
                    >
                      {t('nav.home')}
                    </NavLink>
                  </li>
                  {NAV_ITEMS.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-muted',
                            isActive && 'bg-brand-soft/70 text-primary',
                          )
                        }
                      >
                        <item.icon aria-hidden className="size-4 text-primary" />
                        {t(item.labelKey)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
