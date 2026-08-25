import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import type { Category } from '@/types/database';

interface CategorySwitcherProps {
  categories: Category[];
  activeSlug: string;
  className?: string;
}

export function CategorySwitcher({ categories, activeSlug, className }: CategorySwitcherProps) {
  return (
    <div className={cn('overflow-x-auto -mx-4 px-4 sm:-mx-6 sm:px-6 scrollbar-hide', className)}>
      <div className="flex gap-2 min-w-max pb-1">
        {categories.map((cat) => {
          const isActive = cat.slug === activeSlug;
          return (
            <Link
              key={cat.slug}
              href={`/collections/${cat.slug}`}
              className={cn(
                'px-4 py-2.5 text-xs tracking-widest uppercase whitespace-nowrap border transition-colors duration-300',
                isActive
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent text-foreground/70 border-border hover:border-foreground/50 hover:text-foreground'
              )}
            >
              {cat.name.split('(')[0].trim().split('&')[0].trim()}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
