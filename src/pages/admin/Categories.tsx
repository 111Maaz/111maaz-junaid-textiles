import { useState } from 'react';
import { Plus, Pencil, Eye, EyeOff, Trash2 } from 'lucide-react';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminBackNav } from '@/components/admin/AdminBackNav';
import { AdminHeader } from '@/components/admin/AdminHeader';
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '@/hooks/useCategories';
import { useProducts } from '@/hooks/useProducts';
import { slugify } from '@/lib/products';
import { dimensionsFromAspectRatio } from '@/lib/image-processing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Category, CategoryDeletionAction } from '@/types/database';

function suggestCodePrefix(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const letters = words
    .slice(0, 2)
    .map((w) => w.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase())
    .join('');
  return letters ? `JT-${letters}` : '';
}

function CategoryForm({
  initial,
  saving,
  formError,
  onSave,
  onCancel,
}: {
  initial?: Partial<Category>;
  saving?: boolean;
  formError?: string | null;
  onSave: (data: Partial<Category>) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [codePrefix, setCodePrefix] = useState(initial?.code_prefix || '');
  const [aspectRatio, setAspectRatio] = useState(initial?.image_aspect_ratio || '3:4');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSave = () => {
    setLocalError(null);
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim() || slugify(name);
    const trimmedPrefix = codePrefix.trim().toUpperCase();

    if (!trimmedName) {
      setLocalError('Category name is required.');
      return;
    }
    if (!trimmedSlug) {
      setLocalError('Category slug is required.');
      return;
    }
    if (!trimmedPrefix) {
      setLocalError('Product code prefix is required (e.g. JT-SHW).');
      return;
    }
    if (!/^\d+:\d+$/.test(aspectRatio.trim())) {
      setLocalError('Image ratio must be like 3:4');
      return;
    }

    const dims = dimensionsFromAspectRatio(aspectRatio.trim());
    onSave({
      name: trimmedName,
      slug: trimmedSlug,
      description: description.trim(),
      code_prefix: trimmedPrefix,
      image_aspect_ratio: aspectRatio.trim(),
      image_width: dims.width,
      image_height: dims.height,
    });
  };

  const displayError = localError || formError;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Name *</Label>
        <Input
          value={name}
          onChange={(e) => {
            const v = e.target.value;
            setName(v);
            if (!initial?.slug) {
              setSlug(slugify(v));
              if (!initial?.code_prefix && !codePrefix) {
                setCodePrefix(suggestCodePrefix(v));
              }
            }
          }}
          placeholder="e.g. Shirts & T-Shirts"
        />
      </div>
      <div className="space-y-2">
        <Label>Slug *</Label>
        <Input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} placeholder="shirts" />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Code Prefix *</Label>
          <Input
            value={codePrefix}
            onChange={(e) => setCodePrefix(e.target.value.toUpperCase())}
            placeholder="JT-SHW"
          />
        </div>
        <div className="space-y-2">
          <Label>Image Ratio</Label>
          <Input value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} placeholder="3:4" />
          <p className="text-[10px] text-muted-foreground">3:4 = tall portrait (sherwani)</p>
        </div>
      </div>

      {displayError && <p className="text-sm text-destructive">{displayError}</p>}

      <div className="flex gap-3">
        <Button type="button" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function CategoriesList() {
  const { data: categories = [], isLoading } = useCategories(false);
  const { data: products = [] } = useProducts(undefined, false);
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteAction, setDeleteAction] = useState<CategoryDeletionAction>('move');
  const [moveTargetId, setMoveTargetId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const productCount = (catId: string) =>
    products.filter((p) => p.category_id === catId).length;

  const handleDelete = async () => {
    if (!deleteTarget || deleteAction === 'cancel') {
      setDeleteTarget(null);
      return;
    }

    if (deleteAction === 'move' && !moveTargetId) return;

    try {
      await deleteCategory.mutateAsync({
        id: deleteTarget.id,
        action: deleteAction,
        targetCategoryId: deleteAction === 'move' ? moveTargetId : undefined,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  const handleSaveCategory = async (data: Partial<Category>) => {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await updateCategory.mutateAsync({ id: editing.id, ...data });
      } else {
        const maxOrder = Math.max(0, ...categories.map((c) => c.display_order));
        await createCategory.mutateAsync({
          ...data,
          display_order: maxOrder + 1,
          is_active: true,
          crop_position: 'center',
        });
      }
      setShowForm(false);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader
        actions={
          <Button
            size="sm"
            className="gap-2"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
              setFormError(null);
            }}
          >
            <Plus className="w-4 h-4" /> Add
          </Button>
        }
      >
        <AdminBackNav title="Categories" />
      </AdminHeader>

      <main className="p-4 sm:p-6 max-w-2xl mx-auto space-y-4 w-full">
        {(showForm || editing) && (
          <div className="border border-border p-5 mb-6">
            <h2 className="font-medium mb-4">{editing ? 'Edit Category' : 'New Category'}</h2>
            <CategoryForm
              initial={editing || undefined}
              saving={saving}
              formError={formError}
              onSave={handleSaveCategory}
              onCancel={() => {
                setShowForm(false);
                setEditing(null);
                setFormError(null);
              }}
            />
          </div>
        )}

        {formError && !showForm && !editing && (
          <p className="text-sm text-destructive">{formError}</p>
        )}

        {isLoading && <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>}

        <div className="space-y-3">
          {categories.map((cat) => (
            <div key={cat.id} className="flex items-center gap-4 p-4 border border-border">
              <div className="flex-1 min-w-0">
                <p className="font-medium">{cat.name}</p>
                <p className="text-xs text-muted-foreground">
                  /{cat.slug} · {cat.code_prefix} · {productCount(cat.id)} products
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => updateCategory.mutate({ id: cat.id, is_active: !cat.is_active })}
                  className="p-2 text-muted-foreground hover:text-foreground"
                >
                  {cat.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing(cat);
                    setShowForm(false);
                    setFormError(null);
                  }}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDeleteTarget(cat);
                    setDeleteAction('move');
                  }}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </main>

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Category</DialogTitle>
            <DialogDescription>
              &ldquo;{deleteTarget?.name}&rdquo; has {productCount(deleteTarget?.id || '')} products.
              What should happen to these products?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Select value={deleteAction} onValueChange={(v) => setDeleteAction(v as CategoryDeletionAction)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="move">Move to another category</SelectItem>
                <SelectItem value="archive">Hide/archive products</SelectItem>
                <SelectItem value="delete">Permanently delete products</SelectItem>
                <SelectItem value="cancel">Cancel</SelectItem>
              </SelectContent>
            </Select>

            {deleteAction === 'move' && (
              <Select value={moveTargetId} onValueChange={setMoveTargetId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select target category" />
                </SelectTrigger>
                <SelectContent>
                  {categories
                    .filter((c) => c.id !== deleteTarget?.id)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}

            <Button
              type="button"
              onClick={handleDelete}
              variant={deleteAction === 'delete' ? 'destructive' : 'default'}
              disabled={deleteAction === 'cancel'}
            >
              Confirm
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminCategories() {
  return (
    <AdminGuard>
      <CategoriesList />
    </AdminGuard>
  );
}
