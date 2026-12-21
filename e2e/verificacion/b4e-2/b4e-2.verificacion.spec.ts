import { expect, test, type Page } from '@playwright/test';

import { contarGuardadosDeCliente, fallarProximoGuardadoDeCliente } from '../../helpers/falla-guardado-cliente';
import { retenerEscrituraSqlite } from '../../helpers/retener-escritura';

type Run = (o: Record<string, unknown>) => Promise<unknown>;
interface Ventana {
  __runOriginalJeep?: Run;
  __vRefs?: Record<string, unknown>;
  __vInsert?: { estado: string; error?: string };
}

async function abrirApp(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page).toHaveURL(/\/inventario$/);
  await expect(page.locator('app-inventario [data-testid="fab-principal"]')).toBeVisible();
  // Scratch table that no app code touches
  await page.evaluate(async () => {
    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: Run };
    await jeep.run({
      database: 'gestor_resmas',
      statement: 'CREATE TABLE IF NOT EXISTS verif_b4e2 (x INTEGER);',
      values: [],
    });
  });
}

/** Saves the current `run` of jeep-sqlite and `__runOriginalJeep` under `nombre`. */
async function guardarReferencias(page: Page, nombre: string): Promise<void> {
  await page.evaluate((n) => {
    const w = window as unknown as Ventana;
    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: Run };
    w.__vRefs ??= {};
    w.__vRefs[`${n}.run`] = jeep.run;
    w.__vRefs[`${n}.orig`] = w.__runOriginalJeep;
  }, nombre);
}

/** Starts a statement through the current `run` without awaiting it. */
async function lanzarSentencia(page: Page, sql: string): Promise<void> {
  await page.evaluate((s) => {
    const w = window as unknown as Ventana;
    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: Run };
    w.__vInsert = { estado: 'pendiente' };
    jeep
      .run({ database: 'gestor_resmas', statement: s, values: [], transaction: true })
      .then(() => {
        w.__vInsert = { estado: 'resuelta' };
      })
      .catch((e: unknown) => {
        w.__vInsert = { estado: 'rechazada', error: String(e instanceof Error ? e.message : e) };
      });
  }, sql);
}

const estadoSentencia = (page: Page): Promise<{ estado: string; error?: string } | undefined> =>
  page.evaluate(() => (window as unknown as Ventana).__vInsert);

test.describe('Verificador B4E.2 — retenerEscrituraSqlite no apila sustituciones', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('tras fallarProximoGuardadoDeCliente y dos retenciones queda una sola capa sobre el run original', async ({
    page,
  }) => {
    await abrirApp(page);
    await guardarReferencias(page, 'inicial');

    await fallarProximoGuardadoDeCliente(page);
    await guardarReferencias(page, 'falla');
    await retenerEscrituraSqlite(page, 'INSERT INTO verif_b4e2 (');
    await guardarReferencias(page, 'ret1');
    const control = await retenerEscrituraSqlite(page, 'INSERT INTO verif_b4e2 (');
    await guardarReferencias(page, 'ret2');

    const identidades = await page.evaluate(() => {
      const r = (window as unknown as Ventana).__vRefs!;
      const origActual = (window as unknown as Ventana).__runOriginalJeep;
      return {
        sinOriginalAlInicio: r['inicial.orig'] === undefined,
        origFijadoPorFalla: typeof r['falla.orig'] === 'function',
        origIgualTrasRet1: r['ret1.orig'] === r['falla.orig'],
        origIgualTrasRet2: origActual === r['falla.orig'],
        origNoEsSustFalla: origActual !== r['falla.run'],
        origNoEsSustRet1: origActual !== r['ret1.run'],
        origNoEsSustRet2: origActual !== r['ret2.run'],
        ret2DistintaDeRet1: r['ret2.run'] !== r['ret1.run'],
      };
    });
    expect(identidades).toEqual({
      sinOriginalAlInicio: true,
      origFijadoPorFalla: true,
      origIgualTrasRet1: true,
      origIgualTrasRet2: true,
      origNoEsSustFalla: true,
      origNoEsSustRet1: true,
      origNoEsSustRet2: true,
      ret2DistintaDeRet1: true,
    });

    // The failing layer of fallarProximoGuardadoDeCliente is gone: UPDATE clientes goes straight through
    await lanzarSentencia(page, 'UPDATE clientes SET nombre = nombre WHERE 0;');
    await expect.poll(() => estadoSentencia(page)).toEqual({ estado: 'resuelta' });
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 0, aplicados: 0 });

    // A held write passes once through the current substitution; the first retention's gate (never released) is not in the chain
    await lanzarSentencia(page, 'INSERT INTO verif_b4e2 (x) VALUES (1);');
    await expect.poll(() => control.obtenerIntentos()).toBe(1);
    expect(await control.obtenerAplicadas()).toBe(0);
    expect(await estadoSentencia(page)).toEqual({ estado: 'pendiente' });
    expect(await control.contarFilas('verif_b4e2')).toBe(0);

    await control.liberar();
    await expect.poll(() => estadoSentencia(page), { timeout: 5000 }).toEqual({ estado: 'resuelta' });
    expect(await control.obtenerIntentos()).toBe(1);
    expect(await control.obtenerAplicadas()).toBe(1);
    expect(await control.contarFilas('verif_b4e2')).toBe(1);

    // Second matching write after release: not held, counted once more
    await lanzarSentencia(page, 'INSERT INTO verif_b4e2 (x) VALUES (2);');
    await expect.poll(() => estadoSentencia(page), { timeout: 5000 }).toEqual({ estado: 'resuelta' });
    expect(await control.obtenerIntentos()).toBe(2);
    expect(await control.obtenerAplicadas()).toBe(2);
    expect(await control.contarFilas('verif_b4e2')).toBe(2);
  });

  test('un fallo de la escritura retenida se propaga y no cuenta como aplicada', async ({ page }) => {
    await abrirApp(page);
    const control = await retenerEscrituraSqlite(page, 'INSERT INTO tabla_inexistente_b4e2 (');
    await lanzarSentencia(page, 'INSERT INTO tabla_inexistente_b4e2 (x) VALUES (1);');
    await expect.poll(() => control.obtenerIntentos()).toBe(1);
    expect(await estadoSentencia(page)).toEqual({ estado: 'pendiente' });

    await control.liberar();
    await expect.poll(async () => (await estadoSentencia(page))?.estado).toBe('rechazada');
    expect((await estadoSentencia(page))?.error).toContain('no such table: tabla_inexistente_b4e2');
    expect(await control.obtenerIntentos()).toBe(1);
    expect(await control.obtenerAplicadas()).toBe(0);
  });
});
