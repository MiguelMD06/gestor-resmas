import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ModalController } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RegistrarAbono } from '../../app/cartera/application/registrar-abono';
import type { FacturaAbierta } from '../../app/cartera/domain';
import { AbonoModalComponent, type ModoAbono } from '../../app/cartera/ui/abono.modal';
import { type LineaResumenAbono, ResumenAbonoModalComponent } from '../../app/cartera/ui/resumen-abono.modal';
import type { Cliente } from '../../app/clientes/domain/cliente';
import { fechaHora, pesos, ReglaNegocioError } from '../../app/shared/domain';
import { CLOCK } from '../../app/shared/infrastructure/clock/clock.token';
import { descartarAviso } from '../../app/shared/ui/aviso';
import type { CampoPesosComponent } from '../../app/shared/ui/campo-pesos.component';
import { ROL_CANCELAR, ROL_GUARDADO } from '../../app/shared/ui/formulario';
import { MENSAJES_ERROR } from '../../app/shared/ui/mensajes-error';
import { RegistrarVenta } from '../../app/ventas/application/registrar-venta';
import { ResumenVentaModalComponent, ROL_ERROR } from '../../app/ventas/ui/resumen-venta.modal';

type HostIonModal = HTMLElement & {
  animated?: boolean;
  canDismiss?: (data?: unknown, role?: string) => Promise<boolean>;
};

