import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

export function SearchBar() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      setLocation(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative max-w-md w-full">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
      <Input
        type="search"
        placeholder="Search by name or code..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-10 tracking-wide"
      />
    </form>
  );
}

export function SearchLink() {
  return (
    <Link
      href="/search"
      className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-muted-foreground hover:text-foreground transition-colors min-h-[44px]"
    >
      <Search className="w-4 h-4" />
      Search
    </Link>
  );
}
