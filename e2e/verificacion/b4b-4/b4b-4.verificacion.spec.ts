import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from '../../helpers/errores-consola';

interface CuadroCierre {
  t: number;
  abonoOcultoPorEstilo: boolean;
  abonoVisibleSinTapar: boolean;
  resumenTop: number | null;
  ionModalesEnDom: number;
}

interface ResultadoCierreObservado {
  cuadros: CuadroCierre[];
  ionModalesAlSalirTarjeta: number | null;
  deudaAlSalirTarjeta: string | null;
  deudaEnPrimerPaintTarjeta: string | null;
}

interface CuadroCierreSimple {
  t: number;
  top: number | null;
  ocultoPorEstilo: boolean;
}

async function esperarModalEstable(modal: Locator): Promise<void> {
  await expect(modal).toBeVisible();
  await modal.evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        const header = el.querySelector('ion-header') ?? el;
        let previo = header.getBoundingClientRect().top;
        let estables = 0;
        const comprobar = (): void => {
          const actual = header.getBoundingClientRect().top;
          if (Math.abs(actual - previo) < 0.5 && actual >= 0) {
            estables++;
            if (estables >= 3) {
              resolve();
              return;
            }
          } else {
            estables = 0;
            previo = actual;
          }
          requestAnimationFrame(comprobar);
        };
        requestAnimationFrame(comprobar);
      }),
  );
}

async function prepararObservadorCierre(page: Page): Promise<void> {
  await page.evaluate(() => {
    const win = window as unknown as {
      __verifCierre?: {
        listo: () => boolean;
        terminar: () => ResultadoCierreObservado;
      };
    };

    const inicio = performance.now();
    const cuadros: CuadroCierre[] = [];
    let ionModalesAlSalirTarjeta: number | null = null;
    let deudaAlSalirTarjeta: string | null = null;
    let deudaEnPrimerPaintTarjeta: string | null = null;

    const contarModalesActivosOEnOverlay = (): number =>
      document.querySelectorAll('ion-app > ion-modal, ion-modal.show-modal, app-abono-modal, app-resumen-abono-modal')
        .length;

    const comprobarTarjeta = (): void => {
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      if (tarjeta && ionModalesAlSalirTarjeta === null) {
        ionModalesAlSalirTarjeta = contarModalesActivosOEnOverlay();
        deudaAlSalirTarjeta =
          document.querySelector('[data-testid="expediente-deuda-total"]')?.textContent?.trim() ?? null;
        requestAnimationFrame(() => {
          deudaEnPrimerPaintTarjeta =
            document.querySelector('[data-testid="expediente-deuda-total"]')?.textContent?.trim() ?? null;
        });
      }
    };

    const observer = new MutationObserver(comprobarTarjeta);
    observer.observe(document.body, { childList: true, subtree: true });

    const tomarCuadro = (): void => {
      comprobarTarjeta();
      const abonoEl = document.querySelector('app-abono-modal');
      const ionModalAbono = abonoEl?.closest('ion-modal') ?? null;
      const resumenEl = document.querySelector('app-resumen-abono-modal');

      let resumenTop: number | null = null;
      let resumenRect: DOMRect | null = null;
      if (resumenEl) {
        const ionModalResumen = resumenEl.closest('ion-modal');
        const estiloResumen = ionModalResumen ? getComputedStyle(ionModalResumen) : getComputedStyle(resumenEl);
        if (estiloResumen.visibility !== 'hidden' && parseFloat(estiloResumen.opacity) > 0) {
          resumenRect = resumenEl.getBoundingClientRect();
          resumenTop = resumenRect.top;
        }
      }

      let abonoOcultoPorEstilo = true;
      let abonoVisibleSinTapar = false;
      if (abonoEl && ionModalAbono) {
        const estiloAbono = getComputedStyle(ionModalAbono);
        abonoOcultoPorEstilo = estiloAbono.visibility === 'hidden' || parseFloat(estiloAbono.opacity) === 0;
        if (!abonoOcultoPorEstilo) {
          const r = abonoEl.getBoundingClientRect();
          const left = Math.max(0, r.left);
          const top = Math.max(0, r.top);
          const right = Math.min(window.innerWidth, r.right);
          const bottom = Math.min(window.innerHeight, r.bottom);
          if (right - left > 1 && bottom - top > 1) {
            if (!resumenRect) {
              abonoVisibleSinTapar = true;
            } else {
              const tapadoCompleto =
                resumenRect.left <= left + 1 &&
                resumenRect.top <= top + 1 &&
                resumenRect.right >= right - 1 &&
                resumenRect.bottom >= bottom - 1;
              abonoVisibleSinTapar = !tapadoCompleto;
            }
          }
        }
      }

      cuadros.push({
        t: Math.round(performance.now() - inicio),
        abonoOcultoPorEstilo,
        abonoVisibleSinTapar,
        resumenTop,
        ionModalesEnDom: contarModalesActivosOEnOverlay(),
      });
    };

    const intervalId = window.setInterval(tomarCuadro, 30);
    win.__verifCierre = {
      listo: () =>
        ionModalesAlSalirTarjeta !== null &&
        deudaEnPrimerPaintTarjeta !== null &&
        document.querySelector('app-abono-modal, app-resumen-abono-modal') === null &&
        !Array.from(document.querySelectorAll('ion-modal')).some((m) => m.classList.contains('show-modal')),
      terminar: () => {
        window.clearInterval(intervalId);
        observer.disconnect();
        tomarCuadro();
        comprobarTarjeta();
        return { cuadros, ionModalesAlSalirTarjeta, deudaAlSalirTarjeta, deudaEnPrimerPaintTarjeta };
      },
    };
  });
}

