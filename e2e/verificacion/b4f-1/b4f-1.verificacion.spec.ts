import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from '../../helpers/errores-consola';

const porId = (raiz: Page | Locator, testId: string): Locator => raiz.locator(`[data-testid="${testId}"]`);

async function abrirDeInventario(page: Page, accion: string, modal: string): Promise<Locator> {
  const inventario = page.locator('app-inventario');
  await porId(inventario, 'fab-principal').click();
  await porId(inventario, accion).click();
  const vista = page.locator(modal);
  await expect(vista).toBeVisible();
  return vista;
}

async function aportar(page: Page, monto: string, medio: 'efectivo' | 'transferencia'): Promise<void> {
  const aporte = await abrirDeInventario(page, 'fab-aportar-capital', 'app-aporte-modal');
  await porId(aporte, `medio-${medio}`).click();
  await porId(aporte, 'input-monto').locator('input').fill(monto);
  await porId(aporte, 'btn-guardar-aporte').click();
  await expect(aporte).toHaveCount(0);
}

test.describe('Verificación B4F.1 — intentos de romperlo', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  let erroresConsola: string[];

  test.beforeEach(async ({ page }) => {
    erroresConsola = capturarErroresConsola(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);
  });

  test('saldo de la compra: chip, dos puntos y monto con montos grandes en varios anchos', async ({ page }) => {
    test.setTimeout(240_000);
    const problemas: string[] = [];
    for (const [paso, monto] of ['0', '400000', '12000000', '999999999'].entries()) {
      // '0' checks the empty pockets
      if (monto !== '0') {
        await aportar(page, monto, 'transferencia');
        await aportar(page, monto, 'efectivo');
      }
      await page.setViewportSize({ width: 390, height: 844 });
      const compra = await abrirDeInventario(page, 'fab-nueva-compra', 'app-nueva-compra-modal');
      await porId(compra, 'input-cajas').locator('input').fill('2');
      await porId(compra, 'input-costo-caja').locator('input').fill('120000');
      for (const medio of ['transferencia', 'efectivo'] as const) {
        await porId(compra, `medio-${medio}`).click();
        const fila = compra.locator('.previa-fila', { hasText: 'Saldo disponible' });
        const nombre = medio === 'efectivo' ? 'Efectivo' : 'Transferencia';
        await expect(fila.locator('app-chip-medio')).toHaveText(nombre);
        expect(await fila.locator(':scope > span').first().textContent()).toBe(`Saldo disponible en ${nombre}: `);
        for (let ancho = 320; ancho <= 430; ancho++) {
          await page.setViewportSize({ width: ancho, height: 844 });
          await fila.scrollIntoViewIfNeeded();
          const m = await fila.evaluate((el) => {
            const [izquierda, derecha] = [...el.querySelectorAll(':scope > span')];
            const chip = el.querySelector('app-chip-medio')!.getBoundingClientRect();
            const dosPuntos = document.createRange();
            const texto = chip && el.querySelector('app-chip-medio')!.nextSibling!;
            dosPuntos.setStart(texto, 0);
            dosPuntos.setEnd(texto, 1);
            const p = dosPuntos.getBoundingClientRect();
            const rango = document.createRange();
            rango.selectNodeContents(derecha);
            const saldo = rango.getBoundingClientRect();
            const marco = el.getBoundingClientRect();
            const izq = izquierda.getBoundingClientRect();
            return {
              dosPuntosSueltos: p.top >= chip.bottom || p.bottom <= chip.top,
              chipDentro: chip.left >= marco.left - 0.5 && chip.right <= marco.right + 0.5,
              saldoDentro: saldo.right <= marco.right + 0.5,
              renglonesSaldo: rango.getClientRects().length,
              seMontan: saldo.left < Math.min(izq.right, chip.right) - 0.5 && saldo.top < chip.bottom,
            };
          });
          if (m.dosPuntosSueltos || !m.chipDentro || !m.saldoDentro || m.renglonesSaldo !== 1 || m.seMontan) {
            problemas.push(`paso ${paso} ${medio} ${ancho}px ${JSON.stringify(m)}`);
          }
        }
        await page.setViewportSize({ width: 390, height: 844 });
      }
      await porId(compra, 'btn-cancelar').click();
      await expect(compra).toHaveCount(0);
    }
    expect(problemas).toEqual([]);
    expect(erroresConsola).toEqual([]);
  });

  test('toques alternados sin esperar, teclado y nombre accesible en aporte y compra', async ({ page }) => {
    const aporte = await abrirDeInventario(page, 'fab-aportar-capital', 'app-aporte-modal');
    await expect(aporte.getByRole('tablist', { name: 'Medio de pago' })).toHaveCount(1);
    await porId(aporte, 'medio-transferencia').locator('button').focus();
    await page.keyboard.press('Enter');
    await expect(porId(aporte, 'medio-transferencia')).toHaveClass(/segment-button-checked/);
    await porId(aporte, 'input-monto').locator('input').fill('900000');
    await porId(aporte, 'btn-guardar-aporte').click();
    await expect(aporte).toHaveCount(0);
    await aportar(page, '500000', 'efectivo');

    const compra = await abrirDeInventario(page, 'fab-nueva-compra', 'app-nueva-compra-modal');
    await expect(compra.getByRole('tablist', { name: 'Medio de pago' })).toHaveCount(1);
    await porId(compra, 'input-cajas').locator('input').fill('1');
    await porId(compra, 'input-costo-caja').locator('input').fill('100000');
    for (const medio of ['transferencia', 'efectivo', 'transferencia', 'efectivo', 'transferencia']) {
      await porId(compra, `medio-${medio}`).click();
    }
    await expect(compra.locator('ion-card')).toContainText('Saldo disponible en Transferencia: $ 900.000');
    for (const medio of ['efectivo', 'transferencia', 'efectivo']) {
      await porId(compra, `medio-${medio}`).click();
    }
    await expect(compra.locator('ion-card')).toContainText('Saldo disponible en Efectivo: $ 500.000');
    await porId(compra, 'btn-guardar-compra').click();
    await expect(compra).toHaveCount(0);
    const medios = await page.evaluate(async () => {
      const jeep = document.querySelector('jeep-sqlite') as unknown as {
        query: (o: { database: string; statement: string }) => Promise<{ values?: { medio: string }[] }>;
      };
      const res = await jeep.query({
        database: 'gestor_resmas',
        statement: 'SELECT medio_pago_compra AS medio FROM lotes_cajas;',
      });
      return (res.values ?? []).map((f) => f.medio);
    });
    expect(medios).toEqual(['EFECTIVO']);
    expect(erroresConsola).toEqual([]);
  });

  test('montos grandes a 320 px: resumen de venta, resumen de abono, expediente y Vender', async ({ page }) => {
    test.setTimeout(90_000);
    await aportar(page, '999999999', 'efectivo');
    const compra = await abrirDeInventario(page, 'fab-nueva-compra', 'app-nueva-compra-modal');
    await porId(compra, 'input-cajas').locator('input').fill('2');
    await porId(compra, 'input-costo-caja').locator('input').fill('120000');
    await porId(compra, 'btn-guardar-compra').click();
    await expect(compra).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await porId(page.locator('app-clientes'), 'fab-nuevo-cliente').click();
    const cliente = page.locator('app-cliente-modal');
    await cliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Ana Pérez');
    await porId(cliente, 'btn-guardar-cliente').click();
    await expect(cliente).toHaveCount(0);

    await page.setViewportSize({ width: 320, height: 844 });
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const vender = page.locator('app-vender');
    await porId(vender, 'selector-cliente').click();
    const selector = porId(page, 'modal-selector-cliente');
    await selector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(selector).toBeHidden();
    await porId(vender, 'item-lote').first().click();
    await porId(vender, 'input-cantidad').locator('input').fill('20');
    await porId(vender, 'input-precio-unitario').locator('input').fill('99999999');
    await porId(vender, 'segment-abono-inicial').click();
    await porId(vender, 'input-abono-inicial').locator('input').fill('999999999');
    await expect(vender.getByRole('tablist', { name: 'Medio de pago' })).toHaveCount(1);
    await porId(vender, 'medio-transferencia').click();
    await porId(vender, 'btn-confirmar-venta').click();

    const resumen = page.locator('app-resumen-venta-modal');
    const pago = porId(resumen, 'resumen-pago');
    await expect(pago).toHaveText('Abono inicial de $ 999.999.999 · Transferencia');
    const dentro = (chip: Locator): Promise<boolean> =>
      chip.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const m = el.parentElement!.getBoundingClientRect();
        return r.left >= m.left - 0.5 && r.right <= m.right + 0.5 && r.right <= window.innerWidth && r.height === 24;
      });
    expect(await dentro(pago.locator('app-chip-medio'))).toBe(true);
    await porId(resumen, 'btn-aceptar-venta').click();
    await expect(resumen).toHaveCount(0);
    await expect(porId(vender, 'item-lote')).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await page.locator('app-clientes [data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    await porId(page.locator('app-expediente'), 'btn-registrar-abono').click();
    const abono = page.locator('app-abono-modal');
    await expect(abono.getByRole('tablist', { name: 'Medio de pago' })).toHaveCount(1);
    await porId(abono, 'medio-transferencia').click();
    await porId(abono, 'input-monto-abono').locator('input').fill('500000000');
    await porId(abono, 'btn-revisar-abono').click();
    const resumenAbono = page.locator('app-resumen-abono-modal');
    await expect(porId(resumenAbono, 'resumen-medio')).toHaveText('Transferencia');
    await expect(porId(resumenAbono, 'resumen-medio').locator('ion-icon svg')).toBeVisible();
    const medidas = await porId(resumenAbono, 'resumen-medio').evaluate((dd) => {
      const c = dd.querySelector('app-chip-medio')!.getBoundingClientRect();
      const d = dd.getBoundingClientRect();
      return { chip: [c.left, c.right, c.width, c.height], dd: [d.left, d.right, d.width, d.height] };
    });
    // The chip is a whole 24 px pill inside the screen
    expect(medidas.chip[3]).toBe(24);
    expect(medidas.chip[0]).toBeGreaterThanOrEqual(0);
    expect(medidas.chip[1]).toBeLessThanOrEqual(320);
    await porId(resumenAbono, 'btn-aceptar-abono').click();
    await expect(abono).toHaveCount(0);

    const expediente = page.locator('app-expediente');
    await porId(expediente, 'segment-abonos').click();
    const chips = porId(expediente, 'tarjeta-abono').locator('app-chip-medio');
    await expect(chips).toHaveText(['Transferencia', 'Transferencia']);
    for (const indice of [0, 1]) {
      await chips.nth(indice).scrollIntoViewIfNeeded();
      expect(await dentro(chips.nth(indice))).toBe(true);
    }
    expect(erroresConsola).toEqual([]);
  });
});
