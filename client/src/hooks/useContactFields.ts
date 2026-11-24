import { useState, type Dispatch, type SetStateAction } from 'react';
import { useTranslate } from '@/i18n';
import type { ContactInput } from '@/lib/api';

type Key = keyof ContactInput;
export const CONTACT_KEYS: Key[] = ['name', 'email', 'subject', 'message'];

// Limits mirror ContactSubmission in server/BetterTogether.Api/Contracts.cs — change both together.
export const LIMITS: Record<Key, { min: number; max: number }> = {
  name: { min: 2, max: 60 },
  email: { min: 0, max: 254 }, // 254 is the longest address SMTP allows
  subject: { min: 3, max: 100 },
  message: { min: 10, max: 1000 },
};

// Something@something.tld — stricter than the browser's type="email", which accepts "a@b".
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const EMPTY_CONTACT: ContactInput = { name: '', email: '', subject: '', message: '' };

/** The values, trimmed — what gets sent. */
export const trimmedContact = (values: ContactInput) =>
  Object.fromEntries(
    CONTACT_KEYS.map((key) => [key, values[key].trim()]),
  ) as unknown as ContactInput;

/**
 * Validation and input props for the four contact fields. The caller owns the values
 * (the page form keeps a draft, the edit modal starts from a saved request), `idPrefix`
 * keeps ids unique when both are on screen.
 */
export function useContactFields(
  values: ContactInput,
  setValues: Dispatch<SetStateAction<ContactInput>>,
  idPrefix: string,
) {
  const { t } = useTranslate('about');
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});

  const errors = Object.fromEntries(
    CONTACT_KEYS.map((key) => {
      const value = values[key].trim();
      const message = !value
        ? t('CONTACT_ERR_REQUIRED')
        : key === 'email'
          ? EMAIL_RE.test(value)
            ? ''
            : t('CONTACT_ERR_EMAIL')
          : value.length < LIMITS[key].min
            ? t('CONTACT_ERR_MIN', { min: LIMITS[key].min })
            : '';
      return [key, message];
    }),
  ) as Record<Key, string>;

  /** Props shared by every field. Errors only show once the field has been left. */
  const bind = (key: Key) => {
    const showError = touched[key] && errors[key] !== '';
    return {
      id: `${idPrefix}-${key}`,
      name: key,
      value: values[key],
      maxLength: LIMITS[key].max,
      required: true,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValues((current) => ({ ...current, [key]: event.target.value })),
      onBlur: () => setTouched((current) => ({ ...current, [key]: true })),
      'aria-invalid': showError || undefined,
      'aria-describedby': showError ? `${idPrefix}-${key}-error` : undefined,
    };
  };

  return {
    values,
    errors,
    touched,
    bind,
    valid: CONTACT_KEYS.every((key) => !errors[key]),
    resetTouched: () => setTouched({}),
  };
}
