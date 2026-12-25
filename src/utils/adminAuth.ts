export const ADMIN_ROUTE_PATH = '/zkbs-owner-console';

export function isAdminRoutePath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === ADMIN_ROUTE_PATH;
}

export function validateAdminPassword(password: string): { valid: boolean; error?: string } {
  const trimmed = password.trim();
  if (trimmed.length < 8) {
    return { valid: false, error: 'Use at least 8 characters for your owner password.' };
  }
  return { valid: true };
}
