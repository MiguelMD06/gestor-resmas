export type TipoAviso = 'exito' | 'error';

export const OPCIONES_AVISO = {
  exito: {
    duration: 2500,
    color: 'success',
    position: 'bottom',
  },
  error: {
    duration: 3000,
    color: 'danger',
    position: 'top',
  },
} as const;
