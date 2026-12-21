[MODO EJECUTOR]

# Verificación del bloque B4E.1-guardado-real

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4e-guardado-real-b4b1\bloques\B4E.1-guardado-real\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4e-1`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
2. Cada criterio se comprueba ejecutando algo de verdad (una prueba, un
   comando, una petición). Solo si no se puede ejecutar, se comprueba leyendo
   el código, y la evidencia lo dice. La evidencia nombra qué corriste y qué
   salió. Nunca inventes un resultado.
3. Intenta romperlo aunque el criterio no lo nombre: valor límite exacto, el
   segundo y el último elemento (no solo el primero), repetir la acción, fallo
   de red, datos de otro usuario y otro rol.
4. Revisa también las pruebas que escribió el implementador. Es un hallazgo
   bloqueante si:
   - una prueba no ejercita la función que nombra su título;
   - un rechazo esperado no se acota al error exacto (código o mensaje), por
     ejemplo un `toThrow()` o `rejects.toThrow()` a secas;
   - hay un `try/catch` sin una aserción que falle si no se lanza el error;
   - un caso límite no se prueba con el valor límite exacto.
5. Los archivos que el implementador podía tocar son: `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 --workers=1 && npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 --repeat-each=3 --workers=2`

## Criterios de aceptación

- C1: En `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts` no queda ninguna asignación a `disabled` ni `setAttribute`/`removeAttribute` de `aria-busy` o `disabled` hecha por la prueba sobre botones de la app.
  Cómo comprobarlo: `rg -n "disabled\s*=|aria-busy|setAttribute|removeAttribute" e2e/verificacion/b4b-1` y leer cada resultado.
- C2: **Aceptar** del resumen de venta (`btn-aceptar-venta`) se mide mientras el `INSERT INTO ventas` real está demorado: deshabilitado, `aria-busy="true"`, mismo fondo que habilitado y opacidad efectiva 0,6 ± 0,01. **Volver a editar** (`btn-volver-editar`) se mide en ese mismo momento con borde `rgb(58, 61, 68)`, texto `rgb(107, 111, 120)`, fondo `rgba(0, 0, 0, 0)` y opacidad 1.
  Cómo comprobarlo: leer la prueba; una prueba del verificador comprueba, con la escritura detenida, que el `INSERT INTO ventas` aún no se aplicó cuando se miden los botones.
- C3: La demora se libera desde la prueba, no con un tiempo fijo: no hay `waitForTimeout`, `setTimeout` con tiempo fijo dentro de `evaluate`, `page.clock` ni bucles con espera fija. Si la app dejara de deshabilitar **Aceptar** o de poner `aria-busy` al guardar, la prueba falla.
  Cómo comprobarlo: en una copia temporal del repositorio (fuera del árbol de trabajo), quitar `[attr.aria-busy]` de `btn-aceptar-venta` en `src/app/ventas/ui/resumen-venta.modal.ts` y confirmar que la prueba de `b4b-1` falla; repetir quitando `guardando() ||` de su `[disabled]`. No modificar `src/` en el repositorio real.
- C4: Tras liberar la demora, la venta termina sola: el modal del resumen se cierra y queda una sola venta nueva para Ana Pérez (un solo `INSERT INTO ventas` aplicado).
- C5: `btn-cancelar-abono` se mide en su estado deshabilitado real, con el resumen del abono abierto y el `INSERT INTO abonos` real demorado (abono válido aceptado en el resumen del abono): fondo `rgba(0, 0, 0, 0)`, mismo color que habilitado y opacidad efectiva menor que 1. Tras liberar, el abono queda registrado una sola vez. Con el resumen abierto, la app lo deshabilita por `abriendoResumen()` y, mientras guarda, también por `guardando()`: las dos condiciones se solapan, así que la prueba no tiene que distinguir cuál lo deshabilita.
  Cómo comprobarlo: leer la prueba; en una copia temporal fuera del repositorio, quitar el `[disabled]` completo de `btn-cancelar-abono` en `src/app/cartera/ui/abono.modal.ts` y confirmar que la prueba falla. No se exige que falle al quitar solo `guardando() ||` (cubierto por `abriendoResumen()`, ver `abono.modal.ts:815-873`).
- C6: Las demás mediciones (C1 con aporte, compra y abono con monto mayor que la deuda; C4 de aporte, Cancelar y Volver habilitados), sus aserciones y las etiquetas de `BOTONES_MEDICION` siguen iguales. No cambia ningún archivo fuera de `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`.
- C7: `npm run lint` y `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 --workers=1` pasan, y las mismas pruebas pasan tres veces seguidas en paralelo (`--repeat-each=3 --workers=2`).

## Respuesta

Responde con el formato JSON pedido:

- `veredicto`: `APROBADO` solo si todos los criterios se cumplen y no hay
  hallazgos bloqueantes; si no, `CAMBIOS`.
- `criterios`: uno por cada id de arriba, sin omitir ninguno, con `cumple` y
  `evidencia` (qué corriste y qué salió).
- `hallazgos`: cada uno con `archivo`, `linea` si aplica, `criterio` (el id, o
  vacío si no corresponde a uno), `bloqueante` y una `descripcion` concreta:
  qué falla y cómo reproducirlo. Es bloqueante todo lo que incumple un
  criterio, rompe algo o es un riesgo; es un detalle lo que no cambia el
  comportamiento.
- `resumen`: una o dos frases.
