export type OpcionesAviso =
  | {
      readonly tipo: 'exito';
      readonly mensaje: string;
    }
  | {
      readonly tipo: 'error';
      readonly titulo: string;
      readonly mensaje: string;
    };

export const DURACION_EXITO_MS = 1200;
export const DURACION_ERROR_MS = 3000;
export const DURACION_SALIDA_MS = 200;

const SVG_NS = 'http://www.w3.org/2000/svg';

interface AvisoActivo {
  readonly capa: HTMLElement;
  readonly timerSalida: ReturnType<typeof setTimeout>;
  timerEliminar: ReturnType<typeof setTimeout> | null;
  dejarDeSeguir: () => void;
}

/** Vertical strip of the screen, in viewport pixels. */
interface Espacio {
  readonly inicio: number;
  readonly fin: number;
}

let avisoActivo: AvisoActivo | null = null;
let listenerRegistrado = false;

function asegurarListenerModal(): void {
  if (listenerRegistrado || typeof document === 'undefined') {
    return;
  }
  listenerRegistrado = true;
  document.addEventListener('ionModalWillPresent', () => {
    descartarAviso();
  });
}

function crearSvgIcono(tipo: OpcionesAviso['tipo']): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  if (tipo === 'exito') {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M20 6L9 17l-5-5');
    svg.appendChild(path);
  } else {
    const line1 = document.createElementNS(SVG_NS, 'path');
    line1.setAttribute('d', 'M18 6L6 18');
    const line2 = document.createElementNS(SVG_NS, 'path');
    line2.setAttribute('d', 'M6 6l12 12');
    svg.appendChild(line1);
    svg.appendChild(line2);
  }

  return svg;
}

function construirTarjeta(opciones: OpcionesAviso): { capa: HTMLElement; tarjeta: HTMLElement } {
  const capa = document.createElement('div');
  capa.className = 'app-aviso-capa';

  const tarjeta = document.createElement('div');
  tarjeta.className = `app-aviso-tarjeta app-aviso-tarjeta--${opciones.tipo}`;
  tarjeta.setAttribute('data-testid', 'tarjeta-aviso');
  tarjeta.setAttribute('data-tipo-aviso', opciones.tipo);

  if (opciones.tipo === 'exito') {
    tarjeta.setAttribute('role', 'status');
    tarjeta.setAttribute('aria-live', 'polite');
  } else {
    tarjeta.setAttribute('role', 'alert');
  }

  const icono = document.createElement('div');
  icono.className = 'app-aviso-icono';
  icono.setAttribute('aria-hidden', 'true');
  icono.appendChild(crearSvgIcono(opciones.tipo));
  tarjeta.appendChild(icono);

  const titulo = document.createElement('p');
  titulo.className = 'app-aviso-titulo';
  titulo.textContent = opciones.tipo === 'exito' ? opciones.mensaje : opciones.titulo;
  tarjeta.appendChild(titulo);

  if (opciones.tipo === 'error') {
    const detalle = document.createElement('p');
    detalle.className = 'app-aviso-detalle';
    detalle.textContent = opciones.mensaje;
    tarjeta.appendChild(detalle);
  }

  capa.appendChild(tarjeta);
  return { capa, tarjeta };
}

/** The presented `ion-modal` with the highest z-index, leaving out the one that just closed. */
function modalDeArriba(modalCerrado: EventTarget | null): HTMLElement | null {
  let arriba: HTMLElement | null = null;
  let zArriba = Number.NEGATIVE_INFINITY;

  for (const modal of Array.from(document.querySelectorAll<HTMLElement>('ion-modal'))) {
    if (modal === modalCerrado || modal.classList.contains('overlay-hidden')) {
      continue;
    }
    const z = Number.parseInt(getComputedStyle(modal).zIndex, 10) || 0;
    if (z >= zArriba) {
      arriba = modal;
      zArriba = z;
    }
  }

  return arriba;
}

