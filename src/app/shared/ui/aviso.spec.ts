import type { ToastController } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { descartarAviso, mostrarAviso, OPCIONES_AVISO } from './aviso';

describe('aviso', () => {
  beforeEach(async () => {
    await descartarAviso();
  });

  it('presents a success toast with exact options and anchor', async () => {
    const present = vi.fn().mockResolvedValue(undefined);
    const onDidDismiss = vi.fn().mockResolvedValue(undefined);
    const dismiss = vi.fn().mockResolvedValue(true);
    const create = vi.fn().mockResolvedValue({ present, onDidDismiss, dismiss });
    const toastCtrl = { create } as unknown as ToastController;

    await mostrarAviso(toastCtrl, 'Abono registrado', 'exito', 'app-tab-bar');

    expect(create).toHaveBeenCalledWith({
      message: 'Abono registrado',
      duration: 2500,
      color: 'success',
      position: 'bottom',
      positionAnchor: 'app-tab-bar',
    });
    expect(OPCIONES_AVISO.exito).toEqual({
      duration: 2500,
      color: 'success',
      position: 'bottom',
    });
    expect(present).toHaveBeenCalledTimes(1);
  });

  it('presents an error toast with top position and header anchor', async () => {
    const header = document.createElement('ion-header');
    const present = vi.fn().mockResolvedValue(undefined);
    const onDidDismiss = vi.fn().mockResolvedValue(undefined);
    const dismiss = vi.fn().mockResolvedValue(true);
    const create = vi.fn().mockResolvedValue({ present, onDidDismiss, dismiss });
    const toastCtrl = { create } as unknown as ToastController;

    await mostrarAviso(toastCtrl, 'Error de red', 'error', header);

    expect(create).toHaveBeenCalledWith({
      message: 'Error de red',
      duration: 3000,
      color: 'danger',
      position: 'top',
      positionAnchor: header,
    });
    expect(OPCIONES_AVISO.error).toEqual({
      duration: 3000,
      color: 'danger',
      position: 'top',
    });
    expect(present).toHaveBeenCalledTimes(1);
  });

  it('does not throw when ToastController.create or toast.present rejects', async () => {
    const createReject = vi.fn().mockRejectedValue(new Error('Toast create boom'));
    const toastCtrlCreateFails = { create: createReject } as unknown as ToastController;

    await expect(mostrarAviso(toastCtrlCreateFails, 'Error', 'error', null)).resolves.toBeUndefined();

    const presentReject = vi.fn().mockRejectedValue(new Error('Toast present boom'));
    const createPresentFails = vi.fn().mockResolvedValue({
      present: presentReject,
      onDidDismiss: vi.fn().mockResolvedValue(undefined),
      dismiss: vi.fn().mockResolvedValue(true),
    });
    const toastCtrlPresentFails = { create: createPresentFails } as unknown as ToastController;

    await expect(mostrarAviso(toastCtrlPresentFails, 'Error', 'error', null)).resolves.toBeUndefined();
  });

  it('dismisses the visible toast when another modal opens or descartarAviso is called', async () => {
    const dismissPrimero = vi.fn().mockResolvedValue(true);
    const create = vi.fn().mockResolvedValue({
      present: vi.fn().mockResolvedValue(undefined),
      onDidDismiss: vi.fn().mockReturnValue(new Promise(() => undefined)),
      dismiss: dismissPrimero,
    });
    const toastCtrl = { create } as unknown as ToastController;

    await mostrarAviso(toastCtrl, 'Abono registrado', 'exito', 'app-tab-bar');
    expect(dismissPrimero).not.toHaveBeenCalled();

    document.dispatchEvent(new CustomEvent('ionModalWillPresent'));
    await Promise.resolve();

    expect(dismissPrimero).toHaveBeenCalledTimes(1);
  });

  it('dismisses the previous toast when showing a new one consecutively', async () => {
    const dismissPrimero = vi.fn().mockResolvedValue(true);
    const dismissSegundo = vi.fn().mockResolvedValue(true);
    const create = vi
      .fn()
      .mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockReturnValue(new Promise(() => undefined)),
        dismiss: dismissPrimero,
      })
      .mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockReturnValue(new Promise(() => undefined)),
        dismiss: dismissSegundo,
      });
    const toastCtrl = { create } as unknown as ToastController;

    await mostrarAviso(toastCtrl, 'Abono registrado', 'exito', 'app-tab-bar');
    await mostrarAviso(toastCtrl, 'Abono registrado', 'exito', 'app-tab-bar');

    expect(dismissPrimero).toHaveBeenCalledTimes(1);
    expect(dismissSegundo).not.toHaveBeenCalled();
  });
});
