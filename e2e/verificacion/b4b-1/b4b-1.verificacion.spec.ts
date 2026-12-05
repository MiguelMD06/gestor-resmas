import { expect, test, type Locator, type Page } from '@playwright/test';

import { esperarIndicadorQuieto } from '../../helpers/segmento';

interface MedicionBoton {
  etiqueta: string;
  hostOpacity: number;
  nativeOpacity: number;
  opacidadEfectiva: number;
  backgroundColor: string;
  color: string;
  borderColor: string;
  disabled: boolean;
  ariaBusy: string | null;
}

interface ElementoFondoSegmento {
  etiqueta: string;
  part: string | null;
  backgroundColor: string;
  borderRadius: string;
  height: number;
  width: number;
  deltaTop: number;
  deltaBottom: number;
  deltaLeft: number;
  deltaRight: number;
}

interface MedicionSegmento {
  nombre: string;
  contenedorPadding: { top: string; right: string; bottom: string; left: string };
  contenedorBorderRadius: string;
  contenedorBackground: string;
  botonAlto: number;
  botonAncho: number;
  botonFontSize: string;
  botonColor: string;
  botonBorderRadius: string;
  esPrimero: boolean;
  esUltimo: boolean;
  elementosConFondo: ElementoFondoSegmento[];
}

async function medirBoton(locator: Locator, etiqueta: string): Promise<MedicionBoton> {
  await expect(locator).toBeVisible();
  return locator.evaluate((el, label) => {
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
      etiqueta: label,
      hostOpacity: parseFloat(hostStyle.opacity),
      nativeOpacity: parseFloat(nativeStyle.opacity),
      opacidadEfectiva: Math.round(opacidadEfectiva * 10000) / 10000,
      backgroundColor: nativeStyle.backgroundColor,
      color: nativeStyle.color,
      borderColor: nativeStyle.borderTopColor,
      disabled: (el as HTMLElement & { disabled?: boolean }).disabled === true || el.hasAttribute('disabled'),
      ariaBusy: el.getAttribute('aria-busy'),
    };
  }, etiqueta);
}

interface ControlEscrituraSqlite {
  liberar: () => Promise<void>;
  obtenerConteo: () => Promise<number>;
}

async function retenerEscrituraSqlite(page: Page, fragmentoSql: string): Promise<ControlEscrituraSqlite> {
  await page.evaluate((fragmento) => {
    const jeep = document.querySelector('jeep-sqlite') as unknown as {
      run: (opts: { statement: string }) => Promise<unknown>;
      __origRun?: (opts: { statement: string }) => Promise<unknown>;
    } | null;
    if (!jeep) {
      throw new Error('jeep-sqlite element not found');
    }
    if (!jeep.__origRun) {
      jeep.__origRun = jeep.run.bind(jeep);
    }
    const origRun = jeep.__origRun;

    let liberado = false;
    let resolveBloqueo!: () => void;
    const promesaBloqueo = new Promise<void>((resolve) => {
      resolveBloqueo = resolve;
    });
    let conteo = 0;

    const win = window as unknown as {
      __controlEscrituraSqlite?: {
        liberar: () => void;
        conteo: () => number;
      };
    };
    win.__controlEscrituraSqlite = {
      liberar: () => {
        liberado = true;
        resolveBloqueo();
      },
      conteo: () => conteo,
    };

    Object.defineProperty(jeep, 'run', {
      configurable: true,
      writable: true,
      value: async (opts: { statement: string }) => {
        if (opts.statement.includes(fragmento)) {
          conteo += 1;
          if (!liberado) {
            await promesaBloqueo;
          }
        }
        return origRun(opts);
      },
    });
  }, fragmentoSql);

  return {
    liberar: async () => {
      await page.evaluate(() => {
        const win = window as unknown as {
          __controlEscrituraSqlite?: { liberar: () => void };
        };
        win.__controlEscrituraSqlite?.liberar();
      });
    },
    obtenerConteo: async () =>
      page.evaluate(() => {
        const win = window as unknown as {
          __controlEscrituraSqlite?: { conteo: () => number };
        };
        return win.__controlEscrituraSqlite?.conteo() ?? 0;
      }),
  };
}

