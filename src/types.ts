export type CategoryId =
  | 'All'
  | 'Cars'
  | 'Motorcycles'
  | 'Helmets'
  | 'Moto Parts'
  | 'Phones'
  | 'Computers & PC'
  | 'Gaming Setup'
  | 'Cameras'
  | 'Furniture & Beds'
  | 'Home & Kettles'
  | "Men's Fashion"
  | "Women's Fashion"
  | 'Audio'
  | 'Coffee & Kitchen'
  | 'Desk & Tech'
  | 'Carry & Travel';

export type SortOption = 'featured' | 'price-asc' | 'savings-desc' | 'rating-desc';

export type FeedTab = 'for-you' | 'latest' | 'top-rated';

export type DealFilterType = 'all' | 'percent' | 'shipping' | 'bundle';

export type ViewMode = 'shop' | 'live' | 'feed' | 'affiliates' | 'admin';

export type AdminTab =
  | 'overview'
  | 'products'
  | 'deals'
  | 'vouchers'
  | 'live'
  | 'videos'
  | 'partners'
  | 'support'
  | 'earnings'
  | 'site';

export interface SiteContentConfig {
  brandName: string;
  heroKicker: string;
  heroHeadline: string;
  heroSubtitle: string;
  footerHeadline: string;
  footerSubtitle: string;
  disclosureShort: string;
}

export interface MerchantOffer {
  id: string;
  merchant: string;
  isAmazon?: boolean;
  price: number;
  originalPrice: number;
  shipping: string;
  inStock: boolean;
  promoCode?: string;
  promoNote?: string;
  affiliateUrl: string;
  verifiedDate: string;
}

export interface Product {
  id: string;
  asin: string;
  amazonCategory: string;
  amazonRatePct: number;
  primeEligible: boolean;
  name: string;
  brand: string;
  category: Exclude<CategoryId, 'All'>;
  tagline: string;
  verdictLabel: string;
  summary: string;
  image: string;
  imageAlt: string;
  rating: number;
  reviewCount: number;
  testedHours: number;
  testedDate: string;
  bestFor: string;
  keySpec: string;
  warranty: string;
  weight: string;
  featured: boolean;
  pros: string[];
  tradeoffs: string[];
  specs: Array<{ label: string; value: string }>;
  offers: MerchantOffer[];
  isSellerAd?: boolean;
  sellerName?: string;
  postedDate?: string;
  tags?: string[];
}

export interface PartnerDeal {
  id: string;
  productId: string;
  merchant: string;
  brand: string;
  title: string;
  description: string;
  code: string;
  discountType: Exclude<DealFilterType, 'all'>;
  discountLabel: string;
  minSpend: string;
  verifiedDate: string;
  expiresNote: string;
  affiliateUrl: string;
}

export interface BuyingGuide {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  readTime: string;
  updatedDate: string;
  summary: string;
  checklist: string[];
  paragraphs: string[];
  relatedProductIds: string[];
}

export interface FilterState {
  query: string;
  category: CategoryId;
  sortBy: SortOption;
}

export interface ShortlistTotals {
  count: number;
  totalCurrentPrice: number;
  totalOriginalPrice: number;
  totalSavings: number;
  averageSavingsPercent: number;
}

export type AdSlotId = 'heroLeaderboard' | 'midCatalogNative' | 'footerRectangle';

export interface AdsterraSlotConfig {
  id: AdSlotId;
  label: string;
  format: string;
  enabled: boolean;
  zoneId: string;
  placementNote: string;
}

export interface MonetizationSettings {
  amazonTrackingTag: string;
  partnerSharePct: number;
  estimatedConversionPct: number;
  adsterraPublisherId: string;
  adsterraCpmUsd: number;
  showAdPlaceholders: boolean;
  showHomeFeed: boolean;
  adSlots: Record<AdSlotId, AdsterraSlotConfig>;
}

