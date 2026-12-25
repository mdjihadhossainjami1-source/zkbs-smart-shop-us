import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ExternalLink,
  Link2,
  Play,
  Plus,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId, MonetizationSettings, Product, VideoReel } from '../types';
import { formatCurrency, getLowestMerchantOffer } from '../utils/catalog';
import {
  buildAmazonAffiliateUrl,
  buildPartnerReferralUrl,
  sanitizePartnerHandle,
} from '../utils/monetization';
import {
  filterVideosByCategory,
  formatViewCount,
  parseVideoUrl,
  validateVideoConnectorForm,
} from '../utils/videoFeed';
import { ResilientImage } from './ResilientImage';

interface VideoFeedViewProps {
  videos: VideoReel[];
  products: Product[];
  settings: MonetizationSettings;
  savedIds: string[];
  copiedCode: string | null;
  activeVideo: VideoReel | null;
  onPlayVideo: (video: VideoReel | null) => void;
  onAddVideo: (video: VideoReel) => void;
  onDeleteVideo: (videoId: string) => void;
  onToggleSave: (productId: string) => void;
  onInspectProduct: (product: Product) => void;
  onLogVideoAmazonClick: (product: Product, creatorHandle: string) => void;
  onCopyText: (value: string, label: string) => void;
  onToggleHomeFeed: (enabled: boolean) => void;
  onBackToShop: () => void;
}

