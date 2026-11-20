import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AccessDenied } from '@/components/auth/AccessDenied';
import { AuthDialog, type AuthMode } from '@/components/auth/AuthDialog';
import { useTranslate } from '@/i18n';
import { roleOf } from '@/lib/profile';

/**
 * Route guards. Wrap routes in App.tsx:
 *
 *   <Route element={<RequireAuth />}>  …pages for signed-in users…  </Route>
 *   <Route element={<RequireAdmin />}> …admin-only pages…           </Route>
 *
 * These decide what the browser SHOWS. They protect nothing on their own: every
 * protected API call is checked again on the server.
 */
export function RequireAuth() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <PageFallback />;
  return isSignedIn ? <Outlet /> : <SignInGate />;
}

export function RequireAdmin() {
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) return <PageFallback />;
  if (!isSignedIn) return <SignInGate />;
  return roleOf(user.publicMetadata) === 'admin' ? <Outlet /> : <AccessDenied />;
}

/** Three quiet dots, held back 300ms so a fast load never flashes them. */
export function PageFallback() {
  return (
    <div
      className="container-page flex animate-fade-in justify-center gap-1.5 py-32 [animation-delay:300ms]"
      aria-busy="true"
    >
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-2 animate-noor-typing rounded-full bg-primary/60"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

/**
 * Stands in for a page that needs an account. The sign-in dialog opens straight
 * away; once the visitor is signed in, the guard renders the page they asked for.
 */
function SignInGate() {
  const { t } = useTranslate('auth');
  const { pathname } = useLocation();
  const [mode, setMode] = useState<AuthMode | null>('sign-in');
  const reason = t(pathname.startsWith('/tracker') ? 'REASON_TRACKER' : 'REASON_DEFAULT');

  return (
    <div className="container-page py-20 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-brand-soft">
        <LockKeyhole aria-hidden className="size-8 text-primary" />
      </span>
      <h1 className="mt-5 text-2xl sm:text-3xl">{t('GATE_TITLE')}</h1>
      <p className="mx-auto mt-4 max-w-md text-foreground/75">{reason}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Button size="lg" className="h-11 px-5" onClick={() => setMode('sign-in')}>
          {t('SIGN_IN')}
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-11 px-5"
          onClick={() => setMode('sign-up')}
        >
          {t('CREATE_ACCOUNT')}
        </Button>
      </div>
      <AuthDialog
        open={mode !== null}
        mode={mode ?? 'sign-in'}
        reason={reason}
        onClose={() => setMode(null)}
      />
    </div>
  );
}
