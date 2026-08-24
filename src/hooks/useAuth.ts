import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getSupabaseOrNull } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/lib/config';
import { getPasswordResetRedirectUrl } from '@/lib/auth-redirect';
import { normalizeAuthEmail } from '@/lib/auth-errors';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<unknown>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdmin = useCallback(async (userId: string) => {
    const supabase = getSupabaseOrNull();
    if (!supabase) return false;

    const { data } = await supabase
      .from('admin_users')
      .select('id')
      .eq('id', userId)
      .single();

    return Boolean(data);
  }, []);

  const applySession = useCallback(
    async (nextSession: Session | null) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (nextSession?.user) {
        setIsAdmin(await checkAdmin(nextSession.user.id));
      } else {
        setIsAdmin(false);
      }
    },
    [checkAdmin]
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseOrNull();
    if (!supabase) return;

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return;
      await applySession(initialSession);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      await applySession(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applySession]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizeAuthEmail(email),
        password,
      });
      if (error) throw error;

      const admin = await checkAdmin(data.user.id);
      if (!admin) {
        await supabase.auth.signOut();
        throw new Error('You do not have admin access.');
      }

      await applySession(data.session);
      return data;
    },
    [applySession, checkAdmin]
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseOrNull();
    if (!supabase) return;
    await supabase.auth.signOut();
    await applySession(null);
  }, [applySession]);

  const requestPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabaseOrNull();
    if (!supabase) throw new Error('Supabase not configured');

    const redirectTo = getPasswordResetRedirectUrl();
    const { error } = await supabase.auth.resetPasswordForEmail(normalizeAuthEmail(email), {
      redirectTo,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const supabase = getSupabaseOrNull();
    if (!supabase) throw new Error('Supabase not configured');

    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);

  const value = useMemo(
    () => ({
      user,
      session,
      isAdmin,
      loading,
      signIn,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [user, session, isAdmin, loading, signIn, signOut, requestPasswordReset, updatePassword]
  );

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
