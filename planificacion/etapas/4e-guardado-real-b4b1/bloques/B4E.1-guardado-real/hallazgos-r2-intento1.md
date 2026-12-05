[MODO EJECUTOR]

# Hallazgos de la verificación (ronda 2)

Corrige solo esto. Archivos permitidos: `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`. No modifiques `e2e/verificacion/b4e-1`.

## Criterios que no se cumplen
- C5: El archivo de re-verificación dice que el implementador no cambió ningún archivo en esta ronda, y `git diff --stat` lo confirma: sigue siendo el mismo diff (145 inserciones, 28 borrados) y `src/` no se tocó. En una copia temporal nueva (puerto 4301, fuera del repo) quité `guardando() ||` del `[disabled]` de `btn-cancelar-abono` (abono.modal.ts:81 quedó `[disabled]="abriendoResumen() || cerrando()"`) y corrí `npx playwright test e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts -g "C1, C2" --workers=1`: 1 passed. La prueba no falla, así que la comprobación que pide el criterio sigue sin cumplirse. Causa: `abriendoResumen()` mantiene Cancelar deshabilitado durante todo el resumen del abono (abono.modal.ts:815-873), antes de pulsar Aceptar. Las demás partes de C5 siguen cumpliéndose (fondo transparente, mismo color que habilitado, opacidad < 1, un solo INSERT y una `tarjeta-abono`).

## Hallazgos bloqueantes
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:392` (C5): El hallazgo de la ronda 1 sigue abierto porque no hubo ningún cambio. La medición de `btn-cancelar-abono` no depende de `guardando()`. Reproducción: en una copia, dejar `[disabled]="abriendoResumen() || cerrando()"` en src/app/cartera/ui/abono.modal.ts:81 y correr `npx playwright test e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts -g "C1, C2"`; la prueba pasa. El criterio, tal como está redactado, no se puede satisfacer mientras `abriendoResumen()` cubra el mismo estado. Debe decidirlo el orquestador: reformular C5 y su comprobación (la prueba mide el bloqueo real por `abriendoResumen` mientras el guardado está retenido) o cambiar la app.

## Detalles (corrige solo si es barato)
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:395` (C5): El `poll` no comprueba que Cancelar estuviera habilitado antes de Aceptar, así que no distingue el bloqueo por guardado del bloqueo por resumen abierto. Es el mismo origen que el hallazgo bloqueante.
