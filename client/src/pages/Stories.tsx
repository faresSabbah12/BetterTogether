import { useEffect, useState } from 'react';
import { Flag, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Callout, PageHero, RelatedPages, Section } from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { api, isApiConfigured, type Story } from '@/lib/api';

type Sample = {
  id: string;
  displayName: string;
  ageRange: string;
  title: string;
  body: string;
};

export default function Stories() {
  const { t, list } = useTranslate('stories');
  const { t: tc } = useTranslate('common');

  usePageMeta(t('meta.title'), t('meta.description'));

  const samples = list<Sample>('samples');

  return (
    <>
      <PageHero
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        lead={t('hero.lead')}
        note={t('hero.note')}
      />

      {!isApiConfigured && (
        <Section>
          <Callout variant="warn" title={t('notConfigured.title')} className="max-w-3xl">
            <p>{t('notConfigured.body')}</p>
            <p className="mt-3 inline-flex rounded-md bg-card px-2 py-1 text-xs font-medium">
              {t('notConfigured.badge')}
            </p>
          </Callout>
        </Section>
      )}

      <Section muted title={t('list.title')}>
        {isApiConfigured ? (
          <PublishedStories />
        ) : (
          <>
            <p className="mb-5 text-sm text-muted-foreground">{t('notConfigured.previewLabel')}</p>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {samples.map((sample) => (
                <li key={sample.id}>
                  <StoryCard
                    title={sample.title}
                    body={sample.body}
                    displayName={sample.displayName}
                    ageRange={sample.ageRange}
                    disabled
                  />
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-6 text-xs text-muted-foreground">{tc('disclaimer.notAdvice')}</p>
      </Section>

      <Section title={t('submit.title')} lead={t('submit.lead')}>
        <SubmitStory />
      </Section>

      <Section muted>
        <div className="space-y-8">
          <Callout variant="urgent" title={t('safety.title')} className="max-w-3xl">
            <p>{t('safety.body')}</p>
          </Callout>
          <RelatedPages
            links={[
              { to: '/symptoms', label: tc('nav.symptoms') },
              { to: '/husband', label: tc('nav.husband') },
              { to: '/about', label: tc('nav.about') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}

function StoryCard({
  title,
  body,
  displayName,
  ageRange,
  disabled,
  onReport,
}: {
  title: string;
  body: string;
  displayName: string;
  ageRange?: string | null;
  disabled?: boolean;
  onReport?: () => void;
}) {
  const { t } = useTranslate('stories');

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-5">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 grow text-sm leading-[1.9] text-foreground/75">{body}</p>
      <footer className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-xs text-muted-foreground">
          {displayName || t('list.anonymous')}
          {ageRange ? ` · ${ageRange}` : ''}
        </p>
        {!disabled && onReport && (
          <button
            type="button"
            onClick={onReport}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
          >
            <Flag aria-hidden className="size-3" />
            {t('list.reportLabel')}
          </button>
        )}
      </footer>
    </article>
  );
}

function PublishedStories() {
  const { t } = useTranslate('stories');
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; items: Story[] }>({
    status: 'loading',
    items: [],
  });

  useEffect(() => {
    let active = true;
    api<Story[]>('/api/stories')
      .then((items) => active && setState({ status: 'ready', items }))
      .catch(() => active && setState({ status: 'error', items: [] }));
    return () => {
      active = false;
    };
  }, []);

  if (state.status === 'loading')
    return <p className="text-muted-foreground">{t('list.loading')}</p>;
  if (state.status === 'error') return <p className="text-muted-foreground">{t('list.error')}</p>;
  if (!state.items.length) return <p className="text-muted-foreground">{t('list.empty')}</p>;

  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {state.items.map((story) => (
        <li key={story.id}>
          <StoryCard
            title={story.title}
            body={story.body}
            displayName={story.displayName}
            ageRange={story.ageRange}
            onReport={() => {
              void api(`/api/stories/${story.id}/report`, { method: 'POST' });
              window.alert(t('list.reportSent'));
            }}
          />
        </li>
      ))}
    </ul>
  );
}

function SubmitStory() {
  const { t, list } = useTranslate('stories');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const body = String(form.get('body') ?? '').trim();

    if (!consent) return setError(t('submit.validation.consent'));
    if (!title) return setError(t('submit.validation.title'));
    if (body.length < 50) return setError(t('submit.validation.body'));

    setError('');
    setStatus('sending');
    try {
      await api('/api/stories', {
        method: 'POST',
        body: JSON.stringify({
          displayName: String(form.get('displayName') ?? '').trim(),
          ageRange: String(form.get('ageRange') ?? '').trim(),
          title,
          body,
          consent: true,
        }),
      });
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="rounded-3xl border border-border bg-secondary/30 p-6">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <ShieldCheck aria-hidden className="size-5 text-primary" />
          {t('submit.consentTitle')}
        </h3>
        <ul
          className="mt-4 space-y-3 ps-5 text-sm leading-[1.9] text-foreground/80"
          style={{ listStyle: 'disc' }}
        >
          {list<string>('submit.consentPoints').map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>

      <form
        onSubmit={onSubmit}
        className="rounded-3xl border border-border bg-card p-6"
        aria-describedby={isApiConfigured ? undefined : 'stories-disabled'}
      >
        {!isApiConfigured && (
          <p
            id="stories-disabled"
            className="mb-5 flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground"
          >
            <Lock aria-hidden className="size-4 shrink-0" />
            {t('submit.disabledNote')}
          </p>
        )}

        <fieldset
          disabled={!isApiConfigured || status === 'sending' || status === 'done'}
          className="space-y-4"
        >
          <legend className="sr-only">{t('submit.title')}</legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="displayName">{t('submit.fields.displayName')}</Label>
              <Input
                id="displayName"
                name="displayName"
                className="mt-1.5"
                placeholder={t('submit.fields.displayNamePlaceholder')}
                autoComplete="off"
                maxLength={40}
              />
            </div>
            <div>
              <Label htmlFor="ageRange">{t('submit.fields.ageRange')}</Label>
              <Input
                id="ageRange"
                name="ageRange"
                className="mt-1.5"
                placeholder={t('submit.fields.ageRangePlaceholder')}
                autoComplete="off"
                maxLength={20}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="title">{t('submit.fields.title')}</Label>
            <Input
              id="title"
              name="title"
              className="mt-1.5"
              placeholder={t('submit.fields.titlePlaceholder')}
              maxLength={90}
              required
            />
          </div>

          <div>
            <Label htmlFor="body">{t('submit.fields.body')}</Label>
            <Textarea
              id="body"
              name="body"
              rows={7}
              className="mt-1.5"
              placeholder={t('submit.fields.bodyPlaceholder')}
              maxLength={4000}
              required
            />
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-4">
            <Checkbox
              id="consent"
              checked={consent}
              onCheckedChange={(value) => setConsent(value === true)}
              className="mt-0.5"
            />
            <Label htmlFor="consent" className="text-sm leading-[1.8] font-normal">
              {t('submit.consentCheckbox')}
            </Label>
          </div>

          <Button type="submit" size="lg" className="h-11">
            {status === 'sending' ? t('submit.sending') : t('submit.button')}
          </Button>
        </fieldset>

        <p aria-live="polite" className="mt-4 text-sm">
          {error && <span className="text-destructive">{error}</span>}
          {status === 'done' && (
            <span className="text-accent-foreground">{t('submit.success')}</span>
          )}
          {status === 'error' && <span className="text-destructive">{t('submit.error')}</span>}
        </p>
      </form>
    </div>
  );
}
