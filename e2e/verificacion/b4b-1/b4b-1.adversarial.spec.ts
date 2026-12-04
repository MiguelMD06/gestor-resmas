import { expect, test, type Locator } from '@playwright/test';

import { esperarIndicadorQuieto } from '../../helpers/segmento';

async function medirBoton(locator: Locator) {
  await expect(locator).toBeVisible();
  return locator.evaluate((el) => {
    const hostStyle = getComputedStyle(el);
    const nativeBtn = el.shadowRoot?.querySelector('button, a') ?? el;
    const nativeStyle = getComputedStyle(nativeBtn);
    let opacidadEfectiva = parseFloat(hostStyle.opacity);
    if (nativeBtn !== el) {
      let curr: Element | null = nativeBtn;
      while (curr) {
        opacidadEfectiva *= parseFloat(getComputedStyle(curr).opacity);
        curr = curr.parentElement;
      }
    }
    return {
      opacidadEfectiva: Math.round(opacidadEfectiva * 10000) / 10000,
      backgroundColor: nativeStyle.backgroundColor,
      color: nativeStyle.color,
      borderColor: nativeStyle.borderTopColor,
      disabled: (el as HTMLElement & { disabled?: boolean }).disabled === true || el.hasAttribute('disabled'),
      ariaBusy: el.getAttribute('aria-busy'),
    };
  });
}

async function verificarSegmento(segmento: Locator, nombre: string): Promise<void> {
  await expect(segmento).toBeVisible();
  const m = await segmento.evaluate((segEl) => {
    const segRect = segEl.getBoundingClientRect();
    const botones = Array.from(segEl.querySelectorAll('ion-segment-button'));
    const activo = segEl.querySelector('ion-segment-button.segment-button-checked');
    if (!activo) {
      throw new Error('No active segment button');
    }
    const idx = botones.indexOf(activo);
    const btnRect = activo.getBoundingClientRect();
    const candidatos: Element[] = [activo, ...Array.from(activo.shadowRoot?.querySelectorAll('*') ?? [])];
    const fondos = candidatos
      .filter((el) => {
        const st = getComputedStyle(el);
        return (
          st.display !== 'none' &&
          st.visibility !== 'hidden' &&
          parseFloat(st.opacity) > 0 &&
          st.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
          st.backgroundColor !== 'transparent'
        );
      })
      .map((el) => {
        const st = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          backgroundColor: st.backgroundColor,
          height: r.height,
          deltaTop: r.top - segRect.top,
          deltaBottom: segRect.bottom - r.bottom,
          deltaLeft: r.left - segRect.left,
          deltaRight: segRect.right - r.right,
        };
      });

    return {
      btnHeight: btnRect.height,
      activeColor: getComputedStyle(activo).color,
      esPrimero: idx === 0,
      esUltimo: idx === botones.length - 1,
      fondos,
    };
  });

  expect(m.activeColor, `${nombre} activeColor`).toBe('rgb(245, 245, 245)');
  expect(m.fondos.length, `${nombre} fondos.length`).toBe(1);
  const f = m.fondos[0];
  expect(f.backgroundColor, `${nombre} bg`).toBe('rgb(42, 44, 49)');
  expect(Math.abs(f.height - m.btnHeight), `${nombre} height`).toBeLessThanOrEqual(1);
  expect(Math.abs(f.deltaTop - 4), `${nombre} top`).toBeLessThanOrEqual(1);
  expect(Math.abs(f.deltaBottom - 4), `${nombre} bottom`).toBeLessThanOrEqual(1);
  if (m.esPrimero) {
    expect(Math.abs(f.deltaLeft - 4), `${nombre} left`).toBeLessThanOrEqual(1);
  }
  if (m.esUltimo) {
    expect(Math.abs(f.deltaRight - 4), `${nombre} right`).toBeLessThanOrEqual(1);
  }
}