async function recogerObservadorCierre(page: Page): Promise<ResultadoCierreObservado> {
  await page.waitForFunction(
    () => {
      const win = window as unknown as { __verifCierre?: { listo: () => boolean } };
      return Boolean(win.__verifCierre?.listo());
    },
    null,
    { timeout: 10000 },
  );
  return page.evaluate(() => {
    const win = window as unknown as {
      __verifCierre?: { terminar: () => ResultadoCierreObservado };
    };
    const res = win.__verifCierre?.terminar();
    delete win.__verifCierre;
    return (
      res ?? {
        cuadros: [],
        ionModalesAlSalirTarjeta: null,
        deudaAlSalirTarjeta: null,
        deudaEnPrimerPaintTarjeta: null,
      }
    );
  });
}

function verificarUnSoloMovimientoYDeuda(res: ResultadoCierreObservado, deudaEsperada: string): void {
  const topsResumen = res.cuadros.map((c) => c.resumenTop).filter((t): t is number => t !== null);
  expect(topsResumen.length).toBeGreaterThanOrEqual(2);
  const minTop = Math.min(...topsResumen);
  const maxTop = Math.max(...topsResumen);
  expect(maxTop).toBeGreaterThan(minTop + 5);

  const cuadrosDuranteCierre = res.cuadros.filter((c) => c.resumenTop === null || c.resumenTop > minTop + 1);
  expect(cuadrosDuranteCierre.length).toBeGreaterThan(0);
  expect(cuadrosDuranteCierre.filter((c) => c.abonoVisibleSinTapar)).toEqual([]);

  expect(res.ionModalesAlSalirTarjeta).toBe(0);
  expect(res.deudaEnPrimerPaintTarjeta).toBe(deudaEsperada);
}

