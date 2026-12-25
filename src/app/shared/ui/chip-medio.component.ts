import { Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

import type { MedioPago } from '../domain';

import { etiquetaMedioPago, iconoMedioPago, registrarIconosMedioPago } from './medio-pago';

/**
 * Payment method as a chip: icon, color and name. The host is the chip itself and its text
 * has no surrounding spaces, so it can go in the middle of a sentence.
 */
@Component({
  selector: 'app-chip-medio',
  host: {
    class: 'app-chip',
    '[class.app-chip-efectivo]': "medio() === 'EFECTIVO'",
    '[class.app-chip-transferencia]': "medio() === 'TRANSFERENCIA'",
  },
  template: `<ion-icon [name]="icono()" aria-hidden="true"></ion-icon>{{ etiqueta() }}`,
  styles: `
    :host {
      vertical-align: middle;
    }
  `,
  imports: [IonIcon],
})
export class ChipMedioComponent {
  readonly medio = input.required<MedioPago>();

  readonly etiqueta = computed(() => etiquetaMedioPago(this.medio()));
  readonly icono = computed(() => iconoMedioPago(this.medio()));

  constructor() {
    registrarIconosMedioPago();
  }
}
