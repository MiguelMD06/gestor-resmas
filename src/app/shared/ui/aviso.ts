import type { ToastController } from '@ionic/angular';

import { OPCIONES_AVISO, type TipoAviso } from './aviso-opciones';

export { OPCIONES_AVISO, type TipoAviso };

let avisoActivo: HTMLIonToastElement | null = null;
let secuenciaAviso = 0;
let listenerRegistrado = false;

function asegurarListenerModal(): void {
  if (listenerRegistrado || typeof document === 'undefined') {
    return;
  }
  listenerRegistrado = true;
  document.addEventListener('ionModalWillPresent', () => {
    void descartarAviso();
  });
}

export async function descartarAviso(): Promise<void> {
  secuenciaAviso++;
  const actual = avisoActivo;
  avisoActivo = null;
  if (!actual || typeof actual.dismiss !== 'function') {
    return;
  }
  try {
    await actual.dismiss();
  } catch {
    // Ignore dismiss errors (e.g., toast already dismissed)
  }
}

export async function mostrarAviso(
  toastCtrl: ToastController,
  mensaje: string,
  tipo: TipoAviso,
  ancla?: HTMLElement | string | null,
): Promise<void> {
  asegurarListenerModal();
  await descartarAviso();
  const id = secuenciaAviso;
  const config = OPCIONES_AVISO[tipo];
  try {
    const toast = await toastCtrl.create({
      message: mensaje,
      ...config,
      ...(ancla ? { positionAnchor: ancla } : {}),
    });
    if (id !== secuenciaAviso) {
      if (typeof toast.dismiss === 'function') {
        await toast.dismiss().catch(() => undefined);
      }
      return;
    }
    avisoActivo = toast;
    if (typeof toast.onDidDismiss === 'function') {
      void toast
        .onDidDismiss()
        .then(() => {
          if (avisoActivo === toast) {
            avisoActivo = null;
          }
        })
        .catch(() => undefined);
    }
    await toast.present();
  } catch {
    // Never propagate toast creation/presentation errors to callers
  }
}
