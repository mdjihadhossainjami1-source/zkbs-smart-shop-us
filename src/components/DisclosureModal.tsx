import { useEffect } from 'react';
import { X } from 'lucide-react';

interface DisclosureModalProps {
  open: boolean;
  onClose: () => void;
}

export function DisclosureModal({ open, onClose }: DisclosureModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="disclosure-title"
        className="w-full max-w-lg rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-xl space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="disclosure-title"
            className="font-display text-2xl font-medium text-[var(--color-ink)]"
          >
            Affiliate &amp; editorial disclosure
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close disclosure"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3.5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
          <p className="font-medium text-[var(--color-ink)]">
            As an Amazon Associate I earn from qualifying purchases.
          </p>
          <p>
            ZKBS Smart Shop US curates tested products available on Amazon US and authorized
            partner retailers. Clicking a purchase link may generate a commission at zero
            additional cost to the shopper.
          </p>
          <p>
            Our Affiliate Program lets independent creators share ZKBS Smart Shop US guides and
            receive a share of qualifying commissions. Display ad slots managed through Adsterra
            are clearly labeled as Sponsored.
          </p>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
