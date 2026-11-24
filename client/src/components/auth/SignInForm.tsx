import { useState, type SubmitEvent } from 'react';
import { useSignIn } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { CodeStep, FormError, SubmitButton, TextField } from '@/components/auth/FormFields';
import { useTranslate } from '@/i18n';
import { clerkErrors, type FormErrors } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { isValidEmail } from '@/lib/profile';

const REMEMBER_EMAIL_KEY = 'bt:remember-email';

type SignInApi = NonNullable<ReturnType<typeof useSignIn>['signIn']>;
type SignInAttempt = Awaited<ReturnType<SignInApi['create']>>;

/**
 * Email + password. When Clerk asks for an emailed code as well — a sign-in
 * from a device it does not recognise yet — the code step follows.
 */
export function SignInForm({ onSwitch, onForgot }: { onSwitch: () => void; onForgot: () => void }) {
  const { t } = useTranslate('auth');
  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  /** Where the second-factor code went, once one is needed. */
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);

  /** Activates the session, or moves to whatever step Clerk still needs. */
  async function proceed(attempt: SignInAttempt) {
    if (attempt.status === 'complete') {
      await setActive!({ session: attempt.createdSessionId });
      notify({ kind: 'success', title: t('SIGNED_IN') });
      return;
    }
    const factor = attempt.supportedSecondFactors?.find((item) => item.strategy === 'email_code');
    if (attempt.status === 'needs_second_factor' && factor?.strategy === 'email_code') {
      await signIn!.prepareSecondFactor({
        strategy: 'email_code',
        emailAddressId: factor.emailAddressId,
      });
      setCodeSentTo(factor.safeIdentifier);
      return;
    }
    // Anything else (MFA by app, a forced password reset) is not configured on this site.
    setErrors({ form: t('ERROR_SIGN_IN_INCOMPLETE') });
  }

  async function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!isLoaded || busy) return;

    const next: FormErrors = {};
    if (!isValidEmail(email)) next.email = t(email ? 'ERROR_EMAIL' : 'ERROR_REQUIRED');
    if (!password) next.password = t('ERROR_REQUIRED');
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      if (rememberMe) localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
      else localStorage.removeItem(REMEMBER_EMAIL_KEY);
    } catch {
      /* ignore */
    }

    setBusy(true);
    try {
      await proceed(await signIn.create({ identifier: email.trim(), password }));
    } catch (err) {
      setErrors(clerkErrors(err, t));
    } finally {
      setBusy(false);
    }
  }

  if (codeSentTo) {
    return (
      <CodeStep
        destination={codeSentTo}
        onVerify={async (code) =>
          proceed(await signIn!.attemptSecondFactor({ strategy: 'email_code', code }))
        }
        onResend={() => signIn!.prepareSecondFactor({ strategy: 'email_code' })}
        onBack={() => setCodeSentTo(null)}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={errors.form} />
      <TextField
        id="sign-in-email"
        type="email"
        label={t('EMAIL')}
        autoComplete="email"
        dir="ltr"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errors.email}
      />
      <TextField
        id="sign-in-password"
        type="password"
        label={t('PASSWORD')}
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={errors.password}
        showToggle
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Checkbox
            id="remember-me"
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
          />
          <Label htmlFor="remember-me" className="cursor-pointer font-normal text-sm">
            {t('REMEMBER_ME')}
          </Label>
        </div>
        <Button type="button" variant="link" className="h-auto px-0" onClick={onForgot}>
          {t('FORGOT_PASSWORD')}
        </Button>
      </div>
      <SubmitButton busy={busy || !isLoaded}>{t('SIGN_IN')}</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {t('NO_ACCOUNT')}{' '}
        <Button type="button" variant="link" className="h-auto px-0" onClick={onSwitch}>
          {t('CREATE_ACCOUNT')}
        </Button>
      </p>
    </form>
  );
}
