[MODO EJECUTOR]

# Verificación del bloque B4B.1-estilos-compartidos

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4b-ajustes-visuales\bloques\B4B.1-estilos-compartidos\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4b-1`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `src/app/shared/ui/estilos/_botones.scss`, `src/app/shared/ui/estilos/_segmento.scss`, `src/app/clientes/ui/cliente.modal.ts`, `src/app/clientes/ui/cliente.modal.spec.ts`, `src/app/cartera/ui/abono.modal.ts`, `src/app/cartera/ui/abono.modal.spec.ts`, `e2e/estilos-compartidos.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`

## Criterios de aceptación

# Criterios de aceptación — B4B.1

**Antes de responder, espera a que termine cada comando** (pruebas, lint, build). No cierres el turno con comandos corriendo en segundo plano ni con un "esperando el resultado": la respuesta final debe traer el resultado de cada comando que citas como evidencia. Si un comando tarda, espera; el límite es de 60 minutos.

Todo se mide a 390 × 844 en el proyecto e2e (Chromium, modo `md` de Ionic). "Opacidad efectiva" es la opacidad calculada del host `ion-button` multiplicada por la de su `button-native` (sombra), y por la de cualquier ancestro dentro del botón que la cambie. Los colores se comparan como `rgb(...)` calculados.

- C1: Un `ion-button[color='primary']` deshabilitado y sin `aria-busy` tiene fondo calculado `rgb(42, 44, 49)` (`#2A2C31`) en su `button-native`, texto `rgb(138, 142, 150)` (`#8A8E96`) y opacidad efectiva 1. Se cumple en el **Guardar** del aporte con el monto vacío, en el **Guardar** de la compra con los campos vacíos y en el **Revisar abono** con un monto mayor que la deuda.
- C2: Un `ion-button[color='primary']` deshabilitado **con** `aria-busy="true"` conserva el fondo lima del color primario del tema (el mismo `rgb` que tiene ese botón habilitado) y su opacidad efectiva es 0,6 (±0,01). Comprobado en el **Aceptar** del resumen de venta forzando `disabled` y `aria-busy="true"`.
  Cómo comprobarlo: comparar el fondo calculado del botón habilitado con el del mismo botón forzado a guardando.
- C3: Un `ion-button[fill='outline'][color='secondary']` deshabilitado y sin `aria-busy` tiene borde `rgb(58, 61, 68)` (`#3A3D44`), texto `rgb(107, 111, 120)` (`#6B6F78`), fondo transparente y opacidad efectiva 1. Comprobado en el **Volver a editar** del resumen de venta forzando `disabled`.
- C4: Los botones habilitados no cambian: el **Guardar** del aporte con un monto válido y el **Volver a editar** habilitado tienen el mismo fondo, borde, texto y opacidad que antes del bloque (lima y celeste del tema, opacidad 1). Los botones `fill="clear"` (como **Cancelar** del encabezado) no cambian, ni habilitados ni deshabilitados.
- C5: El **Guardar** del modal de cliente tiene `aria-busy="true"` mientras `guardando()` es verdadero, y no tiene el atributo antes ni después. Si el guardado falla, el botón queda sin `aria-busy`, habilitado y sin `aria-disabled="true"`. Lo cubren pruebas unitarias en `cliente.modal.spec.ts` que revisan el atributo en el DOM, no solo la señal.
- C6: El **Revisar abono** tiene `aria-busy="true"` mientras `abriendoResumen()` es verdadero, y no lo tiene antes ni después, también cuando abrir el resumen falla. Lo cubren pruebas unitarias en `abono.modal.spec.ts` que revisan el atributo en el DOM.
- C7: Los cuatro botones que ya tenían `aria-busy` (aporte, compra, resumen de venta, resumen de abono) lo siguen teniendo igual; ningún `[disabled]` ni `[attr.aria-disabled]` de los seis modales cambió.
- C8: En los diez segmentos de la app (Inventario: Carta / Oficio; aporte: medio de pago; compra: Carta / Oficio y medio de pago; Vender: modalidad y medio de pago; Clientes: filtro; expediente: Facturas / Abonos; abono: modo y medio de pago), cada elemento del botón activo con fondo no transparente (el host o uno de su sombra) mide el alto del botón (±1 px), y su rectángulo queda a 4 px (±1 px) del borde del contenedor arriba, abajo y del lado exterior (izquierda en la primera opción, derecha en la última). No queda ninguna barra o línea de menos alto que el botón.
- C9: El C8 se cumple también después de cambiar de opción: tocar la **segunda** opción de un segmento de dos y la **última** de uno de tres (modo del abono o modalidad de Vender), esperando a que termine la animación. El color del activo sigue siendo `rgb(42, 44, 49)` y el texto activo sigue `rgb(245, 245, 245)`.
- C10: El contenedor de cada segmento conserva `padding: 4px`, su radio y su fondo; los botones del segmento conservan su tamaño de letra y radio de 9 px.
- C11: `e2e/estilos-compartidos.spec.ts` cubre C1 a C4, C8 y C9 con valores exactos (`toBe`, o `toBeCloseTo` solo donde el criterio da una tolerancia) y falla si se quitan los estilos nuevos.
  Cómo comprobarlo: quitar temporalmente las reglas nuevas de `_botones.scss` y de `_segmento.scss`, correr la prueba, ver que falla y devolver los archivos a como estaban.
- C12: Las e2e existentes y las pruebas unitarias existentes siguen pasando sin cambios fuera de las rutas permitidas (`npx playwright test --workers=1` y `npm run test:unit`).
- C13: El bloque solo modifica las rutas permitidas; `npm run lint`, `npm run test:unit` y `npm run build` terminan con código 0 y el build no muestra advertencias (en particular, ninguna de presupuesto de estilos).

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
