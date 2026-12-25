import { FormEvent, useEffect, useState } from 'react';
import { Coins, Plus, Radio, RefreshCw, Trash2 } from 'lucide-react';
import {
  CoinPackage,
  LiveGiftItem,
  LiveRoom,
  LiveSettings,
  SubscriptionPlan,
} from '../types';
import { calculateGiftSplit, validateGiftForm } from '../utils/live';

interface AdminLivePanelProps {
  adminToken: string;
  onShowNotice: (message: string) => void;
}

export function AdminLivePanel({ adminToken, onShowNotice }: AdminLivePanelProps) {
  const [rooms, setRooms] = useState<LiveRoom[]>([]);
  const [gifts, setGifts] = useState<LiveGiftItem[]>([]);
  const [coinPackages, setCoinPackages] = useState<CoinPackage[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [liveSettings, setLiveSettings] = useState<LiveSettings>({
    platformGiftSharePct: 30,
    allowGuestGoLive: true,
  });

  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftEmoji, setNewGiftEmoji] = useState('🎁');
  const [newGiftCost, setNewGiftCost] = useState('25');
  const [giftErrors, setGiftErrors] = useState<Record<string, string>>({});

  async function loadState() {
    try {
      const res = await fetch('/api/live/state');
      if (!res.ok) return;
      const data = (await res.json()) as {
        rooms: LiveRoom[];
        gifts: LiveGiftItem[];
        coinPackages: CoinPackage[];
        subscriptionPlans: SubscriptionPlan[];
        liveSettings: LiveSettings;
      };
      setRooms(data.rooms);
      setGifts(data.gifts);
      setCoinPackages(data.coinPackages);
      setSubscriptionPlans(data.subscriptionPlans);
      setLiveSettings(data.liveSettings);
    } catch {
      onShowNotice('Could not load live room data.');
    }
  }

  useEffect(() => {
    void loadState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function persistConfig(next: {
    gifts?: LiveGiftItem[];
    coinPackages?: CoinPackage[];
    subscriptionPlans?: SubscriptionPlan[];
    liveSettings?: LiveSettings;
  }) {
    try {
      const res = await fetch('/api/live/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(next),
      });
      if (!res.ok) {
        onShowNotice('Could not save live configuration.');
        return;
      }
      onShowNotice('Live & gift settings saved.');
    } catch {
      onShowNotice('Network error saving live config.');
    }
  }

  async function handleAddGift(event: FormEvent) {
    event.preventDefault();
    const check = validateGiftForm({
      name: newGiftName,
      emoji: newGiftEmoji,
      coinCost: newGiftCost,
    });
    if (!check.valid) {
      setGiftErrors(check.errors as Record<string, string>);
      return;
    }
    const nextGifts: LiveGiftItem[] = [
      ...gifts,
      {
        id: `gift-${Date.now().toString(36)}`,
        name: newGiftName.trim(),
        emoji: newGiftEmoji.trim(),
        coinCost: Math.floor(Number(newGiftCost)),
        active: true,
      },
    ];
    setGifts(nextGifts);
    setNewGiftName('');
    setNewGiftEmoji('🎁');
    setNewGiftCost('25');
    setGiftErrors({});
    await persistConfig({ gifts: nextGifts });
  }

  async function handleToggleGift(id: string) {
    const nextGifts = gifts.map((g) => (g.id === id ? { ...g, active: !g.active } : g));
    setGifts(nextGifts);
    await persistConfig({ gifts: nextGifts });
  }

  async function handleDeleteGift(id: string) {
    const nextGifts = gifts.filter((g) => g.id !== id);
    setGifts(nextGifts);
    await persistConfig({ gifts: nextGifts });
  }

  async function handleRemoveRoom(roomId: string) {
    try {
      const res = await fetch(`/api/live/admin/rooms/${encodeURIComponent(roomId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setRooms((prev) => prev.filter((r) => r.id !== roomId));
        onShowNotice('Live room removed.');
      }
    } catch {
      onShowNotice('Could not remove room.');
    }
  }

  const totalCoinsAll = rooms.reduce((sum, r) => sum + r.totalCoinsReceived, 0);
  const splitAll = calculateGiftSplit(totalCoinsAll, liveSettings.platformGiftSharePct);

  return (
    <div className="space-y-8">
      <section className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-xl">
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)] flex items-center gap-2">
              <Radio className="w-5 h-5 text-red-600" aria-hidden="true" />
              Live Shopping &amp; Gift Monetization
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
              Control platform commission on viewer gifts, moderate affiliate live rooms, and
              manage gift items and coin packs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadState()}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium border border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] rounded-md cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
          <div className="p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)]">
            <p className="text-xs text-[var(--color-ink-muted)]">Total Live Gift Coins</p>
            <p className="font-display text-2xl font-medium text-[var(--color-ink)] mt-1">
              {splitAll.totalCoins.toLocaleString('en-US')}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)]">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Owner Share ({liveSettings.platformGiftSharePct}%)
            </p>
            <p className="font-display text-2xl font-medium text-[var(--color-accent)] mt-1">
              ${splitAll.estimatedPlatformUsd.toFixed(2)}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)]">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Creator Payout ({100 - liveSettings.platformGiftSharePct}%)
            </p>
            <p className="font-display text-2xl font-medium text-[var(--color-ink)] mt-1">
              ${splitAll.estimatedCreatorUsd.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--color-hairline)]">
          <div className="space-y-2">
            <label htmlFor="platform-share" className="block text-sm font-medium text-[var(--color-ink)]">
              Platform gift share % ({liveSettings.platformGiftSharePct}% owner /{' '}
              {100 - liveSettings.platformGiftSharePct}% creator)
            </label>
            <input
              id="platform-share"
              type="range"
              min={0}
              max={70}
              step={5}
              value={liveSettings.platformGiftSharePct}
              onChange={(e) => {
                const next = { ...liveSettings, platformGiftSharePct: Number(e.target.value) };
                setLiveSettings(next);
              }}
              onMouseUp={() => void persistConfig({ liveSettings })}
              onTouchEnd={() => void persistConfig({ liveSettings })}
              className="w-full accent-[var(--color-accent)]"
            />
          </div>

          <label className="flex items-center justify-between gap-4 p-3 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)] cursor-pointer">
            <span className="text-sm font-medium text-[var(--color-ink)]">
              Allow affiliates to start Go Live streams
            </span>
            <input
              type="checkbox"
              checked={liveSettings.allowGuestGoLive}
              onChange={(e) => {
                const next = { ...liveSettings, allowGuestGoLive: e.target.checked };
                setLiveSettings(next);
                void persistConfig({ liveSettings: next });
              }}
              className="w-4 h-4 accent-[var(--color-accent)]"
            />
          </label>
        </div>
      </section>

      <section className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-5">
        <h3 className="font-display text-xl font-medium text-[var(--color-ink)] flex items-center gap-2">
          <Coins className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
          Gift Catalog ({gifts.length})
        </h3>

        <form
          onSubmit={(e) => void handleAddGift(e)}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)] items-end"
        >
          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="gift-emoji" className="text-xs font-medium text-[var(--color-ink)]">
              Emoji
            </label>
            <input
              id="gift-emoji"
              type="text"
              value={newGiftEmoji}
              onChange={(e) => setNewGiftEmoji(e.target.value)}
              className="w-full h-9 px-2.5 text-center text-base bg-white border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>
          <div className="sm:col-span-5 space-y-1">
            <label htmlFor="gift-name" className="text-xs font-medium text-[var(--color-ink)]">
              Gift name
            </label>
            <input
              id="gift-name"
              type="text"
              value={newGiftName}
              onChange={(e) => setNewGiftName(e.target.value)}
              placeholder="Prime Rocket"
              className="w-full h-9 px-3 text-sm bg-white border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>
          <div className="sm:col-span-3 space-y-1">
            <label htmlFor="gift-cost" className="text-xs font-medium text-[var(--color-ink)]">
              Coins
            </label>
            <input
              id="gift-cost"
              type="number"
              min={1}
              value={newGiftCost}
              onChange={(e) => setNewGiftCost(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-white border border-[var(--color-hairline-strong)] rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full h-9 inline-flex items-center justify-center gap-1 rounded-md bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add
            </button>
          </div>
          {(giftErrors.name || giftErrors.emoji || giftErrors.coinCost) && (
            <p className="sm:col-span-12 text-xs text-red-700">
              {giftErrors.name || giftErrors.emoji || giftErrors.coinCost}
            </p>
          )}
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {gifts.map((gift) => (
            <div
              key={gift.id}
              className="p-3.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-2xl">{gift.emoji}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                    {gift.name}
                  </p>
                  <p className="text-xs font-mono text-[var(--color-accent)] tabular-nums">
                    {gift.coinCost} coins
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggleGift(gift.id)}
                  className={`h-7 px-2 text-[11px] font-medium rounded border cursor-pointer ${
                    gift.active
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                      : 'border-[var(--color-hairline-strong)] text-[var(--color-ink-muted)]'
                  }`}
                >
                  {gift.active ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteGift(gift.id)}
                  aria-label={`Delete gift ${gift.name}`}
                  className="p-1 text-[var(--color-ink-muted)] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-4">
        <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
          Live Rooms Moderation ({rooms.length})
        </h3>
        <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                  {room.title}
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                  {room.hostName} (@{room.hostHandle}) · {room.status.toUpperCase()} ·{' '}
                  {room.totalCoinsReceived} coins · {room.likes} likes
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRemoveRoom(room.id)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-red-200 bg-red-50/50 hover:bg-red-50 text-red-700 text-xs font-medium cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove Room
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-4">
        <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
          Active Coin Packs &amp; Subscriptions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm tabular-nums">
          <div className="p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)] space-y-2">
            <p className="font-semibold text-[var(--color-ink)]">Coin Packs ({coinPackages.length})</p>
            {coinPackages.map((pkg) => (
              <div key={pkg.id} className="flex justify-between text-xs text-[var(--color-ink-secondary)]">
                <span>
                  {pkg.label} ({pkg.coins} coins)
                </span>
                <span className="font-mono text-[var(--color-ink)]">${pkg.priceUsd.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="p-4 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-hairline)] space-y-2">
            <p className="font-semibold text-[var(--color-ink)]">
              Monthly VIP Plans ({subscriptionPlans.length})
            </p>
            {subscriptionPlans.map((plan) => (
              <div key={plan.id} className="flex justify-between text-xs text-[var(--color-ink-secondary)]">
                <span>
                  {plan.name} ({plan.monthlyCoins} coins/mo)
                </span>
                <span className="font-mono text-[var(--color-ink)]">
                  ${plan.monthlyPriceUsd.toFixed(2)}/mo
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
