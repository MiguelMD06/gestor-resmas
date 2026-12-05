import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from './helpers/errores-consola';
import {
  contarClientesConNombre,
  contarGuardadosDeCliente,
  fallarProximoGuardadoDeCliente,
  verificarTocableConTarjetaVisible,
} from './helpers/falla-guardado-cliente';
import { verificarTarjetaEnZonaDelModal } from './helpers/zona-aviso';

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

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

async function verificarTarjetaCentradaYNoTactil(page: Page, anchoEsperado: 200 | 280): Promise<Rect> {
  const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
  await expect(tarjeta).toBeVisible();
  await page.waitForFunction(
    (ancho) => {
      const el = document.querySelector('[data-testid="tarjeta-aviso"]');
      if (!el) return false;
      return Math.round(el.getBoundingClientRect().width) === ancho;
    },
    anchoEsperado,
    { timeout: 1000 },
  );
  const rect = await rectDe(tarjeta);

  const centroX = rect.left + rect.width / 2;
  const centroY = rect.top + rect.height / 2;
  expect(Math.abs(centroX - 195)).toBeLessThanOrEqual(2);
  expect(Math.abs(centroY - 422)).toBeLessThanOrEqual(2);
  expect(Math.round(rect.width)).toBe(anchoEsperado);
  await verificarNoTactil(page, rect);

  return rect;
}

