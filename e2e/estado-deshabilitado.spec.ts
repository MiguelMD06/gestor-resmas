import { expect, test, type Locator, type Page } from '@playwright/test';

import { retenerEscrituraSqlite } from './helpers/retener-escritura';

const porId = (raiz: Page | Locator, id: string): Locator => raiz.locator(`[data-testid="${id}"]`);

/**
 * Ionic copies `aria-disabled` from the host to the native control only once, when it loads.
 * If a template writes it, the control keeps announcing the state it had at that moment.
 */
async function esperarEstado(control: Locator, estado: 'habilitado' | 'deshabilitado'): Promise<void> {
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

async function registrarFiado(page: Page, cantidad: string): Promise<void> {
  const vender = page.locator('app-vender');
  await porId(vender, 'selector-cliente').click();
  await page.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana' }).click();
  await expect(porId(page, 'modal-selector-cliente')).toBeHidden();
  await porId(vender, 'item-lote').first().click();
  await porId(vender, 'input-cantidad').locator('input').fill(cantidad);
  await porId(vender, 'input-precio-unitario').locator('input').fill('15000');
  await porId(vender, 'segment-fiado').click();
  await porId(vender, 'btn-confirmar-venta').click();
  const resumen = page.locator('app-resumen-venta-modal');
  await porId(resumen, 'btn-aceptar-venta').click();
  await expect(resumen).toHaveCount(0);
  await expect(porId(page, 'tarjeta-aviso')).toHaveCount(0);
}

test.describe('Estado deshabilitado para lectores de pantalla (B4G.1 — #37)', () => {
  test('el botón y el campo anuncian el estado que tienen, al habilitarse y al bloquearse', async ({ page }) => {
    await page.goto('/');

    // Contribution: Guardar opens disabled, is enabled once complete and blocked while saving
    await abrirAccionDeInventario(page, 'fab-aportar-capital');
    const aporte = page.locator('app-aporte-modal');
    const guardarAporte = porId(aporte, 'btn-guardar-aporte');
    const cancelarAporte = porId(aporte, 'btn-cancelar');
    const montoAporte = porId(aporte, 'input-monto');
    await esperarEstado(guardarAporte, 'deshabilitado');
    await expect(aporte.getByRole('button', { name: 'Guardar', disabled: true })).toHaveCount(1);
    await montoAporte.locator('input').fill('400000');
    await esperarEstado(guardarAporte, 'habilitado');
    await expect(aporte.getByRole('button', { name: 'Guardar', disabled: false })).toHaveCount(1);
    await esperarEstado(cancelarAporte, 'habilitado');
    await esperarEstado(montoAporte, 'habilitado');

    const escritura = await retenerEscrituraSqlite(page, 'INSERT INTO movimientos_dinero');
    await guardarAporte.click();
    await expect.poll(() => escritura.obtenerIntentos()).toBe(1);
    await esperarEstado(guardarAporte, 'deshabilitado');
    await esperarEstado(cancelarAporte, 'deshabilitado');
    await expect(aporte.getByRole('button', { name: 'Cancelar', disabled: true })).toHaveCount(1);
    await esperarEstado(montoAporte, 'deshabilitado');
    await escritura.liberar();
    await expect(aporte).toHaveCount(0);

    // Purchase: one missing field at a time
    await abrirAccionDeInventario(page, 'fab-nueva-compra');
    const compra = page.locator('app-nueva-compra-modal');
    const guardarCompra = porId(compra, 'btn-guardar-compra');
    await esperarEstado(guardarCompra, 'deshabilitado');
    await porId(compra, 'input-cajas').locator('input').fill('2');
    await esperarEstado(guardarCompra, 'deshabilitado');
    await porId(compra, 'input-costo-caja').locator('input').fill('120000');
    await esperarEstado(guardarCompra, 'habilitado');
    await guardarCompra.click();
    await expect(compra).toHaveCount(0);

    // New customer: enabled, then disabled again when the name is cleared
    await page.locator('ion-tab-button[tab="clientes"]').click();
    await porId(page.locator('app-clientes'), 'fab-nuevo-cliente').click();
    const cliente = page.locator('app-cliente-modal');
    const guardarCliente = porId(cliente, 'btn-guardar-cliente');
    const nombre = porId(cliente, 'input-nombre').locator('input:not(.cloned-input)');
    await esperarEstado(guardarCliente, 'deshabilitado');
    await nombre.fill('Ana');
    await esperarEstado(guardarCliente, 'habilitado');
    await nombre.fill('');
    await esperarEstado(guardarCliente, 'deshabilitado');
    await nombre.fill('Ana');
    await esperarEstado(guardarCliente, 'habilitado');
    await guardarCliente.click();
    await expect(cliente).toHaveCount(0);

    // Payment to one invoice: the amount stays blocked until the invoice is chosen
    await page.locator('ion-tab-button[tab="vender"]').click();
    await registrarFiado(page, '1');
    await registrarFiado(page, '2');
    await page.locator('ion-tab-button[tab="clientes"]').click();
    await page.locator('[data-testid="item-cliente"]', { hasText: 'Ana' }).click();
    const expediente = page.locator('app-expediente');
    await esperarEstado(porId(expediente, 'btn-registrar-abono'), 'habilitado');
    await esperarEstado(porId(expediente, 'btn-pagar-todo'), 'habilitado');
    await porId(expediente, 'btn-registrar-abono').click();
    const abono = page.locator('app-abono-modal');
    // Pagar todo removes the amount field, so the next mode creates it already disabled
    await porId(abono, 'modo-pagar-todo').click();
    await porId(abono, 'modo-factura').click();
    const montoAbono = porId(abono, 'input-monto-abono');
    await esperarEstado(montoAbono, 'deshabilitado');
    await esperarEstado(porId(abono, 'btn-revisar-abono'), 'deshabilitado');
    await porId(abono, 'opcion-factura').nth(1).click();
    await esperarEstado(montoAbono, 'habilitado');
    await montoAbono.locator('input').fill('5000');
    await esperarEstado(porId(abono, 'btn-revisar-abono'), 'habilitado');
  });
});
