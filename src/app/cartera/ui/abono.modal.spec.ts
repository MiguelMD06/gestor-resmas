import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ModalController } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Cliente } from '../../clientes/domain/cliente';
import { fechaHora, pesos } from '../../shared/domain';
import { CLOCK } from '../../shared/infrastructure/clock/clock.token';
import { descartarAviso } from '../../shared/ui/aviso';
import { ROL_CANCELAR, ROL_GUARDADO } from '../../shared/ui/formulario';
import { MENSAJE_ERROR_GENERICO, MENSAJES_ERROR } from '../../shared/ui/mensajes-error';
import type { FacturaAbierta } from '../domain';

import { AbonoModalComponent } from './abono.modal';
import { ResumenAbonoModalComponent } from './resumen-abono.modal';

describe('AbonoModalComponent', () => {
  let fixture: ComponentFixture<AbonoModalComponent>;
  let component: AbonoModalComponent;
  let mockModalCtrl: {
    create: ReturnType<typeof vi.fn>;
    dismiss: ReturnType<typeof vi.fn>;
  };
  let mockResumenModal: {
    present: ReturnType<typeof vi.fn>;
    onDidDismiss: ReturnType<typeof vi.fn>;
  };
  let horaSimulada = '2026-11-20 12:00:00';

  const ana: Cliente = {
    idCliente: 7,
    nombre: 'Ana',
    telefono: '3001234567',
    esMostrador: false,
  };

  const f1: FacturaAbierta = {
    idVenta: 1,
    fecha: fechaHora('2026-11-01 10:00:00'),
    total: pesos(30000),
    costoBase: pesos(20000),
    pagado: pesos(0),
  };

  const f2: FacturaAbierta = {
    idVenta: 2,
    fecha: fechaHora('2026-11-10 10:00:00'),
    total: pesos(15000),
    costoBase: pesos(10000),
    pagado: pesos(5000),
  };

  function crearModal(
    facturas: readonly FacturaAbierta[] = [f1, f2],
    modoInicial?: 'CASCADA_GLOBAL' | 'FACTURA_INDIVIDUAL' | 'LIQUIDACION_TOTAL',
    idVentaInicial?: number,
  ): void {
    fixture = TestBed.createComponent(AbonoModalComponent);
    component = fixture.componentInstance;
    component.cliente = ana;
    component.facturas = facturas;
    if (modoInicial !== undefined) {
      component.modoInicial = modoInicial;
    }
    if (idVentaInicial !== undefined) {
      component.idVentaInicial = idVentaInicial;
    }
    fixture.detectChanges();
  }

  function botonRevisar(): HTMLButtonElement {
    return fixture.debugElement.query(By.css('[data-testid="btn-revisar-abono"]')).nativeElement;
  }

  beforeEach(async () => {
    horaSimulada = '2026-11-20 12:00:00';
    mockResumenModal = {
      present: vi.fn().mockResolvedValue(undefined),
      onDidDismiss: vi.fn().mockResolvedValue({ data: null, role: ROL_CANCELAR }),
    };
    mockModalCtrl = {
      create: vi.fn().mockResolvedValue(mockResumenModal),
      dismiss: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [AbonoModalComponent],
      providers: [
        { provide: CLOCK, useValue: { ahora: () => fechaHora(horaSimulada) } },
        { provide: ModalController, useValue: mockModalCtrl },
      ],
    }).compileComponents();

    crearModal();
  });

  afterEach(() => {
    descartarAviso();
  });

  it('C1: opens with default mode, shows Ana debt $ 40.000, Efectivo, clock date, help text and disabled button', () => {
    const headerText = fixture.debugElement.query(By.css('[data-testid="abono-cabecera"]')).nativeElement.textContent;
    expect(headerText).toContain('Registrar abono');
    expect(headerText).toContain('Ana');
    expect(headerText).toContain('debe $ 40.000');

    expect(component.modo()).toBe('CASCADA_GLOBAL');
    expect(component.medio()).toBe('EFECTIVO');
    expect(component.fechaSeleccionada()).toBe('2026-11-20 12:00:00');
    expect(fixture.debugElement.query(By.css('[data-testid="btn-fecha-abono"]')).nativeElement.textContent).toContain(
      'Hoy · 12:00 p. m.',
    );

    expect(fixture.debugElement.query(By.css('[data-testid="ayuda-monto"]')).nativeElement.textContent.trim()).toBe(
      'Hasta $ 40.000',
    );
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');
    expect(Boolean(botonRevisar().disabled)).toBe(true);
  });

  it('C2: A la deuda with $35.000 previews F1 pagada ($30.000) then F2 debiendo $5.000 ($5.000) and enables button', () => {
    component.monto.set(35000);
    fixture.detectChanges();

    const previewTitulo = fixture.debugElement.query(By.css('[data-testid="preview-titulo"]')).nativeElement
      .textContent;
    expect(previewTitulo).toContain('Así se aplica · de la más antigua a la más nueva');

    const filas = fixture.debugElement.queryAll(By.css('[data-testid="preview-aplicacion"]'));
    expect(filas).toHaveLength(2);
    expect(filas[0].nativeElement.textContent).toContain('Factura #1');
    expect(filas[0].nativeElement.textContent).toContain('queda pagada');
    expect(filas[0].nativeElement.textContent).toContain('$ 30.000');

    expect(filas[1].nativeElement.textContent).toContain('Factura #2');
    expect(filas[1].nativeElement.textContent).toContain('queda debiendo $ 5.000');
    expect(filas[1].nativeElement.textContent).toContain('$ 5.000');

    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono · $ 35.000');
    expect(Boolean(botonRevisar().disabled)).toBe(false);
  });

  it('C3: A la deuda limits ($40.000 valid, $40.001 exceeds debt, $0 invalid)', () => {
    component.monto.set(40000);
    fixture.detectChanges();
    const filas = fixture.debugElement.queryAll(By.css('[data-testid="preview-aplicacion"]'));
    expect(filas).toHaveLength(2);
    expect(filas[0].nativeElement.textContent).toContain('queda pagada');
    expect(filas[1].nativeElement.textContent).toContain('queda pagada');
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    component.monto.set(40001);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('[data-testid="error-monto"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.MONTO_SUPERA_DEUDA,
    );
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    component.monto.set(0);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('[data-testid="error-monto"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.MONTO_INVALIDO,
    );
    expect(Boolean(botonRevisar().disabled)).toBe(true);
  });

  it('C4: A una factura lists F1 before F2, validates selection and invoice balance, and auto-selects single invoice', () => {
    // Pass F2 before F1 to verify sorting
    crearModal([f2, f1], 'FACTURA_INDIVIDUAL');

    const opciones = fixture.debugElement.queryAll(By.css('[data-testid="opcion-factura"]'));
    expect(opciones).toHaveLength(2);
    expect(opciones[0].nativeElement.textContent).toContain('Factura #1');
    expect(opciones[0].nativeElement.textContent).toContain('$ 30.000');
    expect(opciones[1].nativeElement.textContent).toContain('Factura #2');
    expect(opciones[1].nativeElement.textContent).toContain('$ 10.000');
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    component.seleccionarFactura(2);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('[data-testid="ayuda-monto"]')).nativeElement.textContent.trim()).toBe(
      'Hasta $ 10.000',
    );

    component.monto.set(3000);
    fixture.detectChanges();
    const filas = fixture.debugElement.queryAll(By.css('[data-testid="preview-aplicacion"]'));
    expect(filas).toHaveLength(1);
    expect(filas[0].nativeElement.textContent).toContain('Factura #2');
    expect(filas[0].nativeElement.textContent).toContain('$ 3.000');
    expect(filas[0].nativeElement.textContent).toContain('queda debiendo $ 7.000');
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    component.monto.set(10001);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('[data-testid="error-monto"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.MONTO_SUPERA_SALDO_FACTURA,
    );
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    component.monto.set(10000);
    fixture.detectChanges();
    expect(
      fixture.debugElement.query(By.css('[data-testid="preview-aplicacion"]')).nativeElement.textContent,
    ).toContain('queda pagada');
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    // Single invoice auto-selected
    crearModal([f2], 'FACTURA_INDIVIDUAL');
    expect(component.idVentaSeleccionada()).toBe(2);
  });

  it('C5: Pagar todo shows readonly $ 40.000, invoice count text and enabled Revisar pago button', () => {
    crearModal([f1, f2], 'LIQUIDACION_TOTAL');

    const inputFijo = fixture.debugElement.query(By.css('[data-testid="input-monto-pagar-todo"]'))
      .nativeElement as HTMLElement & { value?: string; readonly?: boolean };
    expect(inputFijo.value).toBe('$ 40.000');
    expect(inputFijo.readonly).toBe(true);
    expect(inputFijo.getAttribute('aria-readonly')).toBe('true');
    expect(
      fixture.debugElement.query(By.css('[data-testid="ayuda-pagar-todo"]')).nativeElement.textContent.trim(),
    ).toBe('Salda las 2 facturas con saldo');
    expect(botonRevisar().textContent?.trim()).toBe('Revisar pago · $ 40.000');
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    crearModal([f1], 'LIQUIDACION_TOTAL');
    expect(
      fixture.debugElement.query(By.css('[data-testid="ayuda-pagar-todo"]')).nativeElement.textContent.trim(),
    ).toBe('Salda la factura con saldo');
  });

  it('C6: future date shows exact FECHA_FUTURA error, disables button and passes clock max to hoja-fecha', () => {
    component.monto.set(10000);
    component.onFechaSeleccionada('2026-11-20 12:01:00');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="error-fecha"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.FECHA_FUTURA,
    );
    expect(Boolean(botonRevisar().disabled)).toBe(true);
    expect(component.maxFecha()).toBe('2026-11-20 12:00:00');
  });

  it('C7: date before a paying invoice shows ABONO_ANTERIOR_A_FACTURA and clears when only older invoices receive money', () => {
    component.onFechaSeleccionada('2026-11-05 10:00:00');
    component.monto.set(35000);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="error-fecha"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.ABONO_ANTERIOR_A_FACTURA,
    );
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    component.monto.set(30000);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="error-fecha"]'))).toBeNull();
    expect(Boolean(botonRevisar().disabled)).toBe(false);
  });

  it('C8: switching modes recalculates preview, help and clears invoice-only error', () => {
    component.onModoChange({ detail: { value: 'FACTURA_INDIVIDUAL' } } as CustomEvent);
    component.seleccionarFactura(2);
    component.monto.set(15000);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('[data-testid="error-monto"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.MONTO_SUPERA_SALDO_FACTURA,
    );

    component.onModoChange({ detail: { value: 'CASCADA_GLOBAL' } } as CustomEvent);
    fixture.detectChanges();
    expect(fixture.debugElement.query(By.css('[data-testid="error-monto"]'))).toBeNull();
    expect(fixture.debugElement.query(By.css('[data-testid="ayuda-monto"]')).nativeElement.textContent.trim()).toBe(
      'Hasta $ 40.000',
    );
    expect(Boolean(botonRevisar().disabled)).toBe(false);
  });

  it('C10, C12, C14: opens summary with exact solicitud, locks parent while saving, and dismisses with ROL_GUARDADO on save', async () => {
    component.monto.set(35000);
    fixture.detectChanges();

    let resolverDismiss: (val: { data: unknown; role: string }) => void = () => undefined;
    mockResumenModal.onDidDismiss.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverDismiss = resolve;
      }),
    );

    const abrirPromesa = component.abrirResumen();
    await Promise.resolve();

    expect(mockModalCtrl.create).toHaveBeenCalledWith(
      expect.objectContaining({
        component: ResumenAbonoModalComponent,
        componentProps: expect.objectContaining({
          cliente: ana,
          solicitud: {
            modo: 'CASCADA_GLOBAL',
            idCliente: 7,
            fecha: '2026-11-20 12:00:00',
            medio: 'EFECTIVO',
            monto: 35000,
          },
          montoTotal: 35000,
          deudaAnterior: 40000,
        }),
      }),
    );

    const callArg = mockModalCtrl.create.mock.calls[0][0];
    callArg.componentProps.alCambiarGuardando(true);
    fixture.detectChanges();

    expect(component.guardando()).toBe(true);
    expect(Boolean(botonRevisar().disabled)).toBe(true);
    expect(
      Boolean(fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]')).nativeElement.disabled),
    ).toBe(true);

    // Parent cannot be cancelled while saving, and summary blocks all dismissals while saving
    await component.cancelar();
    expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();
    await expect(callArg.canDismiss(undefined, undefined)).resolves.toBe(false);
    await expect(callArg.canDismiss(null, ROL_CANCELAR)).resolves.toBe(false);
    await expect(callArg.canDismiss({ guardado: true }, ROL_GUARDADO)).resolves.toBe(false);

    callArg.componentProps.alCambiarGuardando(false);
    await expect(callArg.canDismiss(null, ROL_CANCELAR)).resolves.toBe(true);
    await expect(callArg.canDismiss({ guardado: true }, ROL_GUARDADO)).resolves.toBe(true);
    callArg.componentProps.alGuardar();
    resolverDismiss({ data: { guardado: true }, role: ROL_GUARDADO });
    await abrirPromesa;

    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ guardado: true }, ROL_GUARDADO);
  });

  it('C10 & C14: sends LIQUIDACION_TOTAL without monto, keeps data intact on Volver a editar, and cancels on Cancelar', async () => {
    crearModal([f1, f2], 'LIQUIDACION_TOTAL');
    component.onMedioChange('TRANSFERENCIA');
    component.onFechaSeleccionada('2026-11-19 08:30:00');
    fixture.detectChanges();

    await component.abrirResumen();

    const callArg = mockModalCtrl.create.mock.calls[0][0];
    expect(callArg.componentProps.solicitud).toEqual({
      modo: 'LIQUIDACION_TOTAL',
      idCliente: 7,
      fecha: '2026-11-19 08:30:00',
      medio: 'TRANSFERENCIA',
    });
    expect('monto' in callArg.componentProps.solicitud).toBe(false);

    // Volver a editar kept AbonoModal open with data intact
    expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();
    expect(component.modo()).toBe('LIQUIDACION_TOTAL');
    expect(component.medio()).toBe('TRANSFERENCIA');
    expect(component.fechaSeleccionada()).toBe('2026-11-19 08:30:00');

    await component.cancelar();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith(null, ROL_CANCELAR);
  });

  it('cancelar() without a saved payment handles a rejected dismiss and lets the user retry', async () => {
    mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed'));

    await expect(component.cancelar()).resolves.toBeUndefined();
    expect(component.cerrando()).toBe(false);

    mockModalCtrl.dismiss.mockResolvedValueOnce(true);
    await component.cancelar();
    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2);
    expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith(null, ROL_CANCELAR);
  });

  it('C10: sends FACTURA_INDIVIDUAL with idVenta and monto when opening summary', async () => {
    crearModal([f1, f2], 'FACTURA_INDIVIDUAL');
    component.seleccionarFactura(2);
    component.monto.set(3000);
    fixture.detectChanges();

    await component.abrirResumen();

    const callArg = mockModalCtrl.create.mock.calls[0][0];
    expect(callArg.componentProps.solicitud).toEqual({
      modo: 'FACTURA_INDIVIDUAL',
      idCliente: 7,
      fecha: '2026-11-20 12:00:00',
      medio: 'EFECTIVO',
      idVenta: 2,
      monto: 3000,
    });
  });

  it('C16: exposes accessible labels and aria attributes on controls', () => {
    const segmentModo = fixture.debugElement.query(By.css('[data-testid="segment-modo"]')).nativeElement as HTMLElement;
    const segmentMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]'))
      .nativeElement as HTMLElement;
    expect(segmentModo.getAttribute('aria-label')).toBeTruthy();
    expect(segmentMedio.getAttribute('aria-labelledby')).toBe('lbl-medio');
    expect(fixture.debugElement.nativeElement.textContent).toContain('Monto del abono');
    expect(fixture.debugElement.nativeElement.textContent).toContain('Medio de pago');
    expect(fixture.debugElement.nativeElement.textContent).toContain('Fecha del abono');
  });

  it('C10: selects invoice matching idVentaInicial and leaves none when not among open invoices', () => {
    crearModal([f1, f2], 'FACTURA_INDIVIDUAL', 2);

    expect(component.idVentaSeleccionada()).toBe(2);
    expect(fixture.debugElement.query(By.css('[data-testid="ayuda-monto"]')).nativeElement.textContent).toContain(
      'Hasta $ 10.000',
    );

    crearModal([f1, f2], 'FACTURA_INDIVIDUAL', 999);
    expect(component.idVentaSeleccionada()).toBeNull();
    const btnRevisar = fixture.debugElement.query(By.css('[data-testid="btn-revisar-abono"]')).nativeElement;
    expect(Boolean(btnRevisar.disabled)).toBe(true);
  });

  it('C21: disables Cancelar and blocks cancelar() while abriendoResumen is true', async () => {
    let resolverCreate: (val: unknown) => void = () => undefined;
    mockModalCtrl.create.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverCreate = resolve;
      }),
    );

    component.monto.set(5000);
    fixture.detectChanges();

    const apertura = component.abrirResumen();
    fixture.detectChanges();

    const btnCancelar = fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]')).nativeElement;
    expect(Boolean(btnCancelar.disabled)).toBe(true);

    await component.cancelar();
    expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

    resolverCreate(mockResumenModal);
    await apertura;
  });

  it('C23: shows error toast if summary create/present fails before saving, but not if dismiss fails after saving', async () => {
    // Path 1: modalCtrl.create fails before saving -> toast shown and abriendoResumen reset
    mockModalCtrl.create.mockRejectedValueOnce(new Error('Modal failed'));
    component.monto.set(5000);
    fixture.detectChanges();

    await component.abrirResumen();
    fixture.detectChanges();

    const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
    expect(tarjeta).not.toBeNull();
    expect(tarjeta?.getAttribute('role')).toBe('alert');
    expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('No se pudo abrir el resumen');
    expect(tarjeta?.querySelector('.app-aviso-detalle')?.textContent).toBe(MENSAJE_ERROR_GENERICO);
    expect(component.abriendoResumen()).toBe(false);
    expect(component.puedeRevisar()).toBe(true);

    // Path 2: summary saved (ROL_GUARDADO), then parent dismiss rejects -> no error card shown
    const tarjetaAnterior = document.querySelector('[data-testid="tarjeta-aviso"]');
    tarjetaAnterior?.parentElement?.remove();
    mockResumenModal.onDidDismiss.mockResolvedValueOnce({ data: { guardado: true }, role: ROL_GUARDADO });
    mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed'));

    await component.abrirResumen();
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
    expect(component.abriendoResumen()).toBe(false);
  });

  it('B4.4 C4-C6: after payment is saved and dismiss fails, permanently disables review and cancelar() dismisses with ROL_GUARDADO without error toast', async () => {
    component.monto.set(5000);
    fixture.detectChanges();

    mockResumenModal.onDidDismiss.mockResolvedValueOnce({ data: { guardado: true }, role: ROL_GUARDADO });
    mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed'));

    await component.abrirResumen();
    fixture.detectChanges();

    expect(component.puedeRevisar()).toBe(false);
    const btnRevisar = botonRevisar();
    expect(Boolean(btnRevisar.disabled)).toBe(true);

    mockModalCtrl.create.mockClear();
    await component.abrirResumen();
    expect(mockModalCtrl.create).not.toHaveBeenCalled();

    mockModalCtrl.dismiss.mockResolvedValueOnce(true);
    await component.cancelar();
    expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
  });

  it('R3: restores ion-modal visibility and animated when dismiss rejects in abrirResumen() or cancelar(), and keeps hidden when dismiss succeeds', async () => {
    const ionModal = document.createElement('ion-modal') as HTMLElement & { animated?: boolean };
    ionModal.animated = true;
    const hostEl = fixture.nativeElement as HTMLElement;
    document.body.appendChild(ionModal);
    ionModal.appendChild(hostEl);

    try {
      component.monto.set(5000);
      fixture.detectChanges();

      // 1. abrirResumen() with dismiss rejecting -> restores visibility & animated
      mockResumenModal.onDidDismiss.mockResolvedValueOnce({ data: { guardado: true }, role: ROL_GUARDADO });
      mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed in abrirResumen'));

      await component.abrirResumen();

      expect(ionModal.animated).toBe(true);
      expect(ionModal.style.visibility).toBe('');
      expect(ionModal.style.opacity).toBe('');
      expect(ionModal.style.pointerEvents).toBe('');

      // 2. cancelar() with abonoRegistrado() and dismiss rejecting -> restores visibility & animated
      mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss failed in cancelar'));

      await component.cancelar();

      expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
      expect(ionModal.animated).toBe(true);
      expect(ionModal.style.visibility).toBe('');
      expect(ionModal.style.opacity).toBe('');
      expect(ionModal.style.pointerEvents).toBe('');

      // 3. cancelar() with dismiss succeeding -> stays hidden
      mockModalCtrl.dismiss.mockResolvedValueOnce(true);

      await component.cancelar();

      expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
      expect(ionModal.animated).toBe(false);
      expect(ionModal.style.visibility).toBe('hidden');
      expect(ionModal.style.opacity).toBe('0');
      expect(ionModal.style.pointerEvents).toBe('none');
    } finally {
      ionModal.remove();
    }
  });

  it('B4.5 C1: keeps Revisar abono without amount and disabled in FACTURA_INDIVIDUAL when no invoice is selected', () => {
    crearModal([f1, f2], 'FACTURA_INDIVIDUAL');

    component.monto.set(40001);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    component.monto.set(5000);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');
    expect(Boolean(botonRevisar().disabled)).toBe(true);
  });

  it('B4.5 C2 & C3: updates review button text and validation error when selecting and switching invoices', () => {
    crearModal([f1, f2], 'FACTURA_INDIVIDUAL');

    component.seleccionarFactura(2);
    component.monto.set(10000);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono · $ 10.000');
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    component.monto.set(10001);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');
    expect(Boolean(botonRevisar().disabled)).toBe(true);
    expect(fixture.debugElement.query(By.css('[data-testid="error-monto"]')).nativeElement.textContent.trim()).toBe(
      MENSAJES_ERROR.MONTO_SUPERA_SALDO_FACTURA,
    );

    component.monto.set(15000);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    component.seleccionarFactura(1);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono · $ 15.000');
    expect(Boolean(botonRevisar().disabled)).toBe(false);
  });

  it('B4.5 C4: keeps existing review button texts for CASCADA_GLOBAL and LIQUIDACION_TOTAL', () => {
    component.monto.set(35000);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono · $ 35.000');

    component.monto.set(40001);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');

    component.monto.set(null);
    fixture.detectChanges();
    expect(botonRevisar().textContent?.trim()).toBe('Revisar abono');

    crearModal([f1, f2], 'LIQUIDACION_TOTAL');
    expect(botonRevisar().textContent?.trim()).toBe('Revisar pago · $ 40.000');
  });

  it('sets aria-busy="true" on Revisar abono only while abriendoResumen() is true and clears it on success or failure (C6)', async () => {
    let resolverCreate: (val: typeof mockResumenModal) => void = () => undefined;
    mockModalCtrl.create.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverCreate = resolve;
      }),
    );

    component.monto.set(5000);
    fixture.detectChanges();
    expect(botonRevisar().getAttribute('aria-busy')).toBeNull();
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    const apertura = component.abrirResumen();
    fixture.detectChanges();
    expect(botonRevisar().getAttribute('aria-busy')).toBe('true');
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    resolverCreate(mockResumenModal);
    await apertura;
    fixture.detectChanges();
    expect(botonRevisar().getAttribute('aria-busy')).toBeNull();
    expect(Boolean(botonRevisar().disabled)).toBe(false);

    // Failure path: aria-busy is cleared and button is re-enabled
    let rejectCreate: (err: unknown) => void = () => undefined;
    mockModalCtrl.create.mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        rejectCreate = reject;
      }),
    );

    const aperturaFallida = component.abrirResumen();
    fixture.detectChanges();
    expect(botonRevisar().getAttribute('aria-busy')).toBe('true');
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    rejectCreate(new Error('Modal failed'));
    await aperturaFallida;
    fixture.detectChanges();
    expect(botonRevisar().getAttribute('aria-busy')).toBeNull();
    expect(Boolean(botonRevisar().disabled)).toBe(false);
  });

  function segmentoMedio(): HTMLElement & { value?: unknown } {
    return fixture.debugElement.query(By.css('[data-testid="segment-medio"]')).nativeElement;
  }

  /** Like ion-segment: it changes its own value first and emits afterwards. */
  function elegirMedio(value: string): void {
    segmentoMedio().value = value;
    segmentoMedio().dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
  }

  function envolverEnIonModal(): HTMLElement & { animated?: boolean } {
    const ionModal = document.createElement('ion-modal') as HTMLElement & { animated?: boolean };
    ionModal.animated = true;
    const host = fixture.nativeElement as HTMLElement;
    host.parentNode?.insertBefore(ionModal, host);
    ionModal.appendChild(host);
    return ionModal;
  }

  it('R3: restores parent ion-modal when the summary saved but its onDidDismiss rejects, shows Abono registrado and Cerrar, keeps Revisar disabled, and cancelar() retries closing', async () => {
    const ionModal = envolverEnIonModal();
    component.monto.set(35000);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();
    const btnCancelarInicial = fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]'))
      .nativeElement as HTMLButtonElement;
    expect(btnCancelarInicial.textContent?.trim()).toBe('Cancelar');

    let rechazarDismiss: (motivo: Error) => void = () => undefined;
    mockResumenModal.onDidDismiss.mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        rechazarDismiss = reject;
      }),
    );

    const abrirPromesa = component.abrirResumen();
    await Promise.resolve();
    mockModalCtrl.create.mock.calls[0][0].componentProps.alGuardar();
    expect(ionModal.style.visibility).toBe('hidden');

    rechazarDismiss(new Error('onDidDismiss failed'));
    await abrirPromesa;
    fixture.detectChanges();

    expect(ionModal.animated).toBe(true);
    expect(ionModal.style.visibility).toBe('');
    expect(ionModal.style.opacity).toBe('');
    expect(ionModal.style.pointerEvents).toBe('');
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();

    const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'));
    expect(nota).not.toBeNull();
    expect(nota.nativeElement.getAttribute('role')).toBe('status');
    expect(nota.nativeElement.textContent.trim()).toBe('Abono registrado');
    expect(btnCancelarInicial.textContent?.trim()).toBe('Cerrar');
    expect(Boolean(btnCancelarInicial.disabled)).toBe(false);
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    mockModalCtrl.dismiss.mockResolvedValueOnce(true);
    await component.cancelar();
    expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
  });

  it('B4B.6 Q2: locks all controls in all three modes (first, second, last invoice), blocks handlers, closes date picker on alGuardar, guards cancelar() double-tap, enforces canDismiss, and restores on dismiss false', async () => {
    const f3: FacturaAbierta = {
      idVenta: 3,
      fecha: fechaHora('2026-11-15 10:00:00'),
      total: pesos(20000),
      costoBase: pesos(12000),
      pagado: pesos(0),
    };
    crearModal([f1, f2, f3]);
    const ionModal = envolverEnIonModal() as HTMLElement & {
      animated?: boolean;
      canDismiss?: (data?: unknown, role?: string) => Promise<boolean>;
    };
    component.ngOnInit();

    // Without abonoRegistrado: no note, "Cancelar", controls enabled, canDismiss allows ROL_CANCELAR
    expect(fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();
    const btnCancelar = fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]'))
      .nativeElement as HTMLButtonElement;
    expect(btnCancelar.textContent?.trim()).toBe('Cancelar');
    expect(await ionModal.canDismiss?.(null, ROL_CANCELAR)).toBe(true);

    // Open date picker and set amount before saving
    component.abrirSelectorFecha();
    expect(component.selectorFechaAbierto()).toBe(true);
    component.monto.set(10000);
    fixture.detectChanges();

    // Summary saves but parent dismiss resolves false -> restores modal
    mockModalCtrl.dismiss.mockResolvedValueOnce(false);
    mockResumenModal.onDidDismiss.mockResolvedValueOnce({ data: { guardado: true }, role: ROL_GUARDADO });

    const abrirPromesa = component.abrirResumen();
    await Promise.resolve();
    const props = mockModalCtrl.create.mock.calls[0][0].componentProps;
    props.alGuardar();
    expect(component.selectorFechaAbierto()).toBe(false);
    await abrirPromesa;
    fixture.detectChanges();

    expect(ionModal.style.visibility).toBe('');
    expect(component.abonoRegistrado()).toBe(true);
    expect(component.formularioBloqueado()).toBe(true);
    expect(btnCancelar.textContent?.trim()).toBe('Cerrar');

    const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'));
    expect(nota).not.toBeNull();
    expect(nota.nativeElement.getAttribute('role')).toBe('status');
    expect(nota.nativeElement.textContent.trim()).toBe('Abono registrado');

    // canDismiss rejects ROL_CANCELAR and accepts ROL_GUARDADO when abonoRegistrado is true
    expect(await ionModal.canDismiss?.(null, ROL_CANCELAR)).toBe(false);
    expect(await ionModal.canDismiss?.({ guardado: true }, ROL_GUARDADO)).toBe(true);

    // Handlers have no effect when formularioBloqueado is true
    component.onModoChange(new CustomEvent('ionChange', { detail: { value: 'FACTURA_INDIVIDUAL' } }));
    expect(component.modo()).toBe('CASCADA_GLOBAL');
    component.seleccionarFactura(f2.idVenta);
    expect(component.idVentaSeleccionada()).toBeNull();
    elegirMedio('TRANSFERENCIA');
    expect(component.medio()).toBe('EFECTIVO');
    expect(segmentoMedio().value).toBe('EFECTIVO');
    component.abrirSelectorFecha();
    expect(component.selectorFechaAbierto()).toBe(false);
    const fechaPrevia = component.fechaSeleccionada();
    component.onFechaSeleccionada('2026-11-19T10:00:00');
    expect(component.fechaSeleccionada()).toBe(fechaPrevia);

    // Check locked controls in CASCADA_GLOBAL
    const segModo = fixture.debugElement.query(By.css('[data-testid="segment-modo"]')).nativeElement;
    const segMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]')).nativeElement;
    const btnFecha = fixture.debugElement.query(By.css('[data-testid="btn-fecha-abono"]'))
      .nativeElement as HTMLButtonElement;
    const campoPesos = fixture.debugElement.query(By.css('[data-testid="input-monto-abono"]')).componentInstance;
    expect(Boolean(segModo.disabled)).toBe(true);
    expect(segModo.getAttribute('aria-disabled')).toBe('true');
    expect(Boolean(segMedio.disabled)).toBe(true);
    expect(segMedio.getAttribute('aria-disabled')).toBe('true');
    expect(Boolean(btnFecha.disabled)).toBe(true);
    expect(btnFecha.getAttribute('aria-disabled')).toBe('true');
    expect(campoPesos.disabled()).toBe(true);
    expect(Boolean(botonRevisar().disabled)).toBe(true);

    // Check locked controls in FACTURA_INDIVIDUAL (first, second, and last radio)
    component.modo.set('FACTURA_INDIVIDUAL');
    fixture.detectChanges();
    const fieldset = fixture.debugElement.query(By.css('fieldset.grupo-facturas')).nativeElement as HTMLFieldSetElement;
    expect(fieldset.disabled).toBe(true);
    expect(fieldset.getAttribute('aria-disabled')).toBe('true');
    const radios = fixture.debugElement.queryAll(By.css('fieldset.grupo-facturas input[type="radio"]'));
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      expect(Boolean(radio.nativeElement.disabled)).toBe(true);
      expect(radio.nativeElement.getAttribute('aria-disabled')).toBe('true');
    }

    // Check locked controls in LIQUIDACION_TOTAL
    component.modo.set('LIQUIDACION_TOTAL');
    fixture.detectChanges();
    const inputPagarTodo = fixture.debugElement.query(By.css('[data-testid="input-monto-pagar-todo"]')).nativeElement;
    expect(Boolean(inputPagarTodo.disabled)).toBe(true);

    // Double-tap cancelar(): single dismiss, disabled + aria-busy while closing, restores if dismiss returns false
    let resolverCierre!: (val: boolean) => void;
    mockModalCtrl.dismiss.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverCierre = resolve;
      }),
    );

    const c1 = component.cancelar();
    const c2 = component.cancelar();
    fixture.detectChanges();

    expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2);
    expect(Boolean(btnCancelar.disabled)).toBe(true);
    expect(btnCancelar.getAttribute('aria-busy')).toBe('true');

    resolverCierre(false);
    await Promise.all([c1, c2]);
    fixture.detectChanges();

    expect(ionModal.style.visibility).toBe('');
    expect(Boolean(btnCancelar.disabled)).toBe(false);
    expect(btnCancelar.getAttribute('aria-busy')).toBeNull();

    // Successful close keeps modal hidden (does not restore)
    mockModalCtrl.dismiss.mockResolvedValueOnce(true);
    await component.cancelar();
    expect(ionModal.style.visibility).toBe('hidden');
  });

  it('B4B.4: hides parent ion-modal immediately when summary saves and dismisses without animation with ROL_GUARDADO', async () => {
    const ionModal = envolverEnIonModal();
    component.monto.set(35000);
    fixture.detectChanges();

    let resolverDismiss: (val: { data: unknown; role: string }) => void = () => undefined;
    mockResumenModal.onDidDismiss.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverDismiss = resolve;
      }),
    );

    const abrirPromesa = component.abrirResumen();
    await Promise.resolve();

    expect(ionModal.style.visibility).not.toBe('hidden');
    expect(ionModal.style.opacity).not.toBe('0');
    expect(ionModal.animated).toBe(true);

    const callArg = mockModalCtrl.create.mock.calls[0][0];
    callArg.componentProps.alGuardar();

    // Before summary finishes dismissing, parent ion-modal is already hidden and non-animated
    expect(ionModal.style.visibility).toBe('hidden');
    expect(ionModal.style.opacity).toBe('0');
    expect(ionModal.animated).toBe(false);
    expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

    resolverDismiss({ data: { guardado: true }, role: ROL_GUARDADO });
    await abrirPromesa;

    expect(ionModal.animated).toBe(false);
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ guardado: true }, ROL_GUARDADO);
  });

  it('B4B.4: keeps parent ion-modal visible and animated on save error, Volver a editar, and Cancelar', async () => {
    const ionModal = envolverEnIonModal();
    component.monto.set(35000);
    fixture.detectChanges();

    let resolverDismiss: (val: { data: unknown; role: string }) => void = () => undefined;
    mockResumenModal.onDidDismiss.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverDismiss = resolve;
      }),
    );

    const abrirPromesa = component.abrirResumen();
    await Promise.resolve();

    const callArg = mockModalCtrl.create.mock.calls[0][0];
    // Simulate save attempt that fails (alCambiarGuardando true -> false without alGuardar)
    callArg.componentProps.alCambiarGuardando(true);
    callArg.componentProps.alCambiarGuardando(false);

    expect(ionModal.style.visibility).not.toBe('hidden');
    expect(ionModal.style.opacity).not.toBe('0');
    expect(ionModal.animated).toBe(true);

    // User taps Volver a editar
    resolverDismiss({ data: null, role: ROL_CANCELAR });
    await abrirPromesa;

    expect(ionModal.style.visibility).not.toBe('hidden');
    expect(ionModal.style.opacity).not.toBe('0');
    expect(ionModal.animated).toBe(true);
    expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

    // User taps Cancelar
    await component.cancelar();

    expect(ionModal.style.visibility).not.toBe('hidden');
    expect(ionModal.style.opacity).not.toBe('0');
    expect(ionModal.animated).toBe(true);
    expect(mockModalCtrl.dismiss).toHaveBeenCalledWith(null, ROL_CANCELAR);
  });

  it('shows the method it holds when ion-segment changes just before the view locks', () => {
    component.guardando.set(true);
    // The view has not refreshed: the selector is still enabled
    elegirMedio('TRANSFERENCIA');
    fixture.detectChanges();

    expect(segmentoMedio().value).toBe('TRANSFERENCIA');
    expect(component.medio()).toBe('TRANSFERENCIA');
  });

  it('sends the last payment method chosen in the selector, named after its visible label', async () => {
    const segmento = segmentoMedio();
    const etiqueta = document.getElementById(segmento.getAttribute('aria-labelledby') ?? '');
    expect(etiqueta?.textContent?.trim()).toBe('Medio de pago');

    component.monto.set(35000);
    for (const value of ['TRANSFERENCIA', 'EFECTIVO', 'TRANSFERENCIA']) {
      elegirMedio(value);
      fixture.detectChanges();
      expect(component.medio()).toBe(value);
    }
    await component.abrirResumen();

    expect(mockModalCtrl.create).toHaveBeenCalledTimes(1);
    expect(mockModalCtrl.create.mock.calls[0][0].componentProps.solicitud.medio).toBe('TRANSFERENCIA');
  });

  const f3: FacturaAbierta = {
    idVenta: 3,
    fecha: fechaHora('2026-11-15 10:00:00'),
    total: pesos(20000),
    costoBase: pesos(12000),
    pagado: pesos(0),
  };

  const f4: FacturaAbierta = {
    idVenta: 4,
    fecha: fechaHora('2026-11-16 10:00:00'),
    total: pesos(8000),
    costoBase: pesos(5000),
    pagado: pesos(0),
  };

  function elemento(selector: string): HTMLElement & { value?: unknown; disabled?: boolean } {
    return fixture.debugElement.query(By.css(selector)).nativeElement;
  }

  function radiosFactura(): HTMLInputElement[] {
    return fixture.debugElement
      .queryAll(By.css('[data-testid="opcion-factura"] input'))
      .map((radio) => radio.nativeElement as HTMLInputElement);
  }

  /** Like ion-segment: it changes its own value first and emits afterwards. */
  function elegirModo(value: string): void {
    const segmento = elemento('[data-testid="segment-modo"]');
    segmento.value = value;
    segmento.dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
  }

  /** Disabled state, read from the DOM, of every field shown in the current mode. */
  function camposDeshabilitados(): Record<string, boolean> {
    const campos: Record<string, boolean> = {
      modo: Boolean(elemento('[data-testid="segment-modo"]').disabled),
      medio: Boolean(elemento('[data-testid="segment-medio"]').disabled),
      fecha: Boolean(elemento('[data-testid="btn-fecha-abono"]').disabled),
    };
    if (component.modo() === 'LIQUIDACION_TOTAL') {
      campos['montoFijo'] = Boolean(elemento('[data-testid="input-monto-pagar-todo"]').disabled);
    } else {
      campos['monto'] = fixture.debugElement
        .query(By.css('[data-testid="input-monto-abono"]'))
        .componentInstance.disabled();
      campos['montoInput'] = Boolean(elemento('[data-testid="input-monto-abono"] ion-input').disabled);
    }
    if (component.modo() === 'FACTURA_INDIVIDUAL') {
      campos['grupoFacturas'] = Boolean(elemento('fieldset.grupo-facturas').disabled);
      for (const [indice, radio] of radiosFactura().entries()) {
        campos[`factura${indice}`] = radio.disabled;
      }
    }
    return campos;
  }

  function esperarCampos(deshabilitados: boolean): void {
    const campos = camposDeshabilitados();
    expect(campos).toEqual(Object.fromEntries(Object.keys(campos).map((nombre) => [nombre, deshabilitados])));
  }

  /** What the form holds and what its controls show. */
  function valores(): Record<string, unknown> {
    return {
      modo: component.modo(),
      modoMostrado: elemento('[data-testid="segment-modo"]').value,
      factura: component.idVentaSeleccionada(),
      facturasMarcadas: radiosFactura().map((radio) => radio.checked),
      monto: component.monto(),
      medio: component.medio(),
      medioMostrado: segmentoMedio().value,
      fecha: component.fechaSeleccionada(),
      selectorFechaAbierto: component.selectorFechaAbierto(),
    };
  }

  /** Tries to change every field shown, the way each control reports a change. */
  function tocarCampos(): void {
    elegirModo(component.modo() === 'CASCADA_GLOBAL' ? 'LIQUIDACION_TOTAL' : 'CASCADA_GLOBAL');
    const radios = radiosFactura();
    if (radios.length > 0) {
      for (const radio of [radios[0], radios[1], radios[radios.length - 1]]) {
        radio.click();
        radio.dispatchEvent(new Event('change'));
      }
    }
    elegirMedio(component.medio() === 'EFECTIVO' ? 'TRANSFERENCIA' : 'EFECTIVO');
    elemento('[data-testid="btn-fecha-abono"]').click();
    component.onFechaSeleccionada('2026-11-18 09:00:00');
    fixture.detectChanges();
  }

  it.each([
    {
      modo: 'CASCADA_GLOBAL' as const,
      idVenta: undefined,
      monto: 35000,
      totalCampos: 5,
      montoTotal: 35000,
      lineas: [
        [1, 30000],
        [2, 5000],
      ],
    },
    {
      modo: 'FACTURA_INDIVIDUAL' as const,
      idVenta: 3,
      monto: 5000,
      totalCampos: 10,
      montoTotal: 5000,
      lineas: [[3, 5000]],
    },
    {
      modo: 'LIQUIDACION_TOTAL' as const,
      idVenta: undefined,
      monto: null,
      totalCampos: 4,
      montoTotal: 68000,
      lineas: [
        [1, 30000],
        [2, 10000],
        [3, 20000],
        [4, 8000],
      ],
    },
  ])(
    'locks every field while the summary opens and while it is open in $modo, and unlocks them on Volver a editar',
    async ({ modo, idVenta, monto, totalCampos, montoTotal, lineas }) => {
      crearModal([f1, f2, f3, f4], modo, idVenta);
      component.monto.set(monto);
      component.onMedioChange('TRANSFERENCIA');
      component.onFechaSeleccionada('2026-11-19 08:30:00');
      fixture.detectChanges();
      expect(Object.keys(camposDeshabilitados())).toHaveLength(totalCampos);
      esperarCampos(false);
      const antes = valores();

      let resolverCreate: (val: typeof mockResumenModal) => void = () => undefined;
      mockModalCtrl.create.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverCreate = resolve;
        }),
      );
      let resolverDismiss: (val: { data: unknown; role: string }) => void = () => undefined;
      mockResumenModal.onDidDismiss.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverDismiss = resolve;
        }),
      );

      // The summary is still being created
      const apertura = component.abrirResumen();
      fixture.detectChanges();
      esperarCampos(true);
      tocarCampos();
      expect(valores()).toEqual(antes);

      // The summary is open
      resolverCreate(mockResumenModal);
      await vi.waitFor(() => expect(mockResumenModal.onDidDismiss).toHaveBeenCalled());
      fixture.detectChanges();
      esperarCampos(true);
      tocarCampos();
      expect(valores()).toEqual(antes);

      const props = mockModalCtrl.create.mock.calls[0][0].componentProps;
      expect(props.solicitud).toEqual({
        modo,
        idCliente: 7,
        fecha: '2026-11-19 08:30:00',
        medio: 'TRANSFERENCIA',
        ...(monto === null ? {} : { monto }),
        ...(idVenta === undefined ? {} : { idVenta }),
      });
      expect(props.montoTotal).toBe(montoTotal);
      expect(props.deudaAnterior).toBe(68000);
      expect(props.lineas.map((linea: { idVenta: number; monto: number }) => [linea.idVenta, linea.monto])).toEqual(
        lineas,
      );

      resolverDismiss({ data: null, role: ROL_CANCELAR });
      await apertura;
      fixture.detectChanges();
      esperarCampos(false);
      expect(valores()).toEqual(antes);
    },
  );

  it('ignores a date picked in a date selector that was already open when the summary started opening', async () => {
    let resolverCreate: (val: typeof mockResumenModal) => void = () => undefined;
    mockModalCtrl.create.mockReturnValueOnce(
      new Promise((resolve) => {
        resolverCreate = resolve;
      }),
    );
    component.monto.set(5000);
    component.abrirSelectorFecha();
    fixture.detectChanges();
    expect(component.selectorFechaAbierto()).toBe(true);

    const apertura = component.abrirResumen();
    component.onFechaSeleccionada('2026-11-19 08:30:00');

    expect(component.fechaSeleccionada()).toBe('2026-11-20 12:00:00');

    resolverCreate(mockResumenModal);
    await apertura;
  });

  it('sends the value changed between two summaries after Volver a editar', async () => {
    component.monto.set(35000);
    fixture.detectChanges();

    await component.abrirResumen();
    fixture.detectChanges();
    esperarCampos(false);

    elegirMedio('TRANSFERENCIA');
    fixture.detectChanges();

    await component.abrirResumen();
    fixture.detectChanges();
    esperarCampos(false);

    expect(mockModalCtrl.create).toHaveBeenCalledTimes(2);
    expect(mockModalCtrl.create.mock.calls[0][0].componentProps.solicitud.medio).toBe('EFECTIVO');
    expect(mockModalCtrl.create.mock.calls[1][0].componentProps.solicitud.medio).toBe('TRANSFERENCIA');
  });

  it.each(['create', 'present'] as const)(
    'unlocks every field with its previous value, ready to change, when %s of the summary fails',
    async (paso) => {
      crearModal([f1, f2, f3, f4], 'FACTURA_INDIVIDUAL', 3);
      component.monto.set(5000);
      fixture.detectChanges();
      const antes = valores();

      let rechazar: (motivo: Error) => void = () => undefined;
      const pendiente = new Promise((_resolve, reject) => {
        rechazar = reject;
      });
      const espia = paso === 'create' ? mockModalCtrl.create : mockResumenModal.present;
      espia.mockReturnValueOnce(pendiente);

      const apertura = component.abrirResumen();
      fixture.detectChanges();
      esperarCampos(true);

      rechazar(new Error('Modal failed'));
      await apertura;
      fixture.detectChanges();
      esperarCampos(false);
      expect(valores()).toEqual(antes);

      radiosFactura()[0].click();
      elegirMedio('TRANSFERENCIA');
      component.onFechaSeleccionada('2026-11-18 09:00:00');
      fixture.detectChanges();
      expect(component.idVentaSeleccionada()).toBe(1);
      expect(component.medio()).toBe('TRANSFERENCIA');
      expect(component.fechaSeleccionada()).toBe('2026-11-18 09:00:00');
      elegirModo('LIQUIDACION_TOTAL');
      expect(component.modo()).toBe('LIQUIDACION_TOTAL');
    },
  );

  it('puts the mode segment back on the saved mode when it changes just before the view locks', () => {
    component.abriendoResumen.set(true);
    // The view has not refreshed: the segment is still enabled
    elegirModo('LIQUIDACION_TOTAL');

    expect(component.modo()).toBe('CASCADA_GLOBAL');
    expect(elemento('[data-testid="segment-modo"]').value).toBe('CASCADA_GLOBAL');

    // An event without target is also ignored
    component.onModoChange({ detail: { value: 'FACTURA_INDIVIDUAL' } } as CustomEvent);
    expect(component.modo()).toBe('CASCADA_GLOBAL');

    // Unlocked, the segment keeps the chosen mode
    component.abriendoResumen.set(false);
    fixture.detectChanges();
    elegirModo('LIQUIDACION_TOTAL');
    fixture.detectChanges();

    expect(component.modo()).toBe('LIQUIDACION_TOTAL');
    expect(elemento('[data-testid="segment-modo"]').value).toBe('LIQUIDACION_TOTAL');
  });
});
