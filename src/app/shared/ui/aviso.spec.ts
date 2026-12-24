import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { descartarAviso, DURACION_ERROR_MS, DURACION_EXITO_MS, DURACION_SALIDA_MS, mostrarAviso } from './aviso';

describe('aviso', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    descartarAviso();
  });

  afterEach(() => {
    descartarAviso();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders a centered success card with role="status", aria-live="polite", decorative icon, and exact text', async () => {
    await mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' });

    const capa = document.querySelector('.app-aviso-capa');
    const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement | null;
    expect(capa).not.toBeNull();
    expect(tarjeta).not.toBeNull();
    expect(tarjeta?.getAttribute('role')).toBe('status');
    expect(tarjeta?.getAttribute('aria-live')).toBe('polite');
    expect(tarjeta?.classList.contains('app-aviso-tarjeta--exito')).toBe(true);
    expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('Abono registrado');
    expect(tarjeta?.querySelector('.app-aviso-detalle')).toBeNull();

    const icono = tarjeta?.querySelector('.app-aviso-icono');
    expect(icono).not.toBeNull();
    expect(icono?.getAttribute('aria-hidden')).toBe('true');
    expect(icono?.querySelector('svg')).not.toBeNull();
  });

  it('renders a centered error card with role="alert", decorative icon, title, and message', async () => {
    await mostrarAviso({
      tipo: 'error',
      titulo: 'No se pudo guardar',
      mensaje: 'La fecha del abono es anterior a una factura que paga',
    });

    const tarjeta = document.querySelector('[data-testid="tarjeta-aviso"]') as HTMLElement | null;
    expect(tarjeta).not.toBeNull();
    expect(tarjeta?.getAttribute('role')).toBe('alert');
    expect(tarjeta?.classList.contains('app-aviso-tarjeta--error')).toBe(true);
    expect(tarjeta?.querySelector('.app-aviso-titulo')?.textContent).toBe('No se pudo guardar');
    expect(tarjeta?.querySelector('.app-aviso-detalle')?.textContent).toBe(
      'La fecha del abono es anterior a una factura que paga',
    );

    const icono = tarjeta?.querySelector('.app-aviso-icono');
    expect(icono).not.toBeNull();
    expect(icono?.getAttribute('aria-hidden')).toBe('true');
    expect(icono?.querySelector('svg')).not.toBeNull();
  });

  it('replaces the previous card so only one card is in the DOM at a time', async () => {
    await mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' });
    await mostrarAviso({ tipo: 'exito', mensaje: 'Venta registrada' });

    const tarjetas = document.querySelectorAll('[data-testid="tarjeta-aviso"]');
    expect(tarjetas).toHaveLength(1);
    expect(tarjetas[0]?.querySelector('.app-aviso-titulo')?.textContent).toBe('Venta registrada');
  });

  it('removes the card immediately when ionModalWillPresent is dispatched or descartarAviso is called', async () => {
    await mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' });
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(1);

    document.dispatchEvent(new CustomEvent('ionModalWillPresent'));
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(0);

    await mostrarAviso({ tipo: 'error', titulo: 'No se pudo guardar', mensaje: 'Detalle' });
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(1);

    descartarAviso();
    expect(document.querySelectorAll('[data-testid="tarjeta-aviso"]')).toHaveLength(0);
  });

  it('removes the success card from the DOM after 1200 ms plus 200 ms fade-out', async () => {
    expect(DURACION_EXITO_MS).toBe(1200);
    expect(DURACION_SALIDA_MS).toBe(200);

    await mostrarAviso({ tipo: 'exito', mensaje: 'Venta registrada' });

    vi.advanceTimersByTime(1199);
    const tarjetaAntes = document.querySelector('[data-testid="tarjeta-aviso"]');
    expect(tarjetaAntes).not.toBeNull();
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(true);

    vi.advanceTimersByTime(199);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).not.toBeNull();

    vi.advanceTimersByTime(1);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
    expect(document.querySelector('.app-aviso-capa')).toBeNull();
  });

  it('removes the error card from the DOM after 3000 ms plus 200 ms fade-out', async () => {
    expect(DURACION_ERROR_MS).toBe(3000);

    await mostrarAviso({ tipo: 'error', titulo: 'No se pudo guardar', mensaje: 'Error inesperado' });

    vi.advanceTimersByTime(2999);
    const tarjetaAntes = document.querySelector('[data-testid="tarjeta-aviso"]');
    expect(tarjetaAntes).not.toBeNull();
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(tarjetaAntes?.classList.contains('app-aviso-tarjeta--saliendo')).toBe(true);

    vi.advanceTimersByTime(200);
    expect(document.querySelector('[data-testid="tarjeta-aviso"]')).toBeNull();
  });

  it('draws the icon SVG at 22 px in both card types', async () => {
    for (const opciones of [{ tipo: 'exito', mensaje: 'Abono registrado' } as const, ERROR_CLIENTE]) {
      await mostrarAviso(opciones);

      const svg = document.querySelector('.app-aviso-icono svg');
      expect(svg?.getAttribute('width')).toBe('22');
      expect(svg?.getAttribute('height')).toBe('22');
    }
  });

  it('does not throw when DOM appendChild fails', async () => {
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => {
      throw new Error('DOM append boom');
    });

    await expect(mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' })).resolves.toBeUndefined();
  });
});

