import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api-client', () => ({
  api: { listCards: vi.fn() },
}));

// Mock del canal WS de inscripción: capturamos el callback registrado para
// simular el push `card.enrolled` sin abrir un socket real.
const { enrollmentChannelMock } = vi.hoisted(() => ({
  enrollmentChannelMock: vi.fn(),
}));
vi.mock('@/hooks/use-enrollment-channel', () => ({
  useEnrollmentChannel: enrollmentChannelMock,
}));

import {
  api,
  type InscribedCardDto,
  type PaymentInitiationDto,
} from '@/lib/api-client';

import { EnrollLauncher } from './enroll-launcher';

const messages = {
  checkout: {
    enrollWaiting: 'Completa la inscripción en la pestaña nueva…',
    popupBlocked: 'No pudimos abrir la pestaña automáticamente.',
    openManually: 'Abrir manualmente ↗',
    enrollCancel: 'Cancelar',
    enrollSuccessTitle: '¡Tarjeta inscrita!',
    enrollSuccessBody: 'Ya puedes pagar con Oneclick.',
    enrollErrorTitle: 'No se pudo inscribir la tarjeta',
    enrollErrorBody:
      'La inscripción se canceló o fue rechazada. Puedes intentarlo de nuevo.',
    enrollReturningIn:
      'Volviendo al checkout en {seconds, plural, one {# segundo} other {# segundos}}…',
    enrollContinue: 'Continuar',
    enrollBack: 'Volver',
  },
};

