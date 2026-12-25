import { FormEvent, useState } from 'react';
import { Radio, X } from 'lucide-react';
import { Product } from '../types';
import { validateGoLiveForm } from '../utils/live';

interface GoLiveModalProps {
  open: boolean;
  products: Product[];
  defaultName?: string;
  busy: boolean;
  onClose: () => void;
  onStartLive: (payload: {
    hostName: string;
    hostHandle: string;
    title: string;
    description: string;
    pinnedProductId: string;
    coverImage: string;
    useCamera: boolean;
  }) => Promise<void>;
}

export function GoLiveModal({
  open,
  products,
  defaultName = '',
  busy,
  onClose,
  onStartLive,
}: GoLiveModalProps) {
  const [hostName, setHostName] = useState(defaultName);
  const [hostHandle, setHostHandle] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pinnedProductId, setPinnedProductId] = useState(products[0]?.id ?? '');
  const [useCamera, setUseCamera] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!open) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateGoLiveForm({
      hostName,
      hostHandle,
      title,
      description,
      pinnedProductId,
    });
    if (!check.valid) {
      setErrors(check.errors as Record<string, string>);
      return;
    }
    const product = products.find((p) => p.id === pinnedProductId);
    setErrors({});
    await onStartLive({
      hostName: hostName.trim(),
      hostHandle: hostHandle.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      title: title.trim(),
      description: description.trim(),
      pinnedProductId,
      coverImage: product?.image ?? products[0]?.image ?? '',
      useCamera,
    });
    setTitle('');
    setDescription('');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="go-live-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-red-600" aria-hidden="true" />
            <h2
              id="go-live-title"
              className="font-display text-xl font-medium text-[var(--color-ink)]"
            >
              Start Affiliate Live Stream
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close go live modal"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="live-name" className="block text-sm font-medium text-[var(--color-ink)]">
                Creator name
              </label>
              <input
                id="live-name"
                type="text"
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Maya Patel"
                className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
              />
              {errors.hostName && <p className="text-xs text-red-700">{errors.hostName}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="live-handle" className="block text-sm font-medium text-[var(--color-ink)]">
                Partner @handle
              </label>
              <input
                id="live-handle"
                type="text"
                value={hostHandle}
                onChange={(e) => setHostHandle(e.target.value)}
                placeholder="maya-deals"
                className="w-full h-10 px-3 text-sm font-mono rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
              />
              {errors.hostHandle && <p className="text-xs text-red-700">{errors.hostHandle}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="live-title" className="block text-sm font-medium text-[var(--color-ink)]">
              Live stream headline
            </label>
            <input
              id="live-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Live Unboxing: Best Prime Desk Gear Under $200"
              className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
            />
            {errors.title && <p className="text-xs text-red-700">{errors.title}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="live-product" className="block text-sm font-medium text-[var(--color-ink)]">
              Pin featured product to sell
            </label>
            <select
              id="live-product"
              value={pinnedProductId}
              onChange={(e) => setPinnedProductId(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] cursor-pointer"
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.brand})
                </option>
              ))}
            </select>
            {errors.pinnedProductId && (
              <p className="text-xs text-red-700">{errors.pinnedProductId}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="live-desc" className="block text-sm font-medium text-[var(--color-ink)]">
              Short stream note (optional)
            </label>
            <textarea
              id="live-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Let shoppers know what coupon or demo you will share live..."
              className="w-full p-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[var(--color-ink)] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={useCamera}
              onChange={(e) => setUseCamera(e.target.checked)}
              className="w-4 h-4 accent-[var(--color-accent)]"
            />
            <span>Enable webcam preview (falls back to product poster if denied)</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-md cursor-pointer"
            >
              <Radio className="w-4 h-4" aria-hidden="true" />
              {busy ? 'Starting…' : 'Go Live Now'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
