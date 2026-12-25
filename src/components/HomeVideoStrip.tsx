import { ArrowRight, Play } from 'lucide-react';
import { Product, VideoReel } from '../types';
import { formatCurrency, getLowestMerchantOffer } from '../utils/catalog';
import { formatViewCount } from '../utils/videoFeed';
import { ResilientImage } from './ResilientImage';

interface HomeVideoStripProps {
  videos: VideoReel[];
  products: Product[];
  onPlayVideo: (video: VideoReel) => void;
  onOpenFullFeed: () => void;
  onShopProduct: (product: Product) => void;
}

export function HomeVideoStrip({
  videos,
  products,
  onPlayVideo,
  onOpenFullFeed,
  onShopProduct,
}: HomeVideoStripProps) {
  const previewVideos = videos.slice(0, 3);
  if (previewVideos.length === 0) return null;

  return (
    <section
      id="home-feed"
      className="scroll-mt-16 border-t border-[var(--color-hairline)] bg-[var(--color-surface)]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="text-sm text-[var(--color-ink-muted)] mb-2">
              Customer &amp; affiliate video feed
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[var(--color-ink)] mb-3">
              Watch gear in real use
            </h2>
            <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
              Every customer review video connects directly to its Amazon US listing and creator
              referral code.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenFullFeed}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
          >
            Open Full Feed
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {previewVideos.map((video) => {
            const linkedProduct = products.find((p) => p.id === video.productId);
            const lowest = linkedProduct ? getLowestMerchantOffer(linkedProduct) : null;

            return (
              <article
                key={video.id}
                className="group flex flex-col border border-[var(--color-hairline)] rounded-lg bg-[var(--color-canvas)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onPlayVideo(video)}
                  aria-label={`Play video: ${video.title}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-[var(--color-surface-muted)] cursor-pointer text-left"
                >
                  <ResilientImage
                    src={video.thumbnail}
                    alt={video.thumbnailAlt}
                    fallbackTitle={video.title}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="h-12 w-12 rounded-full bg-white/95 text-[var(--color-ink)] flex items-center justify-center shadow-md transition-transform duration-200 group-hover:scale-105">
                      <Play className="w-5 h-5 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-white tabular-nums">
                    <span>{video.creatorName}</span>
                    <span>{video.duration}</span>
                  </span>
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[var(--color-ink-muted)] mb-1.5 tabular-nums">
                      {video.category} · {formatViewCount(video.views)}
                    </p>
                    <h3 className="text-base font-semibold text-[var(--color-ink)] leading-snug">
                      <button
                        type="button"
                        onClick={() => onPlayVideo(video)}
                        className="text-left hover:underline underline-offset-4 cursor-pointer"
                      >
                        {video.title}
                      </button>
                    </h3>
                  </div>

                  {linkedProduct && lowest && (
                    <div className="pt-3.5 border-t border-[var(--color-hairline)] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--color-ink)] truncate">
                          {linkedProduct.name}
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                          {formatCurrency(lowest.price)} · Amazon US
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onShopProduct(linkedProduct)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Shop
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
