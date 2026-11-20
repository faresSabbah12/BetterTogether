import { useState, type ReactNode, type SubmitEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Callout, PageHero, Section } from '@/components/common/Page';
import {
  CodeStep,
  FormError,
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
  isValidEmail,
  profileFrom,
  roleOf,
  toJordanMobile,
  toMetadata,
  validateProfile,
} from '@/lib/profile';

type User = NonNullable<ReturnType<typeof useUser>['user']>;
type EmailAddress = Awaited<ReturnType<User['createEmailAddress']>>;

/** `/profile` shows the account; `/profile/edit` edits it. Behind `RequireAuth`. */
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
      <div className="grid gap-6 lg:grid-cols-3">
        <InfoCard
          title={t('SECTION_PERSONAL')}
          rows={[
            [t('FIRST_NAME'), profile.firstName],
            [t('LAST_NAME'), profile.lastName],
            [t('BIRTHDAY'), profile.birthday && latin(profile.birthday)],
            [
              t('MARITAL_STATUS'),
              profile.maritalStatus && t(toKey('MARITAL', profile.maritalStatus)),
            ],
            [t('GENDER'), profile.gender && t(toKey('GENDER', profile.gender))],
          ]}
        />
        <InfoCard
          title={t('SECTION_CONTACT')}
          rows={[
            [t('EMAIL'), latin(user.primaryEmailAddress?.emailAddress ?? '')],
            [t('PHONE'), phone && latin(formatJordanMobile(phone))],
          ]}
        />
        <InfoCard
          title={t('SECTION_ACCOUNT')}
          rows={[
            [t('ROLE'), t(toKey('ROLE', roleOf(user.publicMetadata)))],
            [t('MEMBER_SINCE'), user.createdAt && latin(user.createdAt.toISOString().slice(0, 10))],
          ]}
        />
      </div>
      <Button asChild size="lg" className="h-11 px-5">
        <Link to="/profile/edit">
          <Pencil aria-hidden />
          {t('EDIT_PROFILE')}
        </Link>
      </Button>
    </div>
  );
}

function InfoCard({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <dl className="mt-4 space-y-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium break-words">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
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
      <EmailChange user={user} />
    </div>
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
    <section className="space-y-4 rounded-3xl border border-border bg-card p-6">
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
