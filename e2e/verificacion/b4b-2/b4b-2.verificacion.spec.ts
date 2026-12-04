import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from '../../helpers/errores-consola';
import {
  contarClientesConNombre,
  contarGuardadosDeCliente,
  fallarProximoGuardadoDeCliente,
  verificarTocableConTarjetaVisible,
} from '../../helpers/falla-guardado-cliente';

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

const REGEX_FECHA_COMPLETA = /\d{1,2} [a-z]{3} \d{4} · \d{1,2}:\d{2} [ap]\. m\./;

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

async function rectContenedorAviso(page: Page): Promise<Rect> {
  const tarjeta = page.locator('[data-testid="tarjeta-aviso"]').first();
  await expect(tarjeta).toBeVisible();
  return rectDe(tarjeta);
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

/**
 * Makes the first save of the client fail, measures the error card the app shows
 * over ClienteModal and leaves the modal open with the typed name.
 */
async function provocarErrorAlGuardarClienteYMedir(page: Page, modal: Locator, nombreNuevo: string): Promise<void> {
  await esperarModalEstable(modal);
  const inputNombre = modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)');
  await inputNombre.fill(nombreNuevo);
  await fallarProximoGuardadoDeCliente(page);
  const btnGuardar = modal.locator('[data-testid="btn-guardar-cliente"]');
  await btnGuardar.click();

  const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
  await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
  await expect(tarjeta.locator('.app-aviso-detalle')).toHaveText('Ocurrió un error inesperado');
  await expect(tarjeta).toHaveAttribute('role', 'alert');
  // The entry animation scales the card: 280 px means it already finished
  await expect.poll(async () => (await rectDe(tarjeta)).width).toBeCloseTo(280, 0);

  const tarjetaRect = await rectContenedorAviso(page);
  expect(tarjetaRect.top).toBeGreaterThanOrEqual(0);
  expect(tarjetaRect.bottom).toBeLessThanOrEqual(844);
  expect(tarjetaRect.left).toBeGreaterThanOrEqual(0);
  expect(tarjetaRect.right).toBeLessThanOrEqual(390);
  expect(Math.abs(tarjetaRect.left + tarjetaRect.width / 2 - 195)).toBeLessThanOrEqual(2);
  expect(Math.abs(tarjetaRect.top + tarjetaRect.height / 2 - 422)).toBeLessThanOrEqual(2);

  // The card may cover part of Cancelar (to be fixed in issue #35), but it must stay tappable
  await verificarTocableConTarjetaVisible(modal.locator('[data-testid="btn-cancelar"]'));
  expect(seCruzan(tarjetaRect, await rectDe(btnGuardar))).toBe(false);

  const detalleCabe = await tarjeta.evaluate((el) => {
    const detalle = el.querySelector('.app-aviso-detalle')!;
    const t = el.getBoundingClientRect();
    const d = detalle.getBoundingClientRect();
    return (
      d.left >= t.left &&
      d.right <= t.right &&
      d.top >= t.top &&
      d.bottom <= t.bottom &&
      detalle.scrollWidth <= detalle.clientWidth
    );
  });
  expect(detalleCabe).toBe(true);

  await expect(modal).toBeVisible();
  await expect(inputNombre).toHaveValue(nombreNuevo);
  await expect(btnGuardar.locator('button')).toBeEnabled();
  await expect(btnGuardar).not.toHaveClass(/button-disabled/);
}

async function seleccionarDiaRelativoEnHoja(
  page: Page,
  trigger: Locator,
  modalTestId: string,
  datetimeTestId: string,
  diasAtras: number,
): Promise<void> {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - diasAtras);
  await trigger.click();
  const modalFecha = page.locator(`[data-testid="${modalTestId}"]`);
  await expect(modalFecha).toBeVisible();
  const datetime = modalFecha.locator(`[data-testid="${datetimeTestId}"]`);
  const diaBtn = datetime.locator(
    `button.calendar-day[data-day="${fecha.getDate()}"][data-month="${fecha.getMonth() + 1}"][data-year="${fecha.getFullYear()}"]`,
  );
  for (let i = 0; i < 12 && (await diaBtn.count()) === 0; i++) {
    await datetime.locator('.calendar-next-prev ion-button').first().click();
  }
  await expect(diaBtn).toBeVisible();
  await diaBtn.click();
  await modalFecha.locator('[data-testid="btn-listo-fecha"]').click();
  await expect(modalFecha).toBeHidden();
}

