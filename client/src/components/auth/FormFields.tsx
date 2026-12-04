import { useState, type ComponentProps, type ReactNode, type SubmitEvent } from 'react';
import { CheckCircle2, Circle, Eye, EyeOff, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toKey, useTranslate } from '@/i18n';
import { clerkErrors, firstError, type FormErrors } from '@/lib/auth';
import { notify } from '@/lib/notify';
import {
  GENDERS,
  MARITAL_STATUSES,
  NAME_MAX,
  PASSWORD_MAX,
  latinDigits,
  passwordChecks,
  todayIso,
  type ProfileForm,
} from '@/lib/profile';
import { cn } from '@/lib/utils';

/** The error, or else the hint, under a field — wired to it by id. */
function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: ReactNode }) {
  if (error)
    return (
      <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
        {error}
      </p>
    );
  if (hint)
    return (
      <div id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">
        {hint}
      </div>
    );
  return null;
}

const describedBy = (id: string, error?: string, hint?: ReactNode) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({
  id,
  label,
  error,
  hint,
  className,
  showToggle,
  ...input
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  showToggle?: boolean;
} & ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false);
  const isPassword = input.type === 'password';
  const resolvedType = isPassword && showToggle && visible ? 'text' : input.type;

  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className={isPassword && showToggle ? 'relative mt-1.5' : undefined}>
        <Input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, hint)}
          className={isPassword && showToggle ? 'h-10 pe-10' : 'mt-1.5 h-10'}
          {...input}
          type={resolvedType}
        />
        {isPassword && showToggle && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible((v) => !v)}
            className="absolute inset-y-0 end-0 flex items-center pe-3 text-muted-foreground hover:text-foreground"
          >
            {visible ? (
              <EyeOff aria-hidden className="size-4" />
            ) : (
              <Eye aria-hidden className="size-4" />
            )}
          </button>
        )}
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}

/** Jordanian mobile: a fixed +962 prefix, the national part typed after it. */
export function PhoneField({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const { t } = useTranslate('auth');
  return (
    <div>
      <Label htmlFor={id}>{t('PHONE')}</Label>
      {/* Phone numbers read left to right in Arabic too. */}
      <div dir="ltr" className="mt-1.5 flex">
        <span className="latin inline-flex items-center rounded-s-lg border border-e-0 border-input bg-muted px-3 text-sm text-muted-foreground">
          +962
        </span>
        <Input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="7X XXX XXXX"
          maxLength={14}
          value={value}
          onChange={(event) => onChange(latinDigits(event.target.value))}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, error, t('PHONE_HINT'))}
          className="latin h-10 rounded-s-none"
        />
      </div>
      <FieldMessage id={id} error={error} hint={t('PHONE_HINT')} />
    </div>
  );
}