test.describe('Verificación B4B.1 — Casos límite y repetidos', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('límites exactos, cliente modal, resumen abono y cambios repetidos de segmento', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);

    // Repetir cambio en Inventario: Carta -> Oficio -> Carta
    const invSeg = page.locator('app-inventario ion-segment');
    const botonOficio = invSeg.locator('[data-testid="segment-oficio"]');
    await botonOficio.click();
    await esperarIndicadorQuieto(botonOficio);
    await verificarSegmento(invSeg, 'inventario-oficio');
    const botonCarta = invSeg.locator('[data-testid="segment-carta"]');
    await botonCarta.click();
    await esperarIndicadorQuieto(botonCarta);
    await verificarSegmento(invSeg, 'inventario-carta-vuelta');

    // Aporte y compra para tener stock
    await page.locator('app-inventario [data-testid="fab-principal"]').click();
    await page.locator('app-inventario [data-testid="fab-aportar-capital"]').click();
    const modalAporte = page.locator('app-aporte-modal');
    await modalAporte.locator('[data-testid="input-monto"] input').fill('200000');
    await modalAporte.locator('[data-testid="btn-guardar-aporte"]').click();
    await expect(modalAporte).toHaveCount(0);

    await page.locator('app-inventario [data-testid="fab-principal"]').click();
    await page.locator('app-inventario [data-testid="fab-nueva-compra"]').click();
    const modalCompra = page.locator('app-nueva-compra-modal');
    await modalCompra.locator('[data-testid="input-cajas"] input').fill('1');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    // Clientes: botón guardar deshabilitado (gris) -> habilitado (lima) + filtro 2da opción
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    const clientesPage = page.locator('app-clientes');
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    const modalCliente = page.locator('app-cliente-modal');
    const btnGuardarCliente = modalCliente.locator('[data-testid="btn-guardar-cliente"]');
    const clienteDeshab = await medirBoton(btnGuardarCliente);
    expect(clienteDeshab.backgroundColor).toBe('rgb(42, 44, 49)');
    expect(clienteDeshab.color).toBe('rgb(138, 142, 150)');
    expect(clienteDeshab.opacidadEfectiva).toBe(1);

    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await expect(btnGuardarCliente).not.toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnGuardarCliente)).backgroundColor).toBe('rgb(203, 255, 61)');
    await btnGuardarCliente.click();
    await expect(modalCliente).toHaveCount(0);

    const segClientes = clientesPage.locator('ion-segment');
    const botonConDeuda = segClientes.locator('ion-segment-button').nth(1);
    await botonConDeuda.click();
    await esperarIndicadorQuieto(botonConDeuda);
    await verificarSegmento(segClientes, 'clientes-con-deuda');
    const botonTodos = segClientes.locator('ion-segment-button').nth(0);
    await botonTodos.click();
    await esperarIndicadorQuieto(botonTodos);
    await verificarSegmento(segClientes, 'clientes-todos');

    // Vender a fiado por exactamente 15000 (probando opción del medio en segmento de 3)
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const venderPage = page.locator('app-vender');
    await venderPage.locator('[data-testid="selector-cliente"]').click();
    await page
      .locator('[data-testid="modal-selector-cliente"] [data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' })
      .click();
    await venderPage.locator('[data-testid="item-lote"]').first().click();
    const linea = venderPage.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');

    const segModalidad = venderPage.locator('ion-segment').nth(0);
    const botonFiado = segModalidad.locator('[data-testid="segment-fiado"]');
    await botonFiado.click();
    await esperarIndicadorQuieto(botonFiado);
    await verificarSegmento(segModalidad, 'vender-fiado-medio');

    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    const modalResumenVenta = page.locator('app-resumen-venta-modal');
    await expect(modalResumenVenta).toBeVisible();

    // Aceptar disabled SIN aria-busy debe verse gris (no lima)
    const btnAceptarVenta = modalResumenVenta.locator('[data-testid="btn-aceptar-venta"]');
    await btnAceptarVenta.evaluate((el) => {
      (el as HTMLElement & { disabled: boolean }).disabled = true;
    });
    await expect(btnAceptarVenta).toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnAceptarVenta)).backgroundColor).toBe('rgb(42, 44, 49)');
    const aceptarSinBusy = await medirBoton(btnAceptarVenta);
    expect(aceptarSinBusy.color).toBe('rgb(138, 142, 150)');
    expect(aceptarSinBusy.opacidadEfectiva).toBe(1);

    await btnAceptarVenta.evaluate((el) => {
      (el as HTMLElement & { disabled: boolean }).disabled = false;
    });
    await btnAceptarVenta.click();
    await expect(modalResumenVenta).toHaveCount(0);

    // Expediente: cambiar a Abonos (2da opción) y volver a Facturas
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    const expSeg = page.locator('app-expediente ion-segment');
    const botonAbonos = expSeg.locator('ion-segment-button').nth(1);
    await botonAbonos.click();
    await esperarIndicadorQuieto(botonAbonos);
    await verificarSegmento(expSeg, 'expediente-abonos');

    // Modal abono: probar valor límite exacto 15000 (válido) vs 15001 (excede deuda)
    await page.locator('app-expediente [data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    const btnRevisar = modalAbono.locator('[data-testid="btn-revisar-abono"]');
    const inputMonto = modalAbono.locator('[data-testid="input-monto-abono"] input:not(.cloned-input)');

    await inputMonto.fill('15001');
    await expect(btnRevisar).toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnRevisar)).backgroundColor).toBe('rgb(42, 44, 49)');
    const abonoExcedidoExacto = await medirBoton(btnRevisar);
    expect(abonoExcedidoExacto.color).toBe('rgb(138, 142, 150)');
    expect(abonoExcedidoExacto.opacidadEfectiva).toBe(1);

    await inputMonto.fill('15000');
    await expect(btnRevisar).not.toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnRevisar)).backgroundColor).toBe('rgb(203, 255, 61)');
    const abonoLimiteValido = await medirBoton(btnRevisar);
    expect(abonoLimiteValido.opacidadEfectiva).toBe(1);

    // Medio de pago 2da opción (Transferencia)
    const segMedioAbono = modalAbono.locator('[data-testid="segment-medio"]');
    const botonTransferencia = segMedioAbono.locator('ion-segment-button').nth(1);
    await botonTransferencia.click();
    await esperarIndicadorQuieto(botonTransferencia);
    await verificarSegmento(segMedioAbono, 'abono-medio-transferencia');

    // Resumen de abono: verificar Aceptar guardando y Volver a editar disabled
    await btnRevisar.click();
    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    await expect(modalResumenAbono).toBeVisible();
    const btnAceptarAbono = modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]');
    const btnVolverAbono = modalResumenAbono.locator('[data-testid="btn-volver-editar"]');

    await modalResumenAbono.evaluate((root) => {
      const a = root.querySelector('[data-testid="btn-aceptar-abono"]') as HTMLElement & { disabled: boolean };
      a.disabled = true;
      a.setAttribute('aria-busy', 'true');
      const v = root.querySelector('[data-testid="btn-volver-editar"]') as HTMLElement & { disabled: boolean };
      v.disabled = true;
    });
    await expect(btnAceptarAbono).toHaveClass(/button-disabled/);
    await expect.poll(async () => (await medirBoton(btnAceptarAbono)).opacidadEfectiva).toBeCloseTo(0.6, 2);
    const aceptarAbonoGuardando = await medirBoton(btnAceptarAbono);
    expect(aceptarAbonoGuardando.backgroundColor).toBe('rgb(203, 255, 61)');

    const volverAbonoDeshab = await medirBoton(btnVolverAbono);
    expect(volverAbonoDeshab.borderColor).toBe('rgb(58, 61, 68)');
    expect(volverAbonoDeshab.color).toBe('rgb(107, 111, 120)');
    expect(volverAbonoDeshab.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(volverAbonoDeshab.opacidadEfectiva).toBe(1);
  });
});