const ERROR_CLIENTE = {
  tipo: 'error',
  titulo: 'No se pudo guardar el cliente',
  mensaje: 'Ocurrió un error inesperado',
} as const;

const ALTO_PANTALLA = 844;
const SVG_NS = 'http://www.w3.org/2000/svg';

type Franja = readonly [top: number, bottom: number];

interface Medidas {
  readonly hoja: number;
  readonly encabezado: Franja;
  readonly boton?: Franja;
  readonly pie?: Franja;
}

function rect([top, bottom]: Franja): DOMRect {
  return { top, bottom, height: bottom - top, left: 0, right: 390, width: 390, x: 0, y: top } as DOMRect;
}

function medir(el: Element, franja: Franja): void {
  el.getBoundingClientRect = () => rect(franja);
}

/**
 * Specs share the DOM environment, and others register the real `ion-modal`, which would
 * later hide these ones and overwrite their z-index. Outside the HTML namespace the tag is
 * never upgraded, and selectors still match it.
 */
function crearModalSinRegistrar(): SVGElement {
  return document.createElementNS(SVG_NS, 'ion-modal') as SVGElement;
}

/** Builds a presented sheet modal like the ones of the app, with simulated measures. */
function armarModal(medidas: Medidas, zIndex = 20001, padre: Element = document.body) {
  const modal = crearModalSinRegistrar();
  modal.style.zIndex = String(zIndex);
  const pagina = document.createElement('div');
  pagina.className = 'ion-page';
  const encabezado = document.createElement('ion-header');
  modal.appendChild(pagina);
  pagina.appendChild(encabezado);

  let pie: HTMLElement | null = null;
  if (medidas.pie) {
    pie = document.createElement('ion-footer');
    pagina.appendChild(pie);
  }
  let boton: HTMLElement | null = null;
  if (medidas.boton) {
    boton = document.createElement('ion-button');
    boton.setAttribute('data-boton-principal', '');
    (pie ?? pagina).appendChild(boton);
  }

  const cambiar = (nuevas: Medidas): void => {
    medir(pagina, [nuevas.hoja, nuevas.hoja + ALTO_PANTALLA]);
    medir(encabezado, nuevas.encabezado);
    if (boton && nuevas.boton) {
      medir(boton, nuevas.boton);
    }
    if (pie && nuevas.pie) {
      medir(pie, nuevas.pie);
    }
  };
  cambiar(medidas);
  padre.appendChild(modal);

  return { modal, pagina, cambiar };
}

/** Edit client sheet at 0.65: 204 px between the header and the button. */
const EDITAR_CLIENTE: Medidas = { hoja: 295, encabezado: [295, 358], boton: [562, 610] };

const OFFSET_HEIGHT_DE_JSDOM = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');

