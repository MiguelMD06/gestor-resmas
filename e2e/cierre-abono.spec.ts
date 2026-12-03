import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from './helpers/errores-consola';

interface CuadroMuestreo {
  t: number;
  cantidadModales: number;
  abonoVisibleSinTapar: boolean;
  resumenTop: number | null;
}

interface ResultadoMuestreo {
  cuadros: CuadroMuestreo[];
  tarjetaConModalAbierto: boolean;
  notaOCerrarAbonoAparecio: boolean;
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

async function iniciarMuestreoCierre(page: Page): Promise<void> {
  await page.evaluate(() => {
    const win = window as unknown as {
      __muestreoCierre?: {
        cuadros: CuadroMuestreo[];
        tarjetaConModalAbierto: boolean;
        intervalId: number;
        observer: MutationObserver;
        terminar: () => ResultadoMuestreo;
      };
    };

    const inicio = performance.now();
    const cuadros: CuadroMuestreo[] = [];
    let tarjetaConModalAbierto = false;
    let notaOCerrarAbonoAparecio = false;

    const hayModalActivo = (): boolean =>
      document.querySelector('app-abono-modal, app-resumen-abono-modal') !== null ||
      Array.from(document.querySelectorAll('ion-modal')).some((m) => m.classList.contains('show-modal'));

    const comprobarTarjeta = (): void => {
      const hayModal = hayModalActivo();
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      if (hayModal && tarjeta) {
        tarjetaConModalAbierto = true;
      }
      const enResumen =
        document.querySelector('app-resumen-abono-modal [data-testid="mensaje-abono-registrado"]') !== null ||
        document.querySelector('app-resumen-abono-modal [data-testid="btn-cerrar-resumen-abono"]') !== null;
      const notaOBotonVisibles = Array.from(
        document.querySelectorAll('[data-testid="mensaje-abono-registrado"], [data-testid="btn-cerrar-resumen-abono"]'),
      ).some((el) => {
        const host = el.closest('ion-modal') ?? el;
        const estilo = getComputedStyle(host);
        return estilo.visibility !== 'hidden' && parseFloat(estilo.opacity) > 0;
      });
      if (enResumen || notaOBotonVisibles) {
        notaOCerrarAbonoAparecio = true;
      }
    };

    const observer = new MutationObserver(comprobarTarjeta);
    observer.observe(document.body, { childList: true, subtree: true });

    const tomarCuadro = (): void => {
      comprobarTarjeta();
      const cantidadModales = document.querySelectorAll('app-abono-modal, app-resumen-abono-modal').length;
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

      let abonoVisibleSinTapar = false;
      if (abonoEl && ionModalAbono) {
        const estiloAbono = getComputedStyle(ionModalAbono);
        const visiblePorEstilo = estiloAbono.visibility !== 'hidden' && parseFloat(estiloAbono.opacity) > 0;
        if (visiblePorEstilo) {
          const r = abonoEl.getBoundingClientRect();
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const left = Math.max(0, r.left);
          const top = Math.max(0, r.top);
          const right = Math.min(vw, r.right);
          const bottom = Math.min(vh, r.bottom);
          const tieneAreaEnViewport = right - left > 1 && bottom - top > 1;
          if (tieneAreaEnViewport) {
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
        cantidadModales,
        abonoVisibleSinTapar,
        resumenTop,
      });
    };

    const intervalId = window.setInterval(tomarCuadro, 30);
    win.__muestreoCierre = {
      cuadros,
      tarjetaConModalAbierto,
      intervalId,
      observer,
      terminar: () => {
        window.clearInterval(intervalId);
        observer.disconnect();
        tomarCuadro();
        return { cuadros, tarjetaConModalAbierto, notaOCerrarAbonoAparecio };
      },
    };
  });
}

async function esperarYRecogerMuestreo(page: Page): Promise<ResultadoMuestreo> {
  await page.waitForFunction(
    () =>
      document.querySelector('app-abono-modal, app-resumen-abono-modal') === null &&
      !Array.from(document.querySelectorAll('ion-modal')).some((m) => m.classList.contains('show-modal')),
    null,
    { timeout: 10000 },
  );
  return page.evaluate(() => {
    const win = window as unknown as {
      __muestreoCierre?: {
        terminar: () => ResultadoMuestreo;
      };
    };
    const res = win.__muestreoCierre?.terminar();
    delete win.__muestreoCierre;
    return res ?? { cuadros: [], tarjetaConModalAbierto: false, notaOCerrarAbonoAparecio: false };
  });
}

function verificarMuestreoUnSoloMovimiento(resultado: ResultadoMuestreo): void {
  expect(resultado.tarjetaConModalAbierto).toBe(false);
  expect(resultado.notaOCerrarAbonoAparecio).toBe(false);
  expect(resultado.cuadros.length).toBeGreaterThan(0);

  const topsResumen = resultado.cuadros.map((c) => c.resumenTop).filter((top): top is number => top !== null);
  expect(topsResumen.length).toBeGreaterThanOrEqual(2);
  const minTop = Math.min(...topsResumen);
  const maxTop = Math.max(...topsResumen);
  expect(maxTop).toBeGreaterThan(minTop);

  // Once the summary starts sliding down (or has left the DOM), the abono modal must never be visible
  const cuadrosDuranteCierre = resultado.cuadros.filter((c) => c.resumenTop === null || c.resumenTop > minTop + 1);
  expect(cuadrosDuranteCierre.length).toBeGreaterThan(0);
  const cuadrosConAbonoVisible = cuadrosDuranteCierre.filter((c) => c.abonoVisibleSinTapar);
  expect(cuadrosConAbonoVisible).toEqual([]);
}

test.describe('B4B.4 — Cierre del abono en un solo movimiento (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C1, C2, C3: al Aceptar abono (A la deuda, A una factura y Pagar todo) el modal de abono nunca reaparece y la tarjeta sale sin modales', async ({
    page,
  }) => {
    test.setTimeout(90000);
    const consoleErrors = capturarErroresConsola(page);

    // 1. Aportar capital y comprar 1 caja Carta
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);

    const inventarioPage = page.locator('app-inventario');
    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-aportar-capital"]').click();
    const modalAporte = page.locator('app-aporte-modal');
    await expect(modalAporte).toBeVisible();
    await modalAporte.locator('[data-testid="input-monto"] input').fill('200000');
    await modalAporte.locator('[data-testid="btn-guardar-aporte"]').click();
    await expect(modalAporte).toHaveCount(0);

    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-nueva-compra"]').click();
    const modalCompra = page.locator('app-nueva-compra-modal');
    await expect(modalCompra).toBeVisible();
    await modalCompra.locator('[data-testid="input-cajas"] input').fill('1');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    // 2. Crear cliente Ana Pérez
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    const clientesPage = page.locator('app-clientes');
    const modalCliente = page.locator('app-cliente-modal');
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await esperarModalEstable(modalCliente);
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // 3. Vender F1 ($30.000 fiado) y F2 ($15.000 con abono inicial $5.000) -> deuda $40.000
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);

    const venderPage = page.locator('app-vender');
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    const modalResumenVenta = page.locator('app-resumen-venta-modal');

    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await expect(modalSelector).toBeVisible();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(modalSelector).toBeHidden();

    await venderPage.locator('[data-testid="item-lote"]').first().click();
    await venderPage
      .locator('[data-testid="linea-venta"]')
      .first()
      .locator('[data-testid="input-cantidad"] input')
      .fill('2');
    await venderPage
      .locator('[data-testid="linea-venta"]')
      .first()
      .locator('[data-testid="input-precio-unitario"] input')
      .fill('15000');
    await venderPage.locator('[data-testid="segment-fiado"]').click();
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    await expect(modalResumenVenta).toBeVisible();
    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await expect(modalSelector).toBeVisible();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(modalSelector).toBeHidden();

    await venderPage.locator('[data-testid="item-lote"]').first().click();
    await venderPage
      .locator('[data-testid="linea-venta"]')
      .first()
      .locator('[data-testid="input-cantidad"] input')
      .fill('1');
    await venderPage
      .locator('[data-testid="linea-venta"]')
      .first()
      .locator('[data-testid="input-precio-unitario"] input')
      .fill('15000');
    await venderPage.locator('[data-testid="segment-abono-inicial"]').click();
    await venderPage.locator('[data-testid="input-abono-inicial"] input').fill('5000');
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    await expect(modalResumenVenta).toBeVisible();
    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    // 4. Ir al expediente de Ana (deuda $40.000)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);

    const expedientePage = page.locator('app-expediente');
    const deudaTotal = expedientePage.locator('[data-testid="expediente-deuda-total"]');
    await expect(deudaTotal).toHaveText('$ 40.000');

    const modalAbono = page.locator('app-abono-modal');
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    const tarjetaAviso = page.locator('[data-testid="tarjeta-aviso"]');

    // 5. C1 & C3: Abono "A la deuda" de $15.000 -> deuda pasa a $25.000
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('15000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await iniciarMuestreoCierre(page);
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    const muestreoDeuda = await esperarYRecogerMuestreo(page);

    verificarMuestreoUnSoloMovimiento(muestreoDeuda);
    await expect(modalAbono).toHaveCount(0);
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(deudaTotal).toHaveText('$ 25.000');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    // 6. C2 & C3: Abono "A una factura" de $5.000 -> deuda pasa a $20.000
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="modo-factura"]').click();
    await modalAbono.locator('[data-testid="opcion-factura"]').first().click();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('5000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await iniciarMuestreoCierre(page);
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    const muestreoFactura = await esperarYRecogerMuestreo(page);

    verificarMuestreoUnSoloMovimiento(muestreoFactura);
    await expect(modalAbono).toHaveCount(0);
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(deudaTotal).toHaveText('$ 20.000');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    // 7. C2 & C3: "Pagar todo" ($20.000) -> deuda pasa a $0
    await expedientePage.locator('[data-testid="btn-pagar-todo"]').click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await esperarModalEstable(modalResumenAbono);

    await iniciarMuestreoCierre(page);
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    const muestreoPagarTodo = await esperarYRecogerMuestreo(page);

    verificarMuestreoUnSoloMovimiento(muestreoPagarTodo);
    await expect(modalAbono).toHaveCount(0);
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(deudaTotal).toHaveText('$ 0');
    await expect(tarjetaAviso).toContainText('Abono registrado');
    await page.waitForTimeout(2000);
    await expect(tarjetaAviso).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });
});
