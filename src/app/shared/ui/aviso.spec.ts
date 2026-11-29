import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { descartarAviso, DURACION_ERROR_MS, DURACION_EXITO_MS, DURACION_SALIDA_MS, mostrarAviso } from './aviso';

describe('aviso', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    descartarAviso();
  });

  afterEach(() => {
    descartarAviso();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders a centered success card with role="status", aria-live="polite", decorative icon, and exact text', async () => {
    await mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' });

    const capa = document.querySelector('.app-aviso-capa');
    const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement | null;
    expect(capa).not.toBeNull();
    expect(tarjeta).not.toBeNull();
    expect(tarjeta?.getAttribute('role')).toBe('status');
    expect(tarjeta?.getAttribute('aria-live')).toBe('polite');
    expect(tarjeta?.classList.contains('app-aviso-tarjeta--exito')).toBe(true);
    expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('Abono registrado');
    expect(tarjeta?.querySelector('.app-aviso-detalle')).toBeNull();

    const icono = tarjeta?.querySelector('.app-aviso-icono');
    expect(icono).not.toBeNull();
    expect(icono?.getAttribute('aria-hidden')).toBe('true');
    expect(icono?.querySelector('svg')).not.toBeNull();
  });

  it('renders a centered error card with role="alert", decorative icon, title, and message', async () => {
    await mostrarAviso({
      tipo: 'error',
      titulo: 'No se pudo guardar',
      mensaje: 'La fecha del abono es anterior a una factura que paga',
    });

    const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement | null;
    expect(tarjeta).not.toBeNull();
    expect(tarjeta?.getAttribute('role')).toBe('alert');
    expect(tarjeta?.classList.contains('app-aviso-tarjeta--error')).toBe(true);
    expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('No se pudo guardar');
    expect(tarjeta?.querySelector('.app-aviso-detalle')?.textContent).toBe(
      'La fecha del abono es anterior a una factura que paga',
    );

    const icono = tarjeta?.querySelector('.app-aviso-icono');
    expect(icono).not.toBeNull();
    expect(icono?.getAttribute('aria-hidden')).toBe('true');
    expect(icono?.querySelector('svg')).not.toBeNull();
  });

  it('replaces the previous card so only one card is in the DOM at a time', async () => {
    await mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' });
    await mostrarAviso({ tipo: 'exito', mensaje: 'Venta registrada' });

    const tarjetas = document.querySelectorAll('[data-testid="tarjeta-aviso"]');
    expect(tarjetas).toHaveLength(1);
    expect(tarjetas[0]?.querySelector('.app-aviso-titulo')?.textContent).toBe('Venta registrada');
  });

  it('removes the card immediately when ionModalWillPresent is dispatched or descartarAviso is called', async () => {
    await mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' });
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(1);

    document.dispatchEvent(new CustomEvent('ionModalWillPresent'));
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(0);

    await mostrarAviso({ tipo: 'error', titulo: 'No se pudo guardar', mensaje: 'Detalle' });
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(1);

    descartarAviso();
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(0);
  });

  it('removes the success card from the DOM after 1200 ms plus 200 ms fade-out', async () => {
    expect(DURACION_EXITO_MS).toBe(1200);
    expect(DURACION_SALIDA_MS).toBe(200);

    await mostrarAviso({ tipo: 'exito', mensaje: 'Venta registrada' });

    vi.advanceTimersByTime(1199);
    const tarjetaAntes = document.querySelector('[data-testid="tarjeta-aviso"]');
    expect(tarjetaAntes).not.toBeNull();
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(true);

    vi.advanceTimersByTime(199);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
    expect(document.querySelector('.app-aviso-capa')).toBeNull();
  });

  it('removes the error card from the DOM after 3000 ms plus 200 ms fade-out', async () => {
    expect(DURACION_ERROR_MS).toBe(3000);

    await mostrarAviso({ tipo: 'error', titulo: 'No se pudo guardar', mensaje: 'Error inesperado' });

    vi.advanceTimersByTime(2999);
    const tarjetaAntes = document.querySelector('[data-testid="tarjeta-aviso"]');
    expect(tarjetaAntes).not.toBeNull();
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(true);

    vi.advanceTimersByTime(200);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
  });

  it('does not throw when DOM appendChild fails', async () => {
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {
      throw new Error('DOM append boom');
    });

    await expect(mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' })).resolves.toBeUndefined();
  });
});
