import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ModalController } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Cliente } from '../../clientes/domain/cliente';
import { fechaHora, pesos, ReglaNegocioError } from '../../shared/domain';
import { descartarAviso } from '../../shared/ui/aviso';
import { ROL_CANCELAR, ROL_GUARDADO } from '../../shared/ui/formulario';
import { MENSAJES_ERROR } from '../../shared/ui/mensajes-error';
import { RegistrarVenta } from '../application/registrar-venta';
import type { PagoVenta } from '../domain/venta';

import { ResumenVentaModalComponent, ROL_ERROR } from './resumen-venta.modal';

describe('ResumenVentaModalComponent', () => {
  let fixture: ComponentFixture<ResumenVentaModalComponent>;
  let component: ResumenVentaModalComponent;
  let mockRegistrarVenta: { registrar: ReturnType<typeof vi.fn> };
  let mockModalCtrl: { dismiss: ReturnType<typeof vi.fn> };

  const ana: Cliente = {
    idCliente: 2,
    nombre: 'Ana María Pérez',
    telefono: '3001234567',
    esMostrador: false,
  };

  beforeEach(async () => {
    descartarAviso();
    mockRegistrarVenta = {
      registrar: vi.fn().mockResolvedValue({ idVenta: 99 }),
    };
    mockModalCtrl = {
      dismiss: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [ResumenVentaModalComponent],
      providers: [
        { provide: RegistrarVenta, useValue: mockRegistrarVenta },
        { provide: ModalController, useValue: mockModalCtrl },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResumenVentaModalComponent);
    component = fixture.componentInstance;
    component.cliente = ana;
    component.lineas = [
      {
        idLote: 10,
        tipoPapel: 'CARTA',
        cantidad: 5,
        precioUnitario: pesos(15000),
        subtotalVenta: pesos(75000),
      },
    ];
    component.totalVenta = pesos(75000);
    component.pago = { modalidad: 'CONTADO', medio: 'EFECTIVO' };
    component.fecha = fechaHora('2026-11-15 14:30:00');
    fixture.detectChanges();
  });

  it('displays exact summary texts for E19 and Volver a editar dismisses without calling registrar', async () => {
    expect(fixture.debugElement.query(By.css('[data-testid="resumen-cliente"]')).nativeElement.textContent).toContain(
      'Ana María Pérez',
    );
    expect(fixture.debugElement.query(By.css('[data-testid="resumen-linea"]')).nativeElement.textContent.trim()).toBe(
      '5 × Carta a $ 15.000 = $ 75.000',
    );
    expect(fixture.debugElement.query(By.css('[data-testid="resumen-total"]')).nativeElement.textContent.trim()).toBe(
      'Total: $ 75.000',
    );
    expect(fixture.debugElement.query(By.css('[data-testid="resumen-pago"]')).nativeElement.textContent.trim()).toBe(
      'Contado · Efectivo',
    );

    const btnVolver = fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]'));
    btnVolver.triggerEventHandler('click', null);
    await Promise.resolve();

    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith(null, ROL_CANCELAR);
    expect(mockRegistrarVenta.registrar).not.toHaveBeenCalled();
  });

  afterEach(() => {
    descartarAviso();
  });

  it('prevents double submission on Aceptar, disables buttons while saving, and shows exact error toast on failure (E17)', async () => {
    let rechazar: (err: unknown) => void = () => undefined;
    mockRegistrarVenta.registrar.mockReturnValueOnce(
      new Promise<{ idVenta: number }>((_resolve, reject) => {
        rechazar = reject;
      }),
    );

    const p1 = component.aceptar();
    const p2 = component.aceptar();
    fixture.detectChanges();

    expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(1);
    expect(component.guardando()).toBe(true);
    expect(
      Boolean(fixture.debugElement.query(By.css('[data-testid="btn-aceptar-venta"]')).nativeElement.disabled),
    ).toBe(true);
    expect(
      Boolean(fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]')).nativeElement.disabled),
    ).toBe(true);
    expect(fixture.debugElement.query(By.css('[data-testid="indicador-guardando"]'))).toBeTruthy();

    // Volver a editar does nothing while saving
    await component.volverAEditar();
    expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

    // Fail the request
    rechazar(new ReglaNegocioError('STOCK_INSUFICIENTE', 'Not enough stock'));
    await Promise.all([p1, p2]);
    fixture.detectChanges();

    expect(component.guardando()).toBe(false);
    const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
    expect(tarjeta).not.toBeNull();
    expect(tarjeta?.getAttribute('role')).toBe('alert');
    expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('No se pudo registrar la venta');
    expect(tarjeta?.querySelector('.app-aviso-detalle')?.textContent).toBe(MENSAJES_ERROR.STOCK_INSUFICIENTE);
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ error: true }, ROL_ERROR);
    expect(ROL_ERROR).not.toBe(ROL_CANCELAR);
    expect(
      Boolean(fixture.debugElement.query(By.css('[data-testid="btn-aceptar-venta"]')).nativeElement.disabled),
    ).toBe(false);
  });

  it('dismisses with ROL_GUARDADO on success without showing confirmation inside the modal', async () => {
    await component.aceptar();
    fixture.detectChanges();

    expect(mockRegistrarVenta.registrar).toHaveBeenCalledWith({
      idCliente: ana.idCliente,
      fecha: '2026-11-15 14:30:00',
      lineas: [{ idLote: 10, cantidad: 5, precioUnitario: 15000 }],
      pago: { modalidad: 'CONTADO', medio: 'EFECTIVO' },
    });
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
    expect(component.falloCierre()).toBe(false);
    expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ guardado: true }, ROL_GUARDADO);
  });

  it('notifies alCambiarGuardando(true) before saving and alCambiarGuardando(false) in finally (V2)', async () => {
    let resolver: (val: { idVenta: number }) => void = () => undefined;
    mockRegistrarVenta.registrar.mockReturnValueOnce(
      new Promise((resolve) => {
        resolver = resolve;
      }),
    );

    const alCambiarGuardando = vi.fn();
    component.alCambiarGuardando = alCambiarGuardando;

    const p = component.aceptar();
    expect(alCambiarGuardando).toHaveBeenCalledTimes(1);
    expect(alCambiarGuardando).toHaveBeenLastCalledWith(true);

    resolver({ idVenta: 99 });
    await p;

    expect(alCambiarGuardando).toHaveBeenCalledTimes(2);
    expect(alCambiarGuardando).toHaveBeenLastCalledWith(false);
  });

  it('releases guardando without unhandled rejection if dismiss fails after registrar resolves (F5)', async () => {
    mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed'));

    await expect(component.aceptar()).resolves.toBeUndefined();

    expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(1);
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ guardado: true }, ROL_GUARDADO);
    expect(component.guardando()).toBe(false);
  });

  it('still dismisses with ROL_ERROR if error card fails when registrar rejects (F5)', async () => {
    mockRegistrarVenta.registrar.mockRejectedValueOnce(new ReglaNegocioError('STOCK_INSUFICIENTE', 'No stock'));
    const appendSpy = vi.spyOn(document.body, 'appendChild').mockImplementationOnce(() => {
      throw new Error('DOM failed');
    });

    await expect(component.aceptar()).resolves.toBeUndefined();

    expect(appendSpy).toHaveBeenCalledTimes(1);
    appendSpy.mockRestore();
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ error: true }, ROL_ERROR);
    expect(component.guardando()).toBe(false);
  });

  it('derives payment summary text directly from pago for Contado, Fiado and Abono inicial (F7)', () => {
    const f1 = TestBed.createComponent(ResumenVentaModalComponent);
    const c1 = f1.componentInstance;
    c1.cliente = ana;
    c1.lineas = component.lineas;
    c1.totalVenta = pesos(75000);
    c1.pago = { modalidad: 'FIADO' };
    c1.fecha = fechaHora('2026-11-15 14:30:00');
    f1.detectChanges();
    expect(f1.debugElement.query(By.css('[data-testid="resumen-pago"]')).nativeElement.textContent.trim()).toBe(
      'Fiado',
    );

    const f2 = TestBed.createComponent(ResumenVentaModalComponent);
    const c2 = f2.componentInstance;
    c2.cliente = ana;
    c2.lineas = component.lineas;
    c2.totalVenta = pesos(75000);
    c2.pago = { modalidad: 'ABONO_INICIAL', monto: 25000, medio: 'TRANSFERENCIA' };
    c2.fecha = fechaHora('2026-11-15 14:30:00');
    f2.detectChanges();
    expect(f2.debugElement.query(By.css('[data-testid="resumen-pago"]')).nativeElement.textContent.trim()).toBe(
      'Abono inicial de $ 25.000 · Transferencia',
    );
  });

  it('locks Aceptar and Volver a editar permanently, shows Venta registrada and Cerrar on dismiss reject, guards Cerrar double-tap, and retries dismiss without re-registering (H1, B4B.6)', async () => {
    expect(component.falloCierre()).toBe(false);
    expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();

    mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed'));
    const alGuardar = vi.fn();
    component.alGuardar = alGuardar;

    await component.aceptar();
    fixture.detectChanges();

    expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(1);
    expect(alGuardar).toHaveBeenCalledTimes(1);
    expect(component.falloCierre()).toBe(true);
    expect(
      Boolean(fixture.debugElement.query(By.css('[data-testid="btn-aceptar-venta"]')).nativeElement.disabled),
    ).toBe(true);
    expect(
      Boolean(fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]')).nativeElement.disabled),
    ).toBe(true);

    const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'));
    expect(nota).not.toBeNull();
    expect(nota.nativeElement.getAttribute('role')).toBe('status');
    expect(nota.nativeElement.textContent.trim()).toBe('Venta registrada');

    const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))
      .nativeElement as HTMLButtonElement;
    expect(Boolean(btnCerrar.disabled)).toBe(false);
    expect(btnCerrar.textContent?.trim()).toBe('Cerrar');

    await component.aceptar();
    await component.volverAEditar();
    expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(1);
    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);

    let rechazarSegundo!: (err: Error) => void;
    mockModalCtrl.dismiss.mockReturnValueOnce(
      new Promise((_, reject) => {
        rechazarSegundo = reject;
      }),
    );

    const p1 = component.cerrarTrasGuardar();
    const p2 = component.cerrarTrasGuardar();
    fixture.detectChanges();

    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2);
    expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
    expect(Boolean(btnCerrar.disabled)).toBe(true);
    expect(btnCerrar.getAttribute('aria-disabled')).toBe('true');
    expect(btnCerrar.getAttribute('aria-busy')).toBe('true');

    rechazarSegundo(new Error('Second dismiss failed'));
    await Promise.all([p1, p2]);
    fixture.detectChanges();

    expect(Boolean(btnCerrar.disabled)).toBe(false);
    expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
    expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

    // Retry returning false also leaves Cerrar enabled
    mockModalCtrl.dismiss.mockResolvedValueOnce(false);
    await component.cerrarTrasGuardar();
    fixture.detectChanges();
    expect(component.falloCierre()).toBe(true);
    expect(Boolean(btnCerrar.disabled)).toBe(false);

    mockModalCtrl.dismiss.mockResolvedValueOnce(true);
    await component.cerrarTrasGuardar();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(4);
    expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
    expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(1);
  });

  it('B4B.6 Q4: keeps falloCierre false and hides note and Cerrar while dismiss is pending and when it resolves true, and cerrarTrasGuardar does nothing', async () => {
    let resolverDismiss!: (val: boolean) => void;
    mockModalCtrl.dismiss.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverDismiss = resolve;
      }),
    );

    const pAceptar = component.aceptar();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    expect(component.guardado()).toBe(true);
    expect(component.falloCierre()).toBe(false);
    expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();

    await component.cerrarTrasGuardar();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);

    resolverDismiss(true);
    await pAceptar;
    fixture.detectChanges();

    expect(component.falloCierre()).toBe(false);
    expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();

    await component.cerrarTrasGuardar();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);
  });

  it('B4B.6 Q4: sets falloCierre true and shows note and Cerrar when dismiss resolves false', async () => {
    mockModalCtrl.dismiss.mockResolvedValueOnce(false);

    await component.aceptar();
    fixture.detectChanges();

    expect(component.falloCierre()).toBe(true);
    const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'));
    expect(nota).not.toBeNull();
    expect(nota.nativeElement.getAttribute('role')).toBe('status');
    expect(nota.nativeElement.textContent.trim()).toBe('Venta registrada');

    const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))
      .nativeElement as HTMLButtonElement;
    expect(Boolean(btnCerrar.disabled)).toBe(false);
    expect(btnCerrar.textContent?.trim()).toBe('Cerrar');
  });

  it('shows Queda debiendo for Fiado and Abono inicial, and hides it for Contado', () => {
    expect(fixture.debugElement.query(By.css('[data-testid="resumen-debiendo"]'))).toBeNull();

    const f1 = TestBed.createComponent(ResumenVentaModalComponent);
    const c1 = f1.componentInstance;
    c1.cliente = ana;
    c1.lineas = component.lineas;
    c1.totalVenta = pesos(75000);
    c1.pago = { modalidad: 'FIADO' };
    c1.fecha = fechaHora('2026-11-15 14:30:00');
    f1.detectChanges();
    expect(f1.debugElement.query(By.css('[data-testid="resumen-debiendo"]')).nativeElement.textContent.trim()).toBe(
      '$ 75.000',
    );

    const f2 = TestBed.createComponent(ResumenVentaModalComponent);
    const c2 = f2.componentInstance;
    c2.cliente = ana;
    c2.lineas = component.lineas;
    c2.totalVenta = pesos(75000);
    c2.pago = { modalidad: 'ABONO_INICIAL', monto: 25000, medio: 'EFECTIVO' };
    c2.fecha = fechaHora('2026-11-15 14:30:00');
    f2.detectChanges();
    expect(f2.debugElement.query(By.css('[data-testid="resumen-debiendo"]')).nativeElement.textContent.trim()).toBe(
      '$ 50.000',
    );
  });

  it('shows the payment method as a chip for Contado and Abono inicial, and no chip for Fiado', () => {
    function datoPago(pago: PagoVenta) {
      const f = TestBed.createComponent(ResumenVentaModalComponent);
      f.componentInstance.cliente = ana;
      f.componentInstance.lineas = component.lineas;
      f.componentInstance.totalVenta = pesos(75000);
      f.componentInstance.pago = pago;
      f.componentInstance.fecha = fechaHora('2026-11-15 14:30:00');
      f.detectChanges();
      return f.debugElement.query(By.css('[data-testid="resumen-pago"]'));
    }

    for (const [medio, nombre, clase] of [
      ['EFECTIVO', 'Efectivo', 'app-chip-efectivo'],
      ['TRANSFERENCIA', 'Transferencia', 'app-chip-transferencia'],
    ] as const) {
      const contado = datoPago({ modalidad: 'CONTADO', medio });
      expect(contado.nativeElement.textContent.trim()).toBe(`Contado · ${nombre}`);
      expect(contado.query(By.css('app-chip-medio')).nativeElement.classList.contains(clase)).toBe(true);

      const abono = datoPago({ modalidad: 'ABONO_INICIAL', monto: 25000, medio });
      expect(abono.nativeElement.textContent.trim()).toBe(`Abono inicial de $ 25.000 · ${nombre}`);
      expect(abono.query(By.css('app-chip-medio')).nativeElement.classList.contains(clase)).toBe(true);
    }

    const fiado = datoPago({ modalidad: 'FIADO' });
    expect(fiado.nativeElement.textContent.trim()).toBe('Fiado');
    expect(fiado.query(By.css('app-chip-medio'))).toBeNull();
  });
});
