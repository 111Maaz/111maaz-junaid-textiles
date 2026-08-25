import { Link } from 'wouter';
import { getProductDisplayName, getPrimaryImage } from '@/lib/products';
import { getProductWhatsAppUrl } from '@/lib/whatsapp';
import type { ProductWithRelations } from '@/hooks/useProducts';

interface ProductCardProps {
  product: ProductWithRelations;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = getPrimaryImage(product.images);
  const displayName = getProductDisplayName(product, product.category);
  const whatsappUrl = getProductWhatsAppUrl(product, product.category);
  const productUrl = `/products/${product.product_code}`;

  return (
    <div className="group flex flex-col">
      <Link href={productUrl} className="block min-w-0">
        <div className="relative aspect-[3/4] overflow-hidden bg-muted/30 mb-3">
          {primaryImage ? (
            <img
              src={primaryImage.public_url}
              alt={displayName}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs tracking-widest uppercase">
              No Image
            </div>
          )}
        </div>

        <h3 className="font-serif text-sm sm:text-base md:text-lg leading-tight group-hover:text-gold transition-colors line-clamp-2">
          {displayName}
        </h3>
        <p className="text-xs tracking-widest uppercase text-muted-foreground mt-1">
          {product.product_code}
        </p>
        {product.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
            {product.description}
          </p>
        )}
      </Link>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center justify-center gap-2 border border-foreground/20 text-xs tracking-widest uppercase py-2.5 hover:bg-[#25D366] hover:border-[#25D366] hover:text-white transition-colors duration-300"
      >
        Enquire
      </a>
    </div>
  );
}
