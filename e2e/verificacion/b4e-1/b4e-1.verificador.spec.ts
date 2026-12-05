import { expect, test, type Page } from '@playwright/test';

interface Estado {
  aplicadas: number;
  intentos: number;
  filasEnBd: number | null;
}

async function instalarRetencion(page: Page, fragmento: string, tabla: string): Promise<void> {
  await page.evaluate(
    ([frag, tab]) => {
      const jeep = document.querySelector('jeep-sqlite') as unknown as {
        run: (o: { statement: string }) => Promise<unknown>;
        query: (o: { database: string; statement: string }) => Promise<{ values?: { n: number }[] }>;
      };
      const orig = jeep.run.bind(jeep);
      const w = window as unknown as Record<string, unknown>;
      let liberar!: () => void;
      const compuerta = new Promise<void>((r) => {
        liberar = r;
      });
      let aplicadas = 0;
      let intentos = 0;
      w['__v_liberar'] = liberar;
      w['__v_estado'] = async (): Promise<unknown> => {
        let filas: number | null;
        try {
          const r = await jeep.query({ database: 'gestor_resmas', statement: `SELECT COUNT(*) AS n FROM ${tab};` });
          filas = r.values?.[0]?.n ?? null;
        } catch {
          filas = null;
        }
        return { aplicadas, intentos, filasEnBd: filas };
      };
      Object.defineProperty(jeep, 'run', {
        configurable: true,
        writable: true,
        value: async (o: { statement: string }) => {
          if (o.statement.includes(frag)) {
            intentos += 1;
            await compuerta;
            const res = await orig(o);
            aplicadas += 1;
            return res;
          }
          return orig(o);
        },
      });
    },
    [fragmento, tabla],
  );
}

const estado = (page: Page): Promise<Estado> =>
  page.evaluate(() => (window as unknown as { __v_estado: () => Promise<Estado> }).__v_estado());
const liberar = (page: Page): Promise<void> =>
  page.evaluate(() => (window as unknown as { __v_liberar: () => void }).__v_liberar());

test.describe('Verificador B4E.1', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('con la escritura detenida no hay INSERT aplicado al medir y al liberar queda uno solo', async ({ page }) => {
    test.setTimeout(90000);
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
    const mc = page.locator('app-cliente-modal');
    await mc.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await mc.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(mc).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const vender = page.locator('app-vender');
    await vender.locator('[data-testid="selector-cliente"]').click();
    const sel = page.locator('[data-testid="modal-selector-cliente"]');
    await sel.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(sel).toBeHidden();
    await vender.locator('[data-testid="item-lote"]').first().click();
    const linea = vender.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
    await vender.locator('[data-testid="segment-fiado"]').click();
    await vender.locator('[data-testid="btn-confirmar-venta"]').click();
    const resumen = page.locator('app-resumen-venta-modal');
    await expect(resumen).toBeVisible();

    await instalarRetencion(page, 'INSERT INTO ventas (', 'ventas');
    const aceptar = resumen.locator('[data-testid="btn-aceptar-venta"]');
    const volver = resumen.locator('[data-testid="btn-volver-editar"]');
    await aceptar.click();

    await expect.poll(async () => (await estado(page)).intentos).toBe(1);
    await expect(aceptar).toHaveAttribute('aria-busy', 'true');
    await expect(aceptar).toHaveAttribute('disabled', '');
    await expect(volver).toHaveAttribute('disabled', '');
    // doble toque durante el guardado: no genera un segundo intento
    await aceptar.click({ force: true, noWaitAfter: true, timeout: 2000 }).catch(() => undefined);
    const durante = await estado(page);
    expect(durante.aplicadas).toBe(0);
    expect(durante.intentos).toBe(1);
    expect(durante.filasEnBd).toBe(0);
    await expect(resumen).toBeVisible();

    await liberar(page);
    await expect(resumen).toHaveCount(0);
    const despues = await estado(page);
    expect(despues.aplicadas).toBe(1);
    expect(despues.intentos).toBe(1);
    expect(despues.filasEnBd).toBe(1);
  });

  test('abono: con INSERT INTO abonos detenido no hay fila aplicada y al liberar queda una sola', async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/');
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
    const mc = page.locator('app-cliente-modal');
    await mc.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await mc.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(mc).toHaveCount(0);
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const vender = page.locator('app-vender');
    await vender.locator('[data-testid="selector-cliente"]').click();
    const sel = page.locator('[data-testid="modal-selector-cliente"]');
    await sel.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(sel).toBeHidden();
    await vender.locator('[data-testid="item-lote"]').first().click();
    const linea = vender.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
    await vender.locator('[data-testid="segment-fiado"]').click();
    await vender.locator('[data-testid="btn-confirmar-venta"]').click();
    const resumen = page.locator('app-resumen-venta-modal');
    await resumen.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(resumen).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientes.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    const exp = page.locator('app-expediente');
    await expect(exp.locator('[data-testid="tarjeta-factura"]')).toHaveCount(1);
    await exp.locator('[data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('5000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    const resAbono = page.locator('app-resumen-abono-modal');
    await expect(resAbono).toBeVisible();

    await instalarRetencion(page, 'INSERT INTO abonos (', 'abonos');
    const cancelar = modalAbono.locator('[data-testid="btn-cancelar-abono"]');
    await resAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect.poll(async () => (await estado(page)).intentos).toBe(1);
    await expect(cancelar).toHaveAttribute('disabled', '');
    const durante = await estado(page);
    expect(durante.aplicadas).toBe(0);
    expect(durante.filasEnBd).toBe(0);
    await liberar(page);
    await expect(resAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);
    const despues = await estado(page);
    expect(despues.aplicadas).toBe(1);
    expect(despues.intentos).toBe(1);
    expect(despues.filasEnBd).toBe(1);
  });
});
