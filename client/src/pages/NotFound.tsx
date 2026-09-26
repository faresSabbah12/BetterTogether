import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';
import { NAV_ITEMS } from '@/lib/site';

export default function NotFound() {
  const { t } = useTranslate('common');
  usePageMeta(`${t('notFound.title')} — ${t('brand.name')}`);

  return (
    <div className="container-page py-20 text-center">
      <p className="latin text-6xl font-bold text-primary/30">404</p>
      <h1 className="mt-4 text-2xl sm:text-3xl">{t('notFound.title')}</h1>
      <p className="mx-auto mt-4 max-w-md text-foreground/75">{t('notFound.body')}</p>

      <Button asChild size="lg" className="mt-7 h-11 px-5">
        <Link to="/">
          {t('actions.backHome')}
          <ArrowLeft aria-hidden />
        </Link>
      </Button>

      <ul className="mx-auto mt-10 flex max-w-2xl flex-wrap justify-center gap-2">
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="inline-block rounded-full border border-border bg-card px-3.5 py-1.5 text-sm hover:border-primary/40"
            >
              {t(item.labelKey)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
