import { describe, expect, it } from 'vitest';

import {
  ONECLICK_ENROLL_RETURN_MESSAGE,
  OneclickEnrollStatus,
  isOneclickEnrollReturnMessage,
  oneclickEnrollStatusFromQuery,
} from './oneclick-enroll';

describe('oneclickEnrollStatusFromQuery', () => {
  it('mapea "success" a Success', () => {
    expect(oneclickEnrollStatusFromQuery('success')).toBe(
      OneclickEnrollStatus.Success,
    );
  });

  it('trata cualquier otro valor (o null) como Error', () => {
    expect(oneclickEnrollStatusFromQuery('cancelled')).toBe(
      OneclickEnrollStatus.Error,
    );
    expect(oneclickEnrollStatusFromQuery('')).toBe(OneclickEnrollStatus.Error);
    expect(oneclickEnrollStatusFromQuery(null)).toBe(
      OneclickEnrollStatus.Error,
    );
  });
});

describe('isOneclickEnrollReturnMessage', () => {
  it('acepta un mensaje bien formado', () => {
    expect(
      isOneclickEnrollReturnMessage({
        type: ONECLICK_ENROLL_RETURN_MESSAGE,
        status: 'success',
      }),
    ).toBe(true);
  });

  it('rechaza null, primitivos y objetos con otro type', () => {
    expect(isOneclickEnrollReturnMessage(null)).toBe(false);
    expect(isOneclickEnrollReturnMessage('success')).toBe(false);
    expect(isOneclickEnrollReturnMessage({ type: 'otro' })).toBe(false);
  });
});
