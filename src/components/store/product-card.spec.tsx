import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { AnchorHTMLAttributes, ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { ProductDto } from '@/lib/api-client';

type LinkMockProps = {
  href: string | { pathname: string; query?: Record<string, string> };
  children?: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'children'>;

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...props }: LinkMockProps) => {
    const resolvedHref =
      typeof href === 'string'
        ? href
        : `${href.pathname}${href.query ? `?${new URLSearchParams(href.query).toString()}` : ''}`;
    return (
      <a href={resolvedHref} {...props}>
        {children}
      </a>
    );
  },
}));

import { ProductCard } from './product-card';

const messages = {
  store: {
    soldOut: 'Agotado',
    addToCart: 'Agregar al carrito',
    maxInCart: 'Máximo en carrito',
    unitsAvailable: '{count, plural, one {# disponible} other {# disponibles}}',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildProduct(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 'p1',
    name: 'Mouse',
    description: 'Un mouse',
    priceClp: 9990,
    imageUrl: null,
    available: 5,
    ...overrides,
  };
}

describe('ProductCard', () => {
  it('muestra "Agotado" y deshabilita el botón cuando no hay stock disponible', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ available: 0 })}
        onAddToCart={vi.fn()}
      />,
    );

    expect(screen.getByText('Agotado')).toBeInTheDocument();
    expect(screen.getByText('Agregar al carrito')).toBeDisabled();
  });

  it('muestra las unidades disponibles en singular', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ available: 1 })}
        onAddToCart={vi.fn()}
      />,
    );

    expect(screen.getByText('1 disponible')).toBeInTheDocument();
  });

  it('muestra las unidades disponibles en plural', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ available: 5 })}
        onAddToCart={vi.fn()}
      />,
    );

    expect(screen.getByText('5 disponibles')).toBeInTheDocument();
  });

  it('clic en "Agregar al carrito" invoca onAddToCart con el id del producto', async () => {
    const onAddToCart = vi.fn();
    renderWithIntl(
      <ProductCard
        product={buildProduct({ id: 'p42', available: 5 })}
        onAddToCart={onAddToCart}
      />,
    );

    await userEvent.click(screen.getByText('Agregar al carrito'));

    expect(onAddToCart).toHaveBeenCalledWith('p42');
  });

  it('topa el CTA cuando ya hay tantas unidades en el carrito como stock disponible', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ available: 2 })}
        onAddToCart={vi.fn()}
        quantityInCart={2}
      />,
    );

    const button = screen.getByText('Máximo en carrito');
    expect(button).toBeDisabled();
    expect(screen.queryByText('Agregar al carrito')).not.toBeInTheDocument();
  });

  it('permite agregar mientras la cantidad en carrito sea menor al stock', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ available: 2 })}
        onAddToCart={vi.fn()}
        quantityInCart={1}
      />,
    );

    expect(screen.getByText('Agregar al carrito')).toBeEnabled();
  });

  it('deshabilita el botón cuando addingToCart es true, aunque haya stock', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ available: 5 })}
        onAddToCart={vi.fn()}
        addingToCart
      />,
    );

    expect(screen.getByText('Agregar al carrito')).toBeDisabled();
  });

  it('el link del producto apunta a /store/product?id=<id>', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({ id: 'p42' })}
        onAddToCart={vi.fn()}
      />,
    );

    expect(screen.getByText('Mouse').closest('a')).toHaveAttribute(
      'href',
      '/store/product?id=p42',
    );
  });

  it('renderiza la imagen del producto cuando imageUrl está presente', () => {
    renderWithIntl(
      <ProductCard
        product={buildProduct({
          imageUrl: 'https://picsum.photos/seed/p1/800/800',
        })}
        onAddToCart={vi.fn()}
      />,
    );

    expect(screen.getByRole('img', { name: 'Mouse' })).toHaveAttribute(
      'src',
      'https://picsum.photos/seed/p1/800/800',
    );
  });
});
