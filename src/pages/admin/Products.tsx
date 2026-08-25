import { useState } from 'react';
import { Link } from 'wouter';
import { Plus, Pencil, Eye, EyeOff, Trash2 } from 'lucide-react';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminBackNav } from '@/components/admin/AdminBackNav';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { useProducts, useUpdateProduct, useDeleteProduct } from '@/hooks/useProducts';
import { getProductDisplayName, getPrimaryImage } from '@/lib/products';
import { deleteImageFromR2 } from '@/lib/upload';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function ProductsList() {
  const { data: products = [], isLoading } = useProducts(undefined, false);
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const [filter, setFilter] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return (
      p.product_code.toLowerCase().includes(q) ||
      (p.name?.toLowerCase().includes(q) ?? false)
    );
  });

  const togglePublish = async (id: string, current: boolean) => {
    await updateProduct.mutateAsync({ id, is_active: !current });
  };

  const handleDelete = async (product: (typeof products)[number]) => {
    const label = getProductDisplayName(product, product.category);
    if (!confirm(`Permanently delete "${label}"? This cannot be undone.`)) return;

    setDeletingId(product.id);
    try {
      for (const img of product.images || []) {
        try {
          await deleteImageFromR2(img.storage_key);
        } catch {
          // Continue — DB row will still be removed
        }
      }
      await deleteProduct.mutateAsync(product.id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader
        actions={
          <Link href="/admin/products/new">
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" /> Add
            </Button>
          </Link>
        }
      >
        <AdminBackNav title="Products" />
      </AdminHeader>

      <main className="p-4 sm:p-6 max-w-3xl mx-auto space-y-4 w-full">
        <Input
          placeholder="Filter products..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />

        {isLoading && (
          <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
        )}

        {!isLoading && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No products found.</p>
        )}

        <div className="space-y-3">
          {filtered.map((product) => {
            const img = getPrimaryImage(product.images);
            return (
              <div
                key={product.id}
                className="flex items-center gap-4 p-3 border border-border"
              >
                <div className="w-14 h-[4.5rem] bg-muted/30 shrink-0 overflow-hidden">
                  {img && (
                    <img src={img.public_url} alt="" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {getProductDisplayName(product, product.category)}
                  </p>
                  <p className="text-xs text-muted-foreground tracking-widest">
                    {product.product_code}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {product.category?.name}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => togglePublish(product.id, product.is_active)}
                    className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-foreground"
                    title={product.is_active ? 'Hide from website' : 'Publish'}
                    disabled={deletingId === product.id}
                  >
                    {product.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleDelete(product)}
                    className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-destructive"
                    title="Delete product"
                    disabled={deletingId === product.id}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Link href={`/admin/products/${product.id}/edit`}>
                    <Button variant="ghost" size="sm">
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default function AdminProducts() {
  return (
    <AdminGuard>
      <ProductsList />
    </AdminGuard>
  );
}
