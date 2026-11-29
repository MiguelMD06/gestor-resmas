import { expect, test, type Locator, type Page } from '@playwright/test';

import { OPCIONES_AVISO } from '../src/app/shared/ui/aviso-opciones';

import { capturarErroresConsola } from './helpers/errores-consola';

interface IonToastLike extends HTMLElement {
  message: string;
  duration: number;
  color: string;
  position: string;
  positionAnchor?: Element | string;
  present(): Promise<void>;
  dismiss(): Promise<boolean>;
}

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
  const box = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  });
  return box;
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

async function rectContenedorToast(page: Page): Promise<Rect> {
  const toast = page.locator('ion-toast').first();
  await expect(toast).toBeVisible();
  await page.waitForFunction(() => {
    const el = document.querySelector('ion-toast');
    const wrapper = el?.shadowRoot?.querySelector('[part="container"], .toast-wrapper');
    if (!wrapper) return false;
    const r = wrapper.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  return toast.evaluate((el) => {
    const wrapper = el.shadowRoot?.querySelector('[part="container"], .toast-wrapper') ?? el;
    const r = wrapper.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  });
}

test.describe('B4B.2 — Expediente sin deuda, Hoy en abono y avisos que no tapan', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C1, C2, C6, C8, C10, C11: flujo completo a 390x844', async ({ page }) => {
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

    // 2. Crear Ana Pérez y Beto (sin compras)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    const clientesPage = page.locator('app-clientes');
    const modalCliente = page.locator('app-cliente-modal');

    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await esperarModalEstable(modalCliente);

    // E11 (parte 1): En modal de cliente real, un aviso de error no se cruza con Guardar ni Cancelar
    await modalCliente.evaluate(async (modalEl, opts) => {
      const header = modalEl.querySelector('ion-header');
      const toast = document.createElement('ion-toast') as IonToastLike;
      toast.message = 'Error de prueba cliente';
      toast.duration = opts.duration;
      toast.color = opts.color;
      toast.position = opts.position;
      if (header) {
        toast.positionAnchor = header;
      }
      document.body.appendChild(toast);
      await toast.present();
    }, OPCIONES_AVISO.error);
    const toastErrorClienteRect = await rectContenedorToast(page);
    const btnGuardarClienteRect = await rectDe(modalCliente.locator('[data-testid="btn-guardar-cliente"]'));
    const btnCancelarClienteRect = await rectDe(modalCliente.locator('[data-testid="btn-cancelar"]'));
    expect(toastErrorClienteRect.top).toBeGreaterThanOrEqual(0);
    expect(toastErrorClienteRect.bottom).toBeLessThanOrEqual(844);
    expect(seCruzan(toastErrorClienteRect, btnGuardarClienteRect)).toBe(false);
    expect(seCruzan(toastErrorClienteRect, btnCancelarClienteRect)).toBe(false);
    await page.evaluate(async () => {
      const t = document.querySelector('ion-toast') as IonToastLike | null;
      if (t) {
        await t.dismiss();
        t.remove();
      }
    });
    await expect(page.locator('ion-toast')).toHaveCount(0);

    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await modalCliente.locator('[data-testid="input-telefono"] input').fill('3001112233');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await esperarModalEstable(modalCliente);
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Beto');
    await modalCliente.locator('[data-testid="input-telefono"] input').fill('3002223344');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // E3: Expediente de Beto (nunca compró) -> sin botones de abono/pago en el DOM
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Beto' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);
    const expedientePage = page.locator('app-expediente');
    await expect(expedientePage.locator('[data-testid="expediente-nombre"]')).toHaveText('Beto');
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 0');
    await expect(expedientePage.locator('[data-testid="expediente-facturas-con-saldo"]')).toHaveText('Al día');
    await expect(expedientePage.locator('[data-testid="btn-registrar-abono"]')).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="btn-pagar-todo"]')).toHaveCount(0);
    await expedientePage.locator('[data-testid="btn-volver"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    // 3. Vender a Ana F1 ($30.000 fiado) y F2 ($15.000 con abono inicial $5.000) -> C11 aviso en Vender
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);

    const venderPage = page.locator('app-vender');
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    const modalResumenVenta = page.locator('app-resumen-venta-modal');
    const tabBar = page.locator('#app-tab-bar');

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

    // C11: "Venta registrada" encima de vender-footer sin cruzarse con Confirmar venta ni con la barra de pestañas
    await expect(page.locator('ion-toast')).toContainText('Venta registrada');
    const toastVentaRect = await rectContenedorToast(page);
    const btnConfirmarRect = await rectDe(venderPage.locator('[data-testid="btn-confirmar-venta"]'));
    const tabBarRectEnVender = await rectDe(tabBar);
    expect(seCruzan(toastVentaRect, btnConfirmarRect)).toBe(false);
    expect(seCruzan(toastVentaRect, tabBarRectEnVender)).toBe(false);
    expect(toastVentaRect.bottom).toBeLessThanOrEqual(btnConfirmarRect.top + 1);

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

    // 4. Abrir expediente de Ana (E1: deuda $40.000, botones visibles y habilitados)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);

    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 40.000');
    const btnRegistrarAbono = expedientePage.locator('[data-testid="btn-registrar-abono"]');
    const btnPagarTodo = expedientePage.locator('[data-testid="btn-pagar-todo"]');
    await expect(btnRegistrarAbono).toBeVisible();
    await expect(btnPagarTodo).toBeVisible();
    await expect(btnPagarTodo).toHaveText('Pagar todo · $ 40.000');
    await expect(btnRegistrarAbono).not.toHaveAttribute('aria-disabled', 'true');
    await expect(btnPagarTodo).not.toHaveAttribute('aria-disabled', 'true');

    // 5. E7 & E11 (parte 2): Abrir abono -> campo fecha muestra "Hoy · ...", aviso de error no tapa botones
    await btnRegistrarAbono.click();
    const modalAbono = page.locator('app-abono-modal');
    await esperarModalEstable(modalAbono);
    await expect(modalAbono.locator('[data-testid="btn-fecha-abono"]')).toContainText('Hoy · ');

    await modalAbono.evaluate(async (modalEl, opts) => {
      const header = modalEl.querySelector('ion-header');
      const toast = document.createElement('ion-toast') as IonToastLike;
      toast.message = 'Error de prueba abono';
      toast.duration = opts.duration;
      toast.color = opts.color;
      toast.position = opts.position;
      if (header) {
        toast.positionAnchor = header;
      }
      document.body.appendChild(toast);
      await toast.present();
    }, OPCIONES_AVISO.error);
    const toastErrorAbonoRect = await rectContenedorToast(page);
    const btnRevisarRect = await rectDe(modalAbono.locator('[data-testid="btn-revisar-abono"]'));
    const btnCancelarAbonoRect = await rectDe(modalAbono.locator('[data-testid="btn-cancelar-abono"]'));
    expect(toastErrorAbonoRect.top).toBeGreaterThanOrEqual(0);
    expect(toastErrorAbonoRect.bottom).toBeLessThanOrEqual(844);
    expect(seCruzan(toastErrorAbonoRect, btnRevisarRect)).toBe(false);
    expect(seCruzan(toastErrorAbonoRect, btnCancelarAbonoRect)).toBe(false);
    await page.evaluate(async () => {
      const t = document.querySelector('ion-toast') as IonToastLike | null;
      if (t) {
        await t.dismiss();
        t.remove();
      }
    });
    await expect(page.locator('ion-toast')).toHaveCount(0);

    // 6. E10: Guardar abono de $35.000, verificar aviso encima de barra de pestañas y abrir Pagar todo enseguida
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('35000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    await expect(modalResumenAbono).toBeVisible();
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);

    await expect(page.locator('ion-toast')).toContainText('Abono registrado');
    const toastAbonoRect = await rectContenedorToast(page);
    const tabBarRect = await rectDe(tabBar);
    expect(seCruzan(toastAbonoRect, tabBarRect)).toBe(false);
    expect(toastAbonoRect.bottom).toBeLessThanOrEqual(tabBarRect.top + 1);

    // Tocar enseguida Pagar todo: el aviso desaparece del DOM y no tapa Revisar pago ni la barra
    await btnPagarTodo.click();
    await expect(modalAbono).toBeVisible();
    await expect(page.locator('ion-toast')).toHaveCount(0);
    await expect(modalAbono.locator('[data-testid="btn-revisar-abono"]')).toBeVisible();

    // 7. E2: Completar Pagar todo -> deuda $0, Al día, botones no existen en el DOM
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