/** Fails if a touch on the center of the card would hit the card instead of what is below. */
async function verificarNoTactil(page: Page, rect: Rect): Promise<void> {
  const pasaToque = await page.evaluate(
    ({ x, y }) => {
      const debajo = document.elementFromPoint(x, y);
      if (!debajo) {
        return false;
      }
      return !debajo.closest('.app-aviso-capa');
    },
    { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
  );
  expect(pasaToque).toBe(true);
}

test.describe('B4B.3 — Confirmaciones y errores con tarjeta al centro (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C3, C4, C5, C6, C7, C12, C13: tarjeta centrada, no táctil, después de cerrar modal y recargar', async ({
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

    // 2. Crear Ana Pérez
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    const clientesPage = page.locator('app-clientes');
    const modalCliente = page.locator('app-cliente-modal');

    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await esperarModalEstable(modalCliente);
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await modalCliente.locator('[data-testid="input-telefono"] input').fill('3001112233');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // 3. C5: Vender a Ana F1 ($30.000 fiado) y F2 ($15.000 con abono inicial $5.000)
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);

    const venderPage = page.locator('app-vender');
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    const modalResumenVenta = page.locator('app-resumen-venta-modal');
    const tabBar = page.locator('ion-tab-bar');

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

    // Volver a editar no muestra tarjeta de éxito (C5)
    await modalResumenVenta.locator('[data-testid="btn-volver-editar"]').click();
    await expect(modalResumenVenta).toHaveCount(0);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);

    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    await expect(modalResumenVenta).toBeVisible();
    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    // "Venta registrada" centrada, no táctil, sin cruzar botones ni barra
    const tarjetaVenta = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjetaVenta).toContainText('Venta registrada');
    await expect(tarjetaVenta).toHaveAttribute('role', 'status');
    const ventaRect = await verificarTarjetaCentradaYNoTactil(page, 200);
    const btnConfirmarRect = await rectDe(venderPage.locator('[data-testid="btn-confirmar-venta"]'));
    const tabBarRectEnVender = await rectDe(tabBar);
    expect(seCruzan(ventaRect, btnConfirmarRect)).toBe(false);
    expect(seCruzan(ventaRect, tabBarRectEnVender)).toBe(false);

    // C6: la tarjeta de éxito desaparece sola antes de 2 s
    await expect(tarjetaVenta).toHaveCount(0, { timeout: 2000 });

    // Segunda venta F2 ($15.000 con abono inicial $5.000)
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
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 40.000');
    const btnRegistrarAbono = expedientePage.locator('[data-testid="btn-registrar-abono"]');
    const btnPagarTodo = expedientePage.locator('[data-testid="btn-pagar-todo"]');

    // C4 negativo: abrir abono y cancelar no muestra tarjeta
    await btnRegistrarAbono.click();
    const modalAbono = page.locator('app-abono-modal');
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="btn-cancelar-abono"]').click();
    await expect(modalAbono).toHaveCount(0);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);

    // 5. C12: tarjeta de error de 280 px en la zona libre del modal, salida de una falla real al guardar el cliente
    await expedientePage.locator('[data-testid="btn-editar-cliente"]').click();
    await esperarModalEstable(modalCliente);
    const inputNombre = modalCliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)');
    await inputNombre.fill('Ana María Pérez');
    await fallarProximoGuardadoDeCliente(page);
    const btnGuardarCliente = modalCliente.locator('[data-testid="btn-guardar-cliente"]');
    await btnGuardarCliente.click();

    const tarjetaError = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjetaError.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
    await expect(tarjetaError.locator('.app-aviso-detalle')).toHaveText('Ocurrió un error inesperado');
    // Over the modal: centered between the header and Guardar, crossing neither of them nor Cancelar
    const btnCancelarCliente = modalCliente.locator('[data-testid="btn-cancelar"]');
    const errorRect = await verificarTarjetaEnZonaDelModal(modalCliente, btnGuardarCliente, btnCancelarCliente);
    await verificarNoTactil(page, errorRect);
    await expect(tarjetaError).toHaveAttribute('role', 'alert');

    expect(errorRect.top).toBeGreaterThanOrEqual(0);
    expect(errorRect.bottom).toBeLessThanOrEqual(844);
    expect(errorRect.left).toBeGreaterThanOrEqual(0);
    expect(errorRect.right).toBeLessThanOrEqual(390);

    await verificarTocableConTarjetaVisible(btnCancelarCliente);

    const detalleCabe = await page.evaluate(() => {
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      const detalle = tarjeta?.querySelector('.app-aviso-detalle');
      if (!tarjeta || !detalle) return false;
      const tr = tarjeta.getBoundingClientRect();
      const dr = detalle.getBoundingClientRect();
      return (
        dr.left >= tr.left &&
        dr.right <= tr.right &&
        dr.bottom <= tr.bottom &&
        detalle.scrollWidth <= detalle.clientWidth + 1
      );
    });
    expect(detalleCabe).toBe(true);

    // Reintento: el modal conserva lo escrito y el segundo guardado se aplica una sola vez
    await expect(modalCliente).toBeVisible();
    await expect(inputNombre).toHaveValue('Ana María Pérez');
    await expect(btnGuardarCliente.locator('button')).toBeEnabled();
    await expect(btnGuardarCliente).not.toHaveClass(/button-disabled/);
    await btnGuardarCliente.click();
    await expect(modalCliente).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="expediente-nombre"]')).toHaveText('Ana María Pérez');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Ana María Pérez')).toEqual([{ total: 1 }]);

    // 6. C4 & C13: Guardar abono de $35.000; verificar con MutationObserver que NUNCA sale con el modal en el DOM
    await btnRegistrarAbono.click();
    await esperarModalEstable(modalAbono);
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('35000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    await expect(modalResumenAbono).toBeVisible();

    await page.evaluate(() => {
      const win = window as unknown as { __avisoConModal?: boolean; __obsAviso?: MutationObserver };
      win.__avisoConModal = false;
      const comprobar = (): void => {
        const hayAviso = document.querySelector('[data-testid="tarjeta-aviso"]') !== null;
        const hayModal =
          document.querySelector('app-abono-modal') !== null ||
          document.querySelector('app-resumen-abono-modal') !== null;
        if (hayAviso && hayModal) {
          win.__avisoConModal = true;
        }
      };
      comprobar();
      const obs = new MutationObserver(comprobar);
      obs.observe(document.body, { childList: true, subtree: true });
      win.__obsAviso = obs;
    });

    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);

    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 5.000');
    const tarjetaAbono = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjetaAbono).toContainText('Abono registrado');
    await expect(tarjetaAbono).toHaveAttribute('role', 'status');
    await verificarTarjetaCentradaYNoTactil(page, 200);

    const avisoSalioConModal = await page.evaluate(() => {
      const win = window as unknown as { __avisoConModal?: boolean; __obsAviso?: MutationObserver };
      win.__obsAviso?.disconnect();
      return Boolean(win.__avisoConModal);
    });
    expect(avisoSalioConModal).toBe(false);

    // C3: clic dentro de la tarjeta llega al elemento debajo (no la tarjeta) sin abrir modales
    const rectTarjeta = await rectDe(tarjetaAbono);
    const puntoSeguro = await page.evaluate((rect) => {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const candidatos = [
        { x: cx, y: cy },
        { x: cx, y: rect.top + 8 },
        { x: cx, y: rect.bottom - 8 },
        { x: rect.left + 8, y: cy },
        { x: rect.right - 8, y: cy },
      ];
      for (const p of candidatos) {
        const el = document.elementFromPoint(p.x, p.y);
        if (el && !el.closest('.app-aviso-capa') && !el.closest('ion-button, button, a')) {
          return p;
        }
      }
      return null;
    }, rectTarjeta);
    expect(puntoSeguro).not.toBeNull();
    await page.evaluate(() => {
      const win = window as unknown as { __ultimoClickTargetEnCapa?: boolean };
      win.__ultimoClickTargetEnCapa = undefined;
      document.addEventListener(
        'click',
        (ev: MouseEvent) => {
          const target = ev.target as Element | null;
          win.__ultimoClickTargetEnCapa = Boolean(target?.closest('.app-aviso-capa'));
        },
        { once: true, capture: true },
      );
    });
    await page.mouse.click(puntoSeguro!.x, puntoSeguro!.y);
    const clickEnCapa = await page.evaluate(
      () => (window as unknown as { __ultimoClickTargetEnCapa?: boolean }).__ultimoClickTargetEnCapa,
    );
    expect(clickEnCapa).toBe(false);

    // C7: Tocar enseguida Pagar todo quita la tarjeta inmediatamente
    await btnPagarTodo.click();
    await expect(modalAbono).toBeVisible();
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);

    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await expect(modalResumenAbono).toBeVisible();
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);

    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 0');
    await expect(expedientePage.locator('[data-testid="expediente-facturas-con-saldo"]')).toHaveText('Al día');
    await expect(expedientePage.locator('[data-testid="btn-registrar-abono"]')).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="btn-pagar-todo"]')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });
});
