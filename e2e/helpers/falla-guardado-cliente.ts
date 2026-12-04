import { expect, type Locator, type Page } from '@playwright/test';

const ERROR_SIMULADO_CLIENTE = 'Simulated failure on UPDATE clientes';

type EjecutarSql = (opts: { statement: string }) => Promise<unknown>;

interface VentanaConFalla {
  __guardadosCliente?: { fallidos: number; aplicados: number };
  __runOriginalJeep?: EjecutarSql;
}

/**
 * Replaces `run` of the jeep-sqlite element so that the first `UPDATE clientes`
 * is rejected; the following ones reach the database. Calling it again replaces
 * the previous substitution (it never wraps it) and restarts the count.
 */
export async function fallarProximoGuardadoDeCliente(page: Page): Promise<void> {
  await page.evaluate((mensaje) => {
    const win = window as unknown as VentanaConFalla;
    const conteo = { fallidos: 0, aplicados: 0 };
    win.__guardadosCliente = conteo;

    const jeep = document.querySelector('jeep-sqlite') as unknown as { run: EjecutarSql };
    // Saved only once per page, before the first substitution
    const origRun = (win.__runOriginalJeep ??= jeep.run.bind(jeep));
    Object.defineProperty(jeep, 'run', {
      configurable: true,
      writable: true,
      value: async (opts: { statement: string }) => {
        if (!opts.statement.includes('UPDATE clientes')) {
          return origRun(opts);
        }
        if (conteo.fallidos === 0) {
          conteo.fallidos++;
          throw new Error(mensaje);
        }
        const resultado = await origRun(opts);
        conteo.aplicados++;
        return resultado;
      },
    });
  }, ERROR_SIMULADO_CLIENTE);
}

/** How many `UPDATE clientes` were rejected and applied since the replacement. */
export async function contarGuardadosDeCliente(
  page: Page,
): Promise<{ fallidos: number; aplicados: number } | undefined> {
  return page.evaluate(() => (window as unknown as VentanaConFalla).__guardadosCliente);
}

export async function contarClientesConNombre(page: Page, nombre: string): Promise<unknown[] | undefined> {
  return page.evaluate(async (valor) => {
    const jeep = document.querySelector('jeep-sqlite') as unknown as {
      query: (opts: { database: string; statement: string; values: unknown[] }) => Promise<{ values?: unknown[] }>;
    };
    const res = await jeep.query({
      database: 'gestor_resmas',
      statement: 'SELECT COUNT(*) AS total FROM clientes WHERE nombre = ?;',
      values: [valor],
    });
    return res.values;
  }, nombre);
}

/**
 * Fails unless, while the notice card is on screen, the center of `boton` still
 * hits the button itself. Both are read in the same pass, so a card that already
 * left cannot make the check pass. A card that is transparent, hidden or leaving
 * does not count as on screen. The button is not tapped.
 */
export async function verificarTocableConTarjetaVisible(boton: Locator): Promise<void> {
  await expect
    .poll(
      () =>
        boton.evaluate((el) => {
          const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
          const r = el.getBoundingClientRect();
          const debajo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          const estilo = tarjeta ? getComputedStyle(tarjeta) : null;
          return {
            tarjetaVisible: Boolean(
              tarjeta &&
              estilo &&
              tarjeta.getBoundingClientRect().width > 0 &&
              estilo.visibility !== 'hidden' &&
              parseFloat(estilo.opacity) > 0 &&
              !tarjeta.classList.contains('app-aviso-tarjeta--saliendo'),
            ),
            tocable: el.contains(debajo),
          };
        }),
      { message: 'the button cannot be tapped while the card is visible', timeout: 1000 },
    )
    .toEqual({ tarjetaVisible: true, tocable: true });
}
