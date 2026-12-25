import { addIcons } from 'ionicons';
import { cashOutline, swapHorizontalOutline } from 'ionicons/icons';

import type { MedioPago } from '../domain';

interface PresentacionMedio {
  readonly etiqueta: string;
  readonly icono: string;
}

const PRESENTACION: Readonly<Record<MedioPago, PresentacionMedio>> = {
  EFECTIVO: { etiqueta: 'Efectivo', icono: 'cash-outline' },
  TRANSFERENCIA: { etiqueta: 'Transferencia', icono: 'swap-horizontal-outline' },
};

export function etiquetaMedioPago(medio: MedioPago): string {
  return PRESENTACION[medio].etiqueta;
}

/** Name of the ionicon of `medio`; the component that shows it calls `registrarIconosMedioPago` first. */
export function iconoMedioPago(medio: MedioPago): string {
  return PRESENTACION[medio].icono;
}

export function registrarIconosMedioPago(): void {
  addIcons({ cashOutline, swapHorizontalOutline });
}
