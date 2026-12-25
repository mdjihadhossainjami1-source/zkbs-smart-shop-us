import { ChangeEvent, useRef, useState } from 'react';
import {
  ArrowLeft,
  DollarSign,
  Download,
  Film,
  Gift,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  AdminTab,
  AffiliateClickEvent,
  AmazonEarningEntry,
  MonetizationSettings,
  PartnerDeal,
  PartnerProfile,
  Product,
  SiteContentConfig,
  SupportThread,
  SupportThreadStatus,
  VideoReel,
  VoucherItem,
  WelcomeGiftCardConfig,
} from '../types';
import { formatCurrency, getLowestMerchantOffer } from '../utils/catalog';
import { sumAmazonEntries } from '../utils/monetization';
import { AdminDealForm } from './AdminDealForm';
import { AdminLivePanel } from './AdminLivePanel';
import { AdminProductForm } from './AdminProductForm';
import { AdminSupportInbox } from './AdminSupportInbox';
import { AdminVouchersPanel } from './AdminVouchersPanel';
import { EarningsDashboard } from './EarningsDashboard';
import { ResilientImage } from './ResilientImage';

interface AdminPanelProps {
  products: Product[];
  deals: PartnerDeal[];
  videos: VideoReel[];
  partners: PartnerProfile[];
  siteContent: SiteContentConfig;
  settings: MonetizationSettings;
  clickEvents: AffiliateClickEvent[];
  amazonEntries: AmazonEarningEntry[];
  sessionViews: number;
  welcomeGiftCard: WelcomeGiftCardConfig;
  vouchers: VoucherItem[];
  supportThreads: SupportThread[];
  adminToken: string;
  onShowNotice: (message: string) => void;
  copiedCode: string | null;
  onSaveProduct: (product: Product, isEdit: boolean) => void;
  onDeleteProduct: (productId: string) => void;
  onSaveDeal: (deal: PartnerDeal, isEdit: boolean) => void;
  onDeleteDeal: (dealId: string) => void;
  onDeleteVideo: (videoId: string) => void;
  onUpdatePartnerStatus: (partnerId: string, status: PartnerProfile['status']) => void;
  onRemovePartner: (partnerId: string) => void;
  onUpdateSiteContent: (next: SiteContentConfig) => void;
  onUpdateSettings: (next: MonetizationSettings) => void;
  onUpdateWelcomeGiftCard: (next: WelcomeGiftCardConfig) => void;
  onAddVoucher: (voucher: VoucherItem) => void;
  onToggleVoucher: (id: string) => void;
  onDeleteVoucher: (id: string) => void;
  onRefreshSupport: () => void;
  onReplySupportThread: (threadId: string, text: string) => Promise<boolean>;
  onUpdateSupportStatus: (threadId: string, status: SupportThreadStatus) => Promise<void>;
  onAddAmazonEntry: (entry: AmazonEarningEntry) => void;
  onRemoveAmazonEntry: (id: string) => void;
  onCopyText: (value: string, label: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => { valid: boolean; error?: string };
  onResetDefaults: () => void;
  onLogout?: () => void;
  onOpenFeed: () => void;
  onBackToShop: () => void;
}

const ADMIN_TABS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'deals', label: 'Deals & Codes', icon: Tag },
  { id: 'vouchers', label: 'Vouchers & Gifts', icon: Gift },
  { id: 'live', label: 'Live & Gifts', icon: Radio },
  { id: 'videos', label: 'Video Feed', icon: Film },
  { id: 'partners', label: 'Partners', icon: Users },
  { id: 'support', label: 'Support Inbox', icon: MessageCircle },
  { id: 'earnings', label: 'Earnings & Ads', icon: DollarSign },
  { id: 'site', label: 'Site Content', icon: SlidersHorizontal },
];

