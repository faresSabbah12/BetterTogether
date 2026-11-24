import { useState, type SubmitEvent } from 'react';
import { useSignIn, useSignUp } from '@clerk/clerk-react';
import { isClerkAPIResponseError } from '@clerk/clerk-react/errors';
import { Button } from '@/components/ui/button';
import {
  CodeStep,
  FormError,
  NewPasswordField,
  PersonalFields,
  PhoneField,
  SubmitButton,
  TextField,
} from '@/components/auth/FormFields';
import { useTranslate } from '@/i18n';
import { clerkErrors, type FormErrors } from '@/lib/auth';
import { notify } from '@/lib/notify';
import {
  EMPTY_PROFILE,
  PASSWORD_MAX,
  isPasswordValid,
  isValidEmail,
  toMetadata,
  validateProfile,
  type ProfileForm,
} from '@/lib/profile';

/**
 * Registration straight through Clerk — no backend of ours involved. Names and
 * email go to Clerk's standard fields, the rest to `unsafeMetadata`. A 6-digit
 * code emailed by Clerk confirms the address before the session starts.
 */
export function SignUpForm({ onSwitch }: { onSwitch: () => void }) {
  const { t } = useTranslate('auth');
  const { isLoaded, signUp, setActive } = useSignUp();
  const { signIn, setActive: setActiveSignIn } = useSignIn();
  const [profile, setProfile] = useState<ProfileForm>(EMPTY_PROFILE);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  /** Rules from the Clerk instance's password policy that the password still fails. */
  const [policy, setPolicy] = useState<string[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);

  function onPasswordChange(value: string) {
    setPassword(value);
    // Clerk checks the password against the instance's configured policy in the
    // browser, so a stricter dashboard setting shows up here — not after submit.
    signUp?.validatePassword(value, {
      onValidation: (result) => setPolicy(Object.keys(result.complexity ?? {})),
    });
  }

  function validate(): FormErrors {
    const next: FormErrors = Object.fromEntries(
      Object.entries(validateProfile(profile)).map(([field, key]) => [field, t(key)]),
    );
    if (!isValidEmail(email)) next.email = t(email ? 'ERROR_EMAIL' : 'ERROR_REQUIRED');
    if (!isPasswordValid(password) || policy.length) next.password = t('ERROR_PASSWORD_RULES');
    if (!confirm) next.confirm = t('ERROR_REQUIRED');
    else if (confirm !== password) next.confirm = t('ERROR_PASSWORD_MISMATCH');
    return next;
  }

  async function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!isLoaded || busy) return;

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) {
      notify({ kind: 'error', title: t('ERROR_FIX_FIELDS') });
      return;
    }

    setBusy(true);
    try {
      await signUp.create({
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        emailAddress: email.trim(),
        password,
        unsafeMetadata: toMetadata(profile),
      });
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setVerifying(true);
    } catch (err) {
      // ponytail: dev-only auto-sign-in; remove when Clerk instance allows duplicate emails
      if (
        import.meta.env.DEV &&
        isClerkAPIResponseError(err) &&
        err.errors.some((e) => e.code === 'form_identifier_exists') &&
        signIn &&
        setActiveSignIn
      ) {
        try {
          const attempt = await signIn.create({ identifier: email.trim(), password });
          if (attempt.status === 'complete') {
            await setActiveSignIn({ session: attempt.createdSessionId });
            notify({ kind: 'success', title: t('SIGNED_IN') });
            return;
          }
        } catch {
          // fall through to show the original error
        }
      }
      setErrors(clerkErrors(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function verify(code: string) {
    const attempt = await signUp!.attemptEmailAddressVerification({ code });
    if (attempt.status !== 'complete') {
      notify({ kind: 'error', title: t('ERROR_SIGN_UP_INCOMPLETE') });
      return;
    }
    await setActive!({ session: attempt.createdSessionId });
    notify({
      kind: 'success',
      title: t('ACCOUNT_CREATED'),
      description: t('ACCOUNT_CREATED_BODY'),
    });
  }

  if (verifying) {
    return (
      <CodeStep
        destination={email.trim()}
        onVerify={verify}
        onResend={() => signUp!.prepareEmailAddressVerification({ strategy: 'email_code' })}
        onBack={() => setVerifying(false)}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={errors.form} />

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-primary">{t('SECTION_PERSONAL')}</h3>
        <PersonalFields value={profile} onChange={setProfile} errors={errors} />
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-primary">{t('SECTION_CONTACT')}</h3>
        <TextField
          id="sign-up-email"
          type="email"
          label={t('EMAIL')}
          autoComplete="email"
          dir="ltr"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <PhoneField
          id="sign-up-phone"
          value={profile.phone}
          onChange={(phone) => setProfile({ ...profile, phone })}
          error={errors.phone}
        />
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-primary">{t('SECTION_PASSWORD')}</h3>
        <NewPasswordField
          password={password}
          onChange={onPasswordChange}
          policy={policy}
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
          showToggle
        />
      </section>

      {/* Clerk mounts its bot-protection widget here when that is enabled. */}
      <div id="clerk-captcha" />

      <SubmitButton busy={busy || !isLoaded}>{t('CREATE_ACCOUNT')}</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {t('HAVE_ACCOUNT')}{' '}
        <Button type="button" variant="link" className="h-auto px-0" onClick={onSwitch}>
          {t('SIGN_IN')}
        </Button>
      </p>
    </form>
  );
}
