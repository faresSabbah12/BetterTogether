import { useContactFields, LIMITS } from '@/hooks/useContactFields';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTranslate } from '@/i18n';

/** Name, email, subject and message, laid out the same wherever they appear. */
export function ContactFields({
  form,
  idPrefix,
}: {
  form: ReturnType<typeof useContactFields>;
  idPrefix: string;
}) {
  const { t } = useTranslate('about');
  const { bind, errors, touched, values } = form;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id={`${idPrefix}-name`}
          label={t('CONTACT_FIELDS_NAME')}
          error={touched.name && errors.name}
        >
          <Input {...bind('name')} autoComplete="name" />
        </FormField>
        <FormField
          id={`${idPrefix}-email`}
          label={t('CONTACT_FIELDS_EMAIL')}
          error={touched.email && errors.email}
        >
          <Input {...bind('email')} type="email" className="latin" autoComplete="email" />
        </FormField>
      </div>

      <FormField
        id={`${idPrefix}-subject`}
        label={t('CONTACT_FIELDS_SUBJECT')}
        error={touched.subject && errors.subject}
      >
        <Input {...bind('subject')} />
      </FormField>

      <FormField
        id={`${idPrefix}-message`}
        label={t('CONTACT_FIELDS_MESSAGE')}
        error={touched.message && errors.message}
      >
        {/* Wraps and grows downward (capped); never wider than its card. */}
        <Textarea {...bind('message')} rows={5} className="max-h-72 resize-y break-words" />
        <p className="latin mt-1 text-end text-xs text-muted-foreground">
          {values.message.length}/{LIMITS.message.max}
        </p>
      </FormField>
    </>
  );
}

export function FormField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string | false;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1.5">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
