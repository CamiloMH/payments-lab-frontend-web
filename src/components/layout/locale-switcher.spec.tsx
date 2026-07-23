import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next-intl', () => ({
  useLocale: () => 'es',
}));

vi.mock('@/i18n/navigation', () => ({
  usePathname: () => '/cart',
  useRouter: vi.fn(() => ({ replace: vi.fn() })),
}));

import { useRouter } from '@/i18n/navigation';

import { LocaleSwitcher } from './locale-switcher';

describe('LocaleSwitcher', () => {
  it('renderiza una opción por cada locale soportado', () => {
    render(<LocaleSwitcher locales={['es', 'en']} />);

    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['ES', 'EN']);
  });

  it('preselecciona el locale actual', () => {
    render(<LocaleSwitcher locales={['es', 'en']} />);

    expect(screen.getByRole('combobox')).toHaveValue('es');
  });

  it('al cambiar de opción, navega a la misma ruta con el nuevo locale', async () => {
    const replace = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ replace } as unknown as ReturnType<
      typeof useRouter
    >);

    render(<LocaleSwitcher locales={['es', 'en']} />);
    await userEvent.selectOptions(screen.getByRole('combobox'), 'en');

    expect(replace).toHaveBeenCalledWith('/cart', { locale: 'en' });
  });
});
