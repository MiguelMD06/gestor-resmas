import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  contarClientesConNombre,
  contarGuardadosDeCliente,
  fallarProximoGuardadoDeCliente,
  verificarTocableConTarjetaVisible,
} from '../../helpers/falla-guardado-cliente';
import { esperarIndicadorQuieto } from '../../helpers/segmento';

test.use({ viewport: { width: 390, height: 844 } });

const MENSAJE_TOCABLE = 'the button cannot be tapped while the card is visible';

// Same regex as the C2 test of b4c-1 (copied to check what it accepts and rejects)
const REGEX_C2_B4C1 =
  /ion-segment indicator did not settle on the tapped button[\s\S]*Received:[^\n]*"the tapped button is not the checked one"/;

async function crearClienteYEditar(page: Page, nombre: string): Promise<{ expediente: Locator; modal: Locator }> {
  await page.goto('/');
  await expect(page).toHaveURL(/\/inventario$/);
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await expect(page).toHaveURL(/\/clientes$/);
  const clientesPage = page.locator('app-clientes');
  const modal = page.locator('app-cliente-modal');
  await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
  await expect(modal).toBeVisible();
  await modal.locator('[data-testid="input-nombre"] input').fill(nombre);
  await modal.locator('[data-testid="btn-guardar-cliente"]').click();
  await expect(modal).toHaveCount(0);
  await clientesPage.locator('[data-testid="item-cliente"]', { hasText: nombre }).click();
  await expect(page).toHaveURL(/\/clientes\/\d+$/);
  const expediente = page.locator('app-expediente');
  await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText(nombre);
  await expediente.locator('[data-testid="btn-editar-cliente"]').click();
  await expect(modal).toBeVisible();
  return { expediente, modal };
}

async function errorDe(promesa: Promise<unknown>): Promise<Error | null> {
  return promesa.then(
    () => null,
    (e: unknown) => e as Error,
  );
}

/** Makes the next client save fail and waits for the real card at full opacity. */
async function provocarTarjetaReal(page: Page, modal: Locator): Promise<Locator> {
  await fallarProximoGuardadoDeCliente(page);
  await modal.locator('[data-testid="btn-guardar-cliente"]').click();
  const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
  await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
  await expect
    .poll(() => tarjeta.evaluate((el) => parseFloat(getComputedStyle(el).opacity)), { timeout: 1000 })
    .toBe(1);
  return tarjeta;
}

