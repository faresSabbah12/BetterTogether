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
  const { t: tc } = useTranslate();

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  return (
    <>
      <PageHero eyebrow={t('HERO_EYEBROW')} title={t('HERO_TITLE')} lead={t('HERO_LEAD')} />

      <Section title={t('SCOPE_TITLE')}>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-success-soft/40 p-6">
            <h3 className="text-base font-semibold text-success">{t('SCOPE_IS_TITLE')}</h3>
            <ul
              className="mt-4 space-y-2.5 ps-5 text-sm leading-[1.9]"
              style={{ listStyle: 'disc' }}
            >
              {list<string>('SCOPE_IS').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-border bg-warning-soft/40 p-6">
            <h3 className="text-base font-semibold text-warning">{t('SCOPE_IS_NOT_TITLE')}</h3>
            <ul
              className="mt-4 space-y-2.5 ps-5 text-sm leading-[1.9]"
              style={{ listStyle: 'disc' }}
            >
              {list<string>('SCOPE_IS_NOT').map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="team" muted title={t('TEAM_TITLE')}>
        <dl className="grid max-w-4xl gap-4 sm:grid-cols-2">
          <Field
            label={t('TEAM_RESEARCHER_LABEL')}
            value={`${PROJECT_INFO.researcher} — ${PROJECT_INFO.role}`}
          />
          <Field label={t('TEAM_INSTITUTION_LABEL')} value={PROJECT_INFO.institution} />
          <Field
            label={t('TEAM_SUPERVISOR_LABEL')}
            value={PROJECT_INFO.supervisor}
            fallback={t('TEAM_PENDING')}
          />
          <Field
            label={t('TEAM_REVIEW_LABEL')}
            value={PROJECT_INFO.lastReviewed}
            fallback={tc('LABELS_NOT_REVIEWED_YET')}
          />
        </dl>
        <p className="mt-5 max-w-3xl text-sm leading-[1.9] text-muted-foreground">
          {t('TEAM_NOTE')}
        </p>
        {PROJECT_INFO.approvalStatement && (
          <p className="mt-3 max-w-3xl rounded-xl border border-border bg-card p-4 text-sm">
            {PROJECT_INFO.approvalStatement}
          </p>
        )}
      </Section>

      <Section id="editorial" title={t('EDITORIAL_TITLE')}>
        <ul
          className="max-w-3xl space-y-3 ps-5 leading-[1.9] text-foreground/85"
          style={{ listStyle: 'disc' }}
        >
          {list<string>('EDITORIAL_ITEMS').map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <ReviewBadge className="mt-5" />
      </Section>

      <Section id="contact" muted title={t('CONTACT_TITLE')} lead={t('CONTACT_LEAD')}>
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-3">
            <ContactRow
              icon={Mail}
              label={t('CONTACT_EMAIL_LABEL')}
              value={PROJECT_INFO.email}
              fallback={t('CONTACT_PENDING')}
              href={PROJECT_INFO.email ? `mailto:${PROJECT_INFO.email}` : undefined}
            />
            <ContactRow
              icon={Phone}
              label={t('CONTACT_PHONE_LABEL')}
              value={PROJECT_INFO.phone}
              fallback={t('CONTACT_PENDING')}
            />
            <ContactRow
              icon={MapPin}
              label={t('CONTACT_ADDRESS_LABEL')}
              value={PROJECT_INFO.address}
              fallback={t('CONTACT_PENDING')}
            />
            <p className="pt-2 text-xs leading-[1.85] text-muted-foreground">
              {t('CONTACT_RESPONSE_NOTE')}
            </p>
          </div>

          <ContactForm />
        </div>
      </Section>

      <Section id="privacy" title={t('PRIVACY_TITLE')} lead={t('PRIVACY_LEAD')}>
        <dl className="grid max-w-4xl gap-4 sm:grid-cols-2">
          {list<PrivacyItem>('PRIVACY_ITEMS').map((item) => (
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
        title={t('ACCESSIBILITY_TITLE')}
        lead={t('ACCESSIBILITY_LEAD')}
      >
        <ul
          className="max-w-3xl space-y-3 ps-5 leading-[1.9] text-foreground/85"
          style={{ listStyle: 'disc' }}
        >
          {list<string>('ACCESSIBILITY_ITEMS').map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-5 flex max-w-3xl items-start gap-2 text-sm text-muted-foreground">
          <Accessibility aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {t('ACCESSIBILITY_FEEDBACK')}
        </p>
      </Section>

      <Section id="disclaimer">
        <div className="space-y-8">
          <Callout variant="info" title={t('DISCLAIMER_SECTION_TITLE')} className="max-w-3xl">
            <p>{t('DISCLAIMER_SECTION_BODY')}</p>
          </Callout>
          <RelatedPages
            links={[
              { to: '/journey', label: tc('NAV_JOURNEY') },
              { to: '/resources', label: tc('NAV_RESOURCES') },
              { to: '/faq', label: tc('NAV_FAQ') },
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
    if (!email || !message) return setError(t('CONTACT_VALIDATION'));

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
      <h3 className="text-base font-semibold">{t('CONTACT_FORM_TITLE')}</h3>

      {!isApiConfigured && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Lock aria-hidden className="size-4 shrink-0" />
          {t('CONTACT_FORM_DISABLED')}
        </p>
      )}

      <fieldset
        disabled={!isApiConfigured || status === 'sending' || status === 'done'}
        className="mt-5 space-y-4"
      >
        <legend className="sr-only">{t('CONTACT_FORM_TITLE')}</legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="contact-name">{t('CONTACT_FIELDS_NAME')}</Label>
            <Input
              id="contact-name"
              name="name"
              className="mt-1.5"
              autoComplete="name"
              maxLength={80}
            />
          </div>
          <div>
            <Label htmlFor="contact-email">{t('CONTACT_FIELDS_EMAIL')}</Label>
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
          <Label htmlFor="contact-subject">{t('CONTACT_FIELDS_SUBJECT')}</Label>
          <Input id="contact-subject" name="subject" className="mt-1.5" maxLength={120} />
        </div>

        <div>
          <Label htmlFor="contact-message">{t('CONTACT_FIELDS_MESSAGE')}</Label>
          <Textarea
            id="contact-message"
            name="message"
            rows={5}
            className="mt-1.5"
            maxLength={2000}
            required
          />
        </div>

        <p className="text-xs leading-[1.85] text-muted-foreground">{t('CONTACT_PRIVACY_NOTE')}</p>

        <Button type="submit" size="lg" className="h-11">
          {status === 'sending' ? t('CONTACT_SENDING') : t('CONTACT_SEND')}
        </Button>
      </fieldset>

      <p aria-live="polite" className="mt-4 text-sm">
        {error && <span className="text-destructive">{error}</span>}
        {status === 'done' && <span className="text-success">{t('CONTACT_SUCCESS')}</span>}
        {status === 'error' && <span className="text-destructive">{t('CONTACT_ERROR')}</span>}
      </p>
    </form>
  );
}
