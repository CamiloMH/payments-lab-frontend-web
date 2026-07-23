import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RotatingProviders } from './rotating-providers';

describe('RotatingProviders', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el primer proveedor y va rotando al siguiente en bucle', () => {
    vi.useFakeTimers();
    render(<RotatingProviders />);

    expect(screen.getByText('Oneclick')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByText('Webpay')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByText('Stripe')).toBeInTheDocument();

    // Cierra el bucle: vuelve al primero.
    act(() => vi.advanceTimersByTime(2200));
    expect(screen.getByText('Oneclick')).toBeInTheDocument();
  });
});
