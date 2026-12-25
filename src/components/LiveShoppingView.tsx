import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Eye,
  Gift,
  Heart,
  Radio,
  Send,
  ShoppingBag,
  Sparkles,
  StopCircle,
  Trophy,
  Video,
  VideoOff,
} from 'lucide-react';
import {
  CoinPackage,
  LiveComment,
  LiveGiftItem,
  LiveRoom,
  LiveSettings,
  LiveWallet,
  Product,
  SubscriptionPlan,
} from '../types';
import { formatCurrency, getLowestMerchantOffer } from '../utils/catalog';
import { formatMessageTime } from '../utils/engagement';
import { calculateGiftSplit, formatCompactCount } from '../utils/live';
import { CoinStoreModal } from './CoinStoreModal';
import { GoLiveModal } from './GoLiveModal';
import { ResilientImage } from './ResilientImage';

interface LiveShoppingViewProps {
  products: Product[];
  customerName?: string;
  copiedCode: string | null;
  onCopyText: (value: string, label?: string) => void;
  onInspectProduct: (product: Product) => void;
  onBackToShop: () => void;
  onShowNotice: (message: string) => void;
}

interface FloatingBurst {
  id: string;
  emoji: string;
  label?: string;
  leftPct: number;
}

const STORAGE_WALLET_KEY = 'zkbs.liveWalletSession.v1';
const STORAGE_HOST_TOKENS_KEY = 'zkbs.liveHostTokens.v1';

