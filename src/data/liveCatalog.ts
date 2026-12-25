import {
  CoinPackage,
  LiveGiftItem,
  LiveRoom,
  LiveSettings,
  SubscriptionPlan,
} from '../types';

export const DEFAULT_LIVE_SETTINGS: LiveSettings = {
  platformGiftSharePct: 30,
  allowGuestGoLive: true,
};

export const INITIAL_LIVE_GIFTS: LiveGiftItem[] = [
  { id: 'gift-heart', name: 'Heart Spark', emoji: '💚', coinCost: 5, active: true },
  { id: 'gift-rose', name: 'US Rose', emoji: '🌹', coinCost: 15, active: true },
  { id: 'gift-coffee', name: 'Studio Coffee', emoji: '☕', coinCost: 30, active: true },
  { id: 'gift-star', name: 'Top Pick Star', emoji: '⭐', coinCost: 75, active: true },
  { id: 'gift-trophy', name: 'Creator Trophy', emoji: '🏆', coinCost: 150, active: true },
  { id: 'gift-crown', name: 'Diamond Crown', emoji: '👑', coinCost: 300, active: true },
];

export const INITIAL_COIN_PACKAGES: CoinPackage[] = [
  { id: 'pack-100', label: 'Starter Pack', coins: 100, priceUsd: 1.99 },
  {
    id: 'pack-500',
    label: 'Live Supporter',
    coins: 500,
    priceUsd: 7.99,
    bonusLabel: '+50 bonus coins',
    popular: true,
  },
  {
    id: 'pack-1200',
    label: 'Creator Boost',
    coins: 1200,
    priceUsd: 16.99,
    bonusLabel: '+180 bonus coins',
  },
  {
    id: 'pack-3000',
    label: 'VIP Bundle',
    coins: 3000,
    priceUsd: 39.99,
    bonusLabel: '+500 bonus coins',
  },
];

export const INITIAL_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'supporter',
    name: 'Live Supporter Pass',
    monthlyPriceUsd: 4.99,
    monthlyCoins: 250,
    badgeLabel: 'SUPPORTER',
    perks: [
      '250 bonus coins every month',
      'Highlighted Supporter badge in live chat',
      'Early access to US promo drops',
    ],
  },
  {
    id: 'vip',
    name: 'VIP Creator Club',
    monthlyPriceUsd: 12.99,
    monthlyCoins: 800,
    badgeLabel: 'VIP',
    perks: [
      '800 bonus coins every month',
      'Gold-pine VIP chat badge & priority comments',
      'Exclusive live-only gift vouchers & creator Q&A',
    ],
  },
];

export const INITIAL_LIVE_ROOMS: LiveRoom[] = [
  {
    id: 'room-desknotes-live',
    hostName: 'Samira Carter',
    hostHandle: 'desknotes-us',
    title: 'Amazon US ANC Headphones Sound Check & Live Q&A',
    description:
      'Testing Meridian Pro ANC live against studio background noise, sharing promo code FIELD20, and answering fit questions for US shoppers.',
    coverImage: '/src/assets/images/product_anc_headphones_1798210549085.jpg',
    status: 'live',
    pinnedProductId: 'meridian-pro-anc',
    likes: 128,
    viewerCount: 0,
    totalCoinsReceived: 185,
    startedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    comments: [
      {
        id: 'seed-c1',
        senderName: 'Samira Carter',
        text: 'Welcome in! Tap the pinned Meridian Pro card below to grab FIELD20 while it lasts.',
        isVip: true,
        vipBadge: 'HOST',
        timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      },
      {
        id: 'seed-c2',
        senderName: 'Devon Brooks',
        text: 'Sent a Studio Coffee — awesome audio demo!',
        giftEmoji: '☕',
        giftName: 'Studio Coffee',
        giftCoins: 30,
        timestamp: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: 'room-minimalkeys-live',
    hostName: 'Jordan Vance',
    hostHandle: 'minimal-keys',
    title: 'Tactile 75 Typing Test & Desk Lighting Setup',
    description:
      'Comparing aluminum keyboard acoustics and glare-free Halo lamp angles live with Amazon US Prime deal links.',
    coverImage: '/src/assets/images/product_mech_keyboard_1798210551862.jpg',
    status: 'live',
    pinnedProductId: 'tactile-75-wireless',
    likes: 94,
    viewerCount: 0,
    totalCoinsReceived: 90,
    startedAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
    comments: [
      {
        id: 'seed-c3',
        senderName: 'Jordan Vance',
        text: 'Drop your favorite switch feel in chat—happy to demo hot-swap swaps live!',
        isVip: true,
        vipBadge: 'HOST',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
    ],
  },
];
