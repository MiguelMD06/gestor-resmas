import { expect, test, type Locator, type Page } from '@playwright/test';

import { capturarErroresConsola } from '../../helpers/errores-consola';
import {
  contarClientesConNombre,
  contarGuardadosDeCliente,
  fallarProximoGuardadoDeCliente,
} from '../../helpers/falla-guardado-cliente';
import { esperarIndicadorQuieto } from '../../helpers/segmento';

test.use({ viewport: { width: 390, height: 844 } });

interface Medida {
  left: number;
  width: number;
  botonLeft: number;
  botonWidth: number;
}

async function medirIndicador(boton: Locator): Promise<Medida> {
  return boton.evaluate((el) => {
    const indicador = el.shadowRoot!.querySelector('[part="indicator"]')!;
    const r = indicador.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    return { left: r.left, width: r.width, botonLeft: b.left, botonWidth: b.width };
  });
}

/** Waits for every running animation in the segment to finish (no fixed timer). */
async function dejarTerminarAnimaciones(segmento: Locator): Promise<void> {
  await segmento.evaluate(async (seg) => {
    const nodos: Element[] = [seg];
    seg.querySelectorAll('*').forEach((n) => {
      nodos.push(n);
      if (n.shadowRoot) {
        n.shadowRoot.querySelectorAll('*').forEach((s) => nodos.push(s));
      }
    });
    // A cancelled animation rejects `finished`; it is over too, so every outcome counts
    await Promise.allSettled(nodos.flatMap((n) => n.getAnimations().map((a) => a.finished)));
  });
}

async function crearClienteYAbrirExpediente(page: Page, nombre: string): Promise<Locator> {
  await page.goto('/');
  await expect(page).toHaveURL(/\/inventario$/);
  await page.locator('ion-tab-bar ion-tab-button[tab="clientes"]').click();
  await expect(page).toHaveURL(/\/clientes$/);
  const clientesPage = page.locator('app-clientes');
  const modalCliente = page.locator('app-cliente-modal');
  await clientesPage.locator('[data-testid="fab-nuevo-cliente"]').click();
  await expect(modalCliente).toBeVisible();
  await modalCliente.locator('[data-testid="input-nombre"] input').fill(nombre);
  await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
  await expect(modalCliente).toHaveCount(0);
  await clientesPage.locator('[data-testid="item-cliente"]', { hasText: nombre }).click();
  await expect(page).toHaveURL(/\/clientes\/\d+$/);
  const expediente = page.locator('app-expediente');
  await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText(nombre);
  return expediente;
}