export interface AffiliateClickEvent {
  id: string;
  productId: string;
  productName: string;
  merchant: string;
  isAmazon: boolean;
  price: number;
  amazonRatePct: number;
  partnerRef?: string;
  timestamp: string;
}

export interface AmazonEarningEntry {
  id: string;
  date: string;
  category: string;
  orders: number;
  commissionUsd: number;
  note: string;
}

export interface PartnerProfile {
  id: string;
  name: string;
  email: string;
  handle: string;
  channel: 'YouTube' | 'TikTok / Reels' | 'Blog / SEO' | 'Newsletter' | 'Social Community';
  joinedDate: string;
  clicks: number;
  status: 'Approved' | 'Active' | 'Paused';
}

export interface VideoReel {
  id: string;
  title: string;
  summary: string;
  creatorName: string;
  creatorHandle: string;
  platform: 'YouTube' | 'Vimeo' | 'Direct MP4' | 'Studio Preview';
  videoUrl: string;
  duration: string;
  thumbnail: string;
  thumbnailAlt: string;
  productId: string;
  category: Exclude<CategoryId, 'All'>;
  postedDate: string;
  views: number;
  isUserAdded?: boolean;
}

export interface WelcomeGiftCardConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  amountLabel: string;
  code: string;
  minSpend: string;
  expiresAtIso: string;
  buttonLabel: string;
}

export interface VoucherItem {
  id: string;
  code: string;
  title: string;
  discountLabel: string;
  minSpend: string;
  expiresAtIso: string;
  active: boolean;
}

export type CustomerGender = 'Prefer not to say' | 'Female' | 'Male' | 'Non-binary';

export interface CustomerSettings {
  emailDealAlerts: boolean;
  smsOrderAlerts: boolean;
  showGiftBanner: boolean;
  newsletterOptIn: boolean;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  phoneVerified: boolean;
  bio: string;
  gender: CustomerGender;
  birthday: string;
  authMethod: 'email' | 'google';
  settings: CustomerSettings;
  claimedVoucherCodes: string[];
}

export interface SupportMessage {
  id: string;
  sender: 'customer' | 'ai' | 'owner';
  text: string;
  timestamp: string;
}

export type SupportThreadStatus = 'Open' | 'Replied' | 'Resolved';

export interface SupportThread {
  id: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  status: SupportThreadStatus;
  updatedAt: string;
  messages: SupportMessage[];
}

export interface LiveGiftItem {
  id: string;
  name: string;
  emoji: string;
  coinCost: number;
  active: boolean;
}

export interface CoinPackage {
  id: string;
  label: string;
  coins: number;
  priceUsd: number;
  bonusLabel?: string;
  popular?: boolean;
}

export interface SubscriptionPlan {
  id: 'supporter' | 'vip';
  name: string;
  monthlyPriceUsd: number;
  monthlyCoins: number;
  badgeLabel: string;
  perks: string[];
}

export interface LiveComment {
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

export interface LiveRoom {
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
  comments: LiveComment[];
}

export interface LiveWallet {
  walletId: string;
  walletSecret?: string;
  coinBalance: number;
  subscriptionTier: 'none' | 'supporter' | 'vip';
  subscriptionName?: string;
  totalCoinsSpent: number;
}

export interface LiveSettings {
  platformGiftSharePct: number;
  allowGuestGoLive: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface ShippingAddress {
  id: string;
  label: string;
  fullName: string;
  street: string;
  apt?: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  isDefault: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  merchant: string;
  priceUsd: number;
  quantity: number;
}

export interface StoreOrder {
  id: string;
  placedAt: string;
  status: 'Confirmed — Preparing Shipment' | 'Shipped' | 'Delivered' | 'Return Requested';
  trackingNumber: string;
  paymentMethod: 'Card Preview' | 'Cash on Delivery';
  promoCode?: string;
  discountUsd: number;
  shippingUsd: number;
  totalUsd: number;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  type: 'Refund' | 'Exchange';
  reason: string;
  note: string;
  status: 'Requested — Pending Review' | 'Approved' | 'Completed';
  createdAt: string;
}



