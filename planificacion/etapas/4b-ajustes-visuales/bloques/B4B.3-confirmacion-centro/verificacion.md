[MODO EJECUTOR]

# Verificación del bloque B4B.3-confirmacion-centro

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4b-ajustes-visuales\bloques\B4B.3-confirmacion-centro\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4b-3`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `src/app/shared/ui/aviso*.ts`, `src/app/shared/ui/tarjeta-aviso*`, `src/app/shared/ui/estilos/_aviso.scss`, `src/app/shared/ui/estilos/_index.scss`, `src/app/shared/ui/mensajes-error.ts`, `src/app/shared/ui/mensajes-error.spec.ts`, `src/app/shell/tabs.page.ts`, `src/app/shell/tabs.page.spec.ts`, `src/app/cartera/ui/abono.modal.ts`, `src/app/cartera/ui/abono.modal.spec.ts`, `src/app/cartera/ui/resumen-abono.modal.ts`, `src/app/cartera/ui/resumen-abono.modal.spec.ts`, `src/app/clientes/ui/cliente.modal.ts`, `src/app/clientes/ui/cliente.modal.spec.ts`, `src/app/clientes/ui/clientes.page.ts`, `src/app/clientes/ui/clientes.page.spec.ts`, `src/app/clientes/ui/expediente.page.ts`, `src/app/clientes/ui/expediente.page.spec.ts`, `src/app/finanzas/ui/aporte.modal.ts`, `src/app/finanzas/ui/aporte.modal.spec.ts`, `src/app/inventario/ui/nueva-compra.modal.ts`, `src/app/inventario/ui/nueva-compra.modal.spec.ts`, `src/app/ventas/ui/resumen-venta.modal.ts`, `src/app/ventas/ui/resumen-venta.modal.spec.ts`, `src/app/ventas/ui/vender.page.ts`, `src/app/ventas/ui/vender.page.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts`, `src/verificacion/b4-*/b4-*.verificacion.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`

## Criterios de aceptación

# Criterios de aceptación — B4B.3

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Las e2e se miden a 390 × 844 en el proyecto e2e (Chromium). "La tarjeta" es el elemento que crea `mostrarAviso`; "se cruza" significa que los rectángulos de `getBoundingClientRect` se solapan en al menos 1 px. Los mockups aprobados están en `planificacion/etapas/4b-ajustes-visuales/revision/mockup-confirmacion-centro.png` y `mockup-errores-centro.png`.

- C1: Ningún archivo de `src/app` crea un `ion-toast` (`ToastController`, `<ion-toast>`) para avisos; `mostrarAviso` muestra la tarjeta. No quedan `ToastController` inyectados sin uso, ni anclas (`id`) que solo existían para el aviso, ni exportaciones sin uso (regla 9).
- C2: La tarjeta de éxito mide 200 px de ancho, fondo `rgb(23, 24, 27)`, borde 1 px `rgb(42, 44, 49)`, radio 22 px; ícono en círculo de 60 px con borde 2 px `rgb(52, 211, 153)`; el texto a 17 px y peso 600; `role="status"`. La de error mide 280 px de ancho, mismo fondo, borde y radio; ícono con borde 2 px `rgb(255, 107, 107)`; título a 17 px peso 600 y mensaje a 14 px color `rgb(161, 161, 170)`; `role="alert"`. El ícono tiene `aria-hidden="true"`.
- C3: La tarjeta está centrada en el viewport (su centro a ±2 px del centro de la pantalla), por encima de vistas y modales, y no recibe toques: `document.elementFromPoint` en su centro devuelve lo que está debajo, y un clic en ese punto llega a ese elemento. No oscurece el fondo (no hay backdrop).
- C4: "Abono registrado" aparece después de que el modal de abono y su resumen salieron del DOM y con la deuda nueva ya visible en el expediente; nunca mientras el modal sigue en el DOM. Si el modal se cierra sin guardar (Cancelar), no aparece.
- C5: "Venta registrada" aparece en Vender después de que el resumen salió del DOM y la vista recargó los lotes; no aparece si el resumen se cierra con **Volver a editar**.
- C6: La de éxito desaparece del DOM a los 1200 ms (más la salida de ≈200 ms) y la de error a los 3000 ms (más la salida), comprobado con temporizadores falsos en `aviso.spec.ts`; en la e2e, la de éxito ya no está a los 2 s.
- C7: Una sola tarjeta a la vez: mostrar otra reemplaza a la anterior (nunca hay dos en el DOM). Abrir un modal (por ejemplo **Pagar todo** enseguida después de "Abono registrado") la quita antes de que el modal termine de abrir, y `descartarAviso()` también.
- C8: Cada error muestra su título exacto y el mensaje de `mensajeDeError(error)`: "No se pudo guardar el cliente", "No se pudo guardar el aporte", "No se pudo guardar la compra", "No se pudo registrar la venta", "No se pudo abrir el resumen", "No se pudo abrir" (Clientes, expediente y Vender al abrir un modal) y el de Vender si su recarga falla (o el que el implementador justifique en el reporte). Los títulos viven en `mensajes-error.ts` y los mensajes existentes no cambiaron. Cubierto con `toBe` en las pruebas unitarias de cada sitio.
- C9: Después de un error, el modal o la vista quedan como estaban y el botón principal queda habilitado para reintentar (pruebas unitarias de cada modal).
- C10: Si mostrar la tarjeta falla, `mostrarAviso` no lanza y la acción que la llamó termina igual (`aviso.spec.ts`).
- C11: Con `prefers-reduced-motion: reduce`, la tarjeta no anima el tamaño (solo fundido o nada).
- C12: En la tarjeta de error sobre el modal de abono abierto, la tarjeta no se cruza con **Cancelar** del encabezado ni con **Revisar abono**, y mide 280 px de ancho; el mensaje largo "La fecha del abono es anterior a una factura que paga" cabe sin salirse de la tarjeta.
- C13: `e2e/expediente-avisos.spec.ts` cubre C3, C4, C5, C6 (que la de éxito ya no está a los 2 s), C7 y C12 con valores exactos, y falla si la tarjeta vuelve a salir mientras el modal sigue en el DOM.
  Cómo comprobarlo: mover temporalmente el `mostrarAviso` de éxito de vuelta al resumen del abono antes del `dismiss`, correr la prueba, ver que falla y devolver el código a como estaba.
- C14: Las pruebas existentes siguen pasando; solo cambian las que medían `ion-toast` o esperaban la firma anterior de `mostrarAviso`.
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