test.describe('Verificación B4C.1 — ayudantes de espera y falla real al guardar el cliente', () => {
  test('C2: esperarIndicadorQuieto deja medir la posición final, igual que tras terminar la animación (segunda opción y vuelta)', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/inventario$/);
    const seg = page.locator('app-inventario ion-segment');
    const oficio = seg.locator('[data-testid="segment-oficio"]');
    const carta = seg.locator('[data-testid="segment-carta"]');

    for (const boton of [oficio, carta, oficio]) {
      await boton.click();
      await esperarIndicadorQuieto(boton);
      const inmediata = await medirIndicador(boton);
      await dejarTerminarAnimaciones(seg);
      const final = await medirIndicador(boton);
      expect(inmediata).toEqual(final);
      expect(Math.abs(final.left - final.botonLeft)).toBeLessThanOrEqual(1);
      expect(Math.abs(final.width - final.botonWidth)).toBeLessThanOrEqual(1);
    }
  });

  test('C2: esperarIndicadorQuieto con clics repetidos y rápidos termina sobre el último botón tocado', async ({
    page,
  }) => {
    await page.goto('/');
    const seg = page.locator('app-inventario ion-segment');
    const oficio = seg.locator('[data-testid="segment-oficio"]');
    const carta = seg.locator('[data-testid="segment-carta"]');
    await oficio.click();
    await carta.click();
    await oficio.click();
    await esperarIndicadorQuieto(oficio);
    const inmediata = await medirIndicador(oficio);
    await dejarTerminarAnimaciones(seg);
    expect(await medirIndicador(oficio)).toEqual(inmediata);
    await expect(oficio).toHaveClass(/segment-button-checked/);
  });

  test('C2: esperarIndicadorQuieto falla con mensaje claro si la selección quedó en otro botón', async ({ page }) => {
    await page.goto('/');
    const seg = page.locator('app-inventario ion-segment');
    const oficio = seg.locator('[data-testid="segment-oficio"]');
    const carta = seg.locator('[data-testid="segment-carta"]');
    await oficio.click();
    // The helper reports a missing indicator as "not checked" too: rule that cause out
    expect(await carta.evaluate((el) => Boolean(el.shadowRoot?.querySelector('[part="indicator"]')))).toBe(true);
    // General message of the poll plus the exact cause, read on its "Received:" line
    // ([^\n]* skips the color codes)
    await expect(esperarIndicadorQuieto(carta)).rejects.toThrow(
      /ion-segment indicator did not settle on the tapped button[\s\S]*Received:[^\n]*"the tapped button is not the checked one"/,
    );
  });

  test('C7: tras la falla real, doble toque en Guardar aplica un solo guardado y la sustitución solo falla una vez', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const consoleErrors = capturarErroresConsola(page);
    const expediente = await crearClienteYAbrirExpediente(page, 'Beto Uno');
    const modalCliente = page.locator('app-cliente-modal');

    await expediente.locator('[data-testid="btn-editar-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    const input = modalCliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)');
    await input.fill('Beto Dos');
    await fallarProximoGuardadoDeCliente(page);
    const guardar = modalCliente.locator('[data-testid="btn-guardar-cliente"]');
    await guardar.click();

    const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
    await expect(tarjeta.locator('.app-aviso-detalle')).toHaveText('Ocurrió un error inesperado');
    await expect(tarjeta).toHaveAttribute('data-tipo-aviso', 'error');
    await expect(tarjeta.locator('.app-aviso-icono')).toHaveCount(1);
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 0 });
    expect(await contarClientesConNombre(page, 'Beto Uno')).toEqual([{ total: 1 }]);
    expect(await contarClientesConNombre(page, 'Beto Dos')).toEqual([{ total: 0 }]);

    // Double tap on retry: both taps run in the same browser turn, so the second
    // one arrives while the first save is still in progress
    await expect(input).toHaveValue('Beto Dos');
    await expect(guardar).toBeEnabled();
    await guardar.evaluate((el) => {
      (el as HTMLElement).click();
      (el as HTMLElement).click();
    });
    await expect(modalCliente).toHaveCount(0);
    await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText('Beto Dos');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 1 });
    expect(await contarClientesConNombre(page, 'Beto Dos')).toEqual([{ total: 1 }]);
    expect(await contarClientesConNombre(page, 'Beto Uno')).toEqual([{ total: 0 }]);

    // Third save without reinstalling: the replacement no longer fails
    await expediente.locator('[data-testid="btn-editar-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    await modalCliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Beto Tres');
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();
    await expect(modalCliente).toHaveCount(0);
    await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText('Beto Tres');
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 2 });
    expect(await contarClientesConNombre(page, 'Beto Tres')).toEqual([{ total: 1 }]);

    expect(consoleErrors).toEqual([]);
  });

  test('C6b: Cancelar se toca de verdad con la tarjeta de error visible, cierra el modal y no guarda el nombre nuevo', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const expediente = await crearClienteYAbrirExpediente(page, 'Cami Original');
    const modalCliente = page.locator('app-cliente-modal');

    await expediente.locator('[data-testid="btn-editar-cliente"]').click();
    await expect(modalCliente).toBeVisible();
    await modalCliente.locator('[data-testid="input-nombre"] input:not(.cloned-input)').fill('Cami Cambiada');
    await fallarProximoGuardadoDeCliente(page);
    await modalCliente.locator('[data-testid="btn-guardar-cliente"]').click();

    const tarjeta = page.locator('[data-testid="tarjeta-aviso"]');
    await expect(tarjeta.locator('.app-aviso-titulo')).toHaveText('No se pudo guardar el cliente');
    await expect(tarjeta).toBeVisible();
    // A real click (no force, no trial) while the card is on screen
    await modalCliente.locator('[data-testid="btn-cancelar"]').click({ timeout: 2000 });
    await expect(modalCliente).toHaveCount(0);
    await expect(expediente.locator('[data-testid="expediente-nombre"]')).toHaveText('Cami Original');
    expect(await contarClientesConNombre(page, 'Cami Original')).toEqual([{ total: 1 }]);
    expect(await contarClientesConNombre(page, 'Cami Cambiada')).toEqual([{ total: 0 }]);
    expect(await contarGuardadosDeCliente(page)).toEqual({ fallidos: 1, aplicados: 0 });
  });
});
