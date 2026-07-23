'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProductThumb } from '@/components/ui/product-thumb';
import { formatClp } from '@/lib/format';
import { Link } from '@/i18n/navigation';
import type { ProductDto } from '@/lib/api-client';

/** `addingToCart` deshabilita el CTA mientras la petición de `onAddToCart` está en vuelo. */
export interface ProductCardProps {
  product: ProductDto;
  onAddToCart: (productId: string) => void;
  addingToCart?: boolean;
  /** Unidades de este producto que ya están en el carrito; al alcanzar `available` se bloquea agregar más. */
  quantityInCart?: number;
}

/** Tarjeta de producto del catálogo: thumb gradiente, precio, stock en vivo y CTA. */
export function ProductCard({
  product,
  onAddToCart,
  addingToCart,
  quantityInCart = 0,
}: ProductCardProps) {
  const t = useTranslations('store');
  const locale = useLocale();
  const isSoldOut = product.available <= 0;
  // No dejar agregar más de lo disponible: al llegar al stock, se topa el CTA
  // (el backend igual valida en el checkout, pero así se evita el fallo de pago).
  const atMax = product.available > 0 && quantityInCart >= product.available;
  const productLink = {
    pathname: '/store/product',
    query: { id: product.id },
  } as const;

  return (
    <Card interactive className="flex flex-col overflow-hidden">
      <Link href={productLink} className="block">
        <ProductThumb
          id={product.id}
          label={product.name}
          imageUrl={product.imageUrl}
          className="aspect-square w-full"
        />
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={productLink} className="block">
          <h3 className="line-clamp-1 font-semibold text-foreground">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted">
          {product.description}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="tabular text-[15px] font-bold text-foreground">
            {formatClp(product.priceClp, locale)}
          </span>
          <Badge
            tone={isSoldOut ? 'danger' : 'success'}
            dot={!isSoldOut}
            live={!isSoldOut}
          >
            {isSoldOut
              ? t('soldOut')
              : t('unitsAvailable', { count: product.available })}
          </Badge>
        </div>
        <Button
          className="mt-4 w-full"
          disabled={isSoldOut || addingToCart || atMax}
          onClick={() => onAddToCart(product.id)}
        >
          {atMax ? t('maxInCart') : t('addToCart')}
        </Button>
      </div>
    </Card>
  );
}
