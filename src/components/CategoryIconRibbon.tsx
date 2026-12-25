import { useState } from 'react';
import {
  BedDouble,
  Bike,
  Briefcase,
  Camera,
  Car,
  ChevronDown,
  ChevronUp,
  Coffee,
  Gamepad2,
  Headphones,
  Laptop,
  LayoutGrid,
  Monitor,
  Shield,
  Shirt,
  ShoppingBag,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { CATEGORY_DIRECTORY, CategoryDirectoryItem } from '../data/catalog';
import { CategoryId } from '../types';

const ICON_MAP: Record<CategoryDirectoryItem['icon'], typeof Car> = {
  LayoutGrid,
  Car,
  Bike,
  Shield,
  Wrench,
  Smartphone,
  Monitor,
  Gamepad2,
  Camera,
  BedDouble,
  Coffee,
  Shirt,
  ShoppingBag,
  Headphones,
  Laptop,
  Briefcase,
};

interface CategoryIconRibbonProps {
  activeCategory: CategoryId;
  productCounts: Record<string, number>;
  onSelectCategory: (category: CategoryId) => void;
}

export function CategoryIconRibbon({
  activeCategory,
  productCounts,
  onSelectCategory,
}: CategoryIconRibbonProps) {
  const [showAll, setShowAll] = useState(false);

  const visibleItems = showAll ? CATEGORY_DIRECTORY : CATEGORY_DIRECTORY.slice(0, 12);

  function handlePick(id: CategoryId) {
    onSelectCategory(id);
    const el = document.getElementById('picks');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <section
      aria-label="Shop by department"
      className="border-b border-[var(--color-hairline)] bg-[var(--color-surface)]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[var(--color-ink)]">
              Shop by department
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Quick icon shortcuts across vehicles, tech, gaming, home &amp; fashion
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-1 h-9 px-3.5 text-xs sm:text-sm font-medium text-[var(--color-accent)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-accent)] rounded-md whitespace-nowrap cursor-pointer shrink-0 transition-colors"
          >
            {showAll ? 'Show Less' : 'Show All'}
            {showAll ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2.5">
          {visibleItems.map((cat) => {
            const Icon = ICON_MAP[cat.icon] ?? LayoutGrid;
            const active = activeCategory === cat.id;
            const count =
              cat.id === 'All'
                ? productCounts.All ??
                  Object.entries(productCounts)
                    .filter(([key]) => key !== 'All')
                    .reduce((sum, [, value]) => sum + value, 0)
                : productCounts[cat.id] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handlePick(cat.id)}
                aria-pressed={active}
                title={cat.label}
                className={`group flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-lg border text-center transition-colors cursor-pointer min-w-0 ${
                  active
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                    : 'border-[var(--color-hairline)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-ink)]'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-[var(--color-accent)] text-white'
                      : 'bg-[var(--color-surface)] border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] group-hover:text-[var(--color-ink)]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
                </span>
                <span className="text-[11px] sm:text-xs font-medium leading-tight truncate w-full">
                  {cat.shortLabel}
                </span>
                {showAll && (
                  <span className="text-[10px] text-[var(--color-ink-muted)] tabular-nums">
                    {count} {count === 1 ? 'item' : 'items'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