test.describe('Verificación independiente B4B.2', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C4, C6, C8, C10, C11: valores límite ($1 -> $0), Hoy vs otra fecha, listas completas, repetición de avisos, modales reales y error real al guardar el cliente', async ({
    page,
  }) => {
    test.setTimeout(90000);
    const consoleErrors = capturarErroresConsola(page);

    // 1. Capital inicial y compra de 1 caja Carta (10 resmas)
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
    await modalCompra.locator('[data-testid="input-cajas"] input').fill('1');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await seleccionarDiaRelativoEnHoja(
      page,
      modalCompra.locator('[data-testid="input-fecha"]'),
      'modal-fecha-compra',
      'datetime-fecha-compra',
      5,
    );
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    // 2. Crear cliente Carlos Límite sin compras y verificar que no tiene botones en su expediente (C4 parte 1)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    const clientesPage = page.locator('app-clientes');
    const modalCliente = page.locator('app-cliente-modal');
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Carlos Límite');
    await modalCliente.locator('[data-testid="input-telefono"] input').fill('3005556677');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Carlos Límite' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);
    const expedientePage = page.locator('app-expediente');
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 0');
    await expect(expedientePage.locator('[data-testid="btn-registrar-abono"]')).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="btn-pagar-todo"]')).toHaveCount(0);
    await expedientePage.locator('[data-testid="btn-volver"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    // 3. C4: Cliente sin deuda compra a fiado por $2 y vuelve a su expediente -> aparecen los dos botones habilitados
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);

    const venderPage = page.locator('app-vender');
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    const modalResumenVenta = page.locator('app-resumen-venta-modal');
    const tabBar = page.locator('ion-tab-bar');

    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await expect(modalSelector).toBeVisible();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Carlos Límite' }).click();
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
      .fill('2');
    await venderPage.locator('[data-testid="segment-fiado"]').click();
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    await expect(modalResumenVenta).toBeVisible();
    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    // C11: Venta registrada sin cruce con Confirmar venta ni barra de pestañas
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toContainText('Venta registrada');
    const toastVentaRect = await rectContenedorAviso(page);
    const btnConfirmarRect = await rectDe(venderPage.locator('[data-testid="btn-confirmar-venta"]'));
    const tabBarRect = await rectDe(tabBar);
    expect(seCruzan(toastVentaRect, btnConfirmarRect)).toBe(false);
    expect(seCruzan(toastVentaRect, tabBarRect)).toBe(false);

    // Volver al expediente de Carlos -> deuda $2, botones aparecen habilitados
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Carlos Límite' }).click();
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 2');
    const btnRegistrarAbono = expedientePage.locator('[data-testid="btn-registrar-abono"]');
    const btnPagarTodo = expedientePage.locator('[data-testid="btn-pagar-todo"]');
    await expect(btnRegistrarAbono).toBeVisible();
    await expect(btnPagarTodo).toHaveText('Pagar todo · $ 2');
    await expect(btnRegistrarAbono).not.toHaveAttribute('aria-disabled', 'true');
    await expect(btnPagarTodo).not.toHaveAttribute('aria-disabled', 'true');

    // 4. C4 límite exacto: abonar $1 -> queda $1 -> botones siguen presentes; luego abonar $1 -> queda $0 -> desaparecen
    await btnRegistrarAbono.click();
    const modalAbono = page.locator('app-abono-modal');
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    await expect(modalAbono).toBeVisible();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('1');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await expect(modalResumenAbono).toBeVisible();
    // C6: resumen-fecha también muestra "Hoy · ..."
    await expect(modalResumenAbono.locator('[data-testid="resumen-fecha"]')).toContainText('Hoy · ');
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);

    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 1');
    await expect(btnRegistrarAbono).toBeVisible();
    await expect(btnPagarTodo).toHaveText('Pagar todo · $ 1');

    // Segundo abono de $1 (vía Registrar abono, saldando última factura de $1 a $0)
    await btnRegistrarAbono.click();
    await expect(modalAbono).toBeVisible();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('1');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await expect(modalResumenAbono).toBeVisible();
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);

    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 0');
    await expect(expedientePage.locator('[data-testid="expediente-facturas-con-saldo"]')).toHaveText('Al día');
    await expect(btnRegistrarAbono).toHaveCount(0);
    await expect(btnPagarTodo).toHaveCount(0);
    await expedientePage.locator('[data-testid="btn-volver"]').click();
    await expect(page).toHaveURL(/\/clientes$/);

    // 5. C6 (fecha distinta en hoja de fecha + listas completas) y C10 (dos abonos seguidos + abrir modal)
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Carlos Límite' }).click();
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
      .fill('10000');
    await venderPage.locator('[data-testid="segment-fiado"]').click();
    await seleccionarDiaRelativoEnHoja(
      page,
      venderPage.locator('[data-testid="btn-fecha-venta"]'),
      'modal-fecha-venta',
      'datetime-fecha-venta',
      3,
    );
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    await expect(modalResumenVenta).toBeVisible();
    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Carlos Límite' }).click();
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 20.000');

    // Abrir Registrar abono, cambiar fecha a ayer (posterior a la factura de hace 3 días) en HojaFechaComponent
    await btnRegistrarAbono.click();
    await expect(modalAbono).toBeVisible();
    await expect(modalAbono.locator('[data-testid="btn-fecha-abono"]')).toContainText('Hoy · ');

    await seleccionarDiaRelativoEnHoja(
      page,
      modalAbono.locator('[data-testid="btn-fecha-abono"]'),
      'modal-fecha-abono',
      'datetime-fecha',
      1,
    );

    // Con otra fecha elegida, el campo y resumen-fecha muestran fecha completa (sin "Hoy · ")
    const textoFechaOtroDia = await modalAbono.locator('[data-testid="btn-fecha-abono"]').innerText();
    expect(textoFechaOtroDia).not.toContain('Hoy · ');
    expect(textoFechaOtroDia).toMatch(REGEX_FECHA_COMPLETA);

    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('5000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await expect(modalResumenAbono).toBeVisible();
    const textoResumenOtroDia = await modalResumenAbono.locator('[data-testid="resumen-fecha"]').innerText();
    expect(textoResumenOtroDia).not.toContain('Hoy · ');
    expect(textoResumenOtroDia).toMatch(REGEX_FECHA_COMPLETA);

    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toContainText('Abono registrado');

    // C10 repetir acción: segundo abono seguido sin que queden dos avisos a la vez
    await btnRegistrarAbono.click();
    await expect(modalAbono).toBeVisible();
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('5000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    await expect(modalResumenAbono).toBeVisible();
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(1);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toContainText('Abono registrado');

    // C8 & C10: abrir Editar cliente enseguida descarta el aviso; la tarjeta de error en modo edición sale de una
    // falla real al guardar el cliente, no se cruza con Guardar y deja tocar Cancelar
    await expedientePage.locator('[data-testid="btn-editar-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);
    await provocarErrorAlGuardarClienteYMedir(page, modalCliente, 'Carlos Corregido');

    // Reintento: el segundo guardado se aplica una sola vez y cierra el modal
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="expediente-nombre"]')).toHaveText('Carlos Corregido');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Carlos Corregido')).toEqual([{ total: 1 }]);

    // C6: listas de facturas y abonos del expediente siguen con fecha completa (también para abonos de hoy)
    const textoFacturas = await expedientePage.locator('[data-testid="tarjeta-factura"]').allInnerTexts();
    expect(textoFacturas.length).toBeGreaterThanOrEqual(2);
    for (const texto of textoFacturas) {
      expect(texto).not.toContain('Hoy · ');
      expect(texto).toMatch(REGEX_FECHA_COMPLETA);
    }

    await expedientePage.locator('[data-testid="segment-abonos"]').click();
    await expect(expedientePage.locator('[data-testid="tarjeta-abono"]')).toHaveCount(4);
    const textoAbonos = await expedientePage.locator('[data-testid="tarjeta-abono"]').allInnerTexts();
    expect(textoAbonos.length).toBe(4);
    for (const texto of textoAbonos) {
      expect(texto).not.toContain('Hoy · ');
      expect(texto).toMatch(REGEX_FECHA_COMPLETA);
    }

    // 6. C3: Expediente con error de carga (cliente inexistente) muestra error con Volver y sin botones de abono
    await page.goto('/clientes/999999');
    await expect(expedientePage.locator('[data-testid="estado-error"]')).toBeVisible();
    await expect(expedientePage.locator('[data-testid="btn-volver-error"]')).toBeVisible();
    await expect(expedientePage.locator('[data-testid="btn-registrar-abono"]')).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="btn-pagar-todo"]')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
  });
});
