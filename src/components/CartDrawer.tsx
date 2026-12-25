import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  CartItem,
  Product,
  ShippingAddress,
  StoreOrder,
  VoucherItem,
} from '../types';
import { formatCurrency, getLowestMerchantOffer } from '../utils/catalog';
import {
  calculateCartTotals,
  FREE_SHIPPING_THRESHOLD_USD,
  US_STATES,
  validateShippingAddress,
} from '../utils/marketplace';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  open: boolean;
  cartItems: CartItem[];
  products: Product[];
  vouchers: VoucherItem[];
  addresses: ShippingAddress[];
  defaultName?: string;
  defaultPhone?: string;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (order: StoreOrder, savedAddress?: ShippingAddress) => void;
  onInspectProduct: (product: Product) => void;
}

export function CartDrawer({
  open,
  cartItems,
  products,
  vouchers,
  addresses,
  defaultName = '',
  defaultPhone = '',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onInspectProduct,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'Card Preview' | 'Cash on Delivery'>('Card Preview');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');

  const [fullName, setFullName] = useState(defaultName);
  const [street, setStreet] = useState('');
  const [apt, setApt] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('TX');
  const [zip, setZip] = useState('');
  const [phone, setPhone] = useState(defaultPhone);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) {
      setStep('cart');
      setErrors({});
      return;
    }
    const defAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
    if (defAddr) {
      setSelectedAddressId(defAddr.id);
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, addresses, onClose]);

  if (!open) return null;

  const totals = calculateCartTotals(cartItems, products, vouchers, appliedPromo);
  const remainingForFreeShip = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_USD - Math.max(0, totals.subtotal - totals.voucherDiscount)
  );

  function handleApplyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoFeedback(null);
      return;
    }
    const testTotals = calculateCartTotals(cartItems, products, vouchers, code);
    if (testTotals.appliedVoucherCode) {
      setAppliedPromo(testTotals.appliedVoucherCode);
      setPromoFeedback(`Applied ${testTotals.appliedVoucherCode} (-$${testTotals.voucherDiscount.toFixed(2)})`);
    } else {
      setAppliedPromo('');
      setPromoFeedback('Code not active or order minimum not met.');
    }
  }

  function handleCheckoutSubmit(event: FormEvent) {
    event.preventDefault();
    const chosenSaved = addresses.find((a) => a.id === selectedAddressId);
    let shippingAddress: ShippingAddress;

    if (chosenSaved && step === 'checkout' && selectedAddressId !== 'new') {
      shippingAddress = chosenSaved;
    } else {
      const check = validateShippingAddress({
        fullName,
        street,
        city,
        state: stateCode,
        zip,
        phone,
      });
      if (!check.valid) {
        setErrors(check.errors as Record<string, string>);
        return;
      }
      shippingAddress = {
        id: `addr-${Date.now()}`,
        label: 'Home',
        fullName: fullName.trim(),
        street: street.trim(),
        apt: apt.trim() || undefined,
        city: city.trim(),
        state: stateCode.trim().toUpperCase(),
        zip: zip.trim(),
        phone: phone.trim(),
        isDefault: addresses.length === 0,
      };
    }

    const orderItems = cartItems
      .map((ci) => {
        const product = products.find((p) => p.id === ci.productId);
        if (!product) return null;
        const lowest = getLowestMerchantOffer(product);
        return {
          productId: product.id,
          name: product.name,
          image: product.image,
          merchant: lowest.merchant,
          priceUsd: lowest.price,
          quantity: ci.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const orderId = `ZKBS-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: StoreOrder = {
      id: orderId,
      placedAt: new Date().toISOString(),
      status: 'Confirmed — Preparing Shipment',
      trackingNumber: `1Z999AA10${Math.floor(1000000 + Math.random() * 8999999)}`,
      paymentMethod,
      promoCode: totals.appliedVoucherCode ?? undefined,
      discountUsd: totals.voucherDiscount,
      shippingUsd: totals.shippingUsd,
      totalUsd: totals.totalUsd,
      shippingAddress,
      items: orderItems,
    };

    onPlaceOrder(newOrder, chosenSaved && selectedAddressId !== 'new' ? undefined : shippingAddress);
    setStep('cart');
    setAppliedPromo('');
    setPromoInput('');
    setPromoFeedback(null);
    setErrors({});
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="w-full max-w-md h-full bg-[var(--color-surface)] border-l border-[var(--color-hairline)] shadow-xl flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[var(--color-hairline)] flex items-center justify-between gap-4 bg-[var(--color-canvas)]">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-5 h-5 text-[var(--color-accent)]" aria-hidden="true" />
            <div>
              <h2
                id="cart-drawer-title"
                className="font-display text-xl font-medium text-[var(--color-ink)]"
              >
                {step === 'cart' ? 'Your Shopping Cart' : 'Checkout & Shipping'}
              </h2>
              <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                {totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'} · USD
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {step === 'cart' ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {totals.itemCount > 0 && (
                <div className="p-3 rounded-md border border-[var(--color-hairline)] bg-[var(--color-canvas)] text-xs text-[var(--color-ink-secondary)] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
                  {remainingForFreeShip === 0 ? (
                    <span className="font-medium text-[var(--color-accent)]">
                      Your order qualifies for free US shipping.
                    </span>
                  ) : (
                    <span>
                      Add <strong>${remainingForFreeShip.toFixed(2)}</strong> more for free US shipping.
                    </span>
                  )}
                </div>
              )}

              {cartItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-medium text-[var(--color-ink)]">
                    Your cart is empty
                  </p>
                  <p className="text-sm text-[var(--color-ink-secondary)] max-w-xs mx-auto leading-relaxed">
                    Click Add to Cart on any product across Cars, Helmets, Phones, Gaming, Home, or
                    Fashion to check out or compare prices.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--color-hairline)]">
                  {cartItems.map((entry) => {
                    const product = products.find((p) => p.id === entry.productId);
                    if (!product) return null;
                    const lowest = getLowestMerchantOffer(product);
                    return (
                      <li key={entry.productId} className="py-4 first:pt-0 flex gap-3.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspectProduct(product);
                          }}
                          className="w-20 h-16 rounded-md overflow-hidden border border-[var(--color-hairline)] bg-[var(--color-surface-muted)] shrink-0 cursor-pointer"
                        >
                          <ResilientImage
                            src={product.image}
                            alt={product.imageAlt}
                            fallbackTitle={product.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-[var(--color-ink)] leading-snug line-clamp-2">
                              {product.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(entry.productId)}
                              aria-label={`Remove ${product.name} from cart`}
                              className="p-1 text-[var(--color-ink-muted)] hover:text-red-700 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="inline-flex items-center border border-[var(--color-hairline-strong)] rounded-md bg-[var(--color-canvas)]">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(entry.productId, -1)}
                                aria-label="Decrease quantity"
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[var(--color-surface-muted)] cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-8 text-center text-xs font-medium tabular-nums">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(entry.productId, 1)}
                                aria-label="Increase quantity"
                                className="w-7 h-7 inline-flex items-center justify-center hover:bg-[var(--color-surface-muted)] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <span className="text-sm font-semibold text-[var(--color-ink)] tabular-nums">
                              {formatCurrency(lowest.price * entry.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {cartItems.length > 0 && (
                <div className="pt-4 border-t border-[var(--color-hairline)] space-y-2">
                  <label htmlFor="cart-promo" className="block text-xs font-medium text-[var(--color-ink)]">
                    Apply voucher code (e.g., WELCOME25, PRIME10US)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cart-promo"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="WELCOME25"
                      className="flex-1 h-9 px-3 text-xs font-mono rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="h-9 px-3.5 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] hover:border-[var(--color-ink)] rounded-md cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {promoFeedback && (
                    <p
                      className={`text-xs ${
                        totals.appliedVoucherCode ? 'text-[var(--color-accent)]' : 'text-red-700'
                      }`}
                    >
                      {promoFeedback}
                    </p>
                  )}
                </div>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="px-6 py-5 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3">
                <div className="space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[var(--color-ink-secondary)]">
                    <span>Subtotal</span>
                    <span>${totals.subtotal.toFixed(2)}</span>
                  </div>
                  {totals.voucherDiscount > 0 && (
                    <div className="flex justify-between text-[var(--color-accent)]">
                      <span>Voucher ({totals.appliedVoucherCode})</span>
                      <span>-${totals.voucherDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[var(--color-ink-secondary)]">
                    <span>US Shipping</span>
                    <span>{totals.shippingUsd === 0 ? 'FREE' : `$${totals.shippingUsd.toFixed(2)}`}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[var(--color-ink)] pt-1.5 border-t border-[var(--color-hairline)]">
                    <span>Total</span>
                    <span>${totals.totalUsd.toFixed(2)}</span>
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="flex-1 h-10 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="h-10 px-3.5 text-sm text-[var(--color-ink-secondary)] border border-[var(--color-hairline-strong)] rounded-md hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleCheckoutSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <p className="text-xs text-[var(--color-ink-secondary)] bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md p-3">
                Preview order mode: places a local order record inside your Account &gt; Orders list
                with no real card charge. Connect Stripe for live payments.
              </p>

              {addresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[var(--color-ink)]">Shipping address</p>
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer text-xs ${
                        selectedAddressId === addr.id
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/35'
                          : 'border-[var(--color-hairline)] bg-[var(--color-canvas)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="ship-addr"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-0.5 accent-[var(--color-accent)]"
                      />
                      <div>
                        <p className="font-semibold text-[var(--color-ink)]">
                          {addr.fullName} · {addr.label}
                        </p>
                        <p className="text-[var(--color-ink-secondary)]">
                          {addr.street}
                          {addr.apt ? `, ${addr.apt}` : ''}, {addr.city}, {addr.state} {addr.zip}
                        </p>
                      </div>
                    </label>
                  ))}
                  <label className="flex items-center gap-2 text-xs text-[var(--color-accent)] font-medium cursor-pointer">
                    <input
                      type="radio"
                      name="ship-addr"
                      checked={selectedAddressId === 'new'}
                      onChange={() => setSelectedAddressId('new')}
                      className="accent-[var(--color-accent)]"
                    />
                    Ship to a new US address
                  </label>
                </div>
              )}

              {(addresses.length === 0 || selectedAddressId === 'new') && (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="chk-name" className="block text-xs font-medium mb-1">Full name</label>
                    <input
                      id="chk-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                    />
                    {errors.fullName && <p className="text-xs text-red-700 mt-0.5">{errors.fullName}</p>}
                  </div>
                  <div>
                    <label htmlFor="chk-street" className="block text-xs font-medium mb-1">US street address</label>
                    <input
                      id="chk-street"
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="742 Evergreen Ave"
                      className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                    />
                    {errors.street && <p className="text-xs text-red-700 mt-0.5">{errors.street}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="chk-city" className="block text-xs font-medium mb-1">City</label>
                      <input
                        id="chk-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Austin"
                        className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                      />
                      {errors.city && <p className="text-xs text-red-700 mt-0.5">{errors.city}</p>}
                    </div>
                    <div>
                      <label htmlFor="chk-apt" className="block text-xs font-medium mb-1">Apt / Suite (opt.)</label>
                      <input
                        id="chk-apt"
                        type="text"
                        value={apt}
                        onChange={(e) => setApt(e.target.value)}
                        placeholder="Apt 4B"
                        className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="chk-state" className="block text-xs font-medium mb-1">State</label>
                      <select
                        id="chk-state"
                        value={stateCode}
                        onChange={(e) => setStateCode(e.target.value)}
                        className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                      >
                        {US_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="chk-zip" className="block text-xs font-medium mb-1">ZIP Code</label>
                      <input
                        id="chk-zip"
                        type="text"
                        value={zip}
                        onChange={(e) => setZip(e.target.value)}
                        placeholder="78701"
                        className="w-full h-9 px-3 text-sm font-mono rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                      />
                      {errors.zip && <p className="text-xs text-red-700 mt-0.5">{errors.zip}</p>}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-medium mb-1">US Phone</label>
                    <input
                      id="chk-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(512) 555-0199"
                      className="w-full h-9 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)]"
                    />
                    {errors.phone && <p className="text-xs text-red-700 mt-0.5">{errors.phone}</p>}
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-[var(--color-hairline)]">
                <p className="text-xs font-medium text-[var(--color-ink)]">Payment method</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['Card Preview', 'Cash on Delivery'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`h-9 text-xs font-medium rounded-md border cursor-pointer ${
                        paymentMethod === method
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                          : 'border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)]'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3">
              <div className="flex justify-between text-sm font-semibold tabular-nums">
                <span>Order Total ({totals.itemCount} items)</span>
                <span>${totals.totalUsd.toFixed(2)}</span>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="h-10 px-4 text-sm font-medium border border-[var(--color-hairline-strong)] rounded-md cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Place Order
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
