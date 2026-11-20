import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AssistantLauncher } from '@/components/assistant/AssistantLauncher';
import { Toaster } from '@/components/common/Toaster';
import { useTranslate } from '@/i18n';

/** Scrolls to the top on navigation, or to the #anchor when the URL carries one. */
function useScrollBehaviour() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);
}

export function Layout() {
  const { t } = useTranslate();
  const { pathname } = useLocation();
  useScrollBehaviour();

  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        {t('SKIP_LINK')}
      </a>

      <SiteHeader />

      <main
        key={pathname}
        id="main"
        tabIndex={-1}
        className="grow animate-fade-up focus:outline-none"
      >
        <Outlet />
      </main>

      <SiteFooter />
      <AssistantLauncher />
      <Toaster />
    </div>
  );
}
