import { describe, expect, it } from 'vitest';

import { gradientFromId, hashString } from './gradient';

describe('hashString', () => {
  it('es determinista para la misma entrada', () => {
    expect(hashString('abc')).toBe(hashString('abc'));
  });

  it('produce hashes distintos para entradas distintas', () => {
    expect(hashString('abc')).not.toBe(hashString('xyz'));
  });

  it('siempre devuelve un entero no negativo', () => {
    expect(hashString('')).toBe(0);
    expect(hashString('payments-lab')).toBeGreaterThanOrEqual(0);
  });
});

describe('gradientFromId', () => {
  it('devuelve un linear-gradient CSS válido', () => {
    expect(gradientFromId('p1')).toMatch(
      /^linear-gradient\(135deg, oklch\(.+\), oklch\(.+\)\)$/,
    );
  });

  it('es determinista: el mismo id produce el mismo gradiente', () => {
    expect(gradientFromId('producto-42')).toBe(gradientFromId('producto-42'));
  });

  it('produce gradientes distintos para ids distintos', () => {
    expect(gradientFromId('producto-1')).not.toBe(gradientFromId('producto-2'));
  });

  it('maneja el id vacío sin fallar', () => {
    expect(gradientFromId('')).toMatch(/^linear-gradient\(/);
  });
});
