[MODO EJECUTOR]

# Verificación del bloque B4B.5-revision-pr32

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4b-ajustes-visuales\bloques\B4B.5-revision-pr32\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `src/verificacion/b4b-5`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `src/app/clientes/ui/expediente.page.ts`, `src/app/clientes/ui/expediente.page.spec.ts`, `src/app/ventas/ui/vender.page.ts`, `src/app/ventas/ui/vender.page.spec.ts`, `src/app/cartera/ui/abono.modal.ts`, `src/app/cartera/ui/abono.modal.spec.ts`, `src/app/cartera/ui/resumen-abono.modal.ts`, `src/app/cartera/ui/resumen-abono.modal.spec.ts`, `src/app/cartera/ui/abono-ui.helpers.spec.ts`, `src/app/clientes/ui/clientes.page.spec.ts`, `src/app/inventario/ui/nueva-compra.modal.spec.ts`, `src/verificacion/b4-2/b4-2.verificacion.spec.ts`, `src/verificacion/b4-3/b4-3.verificacion.spec.ts`, `src/verificacion/b4-4/b4-4.verificacion.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/vender.spec.ts`, `e2e/cierre-abono.spec.ts`, `e2e/estilos-compartidos.spec.ts`, `e2e/verificacion/b4b-1/*.ts`, `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`, `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`

## Criterios de aceptación

# Criterios de aceptación — B4B.5

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Tus pruebas van en `src/verificacion/b4b-5/` (Vitest; se corren con `npm run test:unit`).

- C1: Expediente: abono guardado (`onDidDismiss` con `ROL_GUARDADO`) y `cargarExpediente` falla → aparece la tarjeta con el texto "Abono registrado" y también el mensaje de error de carga con el botón **Reintentar**. Con recarga exitosa, la tarjeta sale igual que antes. Con `ROL_CANCELAR`, no hay tarjeta.
- C2: Vender: venta guardada y `cargarDatos` falla → tarjeta "Venta registrada" y el error de carga con **Reintentar**; el formulario quedó reiniciado (sin líneas). Cancelar no muestra tarjeta.
- C3: Modal de abono: si `modalCtrl.dismiss` rechaza después de `ocultarModalParaCierre()`, tanto en `abrirResumen()` (abono guardado) como en `cancelar()` (con `abonoRegistrado()` verdadero), el `ion-modal` queda sin `visibility`, `opacity` ni `pointer-events` en línea y con `animated` igual al valor previo. Con `dismiss` exitoso, sigue oculto. Después de restaurado, **Cancelar** vuelve a intentar `dismiss` con `ROL_GUARDADO` y `registrar` no se vuelve a llamar.
- C4: Resumen del abono: `registrar` resuelve y `dismiss` rechaza → se ve la nota "Abono registrado" (texto exacto), **Aceptar** y **Volver a editar** deshabilitados y **Cerrar** visible y habilitado. **Cerrar** llama `dismiss({ guardado: true }, ROL_GUARDADO)`; dos toques seguidos con el primero en curso producen una sola llamada; mientras cierra, **Cerrar** tiene `disabled`, `aria-disabled="true"` y `aria-busy="true"`; si vuelve a fallar, **Cerrar** queda habilitado otra vez. `registrar` se llamó una sola vez en todo el flujo. Con `dismiss` exitoso en el primer intento no se ve **Cerrar** antes de guardar.
- C5: Vender: si `onDidDismiss()` rechaza con la venta ya guardada (`alGuardar` llamado), se muestra "Venta registrada" y nunca "No se pudo abrir"; también si la recarga pendiente falla. Si rechaza sin venta guardada, se muestra el error "No se pudo abrir" con su mensaje, como antes.
- C6: **Confirmar venta** (`btn-confirmar-venta`) tiene `aria-busy="true"` mientras `abriendoResumen()` o `guardando()` y no tiene el atributo en reposo. La e2e de estilos sigue viéndolo lima con opacidad 0,6 mientras abre el resumen, no gris.
- C7: En `expediente.page.ts` no queda ningún `void descartarAviso()`.
- C8: `resumen-abono.modal.ts` usa `inject(CLOCK)` sin `optional`, y `formatearFecha` no tiene respaldo a `formatearFechaHoraLegible`. Montar el resumen sin proveer `CLOCK` falla con error de inyección (no cae en silencio a la fecha completa).
- C9: `abono.modal.spec.ts`, `expediente.page.spec.ts`, `vender.page.spec.ts`, `clientes.page.spec.ts` y `nueva-compra.modal.spec.ts` llaman `descartarAviso()` en `afterEach`; al terminar cada prueba no queda `[data-testid="tarjeta-aviso"]` en `document.body`.
- C10: `abono-ui.helpers.spec.ts` prueba `2026-11-20 23:59:59` → `Hoy · 11:59 p. m.` y `2026-11-21 00:00:00` → `21 nov 2026 · 12:00 a. m.` (con `ahora` = 2026-11-20 12:00).
- C11: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan. Solo cambiaron archivos de las rutas permitidas, y las pruebas existentes que cambiaron son las que asertaban el comportamiento viejo de R2, R6 u R8.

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
