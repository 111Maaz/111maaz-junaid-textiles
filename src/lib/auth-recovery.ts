import { getSupabaseOrNull } from './supabase';

function clearRecoveryParamsFromUrl(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete('code');
  url.hash = '';
  window.history.replaceState({}, '', `${url.pathname}${url.search}`);
}

/**
 * Consumes Supabase password-recovery tokens from the current URL (PKCE ?code= or hash)
 * and returns whether a session is available to call updateUser({ password }).
 */
export async function establishPasswordRecoverySession(): Promise<boolean> {
  const supabase = getSupabaseOrNull();
  if (!supabase) return false;

  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return false;
    clearRecoveryParamsFromUrl();
    return true;
  }

  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  const hashType = hashParams.get('type');

  if (hashType === 'recovery' || hashParams.get('access_token')) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      clearRecoveryParamsFromUrl();
      return true;
    }
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  return Boolean(session);
}
