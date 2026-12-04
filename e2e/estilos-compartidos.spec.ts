import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { capturarErroresConsola } from './helpers/errores-consola';
import { esperarIndicadorQuieto } from './helpers/segmento';

test.use({ viewport: { width: 390, height: 844 } });

interface BotonMedido {
  backgroundColor: string;
  borderColor: string;
  color: string;
  effectiveOpacity: number;
}

interface FondoActivoMedido {
  part: string | null;
  backgroundColor: string;
  height: number;
  topDelta: number;
  bottomDelta: number;
  leftDelta: number;
  rightDelta: number;
}

interface SegmentoMedido {
  paddingTop: string;
  paddingBottom: string;
  paddingLeft: string;
  paddingRight: string;
  buttonHeight: number;
  isFirst: boolean;
  isLast: boolean;
  activeColor: string;
  fondos: FondoActivoMedido[];
}

async function medirBoton(locator: Locator): Promise<BotonMedido> {
  return locator.evaluate((el) => {
    const native = el.shadowRoot?.querySelector('.button-native') as HTMLElement | null;
    if (!native) {
      throw new Error('button-native not found in ion-button shadowRoot');
    }

    let effectiveOpacity = parseFloat(getComputedStyle(el).opacity);
    let current: Node | null = native;
    while (current && current instanceof HTMLElement) {
      effectiveOpacity *= parseFloat(getComputedStyle(current).opacity);
      current = current.parentElement;
    }

    const nativeStyle = getComputedStyle(native);
    return {
      backgroundColor: nativeStyle.backgroundColor,
      borderColor: nativeStyle.borderColor,
      color: nativeStyle.color,
      effectiveOpacity,
    };
  });
}

async function verificarSegmento(segmentLocator: Locator, nombre: string, botonTocado?: Locator): Promise<void> {
  if (botonTocado) {
    await esperarIndicadorQuieto(botonTocado);
  }

  await expect(segmentLocator).toBeVisible();

  const medicion = await segmentLocator.evaluate((seg): SegmentoMedido => {
    const contRect = seg.getBoundingClientRect();
    const segStyle = getComputedStyle(seg);
    const buttons = Array.from(seg.querySelectorAll('ion-segment-button'));
    const activeBtn = seg.querySelector('ion-segment-button.segment-button-checked') as HTMLElement | null;
    if (!activeBtn) {
      throw new Error('No active ion-segment-button found');
    }

    const activeIdx = buttons.indexOf(activeBtn);
    const btnRect = activeBtn.getBoundingClientRect();
    const candidates: HTMLElement[] = [
      activeBtn,
      ...(Array.from(activeBtn.shadowRoot?.querySelectorAll('*') ?? []) as HTMLElement[]),
    ];

    const fondos: FondoActivoMedido[] = [];
    for (const node of candidates) {
      const st = getComputedStyle(node);
      if (st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent') {
        const r = node.getBoundingClientRect();
        fondos.push({
          part: node.getAttribute('part'),
          backgroundColor: st.backgroundColor,
          height: r.height,
          topDelta: r.top - contRect.top,
          bottomDelta: contRect.bottom - r.bottom,
          leftDelta: r.left - contRect.left,
          rightDelta: contRect.right - r.right,
        });
      }
    }

    return {
      paddingTop: segStyle.paddingTop,
      paddingBottom: segStyle.paddingBottom,
      paddingLeft: segStyle.paddingLeft,
      paddingRight: segStyle.paddingRight,
      buttonHeight: btnRect.height,
      isFirst: activeIdx === 0,
      isLast: activeIdx === buttons.length - 1,
      activeColor: getComputedStyle(activeBtn).color,
      fondos,
    };
  });

  expect(medicion.paddingTop, `${nombre}: paddingTop`).toBe('4px');
  expect(medicion.paddingBottom, `${nombre}: paddingBottom`).toBe('4px');
  expect(medicion.paddingLeft, `${nombre}: paddingLeft`).toBe('4px');
  expect(medicion.paddingRight, `${nombre}: paddingRight`).toBe('4px');
  expect(medicion.activeColor, `${nombre}: color texto activo`).toBe('rgb(245, 245, 245)');
  expect(medicion.fondos.length, `${nombre}: al menos un fondo activo`).toBeGreaterThanOrEqual(1);

  for (const fondo of medicion.fondos) {
    expect(fondo.backgroundColor, `${nombre} (${fondo.part}): color fondo`).toBe('rgb(42, 44, 49)');
    expect(Math.abs(fondo.height - medicion.buttonHeight), `${nombre} (${fondo.part}): alto`).toBeLessThanOrEqual(1);
    expect(Math.abs(fondo.topDelta - 4), `${nombre} (${fondo.part}): separación arriba`).toBeLessThanOrEqual(1);
    expect(Math.abs(fondo.bottomDelta - 4), `${nombre} (${fondo.part}): separación abajo`).toBeLessThanOrEqual(1);
    if (medicion.isFirst) {
      expect(Math.abs(fondo.leftDelta - 4), `${nombre} (${fondo.part}): separación izquierda`).toBeLessThanOrEqual(1);
    }
    if (medicion.isLast) {
      expect(Math.abs(fondo.rightDelta - 4), `${nombre} (${fondo.part}): separación derecha`).toBeLessThanOrEqual(1);
    }
  }
}

