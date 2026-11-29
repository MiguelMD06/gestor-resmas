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
  svg.setAttribute('width', '28');
  svg.setAttribute('height', '28');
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
    };

    avisoActivo = estado;
  } catch {
    // Never propagate DOM creation/insertion errors to callers
  }
}
