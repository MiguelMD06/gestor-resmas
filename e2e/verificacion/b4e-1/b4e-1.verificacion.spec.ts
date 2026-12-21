import { expect, test, type Locator, type Page } from '@playwright/test';

import { retenerEscrituraSqlite } from '../../helpers/retener-escritura';

/**
 * Contributes 200000, buys 1 box at 100000, creates the client Ana Pérez and
 * leaves the sale summary (1 unit on credit at 15000) open.
 */
async function prepararResumenDeVenta(page: Page): Promise<Locator> {
  await page.goto('/');
  await expect(page).toHaveURL(/\/inventario$/);
  const inv = page.locator('app-inventario');
  await inv.locator('[data-testid="fab-principal"]').click();
  await inv.locator('[data-testid="fab-aportar-capital"]').click();
  const aporte = page.locator('app-aporte-modal');
  await aporte.locator('[data-testid="input-monto"] input').fill('200000');
  await aporte.locator('[data-testid="btn-guardar-aporte"]').click();
  await expect(aporte).toHaveCount(0);
  await inv.locator('[data-testid="fab-principal"]').click();
  await inv.locator('[data-testid="fab-nueva-compra"]').click();
  const compra = page.locator('app-nueva-compra-modal');
  await compra.locator('[data-testid="input-cajas"] input').fill('1');
  await compra.locator('[data-testid="input-costo-caja"] input').fill('100000');
  await compra.locator('[data-testid="btn-guardar-compra"]').click();
  await expect(compra).toHaveCount(0);

  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  const clientes = page.locator('app-clientes');
  await clientes.locator('[data-testid="fab-nuevo-cliente"]').click();
  const modalCliente = page.locator('app-cliente-modal');
  await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
  await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
  await expect(modalCliente).toHaveCount(0);

  await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
  const vender = page.locator('app-vender');
  await vender.locator('[data-testid="selector-cliente"]').click();
  const selector = page.locator('[data-testid="modal-selector-cliente"]');
  await selector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
  await expect(selector).toBeHidden();
  await vender.locator('[data-testid="item-lote"]').first().click();
  const linea = vender.locator('[data-testid="linea-venta"]').first();
  await linea.locator('[data-testid="input-cantidad"] input').fill('1');
  await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
  await vender.locator('[data-testid="segment-fiado"]').click();
  await vender.locator('[data-testid="btn-confirmar-venta"]').click();
  const resumen = page.locator('app-resumen-venta-modal');
  await expect(resumen).toBeVisible();
  return resumen;
}

test.describe('Verificación B4E.1 — Guardado real en la verificación del B4B.1', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('con la escritura detenida no hay INSERT aplicado al medir y al liberar queda uno solo', async ({ page }) => {
    test.setTimeout(90000);
    const resumen = await prepararResumenDeVenta(page);

    const control = await retenerEscrituraSqlite(page, 'INSERT INTO ventas (');
    const aceptar = resumen.locator('[data-testid="btn-aceptar-venta"]');
    const volver = resumen.locator('[data-testid="btn-volver-editar"]');
    await aceptar.click();

    await expect.poll(() => control.obtenerIntentos()).toBe(1);
    await expect(aceptar).toHaveAttribute('aria-busy', 'true');
    await expect(aceptar).toHaveAttribute('disabled', '');
    await expect(volver).toHaveAttribute('disabled', '');

    // Second tap while saving: the click reaches the host handler of the disabled button
    await aceptar.dispatchEvent('click');
    expect(await control.obtenerAplicadas()).toBe(0);
    expect(await control.contarFilas('ventas')).toBe(0);
    await expect(resumen).toBeVisible();

    await control.liberar();
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveText('Venta registrada');
    await expect(resumen).toHaveCount(0);
    expect(await control.obtenerIntentos()).toBe(1);
    expect(await control.obtenerAplicadas()).toBe(1);
    expect(await control.contarFilas('ventas')).toBe(1);
  });

  test('abono: con INSERT INTO abonos detenido no hay fila aplicada y al liberar queda una sola', async ({ page }) => {
    test.setTimeout(90000);
    const resumen = await prepararResumenDeVenta(page);
    await resumen.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(resumen).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await page.locator('app-clientes').locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    const exp = page.locator('app-expediente');
    await expect(exp.locator('[data-testid="tarjeta-factura"]')).toHaveCount(1);
    await exp.locator('[data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    await modalAbono.locator('[data-testid="input-monto-abono"] input:not(.cloned-input)').fill('5000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    const resAbono = page.locator('app-resumen-abono-modal');
    await expect(resAbono).toBeVisible();

    const control = await retenerEscrituraSqlite(page, 'INSERT INTO abonos (');
    const cancelar = modalAbono.locator('[data-testid="btn-cancelar-abono"]');
    const aceptarAbono = resAbono.locator('[data-testid="btn-aceptar-abono"]');
    await aceptarAbono.click();
    await expect.poll(() => control.obtenerIntentos()).toBe(1);
    await expect(cancelar).toHaveAttribute('disabled', '');
    await expect(aceptarAbono).toHaveAttribute('disabled', '');
    await expect(aceptarAbono).toHaveAttribute('aria-busy', 'true');
    expect(await control.obtenerAplicadas()).toBe(0);
    expect(await control.contarFilas('abonos')).toBe(0);

    await control.liberar();
    await expect(resAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);
    expect(await control.obtenerIntentos()).toBe(1);
    expect(await control.obtenerAplicadas()).toBe(1);
    expect(await control.contarFilas('abonos')).toBe(1);
  });
});
