import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { Flag, Lock, LogIn, ShieldCheck } from 'lucide-react';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Callout, PageHero, RelatedPages, Section } from '@/components/common/Page';
import { MODAL } from '@/components/requests/RequestParts';
import { MyStoriesSection } from '@/components/stories/MyStoriesSection';
import { StoryFields } from '@/components/stories/StoryFields';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useMyStories } from '@/hooks/useMyStories';
import { usePageMeta } from '@/hooks/usePageMeta';
import { EMPTY_STORY, STORY_LIMITS, trimmedStory, useStoryFields } from '@/hooks/useStoryFields';
import { useTranslate } from '@/i18n';
import { api, isApiConfigured, type Story, type StoryInput } from '@/lib/api';
import { notify } from '@/lib/notify';
import { cn } from '@/lib/utils';

type Sample = {
  id: string;
  displayName: string;
  ageRange: string;
  title: string;
  body: string;
};

export default function Stories() {
  const { t, list } = useTranslate('stories');
  const { t: tc } = useTranslate();
  const { stories, loaded, send, update, remove } = useMyStories();
  // Which story to bring into view: one a notification links to (?story=…, opened),
  // or the one just sent (scrolled to and flashed). Same flow as /about.
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedId = searchParams.get('story');
  const [sentId, setSentId] = useState<string | null>(null);

  const sendAndShow = useCallback(
    async (input: StoryInput) => setSentId(await send(input)),
    [send],
  );
  const clearFocus = useCallback(() => {
    setSentId(null);
    if (linkedId) {
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params);
          next.delete('story');
          return next;
        },
        { replace: true },
      );
    }
  }, [linkedId, setSearchParams]);

  usePageMeta(t('META_TITLE'), t('META_DESCRIPTION'));

  const samples = list<Sample>('SAMPLES');

  return (
    <>
      <PageHero
        eyebrow={t('HERO_EYEBROW')}
        title={t('HERO_TITLE')}
        lead={t('HERO_LEAD')}
        note={t('HERO_NOTE')}
      />

      {!isApiConfigured && (
        <Section>
          <Callout variant="warn" title={t('NOT_CONFIGURED_TITLE')} className="max-w-3xl">
            <p>{t('NOT_CONFIGURED_BODY')}</p>
            <p className="mt-3 inline-flex rounded-md bg-card px-2 py-1 text-xs font-medium">
              {t('NOT_CONFIGURED_BADGE')}
            </p>
          </Callout>
        </Section>
      )}

      <Section muted title={t('LIST_TITLE')}>
        {isApiConfigured ? (
          <PublishedStories />
        ) : (
          <>
            <p className="mb-5 text-sm text-muted-foreground">
              {t('NOT_CONFIGURED_PREVIEW_LABEL')}
            </p>
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {samples.map((sample) => (
                <li key={sample.id} className="min-w-0">
                  <StoryCard
                    title={sample.title}
                    body={sample.body}
                    displayName={sample.displayName}
                    ageRange={sample.ageRange}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-6 text-xs text-muted-foreground">{tc('DISCLAIMER_NOT_ADVICE')}</p>
      </Section>

      <Section title={t('SUBMIT_TITLE')} lead={t('SUBMIT_LEAD')}>
        <SubmitStory send={sendAndShow} />
      </Section>

      <MyStoriesSection
        stories={stories}
        loaded={loaded}
        update={update}
        remove={remove}
        focusId={linkedId ?? sentId}
        openFocused={Boolean(linkedId)}
        onFocusDone={clearFocus}
      />

      <Section muted>
        <div className="space-y-8">
          <Callout variant="urgent" title={t('SAFETY_TITLE')} className="max-w-3xl">
            <p>{t('SAFETY_BODY')}</p>
          </Callout>
          <RelatedPages
            links={[
              { to: '/symptoms', label: tc('NAV_SYMPTOMS') },
              { to: '/husband', label: tc('NAV_HUSBAND') },
              { to: '/about', label: tc('NAV_ABOUT') },
            ]}
          />
        </div>
      </Section>
    </>
  );
}

/**
 * The author line. A named author gets an initial; an anonymous one gets a blurred
 * placeholder avatar and name, LinkedIn-style. Nothing real is behind the blur: the
 * server never sends an anonymous author's name, and screen readers hear "Anonymous member".
 */
function Author({ displayName, ageRange }: { displayName: string; ageRange?: string | null }) {
  const { t } = useTranslate('stories');
  const anonymous = !displayName;

  return (
    <div className="flex min-w-0 items-center gap-3">
      {anonymous ? (
        <span
          aria-hidden
          className="size-10 shrink-0 rounded-full bg-linear-to-br from-muted-foreground/60 to-muted blur-[2px]"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-primary"
        >
          {displayName.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <p className="min-w-0 text-sm">
        {anonymous ? (
          <>
            <span aria-hidden className="block blur-xs select-none">
              {t('LIST_HIDDEN_NAME_PLACEHOLDER')}
            </span>
            <span className="sr-only">{t('LIST_ANONYMOUS')}</span>
          </>
        ) : (
          <span className="block font-medium wrap-anywhere">{displayName}</span>
        )}
        {ageRange && <span className="block text-xs text-muted-foreground">{ageRange}</span>}
      </p>
    </div>
  );
}

// Longer than this and the card clamps it, with "Read more" opening the whole story.
const CLAMP_AT = 280;

function StoryCard({
  title,
  body,
  displayName,
  ageRange,
  onReport,
}: {
  title: string;
  body: string;
  displayName: string;
  ageRange?: string | null;
  onReport?: () => void;
}) {
  const { t } = useTranslate('stories');
  const [open, setOpen] = useState(false);
  const long = body.length > CLAMP_AT;

  return (
    <article className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-5">
      <Author displayName={displayName} ageRange={ageRange} />
      <h3 className="mt-4 text-base font-semibold wrap-anywhere">{title}</h3>
      <p
        className={cn(
          'mt-2 grow text-sm leading-[1.9] wrap-anywhere whitespace-pre-wrap text-foreground/75',
          long && 'line-clamp-5',
        )}
      >
        {body}
      </p>
      <footer className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
        {long ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-sm font-medium text-primary hover:underline"
          >
            {t('LIST_READ_MORE')}
          </button>
        ) : (
          <span />
        )}
        {onReport && (
          <button
            type="button"
            onClick={onReport}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
          >
            <Flag aria-hidden className="size-3" />
            {t('LIST_REPORT_LABEL')}
          </button>
        )}
      </footer>

      {long && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className={MODAL}>
            <DialogHeader className="gap-4 pe-8">
              <Author displayName={displayName} ageRange={ageRange} />
              <DialogTitle className="text-xl leading-snug font-semibold wrap-anywhere">
                {title}
              </DialogTitle>
              <DialogDescription className="sr-only">{t('LIST_READ_MORE')}</DialogDescription>
            </DialogHeader>
            <p className="text-sm leading-[1.9] wrap-anywhere whitespace-pre-wrap">{body}</p>
          </DialogContent>
        </Dialog>
      )}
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
    return <p className="text-muted-foreground">{t('LIST_LOADING')}</p>;
  if (state.status === 'error') return <p className="text-muted-foreground">{t('LIST_ERROR')}</p>;
  if (!state.items.length) return <p className="text-muted-foreground">{t('LIST_EMPTY')}</p>;

  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {state.items.map((story) => (
        <li key={story.id} className="min-w-0">
          <StoryCard
            title={story.title}
            body={story.body}
            displayName={story.displayName}
            ageRange={story.ageRange}
            onReport={() => {
              void api(`/api/stories/${story.id}/report`, { method: 'POST' });
              notify({ kind: 'info', title: t('LIST_REPORT_SENT') });
            }}
          />
        </li>
      ))}
    </ul>
  );
}

const DRAFT_KEY = 'bt-story-draft';

/**
 * The submission form. Sending needs an account (so the author can follow, edit and be
 * told about their story), but the draft survives the sign-in step in session storage.
 */
function SubmitStory({ send }: { send: (input: StoryInput) => Promise<void> }) {
  const { t, list } = useTranslate('stories');
  const { t: ta } = useTranslate('auth');
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const accountName = (user?.fullName || user?.username || '').slice(
    0,
    STORY_LIMITS.displayName.max,
  );

  const [values, setValues] = useLocalStorage<StoryInput>(DRAFT_KEY, EMPTY_STORY, 'session');
  const form = useStoryFields(values, setValues, 'story');
  const [consent, setConsent] = useState(false);
  const [wantsToSend, setWantsToSend] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [sending, setSending] = useState(false);

  // A different user signs in: never leave the previous user's draft in the form.
  const prevUserId = useRef<string | undefined>(undefined);
  useEffect(() => {
    const id = user?.id;
    if (prevUserId.current !== undefined && prevUserId.current !== id) setValues(EMPTY_STORY);
    prevUserId.current = id;
  }, [user?.id, setValues]);

  // Pre-fill the name from the account, only while it is still empty.
  useEffect(() => {
    if (accountName) setValues((c) => ({ ...c, displayName: c.displayName || accountName }));
  }, [accountName, setValues]);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.valid && consent && isApiConfigured) setWantsToSend(true);
  }

  async function confirmSend() {
    setSending(true);
    try {
      await send(trimmedStory(values));
      setValues({ ...EMPTY_STORY, displayName: accountName });
      setConsent(false);
      form.resetTouched();
      notify({ kind: 'success', title: t('SUBMIT_SUCCESS') });
    } catch {
      notify({ kind: 'error', title: t('SUBMIT_ERROR') });
    } finally {
      setSending(false);
      setWantsToSend(false);
    }
  }

  return (
    // minmax(0, …): without it a long unbroken word stretches the column and the form.
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="rounded-3xl border border-border bg-secondary/30 p-6">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <ShieldCheck aria-hidden className="size-5 text-primary" />
          {t('SUBMIT_CONSENT_TITLE')}
        </h3>
        <ul
          className="mt-4 space-y-3 ps-5 text-sm leading-[1.9] text-foreground/80"
          style={{ listStyle: 'disc' }}
        >
          {list<string>('SUBMIT_CONSENT_POINTS').map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        className="min-w-0 rounded-3xl border border-border bg-card p-6"
      >
        {!isApiConfigured && (
          <p className="mb-5 flex items-center gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
            <Lock aria-hidden className="size-4 shrink-0" />
            {t('SUBMIT_DISABLED_NOTE')}
          </p>
        )}

        {isApiConfigured && isLoaded && !isSignedIn && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft/70 px-4 py-3 text-sm">
            <p className="flex min-w-0 flex-1 basis-56 items-start gap-2">
              <LogIn aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
              {t('SUBMIT_SIGNIN_NOTE')}
            </p>
            <Button type="button" variant="outline" onClick={() => setSignInOpen(true)}>
              {t('SUBMIT_SIGNIN_CTA')}
            </Button>
          </div>
        )}

        <fieldset disabled={!isApiConfigured} className="min-w-0 space-y-4">
          <legend className="sr-only">{t('SUBMIT_TITLE')}</legend>

          <StoryFields form={form} idPrefix="story" />

          <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-4">
            <Checkbox
              id="story-consent"
              checked={consent}
              onCheckedChange={(value) => setConsent(value === true)}
              className="mt-0.5"
            />
            <Label htmlFor="story-consent" className="text-sm leading-[1.8] font-normal">
              {t('SUBMIT_CONSENT_CHECKBOX')}
            </Label>
          </div>

          <Button type="submit" size="lg" className="h-11" disabled={!form.valid || !consent}>
            {t('SUBMIT_BUTTON')}
          </Button>
        </fieldset>
      </form>

      <AuthDialog
        open={(wantsToSend || signInOpen) && isLoaded && !isSignedIn}
        reason={ta('REASON_STORY')}
        onClose={() => {
          setWantsToSend(false);
          setSignInOpen(false);
        }}
      />
      <ConfirmDialog
        open={wantsToSend && Boolean(isSignedIn)}
        onOpenChange={setWantsToSend}
        title={t('SUBMIT_CONFIRM_TITLE')}
        description={t(
          values.isAnonymous ? 'SUBMIT_CONFIRM_BODY_ANONYMOUS' : 'SUBMIT_CONFIRM_BODY',
          { name: values.displayName.trim() },
        )}
        confirmLabel={sending ? t('SUBMIT_SENDING') : t('SUBMIT_BUTTON')}
        cancelLabel={t('CANCEL')}
        onConfirm={confirmSend}
        busy={sending}
      />
    </div>
  );
}
