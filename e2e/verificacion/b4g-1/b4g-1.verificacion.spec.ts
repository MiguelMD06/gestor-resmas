import { expect, test, type Locator, type Page } from '@playwright/test';

import { retenerEscrituraSqlite } from '../../helpers/retener-escritura';

// Moments of C1 and C2 (issue #37) that e2e/estado-deshabilitado.spec.ts does not read.

const porId = (raiz: Page | Locator, id: string): Locator => raiz.locator(`[data-testid="${id}"]`);

async function esperarEstado(control: Locator, estado: 'habilitado' | 'deshabilitado'): Promise<void> {
  // Ionic may clone a focused input: the clone is not the control being announced
  const nativo = control.locator('button.button-native, input.native-input:not(.cloned-input)');
  await expect(nativo).toHaveCount(1);
  await expect(nativo).toHaveJSProperty('disabled', estado === 'deshabilitado');
  await expect(nativo).not.toHaveAttribute('aria-disabled');
}

async function abrirAccionDeInventario(page: Page, accion: string): Promise<void> {
  const inventario = page.locator('app-inventario');
  await porId(inventario, 'fab-principal').click();
  await porId(inventario, accion).click();
}

async function aportar(page: Page): Promise<void> {
  await abrirAccionDeInventario(page, 'fab-aportar-capital');
  const aporte = page.locator('app-aporte-modal');
  await porId(aporte, 'input-monto').locator('input.native-input:not(.cloned-input)').fill('400000');
  await porId(aporte, 'btn-guardar-aporte').click();
  await expect(aporte).toHaveCount(0);
}

async function abrirNuevoCliente(page: Page): Promise<Locator> {
  await page.locator('ion-tab-button[tab="clientes"]').click();
  await porId(page.locator('app-clientes'), 'fab-nuevo-cliente').click();
  return page.locator('app-cliente-modal');
}

/** Leaves a customer "Ana" owing one invoice, with the customer list on screen. */
async function prepararClienteConDeuda(page: Page): Promise<void> {
  await aportar(page);

  await abrirAccionDeInventario(page, 'fab-nueva-compra');
  const compra = page.locator('app-nueva-compra-modal');
  await porId(compra, 'input-cajas').locator('input').fill('2');
  await porId(compra, 'input-costo-caja').locator('input').fill('120000');
  await porId(compra, 'btn-guardar-compra').click();
  await expect(compra).toHaveCount(0);

  const cliente = await abrirNuevoCliente(page);
  await porId(cliente, 'input-nombre').locator('input:not(.cloned-input)').fill('Ana');
  await porId(cliente, 'btn-guardar-cliente').click();
  await expect(cliente).toHaveCount(0);

  await page.locator('ion-tab-button[tab="vender"]').click();
  const vender = page.locator('app-vender');
  await porId(vender, 'selector-cliente').click();
  await page.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana' }).click();
  await expect(porId(page, 'modal-selector-cliente')).toBeHidden();
  await porId(vender, 'item-lote').first().click();
  await porId(vender, 'input-cantidad').locator('input').fill('1');
  await porId(vender, 'input-precio-unitario').locator('input').fill('15000');
  await porId(vender, 'segment-fiado').click();
  await porId(vender, 'btn-confirmar-venta').click();
  const resumen = page.locator('app-resumen-venta-modal');
  await porId(resumen, 'btn-aceptar-venta').click();
  await expect(resumen).toHaveCount(0);
  await expect(porId(page, 'tarjeta-aviso')).toHaveCount(0);

  await page.locator('ion-tab-button[tab="clientes"]').click();
}

/** Holds every read of the database until the returned function is called. */
async function retenerLecturas(page: Page): Promise<() => Promise<void>> {
  await page.evaluate(() => {
    const win = window as unknown as { __liberarLecturas?: () => void };
    const jeep = document.querySelector('jeep-sqlite') as unknown as { query: (opts: unknown) => Promise<unknown> };
    const original = jeep.query.bind(jeep);
    const compuerta = new Promise<void>((resolve) => {
      win.__liberarLecturas = resolve;
    });
    Object.defineProperty(jeep, 'query', {
      configurable: true,
      writable: true,
      value: async (opts: unknown) => {
        await compuerta;
        return original(opts);
      },
    });
  });
  return () => page.evaluate(() => (window as unknown as { __liberarLecturas: () => void }).__liberarLecturas());
}

