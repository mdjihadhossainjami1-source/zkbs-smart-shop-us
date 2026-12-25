/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Megaphone } from 'lucide-react';
import {
  BUYING_GUIDES,
  DEFAULT_MONETIZATION_SETTINGS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_WELCOME_GIFT_CARD,
  INITIAL_AMAZON_ENTRIES,
  INITIAL_PARTNERS,
  INITIAL_VIDEO_REELS,
  INITIAL_VOUCHERS,
  PARTNER_DEALS,
  PRODUCTS,
} from './data/catalog';
import {
  AffiliateClickEvent,
  AmazonEarningEntry,
  BuyingGuide,
  CartItem,
  CategoryId,
  CustomerProfile,
  DealFilterType,
  FeedTab,
  MerchantOffer,
  MonetizationSettings,
  PartnerDeal,
  PartnerProfile,
  Product,
  ReturnRequest,
  ShippingAddress,
  SiteContentConfig,
  SortOption,
  StoreOrder,
  SupportThread,
  SupportThreadStatus,
  VideoReel,
  ViewMode,
  VoucherItem,
  WelcomeGiftCardConfig,
} from './types';
import { parseBackupJson } from './utils/admin';
import { isAdminRoutePath } from './utils/adminAuth';
import { filterAndSortProducts, getLowestMerchantOffer } from './utils/catalog';
import { sortProductsByFeedTab } from './utils/marketplace';
import { sanitizePartnerHandle } from './utils/monetization';
import { AdminAuthGate } from './components/AdminAuthGate';
import { AdminPanel } from './components/AdminPanel';
import { AdsterraSlot } from './components/AdsterraSlot';
import { AffiliateHub } from './components/AffiliateHub';
import { CameraSearchModal } from './components/CameraSearchModal';
import { CartDrawer } from './components/CartDrawer';
import { CategoryIconRibbon } from './components/CategoryIconRibbon';
import { CompareSection } from './components/CompareSection';
import { AccountTab, CustomerAccountModal } from './components/CustomerAccountModal';
import { DealsSection } from './components/DealsSection';
import { DisclosureModal } from './components/DisclosureModal';
import { GuidesSection } from './components/GuidesSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HomeVideoStrip } from './components/HomeVideoStrip';
import { LiveShoppingView } from './components/LiveShoppingView';
import { NewsletterFooter } from './components/NewsletterFooter';
import { PostAdModal } from './components/PostAdModal';
import { FeaturedProductCard, ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { PromotionsServicesSection } from './components/PromotionsServicesSection';
import { SupportChatWidget } from './components/SupportChatWidget';
import { VideoFeedView } from './components/VideoFeedView';
import { WelcomeGiftCardBanner } from './components/WelcomeGiftCardBanner';

const STORAGE_SAVED_KEY = 'zkbs.savedIds.v1';
const STORAGE_CART_KEY = 'zkbs.cartItems.v1';
const STORAGE_ORDERS_KEY = 'zkbs.orders.v1';
const STORAGE_RETURNS_KEY = 'zkbs.returns.v1';
const STORAGE_ADDRESSES_KEY = 'zkbs.addresses.v1';
const STORAGE_RECENT_KEY = 'zkbs.recentlyChecked.v1';
const STORAGE_EMAIL_KEY = 'zkbs.newsletterEmail.v1';
const STORAGE_SETTINGS_KEY = 'zkbs.monetizationSettings.v1';
const STORAGE_CLICKS_KEY = 'zkbs.clickEvents.v1';
const STORAGE_ENTRIES_KEY = 'zkbs.amazonEntries.v1';
const STORAGE_PARTNERS_KEY = 'zkbs.partners.v1';
const STORAGE_VIDEOS_KEY = 'zkbs.videoReels.v1';
const STORAGE_PRODUCTS_KEY = 'zkbs.products.v1';
const STORAGE_DEALS_KEY = 'zkbs.deals.v1';
const STORAGE_SITE_CONTENT_KEY = 'zkbs.siteContent.v1';
const STORAGE_VIEWS_KEY = 'zkbs.sessionViews.v1';
const STORAGE_GIFT_CARD_KEY = 'zkbs.welcomeGiftCard.v1';
const STORAGE_VOUCHERS_KEY = 'zkbs.vouchers.v1';
const STORAGE_CUSTOMER_KEY = 'zkbs.customerProfile.v1';
const STORAGE_CHAT_SESSION_KEY = 'zkbs.supportSession.v1';
const DEFAULT_COMPARE_IDS = ['meridian-pro-anc', 'tactile-75-wireless', 'kono-burr-grinder'];

const DEFAULT_CUSTOMER_PROFILE: CustomerProfile = {
  id: 'guest',
  name: '',
  email: '',
  emailVerified: false,
  phone: '',
  phoneVerified: false,
  bio: '',
  gender: 'Prefer not to say',
  birthday: '',
  authMethod: 'email',
  settings: {
    emailDealAlerts: true,
    smsOrderAlerts: false,
    showGiftBanner: true,
    newsletterOptIn: false,
  },
  claimedVoucherCodes: [],
};

interface CheckedOfferRecord {
  productName: string;
  merchant: string;
  price: number;
  timestamp: string;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && isAdminRoutePath(window.location.pathname) ? 'admin' : 'shop'
  );
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminEnvOverride, setAdminEnvOverride] = useState(false);
  const [adminStatusLoading, setAdminStatusLoading] = useState(true);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminDataLoaded, setAdminDataLoaded] = useState(false);
  const [category, setCategory] = useState<CategoryId>('All');
  const [feedTab, setFeedTab] = useState<FeedTab>('for-you');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [dealFilter, setDealFilter] = useState<DealFilterType>('all');

  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_SAVED_KEY, [])
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readJsonStorage<CartItem[]>(STORAGE_CART_KEY, [])
  );
  const [orders, setOrders] = useState<StoreOrder[]>(() =>
    readJsonStorage<StoreOrder[]>(STORAGE_ORDERS_KEY, [])
  );
  const [returns, setReturns] = useState<ReturnRequest[]>(() =>
    readJsonStorage<ReturnRequest[]>(STORAGE_RETURNS_KEY, [])
  );
  const [addresses, setAddresses] = useState<ShippingAddress[]>(() =>
    readJsonStorage<ShippingAddress[]>(STORAGE_ADDRESSES_KEY, [])
  );
  const [comparedIds, setComparedIds] = useState<string[]>(DEFAULT_COMPARE_IDS);
  const [recentlyChecked, setRecentlyChecked] = useState<CheckedOfferRecord[]>(() =>
    readJsonStorage<CheckedOfferRecord[]>(STORAGE_RECENT_KEY, [])
  );
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_EMAIL_KEY);
    } catch {
      return null;
    }
  });

  const [settings, setSettings] = useState<MonetizationSettings>(() => {
    const stored = readJsonStorage<Partial<MonetizationSettings>>(
      STORAGE_SETTINGS_KEY,
      DEFAULT_MONETIZATION_SETTINGS
    );
    return {
      ...DEFAULT_MONETIZATION_SETTINGS,
      ...stored,
      showHomeFeed:
        typeof stored.showHomeFeed === 'boolean'
          ? stored.showHomeFeed
          : DEFAULT_MONETIZATION_SETTINGS.showHomeFeed,
      adSlots: {
        ...DEFAULT_MONETIZATION_SETTINGS.adSlots,
        ...(stored.adSlots ?? {}),
      },
    };
  });
  const [clickEvents, setClickEvents] = useState<AffiliateClickEvent[]>(() =>
    readJsonStorage<AffiliateClickEvent[]>(STORAGE_CLICKS_KEY, [])
  );
  const [amazonEntries, setAmazonEntries] = useState<AmazonEarningEntry[]>(() =>
    readJsonStorage<AmazonEarningEntry[]>(STORAGE_ENTRIES_KEY, INITIAL_AMAZON_ENTRIES)
  );
  const [partners, setPartners] = useState<PartnerProfile[]>(() =>
    readJsonStorage<PartnerProfile[]>(STORAGE_PARTNERS_KEY, INITIAL_PARTNERS)
  );
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readJsonStorage<Product[]>(STORAGE_PRODUCTS_KEY, PRODUCTS);
    return Array.isArray(stored) && stored.length > 0 ? stored : PRODUCTS;
  });
  const [deals, setDeals] = useState<PartnerDeal[]>(() => {
    const stored = readJsonStorage<PartnerDeal[]>(STORAGE_DEALS_KEY, PARTNER_DEALS);
    return Array.isArray(stored) ? stored : PARTNER_DEALS;
  });
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(() => {
    const stored = readJsonStorage<Partial<SiteContentConfig>>(
      STORAGE_SITE_CONTENT_KEY,
      DEFAULT_SITE_CONTENT
    );
    return { ...DEFAULT_SITE_CONTENT, ...stored };
  });
  const [videoReels, setVideoReels] = useState<VideoReel[]>(() =>
    readJsonStorage<VideoReel[]>(STORAGE_VIDEOS_KEY, INITIAL_VIDEO_REELS)
  );
  const [welcomeGiftCard, setWelcomeGiftCard] = useState<WelcomeGiftCardConfig>(() => ({
    ...DEFAULT_WELCOME_GIFT_CARD,
    ...readJsonStorage<Partial<WelcomeGiftCardConfig>>(
      STORAGE_GIFT_CARD_KEY,
      DEFAULT_WELCOME_GIFT_CARD
    ),
  }));
  const [vouchers, setVouchers] = useState<VoucherItem[]>(() => {
    const stored = readJsonStorage<VoucherItem[]>(STORAGE_VOUCHERS_KEY, INITIAL_VOUCHERS);
    return Array.isArray(stored) ? stored : INITIAL_VOUCHERS;
  });
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(() => {
    const stored = readJsonStorage<Partial<CustomerProfile>>(
      STORAGE_CUSTOMER_KEY,
      DEFAULT_CUSTOMER_PROFILE
    );
    return {
      ...DEFAULT_CUSTOMER_PROFILE,
      ...stored,
      settings: {
        ...DEFAULT_CUSTOMER_PROFILE.settings,
        ...(stored.settings ?? {}),
      },
      claimedVoucherCodes: Array.isArray(stored.claimedVoucherCodes)
        ? stored.claimedVoucherCodes
        : [],
    };
  });
  const [supportThreads, setSupportThreads] = useState<SupportThread[]>([]);
  const [chatSession, setChatSession] = useState<{
    threadId: string | null;
    threadSecret: string | null;
  }>(() =>
    readJsonStorage<{ threadId: string | null; threadSecret: string | null }>(
      STORAGE_CHAT_SESSION_KEY,
      { threadId: null, threadSecret: null }
    )
  );
  const [sessionViews, setSessionViews] = useState<number>(() => {
    const current = readJsonStorage<number>(STORAGE_VIEWS_KEY, 0);
    return current + 1;
  });

  const [activePartnerRef, setActivePartnerRef] = useState<string | null>(null);
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [handoffOffer, setHandoffOffer] = useState<MerchantOffer | null>(null);
  const [activeGuide, setActiveGuide] = useState<BuyingGuide | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoReel | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [postAdModalOpen, setPostAdModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountInitialTab, setAccountInitialTab] = useState<AccountTab>('profile');
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(isAdminRoutePath(window.location.pathname) ? 'admin' : 'shop');
    };
    window.addEventListener('popstate', handlePopState);

    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get('ref');
      if (refParam) {
        const clean = sanitizePartnerHandle(refParam);
        if (clean) {
          setActivePartnerRef(clean);
        }
      }
      const productParam = params.get('product');
      if (productParam) {
        const matched = products.find((p) => p.id === productParam);
        if (matched) {
          setInspectedProduct(matched);
        }
      }
      window.localStorage.setItem(STORAGE_VIEWS_KEY, JSON.stringify(sessionViews));
    } catch {
      // Ignore storage or URL parse issues
    }

    fetch('/api/storefront')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: Record<string, unknown> | null } | null) => {
        const data = payload?.data;
        if (!data) return;
        if (Array.isArray(data.products) && data.products.length > 0) {
          const remoteProducts = data.products as Product[];
          setProducts((prev) => {
            const remoteIds = new Set(remoteProducts.map((p) => p.id));
            const localAds = prev.filter((p) => p.isSellerAd && !remoteIds.has(p.id));
            return [...localAds, ...remoteProducts];
          });
        }
        if (Array.isArray(data.deals)) {
          setDeals(data.deals as PartnerDeal[]);
        }
        if (Array.isArray(data.videoReels)) {
          setVideoReels(data.videoReels as VideoReel[]);
        }
        if (data.siteContent && typeof data.siteContent === 'object') {
          setSiteContent((prev) => ({
            ...DEFAULT_SITE_CONTENT,
            ...prev,
            ...(data.siteContent as Partial<SiteContentConfig>),
          }));
        }
        if (data.welcomeGiftCard && typeof data.welcomeGiftCard === 'object') {
          setWelcomeGiftCard((prev) => ({
            ...DEFAULT_WELCOME_GIFT_CARD,
            ...prev,
            ...(data.welcomeGiftCard as Partial<WelcomeGiftCardConfig>),
          }));
        }
        if (Array.isArray(data.vouchers)) {
          setVouchers(data.vouchers as VoucherItem[]);
        }
        if (data.settings && typeof data.settings === 'object') {
          const s = data.settings as Partial<MonetizationSettings>;
          setSettings((prev) => ({
            ...DEFAULT_MONETIZATION_SETTINGS,
            ...prev,
            ...s,
            adSlots: {
              ...DEFAULT_MONETIZATION_SETTINGS.adSlots,
              ...prev.adSlots,
              ...(s.adSlots ?? {}),
            },
          }));
        }
      })
      .catch(() => {
        // Offline or static fallback uses default/local state
      });

    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeView !== 'admin') return;
    let active = true;
    setAdminStatusLoading(true);
    setAdminAuthError(null);
    fetch('/api/admin/status', {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
    })
      .then((res) => res.json())
      .then((status: { configured: boolean; envOverride: boolean; authenticated: boolean }) => {
        if (!active) return;
        setAdminConfigured(status.configured);
        setAdminEnvOverride(status.envOverride);
        if (!status.authenticated && adminToken) {
          setAdminToken(null);
        }
      })
      .catch(() => {
        if (active) setAdminAuthError('Unable to reach server authentication service.');
      })
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeView, adminToken]);

  useEffect(() => {
    if (!adminToken || activeView !== 'admin') return;
    let cancelled = false;
    fetch('/api/admin/store', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: Record<string, unknown> | null } | null) => {
        if (cancelled) return;
        const data = payload?.data;
        if (data) {
          if (Array.isArray(data.products) && data.products.length > 0) {
            setProducts(data.products as Product[]);
          }
          if (Array.isArray(data.deals)) {
            setDeals(data.deals as PartnerDeal[]);
          }
          if (Array.isArray(data.videoReels)) {
            setVideoReels(data.videoReels as VideoReel[]);
          }
          if (Array.isArray(data.partners)) {
            setPartners(data.partners as PartnerProfile[]);
          }
          if (Array.isArray(data.amazonEntries)) {
            setAmazonEntries(data.amazonEntries as AmazonEarningEntry[]);
          }
          if (Array.isArray(data.clickEvents)) {
            setClickEvents(data.clickEvents as AffiliateClickEvent[]);
          }
          if (data.welcomeGiftCard && typeof data.welcomeGiftCard === 'object') {
            setWelcomeGiftCard({
              ...DEFAULT_WELCOME_GIFT_CARD,
              ...(data.welcomeGiftCard as Partial<WelcomeGiftCardConfig>),
            });
          }
          if (Array.isArray(data.vouchers)) {
            setVouchers(data.vouchers as VoucherItem[]);
          }
          if (Array.isArray(data.supportThreads)) {
            setSupportThreads(data.supportThreads as SupportThread[]);
          }
          if (data.siteContent && typeof data.siteContent === 'object') {
            setSiteContent({
              ...DEFAULT_SITE_CONTENT,
              ...(data.siteContent as Partial<SiteContentConfig>),
            });
          }
          if (data.settings && typeof data.settings === 'object') {
            const s = data.settings as Partial<MonetizationSettings>;
            setSettings({
              ...DEFAULT_MONETIZATION_SETTINGS,
              ...s,
              adSlots: {
                ...DEFAULT_MONETIZATION_SETTINGS.adSlots,
                ...(s.adSlots ?? {}),
              },
            });
          }
        }
        setAdminDataLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setAdminDataLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [adminToken, activeView]);

  useEffect(() => {
    if (!adminToken || !adminDataLoaded) return;
    const timer = window.setTimeout(() => {
      fetch('/api/admin/store', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          products,
          deals,
          videoReels,
          partners,
          siteContent,
          settings,
          amazonEntries,
          clickEvents,
          welcomeGiftCard,
          vouchers,
        }),
      }).catch(() => {
        // Ignore transient offline errors
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    adminToken,
    adminDataLoaded,
    products,
    deals,
    videoReels,
    partners,
    siteContent,
    settings,
    amazonEntries,
    clickEvents,
    welcomeGiftCard,
    vouchers,
  ]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RETURNS_KEY, JSON.stringify(returns));
    } catch {
      // Ignore storage quota errors
    }
  }, [returns]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ADDRESSES_KEY, JSON.stringify(addresses));
    } catch {
      // Ignore storage quota errors
    }
  }, [addresses]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(recentlyChecked));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentlyChecked]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CLICKS_KEY, JSON.stringify(clickEvents));
    } catch {
      // Ignore storage quota errors
    }
  }, [clickEvents]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ENTRIES_KEY, JSON.stringify(amazonEntries));
    } catch {
      // Ignore storage quota errors
    }
  }, [amazonEntries]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PARTNERS_KEY, JSON.stringify(partners));
    } catch {
      // Ignore storage quota errors
    }
  }, [partners]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VIDEOS_KEY, JSON.stringify(videoReels));
    } catch {
      // Ignore storage quota errors
    }
  }, [videoReels]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PRODUCTS_KEY, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DEALS_KEY, JSON.stringify(deals));
    } catch {
      // Ignore storage quota errors
    }
  }, [deals]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SITE_CONTENT_KEY, JSON.stringify(siteContent));
    } catch {
      // Ignore storage quota errors
    }
  }, [siteContent]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_GIFT_CARD_KEY, JSON.stringify(welcomeGiftCard));
    } catch {
      // Ignore storage quota errors
    }
  }, [welcomeGiftCard]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VOUCHERS_KEY, JSON.stringify(vouchers));
    } catch {
      // Ignore storage quota errors
    }
  }, [vouchers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CUSTOMER_KEY, JSON.stringify(customerProfile));
    } catch {
      // Ignore storage quota errors
    }
  }, [customerProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CHAT_SESSION_KEY, JSON.stringify(chatSession));
    } catch {
      // Ignore storage quota errors
    }
  }, [chatSession]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const base = filterAndSortProducts(products, { query: searchQuery, category, sortBy });
    return sortBy === 'featured' ? sortProductsByFeedTab(base, feedTab) : base;
  }, [products, searchQuery, category, sortBy, feedTab]);

  const productCounts = useMemo(() => {
    const counts: Record<string, number> = { All: products.length };
    for (const item of products) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const showFeaturedSplit =
    category === 'All' &&
    sortBy === 'featured' &&
    feedTab === 'for-you' &&
    searchQuery.trim() === '' &&
    filteredProducts.length > 0 &&
    filteredProducts[0].featured;

  const leadProduct = showFeaturedSplit ? filteredProducts[0] : null;
  const gridProducts = showFeaturedSplit ? filteredProducts.slice(1) : filteredProducts;

  function showNotice(message: string) {
    setStatusNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setStatusNotice(null), 2600);
  }

  function handleSelectView(view: ViewMode, anchorId?: string) {
    setActiveView(view);
    if (view !== 'admin' && isAdminRoutePath(window.location.pathname)) {
      window.history.pushState({}, '', '/');
    }
    if (view === 'shop' && anchorId) {
      window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function handleAdminLogin(password: string): Promise<boolean> {
    setAdminAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAdminAuthError(data.error ?? 'Sign-in failed.');
        return false;
      }
      setAdminToken(data.token);
      setAdminConfigured(true);
      showNotice('Owner console unlocked.');
      return true;
    } catch {
      setAdminAuthError('Could not connect to server.');
      return false;
    }
  }

  async function handleAdminSetup(password: string): Promise<boolean> {
    setAdminAuthError(null);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAdminAuthError(data.error ?? 'Could not save owner password.');
        return false;
      }
      setAdminConfigured(true);
      setAdminToken(data.token);
      showNotice('Owner password saved and console locked to you.');
      return true;
    } catch {
      setAdminAuthError('Could not connect to server.');
      return false;
    }
  }

  async function handleAdminLogout() {
    if (adminToken) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAdminDataLoaded(false);
    showNotice('Owner console locked.');
  }

  function handleToggleSave(productId: string) {
    const product = products.find((item) => item.id === productId);
    setSavedIds((prev) => {
      const exists = prev.includes(productId);
      if (product) {
        showNotice(
          exists ? `Removed ${product.name} from saved picks.` : `Saved ${product.name}.`
        );
      }
      return exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
    });
  }

  function handleAddToCart(productId: string) {
    const product = products.find((item) => item.id === productId);
    setCartItems((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [{ productId, quantity: 1 }, ...prev];
    });
    if (product) {
      showNotice(`Added ${product.name} to cart.`);
    }
  }

  function handleUpdateCartQty(productId: string, delta: number) {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleRemoveCartItem(productId: string) {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  }

  function handleClearCart() {
    setCartItems([]);
    showNotice('Cleared shopping cart.');
  }

  function handleAddAddress(addr: ShippingAddress) {
    setAddresses((prev) => {
      const normalized = addr.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
      return [addr, ...normalized];
    });
    showNotice('Saved US shipping address.');
  }

  function handleSetDefaultAddress(id: string) {
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
    showNotice('Default shipping address updated.');
  }

  function handleDeleteAddress(id: string) {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showNotice('Removed shipping address.');
  }

  function handlePlaceOrder(order: StoreOrder, savedAddress?: ShippingAddress) {
    setOrders((prev) => [order, ...prev]);
    if (savedAddress) {
      setAddresses((prev) => {
        if (prev.some((a) => a.id === savedAddress.id)) return prev;
        const normalized = savedAddress.isDefault
          ? prev.map((a) => ({ ...a, isDefault: false }))
          : prev;
        return [savedAddress, ...normalized];
      });
    }
    setCartItems([]);
    setCartDrawerOpen(false);
    setAccountInitialTab('orders');
    setAccountModalOpen(true);
    showNotice(`Preview order ${order.id} placed.`);
  }

  function handleSubmitReturn(req: ReturnRequest) {
    setReturns((prev) => [req, ...prev]);
    setOrders((prev) =>
      prev.map((order) =>
        order.id === req.orderId ? { ...order, status: 'Return Requested' } : order
      )
    );
    showNotice(`${req.type} request submitted for ${req.orderId}.`);
  }

  function handleSubmitAd(product: Product) {
    setProducts((prev) => [product, ...prev]);
    setCategory('All');
    setSearchQuery('');
    setSortBy('featured');
    setFeedTab('latest');
    showNotice(`Published "${product.name}" to Latest feed.`);
    window.setTimeout(() => {
      document.getElementById('picks')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }

  function handleApplyCameraSearch(query: string, matchedCategory: CategoryId) {
    setSearchQuery(query);
    setCategory(matchedCategory);
    setSortBy('featured');
    setFeedTab('for-you');
    window.setTimeout(() => {
      document.getElementById('picks')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }

  function handleToggleCompare(productId: string) {
    setComparedIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        showNotice('Compare supports up to 3 items. Remove one to add another.');
        return prev;
      }
      return [...prev, productId];
    });
  }

  async function handleCopyText(value: string, noticeLabel?: string) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      }
    } catch {
      // Clipboard API may be blocked in restricted contexts; still confirm visually
    }
    setCopiedCode(value);
    showNotice(noticeLabel ?? `Code ${value} ready to paste at checkout.`);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedCode(null), 2200);
  }

  function handleInspectProduct(product: Product) {
    setInspectedProduct(product);
    setHandoffOffer(null);
  }

  function handleInspectProductById(productId: string) {
    const found = products.find((item) => item.id === productId);
    if (found) {
      handleInspectProduct(found);
    }
  }

  function handleStartHandoff(product: Product, offer: MerchantOffer) {
    setHandoffOffer(offer);

    const clickRecord: AffiliateClickEvent = {
      id: `click-${Date.now()}`,
      productId: product.id,
      productName: product.name,
      merchant: offer.merchant,
      isAmazon: Boolean(offer.isAmazon),
      price: offer.price,
      amazonRatePct: product.amazonRatePct,
      partnerRef: activePartnerRef ?? undefined,
      timestamp: new Date().toISOString(),
    };
    setClickEvents((prev) => [clickRecord, ...prev].slice(0, 200));

    if (activePartnerRef) {
      setPartners((prev) =>
        prev.map((partner) =>
          partner.handle === activePartnerRef
            ? { ...partner, clicks: partner.clicks + 1 }
            : partner
        )
      );
    }

    setRecentlyChecked((prev) => {
      const next: CheckedOfferRecord = {
        productName: product.name,
        merchant: offer.merchant,
        price: offer.price,
        timestamp: clickRecord.timestamp,
      };
      const deduped = prev.filter(
        (entry) => !(entry.productName === next.productName && entry.merchant === next.merchant)
      );
      return [next, ...deduped].slice(0, 6);
    });

    fetch('/api/public/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        productName: product.name,
        merchant: offer.merchant,
        isAmazon: Boolean(offer.isAmazon),
        price: offer.price,
        amazonRatePct: product.amazonRatePct,
        partnerRef: activePartnerRef ?? undefined,
      }),
    }).catch(() => {});

    if (offer.isAmazon) {
      showNotice(`Opening Amazon US for ${product.name}.`);
    }
  }

  function handleRegisterPartner(partner: PartnerProfile) {
    setPartners((prev) => [partner, ...prev]);
    fetch('/api/public/partner-apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partner),
    }).catch(() => {});
    showNotice(`Partner handle "${partner.handle}" is now active.`);
  }

  function handleAddAmazonEntry(entry: AmazonEarningEntry) {
    setAmazonEntries((prev) => [entry, ...prev]);
    showNotice(`Logged $${entry.commissionUsd.toFixed(2)} Amazon US commission report.`);
  }

  function handleRemoveAmazonEntry(entryId: string) {
    setAmazonEntries((prev) => prev.filter((item) => item.id !== entryId));
  }

  function handleAddVideo(video: VideoReel) {
    setVideoReels((prev) => [video, ...prev]);
    fetch('/api/public/video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(video),
    }).catch(() => {});
    showNotice(`Connected video "${video.title}" to the feed.`);
  }

  function handleDeleteVideo(videoId: string) {
    setVideoReels((prev) => prev.filter((video) => video.id !== videoId));
    if (activeVideo?.id === videoId) {
      setActiveVideo(null);
    }
    showNotice('Removed video from feed.');
  }

  function handleToggleHomeFeed(enabled: boolean) {
    setSettings((prev) => ({ ...prev, showHomeFeed: enabled }));
    showNotice(enabled ? 'Home video strip enabled.' : 'Home video strip hidden.');
  }

  function handlePlayFromHome(video: VideoReel) {
    setActiveVideo(video);
    setActiveView('feed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSaveProduct(product: Product, isEdit: boolean) {
    setProducts((prev) => {
      const updated = isEdit
        ? prev.map((item) => (item.id === product.id ? product : item))
        : [product, ...prev];
      if (product.featured) {
        return updated.map((item) =>
          item.id === product.id ? item : { ...item, featured: false }
        );
      }
      return updated;
    });
    showNotice(isEdit ? `Updated ${product.name}.` : `Added ${product.name} to storefront.`);
  }

  function handleDeleteProduct(productId: string) {
    const removed = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((item) => item.id !== productId));
    setSavedIds((prev) => prev.filter((id) => id !== productId));
    setComparedIds((prev) => prev.filter((id) => id !== productId));
    if (inspectedProduct?.id === productId) setInspectedProduct(null);
    if (removed) showNotice(`Deleted ${removed.name}.`);
  }

  function handleSaveDeal(deal: PartnerDeal, isEdit: boolean) {
    setDeals((prev) =>
      isEdit ? prev.map((d) => (d.id === deal.id ? deal : d)) : [deal, ...prev]
    );
    showNotice(isEdit ? `Updated deal ${deal.code}.` : `Published promo code ${deal.code}.`);
  }

  function handleDeleteDeal(dealId: string) {
    setDeals((prev) => prev.filter((d) => d.id !== dealId));
    showNotice('Deleted promo deal.');
  }

  function handleUpdatePartnerStatus(partnerId: string, status: PartnerProfile['status']) {
    setPartners((prev) => prev.map((p) => (p.id === partnerId ? { ...p, status } : p)));
    showNotice(`Partner status updated to ${status}.`);
  }

  function handleRemovePartner(partnerId: string) {
    setPartners((prev) => prev.filter((p) => p.id !== partnerId));
    showNotice('Removed partner from directory.');
  }

  function handleExportBackup() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      siteContent,
      settings,
      products,
      deals,
      videos: videoReels,
      partners,
      amazonEntries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zkbs-smart-shop-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('Exported store backup JSON.');
  }

  function handleImportBackup(rawJson: string): { valid: boolean; error?: string } {
    const parsed = parseBackupJson(rawJson);
    if (!parsed.valid || !parsed.data) {
      return { valid: false, error: parsed.error };
    }
    const { data } = parsed;
    if (Array.isArray(data.products) && data.products.length > 0) {
      setProducts(data.products as Product[]);
    }
    if (Array.isArray(data.deals)) {
      setDeals(data.deals as PartnerDeal[]);
    }
    if (Array.isArray(data.videos)) {
      setVideoReels(data.videos as VideoReel[]);
    }
    if (Array.isArray(data.partners)) {
      setPartners(data.partners as PartnerProfile[]);
    }
    if (data.siteContent) {
      setSiteContent({ ...DEFAULT_SITE_CONTENT, ...data.siteContent });
    }
    if (data.settings) {
      setSettings((prev) => ({
        ...DEFAULT_MONETIZATION_SETTINGS,
        ...prev,
        ...(data.settings as Partial<MonetizationSettings>),
      }));
    }
    showNotice('Restored store backup successfully.');
    return { valid: true };
  }

  function handleResetDefaults() {
    setProducts(PRODUCTS);
    setDeals(PARTNER_DEALS);
    setVideoReels(INITIAL_VIDEO_REELS);
    setPartners(INITIAL_PARTNERS);
    setAmazonEntries(INITIAL_AMAZON_ENTRIES);
    setSiteContent(DEFAULT_SITE_CONTENT);
    setSettings(DEFAULT_MONETIZATION_SETTINGS);
    setWelcomeGiftCard(DEFAULT_WELCOME_GIFT_CARD);
    setVouchers(INITIAL_VOUCHERS);
    setComparedIds(DEFAULT_COMPARE_IDS);
    showNotice('Restored default catalog and site settings.');
  }

  function handleCopyAndClaimVoucher(code: string) {
    setCustomerProfile((prev) => {
      if (prev.claimedVoucherCodes.includes(code)) return prev;
      return {
        ...prev,
        claimedVoucherCodes: [code, ...prev.claimedVoucherCodes],
      };
    });
    void handleCopyText(code, `Voucher ${code} claimed and copied.`);
  }

  function handleOpenAccount(tab: AccountTab = 'profile') {
    setAccountInitialTab(tab);
    setAccountModalOpen(true);
  }

  function handleSignOutCustomer() {
    setCustomerProfile(DEFAULT_CUSTOMER_PROFILE);
    setAccountModalOpen(false);
    showNotice('Signed out of local customer profile.');
  }

  function handleRefreshSupportThreads() {
    if (!adminToken) return;
    fetch('/api/admin/store', {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { supportThreads?: SupportThread[] } | null } | null) => {
        if (Array.isArray(payload?.data?.supportThreads)) {
          setSupportThreads(payload.data.supportThreads);
          showNotice('Support inbox refreshed.');
        }
      })
      .catch(() => {
        showNotice('Could not refresh support inbox.');
      });
  }

  async function handleReplySupportThread(threadId: string, text: string): Promise<boolean> {
    if (!adminToken) return false;
    try {
      const res = await fetch(`/api/admin/support/${encodeURIComponent(threadId)}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as { thread?: SupportThread; error?: string };
      if (!res.ok || !data.thread) {
        showNotice(data.error ?? 'Could not send reply.');
        return false;
      }
      setSupportThreads((prev) => [
        data.thread!,
        ...prev.filter((t) => t.id !== data.thread!.id),
      ]);
      showNotice('Reply sent to customer chat.');
      return true;
    } catch {
      showNotice('Network error while sending reply.');
      return false;
    }
  }

  async function handleUpdateSupportStatus(threadId: string, status: SupportThreadStatus) {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/support/${encodeURIComponent(threadId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { thread?: SupportThread };
      if (res.ok && data.thread) {
        setSupportThreads((prev) =>
          prev.map((t) => (t.id === data.thread!.id ? data.thread! : t))
        );
        showNotice(`Thread marked ${status}.`);
      }
    } catch {
      showNotice('Could not update thread status.');
    }
  }

  function handleLogVideoAmazonClick(product: Product, creatorHandle: string) {
    const lowest = getLowestMerchantOffer(product);
    const cleanRef = sanitizePartnerHandle(creatorHandle) || activePartnerRef || undefined;
    const clickRecord: AffiliateClickEvent = {
      id: `click-video-${Date.now()}`,
      productId: product.id,
      productName: product.name,
      merchant: 'Amazon US',
      isAmazon: true,
      price: lowest.price,
      amazonRatePct: product.amazonRatePct,
      partnerRef: cleanRef,
      timestamp: new Date().toISOString(),
    };
    setClickEvents((prev) => [clickRecord, ...prev].slice(0, 200));

    if (cleanRef) {
      setPartners((prev) =>
        prev.map((partner) =>
          partner.handle === cleanRef ? { ...partner, clicks: partner.clicks + 1 } : partner
        )
      );
    }
    showNotice(`Logged Amazon US video click for ${product.name}.`);
  }

  function handleSubscribe(email: string) {
    setSubscribedEmail(email);
    try {
      window.localStorage.setItem(STORAGE_EMAIL_KEY, email);
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleClearFilters() {
    setCategory('All');
    setSearchQuery('');
    setSortBy('featured');
    setFeedTab('for-you');
  }

  const hasActiveFilters =
    category !== 'All' || searchQuery.trim() !== '' || sortBy !== 'featured' || feedTab !== 'for-you';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <Header
        brandName={siteContent.brandName}
        activeView={activeView}
        cartCount={cartCount}
        customerFirstName={customerProfile.name.trim().split(' ')[0] || undefined}
        onSelectView={handleSelectView}
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenAccount={() => handleOpenAccount('profile')}
      />

      <main className="flex-1">
        {activeView === 'shop' && (
          <>
            <Hero
              siteContent={siteContent}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenCameraSearch={() => setCameraModalOpen(true)}
              onOpenDisclosure={() => setDisclosureOpen(true)}
            />

            <CategoryIconRibbon
              activeCategory={category}
              productCounts={productCounts}
              onSelectCategory={setCategory}
            />

            <AdsterraSlot
              slot={settings.adSlots.heroLeaderboard}
              showPlaceholders={settings.showAdPlaceholders}
            />

            {customerProfile.settings.showGiftBanner && (
              <WelcomeGiftCardBanner
                config={welcomeGiftCard}
                copiedCode={copiedCode}
                claimedCodes={customerProfile.claimedVoucherCodes}
                onCopyAndClaim={handleCopyAndClaimVoucher}
                onOpenVouchers={() => handleOpenAccount('vouchers')}
              />
            )}

            <section id="picks" className="scroll-mt-16 max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                <div className="max-w-xl">
                  <p className="text-sm text-[var(--color-ink-muted)] mb-2">
                    Amazon US curated catalog
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[var(--color-ink)] mb-3">
                    Current top picks
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
                    Prime-eligible gear worth buying once—complete with ASIN verification,
                    merchant price checks, and referral sharing.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="sort-select" className="text-xs text-[var(--color-ink-muted)]">
                    Sort by
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-10 px-3 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-accent)] cursor-pointer"
                  >
                    <option value="featured">Featured picks</option>
                    <option value="price-asc">Lowest price</option>
                    <option value="savings-desc">Biggest savings</option>
                    <option value="rating-desc">Highest rated</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-[var(--color-hairline)]">
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="tablist"
                    aria-label="Feed discovery tabs"
                    className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--color-surface-muted)]"
                  >
                    {(
                      [
                        { id: 'for-you', label: 'For You' },
                        { id: 'latest', label: 'Latest' },
                        { id: 'top-rated', label: 'Top Rated' },
                      ] as Array<{ id: FeedTab; label: string }>
                    ).map((tab) => {
                      const active = feedTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setFeedTab(tab.id);
                            if (sortBy !== 'featured') setSortBy('featured');
                          }}
                          className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                              : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPostAdModalOpen(true)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-accent)] rounded-md bg-[var(--color-surface)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Megaphone className="w-4 h-4 text-[var(--color-accent)]" />
                    Post Ad
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-ink-muted)] tabular-nums">
                  {category !== 'All' && (
                    <span className="text-[var(--color-ink)] font-medium">
                      {category}
                    </span>
                  )}
                  <span data-testid="picks-count">
                    Showing {filteredProducts.length} of {products.length}{' '}
                    {products.length === 1 ? 'pick' : 'picks'}
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="text-[var(--color-accent)] font-medium hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="py-16 px-6 text-center border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                  <h3 className="font-display text-2xl font-medium text-[var(--color-ink)] mb-2">
                    No tested picks match &ldquo;{searchQuery}&rdquo;
                  </h3>
                  <p className="text-sm text-[var(--color-ink-secondary)] mb-6 max-w-md mx-auto">
                    Try searching by product type such as headphones, keyboard, grinder, pack, or
                    lamp—or clear filters to view the full lineup.
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                  >
                    Show All Picks
                  </button>
                </div>
              ) : (
                <div className="space-y-8">
                  {leadProduct && (
                    <FeaturedProductCard
                      product={leadProduct}
                      isSaved={savedIds.includes(leadProduct.id)}
                      isCompared={comparedIds.includes(leadProduct.id)}
                      onInspect={handleInspectProduct}
                      onAddToCart={handleAddToCart}
                      onToggleSave={handleToggleSave}
                      onToggleCompare={handleToggleCompare}
                    />
                  )}

                  {gridProducts.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {gridProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          isSaved={savedIds.includes(product.id)}
                          isCompared={comparedIds.includes(product.id)}
                          onInspect={handleInspectProduct}
                          onAddToCart={handleAddToCart}
                          onToggleSave={handleToggleSave}
                          onToggleCompare={handleToggleCompare}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {settings.showHomeFeed && (
              <HomeVideoStrip
                videos={videoReels}
                products={products}
                onPlayVideo={handlePlayFromHome}
                onOpenFullFeed={() => handleSelectView('feed')}
                onShopProduct={handleInspectProduct}
              />
            )}

            <CompareSection
              allProducts={products}
              comparedIds={comparedIds}
              copiedCode={copiedCode}
              onToggleCompare={handleToggleCompare}
              onResetCompare={() => setComparedIds(DEFAULT_COMPARE_IDS)}
              onInspect={handleInspectProduct}
              onCopyCode={(code) => handleCopyText(code)}
            />

            <AdsterraSlot
              slot={settings.adSlots.midCatalogNative}
              showPlaceholders={settings.showAdPlaceholders}
            />

            <GuidesSection
              guides={BUYING_GUIDES}
              activeGuide={activeGuide}
              allProducts={products}
              onOpenGuide={setActiveGuide}
              onCloseGuide={() => setActiveGuide(null)}
              onInspectProduct={handleInspectProduct}
            />

            <DealsSection
              deals={deals}
              filterType={dealFilter}
              copiedCode={copiedCode}
              onFilterChange={setDealFilter}
              onCopyCode={(code) => handleCopyText(code)}
              onInspectProductId={handleInspectProductById}
            />

            <PromotionsServicesSection
              vouchers={vouchers}
              copiedCode={copiedCode}
              onCopyAndClaim={handleCopyAndClaimVoucher}
              onOpenCameraSearch={() => setCameraModalOpen(true)}
              onOpenPostAd={() => setPostAdModalOpen(true)}
              onSelectView={handleSelectView}
              onOpenAccountReturns={() => handleOpenAccount('returns')}
            />

            <AdsterraSlot
              slot={settings.adSlots.footerRectangle}
              showPlaceholders={settings.showAdPlaceholders}
            />
          </>
        )}

        {activeView === 'live' && (
          <LiveShoppingView
            products={products}
            customerName={customerProfile.name || undefined}
            copiedCode={copiedCode}
            onCopyText={handleCopyText}
            onInspectProduct={handleInspectProduct}
            onBackToShop={() => handleSelectView('shop')}
            onShowNotice={showNotice}
          />
        )}

        {activeView === 'feed' && (
          <VideoFeedView
            videos={videoReels}
            products={products}
            settings={settings}
            savedIds={savedIds}
            copiedCode={copiedCode}
            activeVideo={activeVideo}
            onPlayVideo={setActiveVideo}
            onAddVideo={handleAddVideo}
            onDeleteVideo={handleDeleteVideo}
            onToggleSave={handleToggleSave}
            onInspectProduct={handleInspectProduct}
            onLogVideoAmazonClick={handleLogVideoAmazonClick}
            onCopyText={handleCopyText}
            onToggleHomeFeed={handleToggleHomeFeed}
            onBackToShop={() => handleSelectView('shop')}
          />
        )}

        {activeView === 'affiliates' && (
          <AffiliateHub
            products={products}
            partners={partners}
            settings={settings}
            copiedCode={copiedCode}
            onCopyText={handleCopyText}
            onRegisterPartner={handleRegisterPartner}
            onBackToShop={() => handleSelectView('shop')}
          />
        )}

        {activeView === 'admin' &&
          (!adminToken ? (
            <AdminAuthGate
              configured={adminConfigured}
              envOverride={adminEnvOverride}
              loading={adminStatusLoading}
              errorMessage={adminAuthError}
              onLogin={handleAdminLogin}
              onSetup={handleAdminSetup}
              onBackToStore={() => handleSelectView('shop')}
            />
          ) : (
            <AdminPanel
              products={products}
              deals={deals}
              videos={videoReels}
              partners={partners}
              siteContent={siteContent}
              settings={settings}
              clickEvents={clickEvents}
              amazonEntries={amazonEntries}
              sessionViews={sessionViews}
              welcomeGiftCard={welcomeGiftCard}
              vouchers={vouchers}
              supportThreads={supportThreads}
              adminToken={adminToken}
              onShowNotice={showNotice}
              copiedCode={copiedCode}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onSaveDeal={handleSaveDeal}
              onDeleteDeal={handleDeleteDeal}
              onDeleteVideo={handleDeleteVideo}
              onUpdatePartnerStatus={handleUpdatePartnerStatus}
              onRemovePartner={handleRemovePartner}
              onUpdateSiteContent={setSiteContent}
              onUpdateSettings={setSettings}
              onUpdateWelcomeGiftCard={setWelcomeGiftCard}
              onAddVoucher={(voucher) => {
                setVouchers((prev) => [voucher, ...prev]);
                showNotice(`Added voucher ${voucher.code}.`);
              }}
              onToggleVoucher={(id) => {
                setVouchers((prev) =>
                  prev.map((v) => (v.id === id ? { ...v, active: !v.active } : v))
                );
              }}
              onDeleteVoucher={(id) => {
                setVouchers((prev) => prev.filter((v) => v.id !== id));
                showNotice('Removed voucher.');
              }}
              onRefreshSupport={handleRefreshSupportThreads}
              onReplySupportThread={handleReplySupportThread}
              onUpdateSupportStatus={handleUpdateSupportStatus}
              onAddAmazonEntry={handleAddAmazonEntry}
              onRemoveAmazonEntry={handleRemoveAmazonEntry}
              onCopyText={handleCopyText}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetDefaults={handleResetDefaults}
              onLogout={handleAdminLogout}
              onOpenFeed={() => handleSelectView('feed')}
              onBackToShop={() => handleSelectView('shop')}
            />
          ))}
      </main>

      <NewsletterFooter
        siteContent={siteContent}
        subscribedEmail={subscribedEmail}
        onSubscribe={handleSubscribe}
        onOpenDisclosure={() => setDisclosureOpen(true)}
        onSelectView={handleSelectView}
      />

      <ProductDetailModal
        product={inspectedProduct}
        amazonTrackingTag={settings.amazonTrackingTag}
        activePartnerRef={activePartnerRef}
        isSaved={inspectedProduct ? savedIds.includes(inspectedProduct.id) : false}
        isCompared={inspectedProduct ? comparedIds.includes(inspectedProduct.id) : false}
        copiedCode={copiedCode}
        selectedHandoffOffer={handoffOffer}
        onClose={() => {
          setInspectedProduct(null);
          setHandoffOffer(null);
        }}
        onAddToCart={handleAddToCart}
        onToggleSave={handleToggleSave}
        onToggleCompare={handleToggleCompare}
        onCopyCode={(code) => handleCopyText(code)}
        onStartHandoff={handleStartHandoff}
        onClearHandoff={() => setHandoffOffer(null)}
      />

      <CartDrawer
        open={cartDrawerOpen}
        cartItems={cartItems}
        products={products}
        vouchers={vouchers}
        addresses={addresses}
        defaultName={customerProfile.name || undefined}
        defaultPhone={customerProfile.phone || undefined}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onPlaceOrder={handlePlaceOrder}
        onInspectProduct={handleInspectProduct}
      />

      <CameraSearchModal
        open={cameraModalOpen}
        products={products}
        onClose={() => setCameraModalOpen(false)}
        onApplySearch={handleApplyCameraSearch}
        onInspectProduct={handleInspectProduct}
      />

      <PostAdModal
        open={postAdModalOpen}
        defaultSellerName={customerProfile.name || ''}
        onClose={() => setPostAdModalOpen(false)}
        onSubmitAd={handleSubmitAd}
      />

      <CustomerAccountModal
        open={accountModalOpen}
        initialTab={accountInitialTab}
        profile={customerProfile}
        vouchers={vouchers}
        orders={orders}
        returns={returns}
        addresses={addresses}
        copiedCode={copiedCode}
        onClose={() => setAccountModalOpen(false)}
        onSaveProfile={(next) => {
          setCustomerProfile(next);
          showNotice('Profile updated.');
        }}
        onCopyAndClaimVoucher={handleCopyAndClaimVoucher}
        onAddAddress={handleAddAddress}
        onSetDefaultAddress={handleSetDefaultAddress}
        onDeleteAddress={handleDeleteAddress}
        onSubmitReturn={handleSubmitReturn}
        onSignOut={handleSignOutCustomer}
      />

      {activeView !== 'admin' &&
        activeView !== 'live' &&
        !cartDrawerOpen &&
        !cameraModalOpen &&
        !postAdModalOpen &&
        !accountModalOpen &&
        !inspectedProduct &&
        !disclosureOpen && (
          <SupportChatWidget
            brandName={siteContent.brandName}
            products={products}
            customerProfile={customerProfile}
            threadId={chatSession.threadId}
            threadSecret={chatSession.threadSecret}
            onPersistThreadSession={(threadId, threadSecret) =>
              setChatSession({ threadId, threadSecret })
            }
          />
        )}

      <DisclosureModal open={disclosureOpen} onClose={() => setDisclosureOpen(false)} />

      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-sm font-medium text-white bg-[var(--color-ink)] rounded-md shadow-lg whitespace-nowrap"
        >
          {statusNotice}
        </div>
      )}
    </div>
  );
}
