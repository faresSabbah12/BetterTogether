import { useState, type Dispatch, type SetStateAction } from 'react';
import { useTranslate } from '@/i18n';
import type { StoryInput } from '@/lib/api';

type Key = 'displayName' | 'ageRange' | 'title' | 'body';
const KEYS: Key[] = ['displayName', 'ageRange', 'title', 'body'];

// Limits mirror StorySubmission in server/BetterTogether.Api/Contracts.cs — change both together.
export const STORY_LIMITS: Record<Key, { min: number; max: number }> = {
  displayName: { min: 2, max: 40 },
  ageRange: { min: 0, max: 20 }, // optional
  title: { min: 5, max: 90 },
  body: { min: 50, max: 4000 },
};

export const EMPTY_STORY: StoryInput = {
  displayName: '',
  ageRange: '',
  title: '',
  body: '',
  isAnonymous: false,
};

/** What gets sent: trimmed, and no name at all when anonymous. */
export const trimmedStory = (values: StoryInput): StoryInput => ({
  isAnonymous: values.isAnonymous,
  displayName: values.isAnonymous ? '' : values.displayName.trim(),
  ageRange: values.ageRange.trim(),
  title: values.title.trim(),
  body: values.body.trim(),
});

/** The name is only asked for when the author wants it shown. */
const isRequired = (key: Key, values: StoryInput) =>
  key === 'displayName' ? !values.isAnonymous : key !== 'ageRange';

/**
 * Validation and input props for the story fields, like `useContactFields`. The caller
 * owns the values (the page form keeps a draft, the edit modal starts from a saved story).
 */
export function useStoryFields(
  values: StoryInput,
  setValues: Dispatch<SetStateAction<StoryInput>>,
  idPrefix: string,
) {
  const { t } = useTranslate('stories');
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});

  const errors = Object.fromEntries(
    KEYS.map((key) => {
      const value = values[key].trim();
      const message = !isRequired(key, values)
        ? ''
        : !value
          ? t('SUBMIT_ERR_REQUIRED')
          : value.length < STORY_LIMITS[key].min
            ? t('SUBMIT_ERR_MIN', { min: STORY_LIMITS[key].min })
            : '';
      return [key, message];
    }),
  ) as Record<Key, string>;

  /** Props shared by every text field. Errors only show once the field has been left. */
  const bind = (key: Key) => {
    const showError = touched[key] && errors[key] !== '';
    return {
      id: `${idPrefix}-${key}`,
      name: key,
      value: values[key],
      maxLength: STORY_LIMITS[key].max,
      required: isRequired(key, values),
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValues((current) => ({ ...current, [key]: event.target.value })),
      onBlur: () => setTouched((current) => ({ ...current, [key]: true })),
      'aria-invalid': showError || undefined,
      'aria-describedby': showError ? `${idPrefix}-${key}-error` : undefined,
    };
  };

  return {
    values,
    setValues,
    errors,
    touched,
    bind,
    valid: KEYS.every((key) => !errors[key]),
    resetTouched: () => setTouched({}),
  };
}
