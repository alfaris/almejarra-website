import { useId } from 'react'
import { ExternalLink, Quote } from 'lucide-react'

import { SectionHeading } from '@/components/SectionHeading'
import { Button } from '@/components/ui/button'
import { reviews, type Review } from '@/content/reviews'
import { site } from '@/content/site'
import { useI18n } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/useMediaQuery'
import { cn } from '@/lib/utils'

const STAR_PATH =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'
// Star width and the gap between stars, in viewBox units (24 = 1em).
const STAR = 24
const GAP = 3
const STEP = STAR + GAP
const WIDTH = 5 * STAR + 4 * GAP

/** The star outline, drawn once per page and reused by every rating through <use>. */
function StarSprite() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <path id="star" d={STAR_PATH} />
    </svg>
  )
}

function StarRow({ className }: { className?: string }) {
  return (
    <g className={className}>
      {Array.from({ length: 5 }, (_, i) => (
        <use key={i} href="#star" x={i * STEP} />
      ))}
    </g>
  )
}

/**
 * Five stars filled up to `value`, including a partly filled last star (4.7 → 70% of the fifth).
 * One small SVG per rating: the outlines, then the filled stars clipped to the rating.
 */
function Stars({ value, className }: { value: number; className?: string }) {
  const clipId = useId()
  const v = Math.min(Math.max(value, 0), 5)
  const full = Math.floor(v)
  const fillWidth = full * STEP + (v - full) * STAR
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${STAR}`}
      // Mirrored in RTL so the fill reads in the page's direction.
      className={cn('h-[1em] w-[5.5em] text-star rtl:-scale-x-100', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden
    >
      {fillWidth < WIDTH && (
        <clipPath id={clipId}>
          <rect width={fillWidth} height={STAR} />
        </clipPath>
      )}
      <StarRow className="opacity-30" />
      <g fill="currentColor" clipPath={fillWidth < WIDTH ? `url(#${clipId})` : undefined}>
        <StarRow />
      </g>
    </svg>
  )
}

/** The listing's overall rating, with a link to every review on Google Maps. */
function GoogleRating() {
  const { t } = useI18n()
  // Western digits, like every other number on the site.
  const rating = site.google.rating.toFixed(1)
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl border bg-card p-5 md:p-6">
      <div className="flex items-center gap-4">
        <span className="font-display text-5xl font-semibold leading-none">{rating}</span>
        <div>
          <Stars value={site.google.rating} className="block text-xl" />
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="sr-only">{`${rating} / 5 · `}</span>
            {t.reviews.rating}
          </p>
        </div>
      </div>
      <Button variant="outline" className="ms-auto" asChild>
        <a href={site.google.mapsUrl} target="_blank" rel="noopener noreferrer">
          {t.reviews.seeAll}
          <ExternalLink className="rtl:-scale-x-100" aria-hidden />
        </a>
      </Button>
    </div>
  )
}

function ReviewCard({ review, lang }: { review: Review; lang: 'ar' | 'en' }) {
  return (
    <figure className="flex h-full w-[min(22rem,80vw)] shrink-0 flex-col gap-4 rounded-3xl border bg-card p-6">
      <div className="flex items-center justify-between">
        <Quote className="size-7 text-primary/40" aria-hidden />
        {review.rating && (
          <span className="text-base" role="img" aria-label={`${review.rating}/5`}>
            <Stars value={review.rating} />
          </span>
        )}
      </div>
      {/* The quote keeps its original language and direction on both pages. */}
      <blockquote lang={review.quoteLang} dir={review.quoteLang === 'ar' ? 'rtl' : 'ltr'} className="flex-1 leading-relaxed">
        {review.quote}
      </blockquote>
      <figcaption className="text-sm">
        <span className="block font-display font-semibold">{review.name}</span>
        <span className="text-muted-foreground">
          {[review.role?.[lang], review.source].filter(Boolean).join(' · ')}
        </span>
      </figcaption>
    </figure>
  )
}

export function Reviews() {
  const { t, lang, dir } = useI18n()
  const reduced = useReducedMotion()

  // A moving strip needs enough cards to fill the screen; otherwise show a simple row.
  const scroll = reviews.length >= 3 && !reduced

  return (
    <section id="reviews" className="relative overflow-hidden bg-secondary py-24 md:py-32">
      <StarSprite />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <SectionHeading eyebrow={t.reviews.eyebrow} title={t.reviews.title} subtitle={reviews.length ? t.reviews.subtitle : undefined} />
        <div className="mt-10">
          <GoogleRating />
        </div>
      </div>
      {reviews.length === 0 ? null : scroll ? (
        <div className="mask-fade-x group mt-12" dir="ltr">
          <div
            className="flex w-max animate-marquee gap-5 py-2 group-hover:[animation-play-state:paused]"
            style={{ animationDirection: dir === 'rtl' ? 'reverse' : 'normal', animationDuration: `${reviews.length * 8}s` }}
          >
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 gap-5" aria-hidden={copy === 1} data-duplicate={copy === 1 || undefined} dir={dir}>
                {reviews.map((r) => (
                  <ReviewCard key={r.name + copy} review={r} lang={lang} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-12 flex max-w-7xl flex-wrap gap-5 px-4 md:px-8">
          {reviews.map((r) => (
            <ReviewCard key={r.name} review={r} lang={lang} />
          ))}
        </div>
      )}
    </section>
  )
}
