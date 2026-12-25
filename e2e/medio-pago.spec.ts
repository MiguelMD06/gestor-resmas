import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from './helpers/errores-consola';
import { fallarProximaEscritura } from './helpers/falla-escritura';
import { retenerEscrituraSqlite } from './helpers/retener-escritura';
import { esperarIndicadorQuieto } from './helpers/segmento';

type Medio = 'efectivo' | 'transferencia';

const MEDIOS = {
  efectivo: {
    nombre: 'Efectivo',
    icono: 'cash-outline',
    color: 'rgb(143, 203, 107)',
    fondo: 'rgba(143, 203, 107, 0.14)',
  },
  transferencia: {
    nombre: 'Transferencia',
    icono: 'swap-horizontal-outline',
    color: 'rgb(180, 156, 240)',
    fondo: 'rgba(155, 123, 234, 0.16)',
  },
} as const;

const porId = (raiz: Page | Locator, testId: string): Locator => raiz.locator(`[data-testid="${testId}"]`);

async function elegirMedio(vista: Locator, medio: Medio): Promise<void> {
  const opcion = porId(vista, `medio-${medio}`);
  await opcion.click();
  await esperarIndicadorQuieto(opcion);
}

async function esperarMedioElegido(vista: Locator, medio: Medio): Promise<void> {
  await expect(porId(vista, `medio-${medio}`)).toHaveClass(/segment-button-checked/);
  await expect(porId(vista, 'segment-medio').locator('.segment-button-checked')).toHaveCount(1);
}

/** Checks icon, color, text and fit of both options, with each of them chosen. Leaves Efectivo chosen. */
async function verificarSelector(vista: Locator): Promise<void> {
  const segmento = porId(vista, 'segment-medio');
  await segmento.scrollIntoViewIfNeeded();
  const idEtiqueta = await segmento.getAttribute('aria-labelledby');
  await expect(vista.locator(`[id="${idEtiqueta}"]`)).toHaveText('Medio de pago');
  await expect(vista.locator(`[id="${idEtiqueta}"]`)).toBeVisible();

  for (const elegido of ['transferencia', 'efectivo'] as const) {
    await elegirMedio(vista, elegido);
    for (const medio of ['efectivo', 'transferencia'] as const) {
      await expect(porId(vista, `medio-${medio}`).locator('ion-icon svg')).toBeVisible();
      const medidas = await porId(vista, `medio-${medio}`).evaluate((opcion) => {
        const texto = opcion.querySelector('ion-label')!;
        const icono = opcion.querySelector('ion-icon')!;
        const rango = document.createRange();
        rango.selectNodeContents(texto);
        const marco = opcion.getBoundingClientRect();
        const letras = rango.getBoundingClientRect();
        const dibujo = icono.getBoundingClientRect();
        return {
          texto: opcion.textContent?.trim(),
          icono: (icono as HTMLElement & { name?: string }).name,
          color: getComputedStyle(icono).color,
          oculto: icono.getAttribute('aria-hidden'),
          anchoIcono: dibujo.width,
          separacion: Math.round(letras.left - dibujo.right),
          renglones: rango.getClientRects().length,
          recortado: texto.scrollWidth > texto.clientWidth,
          dentro:
            dibujo.left >= marco.left &&
            letras.right <= marco.right &&
            letras.top >= marco.top &&
            letras.bottom <= marco.bottom,
        };
      });
      expect(medidas, `${medio} con ${elegido} elegido`).toEqual({
        texto: MEDIOS[medio].nombre,
        icono: MEDIOS[medio].icono,
        color: MEDIOS[medio].color,
        oculto: 'true',
        anchoIcono: 18,
        separacion: 6,
        renglones: 1,
        recortado: false,
        dentro: true,
      });
    }
  }
}

/** Checks icon, color and text of the chip inside `fila`, and that it is whole and inside the row. */
async function verificarChip(fila: Locator, medio: Medio): Promise<void> {
  const chip = fila.locator('app-chip-medio');
  await expect(chip).toHaveText(MEDIOS[medio].nombre);
  await chip.scrollIntoViewIfNeeded();
  await expect(chip.locator('ion-icon svg')).toBeVisible();
  const medidas = await chip.evaluate(
    (el, contenedor) => {
      const icono = el.querySelector('ion-icon')!;
      const marco = (contenedor as Element).getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      return {
        icono: (icono as HTMLElement & { name?: string }).name,
        oculto: icono.getAttribute('aria-hidden'),
        colores: [getComputedStyle(icono).color, getComputedStyle(el).color],
        fondo: getComputedStyle(el).backgroundColor,
        alto: rect.height,
        recortado: el.scrollWidth > el.clientWidth,
        dentro:
          rect.left >= marco.left - 0.5 &&
          rect.right <= marco.right + 0.5 &&
          rect.left >= 0 &&
          rect.right <= window.innerWidth,
      };
    },
    await fila.elementHandle(),
  );
  expect(medidas).toEqual({
    icono: MEDIOS[medio].icono,
    oculto: 'true',
    colores: [MEDIOS[medio].color, MEDIOS[medio].color],
    fondo: MEDIOS[medio].fondo,
    alto: 24,
    recortado: false,
    dentro: true,
  });
}

