import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from './helpers/errores-consola';
import { contarEscriturasFallidas, escribirEnBase, fallarProximaEscritura } from './helpers/falla-escritura';
import { rectDe, seCruzan, verificarTarjetaEnZonaDelModal } from './helpers/zona-aviso';

const DETALLE = 'Ocurrió un error inesperado';

interface HojaModal extends HTMLElement {
  getCurrentBreakpoint(): Promise<number | undefined>;
  setCurrentBreakpoint(breakpoint: number): Promise<void>;
}

interface Contenido extends HTMLElement {
  getScrollElement(): Promise<HTMLElement>;
}

const tarjetaDe = (page: Page): Locator => page.locator('[data-testid="tarjeta-aviso"]');

/** Waits until the sheet of `modal` is at `altura` and two consecutive readings of its top are equal. */
async function esperarHojaQuieta(modal: Locator, altura: number): Promise<void> {
  await expect(modal).toBeVisible();
  let previo = Number.NaN;
  await expect
    .poll(
      async () => {
        const lectura = await modal.evaluate(async (el) => ({
          altura: await (el.closest('ion-modal') as HojaModal).getCurrentBreakpoint(),
          top: el.getBoundingClientRect().top,
        }));
        const quieta = Math.abs(lectura.top - previo) < 0.5 && lectura.top < 844;
        previo = lectura.top;
        return { altura: lectura.altura, quieta };
      },
      { message: `the sheet never rested at ${altura}`, intervals: [100] },
    )
    .toEqual({ altura, quieta: true });
}

async function cambiarAltura(modal: Locator, altura: number): Promise<void> {
  await modal.evaluate((el, valor) => (el.closest('ion-modal') as HojaModal).setCurrentBreakpoint(valor), altura);
  await esperarHojaQuieta(modal, altura);
}

/** Makes the next write containing `fragmento` fail, taps `boton` and waits for the card of that failure. */
async function guardarConFalla(page: Page, boton: Locator, fragmento: string, titulo: string): Promise<void> {
  const tarjeta = tarjetaDe(page);
  // A card of a previous attempt would satisfy the texts below before this one fails
  await expect(tarjeta).toHaveCount(0);
  await fallarProximaEscritura(page, fragmento);
  await boton.click();
  await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText(titulo);
  await expect(tarjeta.locator('.app-aviso-detalle')).toHaveText(DETALLE);
  expect(await contarEscriturasFallidas(page)).toBe(1);
  // The modal is done processing: what gets measured is its resting layout
  await esperarBotonLibre(boton);
}

/**
 * Reads the class of the host: the native button inside keeps the `aria-disabled="true"`
 * Ionic copied when the form started incomplete, so `toBeEnabled` cannot be used on it.
 */
async function esperarBotonLibre(boton: Locator): Promise<void> {
  await expect(boton).not.toHaveClass(/button-disabled/);
}

async function abrirAccionDeInventario(page: Page, accion: string): Promise<void> {
  const inventario = page.locator('app-inventario');
  await inventario.locator('[data-testid="fab-principal"]').click();
  await inventario.locator(`[data-testid="${accion}"]`).click();
}

async function aportarYComprar(page: Page): Promise<void> {
  await abrirAccionDeInventario(page, 'fab-aportar-capital');
  const aporte = page.locator('app-aporte-modal');
  await aporte.locator('[data-testid="input-monto"] input').fill('200000');
  await aporte.locator('[data-testid="btn-guardar-aporte"]').click();
  await expect(aporte).toHaveCount(0);

  await abrirAccionDeInventario(page, 'fab-nueva-compra');
  const compra = page.locator('app-nueva-compra-modal');
  await compra.locator('[data-testid="input-cajas"] input').fill('1');
  await compra.locator('[data-testid="input-costo-caja"] input').fill('100000');
  await compra.locator('[data-testid="btn-guardar-compra"]').click();
  await expect(compra).toHaveCount(0);
}

