import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ExpedienteCliente } from '../../app/cartera/application/consultar-expediente';
import { ConsultarExpediente } from '../../app/cartera/application/consultar-expediente';
import { RegistrarAbono } from '../../app/cartera/application/registrar-abono';
import type { FacturaAbierta } from '../../app/cartera/domain';
import type { AbonoExpediente, FacturaExpediente } from '../../app/cartera/infrastructure/cartera.repository';
import { formatearFechaHoraRelativa } from '../../app/cartera/ui/abono-ui.helpers';
import { AbonoModalComponent } from '../../app/cartera/ui/abono.modal';
import { type LineaResumenAbono, ResumenAbonoModalComponent } from '../../app/cartera/ui/resumen-abono.modal';
import { BuscarClientes } from '../../app/clientes/application/buscar-clientes';
import type { Cliente } from '../../app/clientes/domain/cliente';
import { ExpedientePage } from '../../app/clientes/ui/expediente.page';
import { ConsultarInventario } from '../../app/inventario/application/consultar-inventario';
import type { Lote } from '../../app/inventario/domain/lote';
import { cajas, fechaHora, pesos, resmas } from '../../app/shared/domain';
import { CLOCK } from '../../app/shared/infrastructure/clock/clock.token';
import { descartarAviso } from '../../app/shared/ui/aviso';
import { ROL_CANCELAR, ROL_GUARDADO } from '../../app/shared/ui/formulario';
import { MENSAJE_ERROR_GENERICO } from '../../app/shared/ui/mensajes-error';
import { VenderPage } from '../../app/ventas/ui/vender.page';

