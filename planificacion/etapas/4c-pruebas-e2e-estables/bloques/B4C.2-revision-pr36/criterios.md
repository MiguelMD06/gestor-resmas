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

