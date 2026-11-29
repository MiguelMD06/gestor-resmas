[MODO EJECUTOR]

# Verificación del bloque B4B.4-cierre-abono

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4b-ajustes-visuales\bloques\B4B.4-cierre-abono\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4b-4`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `src/app/cartera/ui/abono.modal.ts`, `src/app/cartera/ui/abono.modal.spec.ts`, `src/app/cartera/ui/resumen-abono.modal.ts`, `src/app/cartera/ui/resumen-abono.modal.spec.ts`, `src/app/clientes/ui/expediente.page.ts`, `src/app/clientes/ui/expediente.page.spec.ts`, `src/verificacion/b4-2/b4-2.verificacion.spec.ts`, `src/verificacion/b4-3/b4-3.verificacion.spec.ts`, `src/verificacion/b4-4/b4-4.verificacion.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/etapa-4.acceptance.spec.ts`, `e2e/cierre-abono.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`

## Criterios de aceptación

# Criterios de aceptación — B4B.4

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). La grabación de antes está en `planificacion/etapas/4b-ajustes-visuales/revision/b4b4-cierre-abono-antes.png`.

- C1: Al **Aceptar** un abono "A la deuda" que se guarda bien, muestreando cada ≈30 ms desde el toque hasta que no queda ningún `ion-modal` en el DOM, en ningún cuadro se ve el modal de abono: su `ion-modal` tiene `visibility: hidden` u opacidad 0, o no tiene ninguna parte dentro del viewport que no esté tapada por el resumen. El resumen baja con su animación normal (no desaparece de golpe).
- C2: Lo mismo con "Pagar todo" y con "A una factura".
- C3: La tarjeta "Abono registrado" aparece solo cuando ya no hay ningún `ion-modal` en el DOM y el expediente muestra la deuda nueva; desaparece sola como en el B4B.3.
- C4: Si registrar el abono falla, el resumen sigue abierto con su error y **Aceptar** habilitado, y al tocar **Volver a editar** el modal de abono se ve normal, con los datos que tenía. Cubierto con pruebas unitarias.
- C5: **Cancelar** del modal de abono y **Volver a editar** del resumen cierran con su animación de siempre; el modal de abono nunca queda oculto sin haberse guardado el abono.
- C6: La guarda de proceso sigue: dos toques en **Aceptar** registran un solo abono, y mientras guarda no se puede cerrar ninguno de los dos modales (reglas 2 y 3).
- C7: `e2e/cierre-abono.spec.ts` cubre C1, C2 y C3 y falla si se quita el ocultamiento del modal de abono.
  Cómo comprobarlo: quitar temporalmente el ocultamiento, correr la prueba, ver que falla y devolver el código a como estaba.
- C8: Las pruebas existentes siguen pasando (`npm run test:unit` y `npx playwright test --workers=1`); solo cambian las que dependían de la secuencia de cierre.
- C9: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` terminan con código 0 y el build no muestra advertencias.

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
