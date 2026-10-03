import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { useTranslate } from '@/i18n';
import { NAV_ITEMS, PROJECT_INFO } from '@/lib/site';

export function SiteFooter() {
  const { t } = useTranslate('common');

  return (
    <footer className="border-t border-border bg-muted/50">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="text-base font-semibold">{t('brand.name')}</p>
          <p className="latin text-xs text-muted-foreground">Better Together</p>
          <p className="mt-4 max-w-sm text-sm leading-[1.9] text-foreground/70">
            {t('footer.about')}
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            {t('footer.credit', {
              researcher: PROJECT_INFO.researcher,
              institution: PROJECT_INFO.institution,
            })}
          </p>
        </div>

        <nav aria-label={t('footer.sections')}>
          <h2 className="mb-3 text-sm font-semibold">{t('footer.sections')}</h2>
          <ul className="space-y-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-foreground/70 underline-offset-4 hover:text-primary hover:underline"
                >
                  {t(item.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-3 text-sm font-semibold">{t('footer.legal')}</h2>
          <ul className="space-y-2">
            <li>
              <Link
                to="/about#privacy"
                className="text-sm text-foreground/70 underline-offset-4 hover:text-primary hover:underline"
              >
                {t('footer.privacy')}
              </Link>
            </li>
            <li>
              <Link
                to="/about#accessibility"
                className="text-sm text-foreground/70 underline-offset-4 hover:text-primary hover:underline"
              >
                {t('footer.accessibility')}
              </Link>
            </li>
            <li>
              <Link
                to="/about#disclaimer"
                className="text-sm text-foreground/70 underline-offset-4 hover:text-primary hover:underline"
              >
                {t('footer.disclaimer')}
              </Link>
            </li>
            <li>
              <Link
                to="/about#contact"
                className="text-sm text-foreground/70 underline-offset-4 hover:text-primary hover:underline"
              >
                {t('footer.contact')}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t('disclaimer.short')} {t('footer.rights')}
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="no-print inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-muted"
          >
            <ArrowUp aria-hidden className="size-3.5" />
            {t('footer.backToTop')}
          </button>
        </div>
      </div>
    </footer>
  );
}
