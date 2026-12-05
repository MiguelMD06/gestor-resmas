import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from '../../helpers/errores-consola';
import { contarEscriturasFallidas, fallarProximaEscritura } from '../../helpers/falla-escritura';

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

interface HojaModal extends HTMLElement {
  getCurrentBreakpoint(): Promise<number | undefined>;
  setCurrentBreakpoint(breakpoint: number): Promise<void>;
}

const DETALLE = 'Ocurrió un error inesperado';

function seCruzan(a: Rect, b: Rect): boolean {
  const solapaX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const solapaY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return solapaX >= 1 && solapaY >= 1;
}

async function rectDe(locator: Locator): Promise<Rect> {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  });
}

const tarjetaDe = (page: Page): Locator => page.locator('[data-testid="tarjeta-aviso"]');

async function esperarHojaQuieta(modal: Locator, altura: number): Promise<void> {
  await expect(modal).toBeVisible();
  let previo = Number.NaN;
  await expect
    .poll(
      async () => {
        const lectura = await modal.evaluate(async (el) => ({
          altura: await (el.closest('ion-modal') as HojaModal).getCurrentBreakpoint(),
          top: el.getBoundingClientRect().top,
        }));
        const quieta = Math.abs(lectura.top - previo) < 0.5;
        previo = lectura.top;
        return { altura: lectura.altura, quieta };
      },
      { intervals: [100] },
    )
    .toEqual({ altura, quieta: true });
}

/**
 * Independent check: the card is 280 px wide, inside the current viewport, centered
 * between the header of `modal` and its main button (clamped to the viewport), and
 * crosses none of header, main button and Cancelar.
 */
async function verificarEnZona(page: Page, modal: Locator, boton: Locator, cancelar: Locator): Promise<Rect> {
  const tarjeta = tarjetaDe(page);
  const encabezado = modal.locator('ion-header').first();
  await expect.poll(async () => Math.round((await rectDe(tarjeta)).width)).toBe(280);
  await expect
    .poll(
      async () => {
        const alto = page.viewportSize()!.height;
        const t = await rectDe(tarjeta);
        const inicio = (await rectDe(encabezado)).bottom;
        const fin = Math.min((await rectDe(boton)).top, alto);
        return Math.abs(t.top + t.height / 2 - (inicio + fin) / 2);
      },
      { timeout: 1500 },
    )
    .toBeLessThanOrEqual(2);
  const vista = page.viewportSize()!;
  const rect = await rectDe(tarjeta);
  expect(Math.abs(rect.left + rect.width / 2 - vista.width / 2)).toBeLessThanOrEqual(2);
  expect(rect.top).toBeGreaterThanOrEqual(0);
  expect(rect.bottom).toBeLessThanOrEqual(vista.height);
  expect(seCruzan(rect, await rectDe(encabezado))).toBe(false);
  expect(seCruzan(rect, await rectDe(boton))).toBe(false);
  expect(seCruzan(rect, await rectDe(cancelar))).toBe(false);
  return rect;
}

async function abrirAccionDeInventario(page: Page, accion: string): Promise<void> {
  const inventario = page.locator('app-inventario');
  await inventario.locator('[data-testid="fab-principal"]').click();
  await inventario.locator(`[data-testid="${accion}"]`).click();
}

async function abrirEditarCliente(page: Page): Promise<Locator> {
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await page.locator('app-clientes [data-testid="fab-nuevo-cliente"]').click();
  const modal = page.locator('app-cliente-modal');
  await esperarHojaQuieta(modal, 0.65);
  await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Luis Gómez');
  await modal.locator('[data-testid="input-telefono"] input:not(.cloned-input)').fill('3005556677');
  await modal.locator('[data-testid="btn-guardar-cliente"]').click();
  await expect(modal).toHaveCount(0);
  await page.locator('app-clientes [data-testid="item-cliente"]', { hasText: 'Luis Gómez' }).click();
  await page.locator('app-expediente [data-testid="btn-editar-cliente"]').click();
  await esperarHojaQuieta(modal, 0.65);
  await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Luis A. Gómez');
  return modal;
}

