'use client';

import { ArrowLeft } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { useCartContext } from '@/components/cart/cart-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProductThumb } from '@/components/ui/product-thumb';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import { api, type ProductDto } from '@/lib/api-client';
import { formatClp } from '@/lib/format';

function ProductDetailContent() {
  const t = useTranslations('store');
  const locale = useLocale();
  const cart = useCartContext();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    api
      .getProduct(id)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAddToCart() {
    if (!product) return;
    setAddingToCart(true);
    try {
      await cart.add(product.id, 1);
      cart.open();
    } finally {
      setAddingToCart(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="aspect-video w-full rounded-3xl" />
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-6 w-32" />
        </div>
        <span role="status" className="sr-only">
          {t('loading')}
        </span>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border-strong px-6 py-20 text-center text-muted">
        {t('productNotFound')}
      </div>
    );
  }

  const isSoldOut = product.available <= 0;

  return (
    <div className="animate-rise">
      <ProductThumb
        id={product.id}
        label={product.name}
        imageUrl={product.imageUrl}
        className="aspect-video w-full rounded-3xl shadow-card"
      />
      <div className="mt-7 flex items-start justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {product.name}
        </h1>
        <Badge
          tone={isSoldOut ? 'danger' : 'success'}
          dot={!isSoldOut}
          live={!isSoldOut}
          className="mt-1 shrink-0"
        >
          {isSoldOut
            ? t('soldOut')
            : t('unitsAvailable', { count: product.available })}
        </Badge>
      </div>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">
        {product.description}
      </p>
      <p className="tabular mt-6 text-2xl font-bold text-foreground">
        {formatClp(product.priceClp, locale)}
      </p>
      <Button
        className="mt-6"
        disabled={isSoldOut || addingToCart}
        onClick={handleAddToCart}
      >
        {t('addToCart')}
      </Button>
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <Link
        href="/store"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Store
      </Link>
      {/* useSearchParams exige un boundary; si no, Next fuerza CSR completo en el export estático. */}
      <Suspense fallback={null}>
        <ProductDetailContent />
      </Suspense>
    </main>
  );
}