async function medirSegmento(segmento: Locator, nombre: string): Promise<MedicionSegmento> {
  await expect(segmento).toBeVisible();
  return segmento.evaluate((segEl, segName) => {
    const segStyle = getComputedStyle(segEl);
    const segRect = segEl.getBoundingClientRect();
    const botones = Array.from(segEl.querySelectorAll('ion-segment-button'));
    const activo = segEl.querySelector('ion-segment-button.segment-button-checked');
    if (!activo) {
      throw new Error(`No active segment button found in ${segName}`);
    }
    const idx = botones.indexOf(activo);
    const btnRect = activo.getBoundingClientRect();
    const btnStyle = getComputedStyle(activo);
    const nativeBtn = activo.shadowRoot?.querySelector('button, [part="native"]');
    const btnRadius =
      btnStyle.borderRadius !== '0px'
        ? btnStyle.borderRadius
        : nativeBtn
          ? getComputedStyle(nativeBtn).borderRadius
          : btnStyle.borderRadius;

    const candidatos: Element[] = [activo];
    if (activo.shadowRoot) {
      candidatos.push(...Array.from(activo.shadowRoot.querySelectorAll('*')));
    }

    const elementosConFondo: ElementoFondoSegmento[] = [];
    for (const el of candidatos) {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
        continue;
      }
      if (st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent') {
        const r = el.getBoundingClientRect();
        elementosConFondo.push({
          etiqueta: el.tagName.toLowerCase(),
          part: el.getAttribute('part'),
          backgroundColor: st.backgroundColor,
          borderRadius: st.borderRadius,
          height: Math.round(r.height * 100) / 100,
          width: Math.round(r.width * 100) / 100,
          deltaTop: Math.round((r.top - segRect.top) * 100) / 100,
          deltaBottom: Math.round((segRect.bottom - r.bottom) * 100) / 100,
          deltaLeft: Math.round((r.left - segRect.left) * 100) / 100,
          deltaRight: Math.round((segRect.right - r.right) * 100) / 100,
        });
      }
    }

    return {
      nombre: segName,
      contenedorPadding: {
        top: segStyle.paddingTop,
        right: segStyle.paddingRight,
        bottom: segStyle.paddingBottom,
        left: segStyle.paddingLeft,
      },
      contenedorBorderRadius: segStyle.borderRadius,
      contenedorBackground: segStyle.backgroundColor,
      botonAlto: Math.round(btnRect.height * 100) / 100,
      botonAncho: Math.round(btnRect.width * 100) / 100,
      botonFontSize: btnStyle.fontSize,
      botonColor: btnStyle.color,
      botonBorderRadius: btnRadius,
      esPrimero: idx === 0,
      esUltimo: idx === botones.length - 1,
      elementosConFondo,
    };
  }, nombre);
}

function verificarMedicionSegmento(m: MedicionSegmento): void {
  expect.soft(m.contenedorPadding.top, `${m.nombre} paddingTop`).toBe('4px');
  expect.soft(m.contenedorPadding.right, `${m.nombre} paddingRight`).toBe('4px');
  expect.soft(m.contenedorPadding.bottom, `${m.nombre} paddingBottom`).toBe('4px');
  expect.soft(m.contenedorPadding.left, `${m.nombre} paddingLeft`).toBe('4px');
  expect.soft(m.contenedorBorderRadius, `${m.nombre} contenedorBorderRadius`).toBe('12px');
  expect.soft(m.contenedorBackground, `${m.nombre} contenedorBackground`).toBe('rgb(23, 24, 27)');
  expect.soft(m.botonFontSize, `${m.nombre} botonFontSize`).toBe('13px');
  expect.soft(m.botonBorderRadius, `${m.nombre} borderRadius`).toBe('9px');
  expect.soft(m.elementosConFondo.length, `${m.nombre} debe tener exactamente 1 elemento con fondo`).toBe(1);

  for (const el of m.elementosConFondo) {
    expect.soft(el.borderRadius, `${m.nombre} (${el.etiqueta} part=${el.part}) radius`).toBe('9px');
    expect
      .soft(Math.abs(el.height - m.botonAlto), `${m.nombre} (${el.etiqueta} part=${el.part}) alto`)
      .toBeLessThanOrEqual(1);
    expect.soft(Math.abs(el.deltaTop - 4), `${m.nombre} (${el.etiqueta} part=${el.part}) top`).toBeLessThanOrEqual(1);
    expect
      .soft(Math.abs(el.deltaBottom - 4), `${m.nombre} (${el.etiqueta} part=${el.part}) bottom`)
      .toBeLessThanOrEqual(1);
    if (m.esPrimero) {
      expect
        .soft(Math.abs(el.deltaLeft - 4), `${m.nombre} (${el.etiqueta} part=${el.part}) left`)
        .toBeLessThanOrEqual(1);
    }
    if (m.esUltimo) {
      expect
        .soft(Math.abs(el.deltaRight - 4), `${m.nombre} (${el.etiqueta} part=${el.part}) right`)
        .toBeLessThanOrEqual(1);
    }
  }
}

