import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/useAuth';
import { isSupabaseConfigured } from '@/lib/config';

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const { isAdmin, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && !isAdmin) {
      setLocation('/admin/login');
    }
  }, [isAdmin, loading, setLocation]);

  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-4">
          <h1 className="font-serif text-2xl">Admin Setup Required</h1>
          <p className="text-muted-foreground text-sm">
            Supabase is not configured. Set <code className="text-xs bg-muted px-1">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-xs bg-muted px-1">VITE_SUPABASE_ANON_KEY</code> in your environment variables.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground text-sm tracking-widest uppercase">Loading...</p>
      </div>
    );
  }

  if (!isAdmin) return null;

  return <>{children}</>;
}
