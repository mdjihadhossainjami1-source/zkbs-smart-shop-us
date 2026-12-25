import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  Settings,
  ShieldCheck,
  Ticket,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CustomerGender,
  CustomerProfile,
  CustomerSettings,
  ReturnRequest,
  ShippingAddress,
  StoreOrder,
  VoucherItem,
} from '../types';
import {
  formatCountdown,
  isValidEmail,
  isValidUsPhone,
  normalizeUsPhone,
  validateCustomerProfile,
} from '../utils/engagement';
import { US_STATES, validateReturnRequest, validateShippingAddress } from '../utils/marketplace';

export type AccountTab = 'profile' | 'orders' | 'returns' | 'shipping' | 'verify' | 'vouchers' | 'settings';

interface CustomerAccountModalProps {
  open: boolean;
  initialTab?: AccountTab;
  profile: CustomerProfile;
  vouchers: VoucherItem[];
  orders: StoreOrder[];
  returns: ReturnRequest[];
  addresses: ShippingAddress[];
  copiedCode: string | null;
  onClose: () => void;
  onSaveProfile: (next: CustomerProfile) => void;
  onCopyAndClaimVoucher: (code: string) => void;
  onAddAddress: (addr: ShippingAddress) => void;
  onSetDefaultAddress: (id: string) => void;
  onDeleteAddress: (id: string) => void;
  onSubmitReturn: (req: ReturnRequest) => void;
  onSignOut: () => void;
}

const GENDERS: CustomerGender[] = ['Prefer not to say', 'Female', 'Male', 'Non-binary'];

