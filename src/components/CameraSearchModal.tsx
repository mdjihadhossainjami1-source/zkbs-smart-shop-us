import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Search, Upload, Video, VideoOff, X } from 'lucide-react';
import { CATEGORY_DIRECTORY } from '../data/catalog';
import { CategoryId, Product } from '../types';
import { formatCurrency, getLowestMerchantOffer } from '../utils/catalog';
import { matchProductsByVisualHints } from '../utils/marketplace';
import { ResilientImage } from './ResilientImage';

interface CameraSearchModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onApplySearch: (query: string, category: CategoryId) => void;
  onInspectProduct: (product: Product) => void;
}

export function CameraSearchModal({
  open,
  products,
  onClose,
  onApplySearch,
  onInspectProduct,
}: CameraSearchModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hintText, setHintText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('All');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      stopCamera();
    };
  }, [open, onClose]);

  const matches = useMemo(
    () => matchProductsByVisualHints(products, hintText, selectedCategory).slice(0, 6),
    [products, hintText, selectedCategory]
  );

  if (!open) return null;

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    stopCamera();
    setCameraError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    const cleanName = file.name
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(img|photo|image|pic|dsc|screenshot)\b/gi, '')
      .replace(/\d{3,}/g, '')
      .trim();
    if (cleanName) {
      setHintText(cleanName);
    }
  }

  async function handleStartCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera is unavailable in this browser. Upload a photo instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 30);
    } catch {
      setCameraError('Camera access was blocked. Use Upload Photo to search by image.');
    }
  }

  function handleCaptureSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      setPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
    }
    stopCamera();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-search-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <div>
              <h2
                id="camera-search-title"
                className="font-display text-xl font-medium text-[var(--color-ink)]"
              >
                Search by Photo or Camera
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Snap or upload a product photo to find matching Amazon US picks quickly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close visual search"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5 rounded-lg border border-dashed border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] overflow-hidden aspect-[4/3] flex flex-col items-center justify-center relative">
              {cameraActive ? (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={handleCaptureSnapshot}
                    className="absolute bottom-3 px-4 py-1.5 text-xs font-medium text-white bg-[var(--color-accent)] rounded-md cursor-pointer"
                  >
                    Capture Photo
                  </button>
                </>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Uploaded visual search preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="p-4 text-center space-y-2">
                  <Camera className="w-8 h-8 mx-auto text-[var(--color-ink-muted)]" aria-hidden="true" />
                  <p className="text-xs text-[var(--color-ink-secondary)]">
                    Drop a product photo or open your device camera
                  </p>
                </div>
              )}
            </div>

            <div className="sm:col-span-7 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => (cameraActive ? stopCamera() : void handleStartCamera())}
                    className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md cursor-pointer"
                  >
                    {cameraActive ? (
                      <>
                        <VideoOff className="w-4 h-4" aria-hidden="true" />
                        Stop Camera
                      </>
                    ) : (
                      <>
                        <Video className="w-4 h-4" aria-hidden="true" />
                        Open Camera
                      </>
                    )}
                  </button>
                </div>

                {cameraError && <p className="text-xs text-red-700">{cameraError}</p>}

                <div className="space-y-1.5">
                  <label htmlFor="visual-hint" className="block text-xs font-medium text-[var(--color-ink)]">
                    Refine match with keyword (optional)
                  </label>
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="visual-hint"
                      type="text"
                      value={hintText}
                      onChange={(e) => setHintText(e.target.value)}
                      placeholder="e.g., helmet, kettle, phone, gaming PC, jacket"
                      className="w-full h-9 pl-8 pr-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="visual-cat" className="block text-xs font-medium text-[var(--color-ink)]">
                    Department filter
                  </label>
                  <select
                    id="visual-cat"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as CategoryId)}
                    className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] cursor-pointer"
                  >
                    {CATEGORY_DIRECTORY.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onApplySearch(hintText.trim(), selectedCategory);
                  onClose();
                }}
                className="w-full h-10 text-sm font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md cursor-pointer"
              >
                Show Matching Picks in Store
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--color-hairline)] space-y-3">
            <p className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums">
              {matches.length} matching {matches.length === 1 ? 'product' : 'products'} found
            </p>
            {matches.length === 0 ? (
              <p className="text-sm text-[var(--color-ink-secondary)] py-4 text-center">
                No exact match for &ldquo;{hintText}&rdquo;. Clear the hint or pick another department.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {matches.map((product) => {
                  const lowest = getLowestMerchantOffer(product);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectProduct(product);
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] hover:border-[var(--color-accent)] text-left cursor-pointer transition-colors"
                    >
                      <ResilientImage
                        src={product.image}
                        alt={product.imageAlt}
                        fallbackTitle={product.name}
                        className="w-16 h-12 rounded object-cover shrink-0 border border-[var(--color-hairline)]"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--color-ink)] truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                          {product.category} · {formatCurrency(lowest.price)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
