import { FormEvent, useState } from 'react';
import { Check } from 'lucide-react';
import { BRAND_LOGO } from '../data/catalog';
import { validateNewsletterEmail } from '../utils/catalog';

import { SiteContentConfig, ViewMode } from '../types';

interface NewsletterFooterProps {
  siteContent: SiteContentConfig;
  subscribedEmail: string | null;
  onSubscribe: (email: string) => void;
  onOpenDisclosure: () => void;
  onSelectView: (view: ViewMode, anchorId?: string) => void;
}

export function NewsletterFooter({
  siteContent,
  subscribedEmail,
  onSubscribe,
  onOpenDisclosure,
  onSelectView,
}: NewsletterFooterProps) {
  const [emailInput, setEmailInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateNewsletterEmail(emailInput);
    if (!result.valid) {
      setErrorMessage(result.error);
      return;
    }
    setErrorMessage('');
    onSubscribe(emailInput.trim());
    setEmailInput('');
  }

  return (
    <footer className="border-t border-[var(--color-hairline)] bg-[var(--color-canvas)]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-[var(--color-hairline)]">
          <div className="lg:col-span-6 space-y-2.5">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[var(--color-ink)]">
              {siteContent.footerHeadline}
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] max-w-md leading-relaxed">
              {siteContent.footerSubtitle}
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            {subscribedEmail ? (
              <div
                role="status"
                className="flex items-start gap-3 p-4 rounded-lg border border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)] text-sm text-[var(--color-ink)]"
              >
                <Check
                  className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Deal alerts confirmed for <strong>{subscribedEmail}</strong>. Expect our
                  next verified roundup on Sunday.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-3">
                  <label htmlFor="newsletter-email" className="sr-only">
                    Email address for weekly deal alerts
                  </label>
                  <input
                    id="newsletter-email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errorMessage)}
                    aria-describedby={errorMessage ? 'newsletter-error' : undefined}
                    className="flex-1 h-11 px-4 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-[var(--color-accent)]/15"
                  />
                  <button
                    type="submit"
                    className="h-11 px-6 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                  >
                    Subscribe
                  </button>
                </div>
                {errorMessage && (
                  <p id="newsletter-error" role="alert" className="text-xs text-red-700">
                    {errorMessage}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[var(--color-ink-muted)]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-2">
              <img
                src={BRAND_LOGO}
                alt={`${siteContent.brandName} logo`}
                className="h-7 w-7 rounded-full object-cover ring-1 ring-[var(--color-hairline)] bg-white"
              />
              <span className="font-display text-base font-medium text-[var(--color-ink)]">
                {siteContent.brandName}
              </span>
            </span>
            <button
              type="button"
              onClick={() => onSelectView('shop', 'picks')}
              className="hover:text-[var(--color-ink)] cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => onSelectView('live')}
              className="hover:text-[var(--color-ink)] cursor-pointer"
            >
              Live Shopping
            </button>
            <button
              type="button"
              onClick={() => onSelectView('feed')}
              className="hover:text-[var(--color-ink)] cursor-pointer"
            >
              Video Feed
            </button>
            <button
              type="button"
              onClick={() => onSelectView('shop', 'deals')}
              className="hover:text-[var(--color-ink)] cursor-pointer"
            >
              Deals
            </button>
            <button
              type="button"
              onClick={() => onSelectView('affiliates')}
              className="hover:text-[var(--color-ink)] cursor-pointer"
            >
              Affiliate Program
            </button>
            <button
              type="button"
              onClick={onOpenDisclosure}
              className="hover:text-[var(--color-ink)] underline underline-offset-2 cursor-pointer"
            >
              Amazon Disclosure
            </button>
          </div>
          <p className="text-xs">
            Serving United States shoppers · Prices in USD. {siteContent.disclosureShort} © 2026{' '}
            {siteContent.brandName}.
          </p>
        </div>
      </div>
    </footer>
  );
}