test.describe('Estilos compartidos (B4B.1 — #24 y #28)', () => {
  test('C1-C4, C8-C9: botones deshabilitados/guardando y los 10 segmentos de la app', async ({ page }) => {
    test.setTimeout(90000);
    const consoleErrors = capturarErroresConsola(page);

    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);

    // Segmento 1: Inventario (Carta / Oficio) + C9 segunda opción
    const inventarioPage = page.locator('app-inventario');
    const segInventario = inventarioPage.locator('ion-segment');
    await verificarSegmento(segInventario, 'Inventario (Carta)');
    const botonOficio = segInventario.locator('ion-segment-button').nth(1);
    await botonOficio.click();
    await verificarSegmento(segInventario, 'Inventario (Oficio)', botonOficio);

    // Modal Aporte: C1 (Guardar vacío), C4 (Guardar habilitado y Cancelar clear), Segmento 2 (medio de pago)
    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-aportar-capital"]').click();
    const modalAporte = page.locator('app-aporte-modal');
    await expect(modalAporte).toBeVisible();

    const btnGuardarAporte = modalAporte.locator('[data-testid="btn-guardar-aporte"]');
    const aporteVacio = await medirBoton(btnGuardarAporte);
    expect(aporteVacio.backgroundColor).toBe('rgb(42, 44, 49)');
    expect(aporteVacio.color).toBe('rgb(138, 142, 150)');
    expect(aporteVacio.effectiveOpacity).toBe(1);

    // C4: fill="clear" (Cancelar) no cambia
    const btnCancelarAporte = modalAporte.locator('[data-testid="btn-cancelar"]');
    const cancelarHabilitado = await medirBoton(btnCancelarAporte);
    expect(cancelarHabilitado.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(cancelarHabilitado.effectiveOpacity).toBe(1);

    await verificarSegmento(modalAporte.locator('ion-segment'), 'Aporte (medio de pago)');

    await modalAporte.locator('[data-testid="input-monto"] input').fill('200000');
    await expect(btnGuardarAporte).not.toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnGuardarAporte)).backgroundColor).toBe('rgb(203, 255, 61)');
    const aporteValido = await medirBoton(btnGuardarAporte);
    expect(aporteValido.backgroundColor).toBe('rgb(203, 255, 61)');
    expect(aporteValido.effectiveOpacity).toBe(1);
    const colorLimaPrimario = aporteValido.backgroundColor;

    await btnGuardarAporte.click();
    await expect(modalAporte).toHaveCount(0);

    // Modal Compra: C1 (Guardar vacío), Segmento 3 (Carta/Oficio) y Segmento 4 (medio de pago)
    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-nueva-compra"]').click();
    const modalCompra = page.locator('app-nueva-compra-modal');
    await expect(modalCompra).toBeVisible();

    const compraVacia = await medirBoton(modalCompra.locator('[data-testid="btn-guardar-compra"]'));
    expect(compraVacia.backgroundColor).toBe('rgb(42, 44, 49)');
    expect(compraVacia.color).toBe('rgb(138, 142, 150)');
    expect(compraVacia.effectiveOpacity).toBe(1);

    await verificarSegmento(modalCompra.locator('ion-segment').nth(0), 'Compra (Carta/Oficio)');
    await verificarSegmento(modalCompra.locator('ion-segment').nth(1), 'Compra (medio de pago)');

    await modalCompra.locator('[data-testid="input-cajas"] input').fill('1');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    // Clientes: crear Ana Pérez y verificar Segmento 5 (filtro)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    const clientesPage = page.locator('app-clientes');
    await verificarSegmento(clientesPage.locator('ion-segment'), 'Clientes (filtro)');

    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    const modalCliente = page.locator('app-cliente-modal');
    await expect(modalCliente).toBeVisible();
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // Vender: Segmento 6 (modalidad, + C9 última opción), Segmento 7 (medio de pago)
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);
    const venderPage = page.locator('app-vender');

    const segModalidad = venderPage.locator('ion-segment').nth(0);
    await verificarSegmento(segModalidad, 'Vender (modalidad Contado)');
    await verificarSegmento(venderPage.locator('ion-segment').nth(1), 'Vender (medio de pago)');

    await venderPage.locator('[data-testid="selector-cliente"]').click();
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    await expect(modalSelector).toBeVisible();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(modalSelector).toBeHidden();

    await venderPage.locator('[data-testid="item-lote"]').first().click();
    const linea = venderPage.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');

    // C9: tocar última opción de segmento de 3 opciones (Abono inicial)
    const botonAbonoInicial = venderPage.locator('[data-testid="segment-abono-inicial"]');
    await botonAbonoInicial.click();
    await verificarSegmento(segModalidad, 'Vender (modalidad Abono inicial)', botonAbonoInicial);

    await venderPage.locator('[data-testid="segment-fiado"]').click();
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();

    // Resumen de venta: C2 (Aceptar guardando), C3 (Volver a editar disabled), C4 (Volver a editar enabled)
    const modalResumenVenta = page.locator('app-resumen-venta-modal');
    await expect(modalResumenVenta).toBeVisible();

    const btnVolverEditar = modalResumenVenta.locator('[data-testid="btn-volver-editar"]');
    const volverHabilitado = await medirBoton(btnVolverEditar);
    expect(volverHabilitado.borderColor).toBe('rgb(94, 200, 242)');
    expect(volverHabilitado.color).toBe('rgb(94, 200, 242)');
    expect(volverHabilitado.effectiveOpacity).toBe(1);

    await btnVolverEditar.evaluate((el) => {
      (el as HTMLElement & { disabled: boolean }).disabled = true;
    });
    await expect(btnVolverEditar).toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnVolverEditar)).color).toBe('rgb(107, 111, 120)');
    const volverDeshabilitado = await medirBoton(btnVolverEditar);
    expect(volverDeshabilitado.borderColor).toBe('rgb(58, 61, 68)');
    expect(volverDeshabilitado.color).toBe('rgb(107, 111, 120)');
    expect(volverDeshabilitado.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(volverDeshabilitado.effectiveOpacity).toBe(1);

    const btnAceptarVenta = modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]');
    const aceptarHabilitado = await medirBoton(btnAceptarVenta);
    expect(aceptarHabilitado.backgroundColor).toBe(colorLimaPrimario);

    await btnAceptarVenta.evaluate((el) => {
      (el as HTMLElement & { disabled: boolean }).disabled = true;
      el.setAttribute('aria-busy', 'true');
    });
    await expect(btnAceptarVenta).toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnAceptarVenta)).effectiveOpacity).toBeCloseTo(0.6, 2);
    const aceptarGuardando = await medirBoton(btnAceptarVenta);
    expect(aceptarGuardando.backgroundColor).toBe(aceptarHabilitado.backgroundColor);
    expect(aceptarGuardando.effectiveOpacity).toBeCloseTo(0.6, 2);

    // Restaurar botón aceptar para completar la venta
    await btnAceptarVenta.evaluate((el) => {
      el.removeAttribute('aria-busy');
      (el as HTMLElement & { disabled: boolean }).disabled = false;
    });
    await btnAceptarVenta.click();
    await expect(modalResumenVenta).toHaveCount(0);

    // Expediente de Ana: Segmento 8 (Facturas / Abonos)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);

    const expedientePage = page.locator('app-expediente');
    await verificarSegmento(expedientePage.locator('ion-segment'), 'Expediente (Facturas/Abonos)');

    // Modal Abono: C1 (monto > deuda), Segmento 9 (modo) y Segmento 10 (medio de pago)
    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    await expect(modalAbono).toBeVisible();

    await verificarSegmento(modalAbono.locator('[data-testid="segment-modo"]'), 'Abono (modo)');
    await verificarSegmento(modalAbono.locator('[data-testid="segment-medio"]'), 'Abono (medio de pago)');

    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('20000');
    const revisarExcedido = await medirBoton(modalAbono.locator('[data-testid="btn-revisar-abono"]'));
    expect(revisarExcedido.backgroundColor).toBe('rgb(42, 44, 49)');
    expect(revisarExcedido.color).toBe('rgb(138, 142, 150)');
    expect(revisarExcedido.effectiveOpacity).toBe(1);

    // C4: fill="clear" deshabilitado sigue transparente
    const btnCancelarAbono = modalAbono.locator('[data-testid="btn-cancelar-abono"]');
    await btnCancelarAbono.evaluate((el) => {
      (el as HTMLElement & { disabled: boolean }).disabled = true;
    });
    await expect(btnCancelarAbono).toHaveClass(/button-disabled/);
    const cancelarDeshabilitado = await medirBoton(btnCancelarAbono);
    expect(cancelarDeshabilitado.backgroundColor).toBe('rgba(0, 0, 0, 0)');

    expect(consoleErrors).toEqual([]);
  });
});
