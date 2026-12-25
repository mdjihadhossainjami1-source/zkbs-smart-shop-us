import { FormEvent, useState } from 'react';
import { ArrowLeft, Check, Copy, Plus, Trash2 } from 'lucide-react';
import {
  AdSlotId,
  AffiliateClickEvent,
  AmazonEarningEntry,
  MonetizationSettings,
  PartnerProfile,
} from '../types';
import {
  buildAdsterraSnippet,
  calculateAdsterraRevenue,
  calculateProjectedAmazonFromClicks,
  sanitizeTrackingTag,
  sumAmazonEntries,
  validateAmazonEntry,
} from '../utils/monetization';

interface EarningsDashboardProps {
  embedded?: boolean;
  settings: MonetizationSettings;
  clickEvents: AffiliateClickEvent[];
  amazonEntries: AmazonEarningEntry[];
  partners: PartnerProfile[];
  sessionViews: number;
  copiedCode: string | null;
  onUpdateSettings: (next: MonetizationSettings) => void;
  onAddAmazonEntry: (entry: AmazonEarningEntry) => void;
  onRemoveAmazonEntry: (id: string) => void;
  onCopyText: (value: string, label: string) => void;
  onBackToShop: () => void;
}

export function EarningsDashboard({
  embedded = false,
  settings,
  clickEvents,
  amazonEntries,
  partners,
  sessionViews,
  copiedCode,
  onUpdateSettings,
  onAddAmazonEntry,
  onRemoveAmazonEntry,
  onCopyText,
  onBackToShop,
}: EarningsDashboardProps) {
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [entryCategory, setEntryCategory] = useState('Electronics & Audio');
  const [entryOrders, setEntryOrders] = useState('2');
  const [entryCommission, setEntryCommission] = useState('18.50');
  const [entryNote, setEntryNote] = useState('');
  const [entryError, setEntryError] = useState('');
  const [estimatedMonthlyViews, setEstimatedMonthlyViews] = useState('12000');

  const activeSlotsCount = Object.values(settings.adSlots).filter((slot) => slot.enabled).length;
  const totalImpressions = Math.max(0, Number(estimatedMonthlyViews) || 0) * activeSlotsCount;
  const projectedAdsterra = calculateAdsterraRevenue(totalImpressions, settings.adsterraCpmUsd);

  const amazonSummary = sumAmazonEntries(amazonEntries);
  const projectedFromClicks = calculateProjectedAmazonFromClicks(
    clickEvents,
    settings.estimatedConversionPct
  );
  const combinedTotal = Number(
    (amazonSummary.totalCommissionUsd + projectedFromClicks.projectedCommissionUsd + projectedAdsterra).toFixed(2)
  );

  function handleAddEntry(event: FormEvent) {
    event.preventDefault();
    const validation = validateAmazonEntry({
      date: entryDate,
      orders: entryOrders,
      commissionUsd: entryCommission,
    });
    if (!validation.valid) {
      setEntryError(validation.error);
      return;
    }

    onAddAmazonEntry({
      id: `entry-${Date.now()}`,
      date: entryDate,
      category: entryCategory.trim() || 'General US',
      orders: Number(entryOrders),
      commissionUsd: Number(Number(entryCommission).toFixed(2)),
      note: entryNote.trim(),
    });
    setEntryError('');
    setEntryNote('');
  }

  function handleToggleSlot(slotId: AdSlotId) {
    const slot = settings.adSlots[slotId];
    onUpdateSettings({
      ...settings,
      adSlots: {
        ...settings.adSlots,
        [slotId]: { ...slot, enabled: !slot.enabled },
      },
    });
  }

  function handleUpdateZoneId(slotId: AdSlotId, zoneId: string) {
    const slot = settings.adSlots[slotId];
    onUpdateSettings({
      ...settings,
      adSlots: {
        ...settings.adSlots,
        [slotId]: { ...slot, zoneId },
      },
    });
  }

  return (
    <div className={embedded ? 'space-y-10' : 'max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-14'}>
      <div className="border-b border-[var(--color-hairline)] pb-8">
        {!embedded && (
          <button
            type="button"
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Marketplace
          </button>
        )}

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Amazon Associates &amp; Adsterra monetization · Saved locally in this browser
            </p>
            <h2
              className={
                embedded
                  ? 'font-display text-2xl sm:text-3xl font-medium text-[var(--color-ink)]'
                  : 'font-display text-[clamp(2rem,4vw,3.1rem)] leading-[1.1] tracking-[-0.02em] font-medium text-[var(--color-ink)]'
              }
            >
              Amazon income &amp; Adsterra manager
            </h2>
            {!embedded && (
              <p className="text-base text-[var(--color-ink-secondary)] leading-relaxed">
                Manage your Amazon US Associate tag, log marketplace commission reports, configure
                Adsterra banner placements, and track sub-affiliate creators in one place.
              </p>
            )}
          </div>
          <p className="text-xs text-[var(--color-ink-muted)] tabular-nums shrink-0">
            Active storefront sessions: {sessionViews}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-[var(--color-hairline)] tabular-nums">
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">
              Amazon US Logged Income
            </p>
            <p
              data-testid="amazon-logged-total"
              className="font-display text-3xl font-medium text-[var(--color-ink)]"
            >
              ${amazonSummary.totalCommissionUsd.toFixed(2)}
            </p>
            <p className="text-xs text-[var(--color-ink-secondary)] mt-1">
              {amazonSummary.totalOrders} verified orders entered
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">
              Outbound Amazon Clicks
            </p>
            <p
              data-testid="amazon-clicks-count"
              className="font-display text-3xl font-medium text-[var(--color-ink)]"
            >
              {projectedFromClicks.amazonClicks}
            </p>
            <p className="text-xs text-[var(--color-ink-secondary)] mt-1">
              Est. ${projectedFromClicks.projectedCommissionUsd.toFixed(2)} at{' '}
              {settings.estimatedConversionPct}% conv.
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">
              Projected Adsterra Revenue
            </p>
            <p className="font-display text-3xl font-medium text-[var(--color-ink)]">
              ${projectedAdsterra.toFixed(2)}
            </p>
            <p className="text-xs text-[var(--color-ink-secondary)] mt-1">
              {activeSlotsCount} active ad slots · ${settings.adsterraCpmUsd.toFixed(2)} CPM
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">
              Combined Estimate
            </p>
            <p className="font-display text-3xl font-medium text-[var(--color-accent)]">
              ${combinedTotal.toFixed(2)}
            </p>
            <p className="text-xs text-[var(--color-ink-secondary)] mt-1">
              {partners.length} registered sub-affiliates
            </p>
          </div>
        </div>
      </div>

      <section className={embedded ? 'grid grid-cols-1 gap-8' : 'grid grid-cols-1 lg:grid-cols-12 gap-10'}>
        <div className={`${embedded ? '' : 'lg:col-span-5 '}border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6`}>
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">Storefront links</p>
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
              Amazon Associates settings
            </h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="amazon-tag-input" className="block text-sm font-medium text-[var(--color-ink)]">
                Amazon US tracking tag
              </label>
              <input
                id="amazon-tag-input"
                type="text"
                value={settings.amazonTrackingTag}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    amazonTrackingTag: sanitizeTrackingTag(e.target.value),
                  })
                }
                placeholder="yourstore-20"
                className="w-full h-11 px-3.5 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
              />
              <p className="text-xs text-[var(--color-ink-muted)]">
                Every &ldquo;Buy on Amazon&rdquo; button across the store updates immediately with
                this tag.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="partner-share-input" className="block text-sm font-medium text-[var(--color-ink)]">
                  Sub-affiliate share (%)
                </label>
                <input
                  id="partner-share-input"
                  type="number"
                  min={0}
                  max={90}
                  value={settings.partnerSharePct}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      partnerSharePct: Math.min(90, Math.max(0, Number(e.target.value) || 0)),
                    })
                  }
                  className="w-full h-11 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="conv-rate-input" className="block text-sm font-medium text-[var(--color-ink)]">
                  Est. conversion (%)
                </label>
                <input
                  id="conv-rate-input"
                  type="number"
                  min={0.5}
                  max={30}
                  step={0.5}
                  value={settings.estimatedConversionPct}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      estimatedConversionPct: Math.min(30, Math.max(0.5, Number(e.target.value) || 4.5)),
                    })
                  }
                  className="w-full h-11 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--color-hairline)] space-y-3">
            <h3 className="text-sm font-semibold text-[var(--color-ink)]">
              Record Amazon marketplace report
            </h3>
            <form onSubmit={handleAddEntry} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="entry-date" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                    Date
                  </label>
                  <input
                    id="entry-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full h-10 px-2.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="entry-category" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                    Category
                  </label>
                  <input
                    id="entry-category"
                    type="text"
                    value={entryCategory}
                    onChange={(e) => setEntryCategory(e.target.value)}
                    className="w-full h-10 px-2.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="entry-orders" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                    Orders
                  </label>
                  <input
                    id="entry-orders"
                    type="number"
                    min={0}
                    step={1}
                    value={entryOrders}
                    onChange={(e) => setEntryOrders(e.target.value)}
                    className="w-full h-10 px-2.5 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="entry-commission" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                    Commission ($)
                  </label>
                  <input
                    id="entry-commission"
                    type="number"
                    min={0}
                    step={0.01}
                    value={entryCommission}
                    onChange={(e) => setEntryCommission(e.target.value)}
                    className="w-full h-10 px-2.5 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="entry-note" className="block text-xs text-[var(--color-ink-muted)] mb-1">
                  Note (optional)
                </label>
                <input
                  id="entry-note"
                  type="text"
                  value={entryNote}
                  onChange={(e) => setEntryNote(e.target.value)}
                  placeholder="From Amazon Associates Earnings report"
                  className="w-full h-10 px-2.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                />
              </div>

              {entryError && (
                <p role="alert" className="text-xs text-red-700">{entryError}</p>
              )}

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 w-full h-10 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add Amazon Earnings Entry
              </button>
            </form>
          </div>
        </div>

        <div className={`${embedded ? '' : 'lg:col-span-7 '}border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[var(--color-ink-muted)] mb-1">Display monetization</p>
              <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                Adsterra ad network slots
              </h2>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--color-ink)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.showAdPlaceholders}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, showAdPlaceholders: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--color-accent)]"
              />
              Show previews on storefront
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="adsterra-pub" className="block text-xs font-medium text-[var(--color-ink-muted)]">
                Publisher ID
              </label>
              <input
                id="adsterra-pub"
                type="text"
                value={settings.adsterraPublisherId}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, adsterraPublisherId: e.target.value })
                }
                className="w-full h-10 px-3 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adsterra-views" className="block text-xs font-medium text-[var(--color-ink-muted)]">
                Est. monthly pageviews
              </label>
              <input
                id="adsterra-views"
                type="number"
                min={0}
                step={500}
                value={estimatedMonthlyViews}
                onChange={(e) => setEstimatedMonthlyViews(e.target.value)}
                className="w-full h-10 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adsterra-cpm" className="block text-xs font-medium text-[var(--color-ink-muted)]">
                Target US CPM ($)
              </label>
              <input
                id="adsterra-cpm"
                type="number"
                min={0}
                step={0.1}
                value={settings.adsterraCpmUsd}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    adsterraCpmUsd: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full h-10 px-3 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg">
            {(Object.keys(settings.adSlots) as AdSlotId[]).map((slotId) => {
              const slot = settings.adSlots[slotId];
              const snippet = buildAdsterraSnippet(settings.adsterraPublisherId, slot);
              const isCopied = copiedCode === snippet;

              return (
                <div key={slot.id} className="p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-ink)]">{slot.label}</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {slot.format} · {slot.placementNote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSlot(slot.id)}
                      aria-pressed={slot.enabled}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        slot.enabled
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                          : 'border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)]'
                      }`}
                    >
                      {slot.enabled ? 'Enabled on Store' : 'Paused'}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <label htmlFor={`zone-${slot.id}`} className="sr-only">
                      Zone ID for {slot.label}
                    </label>
                    <input
                      id={`zone-${slot.id}`}
                      type="text"
                      value={slot.zoneId}
                      onChange={(e) => handleUpdateZoneId(slot.id, e.target.value)}
                      placeholder="Adsterra zone ID"
                      className="flex-1 h-9 px-3 text-xs font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => onCopyText(snippet, `Copied safe HTML snippet for ${slot.label}.`)}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:border-[var(--color-ink)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                          Snippet Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy HTML Snippet
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
            For browser security, raw third-party ad scripts are never executed inline inside this
            workspace. Copy each zone&apos;s HTML snippet above when pasting your official Adsterra
            script URLs onto your live production host.
          </p>
        </div>
      </section>

      <section className={embedded ? 'grid grid-cols-1 gap-8' : 'grid grid-cols-1 lg:grid-cols-12 gap-10'}>
        <div className={`${embedded ? '' : 'lg:col-span-7 '}space-y-4`}>
          <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            Verified Amazon US earnings log
          </h2>
          {amazonEntries.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-secondary)] p-6 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
              No manual Amazon reports logged yet. Add one using the form above after checking
              Amazon Associates Central.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
              <table className="w-full min-w-[520px] text-left text-sm border-collapse">
                <thead className="border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] text-xs text-[var(--color-ink-muted)]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium text-right">Orders</th>
                    <th className="py-3 px-4 font-medium text-right">Commission</th>
                    <th className="py-3 px-4 font-medium w-12" aria-label="Remove" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-hairline)] tabular-nums">
                  {amazonEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-3 px-4 whitespace-nowrap">{entry.date}</td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[var(--color-ink)]">{entry.category}</p>
                        {entry.note && (
                          <p className="text-xs text-[var(--color-ink-muted)]">{entry.note}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">{entry.orders}</td>
                      <td className="py-3 px-4 text-right font-semibold text-[var(--color-accent)]">
                        ${entry.commissionUsd.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveAmazonEntry(entry.id)}
                          aria-label={`Delete Amazon report from ${entry.date}`}
                          className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`${embedded ? '' : 'lg:col-span-5 '}space-y-4`}>
          <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            Sub-affiliate partners ({partners.length})
          </h2>
          <div className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] divide-y divide-[var(--color-hairline)]">
            {partners.map((partner) => (
              <div key={partner.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                    {partner.name}
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)] truncate">
                    <span className="font-mono">{partner.handle}</span> · {partner.channel}
                  </p>
                </div>
                <div className="text-right text-xs shrink-0 tabular-nums">
                  <p className="font-medium text-[var(--color-ink)]">{partner.clicks} clicks</p>
                  <p className="text-[var(--color-accent)]">{partner.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
