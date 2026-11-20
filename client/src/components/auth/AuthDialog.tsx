import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { SignInForm } from '@/components/auth/SignInForm';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { useTranslate } from '@/i18n';

export type AuthMode = 'sign-in' | 'sign-up';

/**
 * Sign in or create an account, in a modal. The owner decides when it is open —
 * typically `wanted && !isSignedIn` — so a successful sign-in closes it by
 * itself, and whatever the visitor was trying to reach simply appears.
 */
export function AuthDialog({
  open,
  onClose,
  mode = 'sign-in',
  reason,
}: {
  open: boolean;
  onClose: () => void;
  mode?: AuthMode;
  /** Why we are asking, e.g. "Sign in to talk with Noor". */
  reason?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:max-w-lg">
        {/* Remounts on every open, so each visit starts from a clean form. */}
        <AuthPanel initialMode={mode} reason={reason} />
      </DialogContent>
    </Dialog>
  );
}

function AuthPanel({ initialMode, reason }: { initialMode: AuthMode; reason?: string }) {
  const { t } = useTranslate('auth');
  const [mode, setMode] = useState<AuthMode | 'forgot'>(initialMode);
  const key = { 'sign-in': 'SIGN_IN', 'sign-up': 'SIGN_UP', forgot: 'FORGOT' }[mode];

  return (
    <>
      <DialogHeader className="pe-8">
        <DialogTitle className="text-lg font-semibold">{t(`${key}_TITLE`)}</DialogTitle>
        <DialogDescription>
          {mode === 'forgot' ? t('FORGOT_LEAD') : (reason ?? t(`${key}_LEAD`))}
        </DialogDescription>
      </DialogHeader>
      {mode === 'sign-in' && (
        <SignInForm onSwitch={() => setMode('sign-up')} onForgot={() => setMode('forgot')} />
      )}
      {mode === 'sign-up' && <SignUpForm onSwitch={() => setMode('sign-in')} />}
      {mode === 'forgot' && <ForgotPasswordForm onBack={() => setMode('sign-in')} />}
    </>
  );
}
