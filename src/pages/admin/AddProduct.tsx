import { useState } from 'react';
import { useLocation } from 'wouter';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminBackNav } from '@/components/admin/AdminBackNav';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { ImageManager } from '@/components/admin/ImageManager';
import { useCategories } from '@/hooks/useCategories';
import { useCreateProduct, useSaveProductImages } from '@/hooks/useProducts';
import { uploadImageToR2 } from '@/lib/upload';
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

function AddProductForm() {
  const [, setLocation] = useLocation();
  const { data: categories = [] } = useCategories(false);
  const createProduct = useCreateProduct();
  const saveImages = useSaveProductImages();

  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [images, setImages] = useState<PendingImage[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId) || null;

  const canPublish = categoryId && images.length >= 1;

  const handleSave = async () => {
    if (saving) return;
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (images.length < 1) {
      setError('At least one image is required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const product = await createProduct.mutateAsync({
        category_id: categoryId,
        name: name.trim() || undefined,
        description: description.trim(),
        is_active: isActive && images.length >= 1,
      });

      const category = categories.find((c) => c.id === categoryId)!;
      const uploadedImages = [];

      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (!img.blob) continue;

        const imageId = crypto.randomUUID();
        const storageKey = generateStorageKey(category.slug, product.id, imageId);
        const result = await uploadImageToR2(img.blob, storageKey);

        uploadedImages.push({
          product_id: product.id,
          storage_key: result.storageKey,
          public_url: result.publicUrl || buildPublicUrl(storageKey, config.r2PublicUrl),
          alt_text: name.trim() || product.product_code,
          display_order: i,
        });
      }

      if (uploadedImages.length > 0) {
        await saveImages.mutateAsync(uploadedImages);
      }

      setLocation('/admin/products');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save product.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader>
        <AdminBackNav title="Add Product" />
      </AdminHeader>

      <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6 w-full">
        <div className="space-y-2">
          <Label>Category *</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Product Name (optional)</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Royal Ivory Sherwani"
          />
          <p className="text-xs text-muted-foreground">
            Product code will be generated automatically.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description (optional)</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-3">
          <Label>Images *</Label>
          <ImageManager
            images={images}
            onChange={setImages}
            category={selectedCategory}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 py-3 border border-border/50 px-4 rounded-sm">
          <div className="pr-4">
            <Label htmlFor="publish">Show on public website</Label>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              ON = customers can see this product in the catalogue. OFF = saved as a draft (only visible in admin).
            </p>
          </div>
          <Switch
            id="publish"
            checked={isActive}
            onCheckedChange={setIsActive}
            disabled={!canPublish}
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="button" className="w-full" disabled={saving || !canPublish} onClick={() => void handleSave()}>
          {saving ? 'Saving...' : 'Save Product'}
        </Button>
      </div>
    </div>
  );
}

export default function AddProduct() {
  return (
    <AdminGuard>
      <AddProductForm />
    </AdminGuard>
  );
}