describe('Verificacion B4B.6 — Avisos de registrado solo cuando falla el cierre (C1-C8)', () => {
  const ahoraFijo = fechaHora('2026-11-20 12:00:00');

  const clienteAna: Cliente = {
    idCliente: 7,
    nombre: 'Ana Gómez',
    telefono: '3001234567',
    esMostrador: false,
  };

  const clienteCarlos: Cliente = {
    idCliente: 19,
    nombre: 'Carlos Ruiz',
    telefono: null,
    esMostrador: false,
  };

  const clienteMostrador: Cliente = {
    idCliente: 1,
    nombre: 'Cliente de mostrador',
    telefono: null,
    esMostrador: true,
  };

  const cuatroFacturas: readonly FacturaAbierta[] = [
    {
      idVenta: 10,
      fecha: fechaHora('2026-11-01 09:00:00'),
      total: pesos(30000),
      costoBase: pesos(20000),
      pagado: pesos(0),
    },
    {
      idVenta: 20,
      fecha: fechaHora('2026-11-05 10:00:00'),
      total: pesos(25000),
      costoBase: pesos(15000),
      pagado: pesos(10000),
    },
    {
      idVenta: 30,
      fecha: fechaHora('2026-11-10 11:00:00'),
      total: pesos(18000),
      costoBase: pesos(12000),
      pagado: pesos(0),
    },
    {
      idVenta: 40,
      fecha: fechaHora('2026-11-15 14:00:00'),
      total: pesos(12000),
      costoBase: pesos(8000),
      pagado: pesos(2000),
    },
  ];

  afterEach(() => {
    descartarAviso();
  });

  describe('C1, C2 y C3: ResumenAbonoModalComponent — falloCierre y cerrarTrasGuardar', () => {
    let fixture: ComponentFixture<ResumenAbonoModalComponent>;
    let component: ResumenAbonoModalComponent;
    let mockRegistrarAbono: { registrar: ReturnType<typeof vi.fn> };
    let mockModalCtrl: { dismiss: ReturnType<typeof vi.fn> };

    const lineasMinimas: readonly LineaResumenAbono[] = [
      {
        idVenta: 10,
        monto: pesos(1),
        capital: pesos(1),
        ganancia: pesos(0),
        quedaPagada: false,
        saldoRestante: pesos(29999),
      },
    ];

    beforeEach(async () => {
      mockRegistrarAbono = {
        registrar: vi.fn().mockResolvedValue({ idAbono: 501, aplicaciones: [] }),
      };
      mockModalCtrl = {
        dismiss: vi.fn().mockResolvedValue(true),
      };

      await TestBed.configureTestingModule({
        imports: [ResumenAbonoModalComponent],
        providers: [
          { provide: CLOCK, useValue: { ahora: () => ahoraFijo } },
          { provide: RegistrarAbono, useValue: mockRegistrarAbono },
          { provide: ModalController, useValue: mockModalCtrl },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(ResumenAbonoModalComponent);
      component = fixture.componentInstance;
      component.cliente = clienteAna;
      component.solicitud = {
        modo: 'CASCADA_GLOBAL',
        idCliente: clienteAna.idCliente,
        fecha: ahoraFijo,
        medio: 'EFECTIVO',
        monto: pesos(1),
      };
      component.montoTotal = pesos(1);
      component.deudaAnterior = pesos(30000);
      component.lineas = lineasMinimas;
      fixture.detectChanges();
    });

    it('C1: aceptar() mantiene falloCierre falso y no renderiza mensaje-abono-registrado ni btn-cerrar-resumen-abono mientras registrar esta en curso, mientras dismiss esta pendiente y cuando dismiss resuelve true', async () => {
      let resolverRegistrar!: (val: { idAbono: number; aplicaciones: [] }) => void;
      mockRegistrarAbono.registrar.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverRegistrar = resolve;
        }),
      );

      let resolverDismiss!: (val: boolean) => void;
      mockModalCtrl.dismiss.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverDismiss = resolve;
        }),
      );

      const promesaAceptar = component.aceptar();
      fixture.detectChanges();

      // 1) Mientras registrar está en curso
      expect(component.guardando()).toBe(true);
      expect(component.guardado()).toBe(false);
      expect(component.falloCierre()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))).toBeNull();

      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

      // 2) registrar termina y dismiss de aceptar() queda pendiente
      resolverRegistrar({ idAbono: 501, aplicaciones: [] });
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(component.guardando()).toBe(false);
      expect(component.guardado()).toBe(true);
      expect(component.falloCierre()).toBe(false);
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))).toBeNull();

      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);

      // 3) dismiss resuelve true
      resolverDismiss(true);
      await promesaAceptar;
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))).toBeNull();

      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);
    });

    it('C2: aceptar() activa falloCierre y muestra "Abono registrado" (role="status") y Cerrar habilitado con Aceptar y Volver a editar deshabilitados cuando dismiss rechaza', async () => {
      mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Overlay destroyed'));

      await component.aceptar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'));
      expect(nota).not.toBeNull();
      expect(nota.nativeElement.getAttribute('role')).toBe('status');
      expect(nota.nativeElement.textContent.trim()).toBe('Abono registrado');

      const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))
        .nativeElement as HTMLButtonElement;
      expect(btnCerrar.textContent?.trim()).toBe('Cerrar');
      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      const btnAceptar = fixture.debugElement.query(By.css('[data-testid="btn-aceptar-abono"]'))
        .nativeElement as HTMLButtonElement;
      const btnVolver = fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]'))
        .nativeElement as HTMLButtonElement;
      expect(Boolean(btnAceptar.disabled)).toBe(true);
      expect(btnAceptar.getAttribute('aria-disabled')).toBe('true');
      expect(Boolean(btnVolver.disabled)).toBe(true);
      expect(btnVolver.getAttribute('aria-disabled')).toBe('true');

      await component.aceptar();
      await component.volverAEditar();
      expect(mockRegistrarAbono.registrar).toHaveBeenCalledTimes(1);
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(1);
    });

    it('C2: aceptar() activa falloCierre y muestra "Abono registrado" (role="status") y Cerrar habilitado con Aceptar y Volver a editar deshabilitados cuando dismiss resuelve false', async () => {
      mockModalCtrl.dismiss.mockResolvedValueOnce(false);

      await component.aceptar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'));
      expect(nota).not.toBeNull();
      expect(nota.nativeElement.getAttribute('role')).toBe('status');
      expect(nota.nativeElement.textContent.trim()).toBe('Abono registrado');

      const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))
        .nativeElement as HTMLButtonElement;
      expect(btnCerrar.textContent?.trim()).toBe('Cerrar');
      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();

      const btnAceptar = fixture.debugElement.query(By.css('[data-testid="btn-aceptar-abono"]'))
        .nativeElement as HTMLButtonElement;
      const btnVolver = fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]'))
        .nativeElement as HTMLButtonElement;
      expect(Boolean(btnAceptar.disabled)).toBe(true);
      expect(btnAceptar.getAttribute('aria-disabled')).toBe('true');
      expect(Boolean(btnVolver.disabled)).toBe(true);
      expect(btnVolver.getAttribute('aria-disabled')).toBe('true');
    });

    it('C3: cerrarTrasGuardar() no llama dismiss con falloCierre falso, bloquea toques concurrentes con aria-busy y aria-disabled, rehabilita Cerrar tras rechazo o false y registra una sola vez', async () => {
      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

      // Fallo inicial de registro no activa falloCierre; el reintento de aceptar() guarda y falla el cierre con false
      mockRegistrarAbono.registrar.mockRejectedValueOnce(new ReglaNegocioError('MONTO_SUPERA_DEUDA', 'Supera deuda'));
      await component.aceptar();
      fixture.detectChanges();
      expect(component.falloCierre()).toBe(false);
      expect(
        fixture.debugElement.query(By.css('[data-testid="error-guardar-abono"]')).nativeElement.textContent,
      ).toContain(MENSAJES_ERROR.MONTO_SUPERA_DEUDA);

      mockModalCtrl.dismiss.mockResolvedValueOnce(false);
      await component.aceptar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      expect(mockRegistrarAbono.registrar).toHaveBeenCalledTimes(2); // 1 fallido + 1 exitoso
      const llamadasRegistrarTrasGuardar = mockRegistrarAbono.registrar.mock.calls.length;

      const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))
        .nativeElement as HTMLButtonElement;

      let rechazarReintento!: (err: Error) => void;
      mockModalCtrl.dismiss.mockReturnValueOnce(
        new Promise((_resolve, reject) => {
          rechazarReintento = reject;
        }),
      );

      // Dos toques seguidos con el primero en curso -> un solo dismiss
      const toque1 = component.cerrarTrasGuardar();
      const toque2 = component.cerrarTrasGuardar();
      fixture.detectChanges();

      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2);
      expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
      expect(Boolean(btnCerrar.disabled)).toBe(true);
      expect(btnCerrar.getAttribute('aria-disabled')).toBe('true');
      expect(btnCerrar.getAttribute('aria-busy')).toBe('true');

      rechazarReintento(new Error('Segundo fallo de cierre'));
      await Promise.all([toque1, toque2]);
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      // Nuevo fallo devolviendo false -> Cerrar sigue habilitado
      mockModalCtrl.dismiss.mockResolvedValueOnce(false);
      await component.cerrarTrasGuardar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      // Finalmente resuelve true -> nunca se volvió a llamar registrar
      mockModalCtrl.dismiss.mockResolvedValueOnce(true);
      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(4);
      expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
      expect(mockRegistrarAbono.registrar).toHaveBeenCalledTimes(llamadasRegistrarTrasGuardar);
    });
  });

  describe('C4, C5, C6 y C7: AbonoModalComponent — restauracion, bloqueo en los tres modos, cancelar() y canDismiss', () => {
    let mockModalCtrl: {
      create: ReturnType<typeof vi.fn>;
      dismiss: ReturnType<typeof vi.fn>;
    };
    let mockResumenModal: {
      present: ReturnType<typeof vi.fn>;
      onDidDismiss: ReturnType<typeof vi.fn>;
    };

    beforeEach(async () => {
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
          { provide: CLOCK, useValue: { ahora: () => ahoraFijo } },
          { provide: ModalController, useValue: mockModalCtrl },
        ],
      }).compileComponents();
    });

    function montarEnIonModal(
      opciones: {
        cliente?: Cliente;
        facturas?: readonly FacturaAbierta[];
        modoInicial?: ModoAbono;
        idVentaInicial?: number;
      } = {},
    ): {
      fixture: ComponentFixture<AbonoModalComponent>;
      component: AbonoModalComponent;
      ionModal: HostIonModal;
      limpiar: () => void;
    } {
      const fixture = TestBed.createComponent(AbonoModalComponent);
      const component = fixture.componentInstance;
      component.cliente = opciones.cliente ?? clienteAna;
      component.facturas = opciones.facturas ?? cuatroFacturas;
      if (opciones.modoInicial !== undefined) {
        component.modoInicial = opciones.modoInicial;
      }
      if (opciones.idVentaInicial !== undefined) {
        component.idVentaInicial = opciones.idVentaInicial;
      }

      const ionModal = document.createElement('ion-modal') as HostIonModal;
      ionModal.animated = true;
      document.body.appendChild(ionModal);
      ionModal.appendChild(fixture.nativeElement as HTMLElement);
      fixture.detectChanges();

      return {
        fixture,
        component,
        ionModal,
        limpiar: () => {
          ionModal.remove();
          fixture.destroy();
        },
      };
    }

    function verificarEstadoRestauradoConAviso(
      fixture: ComponentFixture<AbonoModalComponent>,
      ionModal: HostIonModal,
    ): void {
      expect(ionModal.animated).toBe(true);
      expect(ionModal.style.visibility).toBe('');
      expect(ionModal.style.opacity).toBe('');
      expect(ionModal.style.pointerEvents).toBe('');

      const nota = fixture.debugElement.query(
        By.css('ion-footer.abono-footer [data-testid="mensaje-abono-registrado"]'),
      );
      expect(nota).not.toBeNull();
      expect(nota.nativeElement.getAttribute('role')).toBe('status');
      expect(nota.nativeElement.textContent.trim()).toBe('Abono registrado');

      const btnCancelar = fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]'))
        .nativeElement as HTMLButtonElement;
      expect(btnCancelar.textContent?.trim()).toBe('Cerrar');
      expect(Boolean(btnCancelar.disabled)).toBe(false);
      expect(btnCancelar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCancelar.getAttribute('aria-busy')).toBeNull();
    }

    it('C4: abrirResumen() y cancelar() muestran "Abono registrado" (role="status") y "Cerrar" en las cinco vias de restauracion con abonoRegistrado verdadero', async () => {
      // Vía 1: dismiss rechazado en abrirResumen() y Vía 4 + 5: dismiss rechazado y false en cancelar()
      const ctx1 = montarEnIonModal();
      try {
        ctx1.component.monto.set(10000);
        ctx1.fixture.detectChanges();

        mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
          present: vi.fn().mockImplementation(async () => {
            opts.componentProps.alGuardar();
          }),
          onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
        }));
        mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Fallo dismiss en abrirResumen'));

        await ctx1.component.abrirResumen();
        ctx1.fixture.detectChanges();

        expect(ctx1.component.abonoRegistrado()).toBe(true);
        verificarEstadoRestauradoConAviso(ctx1.fixture, ctx1.ionModal);

        // Vía 4: cancelar() con dismiss rechazado
        mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Fallo dismiss en cancelar'));
        await ctx1.component.cancelar();
        ctx1.fixture.detectChanges();
        verificarEstadoRestauradoConAviso(ctx1.fixture, ctx1.ionModal);

        // Vía 5: cancelar() con dismiss resuelto false
        mockModalCtrl.dismiss.mockResolvedValueOnce(false);
        await ctx1.component.cancelar();
        ctx1.fixture.detectChanges();
        verificarEstadoRestauradoConAviso(ctx1.fixture, ctx1.ionModal);
      } finally {
        ctx1.limpiar();
      }

      // Vía 2: dismiss resuelto false en abrirResumen()
      const ctx2 = montarEnIonModal();
      try {
        ctx2.component.monto.set(10000);
        ctx2.fixture.detectChanges();

        mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
          present: vi.fn().mockImplementation(async () => {
            opts.componentProps.alGuardar();
          }),
          onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
        }));
        mockModalCtrl.dismiss.mockResolvedValueOnce(false);

        await ctx2.component.abrirResumen();
        ctx2.fixture.detectChanges();

        expect(ctx2.component.abonoRegistrado()).toBe(true);
        verificarEstadoRestauradoConAviso(ctx2.fixture, ctx2.ionModal);
      } finally {
        ctx2.limpiar();
      }

      // Vía 3: onDidDismiss del resumen rechazado tras alGuardar()
      const ctx3 = montarEnIonModal();
      try {
        ctx3.component.monto.set(10000);
        ctx3.fixture.detectChanges();

        mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
          present: vi.fn().mockImplementation(async () => {
            opts.componentProps.alGuardar();
          }),
          onDidDismiss: vi.fn().mockRejectedValue(new Error('Fallo onDidDismiss tras guardar')),
        }));

        await ctx3.component.abrirResumen();
        ctx3.fixture.detectChanges();

        expect(ctx3.component.abonoRegistrado()).toBe(true);
        expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
        verificarEstadoRestauradoConAviso(ctx3.fixture, ctx3.ionModal);
      } finally {
        ctx3.limpiar();
      }
    });

    it('C5: con abonoRegistrado verdadero deshabilita controles en los tres modos (primera, segunda y ultima factura), cierra selector de fecha en alGuardar e ignora manejadores', async () => {
      async function guardarConFalloDeCierre(component: AbonoModalComponent): Promise<void> {
        component.abrirSelectorFecha();
        expect(component.selectorFechaAbierto()).toBe(true);

        mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
          present: vi.fn().mockImplementation(async () => {
            opts.componentProps.alGuardar();
            expect(component.selectorFechaAbierto()).toBe(false);
          }),
          onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
        }));
        mockModalCtrl.dismiss.mockResolvedValueOnce(false);

        await component.abrirResumen();
      }

      function verificarControlesComunesBloqueados(fixture: ComponentFixture<AbonoModalComponent>): void {
        const segModo = fixture.debugElement.query(By.css('[data-testid="segment-modo"]'))
          .nativeElement as HTMLElement & {
          disabled?: boolean;
        };
        const segMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]'))
          .nativeElement as HTMLElement & { disabled?: boolean };
        const btnFecha = fixture.debugElement.query(By.css('[data-testid="btn-fecha-abono"]'))
          .nativeElement as HTMLButtonElement;
        const contenedorFecha = btnFecha.closest('.campo-selector') as HTMLElement;
        const btnRevisar = fixture.debugElement.query(By.css('[data-testid="btn-revisar-abono"]'))
          .nativeElement as HTMLButtonElement;

        expect(Boolean(segModo.disabled)).toBe(true);
        expect(segModo.getAttribute('aria-disabled')).toBe('true');
        expect(Boolean(segMedio.disabled)).toBe(true);
        expect(segMedio.getAttribute('aria-disabled')).toBe('true');
        expect(Boolean(btnFecha.disabled)).toBe(true);
        expect(btnFecha.getAttribute('aria-disabled')).toBe('true');
        expect(contenedorFecha.classList.contains('campo-inactivo')).toBe(true);
        expect(Boolean(btnRevisar.disabled)).toBe(true);
        expect(btnRevisar.getAttribute('aria-disabled')).toBe('true');
      }

      // 1) Modo CASCADA_GLOBAL (valor límite mínimo: $ 1)
      const cascada = montarEnIonModal({ modoInicial: 'CASCADA_GLOBAL' });
      try {
        cascada.component.monto.set(1);
        cascada.fixture.detectChanges();
        await guardarConFalloDeCierre(cascada.component);
        cascada.fixture.detectChanges();

        expect(cascada.component.selectorFechaAbierto()).toBe(false);
        verificarControlesComunesBloqueados(cascada.fixture);

        const campoMontoDeuda = cascada.fixture.debugElement.query(By.css('[data-testid="input-monto-abono"]'));
        const instanciaMontoDeuda = campoMontoDeuda.componentInstance as CampoPesosComponent;
        const hostMontoDeuda = campoMontoDeuda.nativeElement as HTMLElement;
        const ionInputDeuda = hostMontoDeuda.querySelector('ion-input') as HTMLElement & { disabled?: boolean };
        expect(instanciaMontoDeuda.disabled()).toBe(true);
        expect(hostMontoDeuda.getAttribute('aria-disabled')).toBe('true');
        expect(Boolean(ionInputDeuda.disabled)).toBe(true);
        expect(ionInputDeuda.getAttribute('aria-disabled')).toBe('true');

        // Manejadores inertes
        const fechaOriginal = cascada.component.fechaSeleccionada();
        cascada.component.onModoChange(new CustomEvent('ionChange', { detail: { value: 'FACTURA_INDIVIDUAL' } }));
        cascada.component.seleccionarFactura(20);
        // El selector descarta el cambio y vuelve a mostrar el medio vigente
        const segmentoMedio = cascada.fixture.debugElement.query(By.css('[data-testid="segment-medio"]'))
          .nativeElement as HTMLElement & { value?: unknown };
        segmentoMedio.value = 'TRANSFERENCIA';
        segmentoMedio.dispatchEvent(new CustomEvent('ionChange', { detail: { value: 'TRANSFERENCIA' } }));
        cascada.component.abrirSelectorFecha();
        cascada.component.onFechaSeleccionada('2026-11-18T08:30:00');
        expect(cascada.component.modo()).toBe('CASCADA_GLOBAL');
        expect(cascada.component.idVentaSeleccionada()).toBeNull();
        expect(cascada.component.medio()).toBe('EFECTIVO');
        expect(segmentoMedio.value).toBe('EFECTIVO');
        expect(cascada.component.selectorFechaAbierto()).toBe(false);
        expect(cascada.component.fechaSeleccionada()).toBe(fechaOriginal);

        const createsPrevios = mockModalCtrl.create.mock.calls.length;
        await cascada.component.abrirResumen();
        expect(mockModalCtrl.create).toHaveBeenCalledTimes(createsPrevios);
      } finally {
        cascada.limpiar();
      }

      // 2) Modo FACTURA_INDIVIDUAL con 4 facturas (segunda factura seleccionada con su saldo exacto: $ 15.000)
      const individual = montarEnIonModal({ modoInicial: 'FACTURA_INDIVIDUAL', idVentaInicial: 20 });
      try {
        individual.component.monto.set(15000);
        individual.fixture.detectChanges();
        await guardarConFalloDeCierre(individual.component);
        individual.fixture.detectChanges();

        verificarControlesComunesBloqueados(individual.fixture);

        const fieldset = individual.fixture.debugElement.query(By.css('fieldset.grupo-facturas'))
          .nativeElement as HTMLFieldSetElement;
        expect(fieldset.disabled).toBe(true);
        expect(fieldset.getAttribute('aria-disabled')).toBe('true');

        const radios = individual.fixture.debugElement.queryAll(By.css('fieldset.grupo-facturas input[type="radio"]'));
        expect(radios).toHaveLength(4);
        const indicesCriticos = [0, 1, radios.length - 1]; // primera, segunda y última
        for (const idx of indicesCriticos) {
          const radioEl = radios[idx].nativeElement as HTMLInputElement;
          expect(radioEl.disabled).toBe(true);
          expect(radioEl.getAttribute('aria-disabled')).toBe('true');
        }

        const campoMontoFactura = individual.fixture.debugElement.query(By.css('[data-testid="input-monto-abono"]'));
        expect((campoMontoFactura.componentInstance as CampoPesosComponent).disabled()).toBe(true);
        expect((campoMontoFactura.nativeElement as HTMLElement).getAttribute('aria-disabled')).toBe('true');

        // Intentar seleccionar primera (10) o última (40) no cambia la segunda (20)
        individual.component.seleccionarFactura(10);
        individual.component.seleccionarFactura(40);
        expect(individual.component.idVentaSeleccionada()).toBe(20);
      } finally {
        individual.limpiar();
      }

      // 3) Modo LIQUIDACION_TOTAL
      const total = montarEnIonModal({ modoInicial: 'LIQUIDACION_TOTAL' });
      try {
        await guardarConFalloDeCierre(total.component);
        total.fixture.detectChanges();

        verificarControlesComunesBloqueados(total.fixture);

        const inputPagarTodo = total.fixture.debugElement.query(By.css('[data-testid="input-monto-pagar-todo"]'))
          .nativeElement as HTMLElement & { disabled?: boolean };
        expect(Boolean(inputPagarTodo.disabled)).toBe(true);
        expect(inputPagarTodo.getAttribute('aria-disabled')).toBe('true');
      } finally {
        total.limpiar();
      }
    });

    it('C6: cancelar() con abonoRegistrado verdadero envia un solo dismiss ante doble llamada, aplica aria-busy y disabled mientras cierra, no restaura visibilidad al cerrar y canDismiss filtra roles', async () => {
      const ctx = montarEnIonModal({ modoInicial: 'LIQUIDACION_TOTAL' });
      try {
        mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
          present: vi.fn().mockImplementation(async () => {
            opts.componentProps.alGuardar();
          }),
          onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
        }));
        mockModalCtrl.dismiss.mockResolvedValueOnce(false);

        await ctx.component.abrirResumen();
        ctx.fixture.detectChanges();
        expect(ctx.component.abonoRegistrado()).toBe(true);

        // canDismiss rechaza ROL_CANCELAR y otros roles, y acepta ROL_GUARDADO
        expect(await ctx.ionModal.canDismiss?.(null, ROL_CANCELAR)).toBe(false);
        expect(await ctx.ionModal.canDismiss?.(undefined, 'backdrop')).toBe(false);
        expect(await ctx.ionModal.canDismiss?.(undefined, 'gesture')).toBe(false);
        expect(await ctx.ionModal.canDismiss?.(undefined, undefined)).toBe(false);
        expect(await ctx.ionModal.canDismiss?.({ guardado: true }, ROL_GUARDADO)).toBe(true);

        let resolverCierre!: (permitido: boolean) => void;
        const promesaCierre = new Promise<boolean>((resolve) => {
          resolverCierre = resolve;
        });
        mockModalCtrl.dismiss.mockImplementationOnce(async (data: unknown, role?: string) => {
          // Simula que Ionic consulta canDismiss mientras cerrando() ya es true
          const permitidoPorHost = await ctx.ionModal.canDismiss?.(data, role);
          expect(permitidoPorHost).toBe(true);
          return promesaCierre;
        });

        const btnCerrar = ctx.fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]'))
          .nativeElement as HTMLButtonElement;

        const c1 = ctx.component.cancelar();
        const c2 = ctx.component.cancelar();
        ctx.fixture.detectChanges();

        expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2); // 1 en abrirResumen + 1 en cancelar
        expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
        expect(Boolean(btnCerrar.disabled)).toBe(true);
        expect(btnCerrar.getAttribute('aria-disabled')).toBe('true');
        expect(btnCerrar.getAttribute('aria-busy')).toBe('true');

        resolverCierre(true);
        await Promise.all([c1, c2]);
        ctx.fixture.detectChanges();

        // El cierre tuvo éxito -> no se restaura la visibilidad
        expect(ctx.ionModal.animated).toBe(false);
        expect(ctx.ionModal.style.visibility).toBe('hidden');
        expect(ctx.ionModal.style.opacity).toBe('0');
        expect(ctx.ionModal.style.pointerEvents).toBe('none');
      } finally {
        ctx.limpiar();
      }
    });

    it('C7: sin abono registrado (estado inicial, error al guardar y Volver a editar) no muestra nota, el boton dice "Cancelar", los campos siguen habilitados y canDismiss acepta ROL_CANCELAR', async () => {
      const ctx = montarEnIonModal({ cliente: clienteCarlos, facturas: cuatroFacturas });
      try {
        function verificarSinAbonoRegistrado(): void {
          expect(ctx.component.abonoRegistrado()).toBe(false);
          expect(ctx.component.formularioBloqueado()).toBe(false);
          expect(ctx.fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();

          const btnCancelar = ctx.fixture.debugElement.query(By.css('[data-testid="btn-cancelar-abono"]'))
            .nativeElement as HTMLButtonElement;
          expect(btnCancelar.textContent?.trim()).toBe('Cancelar');
          expect(Boolean(btnCancelar.disabled)).toBe(false);

          const segModo = ctx.fixture.debugElement.query(By.css('[data-testid="segment-modo"]'))
            .nativeElement as HTMLElement & { disabled?: boolean };
          const segMedio = ctx.fixture.debugElement.query(By.css('[data-testid="segment-medio"]'))
            .nativeElement as HTMLElement & { disabled?: boolean };
          const btnFecha = ctx.fixture.debugElement.query(By.css('[data-testid="btn-fecha-abono"]'))
            .nativeElement as HTMLButtonElement;
          expect(Boolean(segModo.disabled)).toBe(false);
          expect(segModo.getAttribute('aria-disabled')).toBeNull();
          expect(Boolean(segMedio.disabled)).toBe(false);
          expect(segMedio.getAttribute('aria-disabled')).toBeNull();
          expect(Boolean(btnFecha.disabled)).toBe(false);
          expect(btnFecha.getAttribute('aria-disabled')).toBeNull();
        }

        // 1) Estado inicial
        verificarSinAbonoRegistrado();
        expect(await ctx.ionModal.canDismiss?.(null, ROL_CANCELAR)).toBe(true);
        expect(await ctx.ionModal.canDismiss?.(null, 'backdrop')).toBe(false);

        // 2) Error al guardar dentro del resumen seguido de Volver a editar (ROL_CANCELAR)
        ctx.component.monto.set(10000);
        ctx.fixture.detectChanges();

        mockModalCtrl.create.mockImplementationOnce(
          async (opts: { componentProps: { alCambiarGuardando: (g: boolean) => void } }) => ({
            present: vi.fn().mockImplementation(async () => {
              opts.componentProps.alCambiarGuardando(true);
              opts.componentProps.alCambiarGuardando(false);
            }),
            onDidDismiss: vi.fn().mockResolvedValue({ data: null, role: ROL_CANCELAR }),
          }),
        );

        await ctx.component.abrirResumen();
        ctx.fixture.detectChanges();

        verificarSinAbonoRegistrado();
        expect(await ctx.ionModal.canDismiss?.(null, ROL_CANCELAR)).toBe(true);

        // 3) Error al abrir el modal de resumen (rechazo en create)
        mockModalCtrl.create.mockRejectedValueOnce(new Error('No se pudo crear el resumen'));
        await ctx.component.abrirResumen();
        ctx.fixture.detectChanges();
        descartarAviso();

        verificarSinAbonoRegistrado();
        expect(await ctx.ionModal.canDismiss?.(null, ROL_CANCELAR)).toBe(true);

        // Cambiar a FACTURA_INDIVIDUAL y comprobar que fieldset y radios (primera, segunda, última) están habilitados
        ctx.component.onModoChange(new CustomEvent('ionChange', { detail: { value: 'FACTURA_INDIVIDUAL' } }));
        ctx.component.seleccionarFactura(20);
        ctx.fixture.detectChanges();

        const fieldset = ctx.fixture.debugElement.query(By.css('fieldset.grupo-facturas'))
          .nativeElement as HTMLFieldSetElement;
        expect(fieldset.disabled).toBe(false);
        expect(fieldset.getAttribute('aria-disabled')).toBeNull();

        const radios = ctx.fixture.debugElement.queryAll(By.css('fieldset.grupo-facturas input[type="radio"]'));
        expect((radios[0].nativeElement as HTMLInputElement).disabled).toBe(false);
        expect((radios[1].nativeElement as HTMLInputElement).disabled).toBe(false);
        expect((radios[radios.length - 1].nativeElement as HTMLInputElement).disabled).toBe(false);

        const campoMonto = ctx.fixture.debugElement.query(By.css('[data-testid="input-monto-abono"]'));
        expect((campoMonto.componentInstance as CampoPesosComponent).disabled()).toBe(false);

        // Cancelar cierra con ROL_CANCELAR sin ocultar el ion-modal
        mockModalCtrl.dismiss.mockResolvedValueOnce(true);
        await ctx.component.cancelar();
        expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith(null, ROL_CANCELAR);
        expect(ctx.ionModal.style.visibility).toBe('');
      } finally {
        ctx.limpiar();
      }
    });
  });

  describe('C8: ResumenVentaModalComponent — falloCierre, cerrarTrasGuardar y camino ROL_ERROR', () => {
    let fixture: ComponentFixture<ResumenVentaModalComponent>;
    let component: ResumenVentaModalComponent;
    let mockRegistrarVenta: { registrar: ReturnType<typeof vi.fn> };
    let mockModalCtrl: { dismiss: ReturnType<typeof vi.fn> };

    beforeEach(async () => {
      mockRegistrarVenta = {
        registrar: vi.fn().mockResolvedValue({ idVenta: 301 }),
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
      component.cliente = clienteMostrador;
      component.lineas = [
        {
          idLote: 5,
          tipoPapel: 'CARTA',
          cantidad: 1,
          precioUnitario: pesos(16000),
          subtotalVenta: pesos(16000),
        },
      ];
      component.totalVenta = pesos(16000);
      component.pago = { modalidad: 'CONTADO', medio: 'TRANSFERENCIA' };
      component.fecha = ahoraFijo;
      fixture.detectChanges();
    });

    it('C8: en venta normal (registrar en curso, dismiss pendiente o resuelto true) no existen mensaje-venta-registrada ni btn-cerrar-resumen-venta, y el camino ROL_ERROR no cambia', async () => {
      // 1) Camino ROL_ERROR cuando registrar rechaza (incluso si dismiss con ROL_ERROR devuelve false)
      mockRegistrarVenta.registrar.mockRejectedValueOnce(
        new ReglaNegocioError('STOCK_INSUFICIENTE', 'Sin stock disponible'),
      );
      mockModalCtrl.dismiss.mockResolvedValueOnce(false);

      await component.aceptar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(false);
      expect(component.guardado()).toBe(false);
      expect(component.guardando()).toBe(false);
      expect(mockModalCtrl.dismiss).toHaveBeenCalledWith({ error: true }, ROL_ERROR);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();

      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      expect(tarjeta).not.toBeNull();
      expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('No se pudo registrar la venta');
      expect(tarjeta?.querySelector('.app-aviso-detalle')?.textContent).toBe(MENSAJES_ERROR.STOCK_INSUFICIENTE);
      descartarAviso();

      // 2) Venta normal: registrar pendiente -> dismiss pendiente -> dismiss resuelve true
      let resolverVenta!: (val: { idVenta: number }) => void;
      mockRegistrarVenta.registrar.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverVenta = resolve;
        }),
      );
      let resolverDismiss!: (val: boolean) => void;
      mockModalCtrl.dismiss.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverDismiss = resolve;
        }),
      );

      const pAceptar = component.aceptar();
      fixture.detectChanges();

      expect(component.guardando()).toBe(true);
      expect(component.falloCierre()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();

      resolverVenta({ idVenta: 301 });
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(component.guardado()).toBe(true);
      expect(component.falloCierre()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();

      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2); // 1 ROL_ERROR + 1 ROL_GUARDADO de aceptar()

      resolverDismiss(true);
      await pAceptar;
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))).toBeNull();
    });

    it('C8: si dismiss con ROL_GUARDADO rechaza o resuelve false muestra "Venta registrada" (role="status") y Cerrar habilitado, bloquea doble toque, rehabilita tras fallo y registra una sola vez', async () => {
      // Caso A: dismiss resuelve false en un resumen de venta fiada
      component.cliente = clienteAna;
      component.pago = { modalidad: 'FIADO' };
      fixture.detectChanges();

      mockModalCtrl.dismiss.mockResolvedValueOnce(false);
      await component.aceptar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      expect(component.guardando()).toBe(false);
      const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-venta-registrada"]'));
      expect(nota).not.toBeNull();
      expect(nota.nativeElement.getAttribute('role')).toBe('status');
      expect(nota.nativeElement.textContent.trim()).toBe('Venta registrada');

      const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))
        .nativeElement as HTMLButtonElement;
      expect(btnCerrar.textContent?.trim()).toBe('Cerrar');
      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      const btnAceptar = fixture.debugElement.query(By.css('[data-testid="btn-aceptar-venta"]'))
        .nativeElement as HTMLButtonElement;
      const btnVolver = fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]'))
        .nativeElement as HTMLButtonElement;
      expect(Boolean(btnAceptar.disabled)).toBe(true);
      expect(btnAceptar.getAttribute('aria-disabled')).toBe('true');
      expect(Boolean(btnVolver.disabled)).toBe(true);
      expect(btnVolver.getAttribute('aria-disabled')).toBe('true');

      // Doble toque en Cerrar mientras cierra -> un solo dismiss, con aria-busy y aria-disabled
      let rechazarSegundo!: (err: Error) => void;
      mockModalCtrl.dismiss.mockReturnValueOnce(
        new Promise((_resolve, reject) => {
          rechazarSegundo = reject;
        }),
      );

      const c1 = component.cerrarTrasGuardar();
      const c2 = component.cerrarTrasGuardar();
      fixture.detectChanges();

      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(2);
      expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
      expect(Boolean(btnCerrar.disabled)).toBe(true);
      expect(btnCerrar.getAttribute('aria-disabled')).toBe('true');
      expect(btnCerrar.getAttribute('aria-busy')).toBe('true');

      rechazarSegundo(new Error('Reintento rechazado'));
      await Promise.all([c1, c2]);
      fixture.detectChanges();

      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      // Reintento que devuelve false también deja Cerrar habilitado
      mockModalCtrl.dismiss.mockResolvedValueOnce(false);
      await component.cerrarTrasGuardar();
      fixture.detectChanges();
      expect(Boolean(btnCerrar.disabled)).toBe(false);

      // Reintento exitoso y comprobación de una sola escritura
      mockModalCtrl.dismiss.mockResolvedValueOnce(true);
      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(4);
      expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(1);

      // Caso B: instancia independiente donde el primer dismiss rechaza
      const fixtureRechazo = TestBed.createComponent(ResumenVentaModalComponent);
      const compRechazo = fixtureRechazo.componentInstance;
      compRechazo.cliente = clienteCarlos;
      compRechazo.lineas = component.lineas;
      compRechazo.totalVenta = pesos(16000);
      compRechazo.pago = { modalidad: 'ABONO_INICIAL', monto: 6000, medio: 'EFECTIVO' };
      compRechazo.fecha = ahoraFijo;
      fixtureRechazo.detectChanges();

      mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Fallo inicial dismiss venta'));
      await compRechazo.aceptar();
      fixtureRechazo.detectChanges();

      expect(compRechazo.falloCierre()).toBe(true);
      expect(
        fixtureRechazo.debugElement
          .query(By.css('[data-testid="mensaje-venta-registrada"]'))
          .nativeElement.textContent.trim(),
      ).toBe('Venta registrada');
      expect(
        Boolean(
          (
            fixtureRechazo.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-venta"]'))
              .nativeElement as HTMLButtonElement
          ).disabled,
        ),
      ).toBe(false);
      expect(mockRegistrarVenta.registrar).toHaveBeenCalledTimes(2); // 1 de Caso A + 1 de Caso B
      fixtureRechazo.destroy();
    });
  });
});
