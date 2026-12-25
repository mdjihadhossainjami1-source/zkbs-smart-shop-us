import { useEffect } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { BuyingGuide, Product } from '../types';

interface GuidesSectionProps {
  guides: BuyingGuide[];
  activeGuide: BuyingGuide | null;
  allProducts: Product[];
  onOpenGuide: (guide: BuyingGuide) => void;
  onCloseGuide: () => void;
  onInspectProduct: (product: Product) => void;
}

export function GuidesSection({
  guides,
  activeGuide,
  allProducts,
  onOpenGuide,
  onCloseGuide,
  onInspectProduct,
}: GuidesSectionProps) {
  useEffect(() => {
    if (!activeGuide) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseGuide();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeGuide, onCloseGuide]);

  const relatedProducts = activeGuide
    ? activeGuide.relatedProductIds
        .map((id) => allProducts.find((item) => item.id === id))
        .filter((item): item is Product => Boolean(item))
    : [];

  return (
    <section id="guides" className="scroll-mt-16 border-t border-[var(--color-hairline)]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="max-w-xl mb-10">
          <p className="text-sm text-[var(--color-ink-muted)] mb-2">
            Methodology &amp; field notes
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[var(--color-ink)] mb-3">
            Buying guides
          </h2>
          <p className="text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
            Plain checklists explaining how we test products, evaluate durability, and verify
            retailer discounts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {guides.map((guide) => (
            <article
              key={guide.id}
              className="flex flex-col justify-between pt-6 border-t border-[var(--color-hairline-strong)]"
            >
              <div>
                <p className="text-xs text-[var(--color-ink-muted)] mb-3 tabular-nums">
                  <span>{guide.number}.</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{guide.readTime}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{guide.updatedDate}</span>
                </p>
                <h3 className="font-display text-xl font-medium text-[var(--color-ink)] leading-snug mb-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenGuide(guide)}
                    className="text-left hover:underline underline-offset-4 cursor-pointer"
                  >
                    {guide.title}
                  </button>
                </h3>
                <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed mb-6">
                  {guide.subtitle}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onOpenGuide(guide)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Read guide
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {activeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseGuide();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="guide-modal-title"
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-xl"
          >
            <div className="sticky top-0 flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-surface)]/95 backdrop-blur-sm">
              <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                Guide {activeGuide.number} · {activeGuide.readTime} · {activeGuide.updatedDate}
              </p>
              <button
                type="button"
                onClick={onCloseGuide}
                aria-label="Close guide"
                className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h2
                  id="guide-modal-title"
                  className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)] mb-3"
                >
                  {activeGuide.title}
                </h2>
                <p className="text-base text-[var(--color-ink-secondary)] leading-relaxed">
                  {activeGuide.summary}
                </p>
              </div>

              <div className="space-y-4 text-sm sm:text-base text-[var(--color-ink-secondary)] leading-relaxed">
                {activeGuide.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              <div className="pt-5 border-t border-[var(--color-hairline)]">
                <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-3">
                  Practical checklist
                </h3>
                <ul className="space-y-2.5 text-sm text-[var(--color-ink-secondary)]">
                  {activeGuide.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 text-[var(--color-accent)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {relatedProducts.length > 0 && (
                <div className="pt-5 border-t border-[var(--color-hairline)]">
                  <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-3">
                    Referenced picks
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    {relatedProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          onCloseGuide();
                          onInspectProduct(product);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-[var(--color-hairline-strong)] rounded-md hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] cursor-pointer"
                      >
                        {product.name}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
