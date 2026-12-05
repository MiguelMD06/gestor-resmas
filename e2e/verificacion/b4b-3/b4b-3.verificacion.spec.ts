import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from '../../helpers/errores-consola';
import {
  contarClientesConNombre,
  contarGuardadosDeCliente,
  fallarProximoGuardadoDeCliente,
  verificarTocableConTarjetaVisible,
} from '../../helpers/falla-guardado-cliente';
import { verificarTarjetaEnZonaDelModal } from '../../helpers/zona-aviso';

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

async function rectDe(locator: Locator): Promise<Rect> {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  });
}

async function esperarTarjetaEstable(page: Page, anchoEsperado: 200 | 280): Promise<Rect> {
  const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
  await expect(tarjeta).toHaveCount(1);
  await expect(tarjeta).toBeVisible();
  await page.waitForFunction(
    (ancho) => {
      const el = document.querySelector('[data-testid="tarjeta-aviso"]');
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return Math.abs(r.width - ancho) < 0.5;
    },
    anchoEsperado,
    { timeout: 1000 },
  );
  return rectDe(tarjeta);
}

test.describe('Verificacion independiente B4B.3 — Confirmaciones y errores al centro', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C2, C3, C5, C6, C7, C12: estilos exactos, no bloquea, MutationObserver en Vender y error real al guardar el cliente sin cruzarse con Guardar', async ({
    page,
  }) => {
    test.setTimeout(90000);
    const consoleErrors = capturarErroresConsola(page);

    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);
    const inventarioPage = page.locator('app-inventario');

    // 1. Aportar capital y comprar 1 caja (10 resmas)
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

    // 2. Crear cliente Ana para probar expediente y venta
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    const clientesPage = page.locator('app-clientes');
    const modalCliente = page.locator('app-cliente-modal');
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Prueba');
    await modalCliente.locator('[data-testid="input-telefono"] input').fill('3002223344');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // 3. C5 & C2: Vender 2 resmas -> verificar con MutationObserver que Venta registrada sale DESPUES de cerrar modal y recargar lotes
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const venderPage = page.locator('app-vender');
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    const modalResumenVenta = page.locator('app-resumen-venta-modal');

    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Prueba' }).click();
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

    // MutationObserver para garantizar que Venta registrada nunca sale con el resumen en DOM
    await page.evaluate(() => {
      const win = window as unknown as { __ventaAvisoConModal?: boolean; __ventaObs?: MutationObserver };
      win.__ventaAvisoConModal = false;
      const revisar = (): void => {
        const hayAviso = document.querySelector('[data-testid="tarjeta-aviso"]') !== null;
        const hayResumen = document.querySelector('app-resumen-venta-modal') !== null;
        if (hayAviso && hayResumen) {
          win.__ventaAvisoConModal = true;
        }
      };
      revisar();
      const obs = new MutationObserver(revisar);
      obs.observe(document.body, { childList: true, subtree: true });
      win.__ventaObs = obs;
    });

    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    // Verificar recarga de lotes (quedan 8 resmas disponibles) y formulario reiniciado
    await expect(venderPage.locator('[data-testid="linea-venta"]')).toHaveCount(0);
    await expect(venderPage.locator('[data-testid="item-lote"]').first()).toContainText('8');

    const exitoRect = await esperarTarjetaEstable(page, 200);
    const ventaAvisoConModal = await page.evaluate(() => {
      const win = window as unknown as { __ventaAvisoConModal?: boolean; __ventaObs?: MutationObserver };
      win.__ventaObs?.disconnect();
      return Boolean(win.__ventaAvisoConModal);
    });
    expect(ventaAvisoConModal).toBe(false);

    // C2: estilos exactos de tarjeta de exito
    const estilosExito = await page.evaluate(() => {
      const capa = document.querySelector('.app-aviso-capa') as HTMLElement;
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement;
      const icono = tarjeta.querySelector('.app-aviso-icono') as HTMLElement;
      const titulo = tarjeta.querySelector('.app-aviso-titulo') as HTMLElement;
      const csCapa = getComputedStyle(capa);
      const csTarjeta = getComputedStyle(tarjeta);
      const csIcono = getComputedStyle(icono);
      const csTitulo = getComputedStyle(titulo);
      return {
        capaBg: csCapa.backgroundColor,
        capaPointer: csCapa.pointerEvents,
        role: tarjeta.getAttribute('role'),
        ariaLive: tarjeta.getAttribute('aria-live'),
        width: csTarjeta.width,
        bg: csTarjeta.backgroundColor,
        borderWidth: csTarjeta.borderTopWidth,
        borderColor: csTarjeta.borderTopColor,
        radius: csTarjeta.borderTopLeftRadius,
        padding: csTarjeta.padding,
        iconoMargen: csIcono.marginBottom,
        svgW: getComputedStyle(icono.querySelector('svg')!).width,
        svgH: getComputedStyle(icono.querySelector('svg')!).height,
        iconoW: csIcono.width,
        iconoH: csIcono.height,
        iconoBorderWidth: csIcono.borderTopWidth,
        iconoBorderColor: csIcono.borderTopColor,
        iconoAriaHidden: icono.getAttribute('aria-hidden'),
        tituloSize: csTitulo.fontSize,
        tituloWeight: csTitulo.fontWeight,
        tieneDetalle: tarjeta.querySelector('.app-aviso-detalle') !== null,
      };
    });

    expect(estilosExito).toEqual({
      capaBg: 'rgba(0, 0, 0, 0)',
      capaPointer: 'none',
      role: 'status',
      ariaLive: 'polite',
      width: '200px',
      bg: 'rgb(23, 24, 27)',
      borderWidth: '1px',
      borderColor: 'rgb(42, 44, 49)',
      radius: '22px',
      padding: '18px',
      iconoMargen: '10px',
      svgW: '22px',
      svgH: '22px',
      iconoW: '44px',
      iconoH: '44px',
      iconoBorderWidth: '2px',
      iconoBorderColor: 'rgb(52, 211, 153)',
      iconoAriaHidden: 'true',
      tituloSize: '16px',
      tituloWeight: '600',
      tieneDetalle: false,
    });

    expect(Math.abs(exitoRect.left + exitoRect.width / 2 - 195)).toBeLessThanOrEqual(2);
    expect(Math.abs(exitoRect.top + exitoRect.height / 2 - 422)).toBeLessThanOrEqual(2);

    // C3: document.elementFromPoint y un clic real del raton en el centro de la tarjeta llegan al elemento debajo, no a la tarjeta
    const cx = exitoRect.left + exitoRect.width / 2;
    const cy = exitoRect.top + exitoRect.height / 2;
    const debajoCentro = await page.evaluate(
      ({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return el ? !el.closest('.app-aviso-capa') : false;
      },
      { x: cx, y: cy },
    );
    expect(debajoCentro).toBe(true);

    await page.evaluate(() => {
      const win = window as unknown as { __clickEnCapa?: boolean; __clickRecibido?: boolean };
      win.__clickRecibido = false;
      document.addEventListener(
        'click',
        (ev) => {
          win.__clickRecibido = true;
          win.__clickEnCapa = Boolean((ev.target as Element | null)?.closest('.app-aviso-capa'));
        },
        { once: true, capture: true },
      );
    });
    await page.mouse.click(cx, cy);
    const clickInfo = await page.evaluate(() => {
      const win = window as unknown as { __clickEnCapa?: boolean; __clickRecibido?: boolean };
      return { recibido: Boolean(win.__clickRecibido), enCapa: Boolean(win.__clickEnCapa) };
    });
    expect(clickInfo).toEqual({ recibido: true, enCapa: false });

    // C7: abrir selector de cliente (ion-modal) quita la tarjeta de inmediato
    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await expect(modalSelector).toBeVisible();
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);
    await modalSelector.locator('[data-testid="btn-cerrar-selector-cliente"]').click();
    await expect(modalSelector).toBeHidden();

    // 4. C2, C3 & C12: con una falla real al guardar el cliente, la tarjeta de error de 280 px queda por encima de ClienteModal en su zona libre, cumple estilos, cabe el detalle, no se cruza con el encabezado, Cancelar ni Guardar y deja tocar Cancelar
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Prueba' }).click();
    const expedientePage = page.locator('app-expediente');
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 30.000');

    // C4 negativo: Cancelar en abono no muestra tarjeta
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    await expect(modalAbono).toBeVisible();
    await modalAbono.locator('[data-testid="btn-cancelar-abono"]').click();
    await expect(modalAbono).toHaveCount(0);
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0);

    // La tarjeta de error sale de una falla real al guardar el cliente
    await expedientePage.locator('[data-testid="btn-editar-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    const inputNombre = modalCliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)');
    await expect(inputNombre).toHaveValue('Ana Prueba');
    await inputNombre.fill('Ana Corregida');
    await fallarProximoGuardadoDeCliente(page);
    const btnGuardarCliente = modalCliente.locator('[data-testid="btn-guardar-cliente"]');
    await btnGuardarCliente.click();

    const tarjetaError = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjetaError.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
    await expect(tarjetaError.locator('.app-aviso-detalle')).toHaveText('Ocurrió un error inesperado');

    // 280 px de ancho, centrada entre el encabezado y Guardar, sin cruzarse con ellos ni con Cancelar
    const btnCancelarCliente = modalCliente.locator('[data-testid="btn-cancelar"]');
    const rectModalError = await verificarTarjetaEnZonaDelModal(modalCliente, btnGuardarCliente, btnCancelarCliente);
    const estilosError = await page.evaluate(() => {
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement;
      const icono = tarjeta.querySelector('.app-aviso-icono') as HTMLElement;
      const titulo = tarjeta.querySelector('.app-aviso-titulo') as HTMLElement;
      const detalle = tarjeta.querySelector('.app-aviso-detalle') as HTMLElement;
      const csTarjeta = getComputedStyle(tarjeta);
      const csIcono = getComputedStyle(icono);
      const csTitulo = getComputedStyle(titulo);
      const csDetalle = getComputedStyle(detalle);
      return {
        role: tarjeta.getAttribute('role'),
        width: csTarjeta.width,
        bg: csTarjeta.backgroundColor,
        borderWidth: csTarjeta.borderTopWidth,
        borderColor: csTarjeta.borderTopColor,
        radius: csTarjeta.borderTopLeftRadius,
        padding: csTarjeta.padding,
        iconoMargen: csIcono.marginBottom,
        svgW: getComputedStyle(icono.querySelector('svg')!).width,
        svgH: getComputedStyle(icono.querySelector('svg')!).height,
        iconoW: csIcono.width,
        iconoH: csIcono.height,
        iconoBorderWidth: csIcono.borderTopWidth,
        iconoBorderColor: csIcono.borderTopColor,
        iconoAriaHidden: icono.getAttribute('aria-hidden'),
        tituloSize: csTitulo.fontSize,
        tituloWeight: csTitulo.fontWeight,
        detalleSize: csDetalle.fontSize,
        detalleMargen: csDetalle.marginTop,
        alto: tarjeta.offsetHeight,
        detalleColor: csDetalle.color,
      };
    });

    const { alto: altoError, ...restoEstilosError } = estilosError;
    expect(restoEstilosError).toEqual({
      role: 'alert',
      width: '280px',
      bg: 'rgb(23, 24, 27)',
      borderWidth: '1px',
      borderColor: 'rgb(42, 44, 49)',
      radius: '22px',
      padding: '18px',
      iconoMargen: '10px',
      svgW: '22px',
      svgH: '22px',
      iconoW: '44px',
      iconoH: '44px',
      iconoBorderWidth: '2px',
      iconoBorderColor: 'rgb(255, 107, 107)',
      iconoAriaHidden: 'true',
      tituloSize: '16px',
      tituloWeight: '600',
      detalleSize: '14px',
      detalleMargen: '4px',
      detalleColor: 'rgb(161, 161, 170)',
    });
    // Compact error card: 136 px tall, give or take the font rendering
    expect(Math.abs(altoError - 136)).toBeLessThanOrEqual(2);

    expect(rectModalError.top).toBeGreaterThanOrEqual(0);
    expect(rectModalError.bottom).toBeLessThanOrEqual(844);
    expect(rectModalError.left).toBeGreaterThanOrEqual(0);
    expect(rectModalError.right).toBeLessThanOrEqual(390);
    expect(Math.abs(rectModalError.left + rectModalError.width / 2 - 195)).toBeLessThanOrEqual(2);
    await expect(tarjetaError).toHaveAttribute('role', 'alert');

    await verificarTocableConTarjetaVisible(btnCancelarCliente);

    // Verificar que la tarjeta esta por encima del modal y que el detalle cabe sin desbordar
    const sobreModalYCabe = await page.evaluate(() => {
      const capa = document.querySelector('.app-aviso-capa') as HTMLElement;
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement;
      const detalle = tarjeta.querySelector('.app-aviso-detalle') as HTMLElement;
      const ionModal = document.querySelector('app-cliente-modal')!.closest('ion-modal') as HTMLElement;
      const zCapa = Number(getComputedStyle(capa).zIndex);
      const zModal = Number(getComputedStyle(ionModal).zIndex);
      const tr = tarjeta.getBoundingClientRect();
      const dr = detalle.getBoundingClientRect();
      const cxM = tr.left + tr.width / 2;
      const cyM = tr.top + tr.height / 2;

      capa.style.pointerEvents = 'auto';
      tarjeta.style.pointerEvents = 'auto';
      const topEl = document.elementFromPoint(cxM, cyM);
      const encima = Boolean(topEl?.closest('[data-testid="tarjeta-aviso"]'));
      capa.style.pointerEvents = '';
      tarjeta.style.pointerEvents = '';

      const pasa = Boolean(document.elementFromPoint(cxM, cyM)?.closest('ion-modal, app-cliente-modal'));
      const cabe =
        dr.left >= tr.left &&
        dr.right <= tr.right &&
        dr.bottom <= tr.bottom &&
        detalle.scrollWidth <= detalle.clientWidth + 1;
      return { zMayor: zCapa > zModal, encima, pasa, cabe };
    });
    expect(sobreModalYCabe).toEqual({ zMayor: true, encima: true, pasa: true, cabe: true });

    // Reintento: el modal conserva lo escrito y el segundo guardado se aplica una sola vez
    await expect(modalCliente).toBeVisible();
    await expect(inputNombre).toHaveValue('Ana Corregida');
    await expect(btnGuardarCliente.locator('button')).toBeEnabled();
    await expect(btnGuardarCliente).not.toHaveClass(/button-disabled/);
    await btnGuardarCliente.click();
    await expect(modalCliente).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="expediente-nombre"]')).toHaveText('Ana Corregida');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Ana Corregida')).toEqual([{ total: 1 }]);

    // 5. C4, C6 & C7: registrar abono de $25.000 y verificar MutationObserver + desaparicion a los 2 s
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    await expect(modalAbono).toBeVisible();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('25000');
    await modalAbono.locator('[data-testid="btn-revisar-abono"]').click();
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    await expect(modalResumenAbono).toBeVisible();

    await page.evaluate(() => {
      const win = window as unknown as { __abonoAvisoConModal?: boolean; __abonoObs?: MutationObserver };
      win.__abonoAvisoConModal = false;
      const revisar = (): void => {
        const hayAviso = document.querySelector('[data-testid="tarjeta-aviso"]') !== null;
        const hayModal =
          document.querySelector('app-abono-modal') !== null ||
          document.querySelector('app-resumen-abono-modal') !== null;
        if (hayAviso && hayModal) {
          win.__abonoAvisoConModal = true;
        }
      };
      revisar();
      const obs = new MutationObserver(revisar);
      obs.observe(document.body, { childList: true, subtree: true });
      win.__abonoObs = obs;
    });

    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);
    await expect(expedientePage.locator('[data-testid="expediente-deuda-total"]')).toHaveText('$ 5.000');
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toContainText('Abono registrado');

    const abonoAvisoConModal = await page.evaluate(() => {
      const win = window as unknown as { __abonoAvisoConModal?: boolean; __abonoObs?: MutationObserver };
      win.__abonoObs?.disconnect();
      return Boolean(win.__abonoAvisoConModal);
    });
    expect(abonoAvisoConModal).toBe(false);

    // C6: desaparece en 2 s
    await expect(page.locator('[data-testid="tarjeta-aviso"]')).toHaveCount(0, { timeout: 2000 });

    expect(consoleErrors).toEqual([]);
  });

  test('C11: con prefers-reduced-motion: reduce la tarjeta solo hace fundido sin animar el tamano', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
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

    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const venderPage = page.locator('app-vender');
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
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    const modalResumenVenta = page.locator('app-resumen-venta-modal');
    await expect(modalResumenVenta).toBeVisible();
    await modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumenVenta).toHaveCount(0);

    const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjeta).toBeVisible();

    const animInfo = await tarjeta.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        animationName: cs.animationName,
        transform: cs.transform,
      };
    });

    expect(animInfo.animationName).toBe('app-aviso-entrar-reducido');
    expect(animInfo.transform).toBe('none');
  });
});