/** First match that belongs to `modal` itself and not to a modal nested in it. */
function elementoDelModal(modal: HTMLElement, selector: string): HTMLElement | null {
  const candidatos = Array.from(modal.querySelectorAll<HTMLElement>(selector));
  return candidatos.find((el) => el.closest('ion-modal') === modal) ?? null;
}

function altoBarraEstado(capa: HTMLElement): number {
  const medida = document.createElement('div');
  medida.className = 'app-aviso-medida-barra';
  capa.appendChild(medida);
  try {
    return medida.getBoundingClientRect().height;
  } finally {
    medida.remove();
  }
}

/** The component of the modal, which Ionic lays out as the visible sheet. */
function paginaDelModal(modal: HTMLElement): Element | null {
  return Array.from(modal.children).find((hijo) => hijo.classList.contains('ion-page')) ?? null;
}

/**
 * Strips where the card does not cover the header or the main button of `modal`,
 * in order of preference.
 */
function espaciosLibres(modal: HTMLElement, barraEstado: number): Espacio[] {
  const pagina = paginaDelModal(modal);
  if (!pagina) {
    return [];
  }

  const altoPantalla = window.innerHeight;
  const bordeHoja = pagina.getBoundingClientRect().top;
  const finEncabezado = elementoDelModal(modal, 'ion-header')?.getBoundingClientRect().bottom ?? bordeHoja;
  const boton = elementoDelModal(modal, '[data-boton-principal]')?.getBoundingClientRect();
  const limite = boton ?? elementoDelModal(modal, 'ion-footer')?.getBoundingClientRect();

  const sobreElBoton = { inicio: finEncabezado, fin: Math.min(limite?.top ?? altoPantalla, altoPantalla) };
  // Scrolling the content can take the button behind the header
  const bajoElBoton = boton ? [{ inicio: Math.max(boton.bottom, finEncabezado), fin: altoPantalla }] : [];
  const sobreLaHoja = { inicio: barraEstado, fin: Math.min(bordeHoja, altoPantalla) };

  return [sobreElBoton, ...bajoElBoton, sobreLaHoja];
}

function altoDe(espacio: Espacio): number {
  return espacio.fin - espacio.inicio;
}

/**
 * Top of a card centered in the first strip that holds it, or else in the tallest one
 * without leaving the screen: its top, where the title is, is what is kept if it is taller.
 */
function posicionEnEspacios(espacios: readonly Espacio[], altoTarjeta: number, barraEstado: number): number {
  const destino =
    espacios.find((espacio) => altoTarjeta <= altoDe(espacio)) ??
    espacios.reduce((mayor, espacio) => (altoDe(espacio) > altoDe(mayor) ? espacio : mayor));

  const centrada = destino.inicio + (altoDe(destino) - altoTarjeta) / 2;
  return Math.max(Math.min(centrada, window.innerHeight - altoTarjeta), barraEstado);
}

/**
 * Moves the card to the free zone of the top modal. Without a modal, or if
 * measuring fails, the card stays centered on the screen.
 */
function ubicarTarjeta(capa: HTMLElement, tarjeta: HTMLElement, modalCerrado: EventTarget | null = null): void {
  let arriba: number | null = null;
  try {
    const modal = modalDeArriba(modalCerrado);
    const barraEstado = altoBarraEstado(capa);
    const espacios = modal ? espaciosLibres(modal, barraEstado) : [];
    if (espacios.length > 0) {
      arriba = posicionEnEspacios(espacios, tarjeta.offsetHeight, barraEstado);
    }
  } catch {
    arriba = null;
  }

  capa.style.alignItems = arriba === null ? '' : 'flex-start';
  capa.style.paddingTop = arriba === null ? '' : '0px';
  tarjeta.style.marginTop = arriba === null ? '' : `${arriba}px`;
}

/** Top of the sheet of the top modal, or null without one or if measuring fails. */
function bordeDeLaHoja(): number | null {
  try {
    const modal = modalDeArriba(null);
    return (modal && paginaDelModal(modal)?.getBoundingClientRect().top) ?? null;
  } catch {
    return null;
  }
}

