import { FormEvent, useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { validateAdminPassword } from '../utils/adminAuth';

interface AdminAuthGateProps {
  configured: boolean;
  envOverride: boolean;
  loading: boolean;
  errorMessage: string | null;
  onLogin: (password: string) => Promise<boolean>;
  onSetup: (password: string) => Promise<boolean>;
  onBackToStore: () => void;
}

export function AdminAuthGate({
  configured,
  envOverride,
  loading,
  errorMessage,
  onLogin,
  onSetup,
  onBackToStore,
}: AdminAuthGateProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLocalError(null);

    if (!configured) {
      const check = validateAdminPassword(password);
      if (!check.valid) {
        setLocalError(check.error ?? 'Invalid password.');
        return;
      }
      if (password.trim() !== confirmPassword.trim()) {
        setLocalError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const ok = await onSetup(password.trim());
      setSubmitting(false);
      if (ok) {
        setPassword('');
        setConfirmPassword('');
      }
      return;
    }

    if (!password.trim()) {
      setLocalError('Enter your owner password.');
      return;
    }
    setSubmitting(true);
    const ok = await onLogin(password.trim());
    setSubmitting(false);
    if (ok) {
      setPassword('');
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-md border border-[var(--color-hairline)] rounded-lg bg-[var(--color-surface)] p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="h-10 w-10 rounded-md bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center mb-3">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs text-[var(--color-ink-muted)]">Private owner access</p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--color-ink)]">
            {loading
              ? 'Checking access...'
              : configured
              ? 'Owner sign-in'
              : 'Set up owner password'}
          </h1>
          <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed">
            {configured
              ? 'This private console is hidden from public visitors and affiliates. Enter your owner password to continue.'
              : 'Create your private owner password once to lock this console. Setup disables permanently after saving.'}
          </p>
        </div>

        {!loading && (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="owner-password"
                className="block text-sm font-medium text-[var(--color-ink)]"
              >
                {configured ? 'Owner password' : 'New owner password (8+ characters)'}
              </label>
              <input
                id="owner-password"
                type="password"
                autoComplete={configured ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="Enter password"
                className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
              />
            </div>

            {!configured && (
              <div className="space-y-1.5">
                <label
                  htmlFor="owner-password-confirm"
                  className="block text-sm font-medium text-[var(--color-ink)]"
                >
                  Confirm password
                </label>
                <input
                  id="owner-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Re-enter password"
                  className="w-full h-11 px-3.5 text-sm bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md focus:outline-none focus:border-[var(--color-accent)]"
                />
              </div>
            )}

            {(localError || errorMessage) && (
              <p role="alert" className="text-xs text-red-700">
                {localError || errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 text-sm font-medium text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              {submitting
                ? 'Verifying...'
                : configured
                ? 'Unlock Admin Console'
                : 'Claim Owner Access'}
            </button>
          </form>
        )}

        {envOverride && (
          <p className="text-xs text-[var(--color-ink-muted)]">
            Protected by the server-side <span className="font-mono">ADMIN_PASSCODE</span> secret.
          </p>
        )}

        <div className="pt-4 border-t border-[var(--color-hairline)]">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Return to storefront
          </button>
        </div>
      </div>
    </div>
  );
}
