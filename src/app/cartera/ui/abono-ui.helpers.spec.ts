import { describe, expect, it } from 'vitest';

import { fechaHora, type FechaHora } from '../../shared/domain';

import { formatearFechaHoraRelativa } from './abono-ui.helpers';

describe('formatearFechaHoraRelativa', () => {
  const ahora = fechaHora('2026-11-20 12:00:00');

  it('E7: formats today noon as Hoy · 12:00 p. m.', () => {
    expect(formatearFechaHoraRelativa(fechaHora('2026-11-20 12:00:00'), ahora)).toBe('Hoy · 12:00 p. m.');
  });

  it('E9: formats midnight today as Hoy · 12:00 a. m. and 23:59 yesterday with full date', () => {
    expect(formatearFechaHoraRelativa(fechaHora('2026-11-20 00:00:00'), ahora)).toBe('Hoy · 12:00 a. m.');
    expect(formatearFechaHoraRelativa(fechaHora('2026-11-19 23:59:00'), ahora)).toBe('19 nov 2026 · 11:59 p. m.');
    expect(formatearFechaHoraRelativa(fechaHora('2026-11-20 23:59:59'), ahora)).toBe('Hoy · 11:59 p. m.');
    expect(formatearFechaHoraRelativa(fechaHora('2026-11-21 00:00:00'), ahora)).toBe('21 nov 2026 · 12:00 a. m.');
  });

  it('E8: formats yesterday and same day of another year with full date', () => {
    expect(formatearFechaHoraRelativa(fechaHora('2026-11-19 12:00:00'), ahora)).toBe('19 nov 2026 · 12:00 p. m.');
    expect(formatearFechaHoraRelativa(fechaHora('2025-11-20 12:00:00'), ahora)).toBe('20 nov 2025 · 12:00 p. m.');
  });

  it('returns the input string as-is when format is invalid', () => {
    const invalida = 'fecha-invalida' as FechaHora;
    expect(formatearFechaHoraRelativa(invalida, ahora)).toBe('fecha-invalida');
  });
});
