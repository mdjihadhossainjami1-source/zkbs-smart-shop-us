import { FormEvent } from 'react';
import { ArrowRight, Camera, Search } from 'lucide-react';
import { HERO_IMAGE } from '../data/catalog';
import { SiteContentConfig } from '../types';
import { ResilientImage } from './ResilientImage';

interface HeroProps {
  siteContent: SiteContentConfig;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenCameraSearch: () => void;
  onOpenDisclosure: () => void;
}

const TRUST_METRICS = [
  { value: '50 US States', label: 'Amazon US Prime shipping verified weekly' },
  { value: 'USD Pricing', label: 'Live US dollar price checks before listing' },
  { value: 'Up to 22%', label: 'Savings via verified US promo codes' },
  { value: 'Partner Hub', label: 'US affiliate creators earn USD share' },
];

export function Hero({
  siteContent,
  searchQuery,
  onSearchChange,
  onOpenCameraSearch,
  onOpenDisclosure,
}: HeroProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const target = document.getElementById('picks');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  return (
    <section id="top" className="scroll-mt-16 border-b border-[var(--color-hairline)]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">
              {siteContent.heroKicker}
            </p>
            <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.75rem)] leading-[1.08] tracking-[-0.02em] font-medium text-[var(--color-ink)] mb-5">
              {siteContent.heroHeadline}
            </h1>
            <p className="text-base leading-relaxed text-[var(--color-ink-secondary)] max-w-lg mb-7">
              {siteContent.heroSubtitle}
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-5 max-w-lg">
              <label htmlFor="hero-search" className="sr-only">
                Search reviewed Amazon US products
              </label>
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search Amazon US picks..."
                  className="w-full h-11 pl-10 pr-12 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/15"
                />
                <button
                  type="button"
                  onClick={onOpenCameraSearch}
                  aria-label="Search by camera or photo"
                  title="Search by photo or camera"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--color-ink-secondary)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)] transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4 stroke-[1.8]" aria-hidden="true" />
                </button>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ink)]"
              >
                Browse Picks
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
              {siteContent.disclosureShort}{' '}
              <button
                type="button"
                onClick={onOpenDisclosure}
                className="text-[var(--color-ink)] underline underline-offset-2 hover:text-[var(--color-accent)] cursor-pointer whitespace-nowrap"
              >
                Read disclosure
              </button>
            </p>
          </div>

          <div className="lg:col-span-7 flex">
            <div className="w-full overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-muted)] aspect-[16/10] lg:aspect-auto lg:min-h-[420px]">
              <ResilientImage
                src={HERO_IMAGE}
                alt="Curated workspace featuring an aluminum mechanical keyboard, charcoal headphones, ceramic pour-over cup, and graphite desk lamp on stone"
                fallbackTitle="ZKBS Smart Shop US Desk Collection"
                loading="eager"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[var(--color-hairline)] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {TRUST_METRICS.map((metric) => (
            <div key={metric.value}>
              <p className="font-display text-2xl font-medium text-[var(--color-ink)] tabular-nums">
                {metric.value}
              </p>
              <p className="mt-1 text-sm text-[var(--color-ink-secondary)] leading-snug">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
