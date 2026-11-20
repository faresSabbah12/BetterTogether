import { useState, type SubmitEvent } from 'react';
import { useSignIn } from '@clerk/clerk-react';
import { isClerkAPIResponseError } from '@clerk/clerk-react/errors';
import { Button } from '@/components/ui/button';
import {
  CodeStep,
  FormError,
  NewPasswordField,
  SubmitButton,
  TextField,
} from '@/components/auth/FormFields';
import { useTranslate } from '@/i18n';
import { clerkErrors, type FormErrors } from '@/lib/auth';
import { notify } from '@/lib/notify';
import { PASSWORD_MAX, isPasswordValid, isValidEmail } from '@/lib/profile';

type Step = 'email' | 'code' | 'password';

/**
 * Forgot password, through Clerk's `reset_password_email_code` strategy:
 * email -> 6-digit code emailed by Clerk -> new password twice -> signed in.
 */
export function ForgotPasswordForm({ onBack }: { onBack: () => void }) {
  const { t } = useTranslate('auth');
  const { isLoaded, signIn, setActive } = useSignIn();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  const sendCode = () =>
    signIn!.create({ strategy: 'reset_password_email_code', identifier: email.trim() });

  async function onEmail(event: SubmitEvent) {
    event.preventDefault();
    if (!isLoaded || busy) return;
    if (!isValidEmail(email)) {
      setErrors({ email: t(email ? 'ERROR_EMAIL' : 'ERROR_REQUIRED') });
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await sendCode();
      setStep('code');
    } catch (err) {
      const unknown =
        isClerkAPIResponseError(err) &&
        err.errors.some((e) => e.code === 'form_identifier_not_found');
      setErrors(unknown ? { email: t('ERROR_NO_ACCOUNT') } : clerkErrors(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function onCode(code: string) {
    const attempt = await signIn!.attemptFirstFactor({
      strategy: 'reset_password_email_code',
      code,
    });
    if (attempt.status !== 'needs_new_password') {
      notify({ kind: 'error', title: t('ERROR_SIGN_IN_INCOMPLETE') });
      return;
    }
    setStep('password');
  }

  async function onPassword(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const next: FormErrors = {};
    if (!isPasswordValid(password)) next.password = t('ERROR_PASSWORD_RULES');
    if (!confirm) next.confirm = t('ERROR_REQUIRED');
    else if (confirm !== password) next.confirm = t('ERROR_PASSWORD_MISMATCH');
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const attempt = await signIn!.resetPassword({ password, signOutOfOtherSessions: true });
      if (attempt.status !== 'complete') {
        setErrors({ form: t('ERROR_SIGN_IN_INCOMPLETE') });
        return;
      }
      await setActive!({ session: attempt.createdSessionId });
      notify({ kind: 'success', title: t('PASSWORD_RESET') });
    } catch (err) {
      setErrors(clerkErrors(err, t));
    } finally {
      setBusy(false);
    }
  }

  if (step === 'code') {
    return (
      <CodeStep
        destination={email.trim()}
        onVerify={onCode}
        onResend={sendCode}
        onBack={() => setStep('email')}
      />
    );
  }

  if (step === 'password') {
    return (
      <form onSubmit={onPassword} noValidate className="space-y-4">
        <FormError message={errors.form} />
        <NewPasswordField
          password={password}
          onChange={setPassword}
          policy={[]}
          error={errors.password}
        />
        <TextField
          id="confirm-password"
          type="password"
          label={t('CONFIRM_PASSWORD')}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          error={errors.confirm}
        />
        <SubmitButton busy={busy}>{t('RESET_PASSWORD')}</SubmitButton>
      </form>
    );
  }

  return (
    <form onSubmit={onEmail} noValidate className="space-y-4">
      <FormError message={errors.form} />
      <TextField
        id="forgot-email"
        type="email"
        label={t('EMAIL')}
        autoComplete="email"
        dir="ltr"
        autoFocus
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errors.email}
      />
      <SubmitButton busy={busy || !isLoaded}>{t('SEND_CODE')}</SubmitButton>
      <p className="text-center text-sm">
        <Button type="button" variant="link" className="h-auto px-0" onClick={onBack}>
          {t('BACK_TO_SIGN_IN')}
        </Button>
      </p>
    </form>
  );
}
