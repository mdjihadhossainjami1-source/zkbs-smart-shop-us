import { CustomerGender } from '../types';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
  label: string;
}

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function formatCountdown(expiresAtIso: string, nowMs = Date.now()): CountdownParts {
  const targetMs = Date.parse(expiresAtIso);
  if (!Number.isFinite(targetMs) || targetMs <= nowMs) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      expired: true,
      label: '00:00:00',
    };
  }
  const totalSeconds = Math.floor((targetMs - nowMs) / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const label =
    days > 0
      ? `${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
      : `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return { days, hours, minutes, seconds, expired: false, label };
}

export function normalizeUsPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  const stripped = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (stripped.length !== 10) return input.trim();
  return `+1 (${stripped.slice(0, 3)}) ${stripped.slice(3, 6)}-${stripped.slice(6)}`;
}

export function isValidUsPhone(input: string): boolean {
  const digits = input.replace(/\D/g, '');
  const stripped = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  return stripped.length === 10 && !/^0/.test(stripped) && !/^1/.test(stripped);
}

export function isValidEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.trim());
}

export interface CustomerProfileDraft {
  name: string;
  email: string;
  phone: string;
  bio: string;
  gender: CustomerGender;
  birthday: string;
}

export function validateCustomerProfile(input: CustomerProfileDraft): {
  valid: boolean;
  errors: Partial<Record<'name' | 'email' | 'phone' | 'bio', string>>;
} {
  const errors: Partial<Record<'name' | 'email' | 'phone' | 'bio', string>> = {};
  if (!input.name.trim()) {
    errors.name = 'Enter your full name.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (input.phone.trim() && !isValidUsPhone(input.phone)) {
    errors.phone = 'Enter a valid 10-digit US phone number (e.g. (555) 234-5678).';
  }
  if (input.bio.length > 280) {
    errors.bio = 'Keep your bio under 280 characters.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export interface VoucherFormDraft {
  code: string;
  title: string;
  discountLabel: string;
  minSpend: string;
  hoursValid: string;
}

export function validateVoucherForm(input: VoucherFormDraft): {
  valid: boolean;
  errors: Partial<Record<'code' | 'title' | 'discountLabel' | 'hoursValid', string>>;
} {
  const errors: Partial<Record<'code' | 'title' | 'discountLabel' | 'hoursValid', string>> = {};
  const cleanCode = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,20}$/.test(cleanCode)) {
    errors.code = 'Use 3–20 letters, numbers, dashes, or underscores.';
  }
  if (!input.title.trim()) {
    errors.title = 'Enter a voucher title.';
  }
  if (!input.discountLabel.trim()) {
    errors.discountLabel = 'Enter a discount label (e.g. $20 Off or 15% Off).';
  }
  const hrs = Number(input.hoursValid);
  if (!Number.isFinite(hrs) || hrs < 1 || hrs > 2160) {
    errors.hoursValid = 'Duration must be between 1 and 2,160 hours.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}
