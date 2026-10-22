import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { useTranslate } from '@/i18n';
import { NAV_ITEMS, PROJECT_INFO } from '@/lib/site';

export function SiteFooter() {
  const { t } = useTranslate();

  return (
    <footer className="border-t border-border bg-[linear-gradient(180deg,var(--muted),color-mix(in_oklch,var(--sage)_18%,var(--muted)))]">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <img
              src="/logo.svg"
              alt=""
              className="size-10 rounded-xl shadow-sm shadow-primary/30"
            />
            <div>
              <p className="text-base font-semibold">{t('BRAND_NAME')}</p>
              <p className="latin text-xs text-muted-foreground ltr:hidden">Better Together</p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-[1.9] text-foreground/70">
            {t('FOOTER_ABOUT')}
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            {t('FOOTER_CREDIT', {
              researcher: PROJECT_INFO.researcher,
              institution: PROJECT_INFO.institution,
            })}
          </p>
        </div>

        <nav aria-label={t('FOOTER_SECTIONS')}>
          <h2 className="mb-3 text-sm font-semibold">{t('FOOTER_SECTIONS')}</h2>
          <ul className="space-y-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-foreground/75 underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  {t(item.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-3 text-sm font-semibold">{t('FOOTER_LEGAL')}</h2>
          <ul className="space-y-2">
            <li>
              <Link
                to="/about#privacy"
                className="text-sm text-foreground/75 underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {t('FOOTER_PRIVACY')}
              </Link>
            </li>
            <li>
              <Link
                to="/about#accessibility"
                className="text-sm text-foreground/75 underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {t('FOOTER_ACCESSIBILITY')}
              </Link>
            </li>
            <li>
              <Link
                to="/about#disclaimer"
                className="text-sm text-foreground/75 underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {t('FOOTER_DISCLAIMER')}
              </Link>
            </li>
            <li>
              <Link
                to="/about#contact"
                className="text-sm text-foreground/75 underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {t('FOOTER_CONTACT')}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t('DISCLAIMER_SHORT')} {t('FOOTER_RIGHTS')}
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="no-print group inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-accent"
          >
            <ArrowUp
              aria-hidden
              className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
            />
            {t('FOOTER_BACK_TO_TOP')}
          </button>
        </div>
      </div>
    </footer>
  );
}