/**
 * Calls `alDesplazar` when the content of an open modal scrolls; returns how to stop.
 * `ion-content` scrolls inside its shadow root and that event never reaches the document.
 */
function escucharDesplazamiento(alDesplazar: () => void): () => void {
  const desplazables: HTMLElement[] = [];
  let activo = true;

  const escuchar = async (contenido: HTMLIonContentElement): Promise<void> => {
    try {
      const desplazable = await contenido.getScrollElement();
      if (activo) {
        desplazable.addEventListener('scroll', alDesplazar);
        desplazables.push(desplazable);
      }
    } catch {
      // Without its scroll element, the card just does not follow this content
    }
  };
  document.querySelectorAll<HTMLIonContentElement>('ion-modal ion-content').forEach((el) => void escuchar(el));

  return () => {
    activo = false;
    desplazables.forEach((el) => el.removeEventListener('scroll', alDesplazar));
  };
}

/** Keeps the card placed while the sheet, its content or the screen moves; returns how to stop. */
function seguirHoja(capa: HTMLElement, tarjeta: HTMLElement): () => void {
  const reubicar = (): void => ubicarTarjeta(capa, tarjeta);
  const alCerrarModal = (evento: Event): void => ubicarTarjeta(capa, tarjeta, evento.target);

  // The caller leaves its busy state right after showing the card (the progress bar of the
  // header goes away): measure again after that render, unless the sheet is already moving
  const hojaAlSalir = bordeDeLaHoja();
  let cuadro = requestAnimationFrame(() => {
    cuadro = requestAnimationFrame(() => {
      if (bordeDeLaHoja() === hojaAlSalir) {
        reubicar();
      }
    });
  });

  document.addEventListener('ionBreakpointDidChange', reubicar);
  document.addEventListener('ionModalDidDismiss', alCerrarModal);
  window.addEventListener('resize', reubicar);
  const dejarDeEscucharDesplazamiento = escucharDesplazamiento(reubicar);

  return () => {
    cancelAnimationFrame(cuadro);
    document.removeEventListener('ionBreakpointDidChange', reubicar);
    document.removeEventListener('ionModalDidDismiss', alCerrarModal);
    window.removeEventListener('resize', reubicar);
    dejarDeEscucharDesplazamiento();
  };
}

export function descartarAviso(): void {
  const actual = avisoActivo;
  avisoActivo = null;
  if (!actual) {
    return;
  }
  clearTimeout(actual.timerSalida);
  if (actual.timerEliminar !== null) {
    clearTimeout(actual.timerEliminar);
  }
  actual.dejarDeSeguir();
  try {
    actual.capa.remove();
  } catch {
    // Ignore DOM removal errors
  }
}

export async function mostrarAviso(opciones: OpcionesAviso): Promise<void> {
  if (typeof document === 'undefined') {
    return;
  }

  asegurarListenerModal();
  descartarAviso();

  try {
    const { capa, tarjeta } = construirTarjeta(opciones);
    document.body.appendChild(capa);

    const duracionVisible = opciones.tipo === 'exito' ? DURACION_EXITO_MS : DURACION_ERROR_MS;
    const estado: AvisoActivo = {
      capa,
      timerSalida: setTimeout(() => {
        if (avisoActivo !== estado) {
          return;
        }
        tarjeta.classList.add('app-aviso-tarjeta--saliendo');
        estado.timerEliminar = setTimeout(() => {
          if (avisoActivo === estado) {
            descartarAviso();
          }
        }, DURACION_SALIDA_MS);
      }, duracionVisible),
      timerEliminar: null,
      dejarDeSeguir: () => undefined,
    };

    // Active before placing it: if that fails, the card still shows its text and leaves on time
    avisoActivo = estado;
    ubicarTarjeta(capa, tarjeta);
    estado.dejarDeSeguir = seguirHoja(capa, tarjeta);
  } catch {
    // Never propagate DOM creation/insertion errors to callers
  }
}
