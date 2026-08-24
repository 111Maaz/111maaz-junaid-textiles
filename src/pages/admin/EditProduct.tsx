import { useState, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { Trash2 } from 'lucide-react';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminBackNav } from '@/components/admin/AdminBackNav';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { ImageManager } from '@/components/admin/ImageManager';
import { useCategories } from '@/hooks/useCategories';
import {
  useProducts,
  useUpdateProduct,
  useDeleteProduct,
  useSaveProductImages,
  useDeleteProductImage,
  useUpdateProductImage,
} from '@/hooks/useProducts';
import { uploadImageToR2, deleteImageFromR2 } from '@/lib/upload';
import { generateStorageKey, buildPublicUrl } from '@/lib/image-processing';
import { config } from '@/lib/config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PendingImage } from '@/types/database';

function EditProductForm() {
  const [, params] = useRoute('/admin/products/:id/edit');
  const [, setLocation] = useLocation();
  const productId = params?.id || '';

  const { data: allProducts = [] } = useProducts(undefined, false);
  const product = allProducts.find((p) => p.id === productId);
  const { data: categories = [] } = useCategories(false);
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const saveImages = useSaveProductImages();
  const deleteImage = useDeleteProductImage();
  const updateImage = useUpdateProductImage();

  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [images, setImages] = useState<PendingImage[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (product && !initialized) {
      setCategoryId(product.category_id);
      setName(product.name || '');
      setDescription(product.description || '');
      setIsActive(product.is_active);
      setImages(
        (product.images || []).map((img) => ({
          id: img.id,
          previewUrl: img.public_url,
          displayOrder: img.display_order,
          isExisting: true,
          storageKey: img.storage_key,
          publicUrl: img.public_url,
        }))
      );
      setInitialized(true);
    }
  }, [product, initialized]);

  const selectedCategory = categories.find((c) => c.id === categoryId) || null;
  const canPublish = categoryId && images.length >= 1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (images.length < 1) {
      setError('At least one image is required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await updateProduct.mutateAsync({
        id: product.id,
        category_id: categoryId,
        name: name.trim() || null,
        description: description.trim(),
        is_active: isActive && images.length >= 1,
      });

      const category = categories.find((c) => c.id === categoryId)!;
      const existingIds = new Set(
        images.filter((i) => i.isExisting).map((i) => i.id)
      );
      const removedImages = (product.images || []).filter(
        (img) => !existingIds.has(img.id)
      );

      for (const removed of removedImages) {
        await deleteImageFromR2(removed.storage_key);
        await deleteImage.mutateAsync(removed.id);
      }

      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (img.isExisting) {
          if (img.displayOrder !== i) {
            await updateImage.mutateAsync({ id: img.id, display_order: i });
          }
        } else if (img.blob) {
          const imageId = crypto.randomUUID();
          const storageKey = generateStorageKey(category.slug, product.id, imageId);
          const result = await uploadImageToR2(img.blob, storageKey);

          await saveImages.mutateAsync([{
            product_id: product.id,
            storage_key: result.storageKey,
            public_url: result.publicUrl || buildPublicUrl(storageKey, config.r2PublicUrl),
            alt_text: name.trim() || product.product_code,
            display_order: i,
          }]);
        }
      }

      setLocation('/admin/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    if (!confirm('Permanently delete this product? This cannot be undone.')) return;

    for (const img of product.images || []) {
      await deleteImageFromR2(img.storage_key);
    }
    await deleteProduct.mutateAsync(product.id);
    window.location.href = '/admin/products';
  };

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Product not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-destructive px-2.5 sm:px-3"
            aria-label="Delete product"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline ml-2">Delete</span>
          </Button>
        }
      >
        <AdminBackNav title="Edit Product" subtitle={product.product_code} />
      </AdminHeader>

      <form onSubmit={handleSubmit} className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6 w-full">
        <div className="space-y-2">
          <Label>Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Product code {product.product_code} is preserved.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Product Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </div>

        <div className="space-y-3">
          <Label>Images</Label>
          <ImageManager images={images} onChange={setImages} category={selectedCategory} />
        </div>

        <div className="flex items-center justify-between py-2">
          <Label htmlFor="publish">Published on website</Label>
          <Switch id="publish" checked={isActive} onCheckedChange={setIsActive} disabled={!canPublish} />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" className="w-full" disabled={saving || !canPublish}>
          {saving ? 'Saving...' : 'Update Product'}
        </Button>
      </form>
    </div>
  );
}

export default function EditProduct() {
  return (
    <AdminGuard>
      <EditProductForm />
    </AdminGuard>
  );
}
