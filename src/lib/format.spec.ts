import { describe, expect, it } from 'vitest';

import { formatClp, formatOrderNumber } from './format';

describe('formatClp', () => {
  it('formatea en es-CL sin decimales cuando el locale es "es"', () => {
    expect(formatClp(19990, 'es')).toBe('$19.990');
  });

  it('formatea en en-CL sin decimales cuando el locale es "en"', () => {
    expect(formatClp(19990, 'en')).toBe('CLP 19,990');
  });

  it('usa es-CL como fallback para cualquier locale distinto de "en"', () => {
    expect(formatClp(0, 'fr')).toBe('$0');
  });
});

describe('formatOrderNumber', () => {
  it('agrupa 12 dígitos en bloques de 4', () => {
    expect(formatOrderNumber('482910556378')).toBe('4829 1055 6378');
  });

  it('no agrega espacio final cuando el largo es múltiplo de 4', () => {
    expect(formatOrderNumber('12345678')).toBe('1234 5678');
  });

  it('deja el resto sin espacio sobrante cuando no es múltiplo de 4', () => {
    expect(formatOrderNumber('1234567')).toBe('1234 567');
  });
});
