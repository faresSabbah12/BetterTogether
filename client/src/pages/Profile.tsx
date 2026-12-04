import { useRef, useState, type ReactNode, type SubmitEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { isClerkAPIResponseError } from '@clerk/clerk-react/errors';
import { Camera, KeyRound, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Callout, PageHero, Section } from '@/components/common/Page';
import {
  CodeStep,
  FormError,
  NewPasswordField,
  PersonalFields,
  PhoneField,
  SubmitButton,
  TextField,
} from '@/components/auth/FormFields';
import { Avatar } from '@/components/auth/UserMenu';
import { usePageMeta } from '@/hooks/usePageMeta';
import { toKey, useTranslate } from '@/i18n';
import { clerkErrors, firstError, type FormErrors } from '@/lib/auth';
import { notify } from '@/lib/notify';
import {
  formatJordanMobile,
  isPasswordValid,
  isValidEmail,
  profileFrom,
  roleOf,
  toJordanMobile,
  toMetadata,
  validateProfile,
} from '@/lib/profile';

type User = NonNullable<ReturnType<typeof useUser>['user']>;
type EmailAddress = Awaited<ReturnType<User['createEmailAddress']>>;

/** Clerk's limit for a profile image. */
const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

const CARD = 'space-y-4 rounded-3xl border border-border bg-card p-6';

/**
 * `/profile` shows the account; `/profile/edit` edits it. Behind `RequireAuth`.
 * Both use the same layout — the details in one card, account and security beside
 * it — so switching between them never rearranges the page.
 */
export default function Profile() {
  const { t } = useTranslate('auth');
  const { t: tc } = useTranslate();
  const { user } = useUser();
  const editing = useLocation().pathname.endsWith('/edit');
  const title = t(editing ? 'EDIT_PROFILE' : 'MY_PROFILE');
  usePageMeta(`${title} — ${tc('BRAND_NAME')}`);

  if (!user) return null;

  return (
    <>
      <PageHero eyebrow={t('PROFILE_EYEBROW')} title={title}>
        <div className="flex items-center gap-4">
          <Avatar user={user} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{user.fullName}</p>
            <p className="latin truncate text-sm text-muted-foreground">
              {user.primaryEmailAddress?.emailAddress}
            </p>
          </div>
        </div>
      </PageHero>
      <Section>{editing ? <ProfileEditor user={user} /> : <ProfileView user={user} />}</Section>
    </>
  );
}

/** A read-only value drawn like the matching input on the edit page. */
function ReadField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-sm font-medium">{label}</p>
      <p className="mt-1.5 flex min-h-10 items-center rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm break-words">
        {children || <span className="text-muted-foreground">—</span>}
      </p>
    </div>
  );
}

