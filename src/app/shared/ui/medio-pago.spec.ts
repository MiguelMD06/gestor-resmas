import { describe, expect, it } from 'vitest';

import { etiquetaMedioPago, iconoMedioPago } from './medio-pago';

describe('medio-pago', () => {
  it('etiquetaMedioPago names each payment method', () => {
    expect(etiquetaMedioPago('EFECTIVO')).toBe('Efectivo');
    expect(etiquetaMedioPago('TRANSFERENCIA')).toBe('Transferencia');
  });

  it('iconoMedioPago gives the bill to cash and the arrows to transfer', () => {
    expect(iconoMedioPago('EFECTIVO')).toBe('cash-outline');
    expect(iconoMedioPago('TRANSFERENCIA')).toBe('swap-horizontal-outline');
  });
});
