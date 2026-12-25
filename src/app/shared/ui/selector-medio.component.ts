import { Component, input, model } from '@angular/core';
import { IonIcon, IonLabel, IonSegment, IonSegmentButton } from '@ionic/angular';

import { esMedioPago, MEDIOS_PAGO, type MedioPago } from '../domain';

import { etiquetaMedioPago, iconoMedioPago, registrarIconosMedioPago } from './medio-pago';

/**
 * Payment method selector. `medioChange` fires only when the person picks the other option:
 * never on load, when `medio` changes from code or while disabled. What is shown is always `medio`.
 */
@Component({
  selector: 'app-selector-medio',
  template: `
    <ion-segment
      #segmento
      [attr.aria-labelledby]="etiquetadoPor()"
      [value]="medio()"
      [disabled]="disabled()"
      [attr.aria-disabled]="disabled() ? 'true' : null"
      (ionChange)="onCambio($event, segmento)"
      data-testid="segment-medio"
    >
      @for (opcion of opciones; track opcion) {
        <ion-segment-button [value]="opcion" [attr.data-testid]="'medio-' + opcion.toLowerCase()">
          <div class="medio-opcion">
            <ion-icon
              [name]="iconoMedioPago(opcion)"
              [class.icono-efectivo]="opcion === 'EFECTIVO'"
              [class.icono-transferencia]="opcion === 'TRANSFERENCIA'"
              aria-hidden="true"
            ></ion-icon>
            <ion-label>{{ etiquetaMedioPago(opcion) }}</ion-label>
          </div>
        </ion-segment-button>
      }
    </ion-segment>
  `,
  styles: `
    :host {
      display: block;
    }

    .medio-opcion {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    ion-icon {
      font-size: 18px;
    }

    .icono-efectivo {
      color: var(--app-medio-efectivo);
    }

    .icono-transferencia {
      color: var(--app-medio-transferencia);
    }
  `,
  imports: [IonIcon, IonLabel, IonSegment, IonSegmentButton],
})
export class SelectorMedioComponent {
  readonly medio = model.required<MedioPago>();
  readonly disabled = input(false);
  /** Id of the visible label of the field. */
  readonly etiquetadoPor = input.required<string>();

  readonly opciones = MEDIOS_PAGO;
  readonly etiquetaMedioPago = etiquetaMedioPago;
  readonly iconoMedioPago = iconoMedioPago;

  constructor() {
    registrarIconosMedioPago();
  }

  onCambio(event: CustomEvent, segmento: IonSegment): void {
    const valor: unknown = event.detail.value;
    if (this.disabled() || !esMedioPago(valor)) {
      // ion-segment changes its value before emitting, also when disabling it ends a gesture in progress.
      // The binding does not undo it, because `medio` did not change
      segmento.value = this.medio();
      return;
    }
    // A model only emits when its value changes: tapping the chosen option again stays silent
    this.medio.set(valor);
  }
}