function ProfileView({ user }: { user: User }) {
  const { t } = useTranslate('auth');
  const profile = profileFrom(user);
  const phone = toJordanMobile(profile.phone);
  const incomplete = Object.keys(validateProfile(profile)).length > 0;
  const latin = (value: string) => (
    <span dir="ltr" className="latin">
      {value}
    </span>
  );

  return (
    <div className="space-y-6">
      {incomplete && (
        <Callout title={t('PROFILE_INCOMPLETE_TITLE')} className="max-w-3xl">
          <p>{t('PROFILE_INCOMPLETE_BODY')}</p>
        </Callout>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6 rounded-3xl border border-border bg-card p-6">
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">{t('SECTION_PERSONAL')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadField label={t('FIRST_NAME')}>{profile.firstName}</ReadField>
              <ReadField label={t('LAST_NAME')}>{profile.lastName}</ReadField>
            </div>
            <ReadField label={t('BIRTHDAY')}>
              {profile.birthday && latin(profile.birthday)}
            </ReadField>
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadField label={t('MARITAL_STATUS')}>
                {profile.maritalStatus && t(toKey('MARITAL', profile.maritalStatus))}
              </ReadField>
              <ReadField label={t('GENDER')}>
                {profile.gender && t(toKey('GENDER', profile.gender))}
              </ReadField>
            </div>
          </section>
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">{t('SECTION_CONTACT')}</h2>
            <ReadField label={t('PHONE')}>{phone && latin(formatJordanMobile(phone))}</ReadField>
          </section>
          <div className="flex justify-end">
            <Button asChild size="lg" className="h-11 px-6">
              <Link to="/profile/edit">
                <Pencil aria-hidden />
                {t('EDIT_PROFILE')}
              </Link>
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <section className={CARD}>
            <h2 className="text-lg font-semibold">{t('SECTION_ACCOUNT')}</h2>
            <ReadField label={t('EMAIL')}>
              {latin(user.primaryEmailAddress?.emailAddress ?? '')}
            </ReadField>
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadField label={t('ROLE')}>
                {t(toKey('ROLE', roleOf(user.publicMetadata)))}
              </ReadField>
              <ReadField label={t('MEMBER_SINCE')}>
                {user.createdAt && latin(user.createdAt.toISOString().slice(0, 10))}
              </ReadField>
            </div>
          </section>
          <section className={CARD}>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <KeyRound aria-hidden className="size-4 text-primary" />
              {t('SECTION_PASSWORD')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(user.passwordEnabled ? 'PASSWORD_IS_SET' : 'PASSWORD_NOT_SET')}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function ProfileEditor({ user }: { user: User }) {
  const { t } = useTranslate('auth');
  const { t: tc } = useTranslate();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => profileFrom(user));
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;

    const next: FormErrors = Object.fromEntries(
      Object.entries(validateProfile(form)).map(([field, key]) => [field, t(key)]),
    );
    setErrors(next);
    if (Object.keys(next).length) {
      notify({ kind: 'error', title: t('ERROR_FIX_FIELDS') });
      return;
    }

    setBusy(true);
    try {
      await user.update({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        // `update` replaces unsafeMetadata whole, so keep anything else stored there.
        unsafeMetadata: { ...user.unsafeMetadata, ...toMetadata(form) },
      });
      notify({ kind: 'success', title: t('PROFILE_SAVED') });
      navigate('/profile');
    } catch (err) {
      const failed = clerkErrors(err, t);
      setErrors(failed);
      notify({ kind: 'error', title: t('PROFILE_SAVE_FAILED'), description: firstError(failed) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">
      <form
        onSubmit={onSubmit}
        noValidate
        className="space-y-6 rounded-3xl border border-border bg-card p-6"
      >
        <FormError message={errors.form} />
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{t('SECTION_PERSONAL')}</h2>
          <PersonalFields value={form} onChange={setForm} errors={errors} />
        </section>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{t('SECTION_CONTACT')}</h2>
          <PhoneField
            id="profile-phone"
            value={form.phone}
            onChange={(phone) => setForm({ ...form, phone })}
            error={errors.phone}
          />
        </section>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" size="lg" className="h-11 px-5">
            <Link to="/profile">{tc('ACTIONS_CANCEL')}</Link>
          </Button>
          <SubmitButton busy={busy} className="sm:w-auto sm:px-6">
            {t('SAVE_CHANGES')}
          </SubmitButton>
        </div>
      </form>
      <div className="space-y-6">
        <PhotoChange user={user} />
        <EmailChange user={user} />
        <PasswordChange user={user} />
      </div>
    </div>
  );
}

/** Upload, replace or remove the profile photo. Saved straight to Clerk. */
function PhotoChange({ user }: { user: User }) {
  const { t } = useTranslate('auth');
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function save(file: File | null) {
    if (file && !file.type.startsWith('image/')) {
      notify({ kind: 'error', title: t('PHOTO_NOT_IMAGE') });
      return;
    }
    if (file && file.size > PHOTO_MAX_BYTES) {
      notify({ kind: 'error', title: t('PHOTO_TOO_BIG') });
      return;
    }
    setBusy(true);
    try {
      await user.setProfileImage({ file });
      notify({ kind: 'success', title: t(file ? 'PHOTO_SAVED' : 'PHOTO_REMOVED') });
    } catch (err) {
      notify({
        kind: 'error',
        title: t('PHOTO_FAILED'),
        description: firstError(clerkErrors(err, t)),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={CARD}>
      <h2 className="text-lg font-semibold">{t('PHOTO')}</h2>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar user={user} size="lg" />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
            {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Camera aria-hidden />}
            {t(user.hasImage ? 'PHOTO_CHANGE' : 'PHOTO_UPLOAD')}
          </Button>
          {user.hasImage && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => save(null)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 aria-hidden />
              {t('PHOTO_REMOVE')}
            </Button>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t('PHOTO_HINT')}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ''; // picking the same file again still fires
          if (file) void save(file);
        }}
      />
    </section>
  );
}

/**
 * Setting or changing the password. Accounts made without one (a social sign-in)
 * just set a new one; the others confirm the current one first. Other devices are
 * signed out, so a stolen session does not outlive the change.
 */
function PasswordChange({ user }: { user: User }) {
  const { t } = useTranslate('auth');
  const hasPassword = user.passwordEnabled;
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;

    const next: FormErrors = {};
    if (hasPassword && !current) next.current = t('ERROR_REQUIRED');
    if (!isPasswordValid(password)) next.password = t('ERROR_PASSWORD_RULES');
    if (!confirm) next.confirm = t('ERROR_REQUIRED');
    else if (confirm !== password) next.confirm = t('ERROR_PASSWORD_MISMATCH');
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await user.updatePassword({
        currentPassword: hasPassword ? current : undefined,
        newPassword: password,
        signOutOfOtherSessions: true,
      });
      setCurrent('');
      setPassword('');
      setConfirm('');
      notify({ kind: 'success', title: t('PASSWORD_CHANGED') });
    } catch (err) {
      const wrongCurrent =
        isClerkAPIResponseError(err) &&
        err.errors.some((e) => e.code === 'form_password_incorrect');
      setErrors(wrongCurrent ? { current: t('ERROR_CURRENT_PASSWORD') } : clerkErrors(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={CARD}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <KeyRound aria-hidden className="size-4 text-primary" />
        {t(hasPassword ? 'CHANGE_PASSWORD' : 'SET_PASSWORD')}
      </h2>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormError message={errors.form} />
        {hasPassword && (
          <TextField
            id="current-password"
            type="password"
            autoComplete="current-password"
            showToggle
            label={t('CURRENT_PASSWORD')}
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            error={errors.current}
          />
        )}
        <NewPasswordField
          password={password}
          onChange={setPassword}
          policy={[]}
          error={errors.password}
          label={t('NEW_PASSWORD')}
        />
        <TextField
          id="confirm-new-password"
          type="password"
          autoComplete="new-password"
          label={t('CONFIRM_PASSWORD')}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          error={errors.confirm}
        />
        <SubmitButton busy={busy}>{t('SAVE_PASSWORD')}</SubmitButton>
      </form>
    </section>
  );
}

/**
 * Changing the sign-in email: add the new address, confirm it with a code,
 * make it primary, then drop the old one.
 */
function EmailChange({ user }: { user: User }) {
  const { t } = useTranslate('auth');
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState<EmailAddress | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const current = user.primaryEmailAddress?.emailAddress ?? '';

  async function start(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    const next = email.trim();
    if (!isValidEmail(next)) {
      setError(t(next ? 'ERROR_EMAIL' : 'ERROR_REQUIRED'));
      return;
    }
    if (next.toLowerCase() === current.toLowerCase()) {
      setError(t('ERROR_SAME_EMAIL'));
      return;
    }

    setBusy(true);
    setError('');
    try {
      const added = await user.createEmailAddress({ email: next });
      await added.prepareVerification({ strategy: 'email_code' });
      setPending(added);
    } catch (err) {
      const failed = clerkErrors(err, t);
      setError(failed.email ?? firstError(failed));
    } finally {
      setBusy(false);
    }
  }

  async function verify(code: string) {
    const added = await pending!.attemptVerification({ code });
    if (added.verification.status !== 'verified') throw new Error('Email not verified');

    const previous = user.primaryEmailAddress;
    await user.update({ primaryEmailAddressId: added.id });
    // Not fatal if this fails: the new address is already the primary one.
    await previous?.destroy().catch(() => undefined);
    await user.reload();

    setPending(null);
    setEmail('');
    notify({ kind: 'success', title: t('EMAIL_CHANGED'), description: added.emailAddress });
  }

  function abandon() {
    // An unverified address left behind would block trying the same one again.
    pending?.destroy().catch(() => undefined);
    setPending(null);
  }

  return (
    <section className={CARD}>
      <div>
        <h2 className="text-lg font-semibold">{t('CHANGE_EMAIL')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('CURRENT_EMAIL')}:{' '}
          <span dir="ltr" className="latin font-medium text-foreground">
            {current}
          </span>
        </p>
      </div>
      {pending ? (
        <CodeStep
          destination={pending.emailAddress}
          onVerify={verify}
          onResend={() => pending.prepareVerification({ strategy: 'email_code' })}
          onBack={abandon}
        />
      ) : (
        <form onSubmit={start} noValidate className="space-y-4">
          <TextField
            id="new-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            label={t('NEW_EMAIL')}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={error}
            hint={t('CHANGE_EMAIL_HINT')}
          />
          <SubmitButton busy={busy}>{t('SEND_CODE')}</SubmitButton>
        </form>
      )}
    </section>
  );
}
