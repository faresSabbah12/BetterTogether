/**
 * Account roles and profile fields, with the rules for them. Pure — no bundler
 * imports — so `npm run check:auth` can load this file directly.
 *
 * Where each piece lives in Clerk:
 *   - names and email   -> the user's standard fields
 *   - profile fields    -> `unsafeMetadata`, which the user can edit from the
 *                          browser. Read it defensively; never trust it for access.
 *   - role              -> `publicMetadata`, writable only by our API with the
 *                          Clerk secret key.
 */

export const ROLES = ['admin', 'user'] as const;
export type Role = (typeof ROLES)[number];

/** Admin only on an exact match; anything missing or unknown is a plain user. */
export function roleOf(publicMetadata: Record<string, unknown> | null | undefined): Role {
  return publicMetadata?.role === 'admin' ? 'admin' : 'user';
}

/** Add an option here and a `MARITAL_<VALUE>` label to `locales/<lang>/auth.json`. */
export const MARITAL_STATUSES = ['single', 'married'] as const;
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];

export const GENDERS = ['male', 'female'] as const;
export type Gender = (typeof GENDERS)[number];

/** The profile form as typed. `phone` is the national part, after +962. */
export type ProfileForm = {
  firstName: string;
  lastName: string;
  birthday: string;
  maritalStatus: MaritalStatus | '';
  gender: Gender | '';
  phone: string;
};

/** What is written to `unsafeMetadata`. `phone` is E.164: +9627XXXXXXXX. */
export type ProfileMetadata = {
  birthday: string;
  maritalStatus: MaritalStatus;
  gender: Gender;
  phone: string;
};

export const EMPTY_PROFILE: ProfileForm = {
  firstName: '',
  lastName: '',
  birthday: '',
  maritalStatus: '',
  gender: '',
  phone: '',
};

export const NAME_MAX = 50;
export const PASSWORD_MIN = 8;
/** Enforced, but deliberately not listed among the rules shown to the user. */
export const PASSWORD_MAX = 20;

/** The three rules shown under the password field, re-evaluated on every keystroke. */
export function passwordChecks(password: string) {
  return {
    length: password.length >= PASSWORD_MIN,
    letter: /\p{L}/u.test(password),
    number: /\p{Nd}/u.test(password),
  };
}

export function isPasswordValid(password: string) {
  return password.length <= PASSWORD_MAX && Object.values(passwordChecks(password)).every(Boolean);
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email.trim());
}

/** ٠١٢ -> 012, so an Arabic keyboard can type codes and phone numbers. */
export const latinDigits = (text: string) =>
  text.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

/**
 * A Jordanian mobile number (Zain 079, Orange 077, Umniah 078) in E.164, or null.
 * Accepts 079…, 79…, +96279…, 0096279…, spaces and dashes, and Arabic-Indic digits.
 */
export function toJordanMobile(input: string): string | null {
  const national = latinDigits(input)
    .replace(/[\s()-]/g, '')
    .replace(/^(\+|00)?962/, '')
    .replace(/^0/, '');
  return /^7[789]\d{7}$/.test(national) ? `+962${national}` : null;
}

/** +962791234567 -> +962 79 123 4567 */
export function formatJordanMobile(e164: string) {
  return e164.replace(/^\+962(\d{2})(\d{3})(\d{4})$/, '+962 $1 $2 $3');
}

/** A real calendar date, YYYY-MM-DD, from 1900 up to today. */
export function isValidBirthday(value: string, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects dates the parser rolls over, such as 2023-02-31.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && date <= today;
}

/** Today as YYYY-MM-DD, the `max` of the birthday picker. */
export const todayIso = () => new Date().toISOString().slice(0, 10);

/** Field -> translation key in `auth.json`. Empty object = valid. */
export function validateProfile(form: ProfileForm): Partial<Record<keyof ProfileForm, string>> {
  const errors: Partial<Record<keyof ProfileForm, string>> = {};
  if (!form.firstName.trim()) errors.firstName = 'ERROR_REQUIRED';
  if (!form.lastName.trim()) errors.lastName = 'ERROR_REQUIRED';
  if (!isValidBirthday(form.birthday))
    errors.birthday = form.birthday ? 'ERROR_BIRTHDAY' : 'ERROR_REQUIRED';
  if (!oneOf(MARITAL_STATUSES, form.maritalStatus)) errors.maritalStatus = 'ERROR_REQUIRED';
  if (!oneOf(GENDERS, form.gender)) errors.gender = 'ERROR_REQUIRED';
  if (!toJordanMobile(form.phone)) errors.phone = form.phone ? 'ERROR_PHONE' : 'ERROR_REQUIRED';
  return errors;
}

/** Call only after `validateProfile` returned no errors. */
export function toMetadata(form: ProfileForm): ProfileMetadata {
  return {
    birthday: form.birthday,
    maritalStatus: form.maritalStatus as MaritalStatus,
    gender: form.gender as Gender,
    phone: toJordanMobile(form.phone)!,
  };
}

/** Rebuilds the form from a Clerk user. Anything malformed in `unsafeMetadata` comes back empty. */
export function profileFrom(user: {
  firstName: string | null;
  lastName: string | null;
  unsafeMetadata: Record<string, unknown>;
}): ProfileForm {
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const birthday = text(user.unsafeMetadata.birthday);
  const phone = toJordanMobile(text(user.unsafeMetadata.phone));
  return {
    firstName: user.firstName ?? '',
    lastName: user.lastName ?? '',
    birthday: isValidBirthday(birthday) ? birthday : '',
    maritalStatus: oneOf(MARITAL_STATUSES, user.unsafeMetadata.maritalStatus) ?? '',
    gender: oneOf(GENDERS, user.unsafeMetadata.gender) ?? '',
    phone: phone ? phone.slice(4) : '',
  };
}

/** What Noor is told about the user. The last name, email and phone are never included. */
export type NoorProfile = {
  name?: string;
  gender?: Gender;
  maritalStatus?: MaritalStatus;
  age?: number;
};

/**
 * The first name, cut down to letters and spaces (30 at most) so free text from an
 * editable field cannot carry digits, symbols or markup to the model. Empty when nothing is left.
 * The server applies the same rule again; change both together.
 */
export function noorName(firstName: string): string {
  return firstName
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{M} ]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim()
    .slice(0, 30)
    .trim();
}

/** Whole years from a YYYY-MM-DD birthday to `today`. */
export function ageOn(birthday: string, today = new Date()) {
  const [year, month, day] = birthday.split('-').map(Number);
  const hadBirthday =
    today.getUTCMonth() + 1 > month ||
    (today.getUTCMonth() + 1 === month && today.getUTCDate() >= day);
  return today.getUTCFullYear() - year - (hadBirthday ? 0 : 1);
}

/** The account fields Noor may use, from `profileFrom`'s already-cleaned values. Missing ones are left out. */
export function noorProfile(
  user: Parameters<typeof profileFrom>[0] | null | undefined,
  today = new Date(),
): NoorProfile {
  if (!user) return {};
  const form = profileFrom(user);
  const name = noorName(form.firstName);
  return {
    ...(name && { name }),
    ...(form.gender && { gender: form.gender }),
    ...(form.maritalStatus && { maritalStatus: form.maritalStatus }),
    ...(form.birthday && { age: ageOn(form.birthday, today) }),
  };
}

function oneOf<T extends string>(options: readonly T[], value: unknown): T | undefined {
  return options.find((option) => option === value);
}
