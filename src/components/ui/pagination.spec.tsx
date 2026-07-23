import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { buildPageWindow, PAGINATION_ELLIPSIS, Pagination } from './pagination';

const messages = {
  pagination: {
    label: 'Paginación',
    previous: 'Anterior',
    next: 'Siguiente',
    goToPage: 'Ir a la página {page}',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('buildPageWindow', () => {
  it('lista todas las páginas sin elipsis cuando son pocas (<= 7)', () => {
    expect(buildPageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(buildPageWindow(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('colapsa a la derecha cuando la actual está al inicio', () => {
    expect(buildPageWindow(2, 20)).toEqual([
      1,
      2,
      3,
      4,
      5,
      PAGINATION_ELLIPSIS,
      20,
    ]);
  });

  it('colapsa a ambos lados cuando la actual está en el medio', () => {
    expect(buildPageWindow(10, 20)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      9,
      10,
      11,
      PAGINATION_ELLIPSIS,
      20,
    ]);
  });

  it('colapsa a la izquierda cuando la actual está al final', () => {
    expect(buildPageWindow(19, 20)).toEqual([
      1,
      PAGINATION_ELLIPSIS,
      16,
      17,
      18,
      19,
      20,
    ]);
  });

  it('nunca supera los 7 slots', () => {
    for (let page = 1; page <= 50; page += 1) {
      expect(buildPageWindow(page, 50).length).toBeLessThanOrEqual(7);
    }
  });
});

describe('Pagination', () => {
  it('no renderiza nada cuando totalPages <= 1', () => {
    const { container } = renderWithIntl(
      <Pagination page={1} totalPages={1} onPageChange={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('marca la página activa con aria-current="page"', () => {
    renderWithIntl(
      <Pagination page={3} totalPages={5} onPageChange={vi.fn()} />,
    );
    expect(
      screen.getByRole('button', { name: 'Ir a la página 3' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('button', { name: 'Ir a la página 2' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('deshabilita Anterior en la primera página y Siguiente en la última', () => {
    const { rerender } = renderWithIntl(
      <Pagination page={1} totalPages={5} onPageChange={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Siguiente' }),
    ).not.toBeDisabled();

    rerender(
      <NextIntlClientProvider locale="es" messages={messages}>
        <Pagination page={5} totalPages={5} onPageChange={vi.fn()} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Anterior' })).not.toBeDisabled();
  });

  it('emite onPageChange con la página seleccionada', async () => {
    const onPageChange = vi.fn();
    renderWithIntl(
      <Pagination page={2} totalPages={5} onPageChange={onPageChange} />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Ir a la página 4' }),
    );
    expect(onPageChange).toHaveBeenCalledWith(4);

    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