test.describe('Verificación B4C.2 — correcciones de la revisión del PR #36', () => {
  test('C1: dos toques en el mismo turno con run demorado intentan un solo UPDATE clientes', async ({ page }) => {
    test.setTimeout(60000);
    const { expediente, modal } = await crearClienteYEditar(page, 'Dora Uno');
    await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Dora Dos');
    await provocarTarjetaReal(page, modal);
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 0 });

    // Delay every UPDATE clientes 500 ms and count the attempts and the clicks
    await page.evaluate(() => {
      const w = window as unknown as {
        __intentos: number;
        __inicioUpdate: number[];
        __clics: number[];
      };
      w.__intentos = 0;
      w.__inicioUpdate = [];
      w.__clics = [];
      const jeep = document.querySelector('jeep-sqlite') as unknown as {
        run: (o: { statement: string }) => Promise<unknown>;
      };
      const actual = jeep.run;
      Object.defineProperty(jeep, 'run', {
        configurable: true,
        writable: true,
        value: async (o: { statement: string }) => {
          if (o.statement.includes('UPDATE clientes')) {
            w.__intentos++;
            w.__inicioUpdate.push(performance.now());
            await new Promise((r) => setTimeout(r, 500));
          }
          return actual(o);
        },
      });
      document
        .querySelector('app-cliente-modal [data-testid="btn-guardar-cliente"]')!
        .addEventListener('click', () => w.__clics.push(performance.now()));
    });

    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    await expect(guardar).toBeEnabled();
    // Same double tap as C7 of b4c-1
    await guardar.evaluate((el) => {
      (el as HTMLElement).click();
      (el as HTMLElement).click();
    });
    await expect(modal).toHaveCount(0);
    await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText('Dora Dos');

    const datos = await page.evaluate(() => {
      const w = window as unknown as { __intentos: number; __inicioUpdate: number[]; __clics: number[] };
      return { intentos: w.__intentos, inicio: w.__inicioUpdate, clics: w.__clics };
    });
    expect(datos.clics).toHaveLength(2);
    expect(datos.intentos).toBe(1);
    // The second tap happened before the (only) UPDATE even started: the first save was in progress
    expect(datos.clics[1]).toBeLessThanOrEqual(datos.inicio[0]);
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Dora Dos')).toEqual([{ total: 1 }]);
    expect(await contarClientesConNombre(page, 'Dora Uno')).toEqual([{ total: 0 }]);
  });

  test('C3: verificarTocableConTarjetaVisible pasa con la tarjeta real normal y falla con opacity 0, visibility hidden o --saliendo', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const { modal } = await crearClienteYEditar(page, 'Eva Uno');
    await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Eva Dos');
    const cancelar = modal.locator('[data-testid="btn-cancelar"]');

    // Opacity pinned to 1 with the class so that only the class makes the card count as leaving
    const estados = ['opacity 0', 'visibility hidden', 'clase --saliendo'] as const;

    for (const estado of estados) {
      const tarjeta = await provocarTarjetaReal(page, modal);
      // Control: with the real card on screen the helper passes
      await verificarTocableConTarjetaVisible(cancelar);

      await tarjeta.evaluate((el, nombre) => {
        const t = el as HTMLElement;
        if (nombre === 'opacity 0') {
          t.style.setProperty('opacity', '0', 'important');
        } else if (nombre === 'visibility hidden') {
          t.style.setProperty('visibility', 'hidden', 'important');
        } else {
          t.style.setProperty('opacity', '1', 'important');
          t.classList.add('app-aviso-tarjeta--saliendo');
        }
      }, estado);
      const lectura = await tarjeta.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          ancho: el.getBoundingClientRect().width,
          visibility: s.visibility,
          opacity: parseFloat(s.opacity),
          saliendo: el.classList.contains('app-aviso-tarjeta--saliendo'),
        };
      });
      // Width stays above 0 in every state: only the new checks can reject it
      expect(lectura.ancho, estado).toBeGreaterThan(0);
      if (estado === 'opacity 0') {
        expect(lectura).toMatchObject({ opacity: 0, visibility: 'visible', saliendo: false });
      } else if (estado === 'visibility hidden') {
        expect(lectura).toMatchObject({ opacity: 1, visibility: 'hidden', saliendo: false });
      } else {
        expect(lectura).toMatchObject({ opacity: 1, visibility: 'visible', saliendo: true });
      }

      const error = await errorDe(verificarTocableConTarjetaVisible(cancelar));
      expect(error, estado).not.toBeNull();
      expect(error!.message, estado).toContain(MENSAJE_TOCABLE);
      expect(error!.message, estado).toMatch(/"tarjetaVisible": false/);
    }
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 0 });
    expect(await contarClientesConNombre(page, 'Eva Uno')).toEqual([{ total: 1 }]);
  });

  test('C4: el error real de esperarIndicadorQuieto trae la causa exacta y la regex de b4c-1 rechaza otras causas', async ({
    page,
  }) => {
    await page.goto('/');
    const seg = page.locator('app-inventario ion-segment');
    const oficio = seg.locator('[data-testid="segment-oficio"]');
    const carta = seg.locator('[data-testid="segment-carta"]');
    await oficio.click();
    const error = await errorDe(esperarIndicadorQuieto(carta));
    expect(error).not.toBeNull();
    const mensaje = error!.message;
    expect(mensaje).toContain('ion-segment indicator did not settle on the tapped button');
    expect(mensaje).toContain('the tapped button is not the checked one');
    expect(mensaje).toMatch(REGEX_C2_B4C1);

    const otrasCausas = [
      'the indicator is still moving (left=10.00 width=20.00)',
      'the indicator is not on the checked button (left=10.00 width=20.00)',
      'indicator not found',
    ];
    for (const causa of otrasCausas) {
      const alterado = mensaje.replace('the tapped button is not the checked one', causa);
      expect(alterado).not.toContain('the tapped button is not the checked one');
      expect(alterado, causa).not.toMatch(REGEX_C2_B4C1);
    }
  });

  test('C5: dos llamadas seguidas dejan una sola sustitución: falla una vez y el siguiente se aplica', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const { expediente, modal } = await crearClienteYEditar(page, 'Fito Uno');
    await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Fito Dos');
    await fallarProximoGuardadoDeCliente(page);
    await fallarProximoGuardadoDeCliente(page);
    const guardar = modal.locator('[data-testid="btn-guardar-cliente"]');
    await guardar.click();
    const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 0 });

    await expect(guardar).toBeEnabled();
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText('Fito Dos');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Fito Dos')).toEqual([{ total: 1 }]);
    expect(await contarClientesConNombre(page, 'Fito Uno')).toEqual([{ total: 0 }]);

    // Three calls (last element) after an applied save: the count restarts and again only one fails
    await expediente.locator('[data-testid="btn-editar-cliente"]').click();
    await expect(modal).toBeVisible();
    await modal.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Fito Tres');
    await fallarProximoGuardadoDeCliente(page);
    await fallarProximoGuardadoDeCliente(page);
    await fallarProximoGuardadoDeCliente(page);
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 0, aplicados: 0 });
    await guardar.click();
    await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 0 });
    expect(await contarClientesConNombre(page, 'Fito Dos')).toEqual([{ total: 1 }]);
    await expect(guardar).toBeEnabled();
    await guardar.click();
    await expect(modal).toHaveCount(0);
    await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText('Fito Tres');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Fito Tres')).toEqual([{ total: 1 }]);

    // The saved original is the real run of jeep-sqlite, not a wrapper
    const esOriginal = await page.evaluate(() => {
      const w = window as unknown as { __runOriginalJeep?: unknown };
      const jeep = document.querySelector('jeep-sqlite') as unknown as { run: unknown };
      return typeof w.__runOriginalJeep === 'function' && w.__runOriginalJeep !== jeep.run;
    });
    expect(esOriginal).toBe(true);
  });
});
