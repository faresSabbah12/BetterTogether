import { useState } from 'react';
import { Accessibility, Lock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Callout, PageHero, RelatedPages, ReviewBadge, Section } from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { api, isApiConfigured } from '@/lib/api';
import { PROJECT_INFO } from '@/lib/site';

type PrivacyItem = { label: string; text: string };

export default function About() {
  const { t, list } = useTranslate('about');
  const { t: tc } = useTranslate('common');

  usePageMeta(t('meta.title'), t('meta.description'));

  return (
    <>
      <PageHero eyebrow={t('hero.eyebrow')} title={t('hero.title')} lead={t('hero.lead')} />

      <Section title={t('scope.title')}>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-sage-soft/40 p-6">
            <h3 className="text-base font-semibold text-accent-foreground">{t('scope.isTitle')}</h3>
            <ul
              className="mt-4 space-y-2.5 ps-5 text-sm leading-[1.9]"
              style={{ listStyle: 'disc' }}
            >
              {list<string>('scope.is').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-border bg-secondary/40 p-6">
            <h3 className="text-base font-semibold text-secondary-foreground">
              {t('scope.isNotTitle')}
            </h3>
            <ul
              className="mt-4 space-y-2.5 ps-5 text-sm leading-[1.9]"
              style={{ listStyle: 'disc' }}
            >
              {list<string>('scope.isNot').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="team" muted title={t('team.title')}>
        <dl className="grid max-w-4xl gap-4 sm:grid-cols-2">
          <Field
            label={t('team.researcherLabel')}
            value={`${PROJECT_INFO.researcher} — ${PROJECT_INFO.role}`}
          />
          <Field label={t('team.institutionLabel')} value={PROJECT_INFO.institution} />
          <Field
            label={t('team.supervisorLabel')}
            value={PROJECT_INFO.supervisor}
            fallback={t('team.pending')}
          />
          <Field
            label={t('team.reviewLabel')}
            value={PROJECT_INFO.lastReviewed}
            fallback={tc('labels.notReviewedYet')}
          />
        </dl>
        <p className="mt-5 max-w-3xl text-sm leading-[1.9] text-muted-foreground">
          {t('team.note')}
        </p>
        {PROJECT_INFO.approvalStatement && (
          <p className="mt-3 max-w-3xl rounded-xl border border-border bg-card p-4 text-sm">
            {PROJECT_INFO.approvalStatement}
          </p>
        )}
      </Section>

      <Section id="editorial" title={t('editorial.title')}>
        <ul
          className="max-w-3xl space-y-3 ps-5 leading-[1.9] text-foreground/85"
          style={{ listStyle: 'disc' }}
        >
          {list<string>('editorial.items').map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <ReviewBadge className="mt-5" />
      </Section>

      <Section id="contact" muted title={t('contact.title')} lead={t('contact.lead')}>
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-3">
            <ContactRow
              icon={Mail}
              label={t('contact.emailLabel')}
              value={PROJECT_INFO.email}
              fallback={t('contact.pending')}
              href={PROJECT_INFO.email ? `mailto:${PROJECT_INFO.email}` : undefined}
            />
            <ContactRow
              icon={Phone}
              label={t('contact.phoneLabel')}
              value={PROJECT_INFO.phone}
              fallback={t('contact.pending')}
            />
            <ContactRow
              icon={MapPin}
              label={t('contact.addressLabel')}
              value={PROJECT_INFO.address}
              fallback={t('contact.pending')}
            />
            <p className="pt-2 text-xs leading-[1.85] text-muted-foreground">
              {t('contact.responseNote')}
            </p>
          </div>

          <ContactForm />
        </div>
      </Section>

      <Section id="privacy" title={t('privacy.title')} lead={t('privacy.lead')}>
        <dl className="grid max-w-4xl gap-4 sm:grid-cols-2">
          {list<PrivacyItem>('privacy.items').map((item) => (
            <div key={item.label} className="rounded-2xl border border-border bg-card p-5">
              <dt className="flex items-center gap-2 text-sm font-semibold text-primary">
                <ShieldCheck aria-hidden className="size-4" />
                {item.label}
              </dt>
              <dd className="mt-2 text-sm leading-[1.9] text-foreground/80">{item.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        id="accessibility"
        muted
        title={t('accessibility.title')}
        lead={t('accessibility.lead')}
      >
        <ul
          className="max-w-3xl space-y-3 ps-5 leading-[1.9] text-foreground/85"
          style={{ listStyle: 'disc' }}
        >
          {list<string>('accessibility.items').map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-5 flex max-w-3xl items-start gap-2 text-sm text-muted-foreground">
          <Accessibility aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {t('accessibility.feedback')}
        </p>
      </Section>

      <Section id="disclaimer">
        <div className="space-y-8">
          <Callout variant="info" title={t('disclaimerSection.title')} className="max-w-3xl">
            <p>{t('disclaimerSection.body')}</p>
          </Callout>
          <RelatedPages
            links={[
              { to: '/journey', label: tc('nav.journey') },
              { to: '/resources', label: tc('nav.resources') },
              { to: '/faq', label: tc('nav.faq') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}

function Field({ label, value, fallback }: { label: string; value: string; fallback?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={`mt-1.5 text-sm ${value ? 'font-medium' : 'text-muted-foreground italic'}`}>
        {value || fallback}
      </dd>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  fallback,
  href,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  fallback: string;
  href?: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft/70 text-primary">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {value ? (
          href ? (
            <a
              href={href}
              className="latin text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {value}
            </a>
          ) : (
            <p className="latin text-sm font-medium">{value}</p>
          )
        ) : (
          <p className="text-sm text-muted-foreground italic">{fallback}</p>
        )}
      </div>
    </div>
  );
}

function ContactForm() {
  const { t } = useTranslate('about');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const message = String(form.get('message') ?? '').trim();
    if (!email || !message) return setError(t('contact.validation'));

    setError('');
    setStatus('sending');
    try {
      await api('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: String(form.get('name') ?? '').trim(),
          email,
          subject: String(form.get('subject') ?? '').trim(),
          message,
        }),
      });
      setStatus('done');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-3xl border border-border bg-card p-6">
      <h3 className="text-base font-semibold">{t('contact.formTitle')}</h3>

      {!isApiConfigured && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Lock aria-hidden className="size-4 shrink-0" />
          {t('contact.formDisabled')}
        </p>
      )}

      <fieldset
        disabled={!isApiConfigured || status === 'sending' || status === 'done'}
        className="mt-5 space-y-4"
      >
        <legend className="sr-only">{t('contact.formTitle')}</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="contact-name">{t('contact.fields.name')}</Label>
            <Input
              id="contact-name"
              name="name"
              className="mt-1.5"
              autoComplete="name"
              maxLength={80}
            />
          </div>
          <div>
            <Label htmlFor="contact-email">{t('contact.fields.email')}</Label>
            <Input
              id="contact-email"
              name="email"
              type="email"
              className="mt-1.5 latin"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="contact-subject">{t('contact.fields.subject')}</Label>
          <Input id="contact-subject" name="subject" className="mt-1.5" maxLength={120} />
        </div>

        <div>
          <Label htmlFor="contact-message">{t('contact.fields.message')}</Label>
          <Textarea
            id="contact-message"
            name="message"
            rows={5}
            className="mt-1.5"
            maxLength={2000}
            required
          />
        </div>

        <p className="text-xs leading-[1.85] text-muted-foreground">{t('contact.privacyNote')}</p>

        <Button type="submit" size="lg" className="h-11">
          {status === 'sending' ? t('contact.sending') : t('contact.send')}
        </Button>
      </fieldset>

      <p aria-live="polite" className="mt-4 text-sm">
        {error && <span className="text-destructive">{error}</span>}
        {status === 'done' && (
          <span className="text-accent-foreground">{t('contact.success')}</span>
        )}
        {status === 'error' && <span className="text-destructive">{t('contact.error')}</span>}
      </p>
    </form>
  );
}
