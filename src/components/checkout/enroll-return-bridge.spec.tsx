import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { searchParamsMock } = vi.hoisted(() => ({
  searchParamsMock: { get: vi.fn() },
}));
vi.mock('next/navigation', () => ({ useSearchParams: () => searchParamsMock }));

import { EnrollReturnBridge } from './enroll-return-bridge';

describe('EnrollReturnBridge', () => {
  const closeSpy = vi.fn();
  let openerPostMessage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    searchParamsMock.get.mockReset();
    closeSpy.mockReset();
    openerPostMessage = vi.fn();
    Object.defineProperty(window, 'close', {
      value: closeSpy,
      configurable: true,
    });
    Object.defineProperty(window, 'opener', {
      value: { postMessage: openerPostMessage },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'opener', {
      value: null,
      configurable: true,
      writable: true,
    });
  });

  it('con enroll=success avisa al opener con estado success y cierra el popup', () => {
    searchParamsMock.get.mockReturnValue('success');

    render(<EnrollReturnBridge />);

    expect(openerPostMessage).toHaveBeenCalledWith(
      { type: 'oneclick-enroll-return', status: 'success' },
      window.location.origin,
    );
    expect(closeSpy).toHaveBeenCalled();
  });

  it('cualquier valor distinto de success se informa como error', () => {
    searchParamsMock.get.mockReturnValue('cancelled');

    render(<EnrollReturnBridge />);

    expect(openerPostMessage).toHaveBeenCalledWith(
      { type: 'oneclick-enroll-return', status: 'error' },
      window.location.origin,
    );
  });

  it('sin el query enroll no hace nada', () => {
    searchParamsMock.get.mockReturnValue(null);

    render(<EnrollReturnBridge />);

    expect(openerPostMessage).not.toHaveBeenCalled();
    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('si la página no se abrió como popup (sin opener) no avisa ni cierra', () => {
    searchParamsMock.get.mockReturnValue('success');
    Object.defineProperty(window, 'opener', {
      value: null,
      configurable: true,
      writable: true,
    });

    render(<EnrollReturnBridge />);

    expect(closeSpy).not.toHaveBeenCalled();
  });
});
