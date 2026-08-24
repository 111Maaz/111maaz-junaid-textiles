import type { AuthError } from '@supabase/supabase-js';

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getAuthErrorMessage(error: unknown): string {
  if (!error || typeof error !== 'object' || !('message' in error)) {
    return 'Login failed. Please try again.';
  }

  const authError = error as AuthError;
  const code = authError.code ?? 'unknown';

  switch (code) {
    case 'invalid_credentials':
      return [
        'Invalid login credentials.',
        'Confirm the password is correct.',
        'If this account was invited, open the invite email and set a password first.',
        'You can also reset the password in Supabase Dashboard → Authentication → Users.',
        `(Auth code: ${code})`,
      ].join(' ');

    case 'email_not_confirmed':
      return `Email not confirmed. Check your inbox for a confirmation link. (Auth code: ${code})`;

    case 'too_many_requests':
      return `Too many login attempts. Please wait a moment and try again. (Auth code: ${code})`;

    case 'over_email_send_rate_limit':
      return 'Too many reset emails sent. Please wait a few minutes and try again.';

    default:
      return `${authError.message} (Auth code: ${code})`;
  }
}
