import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ChipMedioComponent } from './chip-medio.component';

describe('ChipMedioComponent', () => {
  let fixture: ComponentFixture<ChipMedioComponent>;
  let chip: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ChipMedioComponent);
    chip = fixture.nativeElement as HTMLElement;
  });

  function icono(): HTMLElement & { name?: string } {
    return chip.querySelector('ion-icon') as HTMLElement & { name?: string };
  }

  it('shows Efectivo with the bill icon and only the cash class', () => {
    fixture.componentRef.setInput('medio', 'EFECTIVO');
    fixture.detectChanges();

    expect(chip.textContent).toBe('Efectivo');
    expect(icono().name).toBe('cash-outline');
    expect(icono().getAttribute('aria-hidden')).toBe('true');
    expect([...chip.classList]).toEqual(expect.arrayContaining(['app-chip', 'app-chip-efectivo']));
    expect(chip.classList.contains('app-chip-transferencia')).toBe(false);
  });

  it('shows Transferencia with the arrows icon and only the transfer class, also after changing from cash', () => {
    fixture.componentRef.setInput('medio', 'EFECTIVO');
    fixture.detectChanges();
    fixture.componentRef.setInput('medio', 'TRANSFERENCIA');
    fixture.detectChanges();

    expect(chip.textContent).toBe('Transferencia');
    expect(icono().name).toBe('swap-horizontal-outline');
    expect(icono().getAttribute('aria-hidden')).toBe('true');
    expect([...chip.classList]).toEqual(expect.arrayContaining(['app-chip', 'app-chip-transferencia']));
    expect(chip.classList.contains('app-chip-efectivo')).toBe(false);
  });
});
