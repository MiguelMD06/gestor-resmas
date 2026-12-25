import { Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import type { MedioPago } from '../domain';

import { SelectorMedioComponent } from './selector-medio.component';

@Component({
  selector: 'app-anfitrion-selector',
  template: `
    <span id="lbl-prueba">Medio de pago</span>
    <app-selector-medio
      etiquetadoPor="lbl-prueba"
      [medio]="medio()"
      [disabled]="bloqueado()"
      (medioChange)="alCambiar($event)"
    />
  `,
  imports: [SelectorMedioComponent],
})
class AnfitrionComponent {
  readonly medio = signal<MedioPago>('EFECTIVO');
  readonly bloqueado = signal(false);
  readonly avisos: MedioPago[] = [];

  alCambiar(medio: MedioPago): void {
    this.avisos.push(medio);
    this.medio.set(medio);
  }
}

type Segmento = HTMLElement & { value?: unknown; disabled?: boolean };

describe('SelectorMedioComponent', () => {
  let fixture: ComponentFixture<AnfitrionComponent>;
  let anfitrion: AnfitrionComponent;

  beforeEach(() => {
    fixture = TestBed.createComponent(AnfitrionComponent);
    anfitrion = fixture.componentInstance;
    fixture.detectChanges();
  });

  function porTestId<T extends HTMLElement>(testId: string): T {
    return (fixture.nativeElement as HTMLElement).querySelector(`[data-testid="${testId}"]`) as T;
  }

  function segmento(): Segmento {
    return porTestId<Segmento>('segment-medio');
  }

  /** Like ion-segment: it changes its own value first and emits afterwards. The view is not refreshed here. */
  function emitirCambio(value: unknown): void {
    segmento().value = value;
    segmento().dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
  }

  it('shows both options, in order, with their icon, text and value', () => {
    const opciones = [...segmento().querySelectorAll('ion-segment-button')].map((boton) => {
      const icono = boton.querySelector('ion-icon') as HTMLElement & { name?: string };
      return {
        testId: boton.getAttribute('data-testid'),
        value: (boton as HTMLElement & { value?: unknown }).value,
        texto: boton.textContent?.trim(),
        icono: icono.name,
        clases: ['icono-efectivo', 'icono-transferencia'].filter((clase) => icono.classList.contains(clase)),
        oculto: icono.getAttribute('aria-hidden'),
      };
    });

    expect(opciones).toEqual([
      {
        testId: 'medio-efectivo',
        value: 'EFECTIVO',
        texto: 'Efectivo',
        icono: 'cash-outline',
        clases: ['icono-efectivo'],
        oculto: 'true',
      },
      {
        testId: 'medio-transferencia',
        value: 'TRANSFERENCIA',
        texto: 'Transferencia',
        icono: 'swap-horizontal-outline',
        clases: ['icono-transferencia'],
        oculto: 'true',
      },
    ]);
  });

  it('takes its accessible name from the visible label', () => {
    expect(segmento().getAttribute('aria-labelledby')).toBe('lbl-prueba');
  });

  it('emits once with the new method on each change, also back and forth', () => {
    for (const medio of ['TRANSFERENCIA', 'EFECTIVO', 'TRANSFERENCIA'] as const) {
      emitirCambio(medio);
      fixture.detectChanges();
      expect(segmento().value).toBe(medio);
    }

    expect(anfitrion.avisos).toEqual(['TRANSFERENCIA', 'EFECTIVO', 'TRANSFERENCIA']);
  });

  it('does not lose the second change when both arrive before the view refreshes', () => {
    emitirCambio('TRANSFERENCIA');
    emitirCambio('EFECTIVO');
    fixture.detectChanges();

    expect(anfitrion.avisos).toEqual(['TRANSFERENCIA', 'EFECTIVO']);
    expect(anfitrion.medio()).toBe('EFECTIVO');
    expect(segmento().value).toBe('EFECTIVO');
  });

  it('does not emit on load or when the method changes from code', () => {
    expect(anfitrion.avisos).toEqual([]);

    anfitrion.medio.set('TRANSFERENCIA');
    fixture.detectChanges();
    // ion-segment can echo the value it was given
    emitirCambio('TRANSFERENCIA');

    expect(segmento().value).toBe('TRANSFERENCIA');
    expect(anfitrion.avisos).toEqual([]);
  });

  it('does not emit when the chosen option is tapped again', () => {
    emitirCambio('EFECTIVO');
    emitirCambio('TRANSFERENCIA');
    fixture.detectChanges();
    emitirCambio('TRANSFERENCIA');

    expect(anfitrion.avisos).toEqual(['TRANSFERENCIA']);
  });

  it.each([undefined, null, '', 'efectivo', 'TARJETA', 1])(
    'does not emit %j, which is not a payment method',
    (valor) => {
      emitirCambio(valor);

      expect(anfitrion.avisos).toEqual([]);
      expect(anfitrion.medio()).toBe('EFECTIVO');
      expect(segmento().value).toBe('EFECTIVO');
    },
  );

  it('does not emit while disabled, marks it with aria-disabled and works again once enabled', () => {
    expect(Boolean(segmento().disabled)).toBe(false);
    expect(segmento().getAttribute('aria-disabled')).toBeNull();

    anfitrion.bloqueado.set(true);
    fixture.detectChanges();
    emitirCambio('TRANSFERENCIA');

    expect(segmento().disabled).toBe(true);
    expect(segmento().getAttribute('aria-disabled')).toBe('true');
    expect(anfitrion.avisos).toEqual([]);
    expect(segmento().value).toBe('EFECTIVO');

    anfitrion.bloqueado.set(false);
    fixture.detectChanges();
    expect(segmento().value).toBe('EFECTIVO');
    emitirCambio('TRANSFERENCIA');

    expect(segmento().disabled).toBe(false);
    expect(segmento().getAttribute('aria-disabled')).toBeNull();
    expect(anfitrion.avisos).toEqual(['TRANSFERENCIA']);
  });

  it('goes back to the current method on every change discarded while disabled, also with the second option', () => {
    anfitrion.medio.set('TRANSFERENCIA');
    anfitrion.bloqueado.set(true);
    fixture.detectChanges();

    for (let intento = 1; intento <= 2; intento++) {
      emitirCambio('EFECTIVO');
      expect(segmento().value, `attempt ${intento}`).toBe('TRANSFERENCIA');
    }
    expect(anfitrion.avisos).toEqual([]);
    expect(anfitrion.medio()).toBe('TRANSFERENCIA');
  });

  it('is enabled when the view does not pass disabled', () => {
    const suelto = TestBed.createComponent(SelectorMedioComponent);
    suelto.componentRef.setInput('medio', 'EFECTIVO');
    suelto.componentRef.setInput('etiquetadoPor', 'lbl-prueba');
    suelto.detectChanges();

    const seg = (suelto.nativeElement as HTMLElement).querySelector('ion-segment') as Segmento;
    expect(Boolean(seg.disabled)).toBe(false);
    expect(seg.getAttribute('aria-disabled')).toBeNull();
  });
});
