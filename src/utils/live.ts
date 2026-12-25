export interface GiftSplitSummary {
  totalCoins: number;
  platformCoins: number;
  creatorCoins: number;
  estimatedPlatformUsd: number;
  estimatedCreatorUsd: number;
}

export const COIN_VALUE_USD = 0.01;

export function calculateGiftSplit(
  totalCoins: number,
  platformSharePct: number
): GiftSplitSummary {
  const safeCoins = Math.max(0, Math.floor(Number.isFinite(totalCoins) ? totalCoins : 0));
  const clampedPct = Math.min(80, Math.max(0, Number.isFinite(platformSharePct) ? platformSharePct : 30));
  const platformCoins = Math.round((safeCoins * clampedPct) / 100);
  const creatorCoins = Math.max(0, safeCoins - platformCoins);
  return {
    totalCoins: safeCoins,
    platformCoins,
    creatorCoins,
    estimatedPlatformUsd: Number((platformCoins * COIN_VALUE_USD).toFixed(2)),
    estimatedCreatorUsd: Number((creatorCoins * COIN_VALUE_USD).toFixed(2)),
  };
}

export interface GoLiveFormInput {
  hostName: string;
  hostHandle: string;
  title: string;
  description: string;
  pinnedProductId: string;
}

export function validateGoLiveForm(input: GoLiveFormInput): {
  valid: boolean;
  errors: Partial<Record<'hostName' | 'hostHandle' | 'title' | 'pinnedProductId', string>>;
} {
  const errors: Partial<Record<'hostName' | 'hostHandle' | 'title' | 'pinnedProductId', string>> = {};
  if (!input.hostName.trim()) {
    errors.hostName = 'Enter your creator display name.';
  }
  const cleanHandle = input.hostHandle.toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (cleanHandle.length < 2) {
    errors.hostHandle = 'Enter a handle with at least 2 letters or numbers.';
  }
  if (input.title.trim().length < 5) {
    errors.title = 'Enter a short stream title (5+ characters).';
  }
  if (!input.pinnedProductId.trim()) {
    errors.pinnedProductId = 'Select a product to sell during your live stream.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export interface GiftFormInput {
  name: string;
  emoji: string;
  coinCost: string;
}

export function validateGiftForm(input: GiftFormInput): {
  valid: boolean;
  errors: Partial<Record<'name' | 'emoji' | 'coinCost', string>>;
} {
  const errors: Partial<Record<'name' | 'emoji' | 'coinCost', string>> = {};
  if (!input.name.trim()) {
    errors.name = 'Enter a gift name.';
  }
  if (!input.emoji.trim()) {
    errors.emoji = 'Enter an emoji icon.';
  }
  const cost = Number(input.coinCost);
  if (!Number.isFinite(cost) || cost < 1 || cost > 50000) {
    errors.coinCost = 'Coin cost must be between 1 and 50,000.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function formatCompactCount(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}
