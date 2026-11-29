[MODO EJECUTOR]

# Verificación del bloque B4B.2-expediente-hoy-avisos

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4b-ajustes-visuales\bloques\B4B.2-expediente-hoy-avisos\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4b-2`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `src/app/shared/ui/aviso.ts`, `src/app/shared/ui/aviso.spec.ts`, `src/verificacion/b4-2/b4-2.verificacion.spec.ts`, `src/app/shared/ui/aviso-opciones.ts`, `src/app/shell/tabs.page.ts`, `src/app/shell/tabs.page.spec.ts`, `src/app/cartera/ui/abono-ui.helpers.ts`, `src/app/cartera/ui/abono-ui.helpers.spec.ts`, `src/app/clientes/ui/expediente.page.ts`, `src/app/clientes/ui/expediente.page.spec.ts`, `src/app/cartera/ui/abono.modal.ts`, `src/app/cartera/ui/abono.modal.spec.ts`, `src/app/cartera/ui/resumen-abono.modal.ts`, `src/app/cartera/ui/resumen-abono.modal.spec.ts`, `src/app/clientes/ui/cliente.modal.ts`, `src/app/clientes/ui/cliente.modal.spec.ts`, `src/app/clientes/ui/clientes.page.ts`, `src/app/clientes/ui/clientes.page.spec.ts`, `src/app/finanzas/ui/aporte.modal.ts`, `src/app/finanzas/ui/aporte.modal.spec.ts`, `src/app/inventario/ui/nueva-compra.modal.ts`, `src/app/inventario/ui/nueva-compra.modal.spec.ts`, `src/app/ventas/ui/resumen-venta.modal.ts`, `src/app/ventas/ui/resumen-venta.modal.spec.ts`, `src/app/ventas/ui/vender.page.ts`, `src/app/ventas/ui/vender.page.spec.ts`, `src/verificacion/b4-3/b4-3.verificacion.spec.ts`, `e2e/etapa-4.acceptance.spec.ts`, `e2e/expediente-avisos.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`

## Criterios de aceptación

# Criterios de aceptación — B4B.2

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). "Se cruza" significa que los rectángulos de `getBoundingClientRect` se solapan en al menos 1 px; para el aviso se mide su parte visible (`::part(container)` o el contenedor interno de su sombra), no el host a pantalla completa.

- C1: Con deuda (Ana, $40.000), el expediente muestra **Registrar abono** y **Pagar todo · $ 40.000** habilitados, sin `aria-disabled="true"`, igual que antes del bloque (E1).
- C2: Después de **Pagar todo** de Ana, el expediente muestra deuda total `$ 0` y "Al día", y `btn-registrar-abono` y `btn-pagar-todo` no existen en el DOM del expediente (`toHaveCount(0)`), tampoco ocultos con CSS (E2). Lo mismo con Beto, que nunca compró (E3).
- C3: Mientras el expediente carga, el esqueleto sigue mostrando los dos botones deshabilitados con `aria-disabled="true"` (E4). Si la carga falla, se ve el error con su salida (sin los botones).
- C4: Al pasar la deuda de $1 a $0 con una recarga (abono que salda la última factura), los botones desaparecen; y un cliente sin deuda que compra a fiado y vuelve a su expediente los ve aparecer, habilitados.
- C5: `formatearFechaHoraRelativa` devuelve exactamente: con `ahora` 2026-11-20 12:00, "Hoy · 12:00 p. m." para 2026-11-20 12:00; "Hoy · 12:00 a. m." para 2026-11-20 00:00; "19 nov 2026 · 11:59 p. m." para 2026-11-19 23:59; "19 nov 2026 · 12:00 p. m." para 2026-11-19 12:00; "20 nov 2025 · 12:00 p. m." para 2025-11-20 12:00; y la cadena de entrada tal cual si su formato no es válido. Cubierto en `abono-ui.helpers.spec.ts` con `toBe`.
- C6: El campo **Fecha del abono** y `resumen-fecha` del resumen del abono muestran "Hoy · …" con la fecha del `CLOCK`, y la fecha completa con otra fecha elegida en la hoja de fecha. Ninguno de los dos usa `new Date()`: el resumen inyecta `CLOCK`. Las listas de facturas y abonos del expediente siguen con la fecha completa, también para un abono de hoy.
- C7: Existe `src/app/shared/ui/aviso.ts` con `mostrarAviso`, y los diez avisos de la app la usan; ningún archivo de `src/app` fuera de `aviso.ts` llama a `ToastController.create`. Los mensajes no cambian ("Abono registrado", "Venta registrada" y `mensajeDeError(error)`), ni la duración (2500 ms éxito, 3000 ms error) ni el color (`success`, `danger`).
- C8: Un aviso de error usa `position: 'top'` y `positionAnchor` con el `ion-header` de la vista o del modal donde ocurrió. En el modal de cliente y en el de abono abiertos de verdad, un aviso con esas mismas opciones no se cruza con el botón principal (**Guardar** / **Revisar abono**) ni con **Cancelar** del encabezado, y queda dentro del viewport (E11).
- C9: Ante un error al guardar en el modal de abono, en el de cliente, en el aporte, en la compra y en el resumen de venta, se llama a `mostrarAviso` con tipo error, el mensaje de `mensajeDeError` y el ancla del encabezado de ese modal, y el botón principal queda habilitado para reintentar. Cubierto por las pruebas unitarias de cada modal, que revisan el texto exacto del mensaje.
- C10: "Abono registrado" se ve encima de la barra de pestañas sin cruzarse con ella; si enseguida se toca **Pagar todo**, el aviso desaparece del DOM antes de que el modal termine de abrir, y no se cruza con **Revisar pago** ni con la barra (E10). Repetir la acción: dos abonos seguidos muestran cada uno su aviso sin quedar dos avisos a la vez.
- C11: "Venta registrada" en Vender se ve encima del pie (`vender-footer`) sin cruzarse con **Confirmar venta** ni con la barra de pestañas.
- C12: Si crear o presentar el aviso falla (`ToastController.create` rechaza), `mostrarAviso` no lanza y la acción que lo llamó termina igual (el modal se cierra o el botón se habilita). Cubierto en `aviso.spec.ts`.
- C13: `e2e/expediente-avisos.spec.ts` cubre C1, C2, C6 (el "Hoy" en el campo con la fecha real del sistema), C8, C10 y C11 con valores exactos, y falla si se vuelve a `position: 'bottom'` sin ancla en `mostrarAviso`.
  Cómo comprobarlo: cambiar temporalmente las opciones en `aviso.ts`, correr la prueba, ver que falla y devolver el archivo a como estaba.
- C14: Las pruebas existentes siguen pasando; solo cambian las que verificaban los botones deshabilitados sin deuda (pasan a verificar que no están) y las que esperaban `position: 'bottom'` en los avisos (E13).
- C15: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` terminan con código 0 y el build no muestra advertencias.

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
