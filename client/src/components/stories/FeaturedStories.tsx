import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { Section } from '@/components/common/Page';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/i18n';
import { api, isApiConfigured, type Story } from '@/lib/api';
import { cn } from '@/lib/utils';

/** How long each story stays before the slider moves on by itself. */
const AUTOPLAY_MS = 7000;
/** A horizontal drag longer than this (px) changes slide. */
const SWIPE_PX = 40;

/**
 * The stories an admin pinned to the home page (`/admin/stories`), as a slider: the
 * current one in front, its neighbours blurred and set back on either side until
 * they slide in. Moves on by itself every few seconds — paused while hovered or
 * focused, on a hidden tab, and for visitors who asked for reduced motion.
 *
 * Renders nothing until there is at least one pinned story.
 */
export function FeaturedStories() {
  const { t, dir } = useTranslate('home');
  const [stories, setStories] = useState<Story[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragFrom = useRef<number | null>(null);
  const count = stories.length;

  useEffect(() => {
    if (!isApiConfigured) return;
    let active = true;
    api<Story[]>('/api/stories/featured')
      .then((items) => active && setStories(items))
      .catch(() => {}); // the section simply stays hidden
    return () => {
      active = false;
    };
  }, []);

  // Restarts after every move, so a manual step always gets its full time on screen.
  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, count, paused]);

  if (count === 0) return null;

  const go = (step: number) => setIndex((i) => (i + step + count) % count);
  // "Next" lies toward the reading direction's end: the left in Arabic.
  const sign = dir === 'rtl' ? -1 : 1;

  /** Where slide `i` sits relative to the current one: 0 front, ±1 beside it, else hidden. */
  const offsetOf = (i: number) => {
    const ahead = (i - index + count) % count;
    if (ahead === 0) return 0;
    if (ahead === 1) return 1;
    if (ahead === count - 1 && count > 2) return -1;
    return ahead <= count / 2 ? 2 : -2;
  };

  return (
    <Section id="shared-stories" title={t('STORIES_TITLE')} lead={t('STORIES_LEAD')}>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={t('STORIES_TITLE')}
        className="relative"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') go(sign);
          if (event.key === 'ArrowLeft') go(-sign);
        }}
      >
        <div
          className="grid touch-pan-y overflow-hidden px-2 py-4 select-none"
          onPointerDown={(event) => (dragFrom.current = event.clientX)}
          onPointerUp={(event) => {
            const dx = event.clientX - (dragFrom.current ?? event.clientX);
            dragFrom.current = null;
            if (Math.abs(dx) > SWIPE_PX) go(dx * sign < 0 ? 1 : -1);
          }}
        >
          {stories.map((story, i) => {
            const offset = offsetOf(i);
            const front = offset === 0;
            return (
              // Every slide shares one grid cell, so the track is as tall as the tallest.
              <article
                key={story.id}
                role="group"
                aria-roledescription="slide"
                aria-label={t('STORIES_SLIDE', { n: i + 1, count })}
                aria-hidden={!front}
                // Side slides hold nothing focusable; clicking one brings it to the front.
                onClick={() => !front && Math.abs(offset) === 1 && go(offset)}
                style={{
                  transform: `translateX(${offset * sign * 78}%) scale(${front ? 1 : 0.86})`,
                }}
                className={cn(
                  'mx-auto flex w-[min(100%,40rem)] min-w-0 flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-[transform,opacity,filter] duration-700 ease-out [grid-area:1/1] sm:p-8',
                  front && 'z-10 shadow-xl',
                  Math.abs(offset) === 1 && 'cursor-pointer opacity-55 blur-[3px]',
                  Math.abs(offset) > 1 && 'pointer-events-none opacity-0',
                )}
              >
                <Quote aria-hidden className="size-8 text-primary/30 rtl:-scale-x-100" />
                <h3 className="mt-3 text-lg font-semibold wrap-anywhere">{story.title}</h3>
                <p className="mt-3 line-clamp-6 grow text-sm leading-[1.95] wrap-anywhere whitespace-pre-wrap text-foreground/80">
                  {story.body}
                </p>
                <p className="mt-5 border-t border-border pt-4 text-sm font-medium">
                  {story.displayName || t('STORIES_ANONYMOUS')}
                  {story.ageRange && (
                    <span className="ms-2 text-xs font-normal text-muted-foreground">
                      {story.ageRange}
                    </span>
                  )}
                </p>
              </article>
            );
          })}
        </div>

        {count > 1 && (
          <div className="mt-4 flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon-lg"
              className="rounded-full"
              onClick={() => go(-1)}
              aria-label={t('STORIES_PREV')}
            >
              <ChevronLeft aria-hidden className="rtl:-scale-x-100" />
            </Button>
            <div className="flex items-center gap-1.5">
              {stories.map((story, i) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={t('STORIES_SLIDE', { n: i + 1, count })}
                  aria-current={i === index}
                  className={cn(
                    'h-2 rounded-full transition-[width,background-color] duration-300',
                    i === index ? 'w-6 bg-primary' : 'w-2 bg-border hover:bg-primary/40',
                  )}
                />
              ))}
            </div>
            <Button
              variant="outline"
              size="icon-lg"
              className="rounded-full"
              onClick={() => go(1)}
              aria-label={t('STORIES_NEXT')}
            >
              <ChevronRight aria-hidden className="rtl:-scale-x-100" />
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 text-center">
        <Button asChild variant="link">
          <Link to="/stories">
            {t('STORIES_CTA')}
            <ArrowLeft aria-hidden className="ltr:-scale-x-100" />
          </Link>
        </Button>
      </div>
    </Section>
  );
}
