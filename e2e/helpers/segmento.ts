import { expect, type Locator } from '@playwright/test';

/**
 * Waits until the indicator of `boton` (the tapped ion-segment-button) is at rest:
 * the button is the checked one, its indicator sits on it, no CSS transition is
 * running on it and two consecutive readings of position and width are equal.
 * Fails if the indicator never settles or the selection ends on another button.
 */
export async function esperarIndicadorQuieto(boton: Locator): Promise<void> {
  let lecturaPrevia = '';

  await expect
    .poll(
      async () => {
        const lectura = await boton.evaluate((el) => {
          const indicador = el.shadowRoot?.querySelector('[part="indicator"]');
          if (!indicador) {
            return { marcado: false, animando: false, desvio: -1, posicion: 'indicator not found' };
          }
          const rectBoton = el.getBoundingClientRect();
          const rect = indicador.getBoundingClientRect();
          // The text color of the button is also animated, so every transition counts.
          const animando = [el, ...Array.from(el.shadowRoot!.querySelectorAll('*'))].some((nodo) =>
            nodo.getAnimations().some((a) => a instanceof CSSTransition && a.playState !== 'finished'),
          );
          return {
            marcado: el.classList.contains('segment-button-checked'),
            animando,
            desvio: Math.max(Math.abs(rect.left - rectBoton.left), Math.abs(rect.width - rectBoton.width)),
            posicion: `left=${rect.left.toFixed(2)} width=${rect.width.toFixed(2)}`,
          };
        });

        const repetida = lectura.posicion === lecturaPrevia;
        lecturaPrevia = lectura.posicion;

        if (!lectura.marcado) {
          return 'the tapped button is not the checked one';
        }
        if (lectura.desvio < 0 || lectura.desvio > 1) {
          return `the indicator is not on the checked button (${lectura.posicion})`;
        }
        if (lectura.animando || !repetida) {
          return `the indicator is still moving (${lectura.posicion})`;
        }
        return 'settled';
      },
      { message: 'ion-segment indicator did not settle on the tapped button', timeout: 3000 },
    )
    .toBe('settled');
}
