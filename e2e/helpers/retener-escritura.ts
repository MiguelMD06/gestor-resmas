import type { Page } from '@playwright/test';

type EjecutarSql = (opts: { statement: string }) => Promise<unknown>;

interface ControlInterno {
  liberar: () => void;
  intentos: () => number;
  aplicadas: () => number;
}

interface VentanaConRetencion {
  __controlEscrituraSqlite?: ControlInterno;
  __runOriginalJeep?: EjecutarSql;
}

interface ControlEscrituraSqlite {
  /** Lets the held statements reach the database. */
  liberar: () => Promise<void>;
  /** How many matching statements entered `run` since the helper was installed. */
  obtenerIntentos: () => Promise<number>;
  /** How many matching statements finished in the original `run`. */
  obtenerAplicadas: () => Promise<number>;
  /** Rows of `tabla` read straight from the database (not through the app). */
  contarFilas: (tabla: string) => Promise<number | null>;
}

/**
 * Replaces `run` of the jeep-sqlite element so that every statement containing
 * `fragmentoSql` waits until `liberar()` is called. The original `run` is saved
 * once per page in `window.__runOriginalJeep` (same key as
 * `falla-guardado-cliente.ts`) and the substitution is always built on top of
 * it, so it never wraps a previous substitution: calling it again replaces the
 * earlier one and restarts the counts.
 */
export async function retenerEscrituraSqlite(page: Page, fragmentoSql: string): Promise<ControlEscrituraSqlite> {
  await page.evaluate((fragmento) => {
    const win = window as unknown as VentanaConRetencion;
    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: EjecutarSql } | null;
    if (!jeep) {
      throw new Error('jeep-sqlite element not found');
    }
    // Saved only once per page, before the first substitution
    const origRun = (win.__runOriginalJeep ??= jeep.run.bind(jeep));

    let resolverCompuerta!: () => void;
    const compuerta = new Promise<void>((resolve) => {
      resolverCompuerta = resolve;
    });
    let intentos = 0;
    let aplicadas = 0;

    win.__controlEscrituraSqlite = {
      liberar: () => resolverCompuerta(),
      intentos: () => intentos,
      aplicadas: () => aplicadas,
    };

    Object.defineProperty(jeep, 'run', {
      configurable: true,
      writable: true,
      value: async (opts: { statement: string }) => {
        if (!opts.statement.includes(fragmento)) {
          return origRun(opts);
        }
        intentos += 1;
        await compuerta;
        const resultado = await origRun(opts);
        aplicadas += 1;
        return resultado;
      },
    });
  }, fragmentoSql);

  // Fails loudly if the page lost the control (for example, after a reload) instead of reporting 0
  const usarControl = <T>(accion: 'liberar' | 'intentos' | 'aplicadas'): Promise<T> =>
    page.evaluate((nombre) => {
      const control = (window as unknown as VentanaConRetencion).__controlEscrituraSqlite;
      if (!control) {
        throw new Error('retenerEscrituraSqlite is not installed on this page');
      }
      return control[nombre]() as T;
    }, accion);

  return {
    liberar: () => usarControl<void>('liberar'),
    obtenerIntentos: () => usarControl<number>('intentos'),
    obtenerAplicadas: () => usarControl<number>('aplicadas'),
    contarFilas: (tabla) =>
      page.evaluate(async (nombreTabla) => {
        const jeep = document.querySelector('jeep-sqlite') as unknown as {
          query: (opts: { database: string; statement: string }) => Promise<{ values?: { n: number }[] }>;
        };
        const res = await jeep.query({
          database: 'gestor_resmas',
          statement: `SELECT COUNT(*) AS n FROM ${nombreTabla};`,
        });
        return res.values?.[0]?.n ?? null;
      }, tabla),
  };
}
