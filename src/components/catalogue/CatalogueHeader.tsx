import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';

interface CatalogueHeaderProps {
  title: string;
  description?: string;
  count?: number;
  backHref?: string;
  backLabel?: string;
}

export function CatalogueHeader({
  title,
  description,
  count,
  backHref = '/',
  backLabel = 'Home',
}: CatalogueHeaderProps) {
  return (
    <div className="mb-6 sm:mb-8 md:mb-12">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors mb-4 sm:mb-6 min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span className="truncate">{backLabel}</span>
      </Link>

      <h1 className="font-serif text-2xl sm:text-3xl md:text-5xl mb-2 sm:mb-3 break-words">{title}</h1>

      {description && (
        <p className="text-muted-foreground text-sm md:text-base max-w-2xl leading-relaxed mb-2">
          {description}
        </p>
      )}

      {count !== undefined && (
        <p className="text-xs tracking-widest uppercase text-muted-foreground">
          {count} {count === 1 ? 'product' : 'products'}
        </p>
      )}
    </div>
  );
}
