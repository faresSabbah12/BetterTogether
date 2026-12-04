import { EyeOff } from 'lucide-react';
import { FormField } from '@/components/about/ContactFields';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { STORY_LIMITS, useStoryFields } from '@/hooks/useStoryFields';
import { useTranslate } from '@/i18n';

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <p className="latin mt-1 text-end text-xs text-muted-foreground">
      {value.length}/{max}
    </p>
  );
}

/**
 * The story's fields, laid out the same in the page form and the edit modal.
 * Ticking "anonymous" removes the name field: nothing to fill, nothing published.
 * `lockAuthor` (a moderator editing an anonymous story) hides the anonymity choice:
 * that one is the author's alone.
 */
export function StoryFields({
  form,
  idPrefix,
  lockAuthor = false,
}: {
  form: ReturnType<typeof useStoryFields>;
  idPrefix: string;
  lockAuthor?: boolean;
}) {
  const { t } = useTranslate('stories');
  const { bind, errors, touched, values, setValues } = form;

  return (
    <>
      {!lockAuthor && (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
          <Checkbox
            id={`${idPrefix}-anonymous`}
            checked={values.isAnonymous}
            onCheckedChange={(checked) =>
              setValues((current) => ({ ...current, isAnonymous: checked === true }))
            }
            className="mt-0.5"
            aria-describedby={`${idPrefix}-anonymous-hint`}
          />
          <div className="min-w-0">
            <Label
              htmlFor={`${idPrefix}-anonymous`}
              className="flex items-center gap-1.5 text-sm font-medium"
            >
              <EyeOff aria-hidden className="size-4 text-primary" />
              {t('SUBMIT_ANONYMOUS_LABEL')}
            </Label>
            <p
              id={`${idPrefix}-anonymous-hint`}
              className="mt-1 text-xs leading-[1.8] text-muted-foreground"
            >
              {t('SUBMIT_ANONYMOUS_HINT')}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {!values.isAnonymous && (
          <FormField
            id={`${idPrefix}-displayName`}
            label={t('SUBMIT_FIELDS_DISPLAY_NAME')}
            error={touched.displayName && errors.displayName}
          >
            <Input {...bind('displayName')} autoComplete="off" />
          </FormField>
        )}
        <FormField id={`${idPrefix}-ageRange`} label={t('SUBMIT_FIELDS_AGE_RANGE')}>
          <Input
            {...bind('ageRange')}
            placeholder={t('SUBMIT_FIELDS_AGE_RANGE_PLACEHOLDER')}
            autoComplete="off"
          />
        </FormField>
      </div>

      <FormField
        id={`${idPrefix}-title`}
        label={t('SUBMIT_FIELDS_TITLE')}
        error={touched.title && errors.title}
      >
        <Input {...bind('title')} placeholder={t('SUBMIT_FIELDS_TITLE_PLACEHOLDER')} />
        <Counter value={values.title} max={STORY_LIMITS.title.max} />
      </FormField>

      <FormField
        id={`${idPrefix}-body`}
        label={t('SUBMIT_FIELDS_BODY')}
        error={touched.body && errors.body}
      >
        {/* Wraps and grows downward (capped); never wider than its card. */}
        <Textarea
          {...bind('body')}
          rows={7}
          placeholder={t('SUBMIT_FIELDS_BODY_PLACEHOLDER')}
          className="max-h-96 resize-y wrap-anywhere"
        />
        <Counter value={values.body} max={STORY_LIMITS.body.max} />
      </FormField>
    </>
  );
}
