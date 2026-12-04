import { Callout, PageHero, RelatedPages, Section } from '@/components/common/Page';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { LEGAL_PAGES, PROJECT_INFO } from '@/lib/site';

/** `/about`: what the site is and is not, and who made it. Contact and the legal texts have pages of their own. */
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
        </dl>
        {PROJECT_INFO.approvalStatement && (
          <p className="mt-3 max-w-3xl rounded-xl border border-border bg-card p-4 text-sm">
            {PROJECT_INFO.approvalStatement}
          </p>
        )}
      </Section>

      <Section>
        <div className="space-y-8">
          <Callout variant="info" title={t('DISCLAIMER_SECTION_TITLE')} className="max-w-3xl">
            <p>{t('DISCLAIMER_SECTION_BODY')}</p>
          </Callout>
          <RelatedPages
            links={[
              { to: '/contact', label: tc('NAV_CONTACT') },
              ...LEGAL_PAGES.map((page) => ({ to: page.to, label: tc(page.labelKey) })),
              { to: '/journey', label: tc('NAV_JOURNEY') },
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