export function VideoFeedView({
  videos,
  products,
  settings,
  savedIds,
  copiedCode,
  activeVideo,
  onPlayVideo,
  onAddVideo,
  onDeleteVideo,
  onToggleSave,
  onInspectProduct,
  onLogVideoAmazonClick,
  onCopyText,
  onToggleHomeFeed,
  onBackToShop,
}: VideoFeedViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('All');
  const [connectorOpen, setConnectorOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [creatorName, setCreatorName] = useState('');
  const [creatorHandle, setCreatorHandle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [duration, setDuration] = useState('1:30');
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [formErrors, setFormErrors] = useState<
    Partial<Record<'title' | 'creatorName' | 'videoUrl' | 'productId', string>>
  >({});

  useEffect(() => {
    if (!activeVideo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onPlayVideo(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeVideo, onPlayVideo]);

  const visibleVideos = useMemo(
    () => filterVideosByCategory(videos, selectedCategory),
    [videos, selectedCategory]
  );

  const activeProduct = activeVideo
    ? products.find((p) => p.id === activeVideo.productId) ?? null
    : null;
  const activeOffer = activeProduct ? getLowestMerchantOffer(activeProduct) : null;
  const activeParsed = activeVideo ? parseVideoUrl(activeVideo.videoUrl) : null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://zkbssmartshop.com';

  function handleConnectorSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateVideoConnectorForm({
      title,
      creatorName,
      videoUrl,
      productId,
    });
    if (!validation.valid || !validation.parsedSource) {
      setFormErrors(validation.errors);
      return;
    }

    const linkedProduct = products.find((p) => p.id === productId) ?? products[0];
    const cleanHandle =
      sanitizePartnerHandle(creatorHandle) || sanitizePartnerHandle(creatorName) || 'partner';

    const newReel: VideoReel = {
      id: `reel-${Date.now()}`,
      title: title.trim(),
      summary:
        summary.trim() ||
        `Hands-on customer walkthrough connected directly to ${linkedProduct.name} on Amazon US.`,
      creatorName: creatorName.trim(),
      creatorHandle: cleanHandle,
      platform: validation.parsedSource.platform,
      videoUrl: videoUrl.trim(),
      duration: duration.trim() || '1:30',
      thumbnail: linkedProduct.image,
      thumbnailAlt: `${linkedProduct.name} video thumbnail`,
      productId: linkedProduct.id,
      category: linkedProduct.category,
      postedDate: 'Just now',
      views: 1,
      isUserAdded: true,
    };

    onAddVideo(newReel);
    setTitle('');
    setSummary('');
    setCreatorName('');
    setCreatorHandle('');
    setVideoUrl('');
    setDuration('1:30');
    setFormErrors({});
    setConnectorOpen(false);
    setSelectedCategory('All');
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16 space-y-10">
      <div className="border-b border-[var(--color-hairline)] pb-10">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Marketplace
        </button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm text-[var(--color-ink-muted)]">
              Shoppable customer &amp; creator feed · Connected to Amazon US
            </p>
            <h1 className="font-display text-[clamp(2rem,4vw,3.15rem)] leading-[1.1] tracking-[-0.02em] font-medium text-[var(--color-ink)]">
              Video feed &amp; affiliate connector
            </h1>
            <p className="text-base text-[var(--color-ink-secondary)] leading-relaxed">
              Connect YouTube, Vimeo, or MP4 review videos directly to any Amazon US product so
              shoppers can watch, compare, and buy through your tracking tag or creator subtag.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <label className="inline-flex items-center gap-2 text-sm text-[var(--color-ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.showHomeFeed}
                onChange={(e) => onToggleHomeFeed(e.target.checked)}
                className="w-4 h-4 accent-[var(--color-accent)]"
              />
              Show strip on home
            </label>
            <button
              type="button"
              onClick={() => setConnectorOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {connectorOpen ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  Close Connector
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Connect Video
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {connectorOpen && (
        <section
          aria-label="Connect a video to an Amazon US affiliate product"
          className="border border-[var(--color-hairline-strong)] rounded-lg bg-[var(--color-surface)] p-6 sm:p-8 space-y-6"
        >
          <div>
            <p className="text-xs text-[var(--color-ink-muted)] mb-1">Video Connector</p>
            <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
              Add a customer or affiliate video
            </h2>
            <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
              Paste a YouTube, Vimeo, or direct .mp4 link—or leave the link blank to create a
              catalog preview reel using the connected product&apos;s photo.
            </p>
          </div>

          <form onSubmit={handleConnectorSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="video-title" className="block text-sm font-medium text-[var(--color-ink)]">
                  Video title
                </label>
                <input
                  id="video-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formErrors.title) setFormErrors((prev) => ({ ...prev, title: undefined }));
                  }}
                  placeholder="30-day review: Meridian Pro on daily commutes"
                  className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
                {formErrors.title && (
                  <p role="alert" className="text-xs text-red-700">{formErrors.title}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="video-product" className="block text-sm font-medium text-[var(--color-ink)]">
                  Connected Amazon US product
                </label>
                <select
                  id="video-product"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full h-11 px-3 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)] cursor-pointer"
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
                {formErrors.productId && (
                  <p role="alert" className="text-xs text-red-700">{formErrors.productId}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="video-creator" className="block text-sm font-medium text-[var(--color-ink)]">
                  Creator or customer name
                </label>
                <input
                  id="video-creator"
                  type="text"
                  value={creatorName}
                  onChange={(e) => {
                    setCreatorName(e.target.value);
                    if (formErrors.creatorName) {
                      setFormErrors((prev) => ({ ...prev, creatorName: undefined }));
                    }
                  }}
                  placeholder="Alex Rivera"
                  className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
                {formErrors.creatorName && (
                  <p role="alert" className="text-xs text-red-700">{formErrors.creatorName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="video-handle" className="block text-sm font-medium text-[var(--color-ink)]">
                  Affiliate handle (optional)
                </label>
                <input
                  id="video-handle"
                  type="text"
                  value={creatorHandle}
                  onChange={(e) => setCreatorHandle(e.target.value)}
                  placeholder="alex-reviews-us"
                  className="w-full h-11 px-3.5 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="video-duration" className="block text-sm font-medium text-[var(--color-ink)]">
                  Duration label
                </label>
                <input
                  id="video-duration"
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="1:45"
                  className="w-full h-11 px-3.5 text-sm tabular-nums bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="video-url" className="block text-sm font-medium text-[var(--color-ink)]">
                  Video URL (YouTube, Vimeo, or .mp4 — optional)
                </label>
                <input
                  id="video-url"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value);
                    if (formErrors.videoUrl) {
                      setFormErrors((prev) => ({ ...prev, videoUrl: undefined }));
                    }
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full h-11 px-3.5 text-sm font-mono bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
                {formErrors.videoUrl && (
                  <p role="alert" className="text-xs text-red-700">{formErrors.videoUrl}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="video-summary" className="block text-sm font-medium text-[var(--color-ink)]">
                  Short takeaway (optional)
                </label>
                <input
                  id="video-summary"
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Quick note explaining what viewers see in the clip."
                  className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
              >
                <Video className="w-4 h-4" aria-hidden="true" />
                Publish Connected Video
              </button>
              <button
                type="button"
                onClick={() => setConnectorOpen(false)}
                className="px-4 py-2.5 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter videos by category"
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[var(--color-surface-muted)]"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                    : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <p className="text-sm text-[var(--color-ink-muted)] tabular-nums">
          {visibleVideos.length} {visibleVideos.length === 1 ? 'video' : 'videos'} connected
        </p>
      </div>

      {visibleVideos.length === 0 ? (
        <div className="py-14 px-6 text-center border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)]">
          <p className="text-base font-medium text-[var(--color-ink)] mb-2">
            No videos in {selectedCategory} yet
          </p>
          <p className="text-sm text-[var(--color-ink-secondary)] mb-5">
            Connect a customer or affiliate review video directly to a product in this category.
          </p>
          <button
            type="button"
            onClick={() => setConnectorOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
          >
            Connect First Video
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {visibleVideos.map((video) => {
            const linkedProduct = products.find((p) => p.id === video.productId);
            const lowest = linkedProduct ? getLowestMerchantOffer(linkedProduct) : null;
            const shareUrl = linkedProduct
              ? buildPartnerReferralUrl(
                  origin,
                  linkedProduct.id,
                  linkedProduct.asin,
                  video.creatorHandle
                )
              : '';
            const isCopied = shareUrl ? copiedCode === shareUrl : false;

            return (
              <article
                key={video.id}
                className="group flex flex-col border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onPlayVideo(video)}
                  aria-label={`Play video: ${video.title}`}
                  className="relative block aspect-[16/9] w-full bg-[var(--color-surface-muted)] overflow-hidden cursor-pointer text-left"
                >
                  <ResilientImage
                    src={video.thumbnail}
                    alt={video.thumbnailAlt}
                    fallbackTitle={video.title}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="h-14 w-14 rounded-full bg-white/95 text-[var(--color-ink)] flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
                      <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs font-medium text-white tabular-nums">
                    <span>
                      {video.creatorName} · {video.platform}
                    </span>
                    <span>{video.duration}</span>
                  </span>
                </button>

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {video.category} · {formatViewCount(video.views)} · {video.postedDate}
                      </p>
                      {video.isUserAdded && (
                        <button
                          type="button"
                          onClick={() => onDeleteVideo(video.id)}
                          aria-label={`Delete video ${video.title}`}
                          className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <h2 className="text-xl font-semibold text-[var(--color-ink)] leading-snug">
                      <button
                        type="button"
                        onClick={() => onPlayVideo(video)}
                        className="text-left hover:underline underline-offset-4 cursor-pointer"
                      >
                        {video.title}
                      </button>
                    </h2>
                    <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
                      {video.summary}
                    </p>
                  </div>

                  {linkedProduct && lowest && (
                    <div className="pt-4 border-t border-[var(--color-hairline)] space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs text-[var(--color-ink-muted)]">
                            Connected product · Tag:{' '}
                            <span className="font-mono">{video.creatorHandle}</span>
                          </p>
                          <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                            {linkedProduct.name}
                          </p>
                        </div>
                        <p className="text-base font-semibold text-[var(--color-ink)] tabular-nums shrink-0">
                          {formatCurrency(lowest.price)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={buildAmazonAffiliateUrl(
                            linkedProduct.asin,
                            settings.amazonTrackingTag,
                            video.creatorHandle
                          )}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          onClick={() => onLogVideoAmazonClick(linkedProduct, video.creatorHandle)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap"
                        >
                          Buy on Amazon US
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onCopyText(
                              shareUrl,
                              `Copied tracked video link for @${video.creatorHandle}.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:border-[var(--color-ink)] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-4 h-4 text-[var(--color-accent)]" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Link2 className="w-4 h-4" aria-hidden="true" />
                              Copy Link
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeVideo && activeProduct && activeOffer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-[2px]"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onPlayVideo(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="video-modal-title"
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-surface)]/95 backdrop-blur-sm">
              <p className="text-xs text-[var(--color-ink-muted)] truncate">
                {activeVideo.creatorName} (@{activeVideo.creatorHandle}) · {activeVideo.platform} ·{' '}
                {activeVideo.duration}
              </p>
              <button
                type="button"
                onClick={() => onPlayVideo(null)}
                aria-label="Close video player"
                className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-lg bg-[#141517] border border-[var(--color-hairline)]">
                {activeParsed &&
                activeParsed.valid &&
                (activeParsed.platform === 'YouTube' || activeParsed.platform === 'Vimeo') ? (
                  <iframe
                    src={activeParsed.embedUrl}
                    title={activeVideo.title}
                    sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                    allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : activeParsed && activeParsed.valid && activeParsed.platform === 'Direct MP4' ? (
                  <video
                    src={activeParsed.embedUrl}
                    poster={activeVideo.thumbnail}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <ResilientImage
                      src={activeVideo.thumbnail}
                      alt={activeVideo.thumbnailAlt}
                      fallbackTitle={activeVideo.title}
                      className="w-full h-full object-cover opacity-55"
                    />
                    <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center text-center px-6 text-white space-y-2">
                      <Play className="w-10 h-10 opacity-90" aria-hidden="true" />
                      <p className="text-base font-medium">Preview showcase reel</p>
                      <p className="text-xs text-white/80 max-w-md">
                        Connect any YouTube, Vimeo, or direct .mp4 video URL via the Video
                        Connector to stream live customer footage here.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-7 space-y-2">
                  <h2
                    id="video-modal-title"
                    className="font-display text-2xl font-medium text-[var(--color-ink)]"
                  >
                    {activeVideo.title}
                  </h2>
                  <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
                    {activeVideo.summary}
                  </p>
                </div>

                <div className="md:col-span-5 border border-[var(--color-hairline)] rounded-lg bg-[var(--color-canvas)] p-4 space-y-3">
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Connected Amazon US product
                  </p>
                  <div className="flex gap-3 items-center">
                    <ResilientImage
                      src={activeProduct.image}
                      alt={activeProduct.imageAlt}
                      fallbackTitle={activeProduct.name}
                      className="w-16 h-12 rounded object-cover border border-[var(--color-hairline)] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                        {activeProduct.name}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {formatCurrency(activeOffer.price)} · ASIN {activeProduct.asin}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <a
                      href={buildAmazonAffiliateUrl(
                        activeProduct.asin,
                        settings.amazonTrackingTag,
                        activeVideo.creatorHandle
                      )}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      onClick={() =>
                        onLogVideoAmazonClick(activeProduct, activeVideo.creatorHandle)
                      }
                      className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md"
                    >
                      Buy on Amazon US
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleSave(activeProduct.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] rounded-md hover:border-[var(--color-ink)] cursor-pointer"
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${
                            savedIds.includes(activeProduct.id) ? 'fill-current text-[var(--color-accent)]' : ''
                          }`}
                          aria-hidden="true"
                        />
                        {savedIds.includes(activeProduct.id) ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onPlayVideo(null);
                          onInspectProduct(activeProduct);
                        }}
                        className="flex-1 px-3 py-2 text-xs font-medium border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] rounded-md hover:border-[var(--color-ink)] cursor-pointer"
                      >
                        Full Review
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