/** Checks that the colon of «Saldo disponible en …:» is on the line of the chip, right after it. */
async function verificarDosPuntosJuntoAlChip(fila: Locator): Promise<void> {
  const distancia = await fila.locator('app-chip-medio').evaluate((chip) => {
    const rango = document.createRange();
    rango.setStart(chip.nextSibling!, 0);
    rango.setEnd(chip.nextSibling!, 1);
    const puntos = rango.getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    return {
      texto: rango.toString(),
      mismoRenglon: puntos.top < rect.bottom && puntos.bottom > rect.top,
      pegados: Math.abs(puntos.left - rect.right) <= 1,
    };
  });
  expect(distancia).toEqual({ texto: ':', mismoRenglon: true, pegados: true });
}

/** Payment methods stored in `columna` of `tabla`, oldest first, read straight from the database. */
async function mediosGuardados(page: Page, tabla: string, columna: string): Promise<string[]> {
  return page.evaluate(
    async ([t, c]) => {
      const jeep = document.querySelector('jeep-sqlite') as unknown as {
        query: (opts: { database: string; statement: string }) => Promise<{ values?: { medio: string }[] }>;
      };
      const res = await jeep.query({
        database: 'gestor_resmas',
        statement: `SELECT ${c} AS medio FROM ${t} ORDER BY rowid;`,
      });
      return (res.values ?? []).map((fila) => fila.medio);
    },
    [tabla, columna],
  );
}

async function abrirAccionDeInventario(page: Page, accion: string, modal: string): Promise<Locator> {
  const inventario = page.locator('app-inventario');
  await porId(inventario, 'fab-principal').click();
  await porId(inventario, accion).click();
  const vista = page.locator(modal);
  await expect(vista).toBeVisible();
  return vista;
}

const abrirAporte = (page: Page): Promise<Locator> =>
  abrirAccionDeInventario(page, 'fab-aportar-capital', 'app-aporte-modal');
const abrirCompra = (page: Page): Promise<Locator> =>
  abrirAccionDeInventario(page, 'fab-nueva-compra', 'app-nueva-compra-modal');

async function guardarAporte(aporte: Locator, monto: string): Promise<void> {
  await porId(aporte, 'input-monto').locator('input').fill(monto);
  await porId(aporte, 'btn-guardar-aporte').click();
  await expect(aporte).toHaveCount(0);
}

async function llenarCompra(compra: Locator): Promise<void> {
  await porId(compra, 'input-cajas').locator('input').fill('2');
  await porId(compra, 'input-costo-caja').locator('input').fill('120000');
}

async function crearAna(page: Page): Promise<void> {
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await porId(page.locator('app-clientes'), 'fab-nuevo-cliente').click();
  const modal = page.locator('app-cliente-modal');
  await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Ana Pérez');
  await porId(modal, 'btn-guardar-cliente').click();
  await expect(modal).toHaveCount(0);
}

/** Opens Vender with a line of 5 reams at $ 15.000 for Ana ($ 75.000). */
async function prepararVentaDeAna(page: Page): Promise<Locator> {
  await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
  const vender = page.locator('app-vender');
  await porId(vender, 'selector-cliente').click();
  const selector = porId(page, 'modal-selector-cliente');
  await selector.locator('[data-testid="item-cliente-vender"]', { hasText: 'Ana Pérez' }).click();
  await expect(selector).toBeHidden();
  await porId(vender, 'item-lote').first().click();
  await porId(vender, 'input-cantidad').locator('input').fill('5');
  await porId(vender, 'input-precio-unitario').locator('input').fill('15000');
  return vender;
}

async function elegirAbonoInicial(vender: Locator): Promise<void> {
  const opcion = porId(vender, 'segment-abono-inicial');
  await opcion.click();
  await esperarIndicadorQuieto(opcion);
  await porId(vender, 'input-abono-inicial').locator('input').fill('25000');
}

