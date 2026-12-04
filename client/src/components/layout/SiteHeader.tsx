import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, House, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { UserMenu } from '@/components/auth/UserMenu';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { LanguageToggle } from '@/components/theme/LanguageToggle';
import { useTranslate } from '@/i18n';
import { NAV_GROUPS } from '@/lib/site';
import { cn } from '@/lib/utils';

const TAB =
  'rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-foreground/80 transition-colors hover:bg-accent hover:text-accent-foreground';
const TAB_ACTIVE = 'bg-brand-soft text-primary hover:bg-brand-soft hover:text-primary';

const SHEET_LINK = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
    isActive && 'bg-brand-soft text-primary',
  );

/**
 * The header. Pages are grouped into four menus (learn, couples, support, about) after
 * a Home tab, so the bar stays short in both languages. Admin pages are not here: they
 * live in the avatar menu (`UserMenu`), the only place admins need them.
 */
export function SiteHeader() {
  const { t, dir } = useTranslate();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <header className="header-elevate sticky top-0 z-40 border-b border-border bg-background/75 backdrop-blur-lg backdrop-saturate-150">
      <div className="container-page flex h-16 items-center gap-2">
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg px-1 py-1 font-semibold"
        >
          <img
            src="/logo.svg"
            alt=""
            className="size-9 rounded-xl shadow-sm transition-transform duration-300 ease-out group-hover:scale-105"
          />
          <span className="flex flex-col leading-tight">
            <span className="text-[0.95rem]">{t('BRAND_NAME')}</span>
            {/* The Latin name under the Arabic one; in English it would repeat itself. */}
            <span className="latin text-[0.65rem] font-normal text-muted-foreground ltr:hidden">
              Better Together
            </span>
          </span>
        </Link>

        <nav aria-label={t('NAV_MAIN_NAV')} className="mx-auto hidden lg:block">
          <ul className="flex items-center gap-0.5">
            <li>
              <NavLink to="/" end className={({ isActive }) => cn(TAB, isActive && TAB_ACTIVE)}>
                {t('NAV_HOME')}
              </NavLink>
            </li>
            {NAV_GROUPS.map((group) => {
              const active = group.items.some((item) => pathname.startsWith(item.to));
              return (
                <li key={group.id}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="lg"
                        className={cn(TAB, 'h-auto gap-1', active && TAB_ACTIVE)}
                      >
                        {t(group.labelKey)}
                        <ChevronDown
                          aria-hidden
                          className="size-4 transition-transform duration-200 group-aria-expanded/button:rotate-180"
                        />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-60">
                      {group.items.map((item) => (
                        <DropdownMenuItem key={item.to} asChild>
                          <Link
                            to={item.to}
                            aria-current={pathname.startsWith(item.to) ? 'page' : undefined}
                            className="aria-[current=page]:text-primary"
                          >
                            <item.icon aria-hidden className="text-primary" />
                            {t(item.labelKey)}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <LanguageToggle />
          <ThemeToggle />
          <NotificationBell />
          <UserMenu />

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                className="lg:hidden"
                aria-label={t('NAV_OPEN_MENU')}
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            {/* Opens from the start edge: right in Arabic, left in English. */}
            <SheetContent
              side={dir === 'rtl' ? 'right' : 'left'}
              showCloseButton={false}
              className="w-[88%] max-w-sm gap-0 p-0 sm:max-w-sm"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-5">
                <SheetTitle className="text-base">{t('NAV_SECTIONS')}</SheetTitle>
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={t('NAV_CLOSE_MENU')}
                  onClick={() => setOpen(false)}
                >
                  <X aria-hidden />
                </Button>
              </div>
              <nav
                aria-label={t('NAV_MAIN_NAV')}
                className="overflow-y-auto p-3"
                onClick={() => setOpen(false)}
              >
                <NavLink to="/" end className={SHEET_LINK}>
                  <House aria-hidden className="size-4 text-primary" />
                  {t('NAV_HOME')}
                </NavLink>
                {NAV_GROUPS.map((group) => (
                  <section key={group.id} className="mt-3 border-t border-border pt-3">
                    <h2 className="px-3 pb-1 text-xs font-semibold text-muted-foreground">
                      {t(group.labelKey)}
                    </h2>
                    <ul className="space-y-0.5">
                      {group.items.map((item) => (
                        <li key={item.to}>
                          <NavLink to={item.to} className={SHEET_LINK}>
                            <item.icon aria-hidden className="size-4 text-primary" />
                            {t(item.labelKey)}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