export function LiveShoppingView({
  products,
  customerName = '',
  copiedCode,
  onCopyText,
  onInspectProduct,
  onBackToShop,
  onShowNotice,
}: LiveShoppingViewProps) {
  const [rooms, setRooms] = useState<LiveRoom[]>([]);
  const [gifts, setGifts] = useState<LiveGiftItem[]>([]);
  const [coinPackages, setCoinPackages] = useState<CoinPackage[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [liveSettings, setLiveSettings] = useState<LiveSettings>({
    platformGiftSharePct: 30,
    allowGuestGoLive: true,
  });
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [wallet, setWallet] = useState<LiveWallet | null>(null);
  const [walletSecret, setWalletSecret] = useState<string | null>(null);
  const [hostTokens, setHostTokens] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(STORAGE_HOST_TOKENS_KEY) || '{}') as Record<
        string,
        string
      >;
    } catch {
      return {};
    }
  });

  const [coinStoreOpen, setCoinStoreOpen] = useState(false);
  const [goLiveOpen, setGoLiveOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [viewerName, setViewerName] = useState(customerName || '');
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (customerName && !viewerName) setViewerName(customerName);
  }, [customerName, viewerName]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? rooms.find((r) => r.status === 'live') ?? rooms[0] ?? null,
    [rooms, selectedRoomId]
  );

  const pinnedProduct = useMemo(
    () => (activeRoom ? products.find((p) => p.id === activeRoom.pinnedProductId) ?? null : null),
    [activeRoom, products]
  );

  const isHost = activeRoom ? Boolean(hostTokens[activeRoom.id]) : false;

  function triggerBurst(emoji: string, label?: string) {
    const id = `b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const leftPct = 18 + Math.round(Math.random() * 64);
    setBursts((prev) => [...prev.slice(-10), { id, emoji, label, leftPct }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 2200);
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCameraPreview() {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera preview unavailable — showing studio product stream poster.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera access skipped — broadcasting with studio product poster.');
      setCameraActive(false);
    }
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraActive, activeRoom?.id]);

  useEffect(() => {
    let mounted = true;

    async function loadInitial() {
      try {
        const res = await fetch('/api/live/state');
        if (res.ok) {
          const data = (await res.json()) as {
            rooms: LiveRoom[];
            gifts: LiveGiftItem[];
            coinPackages: CoinPackage[];
            subscriptionPlans: SubscriptionPlan[];
            liveSettings: LiveSettings;
          };
          if (!mounted) return;
          setRooms(data.rooms);
          setGifts(data.gifts);
          setCoinPackages(data.coinPackages);
          setSubscriptionPlans(data.subscriptionPlans);
          setLiveSettings(data.liveSettings);
          const firstLive = data.rooms.find((r) => r.status === 'live') ?? data.rooms[0];
          if (firstLive) setSelectedRoomId((prev) => prev ?? firstLive.id);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    async function initWallet() {
      let saved: { walletId?: string; walletSecret?: string } = {};
      try {
        saved = JSON.parse(window.localStorage.getItem(STORAGE_WALLET_KEY) || '{}') as {
          walletId?: string;
          walletSecret?: string;
        };
      } catch {
        saved = {};
      }
      try {
        const res = await fetch('/api/live/wallet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(saved),
        });
        if (res.ok) {
          const data = (await res.json()) as { wallet: LiveWallet; walletSecret: string };
          if (!mounted) return;
          setWallet(data.wallet);
          setWalletSecret(data.walletSecret);
          window.localStorage.setItem(
            STORAGE_WALLET_KEY,
            JSON.stringify({ walletId: data.wallet.walletId, walletSecret: data.walletSecret })
          );
        }
      } catch {
        // Ignore offline wallet failure
      }
    }

    void loadInitial();
    void initWallet();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const query = activeRoom?.id ? `?roomId=${encodeURIComponent(activeRoom.id)}` : '';
    const source = new EventSource(`/api/live/events${query}`);

    source.addEventListener('live:presence', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { counts: Record<string, number> };
        setRooms((prev) =>
          prev.map((room) => ({ ...room, viewerCount: data.counts[room.id] ?? 0 }))
        );
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener('live:room_created', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { room: LiveRoom };
        setRooms((prev) => {
          if (prev.some((r) => r.id === data.room.id)) return prev;
          return [data.room, ...prev];
        });
      } catch {
        // ignore
      }
    });

    source.addEventListener('live:room_updated', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { room: LiveRoom };
        setRooms((prev) => prev.map((r) => (r.id === data.room.id ? { ...r, ...data.room } : r)));
      } catch {
        // ignore
      }
    });

    source.addEventListener('live:room_ended', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { roomId: string; room?: LiveRoom };
        setRooms((prev) =>
          data.room
            ? prev.map((r) => (r.id === data.roomId ? { ...r, status: 'ended' } : r))
            : prev.filter((r) => r.id !== data.roomId)
        );
      } catch {
        // ignore
      }
    });

    source.addEventListener('live:like', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { roomId: string; likes: number };
        setRooms((prev) =>
          prev.map((r) => (r.id === data.roomId ? { ...r, likes: data.likes } : r))
        );
        if (activeRoom?.id === data.roomId) triggerBurst('❤️');
      } catch {
        // ignore
      }
    });

    source.addEventListener('live:comment', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          roomId: string;
          comment: LiveComment;
        };
        setRooms((prev) =>
          prev.map((r) => {
            if (r.id !== data.roomId) return r;
            if (r.comments.some((c) => c.id === data.comment.id)) return r;
            return { ...r, comments: [...r.comments, data.comment].slice(-120) };
          })
        );
      } catch {
        // ignore
      }
    });

    source.addEventListener('live:gift', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          roomId: string;
          comment: LiveComment;
          totalCoinsReceived: number;
          gift: LiveGiftItem;
        };
        setRooms((prev) =>
          prev.map((r) => {
            if (r.id !== data.roomId) return r;
            const exists = r.comments.some((c) => c.id === data.comment.id);
            return {
              ...r,
              totalCoinsReceived: data.totalCoinsReceived,
              comments: exists ? r.comments : [...r.comments, data.comment].slice(-120),
            };
          })
        );
        if (activeRoom?.id === data.roomId) {
          triggerBurst(data.gift.emoji, `${data.comment.senderName} sent ${data.gift.name}`);
        }
      } catch {
        // ignore
      }
    });

    source.addEventListener('live:config_updated', (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          gifts?: LiveGiftItem[];
          coinPackages?: CoinPackage[];
          subscriptionPlans?: SubscriptionPlan[];
          liveSettings?: LiveSettings;
        };
        if (data.gifts) setGifts(data.gifts);
        if (data.coinPackages) setCoinPackages(data.coinPackages);
        if (data.subscriptionPlans) setSubscriptionPlans(data.subscriptionPlans);
        if (data.liveSettings) setLiveSettings(data.liveSettings);
      } catch {
        // ignore
      }
    });

    return () => {
      source.close();
    };
  }, [activeRoom?.id]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [activeRoom?.comments.length]);

  async function handleStartLive(payload: {
    hostName: string;
    hostHandle: string;
    title: string;
    description: string;
    pinnedProductId: string;
    coverImage: string;
    useCamera: boolean;
  }) {
    setActionBusy(true);
    try {
      const res = await fetch('/api/live/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { room?: LiveRoom; hostToken?: string; error?: string };
      if (!res.ok || !data.room || !data.hostToken) {
        onShowNotice(data.error ?? 'Could not start live stream.');
        return;
      }
      const nextHostTokens = { ...hostTokens, [data.room.id]: data.hostToken };
      setHostTokens(nextHostTokens);
      window.localStorage.setItem(STORAGE_HOST_TOKENS_KEY, JSON.stringify(nextHostTokens));
      setRooms((prev) => [data.room!, ...prev.filter((r) => r.id !== data.room!.id)]);
      setSelectedRoomId(data.room.id);
      setGoLiveOpen(false);
      onShowNotice('You are now LIVE on ZKBS Smart Shop US!');
      if (payload.useCamera) {
        await startCameraPreview();
      }
    } catch {
      onShowNotice('Network error while starting stream.');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleEndLive() {
    if (!activeRoom || !hostTokens[activeRoom.id]) return;
    stopCamera();
    try {
      const res = await fetch(`/api/live/rooms/${encodeURIComponent(activeRoom.id)}/end`, {
        method: 'POST',
        headers: { 'X-Host-Token': hostTokens[activeRoom.id] },
      });
      if (res.ok) {
        onShowNotice('Live stream ended.');
      }
    } catch {
      onShowNotice('Could not end stream.');
    }
  }

  async function handlePinProduct(productId: string) {
    if (!activeRoom || !hostTokens[activeRoom.id]) return;
    try {
      const res = await fetch(`/api/live/rooms/${encodeURIComponent(activeRoom.id)}/pin`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Host-Token': hostTokens[activeRoom.id],
        },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        onShowNotice('Updated pinned live product.');
      }
    } catch {
      onShowNotice('Could not update pinned product.');
    }
  }

  async function handleSendLike() {
    if (!activeRoom) return;
    try {
      await fetch(`/api/live/rooms/${encodeURIComponent(activeRoom.id)}/like`, {
        method: 'POST',
      });
    } catch {
      // ignore transient error
    }
  }

  async function handleSendComment(event: FormEvent) {
    event.preventDefault();
    if (!activeRoom || !commentText.trim()) return;
    const text = commentText.trim();
    setCommentText('');
    try {
      const res = await fetch(`/api/live/rooms/${encodeURIComponent(activeRoom.id)}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(walletSecret ? { 'X-Wallet-Token': walletSecret } : {}),
        },
        body: JSON.stringify({
          senderName: viewerName.trim() || customerName || 'US Shopper',
          text,
          walletId: wallet?.walletId,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        onShowNotice(err.error ?? 'Could not post comment.');
      }
    } catch {
      onShowNotice('Network error sending comment.');
    }
  }

  async function handleSendGift(gift: LiveGiftItem) {
    if (!activeRoom || !wallet || !walletSecret) return;
    if (activeRoom.status !== 'live') {
      onShowNotice('This live stream has ended.');
      return;
    }
    if (wallet.coinBalance < gift.coinCost) {
      setCoinStoreOpen(true);
      onShowNotice(`Need ${gift.coinCost} coins to send ${gift.name}. Top up anytime!`);
      return;
    }
    setActionBusy(true);
    try {
      const res = await fetch(`/api/live/rooms/${encodeURIComponent(activeRoom.id)}/gift`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Token': walletSecret,
        },
        body: JSON.stringify({
          walletId: wallet.walletId,
          giftId: gift.id,
          senderName: viewerName.trim() || customerName || 'US Shopper',
        }),
      });
      const data = (await res.json()) as { wallet?: LiveWallet; error?: string };
      if (!res.ok || !data.wallet) {
        if (res.status === 402) setCoinStoreOpen(true);
        onShowNotice(data.error ?? 'Could not send gift.');
        return;
      }
      setWallet(data.wallet);
      onShowNotice(`Sent ${gift.emoji} ${gift.name} to ${activeRoom.hostName}!`);
    } catch {
      onShowNotice('Network error while sending gift.');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleBuyPackage(packageId: string) {
    if (!wallet || !walletSecret) return;
    setActionBusy(true);
    try {
      const res = await fetch('/api/live/wallet/topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Token': walletSecret,
        },
        body: JSON.stringify({ walletId: wallet.walletId, packageId }),
      });
      const data = (await res.json()) as { wallet?: LiveWallet; error?: string };
      if (!res.ok || !data.wallet) {
        onShowNotice(data.error ?? 'Could not add coins.');
        return;
      }
      setWallet(data.wallet);
      onShowNotice('Coins added to your preview wallet!');
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSubscribePlan(planId: 'supporter' | 'vip') {
    if (!wallet || !walletSecret) return;
    setActionBusy(true);
    try {
      const res = await fetch('/api/live/wallet/topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Wallet-Token': walletSecret,
        },
        body: JSON.stringify({ walletId: wallet.walletId, planId }),
      });
      const data = (await res.json()) as { wallet?: LiveWallet; error?: string };
      if (!res.ok || !data.wallet) {
        onShowNotice(data.error ?? 'Could not activate subscription.');
        return;
      }
      setWallet(data.wallet);
      onShowNotice(`Activated ${data.wallet.subscriptionName}!`);
    } finally {
      setActionBusy(false);
    }
  }

  const activeGifts = gifts.filter((g) => g.active);
  const leaderboard = [...rooms].sort((a, b) => b.totalCoinsReceived - a.totalCoinsReceived).slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-[var(--color-hairline)]">
        <div className="space-y-2 max-w-2xl">
          <button
            type="button"
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Shop
          </button>
          <p className="text-xs font-medium text-[var(--color-accent)] uppercase tracking-wider">
            Live Affiliate Shopping · Real-Time Gifts &amp; Chat
          </p>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] leading-[1.08] tracking-[-0.02em] font-medium text-[var(--color-ink)]">
            Watch live, shop pinned US deals &amp; send gifts.
          </h1>
          <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
            Affiliates broadcast live demos with pinned Amazon US products. React with likes, live
            comments, virtual gifts, or unlock monthly VIP passes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCoinStoreOpen(true)}
            className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] hover:border-[var(--color-accent)] rounded-md whitespace-nowrap cursor-pointer tabular-nums"
          >
            <Coins className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
            <span>{wallet ? `${wallet.coinBalance.toLocaleString('en-US')} Coins` : 'Coins'}</span>
            {wallet?.subscriptionTier && wallet.subscriptionTier !== 'none' && (
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                {wallet.subscriptionTier}
              </span>
            )}
          </button>

          {liveSettings.allowGuestGoLive && (
            <button
              type="button"
              onClick={() => setGoLiveOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Radio className="w-4 h-4" aria-hidden="true" />
              Go Live
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] text-sm text-[var(--color-ink-muted)]">
          Connecting to live shopping rooms…
        </div>
      ) : !activeRoom ? (
        <div className="p-12 text-center rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] space-y-4">
          <Radio className="w-8 h-8 mx-auto text-[var(--color-ink-muted)]" aria-hidden="true" />
          <p className="font-display text-2xl text-[var(--color-ink)]">No streams live right now</p>
          <p className="text-sm text-[var(--color-ink-secondary)]">
            Be the first affiliate creator to go live and pin an Amazon US product.
          </p>
          <button
            type="button"
            onClick={() => setGoLiveOpen(true)}
            className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
          >
            <Radio className="w-4 h-4" aria-hidden="true" />
            Go Live Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="relative rounded-xl overflow-hidden bg-[#111315] aspect-[16/10] border border-[var(--color-hairline)] shadow-sm">
              {isHost && cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : (
                <ResilientImage
                  src={activeRoom.coverImage}
                  alt={activeRoom.title}
                  fallbackTitle={activeRoom.title}
                  className="w-full h-full object-cover opacity-85"
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/45 pointer-events-none" />

              <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide ${
                      activeRoom.status === 'live'
                        ? 'bg-red-600 text-white'
                        : 'bg-neutral-800 text-neutral-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        activeRoom.status === 'live' ? 'bg-white animate-pulse' : 'bg-neutral-400'
                      }`}
                    />
                    {activeRoom.status === 'live' ? 'LIVE' : 'ENDED'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-black/60 text-white text-xs tabular-nums">
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    {Math.max(1, activeRoom.viewerCount)} watching
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-black/60 text-white text-xs tabular-nums">
                    <Coins className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    {formatCompactCount(activeRoom.totalCoinsReceived)} coins
                  </span>
                </div>

                {isHost && activeRoom.status === 'live' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => (cameraActive ? stopCamera() : void startCameraPreview())}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-black/65 hover:bg-black/80 text-white text-xs font-medium cursor-pointer"
                    >
                      {cameraActive ? (
                        <>
                          <VideoOff className="w-3.5 h-3.5" aria-hidden="true" />
                          Hide Cam
                        </>
                      ) : (
                        <>
                          <Video className="w-3.5 h-3.5" aria-hidden="true" />
                          Start Cam
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleEndLive()}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <StopCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      End Live
                    </button>
                  </div>
                )}
              </div>

              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {bursts.map((b) => (
                  <div
                    key={b.id}
                    className="absolute bottom-16 flex flex-col items-center animate-bounce"
                    style={{ left: `${b.leftPct}%` }}
                  >
                    <span className="text-3xl drop-shadow-md">{b.emoji}</span>
                    {b.label && (
                      <span className="mt-0.5 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-medium whitespace-nowrap">
                        {b.label}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="text-white space-y-1 max-w-xl">
                  <p className="text-xs font-mono text-white/80">
                    {activeRoom.hostName} · @{activeRoom.hostHandle}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-medium leading-tight">
                    {activeRoom.title}
                  </h2>
                  {cameraError && (
                    <p className="text-[11px] text-amber-200">{cameraError}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleSendLike()}
                  aria-label="Send live like"
                  className="self-start sm:self-end inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/20 text-white text-sm font-medium cursor-pointer shrink-0 tabular-nums"
                >
                  <Heart className="w-4 h-4 fill-red-500 text-red-500" aria-hidden="true" />
                  {formatCompactCount(activeRoom.likes)}
                </button>
              </div>
            </div>

            {pinnedProduct && (() => {
              const lowest = getLowestMerchantOffer(pinnedProduct);
              return (
                <div className="p-4 sm:p-5 rounded-xl border border-[var(--color-accent)]/30 bg-[var(--color-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <ResilientImage
                      src={pinnedProduct.image}
                      alt={pinnedProduct.imageAlt}
                      fallbackTitle={pinnedProduct.name}
                      className="w-20 h-16 rounded-md object-cover border border-[var(--color-hairline)] shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-medium text-[var(--color-accent)] flex items-center gap-1">
                        <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                        Pinned Live Deal · {lowest.merchant}
                      </p>
                      <h3 className="text-sm sm:text-base font-semibold text-[var(--color-ink)] truncate">
                        {pinnedProduct.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-[var(--color-ink)]">
                          {formatCurrency(lowest.price)}
                        </span>
                        <span className="line-through text-[var(--color-ink-muted)]">
                          {formatCurrency(lowest.originalPrice)}
                        </span>
                        {lowest.promoCode && (
                          <button
                            type="button"
                            onClick={() => onCopyText(lowest.promoCode!)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-mono cursor-pointer"
                          >
                            {copiedCode === lowest.promoCode ? (
                              <Check className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3" aria-hidden="true" />
                            )}
                            {lowest.promoCode}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isHost && activeRoom.status === 'live' && (
                      <select
                        aria-label="Change pinned product"
                        value={activeRoom.pinnedProductId}
                        onChange={(e) => void handlePinProduct(e.target.value)}
                        className="h-9 px-2.5 text-xs rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] cursor-pointer"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            Pin: {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectProduct(pinnedProduct)}
                      className="h-9 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap cursor-pointer"
                    >
                      Shop Pick
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          <aside className="lg:col-span-4 flex flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden lg:h-[580px]">
            <div className="px-4 py-3 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-ink)]">Live Chat &amp; Gifts</h3>
              <button
                type="button"
                onClick={() => setCoinStoreOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Get Coins / VIP
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 max-h-[290px] lg:max-h-none">
              {activeRoom.comments.map((comment) => {
                const isGift = Boolean(comment.giftEmoji);
                return (
                  <div
                    key={comment.id}
                    className={`text-xs rounded-lg px-3 py-2 ${
                      isGift
                        ? 'bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/25'
                        : 'bg-[var(--color-canvas)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-[var(--color-ink)]">
                        {comment.senderName}
                      </span>
                      {comment.vipBadge && (
                        <span
                          className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                            comment.vipBadge === 'HOST'
                              ? 'bg-red-600 text-white'
                              : comment.vipBadge === 'VIP'
                                ? 'bg-[var(--color-ink)] text-white'
                                : 'bg-[var(--color-accent)] text-white'
                          }`}
                        >
                          {comment.vipBadge}
                        </span>
                      )}
                      <span className="text-[10px] text-[var(--color-ink-muted)] ml-auto tabular-nums">
                        {formatMessageTime(comment.timestamp)}
                      </span>
                    </div>
                    <p className="text-[13px] text-[var(--color-ink-secondary)] mt-0.5 leading-snug">
                      {isGift && (
                        <span className="text-base mr-1" aria-hidden="true">
                          {comment.giftEmoji}
                        </span>
                      )}
                      {comment.text}
                      {comment.giftCoins ? (
                        <span className="ml-1.5 font-mono text-[11px] text-[var(--color-accent)]">
                          ({comment.giftCoins} coins)
                        </span>
                      ) : null}
                    </p>
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>

            <div className="px-3 py-2.5 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
                <span className="inline-flex items-center gap-1 font-medium text-[var(--color-ink)]">
                  <Gift className="w-3.5 h-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                  Send a gift
                </span>
                <span className="tabular-nums font-mono">
                  Balance: {wallet ? wallet.coinBalance : 0} coins
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {activeGifts.slice(0, 6).map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    disabled={actionBusy || activeRoom.status !== 'live'}
                    onClick={() => void handleSendGift(gift)}
                    className="p-1.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-accent)] disabled:opacity-45 flex flex-col items-center gap-0.5 cursor-pointer transition-colors"
                  >
                    <span className="text-lg leading-none" aria-hidden="true">
                      {gift.emoji}
                    </span>
                    <span className="text-[10px] font-medium text-[var(--color-ink)] truncate w-full text-center">
                      {gift.name}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--color-accent)] tabular-nums">
                      {gift.coinCost}c
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => void handleSendComment(e)}
              className="p-3 border-t border-[var(--color-hairline)] bg-[var(--color-surface)] space-y-2"
            >
              <input
                type="text"
                value={viewerName}
                onChange={(e) => setViewerName(e.target.value)}
                placeholder="Your display name"
                aria-label="Your chat display name"
                className="w-full h-8 px-2.5 text-xs rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline)]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Say something live..."
                  aria-label="Write a live comment"
                  className="flex-1 h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)]"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  aria-label="Send live comment"
                  className="h-9 w-9 rounded-md bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-45 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {rooms.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-[var(--color-hairline)]">
          <div className="lg:col-span-8 space-y-4">
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
              All Affiliate Live Rooms ({rooms.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {rooms.map((room) => {
                const isSelected = activeRoom?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      setSelectedRoomId(room.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`text-left rounded-lg border overflow-hidden transition-colors cursor-pointer bg-[var(--color-surface)] ${
                      isSelected
                        ? 'border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]/25'
                        : 'border-[var(--color-hairline)] hover:border-[var(--color-ink-muted)]'
                    }`}
                  >
                    <div className="relative h-36 bg-[#111315]">
                      <ResilientImage
                        src={room.coverImage}
                        alt={room.title}
                        fallbackTitle={room.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-semibold ${
                          room.status === 'live'
                            ? 'bg-red-600 text-white'
                            : 'bg-neutral-800 text-neutral-200'
                        }`}
                      >
                        {room.status === 'live' ? 'LIVE' : 'ENDED'}
                      </span>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono tabular-nums">
                        {room.totalCoinsReceived} coins
                      </span>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <p className="text-sm font-semibold text-[var(--color-ink)] line-clamp-1">
                        {room.title}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {room.hostName} (@{room.hostHandle}) · {room.likes} likes
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
              Gift Leaderboard
            </h2>
            <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
              {leaderboard.map((room, idx) => {
                const split = calculateGiftSplit(
                  room.totalCoinsReceived,
                  liveSettings.platformGiftSharePct
                );
                return (
                  <div key={room.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 text-center font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                          {room.hostName}
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] truncate">
                          @{room.hostHandle}
                        </p>
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <p className="text-sm font-mono font-semibold text-[var(--color-accent)]">
                        {split.totalCoins}c
                      </p>
                      <p className="text-[11px] text-[var(--color-ink-muted)]">
                        ~${split.estimatedCreatorUsd.toFixed(2)} est.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <CoinStoreModal
        open={coinStoreOpen}
        wallet={wallet}
        coinPackages={coinPackages}
        subscriptionPlans={subscriptionPlans}
        busy={actionBusy}
        onClose={() => setCoinStoreOpen(false)}
        onBuyPackage={handleBuyPackage}
        onSubscribePlan={handleSubscribePlan}
      />

      <GoLiveModal
        open={goLiveOpen}
        products={products}
        defaultName={customerName}
        busy={actionBusy}
        onClose={() => setGoLiveOpen(false)}
        onStartLive={handleStartLive}
      />
    </div>
  );
}
