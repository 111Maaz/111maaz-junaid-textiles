import { useLocation } from 'wouter';
import { ArrowLeft } from 'lucide-react';

interface AdminBackNavProps {
  title: string;
  subtitle?: string;
}

export function AdminBackNav({ title, subtitle }: AdminBackNavProps) {
  const [, setLocation] = useLocation();

  return (
    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
      <button
        type="button"
        onClick={() => setLocation('/admin')}
        className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground shrink-0"
        aria-label="Back to dashboard"
      >
        <ArrowLeft className="w-5 h-5" />
        <span className="text-sm font-medium hidden sm:inline">Dashboard</span>
      </button>
      <span className="text-muted-foreground/40">/</span>
      <div className="min-w-0">
        <h1 className="font-serif text-xl truncate">{title}</h1>
        {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
      </div>
    </div>
  );
}