async function abrirNuevoCliente(page: Page): Promise<Locator> {
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await page.locator('app-clientes [data-testid="fab-nuevo-cliente"]').click();
  const modal = page.locator('app-cliente-modal');
  await esperarHojaQuieta(modal, 0.65);
  await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Ana Pérez');
  await modal.locator('[data-testid="input-telefono"] input:not(.cloned-input)').fill('3001112233');
  return modal;
}

async function abrirEditarClienteNuevo(page: Page): Promise<Locator> {
  const modal = await abrirNuevoCliente(page);
  await modal.locator('[data-testid="btn-guardar-cliente"]').click();
  await expect(modal).toHaveCount(0);
  await page.locator('app-clientes [data-testid="item-cliente"]', { hasText: 'Ana Pérez' }).click();
  await page.locator('app-expediente [data-testid="btn-editar-cliente"]').click();
  await esperarHojaQuieta(modal, 0.65);
  await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Ana María Pérez');
  return modal;
}

interface MedidasTarjeta {
  ancho: string;
  relleno: string;
  fondo: string;
  borde: string;
  radio: string;
  icono: string;
  iconoBorde: string;
  iconoMargen: string;
  svg: string;
  titulo: string;
  detalle: string | null;
}

async function medidasDeTarjeta(page: Page): Promise<MedidasTarjeta> {
  return tarjetaDe(page).evaluate((tarjeta) => {
    const de = (selector: string): CSSStyleDeclaration => getComputedStyle(tarjeta.querySelector(selector)!);
    const cs = getComputedStyle(tarjeta);
    const icono = de('.app-aviso-icono');
    const svg = tarjeta.querySelector('.app-aviso-icono svg')!.getBoundingClientRect();
    const titulo = de('.app-aviso-titulo');
    const detalle = tarjeta.querySelector('.app-aviso-detalle') ? de('.app-aviso-detalle') : null;
    return {
      ancho: cs.width,
      relleno: cs.padding,
      fondo: cs.backgroundColor,
      borde: `${cs.borderTopWidth} ${cs.borderTopColor}`,
      radio: cs.borderTopLeftRadius,
      icono: `${icono.width} x ${icono.height}`,
      iconoBorde: icono.borderTopWidth,
      iconoMargen: icono.marginBottom,
      svg: `${Math.round(svg.width)} x ${Math.round(svg.height)}`,
      titulo: `${titulo.fontSize} ${titulo.fontWeight}`,
      detalle: detalle ? `${detalle.fontSize} ${detalle.marginTop}` : null,
    };
  });
}

const MEDIDAS_COMUNES = {
  relleno: '18px',
  fondo: 'rgb(23, 24, 27)',
  borde: '1px rgb(42, 44, 49)',
  radio: '22px',
  icono: '44px x 44px',
  iconoBorde: '2px',
  iconoMargen: '10px',
  svg: '22 x 22',
  titulo: '16px 600',
};