describe('Verificacion B4B.5 — Correcciones revision PR #32 (C1-C10)', () => {
  afterEach(() => {
    descartarAviso();
  });

  describe('C1: ExpedientePage — aviso Abono registrado tras guardar aunque falle cargarExpediente', () => {
    let fixture: ComponentFixture<ExpedientePage>;
    let component: ExpedientePage;
    let mockConsultarExpediente: { consultar: ReturnType<typeof vi.fn> };
    let mockRouter: { navigate: ReturnType<typeof vi.fn> };
    let mockModalCtrl: { create: ReturnType<typeof vi.fn> };

    const clienteAna: Cliente = {
      idCliente: 7,
      nombre: 'Ana',
      telefono: '3104567890',
      esMostrador: false,
    };

    const factura1: FacturaExpediente = {
      idVenta: 1,
      fecha: fechaHora('2026-11-01 10:00:00'),
      total: pesos(30000),
      costoBase: pesos(20000),
      pagado: pesos(0),
      saldo: pesos(30000),
      estado: 'PENDIENTE',
      lineas: [{ cantidad: resmas(2), tipoPapel: 'CARTA', precioUnitario: pesos(15000), subtotal: pesos(30000) }],
    };

    const factura2: FacturaExpediente = {
      idVenta: 2,
      fecha: fechaHora('2026-11-10 10:00:00'),
      total: pesos(15000),
      costoBase: pesos(10000),
      pagado: pesos(5000),
      saldo: pesos(10000),
      estado: 'PARCIAL',
      lineas: [{ cantidad: resmas(1), tipoPapel: 'OFICIO', precioUnitario: pesos(15000), subtotal: pesos(15000) }],
    };

    const abonoInicial: AbonoExpediente = {
      idAbono: 1,
      fecha: fechaHora('2026-11-10 10:00:00'),
      monto: pesos(5000),
      medio: 'EFECTIVO',
      tipo: 'ABONO_INICIAL',
      aplicaciones: [{ idVenta: 2, monto: pesos(5000) }],
    };

    const expedienteBase: ExpedienteCliente = {
      cliente: clienteAna,
      deuda: { total: pesos(40000), capital: pesos(25000), ganancia: pesos(15000) },
      facturas: [factura2, factura1],
      abonos: [abonoInicial],
    };

    beforeEach(async () => {
      mockConsultarExpediente = {
        consultar: vi.fn().mockResolvedValue(expedienteBase),
      };
      mockRouter = {
        navigate: vi.fn().mockResolvedValue(true),
      };
      mockModalCtrl = {
        create: vi.fn().mockResolvedValue({
          present: vi.fn().mockResolvedValue(undefined),
          onDidDismiss: vi.fn().mockResolvedValue({ data: null, role: ROL_CANCELAR }),
        }),
      };

      await TestBed.configureTestingModule({
        imports: [ExpedientePage],
        providers: [
          { provide: ConsultarExpediente, useValue: mockConsultarExpediente },
          { provide: Router, useValue: mockRouter },
          { provide: ModalController, useValue: mockModalCtrl },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } },
          },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(ExpedientePage);
      component = fixture.componentInstance;
      fixture.detectChanges();
      await component.ionViewWillEnter();
      fixture.detectChanges();
    });

    it('muestra tarjeta "Abono registrado" Y error con Reintentar cuando cargarExpediente falla tras ROL_GUARDADO (incluyendo segunda factura) y permite reintentar', async () => {
      mockConsultarExpediente.consultar.mockRejectedValueOnce(new Error('SQLite reload error'));
      mockModalCtrl.create.mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
      });

      await component.abrirAbono('FACTURA_INDIVIDUAL', factura2.idVenta);
      fixture.detectChanges();

      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      expect(tarjeta).not.toBeNull();
      expect(tarjeta?.getAttribute('role')).toBe('status');
      expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('Abono registrado');

      const errorCarga = fixture.debugElement.query(By.css('[data-testid="mensaje-error-carga"]'));
      expect(errorCarga).not.toBeNull();
      expect(errorCarga.nativeElement.textContent.trim()).toBe(MENSAJE_ERROR_GENERICO);

      const btnReintentar = fixture.debugElement.query(By.css('[data-testid="btn-reintentar"]'));
      expect(btnReintentar).not.toBeNull();

      // Reintentar recovers the view
      mockConsultarExpediente.consultar.mockResolvedValueOnce(expedienteBase);
      await component.reintentar();
      fixture.detectChanges();
      expect(fixture.debugElement.query(By.css('[data-testid="estado-error"]'))).toBeNull();
    });

    it('muestra tarjeta "Abono registrado" con recarga exitosa y no muestra tarjeta con ROL_CANCELAR', async () => {
      mockModalCtrl.create.mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockResolvedValue({ data: null, role: ROL_CANCELAR }),
      });
      await component.abrirAbono('CASCADA_GLOBAL');
      expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();

      mockModalCtrl.create.mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
      });
      await component.abrirAbono('LIQUIDACION_TOTAL');
      fixture.detectChanges();

      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      expect(tarjeta).not.toBeNull();
      expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('Abono registrado');
      expect(fixture.debugElement.query(By.css('[data-testid="estado-error"]'))).toBeNull();
    });
  });

  describe('C2, C5, C6: VenderPage — aviso Venta registrada ante fallo de recarga / onDidDismiss, reinicio y aria-busy', () => {
    let fixture: ComponentFixture<VenderPage>;
    let component: VenderPage;
    let mockConsultarInventario: { activos: ReturnType<typeof vi.fn> };
    let mockBuscarClientes: { buscar: ReturnType<typeof vi.fn> };
    let mockModalCtrl: { create: ReturnType<typeof vi.fn> };

    const mostrador: Cliente = { idCliente: 1, nombre: 'Mostrador', telefono: null, esMostrador: true };
    const ana: Cliente = { idCliente: 2, nombre: 'Ana Perez', telefono: '3001234567', esMostrador: false };

    const loteCarta: Lote = {
      idLote: 10,
      tipoPapel: 'CARTA',
      fechaCompra: fechaHora('2026-11-10 09:00:00'),
      cantidadCajas: cajas(2),
      costoPorCaja: pesos(120000),
      costoUnitarioResma: pesos(12000),
      resmasIniciales: resmas(20),
      resmasDisponibles: resmas(20),
      medioPagoCompra: 'EFECTIVO',
      estado: 'ACTIVO',
    };

    const loteOficio: Lote = {
      idLote: 11,
      tipoPapel: 'OFICIO',
      fechaCompra: fechaHora('2026-11-11 09:00:00'),
      cantidadCajas: cajas(1),
      costoPorCaja: pesos(140000),
      costoUnitarioResma: pesos(14000),
      resmasIniciales: resmas(10),
      resmasDisponibles: resmas(10),
      medioPagoCompra: 'EFECTIVO',
      estado: 'ACTIVO',
    };

    beforeEach(async () => {
      mockConsultarInventario = {
        activos: vi.fn().mockResolvedValue({ CARTA: [loteCarta], OFICIO: [loteOficio] }),
      };
      mockBuscarClientes = {
        buscar: vi.fn().mockResolvedValue([mostrador, ana]),
      };
      mockModalCtrl = {
        create: vi.fn().mockResolvedValue({
          present: vi.fn().mockResolvedValue(undefined),
          onDidDismiss: vi.fn().mockResolvedValue({ data: null, role: ROL_CANCELAR }),
        }),
      };

      await TestBed.configureTestingModule({
        imports: [VenderPage],
        providers: [
          { provide: ConsultarInventario, useValue: mockConsultarInventario },
          { provide: BuscarClientes, useValue: mockBuscarClientes },
          { provide: ModalController, useValue: mockModalCtrl },
          { provide: CLOCK, useValue: { ahora: () => fechaHora('2026-11-20 12:00:00') } },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(VenderPage);
      component = fixture.componentInstance;
      await component.ionViewWillEnter();
      fixture.detectChanges();
    });

    function prepararVentaConSegundoLote(): void {
      component.agregarLote(loteOficio);
      component.actualizarCantidad(loteOficio.idLote, '2');
      component.actualizarPrecio(loteOficio.idLote, 16000);
      fixture.detectChanges();
    }

    function btnConfirmar(): HTMLElement {
      return fixture.debugElement.query(By.css('[data-testid="btn-confirmar-venta"]')).nativeElement;
    }

    it('C2: muestra "Venta registrada" Y error de carga con Reintentar cuando cargarDatos falla tras guardar (vía alGuardar y vía ROL_GUARDADO), con formulario reiniciado', async () => {
      prepararVentaConSegundoLote();
      mockConsultarInventario.activos.mockRejectedValueOnce(new Error('DB read error'));
      mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
        present: vi.fn().mockImplementation(async () => {
          opts.componentProps.alGuardar();
        }),
        onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
      }));

      await component.abrirResumen();
      fixture.detectChanges();

      expect(component.lineas()).toHaveLength(0);
      expect(component.errorCarga()).toBe(MENSAJE_ERROR_GENERICO);
      expect(fixture.debugElement.query(By.css('[data-testid="btn-reintentar"]'))).not.toBeNull();
      const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]');
      expect(tarjeta).not.toBeNull();
      expect(tarjeta?.getAttribute('role')).toBe('status');
      expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('Venta registrada');

      // Cancelar no muestra tarjeta
      descartarAviso();
      mockConsultarInventario.activos.mockResolvedValueOnce({ CARTA: [loteCarta], OFICIO: [loteOficio] });
      await component.cargarDatos();
      prepararVentaConSegundoLote();
      mockModalCtrl.create.mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockResolvedValue({ data: null, role: ROL_CANCELAR }),
      });

      await component.abrirResumen();
      expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
      expect(component.lineas()).toHaveLength(1);
    });

    it('C5: si onDidDismiss rechaza tras alGuardar (aunque recargaPendiente falle), muestra "Venta registrada" y nunca "No se pudo abrir"; sin alGuardar muestra "No se pudo abrir"', async () => {
      prepararVentaConSegundoLote();

      // Caso 1: rechaza sin venta guardada
      mockModalCtrl.create.mockResolvedValueOnce({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockRejectedValueOnce(new Error('Dismiss exploded')),
      });
      await component.abrirResumen();
      fixture.detectChanges();

      const tarjetaErr = document.querySelector('[data-testid="tarjeta-aviso"]');
      expect(tarjetaErr).not.toBeNull();
      expect(tarjetaErr?.getAttribute('role')).toBe('alert');
      expect(tarjetaErr?.querySelector('.app-aviso-titulo')?.textContent).toBe('No se pudo abrir');
      expect(tarjetaErr?.querySelector('.app-aviso-detalle')?.textContent).toBe(MENSAJE_ERROR_GENERICO);

      // Caso 2: rechaza con alGuardar llamado y recargaPendiente rechazando
      descartarAviso();
      mockConsultarInventario.activos.mockRejectedValueOnce(new Error('Reload rejected'));
      mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
        present: vi.fn().mockImplementation(async () => {
          opts.componentProps.alGuardar();
        }),
        onDidDismiss: vi.fn().mockRejectedValueOnce(new Error('Dismiss rejected after save')),
      }));

      await component.abrirResumen();
      fixture.detectChanges();

      const tarjetaOk = document.querySelector('[data-testid="tarjeta-aviso"]');
      expect(tarjetaOk).not.toBeNull();
      expect(tarjetaOk?.getAttribute('role')).toBe('status');
      expect(tarjetaOk?.querySelector('.app-aviso-titulo')?.textContent).toBe('Venta registrada');
      expect(tarjetaOk?.querySelector('.app-aviso-titulo')?.textContent).not.toBe('No se pudo abrir');
      expect(component.errorCarga()).toBe(MENSAJE_ERROR_GENERICO);
      expect(component.abriendoResumen()).toBe(false);
      expect(component.guardando()).toBe(false);
    });

    it('C6: btn-confirmar-venta tiene aria-busy="true" tanto mientras abriendoResumen() como mientras guardando(), y lo omite en reposo', async () => {
      // En reposo (invalido)
      expect(btnConfirmar().getAttribute('aria-busy')).toBeNull();

      prepararVentaConSegundoLote();
      // En reposo (valido)
      expect(btnConfirmar().getAttribute('aria-busy')).toBeNull();

      let resolverCreate!: (modal: {
        present: () => Promise<void>;
        onDidDismiss: () => Promise<{ data: null; role: string }>;
      }) => void;
      let resolverDismiss!: (res: { data: null; role: string }) => void;
      let alCambiarGuardandoCb: ((estado: boolean) => void) | undefined;

      mockModalCtrl.create.mockImplementationOnce(
        (opts: { componentProps: { alCambiarGuardando: (estado: boolean) => void } }) => {
          alCambiarGuardandoCb = opts.componentProps.alCambiarGuardando;
          return new Promise((resolve) => {
            resolverCreate = resolve;
          });
        },
      );

      const abrirPromise = component.abrirResumen();
      fixture.detectChanges();

      // Mientras abriendoResumen() es true
      expect(component.abriendoResumen()).toBe(true);
      expect(btnConfirmar().getAttribute('aria-busy')).toBe('true');

      resolverCreate({
        present: vi.fn().mockResolvedValue(undefined),
        onDidDismiss: vi.fn().mockReturnValue(
          new Promise((resolve) => {
            resolverDismiss = resolve;
          }),
        ),
      });
      await Promise.resolve();
      await Promise.resolve();

      // Simular guardando() = true desde el modal de resumen
      alCambiarGuardandoCb?.(true);
      fixture.detectChanges();
      expect(component.guardando()).toBe(true);
      expect(btnConfirmar().getAttribute('aria-busy')).toBe('true');

      alCambiarGuardandoCb?.(false);
      resolverDismiss({ data: null, role: ROL_CANCELAR });
      await abrirPromise;
      fixture.detectChanges();

      expect(component.abriendoResumen()).toBe(false);
      expect(component.guardando()).toBe(false);
      expect(btnConfirmar().getAttribute('aria-busy')).toBeNull();

      // Solo guardando() = true (con abriendoResumen() = false) tambien activa aria-busy="true"
      component.guardando.set(true);
      fixture.detectChanges();
      expect(btnConfirmar().getAttribute('aria-busy')).toBe('true');

      component.guardando.set(false);
      fixture.detectChanges();
      expect(btnConfirmar().getAttribute('aria-busy')).toBeNull();
    });
  });

  describe('C3: AbonoModalComponent — restaurarModalVisible() al rechazar dismiss en abrirResumen() y cancelar()', () => {
    let fixture: ComponentFixture<AbonoModalComponent>;
    let component: AbonoModalComponent;
    let mockModalCtrl: { create: ReturnType<typeof vi.fn>; dismiss: ReturnType<typeof vi.fn> };
    let mockResumenModal: { present: ReturnType<typeof vi.fn>; onDidDismiss: ReturnType<typeof vi.fn> };

    const ana: Cliente = { idCliente: 7, nombre: 'Ana', telefono: '3001234567', esMostrador: false };
    const f1: FacturaAbierta = {
      idVenta: 1,
      fecha: fechaHora('2026-11-01 10:00:00'),
      total: pesos(30000),
      costoBase: pesos(20000),
      pagado: pesos(0),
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
          { provide: CLOCK, useValue: { ahora: () => fechaHora('2026-11-20 12:00:00') } },
          { provide: ModalController, useValue: mockModalCtrl },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(AbonoModalComponent);
      component = fixture.componentInstance;
      component.cliente = ana;
      component.facturas = [f1];
      fixture.detectChanges();
    });

    it('restaura animated (por defecto, true y false) y limpia estilos en linea si dismiss rechaza tras alGuardar + abrirResumen(), mantiene oculto si resuelve, y Cancelar reintenta con ROL_GUARDADO sin reabrir resumen', async () => {
      for (const animatedInicial of [undefined, true, false] as const) {
        const localFixture = TestBed.createComponent(AbonoModalComponent);
        const localComponent = localFixture.componentInstance;
        localComponent.cliente = ana;
        localComponent.facturas = [f1];
        localFixture.detectChanges();

        const ionModal = document.createElement('ion-modal') as HTMLElement & { animated?: boolean };
        if (animatedInicial !== undefined) {
          ionModal.animated = animatedInicial;
        }
        const valorPrevio = ionModal.animated;
        const hostEl = localFixture.nativeElement as HTMLElement;
        document.body.appendChild(ionModal);
        ionModal.appendChild(hostEl);

        try {
          localComponent.monto.set(5000);
          localFixture.detectChanges();

          // alGuardar oculta primero, luego onDidDismiss resuelve con ROL_GUARDADO y dismiss rechaza
          mockModalCtrl.create.mockImplementationOnce(async (opts: { componentProps: { alGuardar: () => void } }) => ({
            present: vi.fn().mockImplementation(async () => {
              opts.componentProps.alGuardar();
            }),
            onDidDismiss: vi.fn().mockResolvedValue({ data: { guardado: true }, role: ROL_GUARDADO }),
          }));
          mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('dismiss failure in abrirResumen'));

          await localComponent.abrirResumen();
          localFixture.detectChanges();

          expect(localComponent.abonoRegistrado()).toBe(true);
          expect(
            localFixture.debugElement
              .query(By.css('[data-testid="mensaje-abono-registrado"]'))
              .nativeElement.textContent.trim(),
          ).toBe('Abono registrado');
          expect(
            localFixture.debugElement
              .query(By.css('[data-testid="btn-cancelar-abono"]'))
              .nativeElement.textContent.trim(),
          ).toBe('Cerrar');
          expect(ionModal.animated).toBe(valorPrevio);
          expect(ionModal.style.visibility).toBe('');
          expect(ionModal.style.opacity).toBe('');
          expect(ionModal.style.pointerEvents).toBe('');

          // Reintentar con Cancelar cuando abonoRegistrado() es verdadero -> vuelve a ocultar y si falla restaura
          const createsAntes = mockModalCtrl.create.mock.calls.length;
          mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('dismiss failure in cancelar'));

          await localComponent.cancelar();

          expect(mockModalCtrl.create.mock.calls.length).toBe(createsAntes);
          expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
          expect(ionModal.animated).toBe(valorPrevio);
          expect(ionModal.style.visibility).toBe('');
          expect(ionModal.style.opacity).toBe('');
          expect(ionModal.style.pointerEvents).toBe('');

          // Reintento exitoso con Cancelar -> permanece oculto
          mockModalCtrl.dismiss.mockResolvedValueOnce(true);
          await localComponent.cancelar();

          expect(mockModalCtrl.create.mock.calls.length).toBe(createsAntes);
          expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
          expect(ionModal.animated).toBe(false);
          expect(ionModal.style.visibility).toBe('hidden');
          expect(ionModal.style.opacity).toBe('0');
          expect(ionModal.style.pointerEvents).toBe('none');
        } finally {
          ionModal.remove();
          localFixture.destroy();
        }
      }
    });
  });

  describe('C4 & C8: ResumenAbonoModalComponent — nota "Abono registrado", Cerrar con guarda, y CLOCK obligatorio', () => {
    let fixture: ComponentFixture<ResumenAbonoModalComponent>;
    let component: ResumenAbonoModalComponent;
    let mockRegistrarAbono: { registrar: ReturnType<typeof vi.fn> };
    let mockModalCtrl: { dismiss: ReturnType<typeof vi.fn> };

    const clienteAna: Cliente = { idCliente: 7, nombre: 'Ana', telefono: '3001234567', esMostrador: false };
    const lineas: readonly LineaResumenAbono[] = [
      {
        idVenta: 1,
        monto: pesos(10000),
        capital: pesos(7000),
        ganancia: pesos(3000),
        quedaPagada: false,
        saldoRestante: pesos(20000),
      },
    ];

    beforeEach(async () => {
      mockRegistrarAbono = {
        registrar: vi.fn().mockResolvedValue({ idAbono: 1, aplicaciones: [] }),
      };
      mockModalCtrl = {
        dismiss: vi.fn().mockResolvedValue(true),
      };

      await TestBed.configureTestingModule({
        imports: [ResumenAbonoModalComponent],
        providers: [
          { provide: CLOCK, useValue: { ahora: () => fechaHora('2026-11-20 12:00:00') } },
          { provide: RegistrarAbono, useValue: mockRegistrarAbono },
          { provide: ModalController, useValue: mockModalCtrl },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(ResumenAbonoModalComponent);
      component = fixture.componentInstance;
      component.cliente = clienteAna;
      component.solicitud = {
        modo: 'CASCADA_GLOBAL',
        idCliente: 7,
        fecha: fechaHora('2026-11-20 12:00:00'),
        medio: 'EFECTIVO',
        monto: pesos(10000),
      };
      component.montoTotal = pesos(10000);
      component.deudaAnterior = pesos(30000);
      component.lineas = lineas;
      fixture.detectChanges();
    });

    it('C4: flujo completo de fallback cuando dismiss rechaza tras registrar, doble toque en Cerrar, atributos aria y reintento sin re-registrar', async () => {
      // Antes de guardar no se ve Cerrar ni nota
      expect(component.falloCierre()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'))).toBeNull();

      // cerrarTrasGuardar antes de falloCierre no hace nada
      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).not.toHaveBeenCalled();

      // Registrar resuelve y dismiss rechaza
      mockModalCtrl.dismiss.mockRejectedValueOnce(new Error('Dismiss fail 1'));
      await component.aceptar();
      fixture.detectChanges();

      expect(component.falloCierre()).toBe(true);
      const nota = fixture.debugElement.query(By.css('[data-testid="mensaje-abono-registrado"]'));
      expect(nota).not.toBeNull();
      expect(nota.nativeElement.getAttribute('role')).toBe('status');
      expect(nota.nativeElement.textContent.trim()).toBe('Abono registrado');

      const btnAceptar = fixture.debugElement.query(By.css('[data-testid="btn-aceptar-abono"]')).nativeElement;
      const btnVolver = fixture.debugElement.query(By.css('[data-testid="btn-volver-editar"]')).nativeElement;
      const btnCerrar = fixture.debugElement.query(By.css('[data-testid="btn-cerrar-resumen-abono"]')).nativeElement;

      expect(Boolean(btnAceptar.disabled)).toBe(true);
      expect(btnAceptar.getAttribute('aria-disabled')).toBe('true');
      expect(Boolean(btnVolver.disabled)).toBe(true);
      expect(btnVolver.getAttribute('aria-disabled')).toBe('true');

      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      // Dos toques seguidos en Cerrar con el primero en curso -> una sola llamada a dismiss
      let rechazarCierre!: (err: Error) => void;
      mockModalCtrl.dismiss.mockReturnValueOnce(
        new Promise((_, reject) => {
          rechazarCierre = reject;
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

      rechazarCierre(new Error('Dismiss fail 2'));
      await Promise.all([p1, p2]);
      fixture.detectChanges();

      expect(Boolean(btnCerrar.disabled)).toBe(false);
      expect(btnCerrar.getAttribute('aria-disabled')).toBeNull();
      expect(btnCerrar.getAttribute('aria-busy')).toBeNull();

      // Intentar aceptar o volver a editar tras guardado() = true no vuelve a registrar
      await component.aceptar();
      await component.volverAEditar();
      expect(mockRegistrarAbono.registrar).toHaveBeenCalledTimes(1);

      // Reintento exitoso con Cerrar
      mockModalCtrl.dismiss.mockResolvedValueOnce(true);
      await component.cerrarTrasGuardar();
      expect(mockModalCtrl.dismiss).toHaveBeenCalledTimes(3);
      expect(mockModalCtrl.dismiss).toHaveBeenLastCalledWith({ guardado: true }, ROL_GUARDADO);
      expect(mockRegistrarAbono.registrar).toHaveBeenCalledTimes(1);
    });

    it('C8: usa CLOCK para formatearFecha y falla al montar sin CLOCK (sin respaldo silencioso)', async () => {
      expect(component.formatearFecha(fechaHora('2026-11-20 15:05:00'))).toBe('Hoy · 3:05 p. m.');

      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [ResumenAbonoModalComponent],
        providers: [
          { provide: RegistrarAbono, useValue: mockRegistrarAbono },
          { provide: ModalController, useValue: mockModalCtrl },
        ],
      }).compileComponents();

      expect(() => TestBed.createComponent(ResumenAbonoModalComponent)).toThrow(/NG0201.*CLOCK/);
    });
  });

  describe('C10: formatearFechaHoraRelativa limites exactos de fin e inicio de dia', () => {
    it('formatea 2026-11-20 23:59:59 como Hoy · 11:59 p. m. y 2026-11-21 00:00:00 como 21 nov 2026 · 12:00 a. m.', () => {
      const ahora = fechaHora('2026-11-20 12:00:00');
      expect(formatearFechaHoraRelativa(fechaHora('2026-11-20 23:59:59'), ahora)).toBe('Hoy · 11:59 p. m.');
      expect(formatearFechaHoraRelativa(fechaHora('2026-11-21 00:00:00'), ahora)).toBe('21 nov 2026 · 12:00 a. m.');
    });
  });
});
