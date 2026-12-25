import { AdsterraSlotConfig } from '../types';

interface AdsterraSlotProps {
  slot: AdsterraSlotConfig;
  showPlaceholders: boolean;
}

export function AdsterraSlot({ slot, showPlaceholders }: AdsterraSlotProps) {
  if (!slot.enabled || !showPlaceholders) return null;

  const isNative = slot.id === 'midCatalogNative';
  const isRectangle = slot.id === 'footerRectangle';

  return (
    <aside
      aria-label={`Sponsored placement: ${slot.label}`}
      className="max-w-7xl mx-auto px-5 sm:px-8 py-5"
    >
      <div className="border border-dashed border-[var(--color-hairline-strong)] bg-[var(--color-surface)]/80 rounded-lg px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5 min-w-0">
          <p className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)]">
            Sponsored · US Partner Placement
          </p>
          <p className="text-sm font-medium text-[var(--color-ink)]">
            {slot.label}{' '}
            <span className="font-normal text-[var(--color-ink-secondary)]">
              ({slot.format})
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isNative && (
            <div className="hidden md:flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
              <span className="w-16 h-9 rounded border border-[var(--color-hairline)] bg-[var(--color-surface-muted)]" />
              <span className="w-16 h-9 rounded border border-[var(--color-hairline)] bg-[var(--color-surface-muted)]" />
              <span className="w-16 h-9 rounded border border-[var(--color-hairline)] bg-[var(--color-surface-muted)]" />
            </div>
          )}
          {isRectangle && (
            <span className="hidden md:inline-block w-24 h-11 rounded border border-[var(--color-hairline)] bg-[var(--color-surface-muted)]" />
          )}
        </div>
      </div>
    </aside>
  );
}
