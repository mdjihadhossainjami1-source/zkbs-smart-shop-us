import { useState } from 'react';
import { Menu, ShoppingCart, User, X } from 'lucide-react';
import { BRAND_LOGO } from '../data/catalog';
import { ViewMode } from '../types';

interface HeaderProps {
  brandName: string;
  activeView: ViewMode;
  cartCount: number;
  customerFirstName?: string;
  onSelectView: (view: ViewMode, anchorId?: string) => void;
  onOpenCart: () => void;
  onOpenAccount: () => void;
}

export function Header({
  brandName,
  activeView,
  cartCount,
  customerFirstName,
  onSelectView,
  onOpenCart,
  onOpenAccount,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ label: string; view: ViewMode; anchorId?: string }> = [
    { label: 'Shop', view: 'shop', anchorId: 'picks' },
    { label: 'Live', view: 'live' },
    { label: 'Feed', view: 'feed' },
    { label: 'Deals', view: 'shop', anchorId: 'deals' },
    { label: 'Affiliates', view: 'affiliates' },
  ];

  function handleNavClick(view: ViewMode, anchorId?: string) {
    setMobileMenuOpen(false);
    onSelectView(view, anchorId);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-3 sm:gap-8">
        <button
          type="button"
          onClick={() => handleNavClick('shop', 'top')}
          className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)]"
        >
          <img
            src={BRAND_LOGO}
            alt={`${brandName} logo`}
            className="h-8 w-8 sm:h-10 sm:w-10 rounded-full object-cover shrink-0 ring-1 ring-[var(--color-hairline)] bg-white"
          />
          <span className="font-display text-sm sm:text-lg font-medium tracking-tight text-[var(--color-ink)] whitespace-nowrap">
            {brandName}
          </span>
        </button>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--color-ink-secondary)]"
        >
          {navItems.map((item) => {
            const isActive =
              (item.view === 'live' && activeView === 'live') ||
              (item.view === 'feed' && activeView === 'feed') ||
              (item.view === 'affiliates' && activeView === 'affiliates') ||
              (item.label === 'Shop' && activeView === 'shop');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.view, item.anchorId)}
                className={`py-1 whitespace-nowrap shrink-0 hover:text-[var(--color-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-accent)] ${
                  isActive ? 'text-[var(--color-ink)] underline decoration-[var(--color-accent)] decoration-2' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Open customer account"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-9 text-sm font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          >
            <User className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
            <span className="hidden sm:inline max-w-[96px] truncate">
              {customerFirstName || 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 h-9 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          >
            <ShoppingCart className="w-4 h-4 stroke-[1.75]" aria-hidden="true" />
            <span className="tabular-nums">
              <span className="hidden sm:inline">Cart </span>({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--color-hairline)] bg-[var(--color-surface)] px-5 py-3 flex flex-wrap gap-2"
        >
          {navItems.map((item) => {
            const isActive =
              (item.view === 'live' && activeView === 'live') ||
              (item.view === 'feed' && activeView === 'feed') ||
              (item.view === 'affiliates' && activeView === 'affiliates') ||
              (item.label === 'Shop' && activeView === 'shop');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.view, item.anchorId)}
                className={`px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                    : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-canvas)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAccount();
            }}
            className="px-3.5 py-2 text-sm font-medium rounded-md whitespace-nowrap cursor-pointer text-[var(--color-ink-secondary)] hover:bg-[var(--color-canvas)]"
          >
            Account &amp; Orders
          </button>
        </nav>
      )}
    </header>
  );
}
