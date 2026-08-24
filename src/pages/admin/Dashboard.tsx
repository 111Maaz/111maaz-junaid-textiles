import { Link } from 'wouter';
import { Package, FolderOpen, Plus, LogOut, Home } from 'lucide-react';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

function DashboardContent() {
  const { signOut, user } = useAuth();

  const links = [
    { href: '/admin/products', label: 'Products', icon: Package, desc: 'View and manage products' },
    { href: '/admin/products/new', label: 'Add Product', icon: Plus, desc: 'Upload new catalogue item' },
    { href: '/admin/categories', label: 'Categories', icon: FolderOpen, desc: 'Manage collections' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader
        actions={
          <>
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-2 px-2.5 sm:px-3" aria-label="View website">
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">View Website</span>
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut()}
              className="gap-2 px-2.5 sm:px-3"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </>
        }
      >
        <h1 className="font-serif text-xl">Dashboard</h1>
        <p className="text-xs text-muted-foreground truncate max-w-full">{user?.email}</p>
      </AdminHeader>

      <main className="p-4 sm:p-6 max-w-2xl mx-auto space-y-3 sm:space-y-4 w-full">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 border border-border hover:border-foreground/30 transition-colors"
          >
            <link.icon className="w-6 h-6 text-gold shrink-0" />
            <div className="min-w-0">
              <p className="font-medium">{link.label}</p>
              <p className="text-sm text-muted-foreground">{link.desc}</p>
            </div>
          </Link>
        ))}
      </main>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <AdminGuard>
      <DashboardContent />
    </AdminGuard>
  );
}
