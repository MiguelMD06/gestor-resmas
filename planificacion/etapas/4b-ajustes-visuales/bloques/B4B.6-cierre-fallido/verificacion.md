[MODO EJECUTOR]

# Verificación del bloque B4B.6-cierre-fallido

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4b-ajustes-visuales\bloques\B4B.6-cierre-fallido\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `src/verificacion/b4b-6`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `src/app/cartera/ui/resumen-abono.modal.ts`, `src/app/cartera/ui/resumen-abono.modal.spec.ts`, `src/app/cartera/ui/abono.modal.ts`, `src/app/cartera/ui/abono.modal.spec.ts`, `src/app/ventas/ui/resumen-venta.modal.ts`, `src/app/ventas/ui/resumen-venta.modal.spec.ts`, `src/verificacion/b4b-5/b4b-5.verificacion.spec.ts`, `src/verificacion/b4-2/b4-2.verificacion.spec.ts`, `src/verificacion/b4-3/b4-3.verificacion.spec.ts`, `e2e/cierre-abono.spec.ts`, `e2e/vender.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/estilos-compartidos.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`, `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`, `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`

## Criterios de aceptación

# Criterios de aceptación — B4B.6

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

**Alcance de la verificación (pedido de Miguel):** revisa **solo los cambios de este bloque** (`git diff` sobre los archivos de la tarea) y lo que usa directamente esos cambios (quién abre estos modales y las pruebas que los cubren). No audites el resto de la aplicación ni propongas mejoras fuera de estos archivos; un hallazgo fuera de ese alcance va como detalle no bloqueante, solo si lo rompe este cambio.

Tus pruebas van en `src/verificacion/b4b-6/` (Vitest; se corren con `npm run test:unit`).

- C1: Resumen del abono: mientras `registrar` está en curso, mientras el `dismiss` de `aceptar()` está pendiente y cuando resuelve `true`, `falloCierre()` es falso y no existen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono`.
- C2: Resumen del abono: si el `dismiss` de `aceptar()` rechaza o resuelve `false`, `falloCierre()` pasa a verdadero y se ven la nota "Abono registrado" (`role="status"`) y **Cerrar** habilitado; **Aceptar** y **Volver a editar** siguen deshabilitados con `aria-disabled="true"`.
- C3: Resumen del abono: `cerrarTrasGuardar()` con `falloCierre()` falso no llama `dismiss`; con verdadero, dos toques con el primero en curso → un solo `dismiss({ guardado: true }, ROL_GUARDADO)`, con `aria-busy="true"` y `aria-disabled="true"` mientras cierra; si vuelve a fallar (rechazo o `false`), **Cerrar** queda habilitado; `registrar` se llamó una sola vez.
- C4: Modal de abono restaurado con `abonoRegistrado()` verdadero (por `dismiss` rechazado o `false` en `abrirResumen()`, por `onDidDismiss` del resumen rechazado tras `alGuardar()`, y por `dismiss` rechazado o `false` en `cancelar()`): se ve `mensaje-abono-registrado` ("Abono registrado", `role="status"`) y `btn-cancelar-abono` dice "Cerrar".
- C5: Con `abonoRegistrado()` verdadero quedan deshabilitados, con `aria-disabled="true"` donde aplique, en los tres modos: segmento de modo, grupo de facturas y sus radios (primera, segunda y última), monto, monto de "Pagar todo", segmento de medio, `btn-fecha-abono` y `btn-revisar-abono`; llamar a `onModoChange`, `seleccionarFactura`, `onMedioChange`, `abrirSelectorFecha` y `onFechaSeleccionada` no cambia el estado ni abre el selector; tras `alGuardar` el selector de fecha está cerrado.
- C6: Modal de abono: dos llamadas seguidas a `cancelar()` con `abonoRegistrado()` verdadero → un solo `dismiss({ guardado: true }, ROL_GUARDADO)`; `btn-cancelar-abono` deshabilitado y con `aria-busy="true"` mientras cierra; si el cierre tuvo éxito no se restaura la visibilidad. `canDismiss` del `ion-modal` devuelve falso con `ROL_CANCELAR` y `abonoRegistrado()` verdadero, y verdadero con `ROL_GUARDADO`.
- C7: Sin abono registrado (estado inicial, error al guardar, **Volver a editar**) el modal de abono no muestra la nota, el botón dice "Cancelar", los campos están habilitados y `canDismiss` acepta `ROL_CANCELAR` como antes.
- C8: Resumen de venta: en una venta normal (`dismiss` pendiente o resuelto `true`) no existen `mensaje-venta-registrada` ni `btn-cerrar-resumen-venta`; si el `dismiss` con `ROL_GUARDADO` rechaza o resuelve `false`, se ven "Venta registrada" (`role="status"`) y **Cerrar** habilitado; dos toques → un solo `dismiss`; reintento fallido deja **Cerrar** habilitado; la venta se registra una sola vez. El camino de error (`ROL_ERROR`) no cambia.
- C9: `e2e/cierre-abono.spec.ts`: en los cierres normales ("A la deuda" y "Pagar todo") nunca aparecen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono` en ningún cuadro, y el cierre sigue en un solo movimiento (las comprobaciones que ya tenía siguen pasando).
- C10: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan; solo cambiaron archivos permitidos, y las pruebas existentes que cambiaron son las que asertaban la nota o el botón con el comportamiento viejo.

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