async function fallarGuardado(page: Page, boton: Locator, fragmento: string, titulo: string): Promise<void> {
  await fallarProximaEscritura(page, fragmento);
  await boton.click();
  const tarjeta = tarjetaDe(page);
  await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText(titulo);
  await expect(tarjeta.locator('.app-aviso-detalle')).toHaveText(DETALLE);
  expect(await contarEscriturasFallidas(page)).toBe(1);
  await expect(boton).not.toHaveClass(/button-disabled/);
}

test.describe('Verificación B4D.1 — tarjeta en la zona libre (casos para romperla)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  let consoleErrors: string[];

  test.beforeEach(async ({ page }) => {
    consoleErrors = capturarErroresConsola(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);
  });

  test.afterEach(() => {
    expect(consoleErrors).toEqual([]);
  });

  test('aporte abierto sobre la compra: cuenta el modal de arriba (aporte), no el de la compra', async ({ page }) => {
    await abrirAccionDeInventario(page, 'fab-nueva-compra');
    const compra = page.locator('app-nueva-compra-modal');
    await esperarHojaQuieta(compra, 0.92);
    await compra.locator('[data-testid="input-cajas"] input').fill('1');
    await compra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await compra.locator('[data-testid="btn-aportar-capital"]').click();

    const aporte = page.locator('app-aporte-modal');
    await esperarHojaQuieta(aporte, 0.72);
    await aporte.locator('[data-testid="input-monto"] input').fill('200000');
    const guardar = aporte.locator('[data-testid="btn-guardar-aporte"]');

    await fallarGuardado(page, guardar, 'INSERT INTO movimientos_dinero', 'No se pudo guardar el aporte');

    await expect(compra).toHaveCount(1);
    await verificarEnZona(page, aporte, guardar, aporte.locator('[data-testid="btn-cancelar"]'));
  });

  test('editar cliente: dos fallas seguidas dejan una sola tarjeta, también en la zona libre', async ({ page }) => {
    const modal = await abrirEditarCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');

    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    await verificarEnZona(page, modal, guardar, cancelar);
    // Second failure while the first card is still visible
    await expect(tarjetaDe(page)).toBeVisible();
    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');

    await expect(page.locator('.app-aviso-capa')).toHaveCount(1);
    await verificarEnZona(page, modal, guardar, cancelar);
  });

  test('editar cliente: con la tarjeta visible a 0,9, bajar la hoja a 0,65 la lleva a la nueva zona', async ({
    page,
  }) => {
    const modal = await abrirEditarCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');
    await modal.evaluate((el) => (el.closest('ion-modal') as HojaModal).setCurrentBreakpoint(0.9));
    await esperarHojaQuieta(modal, 0.9);

    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    const antes = await verificarEnZona(page, modal, guardar, cancelar);

    await modal.evaluate((el) => (el.closest('ion-modal') as HojaModal).setCurrentBreakpoint(0.65));
    await esperarHojaQuieta(modal, 0.65);

    const despues = await verificarEnZona(page, modal, guardar, cancelar);
    expect(despues.top - antes.top).toBeGreaterThan(150);
  });

  test('editar cliente: al achicar la ventana (teclado) con la tarjeta visible, la reubica en la nueva zona', async ({
    page,
  }) => {
    const modal = await abrirEditarCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await modal.evaluate((el) => (el.closest('ion-modal') as HojaModal).setCurrentBreakpoint(0.9));
    await esperarHojaQuieta(modal, 0.9);

    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    const antes = await verificarEnZona(page, modal, guardar, cancelar);

    await page.setViewportSize({ width: 390, height: 700 });

    const despues = await verificarEnZona(page, modal, guardar, cancelar);
    // The zone got shorter: the card moved and is centered in it again
    expect(Math.abs(antes.top - despues.top)).toBeGreaterThan(5);
  });

  test('con barra de estado simulada de 40 px, la tarjeta sigue en la zona libre del cliente', async ({ page }) => {
    await page.addStyleTag({ content: 'html { --safe-area-inset-top: 40px; }' });
    const modal = await abrirEditarCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');

    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');

    const rect = await verificarEnZona(page, modal, guardar, modal.locator('[data-testid="btn-cancelar"]'));
    expect(rect.top).toBeGreaterThanOrEqual(40);
  });

  test('la tarjeta sigue sin recibir toques en la zona del modal: lo de abajo se puede tocar', async ({ page }) => {
    const modal = await abrirEditarCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    const rect = await verificarEnZona(page, modal, guardar, modal.locator('[data-testid="btn-cancelar"]'));

    const pasaToque = await page.evaluate(
      ({ x, y }) => {
        const debajo = document.elementFromPoint(x, y);
        return debajo !== null && !debajo.closest('.app-aviso-capa');
      },
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    );
    expect(pasaToque).toBe(true);
  });

  test('tarjeta más alta que la zona y que el espacio bajo el botón: va encima de la hoja sin cruzar nada', async ({
    page,
  }) => {
    // Real layout with a card taller than the zone (204 px) and the strip below Guardar (~234 px)
    await page.addStyleTag({ content: '.app-aviso-tarjeta { min-height: 260px; }' });
    const modal = await abrirEditarCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');

    await fallarGuardado(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    const tarjeta = tarjetaDe(page);
    await expect.poll(async () => Math.round((await rectDe(tarjeta)).width)).toBe(280);

    const encabezado = await rectDe(modal.locator('ion-header').first());
    const boton = await rectDe(guardar);
    const hoja = await rectDe(modal);
    const rect = await rectDe(tarjeta);
    expect(boton.top - encabezado.bottom).toBeLessThan(rect.height);
    expect(844 - boton.bottom).toBeLessThan(rect.height);
    // Strip (3): from the status bar (0 in the browser) to the top of the sheet
    expect(Math.abs(rect.top + rect.height / 2 - hoja.top / 2)).toBeLessThanOrEqual(2);
    expect(rect.top).toBeGreaterThanOrEqual(0);
    expect(rect.bottom).toBeLessThanOrEqual(844);
    expect(seCruzan(rect, await rectDe(modal.locator('ion-header').first()))).toBe(false);
    expect(seCruzan(rect, await rectDe(guardar))).toBe(false);
    expect(seCruzan(rect, await rectDe(cancelar))).toBe(false);
  });

  test('cada modal abierto en la app tiene exactamente un botón principal marcado', async ({ page }) => {
    await abrirAccionDeInventario(page, 'fab-nueva-compra');
    const compra = page.locator('app-nueva-compra-modal');
    await esperarHojaQuieta(compra, 0.92);
    await expect(compra.locator('[data-boton-principal]')).toHaveCount(1);
    await expect(compra.locator('[data-boton-principal]')).toHaveAttribute('data-testid', 'btn-guardar-compra');
    await compra.locator('[data-testid="btn-cancelar"]').click();
    await expect(compra).toHaveCount(0);

    await abrirAccionDeInventario(page, 'fab-aportar-capital');
    const aporte = page.locator('app-aporte-modal');
    await esperarHojaQuieta(aporte, 0.72);
    await expect(aporte.locator('[data-boton-principal]')).toHaveCount(1);
    await expect(aporte.locator('[data-boton-principal]')).toHaveAttribute('data-testid', 'btn-guardar-aporte');
    await aporte.locator('[data-testid="btn-cancelar"]').click();
    await expect(aporte).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await page.locator('app-clientes [data-testid="fab-nuevo-cliente"]').click();
    const cliente = page.locator('app-cliente-modal');
    await esperarHojaQuieta(cliente, 0.65);
    await expect(cliente.locator('[data-boton-principal]')).toHaveCount(1);
    await expect(cliente.locator('[data-boton-principal]')).toHaveAttribute('data-testid', 'btn-guardar-cliente');
  });
});