export function CustomerAccountModal({
  open,
  initialTab = 'profile',
  profile,
  vouchers,
  orders,
  returns,
  addresses,
  copiedCode,
  onClose,
  onSaveProfile,
  onCopyAndClaimVoucher,
  onAddAddress,
  onSetDefaultAddress,
  onDeleteAddress,
  onSubmitReturn,
  onSignOut,
}: CustomerAccountModalProps) {
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [bio, setBio] = useState(profile.bio);
  const [gender, setGender] = useState<CustomerGender>(profile.gender);
  const [birthday, setBirthday] = useState(profile.birthday);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState(false);

  const [retOrderId, setRetOrderId] = useState('');
  const [retType, setRetType] = useState<'Refund' | 'Exchange'>('Refund');
  const [retReason, setRetReason] = useState('Wrong size or model');
  const [retNote, setRetNote] = useState('');
  const [retErrors, setRetErrors] = useState<Record<string, string>>({});

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(profile.name);
  const [addrStreet, setAddrStreet] = useState('');
  const [addrApt, setAddrApt] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('TX');
  const [addrZip, setAddrZip] = useState('');
  const [addrPhone, setAddrPhone] = useState(profile.phone);
  const [addrErrors, setAddrErrors] = useState<Record<string, string>>({});

  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [emailPreviewCode, setEmailPreviewCode] = useState<string | null>(null);
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [emailVerifyMsg, setEmailVerifyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);

  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [phonePreviewCode, setPhonePreviewCode] = useState<string | null>(null);
  const [phoneOtpInput, setPhoneOtpInput] = useState('');
  const [phoneVerifyMsg, setPhoneVerifyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [phoneBusy, setPhoneBusy] = useState(false);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setName(profile.name);
    setEmail(profile.email);
    setPhone(profile.phone);
    setBio(profile.bio);
    setGender(profile.gender);
    setBirthday(profile.birthday);
    setFormErrors({});
    setSavedFeedback(null);
    setGoogleNotice(false);
  }, [open, initialTab, profile]);

  useEffect(() => {
    if (!open || activeTab !== 'vouchers') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, activeTab]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleSaveProfileForm(event: FormEvent) {
    event.preventDefault();
    const validation = validateCustomerProfile({ name, email, phone, bio, gender, birthday });
    if (!validation.valid) {
      setFormErrors(validation.errors as Record<string, string>);
      setSavedFeedback(null);
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim() ? normalizeUsPhone(phone) : '';
    const emailChanged = cleanEmail !== profile.email.toLowerCase();
    const phoneChanged = cleanPhone !== profile.phone;

    onSaveProfile({
      ...profile,
      name: name.trim(),
      email: cleanEmail,
      emailVerified: emailChanged ? false : profile.emailVerified,
      phone: cleanPhone,
      phoneVerified: phoneChanged ? false : profile.phoneVerified,
      bio: bio.trim(),
      gender,
      birthday,
    });
    setPhone(cleanPhone);
    setFormErrors({});
    setSavedFeedback('Profile saved.');
  }

  async function handleSendOtp(type: 'email' | 'phone') {
    const rawTarget = type === 'email' ? profile.email || email : profile.phone || phone;
    if (type === 'email' && !isValidEmail(rawTarget)) {
      setEmailVerifyMsg({ ok: false, text: 'Save a valid email address first.' });
      return;
    }
    if (type === 'phone' && !isValidUsPhone(rawTarget)) {
      setPhoneVerifyMsg({ ok: false, text: 'Save a valid 10-digit US phone number first.' });
      return;
    }
    const normalizedTarget = type === 'phone' ? normalizeUsPhone(rawTarget) : rawTarget.trim().toLowerCase();

    if (type === 'email') {
      setEmailBusy(true);
      setEmailVerifyMsg(null);
    } else {
      setPhoneBusy(true);
      setPhoneVerifyMsg(null);
    }

    try {
      const res = await fetch('/api/customer/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, target: normalizedTarget }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        previewCode?: string;
        note?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        const msg = { ok: false, text: data.error ?? 'Could not send verification code.' };
        if (type === 'email') setEmailVerifyMsg(msg);
        else setPhoneVerifyMsg(msg);
        return;
      }
      if (type === 'email') {
        setEmailCodeSent(true);
        setEmailPreviewCode(data.previewCode ?? null);
        setEmailVerifyMsg({ ok: true, text: data.note ?? 'Verification code generated.' });
      } else {
        setPhoneCodeSent(true);
        setPhonePreviewCode(data.previewCode ?? null);
        setPhoneVerifyMsg({ ok: true, text: data.note ?? 'Verification code generated.' });
      }
    } catch {
      const msg = { ok: false, text: 'Network error while generating code.' };
      if (type === 'email') setEmailVerifyMsg(msg);
      else setPhoneVerifyMsg(msg);
    } finally {
      if (type === 'email') setEmailBusy(false);
      else setPhoneBusy(false);
    }
  }

  async function handleConfirmOtp(type: 'email' | 'phone') {
    const rawTarget = type === 'email' ? profile.email || email : profile.phone || phone;
    const normalizedTarget = type === 'phone' ? normalizeUsPhone(rawTarget) : rawTarget.trim().toLowerCase();
    const code = (type === 'email' ? emailOtpInput : phoneOtpInput).trim();

    if (type === 'email') {
      setEmailBusy(true);
      setEmailVerifyMsg(null);
    } else {
      setPhoneBusy(true);
      setPhoneVerifyMsg(null);
    }

    try {
      const res = await fetch('/api/customer/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, target: normalizedTarget, code }),
      });
      const data = (await res.json()) as { ok?: boolean; verified?: boolean; error?: string };
      if (!res.ok || !data.verified) {
        const msg = { ok: false, text: data.error ?? 'Invalid code.' };
        if (type === 'email') setEmailVerifyMsg(msg);
        else setPhoneVerifyMsg(msg);
        return;
      }
      onSaveProfile({
        ...profile,
        email: type === 'email' ? normalizedTarget : profile.email,
        phone: type === 'phone' ? normalizedTarget : profile.phone,
        emailVerified: type === 'email' ? true : profile.emailVerified,
        phoneVerified: type === 'phone' ? true : profile.phoneVerified,
      });
      if (type === 'email') {
        setEmailCodeSent(false);
        setEmailOtpInput('');
        setEmailPreviewCode(null);
        setEmailVerifyMsg({ ok: true, text: 'Email address verified.' });
      } else {
        setPhoneCodeSent(false);
        setPhoneOtpInput('');
        setPhonePreviewCode(null);
        setPhoneVerifyMsg({ ok: true, text: 'US phone number verified.' });
      }
    } catch {
      const msg = { ok: false, text: 'Network error while verifying code.' };
      if (type === 'email') setEmailVerifyMsg(msg);
      else setPhoneVerifyMsg(msg);
    } finally {
      if (type === 'email') setEmailBusy(false);
      else setPhoneBusy(false);
    }
  }

  function toggleSetting(key: keyof CustomerSettings) {
    onSaveProfile({
      ...profile,
      settings: {
        ...profile.settings,
        [key]: !profile.settings[key],
      },
    });
  }

  const activeVouchers = vouchers.filter((v) => v.active);

  const tabs: Array<{ id: AccountTab; label: string; icon: typeof User }> = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
    { id: 'returns', label: 'Returns', icon: RotateCcw },
    { id: 'shipping', label: 'Shipping', icon: MapPin },
    { id: 'verify', label: 'Verify', icon: ShieldCheck },
    { id: 'vouchers', label: 'Vouchers', icon: Ticket },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  function handleAddAddressForm(event: FormEvent) {
    event.preventDefault();
    const check = validateShippingAddress({
      fullName: addrName,
      street: addrStreet,
      city: addrCity,
      state: addrState,
      zip: addrZip,
      phone: addrPhone,
    });
    if (!check.valid) {
      setAddrErrors(check.errors as Record<string, string>);
      return;
    }
    onAddAddress({
      id: `addr-${Date.now()}`,
      label: addrLabel.trim() || 'Home',
      fullName: addrName.trim(),
      street: addrStreet.trim(),
      apt: addrApt.trim() || undefined,
      city: addrCity.trim(),
      state: addrState,
      zip: addrZip.trim(),
      phone: addrPhone.trim(),
      isDefault: addresses.length === 0,
    });
    setAddrStreet('');
    setAddrApt('');
    setAddrCity('');
    setAddrZip('');
    setAddrErrors({});
  }

  function handleSubmitReturnForm(event: FormEvent) {
    event.preventDefault();
    const check = validateReturnRequest({
      orderId: retOrderId || orders[0]?.id || '',
      reason: retReason,
      note: retNote,
    });
    if (!check.valid) {
      setRetErrors(check.errors);
      return;
    }
    onSubmitReturn({
      id: `RET-${Math.floor(1000 + Math.random() * 9000)}`,
      orderId: retOrderId || orders[0].id,
      type: retType,
      reason: retReason,
      note: retNote.trim(),
      status: 'Requested — Pending Review',
      createdAt: new Date().toISOString(),
    });
    setRetNote('');
    setRetErrors({});
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[800px] max-h-[90vh] flex flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[var(--color-hairline)] flex items-center justify-between gap-4 bg-[var(--color-canvas)]">
          <div>
            <h2
              id="account-modal-title"
              className="font-display text-xl sm:text-2xl font-medium text-[var(--color-ink)]"
            >
              {profile.name ? `Hi, ${profile.name.split(' ')[0]}` : 'Customer Account'}
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 flex items-center gap-2">
              <span>{profile.email || 'Complete your US shopper profile'}</span>
              {profile.emailVerified && (
                <span className="inline-flex items-center gap-0.5 text-[var(--color-accent)] font-medium">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  Email verified
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 sm:px-6 pt-3 border-b border-[var(--color-hairline)] flex flex-wrap sm:flex-nowrap items-center gap-0.5 sm:gap-1 overflow-x-auto bg-[var(--color-surface)]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2.5 text-xs sm:text-[13px] font-medium border-b-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--color-accent)] text-[var(--color-accent)]'
                    : 'border-transparent text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'profile' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setGoogleNotice(true)}
                  className="w-full h-11 px-4 rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-canvas)] hover:border-[var(--color-ink)] text-sm font-medium text-[var(--color-ink)] inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                    />
                  </svg>
                  Continue with Google
                </button>
                {googleNotice && (
                  <p className="text-xs text-[var(--color-ink-secondary)] bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md p-3">
                    Google Sign-In requires connecting Google OAuth or Firebase Authentication on
                    this app. For now, save your name, email, and US phone below and verify them
                    in the Verify tab.
                  </p>
                )}
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-1 border-t border-[var(--color-hairline)]" />
                <span className="px-3 text-xs text-[var(--color-ink-muted)]">
                  or edit your shopper profile
                </span>
                <div className="flex-1 border-t border-[var(--color-hairline)]" />
              </div>

              <form onSubmit={handleSaveProfileForm} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="cust-name" className="block text-sm font-medium text-[var(--color-ink)]">
                      Full name
                    </label>
                    <input
                      id="cust-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)]"
                    />
                    {formErrors.name && <p className="text-xs text-red-700">{formErrors.name}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cust-email" className="block text-sm font-medium text-[var(--color-ink)]">
                      Email address
                    </label>
                    <input
                      id="cust-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)]"
                    />
                    {formErrors.email && <p className="text-xs text-red-700">{formErrors.email}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5 sm:col-span-1">
                    <label htmlFor="cust-phone" className="block text-sm font-medium text-[var(--color-ink)]">
                      US phone number
                    </label>
                    <input
                      id="cust-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(555) 234-5678"
                      className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)]"
                    />
                    {formErrors.phone && <p className="text-xs text-red-700">{formErrors.phone}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cust-gender" className="block text-sm font-medium text-[var(--color-ink)]">
                      Gender
                    </label>
                    <select
                      id="cust-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as CustomerGender)}
                      className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)] cursor-pointer"
                    >
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cust-birthday" className="block text-sm font-medium text-[var(--color-ink)]">
                      Birthday
                    </label>
                    <input
                      id="cust-birthday"
                      type="date"
                      value={birthday}
                      onChange={(e) => setBirthday(e.target.value)}
                      className="w-full h-10 px-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="cust-bio" className="block text-sm font-medium text-[var(--color-ink)]">
                      Bio
                    </label>
                    <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                      {bio.length}/280
                    </span>
                  </div>
                  <textarea
                    id="cust-bio"
                    rows={3}
                    maxLength={280}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share your favorite gear categories or US shopping notes..."
                    className="w-full p-3 text-sm rounded-md bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] focus:outline-none focus:border-[var(--color-accent)]"
                  />
                  {formErrors.bio && <p className="text-xs text-red-700">{formErrors.bio}</p>}
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  {savedFeedback ? (
                    <span className="text-sm text-[var(--color-accent)] font-medium inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      {savedFeedback}
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--color-ink-muted)]">
                      Saved locally in this browser.
                    </span>
                  )}

                  <button
                    type="submit"
                    className="h-10 px-5 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-[var(--color-hairline-strong)] rounded-lg bg-[var(--color-canvas)]">
                  <Package className="w-7 h-7 mx-auto text-[var(--color-ink-muted)]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[var(--color-ink)]">No orders yet</p>
                  <p className="text-xs text-[var(--color-ink-secondary)] max-w-xs mx-auto">
                    Add products to your Cart and place a preview order to track status and request
                    returns or exchanges here.
                  </p>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[var(--color-hairline)]">
                      <div>
                        <p className="text-sm font-semibold text-[var(--color-ink)] font-mono">
                          Order #{order.id}
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                          {new Date(order.placedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}{' '}
                          · {order.paymentMethod} · Tracking {order.trackingNumber}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[var(--color-accent)]">
                        {order.status}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[var(--color-ink-secondary)]">
                      {order.items.map((item) => (
                        <li key={`${order.id}-${item.productId}`} className="flex justify-between gap-2 tabular-nums">
                          <span className="truncate">
                            {item.quantity}× {item.name}
                          </span>
                          <span className="font-medium text-[var(--color-ink)] shrink-0">
                            ${(item.priceUsd * item.quantity).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-hairline)]">
                      <span className="text-xs text-[var(--color-ink-secondary)] tabular-nums">
                        Ship to: {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                        {order.shippingAddress.zip} · Total{' '}
                        <strong className="text-[var(--color-ink)]">${order.totalUsd.toFixed(2)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRetOrderId(order.id);
                          setActiveTab('returns');
                        }}
                        className="text-xs font-medium text-[var(--color-accent)] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Request Refund / Exchange
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="space-y-5">
              <form
                onSubmit={handleSubmitReturnForm}
                className="p-4 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3"
              >
                <p className="text-sm font-semibold text-[var(--color-ink)]">
                  Submit Refund or Exchange Request
                </p>
                {orders.length === 0 ? (
                  <p className="text-xs text-[var(--color-ink-secondary)]">
                    Place an order from your Cart first to request a refund or exchange.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        aria-label="Order for return"
                        value={retOrderId || orders[0].id}
                        onChange={(e) => setRetOrderId(e.target.value)}
                        className="h-9 px-2.5 text-xs font-mono rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                      >
                        {orders.map((o) => (
                          <option key={o.id} value={o.id}>
                            #{o.id} (${o.totalUsd.toFixed(2)})
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Request type"
                        value={retType}
                        onChange={(e) => setRetType(e.target.value as 'Refund' | 'Exchange')}
                        className="h-9 px-2.5 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                      >
                        <option value="Refund">Refund</option>
                        <option value="Exchange">Exchange</option>
                      </select>
                      <select
                        aria-label="Return reason"
                        value={retReason}
                        onChange={(e) => setRetReason(e.target.value)}
                        className="h-9 px-2.5 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                      >
                        <option value="Wrong size or model">Wrong size or model</option>
                        <option value="Item damaged in shipping">Item damaged in shipping</option>
                        <option value="Changed mind">Changed mind</option>
                        <option value="Missing parts">Missing parts</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={retNote}
                      onChange={(e) => setRetNote(e.target.value)}
                      placeholder="Tell us what you need refunded or exchanged..."
                      className="w-full p-2.5 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                    />
                    {retErrors.note && <p className="text-xs text-red-700">{retErrors.note}</p>}
                    <button
                      type="submit"
                      className="h-9 px-4 text-xs font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-md cursor-pointer"
                    >
                      Submit Request
                    </button>
                  </>
                )}
              </form>

              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                  Return &amp; Refund History ({returns.length})
                </p>
                {returns.length === 0 ? (
                  <p className="text-xs text-[var(--color-ink-secondary)]">
                    No return or exchange requests filed.
                  </p>
                ) : (
                  returns.map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] flex flex-col gap-1 text-xs"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold text-[var(--color-ink)]">
                          {req.type} · Order #{req.orderId} ({req.id})
                        </span>
                        <span className="text-[var(--color-accent)] font-medium">{req.status}</span>
                      </div>
                      <p className="text-[var(--color-ink-secondary)]">
                        {req.reason} — {req.note}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="space-y-5">
              {addresses.length > 0 && (
                <div className="space-y-2.5">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-4 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[var(--color-ink)]">
                          {addr.fullName} · {addr.label}
                          {addr.isDefault && (
                            <span className="ml-2 text-[var(--color-accent)]">Default</span>
                          )}
                        </p>
                        <p className="text-[var(--color-ink-secondary)]">
                          {addr.street}
                          {addr.apt ? `, ${addr.apt}` : ''}, {addr.city}, {addr.state} {addr.zip}
                        </p>
                        <p className="text-[var(--color-ink-muted)]">{addr.phone}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => onSetDefaultAddress(addr.id)}
                            className="text-[var(--color-accent)] hover:underline cursor-pointer"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteAddress(addr.id)}
                          aria-label={`Delete ${addr.label} address`}
                          className="p-1 text-[var(--color-ink-muted)] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleAddAddressForm}
                className="p-4 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3"
              >
                <p className="text-sm font-semibold text-[var(--color-ink)]">Add US Shipping Address</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home, Office)"
                    className="h-9 px-3 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                  />
                  <input
                    type="text"
                    value={addrName}
                    onChange={(e) => setAddrName(e.target.value)}
                    placeholder="Recipient full name"
                    className="h-9 px-3 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                  />
                </div>
                <input
                  type="text"
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Street address"
                  className="w-full h-9 px-3 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={addrApt}
                    onChange={(e) => setAddrApt(e.target.value)}
                    placeholder="Apt (opt.)"
                    className="h-9 px-3 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                  />
                  <input
                    type="text"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="h-9 px-3 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                  />
                  <select
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    className="h-9 px-2 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                  >
                    {US_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={addrZip}
                    onChange={(e) => setAddrZip(e.target.value)}
                    placeholder="ZIP"
                    className="h-9 px-3 text-xs font-mono rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                  />
                </div>
                <input
                  type="tel"
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="US phone number"
                  className="w-full h-9 px-3 text-xs rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                />
                {Object.values(addrErrors)[0] && (
                  <p className="text-xs text-red-700">{Object.values(addrErrors)[0]}</p>
                )}
                <button
                  type="submit"
                  className="h-9 px-4 text-xs font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] rounded-md cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {activeTab === 'verify' && (
            <div className="space-y-5">
              <p className="text-xs text-[var(--color-ink-secondary)] bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md p-3">
                Preview verification mode is active: 6-digit OTP codes appear right below until
                external email/SMS delivery is connected.
              </p>

              <div className="p-5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-ink)]">Email verification</p>
                      <p className="text-xs text-[var(--color-ink-muted)] truncate">
                        {profile.email || 'Add your email in the Profile tab first'}
                      </p>
                    </div>
                  </div>
                  {profile.emailVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--color-accent-soft)] text-[var(--color-accent)] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={emailBusy}
                      onClick={() => handleSendOtp('email')}
                      className="h-9 px-3.5 text-xs font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] disabled:opacity-50 rounded-md cursor-pointer shrink-0"
                    >
                      {emailCodeSent ? 'Resend Code' : 'Send Code'}
                    </button>
                  )}
                </div>

                {emailCodeSent && !profile.emailVerified && (
                  <div className="space-y-2.5 pt-2 border-t border-[var(--color-hairline)]">
                    {emailPreviewCode && (
                      <p className="text-xs font-mono text-[var(--color-accent)] bg-[var(--color-accent-soft)] px-3 py-1.5 rounded-md inline-block">
                        Preview OTP: <strong>{emailPreviewCode}</strong>
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={emailOtpInput}
                        onChange={(e) => setEmailOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit code"
                        aria-label="Email verification code"
                        className="flex-1 h-10 px-3 text-sm font-mono tracking-widest rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                      />
                      <button
                        type="button"
                        disabled={emailBusy || emailOtpInput.length !== 6}
                        onClick={() => handleConfirmOtp('email')}
                        className="h-10 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-50 rounded-md cursor-pointer"
                      >
                        Verify Email
                      </button>
                    </div>
                  </div>
                )}

                {emailVerifyMsg && (
                  <p className={`text-xs ${emailVerifyMsg.ok ? 'text-[var(--color-accent)]' : 'text-red-700'}`}>
                    {emailVerifyMsg.text}
                  </p>
                )}
              </div>

              <div className="p-5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Phone className="w-4 h-4 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-ink)]">
                        US phone verification
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)] truncate">
                        {profile.phone || 'Add your US +1 phone number in the Profile tab first'}
                      </p>
                    </div>
                  </div>
                  {profile.phoneVerified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--color-accent-soft)] text-[var(--color-accent)] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={phoneBusy}
                      onClick={() => handleSendOtp('phone')}
                      className="h-9 px-3.5 text-xs font-medium text-white bg-[var(--color-ink)] hover:bg-[#2a2c30] disabled:opacity-50 rounded-md cursor-pointer shrink-0"
                    >
                      {phoneCodeSent ? 'Resend Code' : 'Send Code'}
                    </button>
                  )}
                </div>

                {phoneCodeSent && !profile.phoneVerified && (
                  <div className="space-y-2.5 pt-2 border-t border-[var(--color-hairline)]">
                    {phonePreviewCode && (
                      <p className="text-xs font-mono text-[var(--color-accent)] bg-[var(--color-accent-soft)] px-3 py-1.5 rounded-md inline-block">
                        Preview OTP: <strong>{phonePreviewCode}</strong>
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={phoneOtpInput}
                        onChange={(e) => setPhoneOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit code"
                        aria-label="Phone verification code"
                        className="flex-1 h-10 px-3 text-sm font-mono tracking-widest rounded-md bg-[var(--color-surface)] border border-[var(--color-hairline-strong)]"
                      />
                      <button
                        type="button"
                        disabled={phoneBusy || phoneOtpInput.length !== 6}
                        onClick={() => handleConfirmOtp('phone')}
                        className="h-10 px-4 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-50 rounded-md cursor-pointer"
                      >
                        Verify Phone
                      </button>
                    </div>
                  </div>
                )}

                {phoneVerifyMsg && (
                  <p className={`text-xs ${phoneVerifyMsg.ok ? 'text-[var(--color-accent)]' : 'text-red-700'}`}>
                    {phoneVerifyMsg.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'vouchers' && (
            <div className="space-y-4">
              {activeVouchers.length === 0 ? (
                <p className="text-sm text-[var(--color-ink-muted)] py-8 text-center">
                  No active vouchers right now. Check back soon!
                </p>
              ) : (
                activeVouchers.map((voucher) => {
                  const countdown = formatCountdown(voucher.expiresAtIso, nowMs);
                  const claimed = profile.claimedVoucherCodes.includes(voucher.code);
                  const isCopied = copiedCode === voucher.code;
                  return (
                    <div
                      key={voucher.id}
                      className="p-4 sm:p-5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-canvas)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[var(--color-accent)] bg-[var(--color-accent-soft)] px-2 py-0.5 rounded">
                            {voucher.discountLabel}
                          </span>
                          <span className="text-[var(--color-ink-muted)]">{voucher.minSpend}</span>
                          <span className="font-mono text-[var(--color-ink-secondary)] tabular-nums">
                            {countdown.expired ? 'Expired' : `Ends in ${countdown.label}`}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[var(--color-ink)]">{voucher.title}</p>
                        <p className="text-xs font-mono text-[var(--color-ink-secondary)]">
                          Code: {voucher.code}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={countdown.expired}
                        onClick={() => onCopyAndClaimVoucher(voucher.code)}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-50 rounded-md whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            {claimed ? 'Copy Code' : 'Claim & Copy'}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg bg-[var(--color-canvas)]">
                {[
                  {
                    key: 'showGiftBanner' as const,
                    title: 'Show Welcome Gift Card banner',
                    desc: 'Display the gift card offer and countdown timer on the Shop homepage.',
                  },
                  {
                    key: 'emailDealAlerts' as const,
                    title: 'US price-drop email alerts',
                    desc: 'Get notified when saved Amazon US picks drop in price.',
                  },
                  {
                    key: 'smsOrderAlerts' as const,
                    title: 'SMS voucher reminders',
                    desc: 'Receive reminders before your saved US vouchers expire.',
                  },
                  {
                    key: 'newsletterOptIn' as const,
                    title: 'Weekly verified coupon digest',
                    desc: 'One quiet Sunday roundup with tested codes.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-4 p-4 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--color-ink)]">{item.title}</p>
                      <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={profile.settings[item.key]}
                      onChange={() => toggleSetting(item.key)}
                      className="w-4 h-4 accent-[var(--color-accent)] shrink-0"
                    />
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--color-hairline)]">
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Clears your local profile details from this browser.
                </p>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="h-9 px-4 text-sm font-medium text-red-700 border border-red-200 bg-red-50/50 hover:bg-red-50 rounded-md cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
