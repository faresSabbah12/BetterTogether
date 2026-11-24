import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { BookHeart, ChevronDown, Inbox, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { UserMenu } from '@/components/auth/UserMenu';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { LanguageToggle } from '@/components/theme/LanguageToggle';
import { useTranslate } from '@/i18n';
import { roleOf } from '@/lib/profile';
import { NAV_ITEMS, PRIMARY_NAV, SECONDARY_NAV } from '@/lib/site';
import { cn } from '@/lib/utils';

function linkClasses({ isActive }: { isActive: boolean }) {
  return cn(
    'rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-foreground/80 transition-colors hover:bg-accent hover:text-accent-foreground',
    isActive && 'bg-brand-soft text-primary hover:bg-brand-soft hover:text-primary',
  );
}

export function SiteHeader() {
  const { t, dir, lang } = useTranslate();
  const [open, setOpen] = useState(false);
  const { user } = useUser();
  const isAdmin = roleOf(user?.publicMetadata) === 'admin';
  // English labels run about twice as long as the Arabic ones: only three fit
  // beside the logo, so the rest lead the "more" menu instead of wrapping.
  const inBar = lang === 'ar' ? PRIMARY_NAV.length : 3;
  const barItems = PRIMARY_NAV.slice(0, inBar);
  const moreItems = [...PRIMARY_NAV.slice(inBar), ...SECONDARY_NAV];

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
            {barItems.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={linkClasses}>
                  {t(item.labelKey)}
                </NavLink>
              </li>
            ))}
            <li>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="lg"
                    className="px-3 text-sm font-medium text-foreground/80"
                  >
                    {t('NAV_MORE')}
                    <ChevronDown
                      aria-hidden
                      className="transition-transform duration-200 group-aria-expanded/button:rotate-180"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-56">
                  {moreItems.map((item) => (
                    <DropdownMenuItem key={item.to} asChild>
                      <Link to={item.to}>
                        <item.icon aria-hidden />
                        {t(item.labelKey)}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link to="/admin/requests">
                          <Inbox aria-hidden />
                          {t('NAV_ADMIN_REQUESTS')}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/admin/stories">
                          <BookHeart aria-hidden />
                          {t('NAV_ADMIN_STORIES')}
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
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
                <ul className="space-y-1">
                  <li>
                    <NavLink
                      to="/"
                      end
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                          isActive && 'bg-brand-soft text-primary',
                        )
                      }
                    >
                      {t('NAV_HOME')}
                    </NavLink>
                  </li>
                  {NAV_ITEMS.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                            isActive && 'bg-brand-soft text-primary',
                          )
                        }
                      >
                        <item.icon aria-hidden className="size-4 text-primary" />
                        {t(item.labelKey)}
                      </NavLink>
                    </li>
                  ))}
                  {isAdmin && (
                    <li className="mt-2 border-t border-border pt-2">
                      <NavLink
                        to="/admin/requests"
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                            isActive && 'bg-brand-soft text-primary',
                          )
                        }
                      >
                        <Inbox aria-hidden className="size-4 text-primary" />
                        {t('NAV_ADMIN_REQUESTS')}
                      </NavLink>
                      <NavLink
                        to="/admin/stories"
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground',
                            isActive && 'bg-brand-soft text-primary',
                          )
                        }
                      >
                        <BookHeart aria-hidden className="size-4 text-primary" />
                        {t('NAV_ADMIN_STORIES')}
                      </NavLink>
                    </li>
                  )}
                </ul>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