describe('aviso placement over modals', () => {
  let altoTarjeta = 136;
  let altoBarra = 0;
  const innerHeightOriginal = window.innerHeight;

  beforeEach(() => {
    vi.useFakeTimers();
    descartarAviso();
    // Modals left behind by other specs would count as presented
    document.querySelectorAll('ion-modal').forEach((modal) => modal.remove());
    altoTarjeta = 136;
    altoBarra = 0;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: ALTO_PANTALLA });
    // jsdom has no layout: the card height and the status bar are simulated by class
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('app-aviso-tarjeta') ? altoTarjeta : 0;
    });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return rect(this.classList.contains('app-aviso-medida-barra') ? [0, altoBarra] : [0, 0]);
    });
  });

  afterEach(() => {
    descartarAviso();
    document.querySelectorAll('ion-modal').forEach((modal) => modal.remove());
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: innerHeightOriginal });
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function elementos(): { capa: HTMLElement; tarjeta: HTMLElement } {
    return {
      capa: document.querySelector<HTMLElement>('.app-aviso-capa')!,
      tarjeta: document.querySelector<HTMLElement>('[data-testid="tarjeta-aviso"]')!,
    };
  }

  /** Top of the card in the viewport, or null when it is left centered on the screen. */
  function posicion({ capa, tarjeta } = elementos()): number | null {
    if (capa.style.alignItems === '' && capa.style.paddingTop === '' && tarjeta.style.marginTop === '') {
      return null;
    }
    expect(capa.style.alignItems).toBe('flex-start');
    expect(capa.style.paddingTop).toBe('0px');
    return Number.parseFloat(tarjeta.style.marginTop);
  }

  function emitir(modal: Element, tipo: 'ionBreakpointDidChange' | 'ionModalDidDismiss'): void {
    modal.dispatchEvent(new CustomEvent(tipo, { bubbles: true }));
  }

  async function mostrarYMedir(): Promise<number | null> {
    await mostrarAviso(ERROR_CLIENTE);
    return posicion();
  }

  it('stays centered on the screen when there is no modal', async () => {
    expect(await mostrarYMedir()).toBeNull();
  });

  it('centers the card between the header and the main button', async () => {
    armarModal(EDITAR_CLIENTE);

    // 358 + (204 - 136) / 2
    expect(await mostrarYMedir()).toBe(392);
  });

  it('takes a zone exactly as tall as the card', async () => {
    armarModal(EDITAR_CLIENTE);
    altoTarjeta = 204;

    expect(await mostrarYMedir()).toBe(358);
  });

  it('goes below the button when the zone is 1 px shorter than the card', async () => {
    armarModal(EDITAR_CLIENTE);
    altoTarjeta = 205;

    // below the button: 610..844 = 234 px
    expect(await mostrarYMedir()).toBe(610 + (234 - 205) / 2);
  });

  it('takes the strip below the button when it is exactly as tall as the card', async () => {
    armarModal(EDITAR_CLIENTE);
    altoTarjeta = 234;

    expect(await mostrarYMedir()).toBe(610);
  });

  it('goes above the sheet, below the status bar, when neither zone nor strip below hold it', async () => {
    armarModal(EDITAR_CLIENTE);
    altoBarra = 40;
    altoTarjeta = 235;

    // above the sheet: 40..295 = 255 px
    expect(await mostrarYMedir()).toBe(40 + (255 - 235) / 2);
  });

  it('takes the strip above the sheet when it is exactly as tall as the card', async () => {
    armarModal(EDITAR_CLIENTE);
    altoBarra = 40;
    altoTarjeta = 255;

    expect(await mostrarYMedir()).toBe(40);
  });

  it('centers on the strip above the sheet when none holds the card and that one is the tallest', async () => {
    armarModal(EDITAR_CLIENTE);
    altoBarra = 40;
    altoTarjeta = 256;

    // Centered it would start at 39.5, under the status bar
    expect(await mostrarYMedir()).toBe(40);
  });

  it('keeps the title below the status bar when the tallest strip is a short one above the sheet', async () => {
    // Landscape, or the keyboard open: 100 px above the sheet and less in the other two
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 260 });
    armarModal({ hoja: 124, encabezado: [124, 180], boton: [200, 248] });
    altoBarra = 24;

    // centered it would start at 24 + (100 - 136) / 2 = 6
    expect(await mostrarYMedir()).toBe(24);
  });

  it('keeps the bottom of the card on the screen when the tallest strip is a short one below the button', async () => {
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 300 });
    armarModal({ hoja: 60, encabezado: [60, 120], boton: [150, 198] });

    // below the button: 198..300 = 102 px; centered it would end at 317
    expect(await mostrarYMedir()).toBe(300 - 136);
  });

  it('starts at the status bar when the card is taller than the whole screen', async () => {
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 130 });
    armarModal({ hoja: 40, encabezado: [40, 100], boton: [110, 158] });
    altoBarra = 24;

    expect(await mostrarYMedir()).toBe(24);
  });

  it('does not cover the header when the content scrolled the button behind it', async () => {
    armarModal({ hoja: 100, encabezado: [100, 160], boton: [90, 138] });

    // 160..844, not 138..844
    expect(await mostrarYMedir()).toBe(160 + (684 - 136) / 2);
  });

  it('centers on the zone when none holds the card and the zone is the tallest', async () => {
    armarModal({ hoja: 100, encabezado: [100, 160], boton: [660, 708] });
    altoTarjeta = 700;

    // zone 160..660 = 500, below 136, above 100
    expect(await mostrarYMedir()).toBe(160 + (500 - 700) / 2);
  });

  it('ends the zone at the bottom of the screen when the button is below it', async () => {
    armarModal({ hoja: 500, encabezado: [500, 560], boton: [900, 948] });

    expect(await mostrarYMedir()).toBe(560 + (284 - 136) / 2);
  });

  it('counts the presented modal with the highest z-index', async () => {
    armarModal({ hoja: 40, encabezado: [40, 100], boton: [600, 648] }, 20002);
    armarModal(EDITAR_CLIENTE, 20001);

    expect(await mostrarYMedir()).toBe(100 + (500 - 136) / 2);
  });

  it('ignores a modal with overlay-hidden even if its z-index is higher', async () => {
    armarModal(EDITAR_CLIENTE, 20001);
    const oculto = armarModal({ hoja: 40, encabezado: [40, 100], boton: [600, 648] }, 20009);
    oculto.modal.classList.add('overlay-hidden');

    expect(await mostrarYMedir()).toBe(392);
  });

  it('ignores the header, button and footer of a modal nested inside the top one', async () => {
    const { modal, pagina } = armarModal({ hoja: 100, encabezado: [100, 160], boton: [660, 708] });
    const anidado = armarModal({ hoja: 10, encabezado: [10, 20], boton: [30, 40], pie: [50, 60] }, 20009, pagina);
    anidado.modal.classList.add('overlay-hidden');
    // The nested one comes first in document order
    modal.querySelector('.ion-page')!.prepend(anidado.modal);

    expect(await mostrarYMedir()).toBe(160 + (500 - 136) / 2);
  });

  it('uses the top of the footer when the modal marks no button', async () => {
    armarModal({ hoja: 100, encabezado: [100, 160], pie: [700, 844] });

    expect(await mostrarYMedir()).toBe(160 + (540 - 136) / 2);
  });

  it('uses the bottom of the screen when the modal has neither marked button nor footer', async () => {
    armarModal({ hoja: 100, encabezado: [100, 160] });

    expect(await mostrarYMedir()).toBe(160 + (684 - 136) / 2);
  });

  it('skips the strip below the button when there is none, going above the sheet', async () => {
    armarModal({ hoja: 300, encabezado: [300, 360], pie: [400, 844] });
    altoBarra = 40;

    expect(await mostrarYMedir()).toBe(40 + (260 - 136) / 2);
  });

  it('centers the card of the payment modal, whose button sits inside the footer', async () => {
    // Zone of 684 px: from the header (80) to the button (764), not to the footer (748)
    armarModal({ hoja: 0, encabezado: [0, 80], pie: [748, 844], boton: [764, 812] });

    expect(await mostrarYMedir()).toBe(80 + (684 - 136) / 2);
  });

  it('moves the card when the sheet changes height', async () => {
    const { modal, cambiar } = armarModal(EDITAR_CLIENTE);
    expect(await mostrarYMedir()).toBe(392);

    cambiar({ hoja: 86, encabezado: [86, 149], boton: [353, 401] });
    emitir(modal, 'ionBreakpointDidChange');

    expect(posicion()).toBe(183);
  });

  it('centers the card on the screen when the only modal is dismissed, while it is still in the DOM', async () => {
    const { modal } = armarModal(EDITAR_CLIENTE);
    expect(await mostrarYMedir()).toBe(392);

    emitir(modal, 'ionModalDidDismiss');

    expect(modal.isConnected).toBe(true);
    expect(posicion()).toBeNull();
  });

  it('moves the card to the modal underneath when the top one is dismissed', async () => {
    armarModal(EDITAR_CLIENTE, 20001);
    const arriba = armarModal({ hoja: 100, encabezado: [100, 160], boton: [660, 708] }, 20002);
    expect(await mostrarYMedir()).toBe(342);

    emitir(arriba.modal, 'ionModalDidDismiss');

    expect(posicion()).toBe(392);
  });

  it('moves the card when the window is resized', async () => {
    const { cambiar } = armarModal(EDITAR_CLIENTE);
    expect(await mostrarYMedir()).toBe(392);

    cambiar({ hoja: 100, encabezado: [100, 160], boton: [660, 708] });
    window.dispatchEvent(new Event('resize'));

    expect(posicion()).toBe(342);
  });

  it('moves the card after the next render if the button moved but the sheet did not', async () => {
    const { cambiar } = armarModal({ ...EDITAR_CLIENTE, encabezado: [295, 362], boton: [566, 614] });
    expect(await mostrarYMedir()).toBe(396);

    // The progress bar of the header leaves once the failed save is over
    cambiar(EDITAR_CLIENTE);
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();

    expect(posicion()).toBe(392);
  });

  it('does not follow, after the next render, a sheet that is already moving away', async () => {
    const { cambiar } = armarModal(EDITAR_CLIENTE);
    expect(await mostrarYMedir()).toBe(392);

    cambiar({ hoja: 330, encabezado: [330, 393], boton: [597, 645] });
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();

    expect(posicion()).toBe(392);
  });

  /** Gives the modal an `ion-content` that scrolls in an element of its own, like the real one. */
  function agregarContenido(pagina: Element, getScrollElement?: () => Promise<HTMLElement>): HTMLElement {
    const desplazable = document.createElement('div');
    const contenido = document.createElementNS(SVG_NS, 'ion-content');
    Object.assign(contenido, { getScrollElement: getScrollElement ?? (async () => desplazable) });
    pagina.appendChild(contenido);
    return desplazable;
  }

  it('moves the card when the content of the modal scrolls, until the card leaves', async () => {
    const { pagina, cambiar } = armarModal(EDITAR_CLIENTE);
    const desplazable = agregarContenido(pagina);
    expect(await mostrarYMedir()).toBe(392);
    const primera = elementos();

    // 100 px up: the zone above the button (104 px) no longer holds the card
    cambiar({ ...EDITAR_CLIENTE, boton: [462, 510] });
    desplazable.dispatchEvent(new Event('scroll'));
    expect(posicion()).toBe(510 + (334 - 136) / 2);

    descartarAviso();
    cambiar(EDITAR_CLIENTE);
    desplazable.dispatchEvent(new Event('scroll'));
    expect(posicion(primera)).toBe(510 + (334 - 136) / 2);
  });

  it('does not listen to a scroll element that arrives after the card left', async () => {
    const { pagina } = armarModal(EDITAR_CLIENTE);
    let entregar!: (el: HTMLElement) => void;
    const desplazable = agregarContenido(pagina, () => new Promise((resolve) => (entregar = resolve)));
    const agregar = vi.spyOn(desplazable, 'addEventListener');
    await mostrarAviso(ERROR_CLIENTE);

    descartarAviso();
    entregar(desplazable);
    await vi.advanceTimersByTimeAsync(0);

    expect(agregar).not.toHaveBeenCalled();
  });

  it('shows the card and removes it on time, with no listeners left, when following the sheet fails', async () => {
    const { cambiar } = armarModal(EDITAR_CLIENTE);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => {
      throw new Error('frame boom');
    });

    await expect(mostrarAviso(ERROR_CLIENTE)).resolves.toBeUndefined();
    expect(posicion()).toBe(392);
    const mostrada = elementos();
    expect(mostrada.tarjeta.textContent).toContain('No se pudo guardar el cliente');

    vi.advanceTimersByTime(DURACION_ERROR_MS + DURACION_SALIDA_MS);
    expect(document.querySelector('.app-aviso-capa')).toBeNull();
    cambiar({ hoja: 100, encabezado: [100, 160], boton: [660, 708] });
    window.dispatchEvent(new Event('resize'));
    expect(posicion(mostrada)).toBe(392);
  });

  const SALIDAS: readonly (readonly [string, () => Promise<void>])[] = [
    ['its time is over', async () => void vi.advanceTimersByTime(DURACION_ERROR_MS + DURACION_SALIDA_MS)],
    ['descartarAviso is called', async () => descartarAviso()],
    ['another card replaces it', async () => mostrarAviso({ tipo: 'exito', mensaje: 'Abono registrado' })],
  ];

  it.each(SALIDAS)('stops following the sheet once %s', async (_caso, sacar) => {
    const { modal, cambiar } = armarModal(EDITAR_CLIENTE);
    expect(await mostrarYMedir()).toBe(392);
    const anterior = elementos();

    await sacar();
    expect(anterior.capa.isConnected).toBe(false);
    cambiar({ hoja: 100, encabezado: [100, 160], boton: [660, 708] });
    emitir(modal, 'ionBreakpointDidChange');
    emitir(modal, 'ionModalDidDismiss');
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();

    expect(posicion(anterior)).toBe(392);
  });

  it('keeps a single set of listeners after several cards in a row, and none after the last one', async () => {
    const activos = new Map<string, Set<unknown>>([
      ['ionBreakpointDidChange', new Set()],
      ['ionModalDidDismiss', new Set()],
      ['resize', new Set()],
    ]);
    for (const destino of [document, window] as EventTarget[]) {
      const agregar = destino.addEventListener.bind(destino);
      const quitar = destino.removeEventListener.bind(destino);
      vi.spyOn(destino, 'addEventListener').mockImplementation((tipo, escucha, opciones) => {
        activos.get(tipo)?.add(escucha);
        agregar(tipo, escucha!, opciones);
      });
      vi.spyOn(destino, 'removeEventListener').mockImplementation((tipo, escucha, opciones) => {
        activos.get(tipo)?.delete(escucha);
        quitar(tipo, escucha!, opciones);
      });
    }
    const cuenta = (): number[] => [...activos.values()].map((escuchas) => escuchas.size);

    await mostrarAviso(ERROR_CLIENTE);
    await mostrarAviso(ERROR_CLIENTE);
    await mostrarAviso(ERROR_CLIENTE);
    expect(cuenta()).toEqual([1, 1, 1]);

    descartarAviso();
    expect(cuenta()).toEqual([0, 0, 0]);
  });

  it('leaves the card centered, without rejecting, when measuring fails', async () => {
    const { pagina } = armarModal(EDITAR_CLIENTE);
    pagina.getBoundingClientRect = () => {
      throw new Error('measure boom');
    };

    await expect(mostrarAviso(ERROR_CLIENTE)).resolves.toBeUndefined();

    expect(posicion()).toBeNull();
  });

  it('goes back to the center when measuring fails while the card is visible', async () => {
    const { modal, pagina } = armarModal(EDITAR_CLIENTE);
    expect(await mostrarYMedir()).toBe(392);

    pagina.getBoundingClientRect = () => {
      throw new Error('measure boom');
    };
    emitir(modal, 'ionBreakpointDidChange');

    expect(posicion()).toBeNull();
  });
});

// Specs share the prototypes (the unit-test builder does not isolate them)
it('leaves the offsetHeight of jsdom as it was for the specs that run later', () => {
  expect(OFFSET_HEIGHT_DE_JSDOM?.get).toBeDefined();
  expect(Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')).toEqual(OFFSET_HEIGHT_DE_JSDOM);
  expect(document.createElement('div').offsetHeight).toBe(0);
});
