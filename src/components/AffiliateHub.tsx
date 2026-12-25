import { FormEvent, useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Link2 } from 'lucide-react';
import { MonetizationSettings, PartnerProfile, Product } from '../types';
import { formatCurrency } from '../utils/catalog';
import {
  buildAmazonAffiliateUrl,
  buildPartnerReferralUrl,
  calculatePartnerCommissionPerSale,
  sanitizePartnerHandle,
  validatePartnerApplication,
} from '../utils/monetization';

interface AffiliateHubProps {
  products: Product[];
  partners: PartnerProfile[];
  settings: MonetizationSettings;
  copiedCode: string | null;
  onCopyText: (value: string, label: string) => void;
  onRegisterPartner: (partner: PartnerProfile) => void;
  onBackToShop: () => void;
}

const CHANNEL_OPTIONS: PartnerProfile['channel'][] = [
  'YouTube',
  'TikTok / Reels',
  'Blog / SEO',
  'Newsletter',
  'Social Community',
];

export function AffiliateHub({
  products,
  partners,
  settings,
  copiedCode,
  onCopyText,
  onRegisterPartner,
  onBackToShop,
}: AffiliateHubProps) {
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? '');
  const [partnerHandleInput, setPartnerHandleInput] = useState('my-us-deals');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [handle, setHandle] = useState('');
  const [channel, setChannel] = useState<PartnerProfile['channel']>('YouTube');
  const [formErrors, setFormErrors] = useState<Partial<Record<'name' | 'email' | 'handle', string>>>({});
  const [submittedPartner, setSubmittedPartner] = useState<PartnerProfile | null>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId]
  );

  const cleanHandle = sanitizePartnerHandle(partnerHandleInput) || 'partner';
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://zkbssmartshop.com';

  const generatedStoreLink = selectedProduct
    ? buildPartnerReferralUrl(origin, selectedProduct.id, selectedProduct.asin, cleanHandle)
    : '';

  const generatedAmazonUrl = selectedProduct
    ? buildAmazonAffiliateUrl(selectedProduct.asin, settings.amazonTrackingTag, cleanHandle)
    : '';

  const amazonOffer = selectedProduct?.offers.find((o) => o.isAmazon) ?? selectedProduct?.offers[0];
  const commissionSplit = calculatePartnerCommissionPerSale(
    amazonOffer?.price ?? 0,
    selectedProduct?.amazonRatePct ?? 0,
    settings.partnerSharePct
  );

  const socialCaption = selectedProduct
    ? `Tested US pick: ${selectedProduct.name} (${formatCurrency(
        amazonOffer?.price ?? 0
      )} on Amazon US Prime). Full specs & coupon: ${generatedStoreLink}`
    : '';

  function handleJoinSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validatePartnerApplication({ name, email, handle, channel });
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }

    const normalizedHandle = sanitizePartnerHandle(handle);
    if (partners.some((p) => p.handle === normalizedHandle)) {
      setFormErrors({ handle: 'This referral handle is already taken. Try adding numbers or initials.' });
      return;
    }

    const created: PartnerProfile = {
      id: `partner-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      handle: normalizedHandle,
      channel,
      joinedDate: new Date().toISOString().slice(0, 10),
      clicks: 0,
      status: 'Approved',
    };

    onRegisterPartner(created);
    setPartnerHandleInput(created.handle);
    setSubmittedPartner(created);
    setFormErrors({});
    setName('');
    setEmail('');
    setHandle('');
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-16">
      <div className="border-b border-[var(--color-hairline)] pb-10">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Marketplace
        </button>

        <div className="max-w-2xl space-y-4">
          <p className="text-sm text-[var(--color-ink-muted)]">
            Sub-affiliate partner program · {settings.partnerSharePct}% commission share
          </p>
          <h1 className="font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.1] tracking-[-0.02em] font-medium text-[var(--color-ink)]">
            Promote US Amazon picks and earn with us
          </h1>
          <p className="text-base text-[var(--color-ink-secondary)] leading-relaxed">
            Share any curated product guide with your audience. When US shoppers buy on Amazon
            through your tracked referral link, you earn {settings.partnerSharePct}% of our
            qualifying Amazon Associates commission—no separate Amazon approval needed to start.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-[var(--color-hairline)]">
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1.5 tabular-nums">01.</p>
            <h2 className="text-base font-semibold text-[var(--color-ink)] mb-1">
              Register your handle
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
              Pick a unique partner code below so clicks and referral traffic attribute to you.
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1.5 tabular-nums">02.</p>
            <h2 className="text-base font-semibold text-[var(--color-ink)] mb-1">
              Generate tracked links
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
              Build direct landing-page links or tagged Amazon sub-links for videos, blogs, or
              newsletters.
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1.5 tabular-nums">03.</p>
            <h2 className="text-base font-semibold text-[var(--color-ink)] mb-1">
              Split qualifying payouts
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
              Earn {settings.partnerSharePct}% of verified Amazon US referral fees generated
              from your link clicks.
            </p>
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">Self-serve tool</p>
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
              Affiliate link generator
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="aff-product" className="block text-sm font-medium text-[var(--color-ink)]">
                Choose US product
              </label>
              <select
                id="aff-product"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full h-11 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-accent)] cursor-pointer"
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="aff-handle" className="block text-sm font-medium text-[var(--color-ink)]">
                Your partner handle
              </label>
              <input
                id="aff-handle"
                type="text"
                value={partnerHandleInput}
                onChange={(e) => setPartnerHandleInput(e.target.value)}
                placeholder="e.g. techdeals-us"
                className="w-full h-11 px-3.5 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>
          </div>

          {selectedProduct && (
            <div className="grid grid-cols-3 gap-4 py-4 border-y border-[var(--color-hairline)] tabular-nums">
              <div>
                <p className="text-xs text-[var(--color-ink-muted)]">Amazon US Rate</p>
                <p className="text-lg font-semibold text-[var(--color-ink)]">
                  {selectedProduct.amazonRatePct.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-muted)]">Est. Total Fee</p>
                <p className="text-lg font-semibold text-[var(--color-ink)]">
                  ${commissionSplit.amazonTotal.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Your {settings.partnerSharePct}% Share
                </p>
                <p className="text-lg font-semibold text-[var(--color-accent)]">
                  ${commissionSplit.partnerPayout.toFixed(2)} / sale
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="generated-store-link" className="block text-xs font-medium text-[var(--color-ink-muted)]">
                Tracked store referral link (share this on YouTube, TikTok, or blogs)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="generated-store-link"
                  type="text"
                  readOnly
                  value={generatedStoreLink}
                  className="flex-1 h-10 px-3 text-xs font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md text-[var(--color-ink)]"
                />
                <button
                  type="button"
                  onClick={() => onCopyText(generatedStoreLink, 'Tracked referral link copied.')}
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedCode === generatedStoreLink ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="generated-amazon-link" className="block text-xs font-medium text-[var(--color-ink-muted)]">
                Direct tagged Amazon US URL (includes owner tag + your subtag)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="generated-amazon-link"
                  type="text"
                  readOnly
                  value={generatedAmazonUrl}
                  className="flex-1 h-10 px-3 text-xs font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md text-[var(--color-ink-secondary)]"
                />
                <button
                  type="button"
                  onClick={() => onCopyText(generatedAmazonUrl, 'Amazon US subtag URL copied.')}
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] hover:border-[var(--color-ink)] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Link2 className="w-4 h-4" aria-hidden="true" />
                  Copy Tag URL
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                  Ready-to-post caption
                </span>
                <button
                  type="button"
                  onClick={() => onCopyText(socialCaption, 'Social caption copied.')}
                  className="text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                >
                  Copy caption
                </button>
              </div>
              <p className="p-3 text-xs leading-relaxed bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md text-[var(--color-ink-secondary)]">
                {socialCaption}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">Instant partner signup</p>
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
              Join as an affiliate
            </h2>
          </div>

          {submittedPartner && (
            <div
              role="status"
              className="p-4 rounded-md border border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)] text-sm text-[var(--color-ink)] flex items-start gap-2.5"
            >
              <Check className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Partner account created for <strong>{submittedPartner.name}</strong>. Your handle{' '}
                <span className="font-mono font-medium">{submittedPartner.handle}</span> is now
                active in the link generator and Earnings directory.
              </span>
            </div>
          )}

          <form onSubmit={handleJoinSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="partner-name" className="block text-sm font-medium text-[var(--color-ink)]">
                Full name or brand
              </label>
              <input
                id="partner-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Jordan Taylor"
                className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
              />
              {formErrors.name && (
                <p role="alert" className="text-xs text-red-700">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="partner-email" className="block text-sm font-medium text-[var(--color-ink)]">
                Payout email
              </label>
              <input
                id="partner-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="creator@example.com"
                className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
              />
              {formErrors.email && (
                <p role="alert" className="text-xs text-red-700">{formErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="partner-handle" className="block text-sm font-medium text-[var(--color-ink)]">
                Desired referral handle
              </label>
              <input
                id="partner-handle"
                type="text"
                value={handle}
                onChange={(e) => {
                  setHandle(e.target.value);
                  if (formErrors.handle) setFormErrors((prev) => ({ ...prev, handle: undefined }));
                }}
                placeholder="daily-us-finds"
                className="w-full h-11 px-3.5 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
              />
              {formErrors.handle && (
                <p role="alert" className="text-xs text-red-700">{formErrors.handle}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="partner-channel" className="block text-sm font-medium text-[var(--color-ink)]">
                Primary traffic channel
              </label>
              <select
                id="partner-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as PartnerProfile['channel'])}
                className="w-full h-11 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)] cursor-pointer"
              >
                {CHANNEL_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full h-11 px-5 text-sm font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md transition-colors cursor-pointer"
            >
              Create Partner Account
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