test.describe('Verificación B4B.1 — Estilos compartidos', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('C1, C2, C3, C4 — botones deshabilitados, guardando y habilitados', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);

    const inventarioPage = page.locator('app-inventario');

    // 1. Aporte: Guardar vacío (C1) y Cancelar clear (C4), luego Guardar válido (C4)
    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-aportar-capital"]').click();
    const modalAporte = page.locator('app-aporte-modal');
    await expect(modalAporte).toBeVisible();

    const mAporteDeshab = await medirBoton(modalAporte.locator('[data-testid="btn-guardar-aporte"]'), 'aporte-deshab');
    const mCancelarHabil = await medirBoton(
      modalAporte.locator('[data-testid="btn-cancelar"]'),
      'aporte-cancelar-habil',
    );

    await modalAporte.locator('[data-testid="input-monto"] input').fill('200000');
    await expect(modalAporte.locator('[data-testid="btn-guardar-aporte"]')).not.toHaveAttribute('disabled', '');
    await expect
      .poll(async () => {
        const m = await medirBoton(modalAporte.locator('[data-testid="btn-guardar-aporte"]'), 'aporte-habil');
        return { backgroundColor: m.backgroundColor, opacidadEfectiva: m.opacidadEfectiva };
      })
      .toEqual({ backgroundColor: 'rgb(203, 255, 61)', opacidadEfectiva: 1 });
    const mAporteHabil = await medirBoton(modalAporte.locator('[data-testid="btn-guardar-aporte"]'), 'aporte-habil');

    await modalAporte.locator('[data-testid="btn-guardar-aporte"]').click();
    await expect(modalAporte).toHaveCount(0);

    // 2. Compra: Guardar vacío (C1) y luego guardar 1 caja
    await inventarioPage.locator('[data-testid="fab-principal"]').click();
    await inventarioPage.locator('[data-testid="fab-nueva-compra"]').click();
    const modalCompra = page.locator('app-nueva-compra-modal');
    await expect(modalCompra).toBeVisible();

    const mCompraDeshab = await medirBoton(modalCompra.locator('[data-testid="btn-guardar-compra"]'), 'compra-deshab');

    await modalCompra.locator('[data-testid="input-cajas"] input').fill('1');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    // 3. Crear cliente Ana Pérez y venderle a fiado para probar resumen de venta (C2, C3, C4) y abono (C1)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    const clientesPage = page.locator('app-clientes');
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    const modalCliente = page.locator('app-cliente-modal');
    await expect(modalCliente).toBeVisible();
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);
    const venderPage = page.locator('app-vender');
    await venderPage.locator('[data-testid="selector-cliente"]').click();
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    await expect(modalSelector).toBeVisible();
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await expect(modalSelector).toBeHidden();

    await venderPage.locator('[data-testid="item-lote"]').first().click();
    const linea = venderPage.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
    await venderPage.locator('[data-testid="segment-fiado"]').click();
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();

    const modalResumen = page.locator('app-resumen-venta-modal');
    await expect(modalResumen).toBeVisible();

    const btnAceptar = modalResumen.locator('[data-testid="btn-aceptar-venta"]');
    const btnVolver = modalResumen.locator('[data-testid="btn-volver-editar"]');

    const mAceptarHabil = await medirBoton(btnAceptar, 'venta-aceptar-habil');
    const mVolverHabil = await medirBoton(btnVolver, 'venta-volver-habil');

    // Retener INSERT INTO ventas en jeep-sqlite para medir el estado real de guardado (C2 y C3)
    const controlVenta = await retenerEscrituraSqlite(page, 'INSERT INTO ventas (');
    await btnAceptar.click();

    await expect
      .poll(async () => {
        const m = await medirBoton(btnAceptar, 'venta-aceptar-guardando');
        const escrituras = await controlVenta.obtenerConteo();
        return {
          escrituras,
          disabled: m.disabled,
          ariaBusy: m.ariaBusy,
          backgroundColor: m.backgroundColor,
          opacidadEfectiva: m.opacidadEfectiva,
        };
      })
      .toEqual({
        escrituras: 1,
        disabled: true,
        ariaBusy: 'true',
        backgroundColor: mAceptarHabil.backgroundColor,
        opacidadEfectiva: expect.closeTo(0.6, 2),
      });
    await expect
      .poll(async () => {
        const m = await medirBoton(btnVolver, 'venta-volver-deshab');
        const { disabled, borderColor, color, backgroundColor, opacidadEfectiva } = m;
        return { disabled, borderColor, color, backgroundColor, opacidadEfectiva };
      })
      .toEqual({
        disabled: true,
        borderColor: 'rgb(58, 61, 68)',
        color: 'rgb(107, 111, 120)',
        backgroundColor: 'rgba(0, 0, 0, 0)',
        opacidadEfectiva: 1,
      });

    const mAceptarGuardando = await medirBoton(btnAceptar, 'venta-aceptar-guardando');
    const mVolverDeshab = await medirBoton(btnVolver, 'venta-volver-deshab');

    // Liberar la escritura real y esperar a que el resumen se cierre con una sola venta registrada
    await controlVenta.liberar();
    await expect(modalResumen).toHaveCount(0);
    expect(await controlVenta.obtenerConteo()).toBe(1);

    // 4. Expediente -> verificar única factura de Ana Pérez -> Registrar abono -> monto mayor que la deuda (C1)
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);
    const expedientePage = page.locator('app-expediente');
    await expect(expedientePage.locator('[data-testid="tarjeta-factura"]')).toHaveCount(1);

    await expedientePage.locator('[data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    await expect(modalAbono).toBeVisible();
    await modalAbono.locator('[data-testid="input-monto-abono"] input').fill('20000');
    const mAbonoDeshab = await medirBoton(modalAbono.locator('[data-testid="btn-revisar-abono"]'), 'abono-deshab');

    // C4: fill="clear" (Cancelar) habilitado y deshabilitado por abriendoResumen() y guardando() durante guardado real del abono
    const btnCancelarAbono = modalAbono.locator('[data-testid="btn-cancelar-abono"]');
    const mCancelarAbonoHabil = await medirBoton(btnCancelarAbono, 'abono-cancelar-habil');

    await modalAbono.locator('[data-testid="input-monto-abono"] input:not(.cloned-input)').fill('5000');
    const btnRevisarAbono = modalAbono.locator('[data-testid="btn-revisar-abono"]');
    await expect(btnRevisarAbono).not.toHaveAttribute('disabled', '');
    await btnRevisarAbono.click();

    const modalResumenAbono = page.locator('app-resumen-abono-modal');
    await expect(modalResumenAbono).toBeVisible();

    const controlAbono = await retenerEscrituraSqlite(page, 'INSERT INTO abonos (');
    await modalResumenAbono.locator('[data-testid="btn-aceptar-abono"]').click();

    await expect
      .poll(async () => {
        const m = await medirBoton(btnCancelarAbono, 'abono-cancelar-deshab');
        const escrituras = await controlAbono.obtenerConteo();
        return {
          escrituras,
          disabled: m.disabled,
          backgroundColor: m.backgroundColor,
          color: m.color,
          opacidadMenorQueUno: m.opacidadEfectiva < 1,
        };
      })
      .toEqual({
        escrituras: 1,
        disabled: true,
        backgroundColor: 'rgba(0, 0, 0, 0)',
        color: mCancelarAbonoHabil.color,
        opacidadMenorQueUno: true,
      });
    await expect(btnCancelarAbono).toHaveClass(/button-disabled/);
    const mCancelarAbonoDeshab = await medirBoton(btnCancelarAbono, 'abono-cancelar-deshab');

    // Liberar la escritura real y esperar a que los modales se cierren con un solo abono registrado
    await controlAbono.liberar();
    await expect(modalResumenAbono).toHaveCount(0);
    await expect(modalAbono).toHaveCount(0);
    expect(await controlAbono.obtenerConteo()).toBe(1);
    await expedientePage.locator('[data-testid="segment-abonos"]').click();
    await expect(expedientePage.locator('[data-testid="tarjeta-abono"]')).toHaveCount(1);

    console.log(
      'BOTONES_MEDICION:',
      JSON.stringify(
        {
          mAporteDeshab,
          mCompraDeshab,
          mAbonoDeshab,
          mAporteHabil,
          mCancelarHabil,
          mCancelarAbonoHabil,
          mCancelarAbonoDeshab,
          mAceptarHabil,
          mAceptarGuardando,
          mVolverHabil,
          mVolverDeshab,
        },
        null,
        2,
      ),
    );

    // C1 assertions
    for (const m of [mAporteDeshab, mCompraDeshab, mAbonoDeshab]) {
      expect.soft(m.backgroundColor, `${m.etiqueta} bg`).toBe('rgb(42, 44, 49)');
      expect.soft(m.color, `${m.etiqueta} color`).toBe('rgb(138, 142, 150)');
      expect.soft(m.opacidadEfectiva, `${m.etiqueta} opacity`).toBe(1);
    }
    // C2 assertions
    expect.soft(mAceptarGuardando.backgroundColor, 'C2 bg').toBe(mAceptarHabil.backgroundColor);
    expect.soft(mAceptarGuardando.opacidadEfectiva, 'C2 opacity').toBeCloseTo(0.6, 2);
    // C3 assertions
    expect.soft(mVolverDeshab.borderColor, 'C3 border').toBe('rgb(58, 61, 68)');
    expect.soft(mVolverDeshab.color, 'C3 color').toBe('rgb(107, 111, 120)');
    expect.soft(mVolverDeshab.backgroundColor, 'C3 bg').toBe('rgba(0, 0, 0, 0)');
    expect.soft(mVolverDeshab.opacidadEfectiva, 'C3 opacity').toBe(1);
    // C4 assertions
    expect.soft(mAporteHabil.backgroundColor, 'C4 aporte habil bg').toBe(mAceptarHabil.backgroundColor);
    expect.soft(mAporteHabil.opacidadEfectiva, 'C4 aporte habil opacity').toBe(1);
    expect.soft(mVolverHabil.borderColor, 'C4 volver habil border').toBe('rgb(94, 200, 242)');
    expect.soft(mVolverHabil.color, 'C4 volver habil color').toBe('rgb(94, 200, 242)');
    expect.soft(mVolverHabil.backgroundColor, 'C4 volver habil bg').toBe('rgba(0, 0, 0, 0)');
    expect.soft(mVolverHabil.opacidadEfectiva, 'C4 volver habil opacity').toBe(1);
    expect.soft(mCancelarHabil.backgroundColor, 'C4 cancelar habil bg').toBe('rgba(0, 0, 0, 0)');
    expect.soft(mCancelarHabil.opacidadEfectiva, 'C4 cancelar habil opacity').toBe(1);
    expect.soft(mCancelarAbonoDeshab.backgroundColor, 'C4 cancelar deshab bg').toBe('rgba(0, 0, 0, 0)');
    expect.soft(mCancelarAbonoDeshab.color, 'C4 cancelar deshab color').toBe(mCancelarAbonoHabil.color);
    expect.soft(mCancelarAbonoDeshab.opacidadEfectiva, 'C4 cancelar deshab opacity').toBeLessThan(1);
  });

  test('C8, C9, C10 — 10 segmentos de la app y cambio de opción', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);

    const mediciones: MedicionSegmento[] = [];

    // 1. Inventario: Carta / Oficio + cambio a segunda opción (Oficio)
    const invSeg = page.locator('app-inventario ion-segment');
    mediciones.push(await medirSegmento(invSeg, 'inventario-inicial'));
    const botonOficio = invSeg.locator('[data-testid="segment-oficio"]');
    await botonOficio.click();
    await esperarIndicadorQuieto(botonOficio);
    mediciones.push(await medirSegmento(invSeg, 'inventario-segunda-opcion'));

    // 2. Aporte: medio de pago
    await page.locator('app-inventario [data-testid="fab-principal"]').click();
    await page.locator('app-inventario [data-testid="fab-aportar-capital"]').click();
    const modalAporte = page.locator('app-aporte-modal');
    await expect(modalAporte).toBeVisible();
    mediciones.push(await medirSegmento(modalAporte.locator('ion-segment'), 'aporte-medio'));
    await modalAporte.locator('[data-testid="input-monto"] input').fill('200000');
    await modalAporte.locator('[data-testid="btn-guardar-aporte"]').click();
    await expect(modalAporte).toHaveCount(0);

    // 3 y 4. Compra: Carta / Oficio y medio de pago
    await page.locator('app-inventario [data-testid="fab-principal"]').click();
    await page.locator('app-inventario [data-testid="fab-nueva-compra"]').click();
    const modalCompra = page.locator('app-nueva-compra-modal');
    await expect(modalCompra).toBeVisible();
    mediciones.push(await medirSegmento(modalCompra.locator('[data-testid="select-tipo-papel"]'), 'compra-papel'));
    mediciones.push(await medirSegmento(modalCompra.locator('[data-testid="select-medio"]'), 'compra-medio'));
    await modalCompra.locator('[data-testid="input-cajas"] input').fill('1');
    await modalCompra.locator('[data-testid="input-costo-caja"] input').fill('100000');
    await modalCompra.locator('[data-testid="btn-guardar-compra"]').click();
    await expect(modalCompra).toHaveCount(0);

    // 5. Clientes: filtro
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await expect(page).toHaveURL(/\/clientes$/);
    const clientesPage = page.locator('app-clientes');
    mediciones.push(await medirSegmento(clientesPage.locator('ion-segment'), 'clientes-filtro'));

    // Crear cliente para Vender y Expediente/Abono
    await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
    const modalCliente = page.locator('app-cliente-modal');
    await modalCliente.locator('[data-testid="input-nombre"] input').fill('Ana Pérez');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);

    // 6 y 7. Vender: modalidad (3 opciones) y medio de pago
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    await expect(page).toHaveURL(/\/vender$/);
    const venderPage = page.locator('app-vender');
    await venderPage.locator('[data-testid="selector-cliente"]').click();
    const modalSelector = page.locator('[data-testid="modal-selector-cliente"]');
    await modalSelector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
    await venderPage.locator('[data-testid="item-lote"]').first().click();

    const segModalidad = venderPage.locator('ion-segment').nth(0);
    const segMedioVender = venderPage.locator('ion-segment').nth(1);
    mediciones.push(await medirSegmento(segModalidad, 'vender-modalidad'));
    mediciones.push(await medirSegmento(segMedioVender, 'vender-medio'));

    // Tocar la última opción de Vender (Abono inicial)
    const botonAbonoInicial = segModalidad.locator('[data-testid="segment-abono-inicial"]');
    await botonAbonoInicial.click();
    await esperarIndicadorQuieto(botonAbonoInicial);
    mediciones.push(await medirSegmento(segModalidad, 'vender-modalidad-ultima-opcion'));

    // Registrar venta fiado para abrir expediente y abono
    await segModalidad.locator('[data-testid="segment-fiado"]').click();
    const linea = venderPage.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
    await venderPage.locator('[data-testid="btn-confirmar-venta"]').click();
    const modalResumen = page.locator('app-resumen-venta-modal');
    await modalResumen.locator('[data-testid="btn-aceptar-venta"]').click();
    await expect(modalResumen).toHaveCount(0);

    // 8. Expediente: Facturas / Abonos
    await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
    await clientesPage.locator('[data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
    await expect(page).toHaveURL(/\/clientes\/\d+$/);
    const expPage = page.locator('app-expediente');
    mediciones.push(await medirSegmento(expPage.locator('ion-segment'), 'expediente-tabs'));

    // 9 y 10. Abono: modo (3 opciones) y medio de pago + última opción
    await expPage.locator('[data-testid="btn-registrar-abono"]').click();
    const modalAbono = page.locator('app-abono-modal');
    await expect(modalAbono).toBeVisible();
    const segModoAbono = modalAbono.locator('[data-testid="segment-modo"]');
    const segMedioAbono = modalAbono.locator('[data-testid="segment-medio"]');
    mediciones.push(await medirSegmento(segModoAbono, 'abono-modo'));
    mediciones.push(await medirSegmento(segMedioAbono, 'abono-medio'));

    const botonPagarTodo = segModoAbono.locator('[data-testid="modo-pagar-todo"]');
    await botonPagarTodo.click();
    await esperarIndicadorQuieto(botonPagarTodo);
    mediciones.push(await medirSegmento(segModoAbono, 'abono-modo-ultima-opcion'));

    console.log('SEGMENTOS_MEDICION:', JSON.stringify(mediciones, null, 2));

    for (const m of mediciones) {
      verificarMedicionSegmento(m);
      expect.soft(m.botonColor, `${m.nombre} color texto activo`).toBe('rgb(245, 245, 245)');
      for (const el of m.elementosConFondo) {
        expect.soft(el.backgroundColor, `${m.nombre} (${el.etiqueta} part=${el.part}) bg`).toBe('rgb(42, 44, 49)');
      }
    }
  });
});
