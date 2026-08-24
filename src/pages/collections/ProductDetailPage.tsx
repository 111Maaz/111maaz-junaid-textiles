import { useRoute } from 'wouter';
import { useProductByCode } from '@/hooks/useProducts';
import { CatalogueHeader } from '@/components/catalogue/CatalogueHeader';
import { ProductImageGallery } from '@/components/catalogue/ProductImageGallery';
import { getProductDisplayName } from '@/lib/products';
import { getProductWhatsAppUrl } from '@/lib/whatsapp';
import { isSupabaseConfigured } from '@/lib/config';

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12 overflow-x-hidden">
      <div className="max-w-5xl mx-auto w-full">{children}</div>
    </main>
  );
}

export default function ProductDetailPage() {
  const [, params] = useRoute('/products/:code');
  const code = params?.code || '';
  const { data: product, isLoading } = useProductByCode(code);

  if (!isSupabaseConfigured()) {
    return (
      <PageShell>
        <div className="text-center py-16 sm:py-20">
          <p className="text-muted-foreground">Product catalogue is being set up.</p>
        </div>
      </PageShell>
    );
  }

  if (isLoading) {
    return (
      <PageShell>
        <div className="text-center py-16 sm:py-20">
          <p className="text-muted-foreground tracking-widest uppercase text-sm">Loading...</p>
        </div>
      </PageShell>
    );
  }

  if (!product) {
    return (
      <PageShell>
        <div className="text-center py-16 sm:py-20">
          <h1 className="font-serif text-2xl sm:text-3xl mb-4">Product Not Found</h1>
          <p className="text-muted-foreground">This product may no longer be available.</p>
        </div>
      </PageShell>
    );
  }

  const images = product.images || [];
  const displayName = getProductDisplayName(product, product.category);
  const whatsappUrl = getProductWhatsAppUrl(product, product.category);

  return (
    <PageShell>
      <CatalogueHeader
        title={displayName}
        backHref={product.category ? `/collections/${product.category.slug}` : '/'}
        backLabel={product.category?.name?.split('(')[0].trim() || 'Collections'}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 lg:gap-12 items-start">
        <div className="w-full max-w-lg mx-auto md:max-w-none">
          <ProductImageGallery key={product.product_code} images={images} alt={displayName} />
        </div>

        <div className="flex flex-col justify-center w-full min-w-0">
          <p className="text-xs tracking-[0.2em] uppercase text-gold mb-2">
            {product.category?.name}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl mb-2 break-words">{displayName}</h1>
          <p className="text-xs sm:text-sm tracking-widest uppercase text-muted-foreground mb-4 sm:mb-6">
            {product.product_code}
          </p>

          {product.description && (
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed mb-6 sm:mb-8">
              {product.description}
            </p>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-[#25D366] text-white px-6 sm:px-8 py-3.5 sm:py-4 text-xs tracking-widest uppercase hover:opacity-90 transition-opacity"
          >
            Enquire on WhatsApp
          </a>
        </div>
      </div>
    </PageShell>
  );
}