test.describe('Verificacion independiente B4B.4 — Cierre del abono', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C1, C2, C3, C5, C6: limites, 2da y ultima factura, Volver a editar, Cancelar y doble toque en Aceptar', async ({
    page,
  }) => {
    test.setTimeout(120000);
    const consoleErrors = capturarErroresConsola(page);

    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);

    const inventarioPage = page.locator('app-inventario');
    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-aportar-capital"]').click();
    const modalAporte = page.locator('app-aporte-modal');
    await expect(modalAporte).toBeVisible();
    await modalAporte.locator('[data-testid="input-monto"] input').fill('300000');
    await modalAporte.locator('[data-testid="btn-guardar-aporte"]').click();
    await expect(modalAporte).toHaveCount(0);

    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-nueva-compra"]').click();
    const modalCompra = page.locator('app-nueva-compra-modal');
    await expect(modalCompra).toBeVisible();
    await modalCompra.locator('[data-testid="input-cajas"] input').fill('2');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    const clientesPage = page.locator('app-clientes');
    const modalCliente = page.locator('app-cliente-modal');
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await esperarModalEstable(modalCliente);
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Carlos Prueba');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // Crear 3 facturas fiadas: F1 ($30.000), F2 ($15.000), F3 ($10.000) -> deuda total $55.000
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);
    const venderPage = page.locator('app-vender');
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    const modalResumenVenta = page.locator('app-resumen-venta-modal');

    for (const [cantidad, precio] of [
      ['2', '15000'],
      ['1', '15000'],
      ['1', '10000'],
    ] as const) {
      await venderPage.locator('[data-testid="selector-cliente"]').click();
      await expect(modalSelector).toBeVisible();
      await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Carlos Prueba' }).click();
      await expect(modalSelector).toBeHidden();

      await venderPage.locator('[data-testid="item-lote"]').first().click();
      await venderPage
        .locator('[data-testid="linea-venta"]')
        .first()
        .locator('[data-testid="input-cantidad"] input')
        .fill(cantidad);
      await venderPage
        .locator('[data-testid="linea-venta"]')
        .first()
        .locator('[data-testid="input-precio-unitario"] input')
        .fill(precio);
      await venderPage.locator('[data-testid="segment-fiado"]').click();
      await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
      await expect(modalResumenVenta).toBeVisible();
      await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
      await expect(modalResumenVenta).toHaveCount(0);
    }

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Carlos Prueba' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);

    const expedientePage = page.locator('app-expediente');
    const deudaTotal = expedientePage.locator('[data-testid="expediente-deuda-total"]');
    await expect(deudaTotal).toHaveText('$ 55.000');

    const modalAbono = page.locator('app-abono-modal');
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    const tarjetaAviso = page.locator('[data-testid="tarjeta-aviso"]');

    // 1. C5: Volver a editar desde el resumen anima el cierre del resumen y deja el abono visible y con sus datos;
    // luego Cancelar del modal de abono anima su cierre sin ocultarlo por estilo ni mostrar aviso.
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('12345');
    await modalAbono.locator('[data-testid="medio-transferencia"]').click();
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await page.evaluate(() => {
      const win = window as unknown as { __muestreoVolver?: { terminar: () => CuadroCierreSimple[] } };
      const inicio = performance.now();
      const cuadros: CuadroCierreSimple[] = [];
      const tomar = (): void => {
        const r = document.querySelector('app-resumen-abono-modal');
        const ionModalResumen = r?.closest('ion-modal');
        const estilo = ionModalResumen ? getComputedStyle(ionModalResumen) : null;
        cuadros.push({
          t: Math.round(performance.now() - inicio),
          top: r ? r.getBoundingClientRect().top : null,
          ocultoPorEstilo: estilo ? estilo.visibility === 'hidden' || parseFloat(estilo.opacity) === 0 : false,
        });
      };
      const id = window.setInterval(tomar, 30);
      win.__muestreoVolver = {
        terminar: () => {
          window.clearInterval(id);
          tomar();
          return cuadros;
        },
      };
    });

    await modalResumenAbono.locator('[data-testid="btn-volver-editar"]').click();
    await expect(modalResumenAbono).toHaveCount(0);

    const cuadrosVolver = await page.evaluate(() => {
      const win = window as unknown as { __muestreoVolver?: { terminar: () => CuadroCierreSimple[] } };
      const res = win.__muestreoVolver?.terminar() ?? [];
      delete win.__muestreoVolver;
      return res;
    });
    const topsVolver = cuadrosVolver.map((c) => c.top).filter((t): t is number => t !== null);
    expect(topsVolver.length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...topsVolver)).toBeGreaterThan(Math.min(...topsVolver) + 5);

    // El modal de abono sigue visible, animado y con sus datos
    const estadoAbonoTrasVolver = await modalAbono.evaluate((el) => {
      const ionModal = el.closest('ion-modal') as (HTMLElement & { animated?: boolean }) | null;
      const estilo = ionModal ? getComputedStyle(ionModal) : null;
      return {
        visibility: estilo?.visibility,
        opacity: estilo?.opacity,
        animated: ionModal?.animated,
      };
    });
    expect(estadoAbonoTrasVolver.visibility).toBe('visible');
    expect(parseFloat(estadoAbonoTrasVolver.opacity ?? '0')).toBeGreaterThan(0);
    expect(estadoAbonoTrasVolver.animated).not.toBe(false);
    await expect(modalAbono.locator('[data-testid="input-monto-abono"] input')).toHaveValue('$ 12.345');
    await expect(modalAbono.locator('[data-testid="btn-revisar-abono"]')).toContainText('Revisar abono · $ 12.345');

    // Ahora Cancelar el modal de abono
    await page.evaluate(() => {
      const win = window as unknown as { __muestreoCancelar?: { terminar: () => CuadroCierreSimple[] } };
      const inicio = performance.now();
      const cuadros: CuadroCierreSimple[] = [];
      const tomar = (): void => {
        const a = document.querySelector('app-abono-modal');
        const ionModalAbono = a?.closest('ion-modal');
        const estilo = ionModalAbono ? getComputedStyle(ionModalAbono) : null;
        cuadros.push({
          t: Math.round(performance.now() - inicio),
          top: a ? a.getBoundingClientRect().top : null,
          ocultoPorEstilo: estilo ? estilo.visibility === 'hidden' || parseFloat(estilo.opacity) === 0 : false,
        });
      };
      const id = window.setInterval(tomar, 30);
      win.__muestreoCancelar = {
        terminar: () => {
          window.clearInterval(id);
          tomar();
          return cuadros;
        },
      };
    });

    await modalAbono.locator('[data-testid="btn-cancelar-abono"]').click();
    await expect(modalAbono).toHaveCount(0);

    const cuadrosCancelar = await page.evaluate(() => {
      const win = window as unknown as { __muestreoCancelar?: { terminar: () => CuadroCierreSimple[] } };
      const res = win.__muestreoCancelar?.terminar() ?? [];
      delete win.__muestreoCancelar;
      return res;
    });
    const topsCancelar = cuadrosCancelar.map((c) => c.top).filter((t): t is number => t !== null);
    expect(topsCancelar.length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...topsCancelar)).toBeGreaterThan(Math.min(...topsCancelar) + 5);
    expect(cuadrosCancelar.filter((c) => c.ocultoPorEstilo)).toEqual([]);
    await expect(tarjetaAviso).toHaveCount(0);
    await expect(deudaTotal).toHaveText('$ 55.000');

    // 2. C1, C3 & C6: Abono "A la deuda" valor límite $1 con doble clic rápido en Aceptar -> solo 1 abono ($54.999)
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('1');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await prepararObservadorCierre(page);
    await page.evaluate(() => {
      const btn = document.querySelector('[data-testid="btn-aceptar-abono"]') as HTMLElement | null;
      btn?.click();
      btn?.click();
    });
    const resLimite = await recogerObservadorCierre(page);
    verificarUnSoloMovimientoYDeuda(resLimite, '$ 54.999');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    // 3. C2 & C3: Abono "A una factura" seleccionando la SEGUNDA factura (.nth(1)) por su saldo exacto ($15.000) -> $39.999
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="modo-factura"]').click();
    const opcionesFactura = modalAbono.locator('[data-testid="opcion-factura"]');
    await expect(opcionesFactura).toHaveCount(3);
    await opcionesFactura.nth(1).click();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('15000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await prepararObservadorCierre(page);
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    const resSegunda = await recogerObservadorCierre(page);
    verificarUnSoloMovimientoYDeuda(resSegunda, '$ 39.999');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    // 4. C2 & C3: Abono "A una factura" seleccionando la ÚLTIMA factura (.last()) por $4.999 -> $35.000
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="modo-factura"]').click();
    await expect(opcionesFactura).toHaveCount(2);
    await opcionesFactura.last().click();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('4999');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await prepararObservadorCierre(page);
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    const resUltima = await recogerObservadorCierre(page);
    verificarUnSoloMovimientoYDeuda(resUltima, '$ 35.000');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    // 5. C2 & C3: "Pagar todo" ($35.000) -> $0 y verificar total de 4 abonos registrados (sin duplicado)
    await expedientePage.locator('[data-testid="btn-pagar-todo"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await prepararObservadorCierre(page);
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    const resPagarTodo = await recogerObservadorCierre(page);
    verificarUnSoloMovimientoYDeuda(resPagarTodo, '$ 0');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    await expedientePage.locator('[data-testid="segment-abonos"]').click();
    await expect(expedientePage.locator('[data-testid="tarjeta-abono"]')).toHaveCount(4);

    expect(consoleErrors).toEqual([]);
  });
});
