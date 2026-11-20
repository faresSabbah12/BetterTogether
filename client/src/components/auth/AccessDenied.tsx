import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useTranslate } from '@/i18n';

/** Shown in place of a page the signed-in user's role does not allow. */
export function AccessDenied() {
  const { t } = useTranslate('auth');
  const { t: tc } = useTranslate();
  usePageMeta(`${t('ACCESS_DENIED_TITLE')} — ${tc('BRAND_NAME')}`);

  return (
    <div className="container-page py-20 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-destructive/10">
        <ShieldX aria-hidden className="size-8 text-destructive" />
      </span>
      <h1 className="mt-5 text-2xl sm:text-3xl">{t('ACCESS_DENIED_TITLE')}</h1>
      <p className="mx-auto mt-4 max-w-md text-foreground/75">{t('ACCESS_DENIED_BODY')}</p>
      <Button asChild size="lg" className="mt-7 h-11 px-5">
        <Link to="/">
          {tc('ACTIONS_BACK_HOME')}
          <ArrowLeft aria-hidden className="ltr:-scale-x-100" />
        </Link>
      </Button>
    </div>
  );
}
