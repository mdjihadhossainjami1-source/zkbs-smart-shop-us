import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return geminiClient;
}

interface PendingOtp {
  codeHash: string;
  saltHex: string;
  expiresAt: number;
  attempts: number;
}

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const pendingOtps = new Map<string, PendingOtp>();
const otpSendAttempts = new Map<string, { count: number; resetAt: number }>();

function hashOtp(code: string, saltHex: string): string {
  return crypto.createHash('sha256').update(`${saltHex}:${code}`).digest('hex');
}

function checkOtpSendRateLimit(req: Request): boolean {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  const now = Date.now();
  const current = otpSendAttempts.get(ip);
  if (!current || now > current.resetAt) {
    otpSendAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (current.count >= 12) return false;
  current.count += 1;
  return true;
}

interface StoredSupportMessage {
  id: string;
  sender: 'customer' | 'ai' | 'owner';
  text: string;
  timestamp: string;
}

interface StoredSupportThread {
  id: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  status: 'Open' | 'Replied' | 'Resolved';
  updatedAt: string;
  secretHash?: string;
  messages: StoredSupportMessage[];
}

function stripThreadSecret(thread: StoredSupportThread) {
  const { secretHash: _secretHash, ...publicThread } = thread;
  return publicThread;
}

interface StoredLiveGift {
  id: string;
  name: string;
  emoji: string;
  coinCost: number;
  active: boolean;
}

interface StoredCoinPackage {
  id: string;
  label: string;
  coins: number;
  priceUsd: number;
  bonusLabel?: string;
  popular?: boolean;
}

interface StoredSubscriptionPlan {
  id: 'supporter' | 'vip';
  name: string;
  monthlyPriceUsd: number;
  monthlyCoins: number;
  badgeLabel: string;
  perks: string[];
}

interface StoredLiveComment {
  id: string;
  senderName: string;
  text: string;
  isVip?: boolean;
  vipBadge?: string;
  giftEmoji?: string;
  giftName?: string;
  giftCoins?: number;
  timestamp: string;
}

interface StoredLiveRoom {
  id: string;
  hostName: string;
  hostHandle: string;
  title: string;
  description: string;
  coverImage: string;
  status: 'live' | 'ended';
  pinnedProductId: string;
  likes: number;
  viewerCount: number;
  totalCoinsReceived: number;
  startedAt: string;
  comments: StoredLiveComment[];
  hostTokenHash?: string;
}

interface StoredLiveWallet {
  walletId: string;
  secretHash: string;
  coinBalance: number;
  subscriptionTier: 'none' | 'supporter' | 'vip';
  subscriptionName?: string;
  totalCoinsSpent: number;
}

interface StoredLiveSettings {
  platformGiftSharePct: number;
  allowGuestGoLive: boolean;
}

const DEFAULT_LIVE_SETTINGS_SERVER: StoredLiveSettings = {
  platformGiftSharePct: 30,
  allowGuestGoLive: true,
};

const DEFAULT_LIVE_GIFTS_SERVER: StoredLiveGift[] = [
  { id: 'gift-heart', name: 'Heart Spark', emoji: '💚', coinCost: 5, active: true },
  { id: 'gift-rose', name: 'US Rose', emoji: '🌹', coinCost: 15, active: true },
  { id: 'gift-coffee', name: 'Studio Coffee', emoji: '☕', coinCost: 30, active: true },
  { id: 'gift-star', name: 'Top Pick Star', emoji: '⭐', coinCost: 75, active: true },
  { id: 'gift-trophy', name: 'Creator Trophy', emoji: '🏆', coinCost: 150, active: true },
  { id: 'gift-crown', name: 'Diamond Crown', emoji: '👑', coinCost: 300, active: true },
];

const DEFAULT_COIN_PACKAGES_SERVER: StoredCoinPackage[] = [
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

const DEFAULT_SUBSCRIPTION_PLANS_SERVER: StoredSubscriptionPlan[] = [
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

const DEFAULT_LIVE_ROOMS_SERVER: StoredLiveRoom[] = [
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

const liveClients = new Map<Response, { roomId: string | null }>();

function getPresenceCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const meta of liveClients.values()) {
    if (meta.roomId) {
      counts[meta.roomId] = (counts[meta.roomId] ?? 0) + 1;
    }
  }
  return counts;
}

function broadcastLiveEvent(eventName: string, payload: unknown) {
  const packet = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const clientRes of liveClients.keys()) {
    try {
      clientRes.write(packet);
    } catch {
      liveClients.delete(clientRes);
    }
  }
}

function stripRoomSecret(room: StoredLiveRoom) {
  const counts = getPresenceCounts();
  const { hostTokenHash: _hostTokenHash, ...rest } = room;
  return {
    ...rest,
    viewerCount: counts[room.id] ?? 0,
  };
}

function stripWalletSecret(wallet: StoredLiveWallet) {
  const { secretHash: _secretHash, ...rest } = wallet;
  return rest;
}

function readLiveSlice(stored: Record<string, unknown>) {
  return {
    rooms: Array.isArray(stored.liveRooms)
      ? (stored.liveRooms as StoredLiveRoom[])
      : DEFAULT_LIVE_ROOMS_SERVER,
    gifts: Array.isArray(stored.liveGifts)
      ? (stored.liveGifts as StoredLiveGift[])
      : DEFAULT_LIVE_GIFTS_SERVER,
    coinPackages: Array.isArray(stored.coinPackages)
      ? (stored.coinPackages as StoredCoinPackage[])
      : DEFAULT_COIN_PACKAGES_SERVER,
    subscriptionPlans: Array.isArray(stored.subscriptionPlans)
      ? (stored.subscriptionPlans as StoredSubscriptionPlan[])
      : DEFAULT_SUBSCRIPTION_PLANS_SERVER,
    liveSettings:
      stored.liveSettings && typeof stored.liveSettings === 'object'
        ? (stored.liveSettings as StoredLiveSettings)
        : DEFAULT_LIVE_SETTINGS_SERVER,
    wallets: Array.isArray(stored.liveWallets)
      ? (stored.liveWallets as StoredLiveWallet[])
      : [],
  };
}

function verifyHostOrAdmin(req: Request, room: StoredLiveRoom): boolean {
  const bearer = extractBearerToken(req);
  if (isTokenValid(bearer)) return true;
  const hostToken = String(req.headers['x-host-token'] ?? '').trim();
  if (!hostToken || !room.hostTokenHash) return false;
  const hash = crypto.createHash('sha256').update(hostToken).digest('hex');
  return safeEqualStrings(hash, room.hostTokenHash);
}

const ADMIN_ROUTE_PATH = '/zkbs-owner-console';
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const AUTH_FILE = path.resolve(DATA_DIR, 'owner-auth.json');
const STORE_FILE = path.resolve(DATA_DIR, 'store-state.json');

if (!AUTH_FILE.startsWith(DATA_DIR + path.sep) || !STORE_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid server storage path boundary.');
}

interface StoredOwnerAuth {
  saltHex: string;
  hashHex: string;
  claimedAt: string;
}

interface SessionRecord {
  expiresAt: number;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const sessions = new Map<string, SessionRecord>();

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 8;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function readJsonFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonFile(filePath: string, data: unknown) {
  ensureDataDir();
  const tempPath = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tempPath, filePath);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function getStoredAuth(): StoredOwnerAuth | null {
  const parsed = readJsonFile<StoredOwnerAuth>(AUTH_FILE);
  if (!parsed || typeof parsed.saltHex !== 'string' || typeof parsed.hashHex !== 'string') {
    return null;
  }
  return parsed;
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function safeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPassword(candidate: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass) {
    return safeEqualStrings(candidate, envPass);
  }
  const stored = getStoredAuth();
  if (!stored) return false;
  const derivedHex = hashPassword(candidate, stored.saltHex);
  const a = Buffer.from(derivedHex, 'hex');
  const b = Buffer.from(stored.hashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const record = sessions.get(token);
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function issueSession(): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  sessions.set(token, { expiresAt });
  return { token, expiresAt };
}

function checkRateLimit(req: Request): { allowed: boolean; retryAfterSec?: number } {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  const now = Date.now();
  const current = loginAttempts.get(ip);
  if (!current || now > current.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (current.count >= RATE_MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((current.resetAt - now) / 1000) };
  }
  current.count += 1;
  return { allowed: true };
}

function clearRateLimit(req: Request) {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  loginAttempts.delete(ip);
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  next();
}

function sanitizeStorePublic(raw: Record<string, unknown> | null) {
  if (!raw) return null;
  const settings = raw.settings as Record<string, unknown> | undefined;
  const publicSettings = settings
    ? {
        amazonTrackingTag: typeof settings.amazonTrackingTag === 'string' ? settings.amazonTrackingTag : undefined,
        partnerSharePct: typeof settings.partnerSharePct === 'number' ? settings.partnerSharePct : undefined,
        showAdPlaceholders: typeof settings.showAdPlaceholders === 'boolean' ? settings.showAdPlaceholders : undefined,
        showHomeFeed: typeof settings.showHomeFeed === 'boolean' ? settings.showHomeFeed : undefined,
        adSlots: settings.adSlots ?? undefined,
      }
    : undefined;

  const partners = Array.isArray(raw.partners)
    ? raw.partners.map((p) => {
        const entry = p as Record<string, unknown>;
        return {
          id: entry.id,
          name: entry.name,
          handle: entry.handle,
          channel: entry.channel,
          joinedDate: entry.joinedDate,
          clicks: entry.clicks,
          status: entry.status,
        };
      })
    : undefined;

  return {
    products: Array.isArray(raw.products) ? raw.products : undefined,
    deals: Array.isArray(raw.deals) ? raw.deals : undefined,
    videoReels: Array.isArray(raw.videoReels) ? raw.videoReels : undefined,
    siteContent: raw.siteContent && typeof raw.siteContent === 'object' ? raw.siteContent : undefined,
    welcomeGiftCard:
      raw.welcomeGiftCard && typeof raw.welcomeGiftCard === 'object'
        ? raw.welcomeGiftCard
        : undefined,
    vouchers: Array.isArray(raw.vouchers) ? raw.vouchers : undefined,
    settings: publicSettings,
    partners,
  };
}

function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.path === ADMIN_ROUTE_PATH || req.path.startsWith(ADMIN_ROUTE_PATH + '/') || req.path.startsWith('/api/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/storefront', (_req, res) => {
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE);
    res.json({ data: sanitizeStorePublic(stored) });
  });

  app.post('/api/public/click', (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body.productId !== 'string' || typeof body.productName !== 'string') {
      res.status(400).json({ error: 'Invalid click payload.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const existingClicks = Array.isArray(stored.clickEvents)
      ? (stored.clickEvents as Array<Record<string, unknown>>)
      : [];
    const clickEvent = {
      id: `click-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      productId: body.productId.slice(0, 64),
      productName: body.productName.slice(0, 140),
      merchant: typeof body.merchant === 'string' ? body.merchant.slice(0, 80) : 'Amazon US',
      isAmazon: Boolean(body.isAmazon),
      price: typeof body.price === 'number' && Number.isFinite(body.price) ? body.price : 0,
      amazonRatePct:
        typeof body.amazonRatePct === 'number' && Number.isFinite(body.amazonRatePct)
          ? body.amazonRatePct
          : 0,
      partnerRef: typeof body.partnerRef === 'string' ? body.partnerRef.slice(0, 48) : undefined,
      timestamp: new Date().toISOString(),
    };

    const nextPartners = Array.isArray(stored.partners)
      ? (stored.partners as Array<Record<string, unknown>>).map((partner) => {
          if (clickEvent.partnerRef && partner.handle === clickEvent.partnerRef) {
            return { ...partner, clicks: Number(partner.clicks || 0) + 1 };
          }
          return partner;
        })
      : undefined;

    writeJsonFile(STORE_FILE, {
      ...stored,
      clickEvents: [clickEvent, ...existingClicks].slice(0, 200),
      ...(nextPartners ? { partners: nextPartners } : {}),
    });
    res.json({ ok: true });
  });

  app.post('/api/public/partner-apply', (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (
      !body ||
      typeof body.name !== 'string' ||
      typeof body.email !== 'string' ||
      typeof body.handle !== 'string' ||
      typeof body.channel !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid partner application.' });
      return;
    }
    const cleanHandle = body.handle.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);
    if (!cleanHandle) {
      res.status(400).json({ error: 'Invalid handle.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const partners = Array.isArray(stored.partners)
      ? (stored.partners as Array<Record<string, unknown>>)
      : [];
    const newPartner = {
      id: `partner-${Date.now().toString(36)}`,
      name: body.name.trim().slice(0, 80),
      email: body.email.trim().slice(0, 120),
      handle: cleanHandle,
      channel: body.channel.trim().slice(0, 40),
      joinedDate: new Date().toISOString().slice(0, 10),
      clicks: 0,
      status: 'Approved',
    };
    writeJsonFile(STORE_FILE, {
      ...stored,
      partners: [newPartner, ...partners],
    });
    res.status(201).json({
      ok: true,
      partner: {
        id: newPartner.id,
        name: newPartner.name,
        handle: newPartner.handle,
        channel: newPartner.channel,
        joinedDate: newPartner.joinedDate,
        clicks: 0,
        status: 'Approved',
      },
    });
  });

  app.post('/api/public/video', (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (
      !body ||
      typeof body.title !== 'string' ||
      typeof body.creatorName !== 'string' ||
      typeof body.productId !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid video submission.' });
      return;
    }
    const rawUrl = typeof body.videoUrl === 'string' ? body.videoUrl : '';
    if (!isSafeExternalUrl(rawUrl)) {
      res.status(400).json({ error: 'Unsafe video URL rejected.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const videoReels = Array.isArray(stored.videoReels)
      ? (stored.videoReels as Array<Record<string, unknown>>)
      : [];
    const safeReel = {
      id: typeof body.id === 'string' ? body.id.slice(0, 64) : `reel-${Date.now()}`,
      title: body.title.trim().slice(0, 140),
      summary: typeof body.summary === 'string' ? body.summary.trim().slice(0, 320) : '',
      creatorName: body.creatorName.trim().slice(0, 80),
      creatorHandle:
        typeof body.creatorHandle === 'string'
          ? body.creatorHandle.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32)
          : 'partner',
      platform: typeof body.platform === 'string' ? body.platform.slice(0, 24) : 'Studio Preview',
      videoUrl: rawUrl.trim().slice(0, 300),
      duration: typeof body.duration === 'string' ? body.duration.slice(0, 16) : '1:30',
      thumbnail: typeof body.thumbnail === 'string' ? body.thumbnail.slice(0, 300) : '',
      thumbnailAlt: typeof body.thumbnailAlt === 'string' ? body.thumbnailAlt.slice(0, 160) : '',
      productId: body.productId.slice(0, 64),
      category: typeof body.category === 'string' ? body.category.slice(0, 40) : 'Desk & Tech',
      postedDate: 'Just now',
      views: 1,
      isUserAdded: true,
    };
    writeJsonFile(STORE_FILE, {
      ...stored,
      videoReels: [safeReel, ...videoReels].slice(0, 120),
    });
    res.status(201).json({ ok: true, video: safeReel });
  });

  app.post('/api/customer/send-code', (req, res) => {
    if (!checkOtpSendRateLimit(req)) {
      res.status(429).json({ error: 'Too many verification code requests. Try again shortly.' });
      return;
    }
    const body = req.body as { type?: unknown; target?: unknown } | null;
    const type = body?.type === 'phone' ? 'phone' : body?.type === 'email' ? 'email' : null;
    const target = typeof body?.target === 'string' ? body.target.trim().toLowerCase() : '';
    if (!type || !target || target.length > 140) {
      res.status(400).json({ error: 'Provide a valid email address or US phone number.' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    const saltHex = crypto.randomBytes(8).toString('hex');
    const key = `${type}:${target}`;
    pendingOtps.set(key, {
      codeHash: hashOtp(code, saltHex),
      saltHex,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });
    res.json({
      ok: true,
      expiresInSec: Math.floor(OTP_TTL_MS / 1000),
      previewCode: code,
      note: 'Preview verification mode — connect an email or SMS provider to send codes externally.',
    });
  });

  app.post('/api/customer/verify-code', (req, res) => {
    const body = req.body as { type?: unknown; target?: unknown; code?: unknown } | null;
    const type = body?.type === 'phone' ? 'phone' : body?.type === 'email' ? 'email' : null;
    const target = typeof body?.target === 'string' ? body.target.trim().toLowerCase() : '';
    const code = typeof body?.code === 'string' ? body.code.trim() : '';
    if (!type || !target || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Enter the 6-digit verification code.' });
      return;
    }
    const key = `${type}:${target}`;
    const record = pendingOtps.get(key);
    if (!record || Date.now() > record.expiresAt) {
      pendingOtps.delete(key);
      res.status(400).json({ error: 'Code expired. Request a new 6-digit code.' });
      return;
    }
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      pendingOtps.delete(key);
      res.status(429).json({ error: 'Too many invalid attempts. Request a new code.' });
      return;
    }
    const candidateHash = hashOtp(code, record.saltHex);
    const matches = safeEqualStrings(candidateHash, record.codeHash);
    if (!matches) {
      record.attempts += 1;
      res.status(400).json({ error: 'Incorrect verification code. Please double-check and retry.' });
      return;
    }
    pendingOtps.delete(key);
    res.json({ ok: true, verified: true });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      threadId?: unknown;
      threadSecret?: unknown;
      message?: unknown;
      customerName?: unknown;
      customerEmail?: unknown;
      customerPhone?: unknown;
      catalogSummary?: unknown;
    } | null;

    const messageText = typeof body?.message === 'string' ? body.message.trim().slice(0, 1200) : '';
    if (!messageText) {
      res.status(400).json({ error: 'Write a message before sending.' });
      return;
    }

    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const threads = Array.isArray(stored.supportThreads)
      ? (stored.supportThreads as StoredSupportThread[])
      : [];

    const reqThreadId = typeof body?.threadId === 'string' ? body.threadId.trim() : '';
    const reqSecret = typeof body?.threadSecret === 'string' ? body.threadSecret.trim() : '';
    const customerName =
      typeof body?.customerName === 'string' && body.customerName.trim()
        ? body.customerName.trim().slice(0, 80)
        : 'US Shopper';
    const customerEmail =
      typeof body?.customerEmail === 'string' && body.customerEmail.trim()
        ? body.customerEmail.trim().slice(0, 120)
        : undefined;
    const customerPhone =
      typeof body?.customerPhone === 'string' && body.customerPhone.trim()
        ? body.customerPhone.trim().slice(0, 32)
        : undefined;

    let activeThread: StoredSupportThread | undefined;
    let activeSecret = reqSecret;

    if (reqThreadId) {
      const candidate = threads.find((t) => t.id === reqThreadId);
      if (candidate) {
        const expectedHash = candidate.secretHash;
        if (!expectedHash || !reqSecret) {
          res.status(403).json({ error: 'Invalid chat session token.' });
          return;
        }
        const providedHash = crypto.createHash('sha256').update(reqSecret).digest('hex');
        if (!safeEqualStrings(providedHash, expectedHash)) {
          res.status(403).json({ error: 'Invalid chat session token.' });
          return;
        }
        activeThread = candidate;
      }
    }

    const nowIso = new Date().toISOString();
    const customerMsg: StoredSupportMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      sender: 'customer',
      text: messageText,
      timestamp: nowIso,
    };

    if (!activeThread) {
      activeSecret = crypto.randomBytes(24).toString('hex');
      activeThread = {
        id: `thr-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
        customerName,
        customerEmail,
        customerPhone,
        status: 'Open',
        updatedAt: nowIso,
        secretHash: crypto.createHash('sha256').update(activeSecret).digest('hex'),
        messages: [customerMsg],
      };
      threads.unshift(activeThread);
    } else {
      activeThread.customerName = customerName || activeThread.customerName;
      if (customerEmail) activeThread.customerEmail = customerEmail;
      if (customerPhone) activeThread.customerPhone = customerPhone;
      activeThread.status = 'Open';
      activeThread.updatedAt = nowIso;
      activeThread.messages = [...activeThread.messages, customerMsg].slice(-80);
    }

    const saveThreads = () => {
      const fresh = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
      const freshThreads = Array.isArray(fresh.supportThreads)
        ? (fresh.supportThreads as StoredSupportThread[])
        : [];
      const others = freshThreads.filter((t) => t.id !== activeThread!.id);
      writeJsonFile(STORE_FILE, {
        ...fresh,
        supportThreads: [activeThread!, ...others].slice(0, 150),
      });
    };

    saveThreads();

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        threadId: activeThread.id,
        threadSecret: activeSecret,
        thread: stripThreadSecret(activeThread),
        aiError:
          'Your message was sent to the ZKBS Support Team. Automated AI replies are unavailable right now because the Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const catalogText =
      typeof body?.catalogSummary === 'string' && body.catalogSummary.trim()
        ? body.catalogSummary.trim().slice(0, 1500)
        : '';
    const recentHistory = activeThread.messages
      .slice(-8)
      .map((m) => `${m.sender === 'customer' ? 'Customer' : m.sender === 'owner' ? 'Owner' : 'AI Support'}: ${m.text}`)
      .join('\n');

    const systemInstruction = [
      'You are the friendly customer support AI helpline for ZKBS Smart Shop US, an Amazon US affiliate storefront serving shoppers across all 50 US states (USD pricing, US customary units).',
      'Keep replies concise (2-4 short sentences), warm, clear, and helpful.',
      'Help shoppers find products, understand Amazon US Prime shipping/returns, explain how to copy promo codes and welcome vouchers, or escalate to the store owner (let them know their message is already visible in the owner support inbox for a direct human follow-up).',
      'Never redirect customers to WhatsApp or ask for passwords/payment card details. Reply in the same language the customer uses (English or Bengali).',
      catalogText ? `Current storefront catalog summary:\n${catalogText}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Conversation so far:\n${recentHistory}\n\nRespond to the customer's latest message.`,
        system_instruction: systemInstruction,
        store: false,
      });

      const aiText = (interaction.output_text ?? '').trim();
      if (!aiText) {
        throw new Error('Empty AI response received.');
      }

      const aiMsg: StoredSupportMessage = {
        id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        sender: 'ai',
        text: aiText,
        timestamp: new Date().toISOString(),
      };
      activeThread.messages = [...activeThread.messages, aiMsg].slice(-80);
      activeThread.updatedAt = aiMsg.timestamp;
      saveThreads();

      res.json({
        threadId: activeThread.id,
        threadSecret: activeSecret,
        thread: stripThreadSecret(activeThread),
        aiReply: aiMsg,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unable to reach AI helpline service.';
      res.status(502).json({
        threadId: activeThread.id,
        threadSecret: activeSecret,
        thread: stripThreadSecret(activeThread),
        aiError: `Your message is saved for our live support team. AI reply failed: ${errMsg}`,
      });
    }
  });

  app.get('/api/chat/thread/:threadId', (req, res) => {
    const threadId = req.params.threadId;
    const reqSecret = String(req.headers['x-thread-token'] ?? '').trim();
    if (!threadId || !reqSecret) {
      res.status(401).json({ error: 'Thread token required.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const threads = Array.isArray(stored.supportThreads)
      ? (stored.supportThreads as StoredSupportThread[])
      : [];
    const thread = threads.find((t) => t.id === threadId);
    if (!thread || !thread.secretHash) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const providedHash = crypto.createHash('sha256').update(reqSecret).digest('hex');
    if (!safeEqualStrings(providedHash, thread.secretHash)) {
      res.status(403).json({ error: 'Invalid thread token.' });
      return;
    }
    res.json({ thread: stripThreadSecret(thread) });
  });

  app.get('/api/live/events', (req, res) => {
    const roomId = typeof req.query.roomId === 'string' ? req.query.roomId.trim() : null;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    liveClients.set(res, { roomId: roomId || null });
    res.write(`event: live:presence\ndata: ${JSON.stringify({ counts: getPresenceCounts() })}\n\n`);
    broadcastLiveEvent('live:presence', { counts: getPresenceCounts() });

    const pingTimer = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(pingTimer);
        liveClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(pingTimer);
      liveClients.delete(res);
      broadcastLiveEvent('live:presence', { counts: getPresenceCounts() });
    });
  });

  app.get('/api/live/state', (_req, res) => {
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    res.json({
      rooms: slice.rooms.map(stripRoomSecret),
      gifts: slice.gifts,
      coinPackages: slice.coinPackages,
      subscriptionPlans: slice.subscriptionPlans,
      liveSettings: slice.liveSettings,
      presence: getPresenceCounts(),
    });
  });

  app.post('/api/live/wallet', (req, res) => {
    const body = req.body as { walletId?: unknown; walletSecret?: unknown } | null;
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const reqWalletId = typeof body?.walletId === 'string' ? body.walletId.trim() : '';
    const reqSecret = typeof body?.walletSecret === 'string' ? body.walletSecret.trim() : '';

    if (reqWalletId && reqSecret) {
      const existing = slice.wallets.find((w) => w.walletId === reqWalletId);
      if (existing) {
        const providedHash = crypto.createHash('sha256').update(reqSecret).digest('hex');
        if (safeEqualStrings(providedHash, existing.secretHash)) {
          res.json({ wallet: stripWalletSecret(existing), walletSecret: reqSecret });
          return;
        }
      }
    }

    const walletId = `w-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const walletSecret = crypto.randomBytes(20).toString('hex');
    const wallet: StoredLiveWallet = {
      walletId,
      secretHash: crypto.createHash('sha256').update(walletSecret).digest('hex'),
      coinBalance: 100,
      subscriptionTier: 'none',
      totalCoinsSpent: 0,
    };

    writeJsonFile(STORE_FILE, {
      ...stored,
      liveWallets: [wallet, ...slice.wallets].slice(0, 500),
    });
    res.status(201).json({ wallet: stripWalletSecret(wallet), walletSecret });
  });

  app.post('/api/live/wallet/topup', (req, res) => {
    const body = req.body as {
      walletId?: unknown;
      packageId?: unknown;
      planId?: unknown;
    } | null;
    const walletId = typeof body?.walletId === 'string' ? body.walletId.trim() : '';
    const walletSecret = String(req.headers['x-wallet-token'] ?? '').trim();
    if (!walletId || !walletSecret) {
      res.status(401).json({ error: 'Wallet token required.' });
      return;
    }

    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const wallet = slice.wallets.find((w) => w.walletId === walletId);
    if (!wallet) {
      res.status(404).json({ error: 'Wallet not found.' });
      return;
    }
    const providedHash = crypto.createHash('sha256').update(walletSecret).digest('hex');
    if (!safeEqualStrings(providedHash, wallet.secretHash)) {
      res.status(403).json({ error: 'Invalid wallet token.' });
      return;
    }

    if (typeof body?.packageId === 'string' && body.packageId.trim()) {
      const pkg = slice.coinPackages.find((p) => p.id === body.packageId);
      if (!pkg) {
        res.status(404).json({ error: 'Coin package not found.' });
        return;
      }
      wallet.coinBalance += pkg.coins;
    } else if (typeof body?.planId === 'string' && body.planId.trim()) {
      const plan = slice.subscriptionPlans.find((p) => p.id === body.planId);
      if (!plan) {
        res.status(404).json({ error: 'Subscription plan not found.' });
        return;
      }
      wallet.subscriptionTier = plan.id;
      wallet.subscriptionName = plan.name;
      wallet.coinBalance += plan.monthlyCoins;
    } else {
      res.status(400).json({ error: 'Choose a coin package or subscription plan.' });
      return;
    }

    writeJsonFile(STORE_FILE, {
      ...stored,
      liveWallets: slice.wallets,
    });
    res.json({ ok: true, wallet: stripWalletSecret(wallet) });
  });

  app.post('/api/live/rooms', (req, res) => {
    const body = req.body as {
      hostName?: unknown;
      hostHandle?: unknown;
      title?: unknown;
      description?: unknown;
      coverImage?: unknown;
      pinnedProductId?: unknown;
    } | null;

    const hostName = typeof body?.hostName === 'string' ? body.hostName.trim().slice(0, 80) : '';
    const hostHandle =
      typeof body?.hostHandle === 'string'
        ? body.hostHandle.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32)
        : '';
    const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const description =
      typeof body?.description === 'string' ? body.description.trim().slice(0, 320) : '';
    const pinnedProductId =
      typeof body?.pinnedProductId === 'string' ? body.pinnedProductId.trim().slice(0, 64) : '';
    const coverImage =
      typeof body?.coverImage === 'string' && body.coverImage.trim()
        ? body.coverImage.trim().slice(0, 300)
        : '/src/assets/images/hero_workspace_editorial_1798210548366.jpg';

    if (!hostName || hostHandle.length < 2 || title.length < 5 || !pinnedProductId) {
      res.status(400).json({ error: 'Complete creator name, handle, stream title, and product.' });
      return;
    }

    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const hostToken = crypto.randomBytes(20).toString('hex');
    const newRoom: StoredLiveRoom = {
      id: `room-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`,
      hostName,
      hostHandle,
      title,
      description:
        description || `Live Amazon US shopping session hosted by ${hostName} (@${hostHandle}).`,
      coverImage: coverImage.startsWith('/src/') || isSafeExternalUrl(coverImage)
        ? coverImage
        : '/src/assets/images/hero_workspace_editorial_1798210548366.jpg',
      status: 'live',
      pinnedProductId,
      likes: 0,
      viewerCount: 0,
      totalCoinsReceived: 0,
      startedAt: new Date().toISOString(),
      hostTokenHash: crypto.createHash('sha256').update(hostToken).digest('hex'),
      comments: [
        {
          id: `c-${Date.now()}`,
          senderName: hostName,
          text: `Hey everyone! We are live with our pinned product pick. Ask anything in chat!`,
          isVip: true,
          vipBadge: 'HOST',
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const nextRooms = [newRoom, ...slice.rooms].slice(0, 50);
    writeJsonFile(STORE_FILE, {
      ...stored,
      liveRooms: nextRooms,
    });
    const publicRoom = stripRoomSecret(newRoom);
    broadcastLiveEvent('live:room_created', { room: publicRoom });
    res.status(201).json({ ok: true, room: publicRoom, hostToken });
  });

  app.patch('/api/live/rooms/:roomId/pin', (req, res) => {
    const roomId = req.params.roomId;
    const body = req.body as { productId?: unknown } | null;
    const productId = typeof body?.productId === 'string' ? body.productId.trim().slice(0, 64) : '';
    if (!productId) {
      res.status(400).json({ error: 'Select a valid product ID.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const room = slice.rooms.find((r) => r.id === roomId);
    if (!room) {
      res.status(404).json({ error: 'Live room not found.' });
      return;
    }
    if (!verifyHostOrAdmin(req, room)) {
      res.status(403).json({ error: 'Only the host or store owner can change the pinned product.' });
      return;
    }
    room.pinnedProductId = productId;
    writeJsonFile(STORE_FILE, { ...stored, liveRooms: slice.rooms });
    const publicRoom = stripRoomSecret(room);
    broadcastLiveEvent('live:room_updated', { room: publicRoom });
    res.json({ ok: true, room: publicRoom });
  });

  app.post('/api/live/rooms/:roomId/end', (req, res) => {
    const roomId = req.params.roomId;
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const room = slice.rooms.find((r) => r.id === roomId);
    if (!room) {
      res.status(404).json({ error: 'Live room not found.' });
      return;
    }
    if (!verifyHostOrAdmin(req, room)) {
      res.status(403).json({ error: 'Only the host or store owner can end this live stream.' });
      return;
    }
    room.status = 'ended';
    writeJsonFile(STORE_FILE, { ...stored, liveRooms: slice.rooms });
    const publicRoom = stripRoomSecret(room);
    broadcastLiveEvent('live:room_ended', { roomId: room.id, room: publicRoom });
    res.json({ ok: true, room: publicRoom });
  });

  app.post('/api/live/rooms/:roomId/like', (req, res) => {
    const roomId = req.params.roomId;
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const room = slice.rooms.find((r) => r.id === roomId);
    if (!room) {
      res.status(404).json({ error: 'Live room not found.' });
      return;
    }
    room.likes += 1;
    writeJsonFile(STORE_FILE, { ...stored, liveRooms: slice.rooms });
    broadcastLiveEvent('live:like', { roomId: room.id, likes: room.likes });
    res.json({ ok: true, likes: room.likes });
  });

  app.post('/api/live/rooms/:roomId/comment', (req, res) => {
    const roomId = req.params.roomId;
    const body = req.body as {
      senderName?: unknown;
      text?: unknown;
      walletId?: unknown;
    } | null;
    const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 320) : '';
    const senderName =
      typeof body?.senderName === 'string' && body.senderName.trim()
        ? body.senderName.trim().slice(0, 60)
        : 'US Shopper';
    if (!text) {
      res.status(400).json({ error: 'Write a comment before sending.' });
      return;
    }

    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const room = slice.rooms.find((r) => r.id === roomId);
    if (!room) {
      res.status(404).json({ error: 'Live room not found.' });
      return;
    }

    let vipBadge: string | undefined;
    const walletId = typeof body?.walletId === 'string' ? body.walletId.trim() : '';
    const walletSecret = String(req.headers['x-wallet-token'] ?? '').trim();
    if (walletId && walletSecret) {
      const wallet = slice.wallets.find((w) => w.walletId === walletId);
      if (wallet) {
        const providedHash = crypto.createHash('sha256').update(walletSecret).digest('hex');
        if (safeEqualStrings(providedHash, wallet.secretHash)) {
          if (wallet.subscriptionTier === 'vip') vipBadge = 'VIP';
          else if (wallet.subscriptionTier === 'supporter') vipBadge = 'SUPPORTER';
        }
      }
    }

    const comment: StoredLiveComment = {
      id: `lc-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      senderName,
      text,
      isVip: Boolean(vipBadge),
      vipBadge,
      timestamp: new Date().toISOString(),
    };
    room.comments = [...room.comments, comment].slice(-120);
    writeJsonFile(STORE_FILE, { ...stored, liveRooms: slice.rooms });
    broadcastLiveEvent('live:comment', { roomId: room.id, comment });
    res.status(201).json({ ok: true, comment });
  });

  app.post('/api/live/rooms/:roomId/gift', (req, res) => {
    const roomId = req.params.roomId;
    const body = req.body as {
      walletId?: unknown;
      giftId?: unknown;
      senderName?: unknown;
    } | null;
    const walletId = typeof body?.walletId === 'string' ? body.walletId.trim() : '';
    const giftId = typeof body?.giftId === 'string' ? body.giftId.trim() : '';
    const senderName =
      typeof body?.senderName === 'string' && body.senderName.trim()
        ? body.senderName.trim().slice(0, 60)
        : 'US Shopper';
    const walletSecret = String(req.headers['x-wallet-token'] ?? '').trim();

    if (!walletId || !walletSecret || !giftId) {
      res.status(400).json({ error: 'Wallet session and gift selection required.' });
      return;
    }

    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const room = slice.rooms.find((r) => r.id === roomId);
    if (!room || room.status !== 'live') {
      res.status(404).json({ error: 'Active live stream not found.' });
      return;
    }
    const gift = slice.gifts.find((g) => g.id === giftId && g.active);
    if (!gift) {
      res.status(404).json({ error: 'Selected gift is unavailable.' });
      return;
    }
    const wallet = slice.wallets.find((w) => w.walletId === walletId);
    if (!wallet) {
      res.status(404).json({ error: 'Wallet not found.' });
      return;
    }
    const providedHash = crypto.createHash('sha256').update(walletSecret).digest('hex');
    if (!safeEqualStrings(providedHash, wallet.secretHash)) {
      res.status(403).json({ error: 'Invalid wallet token.' });
      return;
    }
    if (wallet.coinBalance < gift.coinCost) {
      res.status(402).json({
        error: `Not enough coins. ${gift.name} costs ${gift.coinCost} coins (balance: ${wallet.coinBalance}).`,
      });
      return;
    }

    wallet.coinBalance -= gift.coinCost;
    wallet.totalCoinsSpent += gift.coinCost;
    room.totalCoinsReceived += gift.coinCost;

    const vipBadge =
      wallet.subscriptionTier === 'vip'
        ? 'VIP'
        : wallet.subscriptionTier === 'supporter'
          ? 'SUPPORTER'
          : undefined;
    const comment: StoredLiveComment = {
      id: `lg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      senderName,
      text: `Sent ${gift.name}`,
      isVip: Boolean(vipBadge),
      vipBadge,
      giftEmoji: gift.emoji,
      giftName: gift.name,
      giftCoins: gift.coinCost,
      timestamp: new Date().toISOString(),
    };
    room.comments = [...room.comments, comment].slice(-120);

    writeJsonFile(STORE_FILE, {
      ...stored,
      liveRooms: slice.rooms,
      liveWallets: slice.wallets,
    });

    const publicRoom = stripRoomSecret(room);
    broadcastLiveEvent('live:gift', {
      roomId: room.id,
      comment,
      totalCoinsReceived: room.totalCoinsReceived,
      gift,
    });
    res.json({
      ok: true,
      wallet: stripWalletSecret(wallet),
      room: publicRoom,
      comment,
    });
  });

  app.put('/api/live/admin/config', requireAdmin, (req, res) => {
    const body = req.body as {
      gifts?: unknown;
      coinPackages?: unknown;
      subscriptionPlans?: unknown;
      liveSettings?: unknown;
    } | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid live configuration.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const next: Record<string, unknown> = { ...stored };
    if (Array.isArray(body.gifts)) next.liveGifts = body.gifts;
    if (Array.isArray(body.coinPackages)) next.coinPackages = body.coinPackages;
    if (Array.isArray(body.subscriptionPlans)) next.subscriptionPlans = body.subscriptionPlans;
    if (body.liveSettings && typeof body.liveSettings === 'object') {
      next.liveSettings = body.liveSettings;
    }
    writeJsonFile(STORE_FILE, next);
    const slice = readLiveSlice(next);
    broadcastLiveEvent('live:config_updated', {
      gifts: slice.gifts,
      coinPackages: slice.coinPackages,
      subscriptionPlans: slice.subscriptionPlans,
      liveSettings: slice.liveSettings,
    });
    res.json({ ok: true });
  });

  app.delete('/api/live/admin/rooms/:roomId', requireAdmin, (req, res) => {
    const roomId = req.params.roomId;
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const slice = readLiveSlice(stored);
    const nextRooms = slice.rooms.filter((r) => r.id !== roomId);
    writeJsonFile(STORE_FILE, { ...stored, liveRooms: nextRooms });
    broadcastLiveEvent('live:room_ended', { roomId });
    res.json({ ok: true });
  });

  app.get('/api/admin/status', (req, res) => {
    const envOverride = Boolean(getEnvPasscode());
    const stored = getStoredAuth();
    const token = extractBearerToken(req);
    res.json({
      configured: envOverride || Boolean(stored),
      envOverride,
      authenticated: isTokenValid(token),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (getEnvPasscode() || getStoredAuth()) {
      res.status(409).json({ error: 'Owner password is already configured.' });
      return;
    }
    const body = req.body as { password?: unknown } | null;
    const password = typeof body?.password === 'string' ? body.password.trim() : '';
    if (password.length < 8) {
      res.status(400).json({ error: 'Choose a password with at least 8 characters.' });
      return;
    }
    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPassword(password, saltHex);
    writeJsonFile(AUTH_FILE, {
      saltHex,
      hashHex,
      claimedAt: new Date().toISOString(),
    });
    const session = issueSession();
    res.status(201).json(session);
  });

  app.post('/api/admin/login', (req, res) => {
    const rate = checkRateLimit(req);
    if (!rate.allowed) {
      res
        .status(429)
        .json({ error: `Too many attempts. Try again in ${rate.retryAfterSec ?? 60}s.` });
      return;
    }
    if (!getEnvPasscode() && !getStoredAuth()) {
      res.status(400).json({ error: 'No owner password configured yet. Complete setup first.' });
      return;
    }
    const body = req.body as { password?: unknown } | null;
    const candidate = typeof body?.password === 'string' ? body.password.trim() : '';
    if (!candidate || !verifyPassword(candidate)) {
      res.status(401).json({ error: 'Incorrect owner password.' });
      return;
    }
    clearRateLimit(req);
    const session = issueSession();
    res.json(session);
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  app.get('/api/admin/store', requireAdmin, (_req, res) => {
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE);
    if (stored && Array.isArray(stored.supportThreads)) {
      res.json({
        data: {
          ...stored,
          supportThreads: (stored.supportThreads as StoredSupportThread[]).map(stripThreadSecret),
        },
      });
      return;
    }
    res.json({ data: stored });
  });

  app.put('/api/admin/store', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'Invalid store payload.' });
      return;
    }
    const allowedKeys = [
      'products',
      'deals',
      'videoReels',
      'partners',
      'siteContent',
      'settings',
      'amazonEntries',
      'clickEvents',
      'welcomeGiftCard',
      'vouchers',
    ];
    const current = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const next: Record<string, unknown> = { ...current };
    for (const key of allowedKeys) {
      if (key in body) {
        next[key] = body[key];
      }
    }
    writeJsonFile(STORE_FILE, next);
    res.json({ ok: true });
  });

  app.post('/api/admin/support/:threadId/reply', requireAdmin, (req, res) => {
    const threadId = req.params.threadId;
    const body = req.body as { text?: unknown } | null;
    const replyText = typeof body?.text === 'string' ? body.text.trim().slice(0, 1500) : '';
    if (!replyText) {
      res.status(400).json({ error: 'Write a reply message.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const threads = Array.isArray(stored.supportThreads)
      ? (stored.supportThreads as StoredSupportThread[])
      : [];
    const target = threads.find((t) => t.id === threadId);
    if (!target) {
      res.status(404).json({ error: 'Customer thread not found.' });
      return;
    }
    const ownerMsg: StoredSupportMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      sender: 'owner',
      text: replyText,
      timestamp: new Date().toISOString(),
    };
    target.messages = [...target.messages, ownerMsg].slice(-100);
    target.status = 'Replied';
    target.updatedAt = ownerMsg.timestamp;
    const others = threads.filter((t) => t.id !== threadId);
    writeJsonFile(STORE_FILE, {
      ...stored,
      supportThreads: [target, ...others],
    });
    res.json({ ok: true, thread: stripThreadSecret(target) });
  });

  app.patch('/api/admin/support/:threadId/status', requireAdmin, (req, res) => {
    const threadId = req.params.threadId;
    const body = req.body as { status?: unknown } | null;
    const status =
      body?.status === 'Open' || body?.status === 'Replied' || body?.status === 'Resolved'
        ? body.status
        : null;
    if (!status) {
      res.status(400).json({ error: 'Invalid thread status.' });
      return;
    }
    const stored = readJsonFile<Record<string, unknown>>(STORE_FILE) ?? {};
    const threads = Array.isArray(stored.supportThreads)
      ? (stored.supportThreads as StoredSupportThread[])
      : [];
    const target = threads.find((t) => t.id === threadId);
    if (!target) {
      res.status(404).json({ error: 'Customer thread not found.' });
      return;
    }
    target.status = status;
    target.updatedAt = new Date().toISOString();
    writeJsonFile(STORE_FILE, { ...stored, supportThreads: threads });
    res.json({ ok: true, thread: stripThreadSecret(target) });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZKBS Smart Shop US server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
