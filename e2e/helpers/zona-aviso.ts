import { expect, type Locator } from '@playwright/test';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export function seCruzan(a: Rect, b: Rect): boolean {
  const solapaX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const solapaY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return solapaX >= 1 && solapaY >= 1;
}

export async function rectDe(locator: Locator): Promise<Rect> {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  });
}

/**
 * Waits for the error card to finish entering and fails unless, over the open
 * `modal` (the component of a sheet modal), it is 280 px wide, inside the
 * screen, centered between the header and the main button and crossing none
 * of them nor `cancelar`. Returns the rectangle of the card.
 */
export async function verificarTarjetaEnZonaDelModal(
  modal: Locator,
  botonPrincipal: Locator,
  cancelar: Locator,
): Promise<Rect> {
  const pantalla = modal.page().viewportSize();
  if (!pantalla) {
    throw new Error('the page has no fixed viewport');
  }
  const tarjeta = modal.page().locator('[data-testid="tarjeta-aviso"]');
  const encabezado = modal.locator('ion-header').first();
  // The entry animation scales the card: 280 px means it already finished
  await expect.poll(async () => (await rectDe(tarjeta)).width).toBeCloseTo(280, 0);

  await expect
    .poll(
      async () => {
        const t = await rectDe(tarjeta);
        const finEncabezado = (await rectDe(encabezado)).bottom;
        const inicioBoton = Math.min((await rectDe(botonPrincipal)).top, pantalla.height);
        return Math.abs(t.top + t.height / 2 - (finEncabezado + inicioBoton) / 2);
      },
      { message: 'the card is not centered between the header and the main button', timeout: 1500 },
    )
    .toBeLessThanOrEqual(2);

  const rect = await rectDe(tarjeta);
  expect(Math.abs(rect.left + rect.width / 2 - pantalla.width / 2)).toBeLessThanOrEqual(2);
  expect(rect.top).toBeGreaterThanOrEqual(0);
  expect(rect.bottom).toBeLessThanOrEqual(pantalla.height);
  expect(rect.left).toBeGreaterThanOrEqual(0);
  expect(rect.right).toBeLessThanOrEqual(pantalla.width);
  expect(seCruzan(rect, await rectDe(encabezado))).toBe(false);
  expect(seCruzan(rect, await rectDe(botonPrincipal))).toBe(false);
  expect(seCruzan(rect, await rectDe(cancelar))).toBe(false);
  return rect;
}
