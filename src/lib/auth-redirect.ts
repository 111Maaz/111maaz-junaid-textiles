import { config } from './config';

/** Password-reset email redirect — always derived from VITE_SITE_URL (build-time env). */
export function getPasswordResetRedirectUrl(): string {
  const base = config.siteUrl.replace(/\/$/, '');
  return `${base}/admin/reset-password`;
}