async function abrirAbonoDeAna(page: Page): Promise<Locator> {
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await page.locator('app-clientes [data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
  await porId(page.locator('app-expediente'), 'btn-registrar-abono').click();
  const abono = page.locator('app-abono-modal');
  await expect(abono).toBeVisible();
  return abono;
}

test.describe('B4F.1 — El medio de pago con su ícono y su color', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  let erroresConsola: string[];

  test.beforeEach(async ({ page }) => {
    erroresConsola = capturarErroresConsola(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);
  });

  for (const ancho of [390, 360, 320]) {
    test(`a ${ancho} px los cuatro selectores y los cuatro chips se ven completos`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: ancho, height: 844 });

      const aporte = await abrirAporte(page);
      await verificarSelector(aporte);
      await guardarAporte(aporte, '400000');
      // Both pockets with a long amount: the row of the available balance is at its tightest
      await elegirMedio(await abrirAporte(page), 'transferencia');
      await guardarAporte(aporte, '400000');

      const compra = await abrirCompra(page);
      await verificarSelector(compra);
      await llenarCompra(compra);
      const filaSaldo = compra.locator('.previa-fila', { hasText: 'Saldo disponible' });
      await expect(filaSaldo).toContainText('Saldo disponible en Efectivo: $ 400.000');
      await verificarChip(filaSaldo, 'efectivo');
      await verificarDosPuntosJuntoAlChip(filaSaldo);
      const renglonesDelSaldo = await filaSaldo
        .locator(':scope > span')
        .last()
        .evaluate((el) => {
          const rango = document.createRange();
          rango.selectNodeContents(el);
          return rango.getClientRects().length;
        });
      expect(renglonesDelSaldo).toBe(1);
      await elegirMedio(compra, 'transferencia');
      await expect(filaSaldo).toContainText('Saldo disponible en Transferencia: $ 400.000');
      await verificarChip(filaSaldo, 'transferencia');
      await verificarDosPuntosJuntoAlChip(filaSaldo);
      await elegirMedio(compra, 'efectivo');
      await porId(compra, 'btn-guardar-compra').click();
      await expect(compra).toHaveCount(0);

      await crearAna(page);
      const vender = await prepararVentaDeAna(page);
      await verificarSelector(vender);
      const resumenVenta = page.locator('app-resumen-venta-modal');
      const pago = porId(resumenVenta, 'resumen-pago');
      await porId(vender, 'btn-confirmar-venta').click();
      await expect(pago).toHaveText('Contado · Efectivo');
      await verificarChip(pago, 'efectivo');
      await porId(resumenVenta, 'btn-volver-editar').click();
      await expect(resumenVenta).toHaveCount(0);

      await porId(vender, 'segment-fiado').click();
      await expect(porId(vender, 'segment-medio')).toHaveCount(0);
      await porId(vender, 'btn-confirmar-venta').click();
      await expect(pago).toHaveText('Fiado');
      await expect(pago.locator('app-chip-medio')).toHaveCount(0);
      await porId(resumenVenta, 'btn-volver-editar').click();
      await expect(resumenVenta).toHaveCount(0);

      await elegirAbonoInicial(vender);
      await elegirMedio(vender, 'transferencia');
      await porId(vender, 'btn-confirmar-venta').click();
      await expect(pago).toHaveText('Abono inicial de $ 25.000 · Transferencia');
      await verificarChip(pago, 'transferencia');
      await porId(resumenVenta, 'btn-aceptar-venta').click();
      await expect(resumenVenta).toHaveCount(0);

      const abono = await abrirAbonoDeAna(page);
      await verificarSelector(abono);
      await porId(abono, 'input-monto-abono').locator('input').fill('10000');
      await porId(abono, 'btn-revisar-abono').click();
      const resumenAbono = page.locator('app-resumen-abono-modal');
      await verificarChip(porId(resumenAbono, 'resumen-medio'), 'efectivo');
      await porId(resumenAbono, 'btn-aceptar-abono').click();
      await expect(abono).toHaveCount(0);

      const expediente = page.locator('app-expediente');
      await porId(expediente, 'segment-abonos').click();
      const abonos = porId(expediente, 'tarjeta-abono');
      await expect(abonos).toHaveCount(2);
      // After a reload no selector has been opened: the chip has to bring its own icons
      await page.reload();
      await porId(expediente, 'segment-abonos').click();
      await expect(abonos).toHaveCount(2);
      await verificarChip(abonos.filter({ hasText: '$ 10.000' }).locator('.tarjeta-cabecera'), 'efectivo');
      await verificarChip(abonos.filter({ hasText: 'Abono inicial' }).locator('.tarjeta-cabecera'), 'transferencia');

      expect(erroresConsola).toEqual([]);
    });
  }

  test('guarda el último medio tocado y al volver a empezar muestra Efectivo, en las cuatro vistas', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const tocarTresVeces = async (vista: Locator): Promise<void> => {
      await esperarMedioElegido(vista, 'efectivo');
      for (const medio of ['transferencia', 'efectivo', 'transferencia'] as const) {
        await elegirMedio(vista, medio);
      }
    };

    let aporte = await abrirAporte(page);
    await elegirMedio(aporte, 'transferencia');
    await porId(aporte, 'btn-cancelar').click();
    await expect(aporte).toHaveCount(0);
    aporte = await abrirAporte(page);
    await tocarTresVeces(aporte);
    await guardarAporte(aporte, '400000');
    expect(await mediosGuardados(page, 'movimientos_dinero', 'medio')).toEqual(['TRANSFERENCIA']);

    let compra = await abrirCompra(page);
    await elegirMedio(compra, 'transferencia');
    await porId(compra, 'btn-cancelar').click();
    await expect(compra).toHaveCount(0);
    compra = await abrirCompra(page);
    await llenarCompra(compra);
    await tocarTresVeces(compra);
    await expect(compra.locator('ion-card')).toContainText('Saldo disponible en Transferencia: $ 400.000');
    await porId(compra, 'btn-guardar-compra').click();
    await expect(compra).toHaveCount(0);
    expect(await mediosGuardados(page, 'lotes_cajas', 'medio_pago_compra')).toEqual(['TRANSFERENCIA']);

    await crearAna(page);
    const vender = await prepararVentaDeAna(page);
    await elegirAbonoInicial(vender);
    await tocarTresVeces(vender);
    await porId(vender, 'btn-confirmar-venta').click();
    const resumenVenta = page.locator('app-resumen-venta-modal');
    await porId(resumenVenta, 'btn-aceptar-venta').click();
    await expect(resumenVenta).toHaveCount(0);
    await esperarMedioElegido(vender, 'efectivo');
    expect(await mediosGuardados(page, 'abonos', 'medio_pago')).toEqual(['TRANSFERENCIA']);

    let abono = await abrirAbonoDeAna(page);
    await elegirMedio(abono, 'transferencia');
    await porId(abono, 'btn-cancelar-abono').click();
    await expect(abono).toHaveCount(0);
    await porId(page.locator('app-expediente'), 'btn-registrar-abono').click();
    abono = page.locator('app-abono-modal');
    await tocarTresVeces(abono);
    await porId(abono, 'input-monto-abono').locator('input').fill('10000');
    await porId(abono, 'btn-revisar-abono').click();
    await porId(page.locator('app-resumen-abono-modal'), 'btn-aceptar-abono').click();
    await expect(abono).toHaveCount(0);
    expect(await mediosGuardados(page, 'abonos', 'medio_pago')).toEqual(['TRANSFERENCIA', 'TRANSFERENCIA']);

    expect(erroresConsola).toEqual([]);
  });

  test('con un dedo sobre Transferencia al guardar, sigue a la vista el medio que se guarda, en aporte y compra', async ({
    page,
  }) => {
    /** Saves with the pointer still down on Transferencia and checks what is shown while the write is held. */
    const guardarConElDedoPuesto = async (vista: Locator, tabla: string, botonGuardar: string): Promise<void> => {
      const segmento = porId(vista, 'segment-medio');
      const transferencia = porId(vista, 'medio-transferencia');
      await transferencia.scrollIntoViewIfNeeded();
      await esperarIndicadorQuieto(porId(vista, 'medio-efectivo'));
      await segmento.evaluate((el) => {
        el.addEventListener('ionChange', (ev) => {
          el.setAttribute('data-emitido', (ev as CustomEvent<{ value: string }>).detail.value);
        });
      });
      const escritura = await retenerEscrituraSqlite(page, `INSERT INTO ${tabla}`);

      const marco = (await transferencia.boundingBox())!;
      await page.mouse.move(marco.x + marco.width / 2, marco.y + marco.height / 2);
      await page.mouse.down();
      // The second finger: a real click would move the only pointer
      await porId(vista, botonGuardar).dispatchEvent('click');
      await expect.poll(() => escritura.obtenerIntentos()).toBe(1);

      // ion-segment did end the gesture on Transferencia
      await expect(segmento).toHaveAttribute('data-emitido', 'TRANSFERENCIA');
      await expect(segmento).toHaveAttribute('aria-disabled', 'true');
      await esperarMedioElegido(vista, 'efectivo');
      await esperarIndicadorQuieto(porId(vista, 'medio-efectivo'));

      await page.mouse.up();
      await esperarMedioElegido(vista, 'efectivo');
      await escritura.liberar();
      await expect(vista).toHaveCount(0);
    };

    const aporte = await abrirAporte(page);
    await porId(aporte, 'input-monto').locator('input').fill('400000');
    await guardarConElDedoPuesto(aporte, 'movimientos_dinero', 'btn-guardar-aporte');
    expect(await mediosGuardados(page, 'movimientos_dinero', 'medio')).toEqual(['EFECTIVO']);

    const compra = await abrirCompra(page);
    await llenarCompra(compra);
    await expect(compra.locator('ion-card')).toContainText('Saldo disponible en Efectivo: $ 400.000');
    await guardarConElDedoPuesto(compra, 'lotes_cajas', 'btn-guardar-compra');
    expect(await mediosGuardados(page, 'lotes_cajas', 'medio_pago_compra')).toEqual(['EFECTIVO']);

    expect(erroresConsola).toEqual([]);
  });

  test('el selector se bloquea mientras se guarda y se libera si falla, en las cuatro vistas', async ({ page }) => {
    test.setTimeout(90_000);

    /**
     * Saves twice: the first write fails (selector free again, once `trasError` has left the failed attempt) and the
     * second one is held (selector locked).
     */
    const verificarBloqueo = async (
      vista: Locator,
      tabla: string,
      guardar: () => Promise<void>,
      trasError: () => Promise<void> = async () => {},
    ): Promise<void> => {
      const segmento = porId(vista, 'segment-medio');
      const opciones = segmento.locator('ion-segment-button');
      const libre = async (): Promise<void> => {
        await expect(segmento).not.toHaveAttribute('aria-disabled');
        await expect(segmento).not.toHaveClass(/segment-disabled/);
        await expect(opciones.locator('xpath=self::*[contains(@class,"segment-button-disabled")]')).toHaveCount(0);
      };
      await libre();

      await fallarProximaEscritura(page, `INSERT INTO ${tabla}`);
      await guardar();
      const error = page.locator('[data-testid="tarjeta-aviso"], [data-testid="error-guardar-abono"]');
      await expect(error).toBeVisible();
      await trasError();
      await libre();
      await expect(porId(page, 'tarjeta-aviso')).toHaveCount(0);

      const escritura = await retenerEscrituraSqlite(page, `INSERT INTO ${tabla}`);
      await guardar();
      await expect.poll(() => escritura.obtenerIntentos()).toBe(1);
      await expect(segmento).toHaveAttribute('aria-disabled', 'true');
      await expect(segmento).toHaveClass(/segment-disabled/);
      await escritura.liberar();
      await expect.poll(() => escritura.obtenerAplicadas()).toBe(1);
    };

    const aporte = await abrirAporte(page);
    await porId(aporte, 'input-monto').locator('input').fill('400000');
    await verificarBloqueo(aporte, 'movimientos_dinero', () => porId(aporte, 'btn-guardar-aporte').click());
    await expect(aporte).toHaveCount(0);

    const compra = await abrirCompra(page);
    await llenarCompra(compra);
    await verificarBloqueo(compra, 'lotes_cajas', () => porId(compra, 'btn-guardar-compra').click());
    await expect(compra).toHaveCount(0);

    await crearAna(page);
    const vender = await prepararVentaDeAna(page);
    await elegirAbonoInicial(vender);
    const resumenVenta = page.locator('app-resumen-venta-modal');
    await verificarBloqueo(vender, 'ventas', async () => {
      await porId(vender, 'btn-confirmar-venta').click();
      await porId(resumenVenta, 'btn-aceptar-venta').click();
    });
    await expect(resumenVenta).toHaveCount(0);
    await expect(porId(vender, 'segment-medio')).not.toHaveAttribute('aria-disabled');

    const abono = await abrirAbonoDeAna(page);
    await porId(abono, 'input-monto-abono').locator('input').fill('10000');
    const resumenAbono = page.locator('app-resumen-abono-modal');
    const esperarAbonoBloqueado = async (): Promise<void> => {
      await expect(porId(abono, 'segment-medio')).toHaveAttribute('aria-disabled', 'true');
      await expect(porId(abono, 'segment-medio')).toHaveClass(/segment-disabled/);
    };
    await verificarBloqueo(
      abono,
      'abonos (',
      async () => {
        await porId(abono, 'btn-revisar-abono').click();
        await esperarAbonoBloqueado();
        await porId(resumenAbono, 'btn-aceptar-abono').click();
      },
      async () => {
        await esperarAbonoBloqueado();
        await porId(resumenAbono, 'btn-volver-editar').click();
      },
    );
    await expect(abono).toHaveCount(0);

    expect(erroresConsola).toEqual([]);
  });
});
