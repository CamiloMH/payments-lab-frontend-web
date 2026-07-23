import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProductThumb } from './product-thumb';

describe('ProductThumb', () => {
  it('renderiza un <img> con la imageUrl cuando está presente', () => {
    render(
      <ProductThumb
        id="p1"
        label="Mouse"
        imageUrl="https://picsum.photos/seed/p1/800/800"
      />,
    );

    const img = screen.getByRole('img', { name: 'Mouse' });
    expect(img).toHaveAttribute('src', 'https://picsum.photos/seed/p1/800/800');
  });

  it('cae al GradientThumb (inicial + gradiente) cuando imageUrl es null', () => {
    render(<ProductThumb id="p1" label="Mouse" imageUrl={null} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('cae al GradientThumb cuando imageUrl es undefined', () => {
    render(<ProductThumb id="p1" label="Mouse" />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('M')).toBeInTheDocument();
  });
});