test.describe('B4D.1 — La tarjeta de error no tapa los modales (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  let consoleErrors: string[];

  test.beforeEach(async ({ page }) => {
    consoleErrors = capturarErroresConsola(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);
  });

  test.afterEach(() => {
    expect(consoleErrors).toEqual([]);
  });

  test('aporte a 0,72 y a 0,95: la tarjeta queda en la zona libre', async ({ page }) => {
    await abrirAccionDeInventario(page, 'fab-aportar-capital');
    const modal = page.locator('app-aporte-modal');
    await esperarHojaQuieta(modal, 0.72);
    await modal.locator('[data-testid="input-monto"] input').fill('200000');
    const guardar = modal.locator('[data-testid="btn-guardar-aporte"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');

    for (const altura of [0.72, 0.95]) {
      await cambiarAltura(modal, altura);
      await guardarConFalla(page, guardar, 'INSERT INTO movimientos_dinero', 'No se pudo guardar el aporte');
      await verificarTarjetaEnZonaDelModal(modal, guardar, cancelar);
    }
  });

  test('compra a 0,92 y a 1: la tarjeta queda en la zona libre', async ({ page }) => {
    await aportarYComprar(page);
    await abrirAccionDeInventario(page, 'fab-nueva-compra');
    const modal = page.locator('app-nueva-compra-modal');
    await esperarHojaQuieta(modal, 0.92);
    await modal.locator('[data-testid="input-cajas"] input').fill('1');
    await modal.locator('[data-testid="input-costo-caja"] input').fill('50000');
    const guardar = modal.locator('[data-testid="btn-guardar-compra"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');

    for (const altura of [0.92, 1]) {
      await cambiarAltura(modal, altura);
      await esperarBotonLibre(guardar);
      await guardarConFalla(page, guardar, 'INSERT INTO lotes_cajas', 'No se pudo guardar la compra');
      await verificarTarjetaEnZonaDelModal(modal, guardar, cancelar);
    }
  });

  test('nuevo cliente a 0,65: la tarjeta queda en la zona libre', async ({ page }) => {
    const modal = await abrirNuevoCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');

    await guardarConFalla(page, guardar, 'INSERT INTO clientes', 'No se pudo guardar el cliente');

    await verificarTarjetaEnZonaDelModal(modal, guardar, modal.locator('[data-testid="btn-cancelar"]'));
  });

  test('editar cliente a 0,65 y a 0,9: la tarjeta queda en la zona libre y es compacta', async ({ page }) => {
    const modal = await abrirEditarClienteNuevo(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');

    for (const altura of [0.65, 0.9]) {
      await cambiarAltura(modal, altura);
      await guardarConFalla(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
      await verificarTarjetaEnZonaDelModal(modal, guardar, cancelar);
    }

    expect(await medidasDeTarjeta(page)).toEqual({ ...MEDIDAS_COMUNES, ancho: '280px', detalle: '14px 4px' });
    const alto = await tarjetaDe(page).evaluate((el) => (el as HTMLElement).offsetHeight);
    expect(Math.abs(alto - 136)).toBeLessThanOrEqual(2);
  });

  test('editar cliente: con la tarjeta visible, pasar la hoja de 0,65 a 0,9 la lleva a la nueva zona', async ({
    page,
  }) => {
    const modal = await abrirEditarClienteNuevo(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');
    await guardarConFalla(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    const antes = await verificarTarjetaEnZonaDelModal(modal, guardar, cancelar);

    await cambiarAltura(modal, 0.9);

    const despues = await verificarTarjetaEnZonaDelModal(modal, guardar, cancelar);
    expect(antes.top - despues.top).toBeGreaterThan(150);
  });

  test('editar cliente: con la tarjeta visible, desplazar el contenido no deja Guardar debajo de ella', async ({
    page,
  }) => {
    const modal = await abrirEditarClienteNuevo(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    const encabezado = modal.locator('ion-header').first();
    // Room to scroll, like the keyboard or a larger font leave
    await modal.locator('ion-content').evaluate((el) => {
      const relleno = document.createElement('div');
      relleno.style.height = '800px';
      el.appendChild(relleno);
    });
    await guardarConFalla(page, guardar, 'UPDATE clientes', 'No se pudo guardar el cliente');
    const antes = await verificarTarjetaEnZonaDelModal(modal, guardar, modal.locator('[data-testid="btn-cancelar"]'));
    const botonAntes = await rectDe(guardar);

    await modal
      .locator('ion-content')
      .evaluate(async (el) => (await (el as Contenido).getScrollElement()).scrollBy({ top: 120 }));

    await expect.poll(async () => botonAntes.top - (await rectDe(guardar)).top).toBeCloseTo(120, 0);
    // Where the card was, it would now be over the button
    expect(seCruzan(antes, await rectDe(guardar))).toBe(true);
    await expect.poll(async () => seCruzan(await rectDe(tarjetaDe(page)), await rectDe(guardar))).toBe(false);
    const despues = await rectDe(tarjetaDe(page));
    expect(seCruzan(despues, await rectDe(encabezado))).toBe(false);
    expect(despues.top).toBeGreaterThanOrEqual(0);
    expect(despues.bottom).toBeLessThanOrEqual(844);
  });

  test('resumen de venta: al fallar la venta se cierra solo, Vender recarga y la tarjeta queda al centro', async ({
    page,
  }) => {
    await aportarYComprar(page);
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const vender = page.locator('app-vender');
    await vender.locator('[data-testid="item-lote"]').first().click();
    const linea = vender.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
    await vender.locator('[data-testid="btn-confirmar-venta"]').click();
    const modal = page.locator('app-resumen-venta-modal');
    await esperarHojaQuieta(modal, 0.85);

    const lote = vender.locator('[data-testid="item-lote"]').first();
    await expect(lote).toContainText('10 resmas');
    // Stock changed behind the view's back: Vender only shows it if it reloads its data
    await escribirEnBase(page, 'UPDATE lotes_cajas SET resmas_disponibles = 7');
    await fallarProximaEscritura(page, 'INSERT INTO ventas');
    await modal.locator('[data-testid="btn-aceptar-venta"]').click();

    const tarjeta = tarjetaDe(page);
    await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo registrar la venta');
    await expect(tarjeta.locator('.app-aviso-detalle')).toHaveText(DETALLE);
    expect(await contarEscriturasFallidas(page)).toBe(1);
    // Nothing closes it by hand: the summary leaves with its error role
    await expect(modal).toHaveCount(0);
    await expect.poll(async () => (await rectDe(tarjeta)).width).toBeCloseTo(280, 0);
    const rect = await rectDe(tarjeta);
    expect(Math.abs(rect.left + rect.width / 2 - 195)).toBeLessThanOrEqual(2);
    expect(Math.abs(rect.top + rect.height / 2 - 422)).toBeLessThanOrEqual(2);
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta).not.toHaveClass(/app-aviso-tarjeta--saliendo/);
    await expect(lote).toContainText('7 resmas');
    // The draft of the sale is kept so it can be retried
    await expect(vender.locator('[data-testid="linea-venta"]')).toHaveCount(1);
    await expect(tarjeta).toHaveCount(0, { timeout: 5000 });
  });

  test('sin modal: la tarjeta de éxito es compacta, queda al centro y no cruza Confirmar venta', async ({ page }) => {
    await aportarYComprar(page);
    await page.locator('ion-tab-bar ion-tab-button[tab="vender"]').click();
    const vender = page.locator('app-vender');
    await vender.locator('[data-testid="item-lote"]').first().click();
    const linea = vender.locator('[data-testid="linea-venta"]').first();
    await linea.locator('[data-testid="input-cantidad"] input').fill('1');
    await linea.locator('[data-testid="input-precio-unitario"] input').fill('15000');
    await vender.locator('[data-testid="btn-confirmar-venta"]').click();
    await page.locator('app-resumen-venta-modal [data-testid="btn-aceptar-venta"]').click();

    const tarjeta = tarjetaDe(page);
    await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('Venta registrada');
    await expect.poll(async () => (await rectDe(tarjeta)).width).toBeCloseTo(200, 0);
    const rect = await rectDe(tarjeta);
    const medidas = await medidasDeTarjeta(page);

    expect(medidas).toEqual({ ...MEDIDAS_COMUNES, ancho: '200px', detalle: null });
    expect(Math.abs(rect.left + rect.width / 2 - 195)).toBeLessThanOrEqual(2);
    expect(Math.abs(rect.top + rect.height / 2 - 422)).toBeLessThanOrEqual(2);
    expect(seCruzan(rect, await rectDe(vender.locator('[data-testid="btn-confirmar-venta"]')))).toBe(false);
  });
});