function renderWithIntl(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="es" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function buildCard(
  overrides: Partial<InscribedCardDto> = {},
): InscribedCardDto {
  return { id: 'card-new', cardType: 'Visa', cardLast4: '6623', ...overrides };
}

function buildFormPost(): PaymentInitiationDto {
  return {
    kind: 'form_post',
    url: 'https://webpay/inscribe',
    fields: { TBK_TOKEN: 'tok-1' },
  };
}

function buildPopup(): Window {
  return { location: { href: '' }, closed: false } as unknown as Window;
}

describe('EnrollLauncher', () => {
  beforeEach(() => {
    vi.mocked(api.listCards).mockReset().mockResolvedValue([]);
    enrollmentChannelMock.mockReset();
  });

  it('form_post con pestaña abierta: envía el form apuntando a esa pestaña', () => {
    const submitSpy = vi.fn();
    HTMLFormElement.prototype.submit = submitSpy;

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    const form = document.querySelector('form') as HTMLFormElement;
    expect(form.action).toBe('https://webpay/inscribe');
    expect(form.target).toBe('oneclick-enroll');
    expect(
      (form.querySelector('input[name="TBK_TOKEN"]') as HTMLInputElement).value,
    ).toBe('tok-1');
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });

  it('muestra el mensaje de espera cuando la pestaña se abrió', () => {
    HTMLFormElement.prototype.submit = vi.fn();

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByText('Completa la inscripción en la pestaña nueva…'),
    ).toBeInTheDocument();
  });

  it('al recibir el push card.enrolled muestra el resultado y difiere onEnrolled hasta "Continuar"', async () => {
    const onEnrolled = vi.fn();
    HTMLFormElement.prototype.submit = vi.fn();
    vi.mocked(api.listCards).mockResolvedValue([buildCard({ id: 'card-new' })]);

    // Capturamos el callback que el launcher pasa a useEnrollmentChannel.
    let enrolledCallback: (() => void) | undefined;
    enrollmentChannelMock.mockImplementation(
      (_enabled: boolean, cb: () => void) => {
        enrolledCallback = cb;
      },
    );

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={['card-old']}
        onEnrolled={onEnrolled}
        onCancel={vi.fn()}
      />,
    );

    expect(enrollmentChannelMock).toHaveBeenCalledWith(
      true,
      expect.any(Function),
    );
    expect(onEnrolled).not.toHaveBeenCalled();

    // Simula el evento WS: se muestra el mensaje de éxito, pero aún NO se vuelve.
    enrolledCallback?.();
    expect(await screen.findByText('¡Tarjeta inscrita!')).toBeInTheDocument();
    // Muestra la cuenta regresiva del retorno automático.
    expect(
      screen.getByText('Volviendo al checkout en 5 segundos…'),
    ).toBeInTheDocument();
    expect(onEnrolled).not.toHaveBeenCalled();

    // El botón adelanta el retorno al checkout con las tarjetas frescas.
    await userEvent.click(screen.getByText('Continuar'));
    expect(onEnrolled).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'card-new' }),
    ]);
  });

  it('con el retorno del popup exitoso muestra la inscripción y difiere onEnrolled hasta "Continuar"', async () => {
    const onEnrolled = vi.fn();
    HTMLFormElement.prototype.submit = vi.fn();
    vi.mocked(api.listCards).mockResolvedValue([buildCard({ id: 'card-x' })]);

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={[]}
        onEnrolled={onEnrolled}
        onCancel={vi.fn()}
      />,
    );

    window.dispatchEvent(
      new MessageEvent('message', {
        origin: window.location.origin,
        data: { type: 'oneclick-enroll-return', status: 'success' },
      }),
    );

    expect(await screen.findByText('¡Tarjeta inscrita!')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Continuar'));
    expect(onEnrolled).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'card-x' }),
    ]);
  });

  it('ignora los postMessage que vienen de otro origin', () => {
    HTMLFormElement.prototype.submit = vi.fn();

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    window.dispatchEvent(
      new MessageEvent('message', {
        origin: 'https://malicioso.example',
        data: { type: 'oneclick-enroll-return', status: 'success' },
      }),
    );

    // Sigue esperando, sin mostrar ningún resultado.
    expect(
      screen.getByText('Completa la inscripción en la pestaña nueva…'),
    ).toBeInTheDocument();
    expect(screen.queryByText('¡Tarjeta inscrita!')).not.toBeInTheDocument();
  });

  it('si el popup se cierra sin postear, la red de seguridad muestra el error', async () => {
    vi.useFakeTimers();
    HTMLFormElement.prototype.submit = vi.fn();
    const closedPopup = {
      location: { href: '' },
      closed: true,
    } as unknown as Window;

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={closedPopup}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });

    expect(
      screen.getByText('No se pudo inscribir la tarjeta'),
    ).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('cuando el retorno del popup llega con error, muestra el mensaje y "Volver" llama onCancel', async () => {
    const onCancel = vi.fn();
    HTMLFormElement.prototype.submit = vi.fn();

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={onCancel}
      />,
    );

    // Simula el postMessage de retorno con estado de error/cancelación.
    window.dispatchEvent(
      new MessageEvent('message', {
        origin: window.location.origin,
        data: { type: 'oneclick-enroll-return', status: 'error' },
      }),
    );

    expect(
      await screen.findByText('No se pudo inscribir la tarjeta'),
    ).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();

    await userEvent.click(screen.getByText('Volver'));
    expect(onCancel).toHaveBeenCalled();
  });

  it('cuando la pestaña fue bloqueada, muestra el aviso y un botón para abrir manualmente', async () => {
    const submitSpy = vi.fn();
    HTMLFormElement.prototype.submit = submitSpy;

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={null}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByText('No pudimos abrir la pestaña automáticamente.'),
    ).toBeInTheDocument();
    submitSpy.mockClear();

    await userEvent.click(screen.getByText('Abrir manualmente ↗'));
    expect(submitSpy).toHaveBeenCalled();
  });

  it('el botón cancelar llama a onCancel', async () => {
    const onCancel = vi.fn();
    HTMLFormElement.prototype.submit = vi.fn();

    renderWithIntl(
      <EnrollLauncher
        initiation={buildFormPost()}
        popup={buildPopup()}
        knownCardIds={[]}
        onEnrolled={vi.fn()}
        onCancel={onCancel}
      />,
    );

    await userEvent.click(screen.getByText('Cancelar'));
    expect(onCancel).toHaveBeenCalled();
  });
});
