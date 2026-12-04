[MODO EJECUTOR]

# Verificación del bloque B4C.1-esperas-y-aviso-real

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\juand\Desktop\Universidad Surcolombiana\ProyectosPersonales\gestor-resmas\planificacion\etapas\4c-pruebas-e2e-estables\bloques\B4C.1-esperas-y-aviso-real\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4c-1`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `e2e/estilos-compartidos.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts`, `e2e/expediente-avisos.spec.ts`, `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`, `e2e/cierre-abono.spec.ts`, `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts`, `e2e/verificacion/b4b-2/b4b-2.verificacion.spec.ts`, `e2e/helpers/**`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npx playwright test --workers=1 && npx playwright test e2e/estilos-compartidos.spec.ts e2e/expediente-avisos.spec.ts e2e/cierre-abono.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4b-4 e2e/verificacion/b4c-1 --repeat-each=3 --workers=2`

## Criterios de aceptación

- C1: No queda ningún `waitForTimeout` en `e2e/`, y ninguna espera fija lo reemplaza (`setTimeout` dentro de `evaluate`, `page.clock`, bucles con pausa fija, `new Promise` con temporizador en la prueba). Las demoras que sustituyen `run` de `jeep-sqlite` para simular una escritura lenta, si las hay, no cuentan.
  Cómo comprobarlo: `grep -rn "waitForTimeout" e2e` sin resultados; leer el diff de los 8 archivos y de `e2e/helpers/` buscando temporizadores.
- C2: Después de cambiar la opción de un `ion-segment`, las pruebas esperan con `expect.poll` (o `expect(...).toPass`) a que el indicador quede quieto antes de medir: dos lecturas seguidas iguales de su posición y ancho, o el indicador sobre el botón marcado. Cubre las 11 esperas de 450 ms: `estilos-compartidos.spec.ts:68` (`verificarSegmento`), `b4b-1.verificacion.spec.ts:357, 411 y 441` y `b4b-1.adversarial.spec.ts:99, 102, 140, 143, 160, 189 y 214`. Si el indicador terminara en otro botón, la prueba falla (la espera no se traga el error).
  Cómo comprobarlo: leer el ayudante; una prueba del verificador que cambia el segmento y mide enseguida con el ayudante obtiene la posición final, la misma que tras dejar terminar la animación.
- C3: Las esperas de 50 ms (`b4b-1.verificacion.spec.ts:199`) y 100 ms (`:262`) antes de medir un botón se cambian por `expect.poll` sobre el estilo calculado que la prueba compara después, hasta que tenga el valor esperado.
- C4: Las 9 esperas de 2000 ms antes de comprobar que la tarjeta de éxito se fue (`cierre-abono.spec.ts:324, 345 y 363`; `expediente-avisos.spec.ts:219`; `b4b-3.verificacion.spec.ts:399`; `b4b-4.verificacion.spec.ts:407, 426, 444 y 458`) se cambian por `expect(<tarjeta>).toHaveCount(0, { timeout: 2000 })`, y antes de cada una la prueba ya comprobó que la tarjeta apareció con su texto.
- C5: En `expediente-avisos.spec.ts` (C12, hoy `inyectarTarjetaError` en `:89-122`, usada en `:268`), en `b4b-3.verificacion.spec.ts:252-320` y en `b4b-2.verificacion.spec.ts` (`inyectarToastErrorYVerificarSinCruce`, `:62-100`, usada en `:356` con el modal del cliente en modo edición), la tarjeta de error la crea la app: desde el expediente se edita el cliente (`btn-editar-cliente`), se cambia el nombre y se guarda con `run` del elemento `jeep-sqlite` sustituido para que rechace una sola vez la sentencia que contiene `UPDATE clientes` (patrón de `e2e/etapa-3.acceptance.spec.ts:374-390`). Las funciones `inyectarTarjetaError` e `inyectarToastErrorYVerificarSinCruce` desaparecen (o dejan de armar la tarjeta) y ninguna prueba de `e2e/` crea la tarjeta: no hay `createElement` que arme la capa, la tarjeta, el ícono, el título ni el detalle del aviso.
  Cómo comprobarlo: `grep -rn "app-aviso-tarjeta\|app-aviso-capa" e2e` solo aparece en selectores y lecturas; leer las tres pruebas.
- C6: Sobre la tarjeta real se mantienen las mediciones de antes: título "No se pudo guardar el cliente" y detalle "Ocurrió un error inesperado" exactos, `role="alert"`, 280 px de ancho y centrada (`verificarTarjetaCentradaYNoTactil` o `esperarTarjetaEstable`, según el archivo), dentro de la pantalla, sin cruzarse con **Guardar** (`btn-guardar-cliente`) del modal del cliente, el detalle cabe en la tarjeta y, en `b4b-3`, los mismos estilos esperados (fondo, borde, radio, ícono de 60 px con borde rojo, tamaños y pesos del título y del detalle).
- C6b: **Cancelar** (`btn-cancelar`) del modal del cliente se puede tocar mientras la tarjeta de error está visible, aunque la tarjeta lo tape en parte (decisión de Juan del 2026-12-03; la posición se corrige en la issue #35). La prueba lo comprueba sin cerrar el modal: `click({ trial: true })` de Playwright sobre **Cancelar** con la tarjeta visible, o `document.elementFromPoint` en el centro de **Cancelar** devuelve el botón y no la tarjeta. Ninguna prueba conserva un `expect.soft` ni una aserción de "no se cruza con Cancelar" que falle por esto.
  Cómo comprobarlo: leer las tres pruebas; las tres pasan.
- C7: Reintento (regla 5 de `CLAUDE.md`): después de la falla, el modal del cliente sigue abierto con el nombre escrito y **Guardar** habilitado; al tocar **Guardar** otra vez se guarda una sola vez: el modal se cierra, el expediente muestra el nombre nuevo y una consulta a `jeep-sqlite` (como `etapa-3.acceptance.spec.ts:412-422`) devuelve un solo cliente con ese nombre. La sustitución falla solo la primera vez.
- C8: No cambia ningún archivo fuera de los 8 de la tarea y `e2e/helpers/`. Cada prueba sigue comprobando lo mismo que antes (mismas aserciones de posición, color y texto), salvo el escenario de C5, cuyo título o comentario dice que la tarjeta sale de una falla real al guardar el cliente. Si una prueba captura errores de consola (`e2e/helpers/errores-consola.ts`), el error esperado de la falla simulada se filtra de forma acotada (por su texto), sin desactivar la captura.
- C9: `npm run lint` y `npx playwright test --workers=1` pasan, y las pruebas tocadas pasan tres veces seguidas en paralelo: `npx playwright test e2e/estilos-compartidos.spec.ts e2e/expediente-avisos.spec.ts e2e/cierre-abono.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4b-4 --repeat-each=3 --workers=2`.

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
