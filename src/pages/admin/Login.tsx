import { useEffect, useState } from 'react';
import { useLocation, Link } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isSupabaseConfigured } from '@/lib/config';

type LoginView = 'signin' | 'forgot' | 'sent';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<LoginView>('signin');
  const { signIn, isAdmin, loading: authLoading, requestPasswordReset } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!authLoading && isAdmin) {
      setLocation('/admin');
    }
  }, [authLoading, isAdmin, setLocation]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const hasRecoveryHash =
      window.location.hash.includes('type=recovery') ||
      window.location.hash.includes('access_token');
    const hasRecoveryCode = url.searchParams.has('code');

    if (hasRecoveryHash || hasRecoveryCode) {
      // Full navigation preserves ?code= / #hash for Supabase (wouter setLocation drops them).
      const target = `/admin/reset-password${window.location.search}${window.location.hash}`;
      if (window.location.pathname !== '/admin/reset-password') {
        window.location.replace(target);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await signIn(email, password);
      setLocation('/admin');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await requestPasswordReset(email);
      setView('sent');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="max-w-md text-center space-y-4">
          <h1 className="font-serif text-2xl">Configuration Required</h1>
          <p className="text-muted-foreground text-sm">
            Set Supabase environment variables to enable admin login.
          </p>
          <Link href="/" className="text-sm text-gold hover:underline">
            ← Back to website
          </Link>
        </div>
      </div>
    );
  }

  if (authLoading || isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground text-sm tracking-widest uppercase">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-background">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <h1 className="font-serif text-3xl mb-2">Admin</h1>
          <p className="text-sm text-muted-foreground">Junaid Textiles</p>
        </div>

        {view === 'signin' && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setView('forgot');
                  }}
                  className="text-xs text-gold hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        )}

        {view === 'forgot' && (
          <form onSubmit={handleForgotSubmit} className="space-y-5">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Enter your admin email and we&apos;ll send you a link to reset your password.
            </p>

            <div className="space-y-2">
              <Label htmlFor="reset-email">Email</Label>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setView('signin');
              }}
              className="w-full text-center text-xs text-muted-foreground hover:text-foreground tracking-widest uppercase"
            >
              ← Back to sign in
            </button>
          </form>
        )}

        {view === 'sent' && (
          <div className="space-y-5 text-center">
            <p className="text-sm text-muted-foreground leading-relaxed">
              If an admin account exists for <strong className="text-foreground">{email}</strong>,
              you&apos;ll receive a password reset email shortly. Check your inbox and spam folder.
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setError(null);
                setView('signin');
              }}
            >
              Back to sign in
            </Button>
          </div>
        )}

        <p className="text-center">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground tracking-widest uppercase"
          >
            ← Back to website
          </Link>
        </p>
      </div>
    </div>
  );
}
