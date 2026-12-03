# Retoma (intento 2)

El intento 1 de este bloque se cortó a mitad del turno del implementador porque el sistema se quedó sin memoria. **El trabajo hecho sigue en el árbol, sin verificar y posiblemente a medias**: hay cambios en `e2e/cierre-abono.spec.ts`, `e2e/vender.spec.ts`, `src/app/cartera/ui/abono.modal.ts` y su `.spec.ts`, `src/app/cartera/ui/resumen-abono.modal.ts` y su `.spec.ts`, `src/app/ventas/ui/resumen-venta.modal.ts` y su `.spec.ts`, y `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`.

Qué hacer:

1. Mira `git diff` de esos archivos y compáralo con la tarea de abajo, punto por punto. No descartes lo que ya está bien; no empieces de cero.
2. Completa lo que falte y corrige lo que esté a medias o no cumpla los criterios (C1–C10).
3. Corre los comandos de verificación y espera a que termine cada uno.

Para ahorrar memoria: corre los comandos de uno en uno, nunca dos a la vez, y las e2e siempre con `--workers=1`.