test.describe('Verificación B4G.1 — momentos de C1 y C2 sin cubrir', () => {
  test('aporte: estado al abrir y Guardar al volver a deshabilitarse', async ({ page }) => {
    await page.goto('/');

    await abrirAccionDeInventario(page, 'fab-aportar-capital');
    const aporte = page.locator('app-aporte-modal');
    const guardar = porId(aporte, 'btn-guardar-aporte');
    const monto = porId(aporte, 'input-monto');
    await esperarEstado(porId(aporte, 'btn-cancelar'), 'habilitado');
    await esperarEstado(monto, 'habilitado');

    await monto.locator('input.native-input:not(.cloned-input)').fill('400000');
    await esperarEstado(guardar, 'habilitado');
    await monto.locator('input.native-input:not(.cloned-input)').fill('');
    await esperarEstado(guardar, 'deshabilitado');
  });

  test('compra: Guardar al volver a deshabilitarse y mientras guarda', async ({ page }) => {
    await page.goto('/');
    await aportar(page);

    await abrirAccionDeInventario(page, 'fab-nueva-compra');
    const compra = page.locator('app-nueva-compra-modal');
    const guardar = porId(compra, 'btn-guardar-compra');
    const costo = porId(compra, 'input-costo-caja').locator('input');
    await porId(compra, 'input-cajas').locator('input').fill('2');
    await costo.fill('120000');
    await esperarEstado(guardar, 'habilitado');
    await costo.fill('');
    await esperarEstado(guardar, 'deshabilitado');
    await costo.fill('120000');
    await esperarEstado(guardar, 'habilitado');

    const escritura = await retenerEscrituraSqlite(page, 'INSERT INTO lotes_cajas');
    await guardar.click();
    await expect.poll(() => escritura.obtenerIntentos()).toBe(1);
    await esperarEstado(guardar, 'deshabilitado');
    await escritura.liberar();
    await expect(compra).toHaveCount(0);
  });

  test('cliente: Guardar mientras guarda', async ({ page }) => {
    await page.goto('/');

    const cliente = await abrirNuevoCliente(page);
    const guardar = porId(cliente, 'btn-guardar-cliente');
    await porId(cliente, 'input-nombre').locator('input:not(.cloned-input)').fill('Ana');
    await esperarEstado(guardar, 'habilitado');

    const escritura = await retenerEscrituraSqlite(page, 'INSERT INTO clientes');
    await guardar.click();
    await expect.poll(() => escritura.obtenerIntentos()).toBe(1);
    await esperarEstado(guardar, 'deshabilitado');
    await escritura.liberar();
    await expect(cliente).toHaveCount(0);
  });

  test('expediente y abono: al abrir, al volver a deshabilitarse y mientras se guarda', async ({ page }) => {
    await page.goto('/');
    await prepararClienteConDeuda(page);
    const itemAna = page.locator('[data-testid="item-cliente"]', { hasText: 'Ana' });
    await expect(itemAna).toBeVisible();

    // The record opens with both buttons blocked while it loads
    const liberarLecturas = await retenerLecturas(page);
    await itemAna.click();
    const expediente = page.locator('app-expediente');
    await expect(porId(expediente, 'indicador-carga')).toBeVisible();
    await esperarEstado(porId(expediente, 'btn-registrar-abono'), 'deshabilitado');
    await esperarEstado(porId(expediente, 'btn-pagar-todo'), 'deshabilitado');
    await liberarLecturas();
    await expect(porId(expediente, 'indicador-carga')).toHaveCount(0);
    await esperarEstado(porId(expediente, 'btn-registrar-abono'), 'habilitado');
    await esperarEstado(porId(expediente, 'btn-pagar-todo'), 'habilitado');

    await porId(expediente, 'btn-registrar-abono').click();
    const abono = page.locator('app-abono-modal');
    const revisar = porId(abono, 'btn-revisar-abono');
    const monto = porId(abono, 'input-monto-abono');
    const entrada = monto.locator('input.native-input:not(.cloned-input)');
    await esperarEstado(revisar, 'deshabilitado');
    await entrada.fill('5000');
    await esperarEstado(revisar, 'habilitado');
    await entrada.fill('');
    await esperarEstado(revisar, 'deshabilitado');
    await entrada.fill('5000');
    await esperarEstado(revisar, 'habilitado');

    // Blocked while the summary is open, and also while the payment is being saved
    await revisar.click();
    const resumen = page.locator('app-resumen-abono-modal');
    await expect(porId(resumen, 'btn-aceptar-abono')).toBeVisible();
    await esperarEstado(revisar, 'deshabilitado');

    const escritura = await retenerEscrituraSqlite(page, 'INSERT INTO abonos');
    await porId(resumen, 'btn-aceptar-abono').click();
    await expect.poll(() => escritura.obtenerIntentos()).toBe(1);
    await esperarEstado(revisar, 'deshabilitado');
    await esperarEstado(monto, 'deshabilitado');
    await escritura.liberar();
    await expect(abono).toHaveCount(0);
  });
});
