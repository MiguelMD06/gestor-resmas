# Retoma del bloque B4D.1 (intento 2)

El intento 1 de este bloque se cortó durante el turno del implementador porque al equipo se le acabó la memoria. No fue un fallo del trabajo: el proceso se detuvo desde fuera, antes de terminar y antes de correr la verificación.

## Qué quedó en el árbol (sin commit, sin probar)

- `src/app/shared/ui/aviso.ts` (122 líneas cambiadas): ubicación de la tarjeta y escuchas.
- `src/app/shared/ui/estilos/_aviso.scss`: tarjeta compacta.
- `src/app/shared/ui/aviso.spec.ts` (396 líneas nuevas): pruebas unitarias.
- El atributo `data-boton-principal` en `cliente.modal.ts`, `aporte.modal.ts`, `nueva-compra.modal.ts`, `resumen-venta.modal.ts` y `abono.modal.ts`.
- Archivos nuevos: `e2e/aviso-en-modales.spec.ts`, `e2e/helpers/falla-escritura.ts` y `e2e/helpers/zona-aviso.ts`.

Faltaba, al menos: actualizar `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts` y `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts` (criterios C10 y C11), y correr la verificación completa.

## Qué hacer

1. Lee la tarea completa (abajo). Después revisa lo que ya está en el árbol con `git diff` y los archivos nuevos, **contra la tarea y cada criterio**: no des nada por bueno porque ya esté escrito. Corrige lo que no cumpla.
2. Termina lo que falta.
3. Corre la verificación de la tarea. Para no volver a agotar la memoria, corre los comandos de Playwright uno a la vez (nunca dos instancias en paralelo) y no dejes servidores ni navegadores abiertos.
4. En tu reporte, separa lo que ya estaba y conservaste, lo que corregiste de lo que estaba y lo que agregaste.
