// Visual review of stage 4D: error card over each sheet modal, at 390x844 with a 40 px status bar.
import { expect, test, type Locator, type Page } from '@playwright/test';

import { fallarProximaEscritura } from '../../../e2e/helpers/falla-escritura';

const SALIDA = 'planificacion/etapas/4d-tarjeta-en-modales/revision';
type Hoja = HTMLElement & { setCurrentBreakpoint(b: number): Promise<void> };

async function altura(modal: Locator, valor: number): Promise<void> {
  await modal.evaluate((el, v) => (el.closest('ion-modal') as Hoja).setCurrentBreakpoint(v), valor);
  await modal.page().waitForTimeout(700);
}

async function fallarYCapturar(page: Page, boton: Locator, fragmento: string, nombre: string): Promise<void> {
  await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0, { timeout: 5000 });
  await fallarProximaEscritura(page, fragmento);
  await boton.click();
  await expect(page.locator('[data-testid="tarjeta-aviso"] .app-aviso-titulo')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SALIDA}/${nombre}.png` });
}

async function inventario(page: Page, accion: string): Promise<void> {
  await page.locator('app-inventario [data-testid="fab-principal"]').click();
  await page.locator(`app-inventario [data-testid="${accion}"]`).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/inventario$/);
  await page.addStyleTag({ content: 'html { --safe-area-inset-top: 40px; }' });
});

test('capturas', async ({ page }) => {
  test.setTimeout(180_000);
  // Aporte at 0.72 and 0.95
  await inventario(page, 'fab-aportar-capital');
  const aporte = page.locator('app-aporte-modal');
  await page.waitForTimeout(700);
  await aporte.locator('[data-testid="input-monto"] input').fill('200000');
  const guardarAporte = aporte.locator('[data-testid="btn-guardar-aporte"]');
  await fallarYCapturar(page, guardarAporte, 'INSERT INTO movimientos_dinero', 'despues-aporte-072');
  await altura(aporte, 0.95);
  await fallarYCapturar(page, guardarAporte, 'INSERT INTO movimientos_dinero', 'despues-aporte-095');
  await guardarAporte.click();
  await expect(aporte).toHaveCount(0);

  // Compra at 0.92
  await inventario(page, 'fab-nueva-compra');
  const compra = page.locator('app-nueva-compra-modal');
  await page.waitForTimeout(700);
  await compra.locator('[data-testid="input-cajas"] input').fill('1');
  await compra.locator('[data-testid="input-costo-caja"] input').fill('100000');
  const guardarCompra = compra.locator('[data-testid="btn-guardar-compra"]');
  await fallarYCapturar(page, guardarCompra, 'INSERT INTO lotes_cajas', 'despues-compra-092');
  await guardarCompra.click();
  await expect(compra).toHaveCount(0);

  // Nuevo cliente at 0.65, then editar cliente at 0.65 and 0.9
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await page.locator('app-clientes [data-testid="fab-nuevo-cliente"]').click();
  const cliente = page.locator('app-cliente-modal');
  await page.waitForTimeout(700);
  await cliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Ana Pérez');
  const guardarCliente = cliente.locator('[data-testid="btn-guardar-cliente"]');
  await fallarYCapturar(page, guardarCliente, 'INSERT INTO clientes', 'despues-nuevo-cliente-065');
  await guardarCliente.click();
  await expect(cliente).toHaveCount(0);
  await page.locator('app-clientes [data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
  await page.locator('app-expediente [data-testid="btn-editar-cliente"]').click();
  await page.waitForTimeout(700);
  await cliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Ana María Pérez');
  await fallarYCapturar(page, guardarCliente, 'UPDATE clientes', 'editar-cliente-065-final');
  await altura(cliente, 0.9);
  await fallarYCapturar(page, guardarCliente, 'UPDATE clientes', 'editar-cliente-09-final');
});
