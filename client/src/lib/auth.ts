import { isClerkAPIResponseError } from '@clerk/clerk-react/errors';

/** Field name -> message. `form` holds what belongs to no single field. */
export type FormErrors = Record<string, string>;

/** Clerk error codes we explain in the visitor's language (keys in `auth.json`). */
const KNOWN_CODES: Record<string, string> = {
  form_identifier_exists: 'ERROR_EMAIL_TAKEN',
  form_identifier_not_found: 'ERROR_CREDENTIALS',
  form_password_incorrect: 'ERROR_CREDENTIALS',
  form_password_pwned: 'ERROR_PASSWORD_PWNED',
  form_password_length_too_short: 'ERROR_PASSWORD_POLICY',
  form_password_length_too_long: 'ERROR_PASSWORD_POLICY',
  form_password_validation_failed: 'ERROR_PASSWORD_POLICY',
  form_password_not_strong_enough: 'ERROR_PASSWORD_POLICY',
  form_param_format_invalid: 'ERROR_FORMAT',
  form_code_incorrect: 'ERROR_CODE_INCORRECT',
  verification_expired: 'ERROR_CODE_EXPIRED',
  verification_failed: 'ERROR_CODE_EXPIRED',
  too_many_requests: 'ERROR_TOO_MANY',
  user_locked: 'ERROR_LOCKED',
  session_reverification_required: 'ERROR_REVERIFY',
};

/** Clerk parameter -> our field name. */
const FIELDS: Record<string, string> = {
  email_address: 'email',
  identifier: 'email',
  password: 'password',
  first_name: 'firstName',
  last_name: 'lastName',
  code: 'code',
};

/** Which account was wrong stays vague on purpose: it reads as one message, not two hints. */
const FORM_LEVEL = new Set(['form_identifier_not_found', 'form_password_incorrect']);

/**
 * Turns whatever a Clerk call threw into messages for the form. Known codes are
 * translated; anything else shows Clerk's own explanation rather than nothing.
 */
export function clerkErrors(error: unknown, t: (key: string) => string): FormErrors {
  if (!isClerkAPIResponseError(error)) return { form: t('ERROR_GENERIC') };

  const errors: FormErrors = {};
  for (const item of error.errors) {
    const field = FORM_LEVEL.has(item.code)
      ? 'form'
      : (FIELDS[item.meta?.paramName ?? ''] ?? 'form');
    const key = KNOWN_CODES[item.code];
    errors[field] ??= key ? t(key) : (item.longMessage ?? item.message);
  }
  return errors;
}

/** The first message, for a toast. */
export const firstError = (errors: FormErrors) => Object.values(errors)[0];
