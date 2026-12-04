import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { Lock, LogIn, Mail, Phone } from 'lucide-react';
import { ContactFields } from '@/components/about/ContactFields';
import { RequestsSection } from '@/components/about/RequestsSection';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Callout, PageHero, Section } from '@/components/common/Page';
import { useContactRequests } from '@/hooks/useContactRequests';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { usePageMeta } from '@/hooks/usePageMeta';
import { EMPTY_CONTACT, trimmedContact, useContactFields } from '@/hooks/useContactFields';
import { useTranslate } from '@/i18n';
import { isApiConfigured, type ContactInput } from '@/lib/api';
import { notify } from '@/lib/notify';
import { PROJECT_INFO } from '@/lib/site';

/** `/contact`: the team's details, the contact form, and the signed-in user's own requests. */
export default function Contact() {
  const { t } = useTranslate('about');
  const { t: tc } = useTranslate();
  const { requests, loaded, send, update, remove } = useContactRequests();
  // Which request to bring into view: one a notification links to (?request=…, opened),
  // or the one just sent (scrolled to and flashed).
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedId = searchParams.get('request');
  const [sentId, setSentId] = useState<string | null>(null);

  const sendAndShow = useCallback(
    async (input: ContactInput) => setSentId(await send(input)),
    [send],
  );
  const clearFocus = useCallback(() => {
    setSentId(null);
    // Drop the link once used, so the same notification can open it again later.
    if (linkedId) {
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params);
          next.delete('request');
          return next;
        },
        { replace: true },
      );
    }
  }, [linkedId, setSearchParams]);

  usePageMeta(`${t('CONTACT_TITLE')} — ${tc('BRAND_NAME')}`, t('CONTACT_LEAD'));

  return (
    <>
      <PageHero eyebrow={t('HERO_EYEBROW')} title={t('CONTACT_TITLE')} lead={t('CONTACT_LEAD')} />

      <Section id="contact">
        {/* minmax(0, …): without it a long unbroken word stretches the column and the form. */}
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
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
            {/* Above the form on phones too, so it is read before anyone starts typing. */}
            <Callout variant="urgent" title={t('CONTACT_URGENT_TITLE')} className="p-4">
              <p>{t('CONTACT_RESPONSE_NOTE')}</p>
            </Callout>
          </div>

          <ContactForm send={sendAndShow} />
        </div>
      </Section>

      <RequestsSection
        requests={requests}
        loaded={loaded}
        update={update}
        remove={remove}
        focusId={linkedId ?? sentId}
        openFocused={linkedId !== null}
        onFocusDone={clearFocus}
      />
    </>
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

const DRAFT_KEY = 'bt-contact-draft';

function ContactForm({ send }: { send: (input: ContactInput) => Promise<void> }) {
  const { t } = useTranslate('about');
  const { t: ta } = useTranslate('auth');
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  // What they gave when they registered. Both stay editable; name is capped to the field's limit.
  const accountName = (user?.fullName ?? '').slice(0, 60);
  const accountEmail = user?.primaryEmailAddress?.emailAddress ?? '';

  // The draft lives in this tab's session storage: it survives the sign-in step (and a
  // reload) so the visitor never retypes, and it is gone once the tab closes.
  const [values, setValues] = useLocalStorage<ContactInput>(DRAFT_KEY, EMPTY_CONTACT, 'session');
  const form = useContactFields(values, setValues, 'contact');
  // "I pressed Send." Signed out that opens sign-in; the moment they are in, the confirm modal.
  const [wantsToSend, setWantsToSend] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [sending, setSending] = useState(false);

  // Clear a stale draft when the signed-in user changes so a different user's
  // name and email never leak into the next user's form.
  const prevUserId = useRef<string | undefined>(undefined);
  useEffect(() => {
    const id = user?.id;
    if (prevUserId.current !== undefined && prevUserId.current !== id) {
      setValues(EMPTY_CONTACT);
    }
    prevUserId.current = id;
  }, [user?.id, setValues]);

  // Only fills what is still empty, so a draft typed before signing in is never overwritten.
  useEffect(() => {
    if (!accountName && !accountEmail) return;
    setValues((c) => ({ ...c, name: c.name || accountName, email: c.email || accountEmail }));
  }, [accountName, accountEmail, setValues]);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.valid && isApiConfigured) setWantsToSend(true);
  }

  async function confirmSend() {
    setSending(true);
    try {
      await send(trimmedContact(values));
      setValues({ ...EMPTY_CONTACT, name: accountName, email: accountEmail });
      form.resetTouched();
      notify({ kind: 'success', title: t('CONTACT_SUCCESS') });
    } catch {
      notify({ kind: 'error', title: t('CONTACT_ERROR') });
    } finally {
      setSending(false);
      setWantsToSend(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="min-w-0 rounded-3xl border border-border bg-card p-6"
    >
      <h3 className="text-base font-semibold">{t('CONTACT_FORM_TITLE')}</h3>

      {!isApiConfigured && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Lock aria-hidden className="size-4 shrink-0" />
          {t('CONTACT_FORM_DISABLED')}
        </p>
      )}

      {/* Said up front, without interrupting typing: sending needs an account, the draft is safe. */}
      {isApiConfigured && isLoaded && !isSignedIn && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft/70 px-4 py-3 text-sm">
          <p className="flex min-w-0 flex-1 basis-56 items-start gap-2">
            <LogIn aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            {t('CONTACT_SIGNIN_NOTE')}
          </p>
          <Button type="button" variant="outline" onClick={() => setSignInOpen(true)}>
            {t('CONTACT_SIGNIN_CTA')}
          </Button>
        </div>
      )}

      <fieldset disabled={!isApiConfigured} className="mt-5 min-w-0 space-y-4">
        <legend className="sr-only">{t('CONTACT_FORM_TITLE')}</legend>

        <ContactFields form={form} idPrefix="contact" />

        <p className="text-xs leading-[1.85] text-muted-foreground">{t('CONTACT_PRIVACY_NOTE')}</p>

        <Button type="submit" size="lg" className="h-11" disabled={!form.valid}>
          {t('CONTACT_SEND')}
        </Button>
      </fieldset>

      <AuthDialog
        open={(wantsToSend || signInOpen) && isLoaded && !isSignedIn}
        reason={ta('REASON_CONTACT')}
        onClose={() => {
          setWantsToSend(false);
          setSignInOpen(false);
        }}
      />
      <ConfirmDialog
        open={wantsToSend && Boolean(isSignedIn)}
        onOpenChange={setWantsToSend}
        title={t('CONTACT_CONFIRM_TITLE')}
        description={t('CONTACT_CONFIRM_BODY')}
        confirmLabel={sending ? t('CONTACT_SENDING') : t('CONTACT_CONFIRM_SEND')}
        cancelLabel={t('CONTACT_CONFIRM_CANCEL')}
        onConfirm={confirmSend}
        busy={sending}
      />
    </form>
  );
}
