import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CopyableValue } from './copyable-value';

const messages = { common: { copy: 'Copiar', copied: 'Copiado' } };

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe('CopyableValue', () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el valor y el botón "Copiar" por defecto', () => {
    renderWithIntl(<CopyableValue value="4051885600446623" />);

    expect(screen.getByText('4051885600446623')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument();
  });

  it('al hacer click copia el valor al portapapeles y muestra "Copiado"', async () => {
    renderWithIntl(<CopyableValue value="4051885600446623" />);

    await userEvent.click(screen.getByRole('button', { name: 'Copiar' }));

    expect(writeText).toHaveBeenCalledWith('4051885600446623');
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
  });

  it('vuelve a "Copiar" tras el tiempo de feedback', async () => {
    vi.useFakeTimers();
    renderWithIntl(<CopyableValue value="4051885600446623" />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar' }));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText('Copiado')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(screen.getByText('Copiar')).toBeInTheDocument();
  });

  it('si el portapapeles falla no rompe la vista y no muestra "Copiado"', async () => {
    writeText.mockRejectedValueOnce(new Error('no clipboard'));
    renderWithIntl(<CopyableValue value="4051885600446623" />);

    await userEvent.click(screen.getByRole('button', { name: 'Copiar' }));

    expect(screen.queryByText('Copiado')).not.toBeInTheDocument();
    expect(screen.getByText('Copiar')).toBeInTheDocument();
  });
});