/** A labelled group of radio buttons. */
export function ChoiceField<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
}: {
  name: string;
  legend: string;
  options: { value: T; label: string }[];
  value: T | '';
  onChange: (value: T) => void;
  error?: string;
}) {
  return (
    <fieldset aria-describedby={describedBy(name, error)}>
      <legend className="text-sm font-medium">{legend}</legend>
      <RadioGroup
        value={value}
        onValueChange={(next) => onChange(next as T)}
        aria-invalid={Boolean(error)}
        className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2"
      >
        {options.map((option) => (
          <div key={option.value} className="flex items-center gap-2">
            <RadioGroupItem
              value={option.value}
              id={`${name}-${option.value}`}
              aria-invalid={Boolean(error)}
            />
            <Label htmlFor={`${name}-${option.value}`} className="font-normal">
              {option.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <FieldMessage id={name} error={error} />
    </fieldset>
  );
}

/** Name, birthday, marital status and gender — shared by sign-up and profile editing. */
export function PersonalFields({
  value,
  onChange,
  errors,
}: {
  value: ProfileForm;
  onChange: (next: ProfileForm) => void;
  errors: FormErrors;
}) {
  const { t } = useTranslate('auth');
  const set = <K extends keyof ProfileForm>(key: K, next: ProfileForm[K]) =>
    onChange({ ...value, [key]: next });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="first-name"
          label={t('FIRST_NAME')}
          autoComplete="given-name"
          maxLength={NAME_MAX}
          value={value.firstName}
          onChange={(event) => set('firstName', event.target.value)}
          error={errors.firstName}
        />
        <TextField
          id="last-name"
          label={t('LAST_NAME')}
          autoComplete="family-name"
          maxLength={NAME_MAX}
          value={value.lastName}
          onChange={(event) => set('lastName', event.target.value)}
          error={errors.lastName}
        />
      </div>
      <TextField
        id="birthday"
        type="date"
        label={t('BIRTHDAY')}
        autoComplete="bday"
        min="1900-01-01"
        max={todayIso()}
        value={value.birthday}
        onChange={(event) => set('birthday', event.target.value)}
        error={errors.birthday}
      />
      <ChoiceField
        name="marital-status"
        legend={t('MARITAL_STATUS')}
        options={MARITAL_STATUSES.map((status) => ({
          value: status,
          label: t(toKey('MARITAL', status)),
        }))}
        value={value.maritalStatus}
        onChange={(status) => set('maritalStatus', status)}
        error={errors.maritalStatus}
      />
      <ChoiceField
        name="gender"
        legend={t('GENDER')}
        options={GENDERS.map((gender) => ({ value: gender, label: t(toKey('GENDER', gender)) }))}
        value={value.gender}
        onChange={(gender) => set('gender', gender)}
        error={errors.gender}
      />
    </div>
  );
}

/**
 * The three password rules, ticked off as the user types. `policy` lists any
 * extra rule from the Clerk instance's own settings that the password fails —
 * shown only when Clerk is stricter than our rules.
 */
export function PasswordRules({
  id,
  password,
  policy,
}: {
  id: string;
  password: string;
  policy: string[];
}) {
  const { t } = useTranslate('auth');
  const checks = passwordChecks(password);
  const rules = [
    { met: checks.length, label: t('RULE_LENGTH') },
    { met: checks.letter, label: t('RULE_LETTER') },
    { met: checks.number, label: t('RULE_NUMBER') },
  ];

  return (
    <ul id={id} className="mt-2 space-y-1 text-xs">
      {rules.map((rule) => (
        <li
          key={rule.label}
          className={cn(
            'flex items-center gap-1.5 transition-colors',
            rule.met ? 'text-success' : 'text-muted-foreground',
          )}
        >
          {rule.met ? (
            <CheckCircle2 aria-hidden className="size-3.5" />
          ) : (
            <Circle aria-hidden className="size-3.5" />
          )}
          {rule.label}
          <span className="sr-only">— {t(rule.met ? 'RULE_MET' : 'RULE_NOT_MET')}</span>
        </li>
      ))}
      {password &&
        policy.map((key) => (
          <li key={key} className="flex items-center gap-1.5 text-destructive">
            <XCircle aria-hidden className="size-3.5" />
            {t(toKey('POLICY', key))}
          </li>
        ))}
    </ul>
  );
}

/** A password input that cannot exceed the maximum, with its rules underneath. */
export function NewPasswordField({
  password,
  onChange,
  policy,
  error,
  label,
}: {
  password: string;
  onChange: (value: string) => void;
  policy: string[];
  error?: string;
  label?: string;
}) {
  const { t } = useTranslate('auth');
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <Label htmlFor="new-password">{label ?? t('PASSWORD')}</Label>
      <div className="relative mt-1.5">
        <Input
          id="new-password"
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          value={password}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'new-password-error password-rules' : 'password-rules'}
          className="h-10 pe-10"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 end-0 flex items-center pe-3 text-muted-foreground hover:text-foreground"
        >
          {visible ? (
            <EyeOff aria-hidden className="size-4" />
          ) : (
            <Eye aria-hidden className="size-4" />
          )}
        </button>
      </div>
      <FieldMessage id="new-password" error={error} />
      <PasswordRules id="password-rules" password={password} policy={policy} />
    </div>
  );
}

export function SubmitButton({
  busy,
  children,
  className,
}: {
  busy: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      size="lg"
      className={cn('h-11 w-full', className)}
      disabled={busy}
      aria-busy={busy}
    >
      {busy && <Loader2 aria-hidden className="animate-spin" />}
      {children}
    </Button>
  );
}

/** A form-wide error, announced when it appears. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  );
}

/** Enter the 6-digit code Clerk emailed; resend it if it never arrived. */
export function CodeStep({
  destination,
  onVerify,
  onResend,
  onBack,
}: {
  destination: string;
  /** Throws on a wrong or expired code; the message is shown under the field. */
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<unknown>;
  onBack?: () => void;
}) {
  const { t } = useTranslate('auth');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'verify' | 'resend' | null>(null);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(code)) {
      setError(t('ERROR_CODE_FORMAT'));
      return;
    }
    setBusy('verify');
    setError('');
    try {
      await onVerify(code);
    } catch (err) {
      const errors = clerkErrors(err, t);
      setError(errors.code ?? firstError(errors));
    } finally {
      setBusy(null);
    }
  }

  async function resend() {
    setBusy('resend');
    setError('');
    try {
      await onResend();
      setCode('');
      notify({ kind: 'info', title: t('CODE_RESENT'), description: destination });
    } catch (err) {
      setError(firstError(clerkErrors(err, t)));
    } finally {
      setBusy(null);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm leading-relaxed text-foreground/80">
        {t('CODE_SENT_TO')}{' '}
        <span dir="ltr" className="latin font-medium text-foreground">
          {destination}
        </span>
      </p>
      <div>
        <Label htmlFor="otp">{t('CODE_LABEL')}</Label>
        <Input
          id="otp"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          value={code}
          onChange={(event) => setCode(latinDigits(event.target.value).replace(/\D/g, ''))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'otp-error' : undefined}
          className="latin mt-1.5 h-12 text-center text-xl tracking-[0.5em]"
        />
        <FieldMessage id="otp" error={error} />
      </div>
      <SubmitButton busy={busy === 'verify'}>{t('VERIFY')}</SubmitButton>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="link"
          className="h-auto px-0"
          onClick={resend}
          disabled={busy !== null}
        >
          {busy === 'resend' && <Loader2 aria-hidden className="animate-spin" />}
          {t('RESEND_CODE')}
        </Button>
        {onBack && (
          <Button
            type="button"
            variant="link"
            className="h-auto px-0 text-muted-foreground"
            onClick={onBack}
          >
            {t('BACK')}
          </Button>
        )}
      </div>
    </form>
  );
}
