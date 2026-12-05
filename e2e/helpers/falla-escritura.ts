import type { Page } from '@playwright/test';

type EjecutarSql = (opts: { database?: string; statement: string; values?: unknown[] }) => Promise<unknown>;

interface VentanaConFalla {
  __escriturasFallidas?: number;
  __runOriginalJeep?: EjecutarSql;
}

/**
 * Replaces `run` of the jeep-sqlite element so that the first statement containing
 * `fragmento` is rejected; the following ones reach the database. Calling it again
 * replaces the previous substitution (it never wraps it) and restarts the count.
 */
export async function fallarProximaEscritura(page: Page, fragmento: string): Promise<void> {
  await page.evaluate((texto) => {
    const win = window as unknown as VentanaConFalla;
    win.__escriturasFallidas = 0;

    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: EjecutarSql };
    // Shared with falla-guardado-cliente: saved only once per page, before the first substitution
    const origRun = (win.__runOriginalJeep ??= jeep.run.bind(jeep));
    Object.defineProperty(jeep, 'run', {
      configurable: true,
      writable: true,
      value: async (opts: { statement: string }) => {
        if (win.__escriturasFallidas === 0 && opts.statement.includes(texto)) {
          win.__escriturasFallidas = 1;
          throw new Error(`Simulated failure on ${texto}`);
        }
        return origRun(opts);
      },
    });
  }, fragmento);
}

/** How many statements were rejected since the last replacement. */
export async function contarEscriturasFallidas(page: Page): Promise<number | undefined> {
  return page.evaluate(() => (window as unknown as VentanaConFalla).__escriturasFallidas);
}

/** Runs `statement` straight on the app database, without going through the app. */
export async function escribirEnBase(page: Page, statement: string): Promise<void> {
  await page.evaluate(async (sql) => {
    const win = window as unknown as VentanaConFalla;
    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: EjecutarSql };
    const run = win.__runOriginalJeep ?? jeep.run.bind(jeep);
    await run({ database: 'gestor_resmas', statement: sql, values: [] });
  }, statement);
}
