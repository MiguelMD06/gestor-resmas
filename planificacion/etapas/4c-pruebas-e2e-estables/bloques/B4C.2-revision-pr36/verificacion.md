[MODO EJECUTOR]

# Verificación del bloque B4C.2-revision-pr36

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\juand\Desktop\Universidad Surcolombiana\ProyectosPersonales\gestor-resmas\planificacion\etapas\4c-pruebas-e2e-estables\bloques\B4C.2-revision-pr36\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4c-2`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
5. Los archivos que el implementador podía tocar son: `e2e/verificacion/b4c-1/b4c-1.verificacion.spec.ts`, `e2e/helpers/falla-guardado-cliente.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
6. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
7. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npx playwright test --workers=1 && npx playwright test e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4c-1 e2e/verificacion/b4c-2 --repeat-each=3 --workers=2`

## Criterios de aceptación

- C1: En la prueba C7 de `b4c-1`, los dos toques en **Guardar** van en el mismo turno del navegador (un solo `evaluate` con dos `click()`), sin `force`, sin `noWaitAfter` y sin `.catch`, y la prueba sigue comprobando que el modal se cierra, que el expediente muestra "Beto Dos", `{ fallidos: 1, aplicados: 1 }`, un solo cliente "Beto Dos" y ninguno "Beto Uno".
  Cómo comprobarlo: leer la prueba; una prueba del verificador con `run` de `jeep-sqlite` demorado muestra que, con los dos toques en el mismo turno, se intenta un solo `UPDATE clientes` (el segundo toque llega mientras el primero sigue en curso).
- C2: No queda ningún `.catch(() => undefined)`, `force: true` ni `noWaitAfter` en `e2e/verificacion/b4c-1/` ni en `e2e/helpers/`.
  Cómo comprobarlo: `grep -rn "catch(() => undefined)\|force: true\|noWaitAfter" e2e/verificacion/b4c-1 e2e/helpers` sin resultados.
- C3: `verificarTocableConTarjetaVisible` solo da la tarjeta por visible si su ancho es mayor que 0, su `visibility` calculada no es `hidden`, su `opacity` calculada es mayor que 0 y no tiene la clase `app-aviso-tarjeta--saliendo`. Con la tarjeta real en `opacity: 0`, en `visibility: hidden` o con la clase `--saliendo`, el ayudante falla con su mensaje.
  Cómo comprobarlo: prueba del verificador que provoca la tarjeta real (falla de `UPDATE clientes`) y fuerza cada uno de esos tres estados.
- C4: La prueba "C2: esperarIndicadorQuieto falla con mensaje claro..." exige el mensaje del ayudante y la causa exacta `the tapped button is not the checked one`; un error con otra causa no la haría pasar.
  Cómo comprobarlo: leer la aserción; el verificador comprueba que el error real trae ese texto.
- C5: Llamar dos veces `fallarProximoGuardadoDeCliente` en la misma página sin guardar en medio deja una sola sustitución: el siguiente `UPDATE clientes` falla una vez, el que sigue se aplica y el conteo queda `{ fallidos: 1, aplicados: 1 }`.
  Cómo comprobarlo: prueba del verificador.
- C6: Las firmas de las funciones exportadas de `falla-guardado-cliente.ts` no cambian; `expediente-avisos.spec.ts`, `b4b-2`, `b4b-3` y `b4c-1` siguen pasando y comprobando lo mismo. No cambia ningún archivo fuera de los dos permitidos.
- C7: `npm run lint` y `npx playwright test --workers=1` pasan, y las pruebas que usan los ayudantes pasan tres veces seguidas en paralelo: `npx playwright test e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4c-1 --repeat-each=3 --workers=2`.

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