export function AdminPanel({
  products,
  deals,
  videos,
  partners,
  siteContent,
  settings,
  clickEvents,
  amazonEntries,
  sessionViews,
  welcomeGiftCard,
  vouchers,
  supportThreads,
  adminToken,
  onShowNotice,
  copiedCode,
  onSaveProduct,
  onDeleteProduct,
  onSaveDeal,
  onDeleteDeal,
  onDeleteVideo,
  onUpdatePartnerStatus,
  onRemovePartner,
  onUpdateSiteContent,
  onUpdateSettings,
  onUpdateWelcomeGiftCard,
  onAddVoucher,
  onToggleVoucher,
  onDeleteVoucher,
  onRefreshSupport,
  onReplySupportThread,
  onUpdateSupportStatus,
  onAddAmazonEntry,
  onRemoveAmazonEntry,
  onCopyText,
  onExportBackup,
  onImportBackup,
  onResetDefaults,
  onLogout,
  onOpenFeed,
  onBackToShop,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);

  const [dealFormOpen, setDealFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<PartnerDeal | null>(null);
  const [confirmDeleteDealId, setConfirmDeleteDealId] = useState<string | null>(null);

  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const amazonSummary = sumAmazonEntries(amazonEntries);

  function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportBackup(content);
      setImportError(result.valid ? null : result.error ?? 'Could not import backup.');
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 mb-8 border-b border-[var(--color-hairline)]">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Customer Storefront
          </button>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Private owner workspace · Synced to your server
          </p>
          <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.75rem)] leading-[1.1] tracking-[-0.02em] font-medium text-[var(--color-ink)]">
            {siteContent.brandName} — Admin Panel
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] hover:border-[var(--color-ink)] rounded-md whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('products');
              setEditingProduct(null);
              setProductFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Product
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-sm font-medium text-[var(--color-ink-secondary)] border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] hover:text-[var(--color-ink)] rounded-md whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Lock
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 lg:sticky lg:top-24">
          <nav
            aria-label="Admin sections"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 lg:p-2 lg:border lg:border-[var(--color-hairline)] lg:rounded-lg lg:bg-[var(--color-surface)]"
          >
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer text-left ${
                    active
                      ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                      : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-canvas)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{tab.label}</span>
                  {tab.id === 'support' &&
                    supportThreads.filter((t) => t.status === 'Open').length > 0 && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 tabular-nums">
                        {supportThreads.filter((t) => t.status === 'Open').length}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9 min-w-0 space-y-8">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 tabular-nums">
                <div className="p-5 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                  <p className="text-xs text-[var(--color-ink-muted)] mb-1">Products Live</p>
                  <p className="font-display text-3xl font-medium text-[var(--color-ink)]">
                    {products.length}
                  </p>
                </div>
                <div className="p-5 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                  <p className="text-xs text-[var(--color-ink-muted)] mb-1">Active Deals</p>
                  <p className="font-display text-3xl font-medium text-[var(--color-ink)]">
                    {deals.length}
                  </p>
                </div>
                <div className="p-5 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                  <p className="text-xs text-[var(--color-ink-muted)] mb-1">Connected Videos</p>
                  <p className="font-display text-3xl font-medium text-[var(--color-ink)]">
                    {videos.length}
                  </p>
                </div>
                <div className="p-5 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                  <p className="text-xs text-[var(--color-ink-muted)] mb-1">Amazon Logged</p>
                  <p className="font-display text-3xl font-medium text-[var(--color-accent)]">
                    ${amazonSummary.totalCommissionUsd.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="p-6 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] space-y-4">
                  <h2 className="font-display text-xl font-medium text-[var(--color-ink)]">
                    Quick storefront toggles
                  </h2>
                  <div className="space-y-3">
                    <label className="flex items-center justify-between gap-4 py-2 border-b border-[var(--color-hairline)] cursor-pointer">
                      <span>
                        <span className="block text-sm font-medium text-[var(--color-ink)]">
                          Home page video strip
                        </span>
                        <span className="block text-xs text-[var(--color-ink-muted)]">
                          Shows 3 shoppable review clips right on the main Shop page.
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={settings.showHomeFeed}
                        onChange={(e) =>
                          onUpdateSettings({ ...settings, showHomeFeed: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--color-accent)] shrink-0"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
                      <span>
                        <span className="block text-sm font-medium text-[var(--color-ink)]">
                          Adsterra ad preview banners
                        </span>
                        <span className="block text-xs text-[var(--color-ink-muted)]">
                          Displays labeled banner zones between storefront sections.
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={settings.showAdPlaceholders}
                        onChange={(e) =>
                          onUpdateSettings({ ...settings, showAdPlaceholders: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--color-accent)] shrink-0"
                      />
                    </label>
                  </div>
                </section>

                <section className="p-6 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] space-y-4">
                  <h2 className="font-display text-xl font-medium text-[var(--color-ink)]">
                    Quick actions
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('products');
                        setEditingProduct(null);
                        setProductFormOpen(true);
                      }}
                      className="px-3.5 py-2.5 text-sm font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md cursor-pointer text-left"
                    >
                      + Add new product
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('deals');
                        setEditingDeal(null);
                        setDealFormOpen(true);
                      }}
                      className="px-3.5 py-2.5 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md cursor-pointer text-left"
                    >
                      + Add promo code
                    </button>
                    <button
                      type="button"
                      onClick={onOpenFeed}
                      className="px-3.5 py-2.5 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md cursor-pointer text-left"
                    >
                      Open Video Connector
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('site')}
                      className="px-3.5 py-2.5 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md cursor-pointer text-left"
                    >
                      Edit hero &amp; branding
                    </button>
                  </div>
                </section>
              </div>

              <section className="p-6 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] space-y-4">
                <div>
                  <h2 className="font-display text-xl font-medium text-[var(--color-ink)]">
                    Backup, restore &amp; browser storage
                  </h2>
                  <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
                    All edits save instantly in this browser. Export a JSON backup anytime to move
                    your catalog or restore previous settings.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:border-[var(--color-ink)] cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    Export JSON Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:border-[var(--color-ink)] cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    Import Backup
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="sr-only"
                  />

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-700 border border-red-200 bg-red-50/50 rounded-md hover:bg-red-50 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      Reset Defaults
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-red-300 bg-red-50 text-xs">
                      <span className="text-red-800 font-medium">Restore default demo catalog?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetDefaults();
                          setConfirmReset(false);
                        }}
                        className="px-2.5 py-1 bg-red-700 text-white rounded font-medium cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2 py-1 text-[var(--color-ink-secondary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
                {importError && (
                  <p role="alert" className="text-xs text-red-700">
                    {importError}
                  </p>
                )}
              </section>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                  Amazon US product catalog ({products.length})
                </h2>
                <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
                  Add new products, update pricing or ASINs, or delete listings. Changes apply
                  immediately across Shop, Compare, Video Feed, and Affiliate Hub.
                </p>
              </div>

              {productFormOpen && (
                <AdminProductForm
                  existingProduct={editingProduct}
                  amazonTrackingTag={settings.amazonTrackingTag}
                  onSave={(prod, isEdit) => {
                    onSaveProduct(prod, isEdit);
                    setProductFormOpen(false);
                    setEditingProduct(null);
                  }}
                  onCancel={() => {
                    setProductFormOpen(false);
                    setEditingProduct(null);
                  }}
                />
              )}

              <div className="overflow-x-auto border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                <table className="w-full min-w-[660px] text-left text-sm border-collapse">
                  <thead className="border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] text-xs text-[var(--color-ink-muted)]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Product</th>
                      <th className="py-3 px-4 font-medium">Category</th>
                      <th className="py-3 px-4 font-medium">ASIN</th>
                      <th className="py-3 px-4 font-medium text-right">Price</th>
                      <th className="py-3 px-4 font-medium text-right">Rate</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-hairline)] tabular-nums">
                    {products.map((product) => {
                      const lowest = getLowestMerchantOffer(product);
                      const isConfirming = confirmDeleteProductId === product.id;
                      return (
                        <tr key={product.id}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <ResilientImage
                                src={product.image}
                                alt={product.imageAlt}
                                fallbackTitle={product.name}
                                className="w-12 h-9 rounded object-cover border border-[var(--color-hairline)] shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-[var(--color-ink)] truncate">
                                  {product.name}
                                </p>
                                <p className="text-xs text-[var(--color-ink-muted)]">
                                  {product.brand}
                                  {product.featured ? ' · Featured' : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[var(--color-ink-secondary)] whitespace-nowrap">
                            {product.category}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[var(--color-ink-muted)]">
                            {product.asin}
                          </td>
                          <td className="py-3 px-4 text-right font-medium">
                            {formatCurrency(lowest.price)}
                          </td>
                          <td className="py-3 px-4 text-right text-[var(--color-accent)] font-medium">
                            {product.amazonRatePct}%
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {isConfirming ? (
                              <span className="inline-flex items-center gap-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteProduct(product.id);
                                    setConfirmDeleteProductId(null);
                                  }}
                                  className="px-2 py-1 rounded bg-red-700 text-white font-medium cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProductId(null)}
                                  className="px-2 py-1 text-[var(--color-ink-secondary)] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProduct(product);
                                    setProductFormOpen(true);
                                  }}
                                  aria-label={`Edit ${product.name}`}
                                  className="p-1.5 rounded text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-canvas)] cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProductId(product.id)}
                                  aria-label={`Delete ${product.name}`}
                                  className="p-1.5 rounded text-[var(--color-ink-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'deals' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                    Promo codes &amp; active deals ({deals.length})
                  </h2>
                  <p className="text-sm text-[var(--color-ink-secondary)]">
                    Keep coupon codes fresh for US shoppers.
                  </p>
                </div>
                {!dealFormOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDeal(null);
                      setDealFormOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add Deal
                  </button>
                )}
              </div>

              {dealFormOpen && (
                <AdminDealForm
                  products={products}
                  existingDeal={editingDeal}
                  amazonTrackingTag={settings.amazonTrackingTag}
                  onSave={(deal, isEdit) => {
                    onSaveDeal(deal, isEdit);
                    setDealFormOpen(false);
                    setEditingDeal(null);
                  }}
                  onCancel={() => {
                    setDealFormOpen(false);
                    setEditingDeal(null);
                  }}
                />
              )}

              <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                {deals.map((deal) => {
                  const isConfirming = confirmDeleteDealId === deal.id;
                  return (
                    <div
                      key={deal.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs text-[var(--color-ink-muted)]">
                          {deal.merchant} · {deal.discountLabel} · {deal.expiresNote}
                        </p>
                        <p className="text-sm font-semibold text-[var(--color-ink)]">{deal.title}</p>
                        <p className="text-xs font-mono text-[var(--color-accent)]">
                          Code: {deal.code}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteDeal(deal.id);
                                setConfirmDeleteDealId(null);
                              }}
                              className="px-2.5 py-1 text-xs rounded bg-red-700 text-white font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDealId(null)}
                              className="px-2 py-1 text-xs text-[var(--color-ink-secondary)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDeal(deal);
                                setDealFormOpen(true);
                              }}
                              aria-label={`Edit deal ${deal.code}`}
                              className="p-1.5 rounded text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-canvas)] cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDealId(deal.id)}
                              aria-label={`Delete deal ${deal.code}`}
                              className="p-1.5 rounded text-[var(--color-ink-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'videos' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                    Video feed management ({videos.length})
                  </h2>
                  <p className="text-sm text-[var(--color-ink-secondary)]">
                    Moderate connected customer reels or control home page visibility.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenFeed}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Connect New Video
                </button>
              </div>

              <label className="flex items-center justify-between gap-4 p-4 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] cursor-pointer">
                <span className="text-sm font-medium text-[var(--color-ink)]">
                  Show 3-video preview strip on the main Shop page
                </span>
                <input
                  type="checkbox"
                  checked={settings.showHomeFeed}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, showHomeFeed: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--color-accent)]"
                />
              </label>

              <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                {videos.map((video) => {
                  const prod = products.find((p) => p.id === video.productId);
                  return (
                    <div
                      key={video.id}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ResilientImage
                          src={video.thumbnail}
                          alt={video.thumbnailAlt}
                          fallbackTitle={video.title}
                          className="w-16 h-10 rounded object-cover border border-[var(--color-hairline)] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                            {video.title}
                          </p>
                          <p className="text-xs text-[var(--color-ink-muted)] truncate">
                            {video.creatorName} (@{video.creatorHandle}) · {video.platform}
                            {prod ? ` · Linked: ${prod.name}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteVideo(video.id)}
                        aria-label={`Remove video ${video.title}`}
                        className="p-1.5 rounded text-[var(--color-ink-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'partners' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                  Sub-affiliate partners ({partners.length})
                </h2>
                <p className="text-sm text-[var(--color-ink-secondary)]">
                  Approve, activate, pause, or remove affiliates promoting your storefront links.
                </p>
              </div>

              <div className="overflow-x-auto border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
                <table className="w-full min-w-[600px] text-left text-sm border-collapse">
                  <thead className="border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] text-xs text-[var(--color-ink-muted)]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Creator</th>
                      <th className="py-3 px-4 font-medium">Channel</th>
                      <th className="py-3 px-4 font-medium text-right">Clicks</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-hairline)] tabular-nums">
                    {partners.map((partner) => (
                      <tr key={partner.id}>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[var(--color-ink)]">{partner.name}</p>
                          <p className="text-xs font-mono text-[var(--color-ink-muted)]">
                            @{partner.handle}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[var(--color-ink-secondary)]">
                          {partner.channel}
                        </td>
                        <td className="py-3 px-4 text-right font-medium">{partner.clicks}</td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Status for ${partner.name}`}
                            value={partner.status}
                            onChange={(e) =>
                              onUpdatePartnerStatus(
                                partner.id,
                                e.target.value as PartnerProfile['status']
                              )
                            }
                            className="h-8 px-2 text-xs bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded cursor-pointer"
                          >
                            <option value="Active">Active</option>
                            <option value="Approved">Approved</option>
                            <option value="Paused">Paused</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onRemovePartner(partner.id)}
                            aria-label={`Remove partner ${partner.name}`}
                            className="p-1.5 rounded text-[var(--color-ink-muted)] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'vouchers' && (
            <AdminVouchersPanel
              welcomeGiftCard={welcomeGiftCard}
              vouchers={vouchers}
              onUpdateGiftCard={onUpdateWelcomeGiftCard}
              onAddVoucher={onAddVoucher}
              onToggleVoucher={onToggleVoucher}
              onDeleteVoucher={onDeleteVoucher}
            />
          )}

          {activeTab === 'live' && (
            <AdminLivePanel adminToken={adminToken} onShowNotice={onShowNotice} />
          )}

          {activeTab === 'support' && (
            <AdminSupportInbox
              threads={supportThreads}
              onRefresh={onRefreshSupport}
              onReply={onReplySupportThread}
              onUpdateStatus={onUpdateSupportStatus}
            />
          )}

          {activeTab === 'earnings' && (
            <EarningsDashboard
              embedded
              settings={settings}
              clickEvents={clickEvents}
              amazonEntries={amazonEntries}
              partners={partners}
              sessionViews={sessionViews}
              copiedCode={copiedCode}
              onUpdateSettings={onUpdateSettings}
              onAddAmazonEntry={onAddAmazonEntry}
              onRemoveAmazonEntry={onRemoveAmazonEntry}
              onCopyText={onCopyText}
              onBackToShop={onBackToShop}
            />
          )}

          {activeTab === 'site' && (
            <div className="border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                  Live storefront content &amp; branding
                </h2>
                <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
                  Changes update the public homepage header, hero, disclosure, and footer
                  immediately.
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="site-brand" className="block text-sm font-medium text-[var(--color-ink)]">
                    Brand display name
                  </label>
                  <input
                    id="site-brand"
                    type="text"
                    value={siteContent.brandName}
                    onChange={(e) =>
                      onUpdateSiteContent({ ...siteContent, brandName: e.target.value })
                    }
                    className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="site-kicker" className="block text-sm font-medium text-[var(--color-ink)]">
                    Hero top label
                  </label>
                  <input
                    id="site-kicker"
                    type="text"
                    value={siteContent.heroKicker}
                    onChange={(e) =>
                      onUpdateSiteContent({ ...siteContent, heroKicker: e.target.value })
                    }
                    className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="site-headline" className="block text-sm font-medium text-[var(--color-ink)]">
                    Hero headline
                  </label>
                  <input
                    id="site-headline"
                    type="text"
                    value={siteContent.heroHeadline}
                    onChange={(e) =>
                      onUpdateSiteContent({ ...siteContent, heroHeadline: e.target.value })
                    }
                    className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="site-subtitle" className="block text-sm font-medium text-[var(--color-ink)]">
                    Hero subtitle
                  </label>
                  <textarea
                    id="site-subtitle"
                    rows={3}
                    value={siteContent.heroSubtitle}
                    onChange={(e) =>
                      onUpdateSiteContent({ ...siteContent, heroSubtitle: e.target.value })
                    }
                    className="w-full p-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="site-footer-head" className="block text-sm font-medium text-[var(--color-ink)]">
                      Footer newsletter headline
                    </label>
                    <input
                      id="site-footer-head"
                      type="text"
                      value={siteContent.footerHeadline}
                      onChange={(e) =>
                        onUpdateSiteContent({ ...siteContent, footerHeadline: e.target.value })
                      }
                      className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="site-disclosure" className="block text-sm font-medium text-[var(--color-ink)]">
                      Short Amazon disclosure line
                    </label>
                    <input
                      id="site-disclosure"
                      type="text"
                      value={siteContent.disclosureShort}
                      onChange={(e) =>
                        onUpdateSiteContent({ ...siteContent, disclosureShort: e.target.value })
                      }
                      className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="site-footer-sub" className="block text-sm font-medium text-[var(--color-ink)]">
                    Footer newsletter description
                  </label>
                  <textarea
                    id="site-footer-sub"
                    rows={2}
                    value={siteContent.footerSubtitle}
                    onChange={(e) =>
                      onUpdateSiteContent({ ...siteContent, footerSubtitle: e.target.value })
                    }
                    className="w-full p-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
