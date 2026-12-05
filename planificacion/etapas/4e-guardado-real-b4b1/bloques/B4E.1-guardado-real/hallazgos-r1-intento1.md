[MODO EJECUTOR]

# Hallazgos de la verificación (ronda 1)

Corrige solo esto. Archivos permitidos: `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`. No modifiques `e2e/verificacion/b4e-1`.

## Criterios que no se cumplen
- C5: La copia temporal sin `guardando() ||` en el `[disabled]` de `btn-cancelar-abono` (abono.modal.ts línea 81) SIGUE PASANDO la prueba (1 passed), así que la comprobación pedida por el criterio no se cumple. Causa: `abriendoResumen()` es true durante todo el resumen del abono (abono.modal.ts:815-873), así que Cancelar ya está deshabilitado antes de pulsar Aceptar (mi prueba lo confirmó: `not.toHaveAttribute('disabled')` falló antes del clic). Quitando también `abriendoResumen() ||` la prueba sí falla. Las demás partes de C5 sí se cumplen: fondo rgba(0, 0, 0, 0), color igual al habilitado, opacidad < 1, y tras liberar un solo INSERT, una `tarjeta-abono` y, en mi prueba, filas en `abonos` = 1 con 0 aplicadas mientras estaba retenido.

## Hallazgos bloqueantes
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:392` (C5): La medición de `btn-cancelar-abono` no depende de `guardando()`. `abriendoResumen()` mantiene Cancelar deshabilitado todo el tiempo que el resumen del abono está abierto, antes de pulsar Aceptar. En una copia temporal, quitar `guardando() ||` del `[disabled]` en src/app/cartera/ui/abono.modal.ts:81 deja la prueba en verde; solo falla si también se quita `abriendoResumen() ||`. Para reproducirlo, aplica esa edición en una copia y corre `npx playwright test e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts -g "C1, C2"`. La prueba debería comprobar que Cancelar estaba habilitado antes del guardado, pero ese estado no existe mientras el resumen está abierto. Por eso el criterio, tal como está redactado, no es satisfacible por esta vía. Debe decidirlo el orquestador: ajustar el criterio y la tarea (medir sobre el estado real `abriendoResumen`) o cambiar la app.

## Detalles (corrige solo si es barato)
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:395` (C5): El `poll` de Cancelar del abono comprueba `disabled: true` y `escrituras: 1`, pero no que Cancelar estuviera habilitado antes de pulsar Aceptar. Por eso no distingue el bloqueo por guardado del bloqueo por resumen abierto (mismo origen que el hallazgo bloqueante).
- `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts:177` (C1): Esta prueba adversarial, que ya existía y no se tocó, sigue forzando `disabled` y `aria-busy` con `evaluate` (líneas 177, 186, 235-238). El criterio C1 solo nombra la prueba de verificación, pero el comando sugerido (`rg ... e2e/verificacion/b4b-1`) devuelve esos resultados.
- `e2e/verificacion/b4e-1/b4e-1.verificador.spec.ts`: Archivos del verificador, creados dentro de la ruta permitida (e2e/verificacion/b4e-1): 2 pruebas que retienen `INSERT INTO ventas (` e `INSERT INTO abonos (` con una promesa liberada por la prueba y comprueban con `jeep.query` que no hay filas aplicadas mientras se mide. Se quedan en el repositorio como untracked. No quedaron servidores ni archivos temporales: la copia temporal (/tmp/vrfb4e1.p3tz) fue eliminada.
