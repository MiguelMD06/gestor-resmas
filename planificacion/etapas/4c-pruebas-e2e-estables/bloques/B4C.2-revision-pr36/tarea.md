# Tarea del bloque B4C.2 — Correcciones de la revisión del PR #36

## Objetivo

Corregir los cuatro hallazgos de la revisión del PR #36 (Etapa 4C, issue #33) en las pruebas e2e. **Solo se tocan pruebas; el código de `src/` no cambia.**

## Rutas

**Permitidas:**

- `e2e/verificacion/b4c-1/b4c-1.verificacion.spec.ts`
- `e2e/helpers/falla-guardado-cliente.ts`

**Prohibidas:** todo lo demás, en especial `src/`, `playwright.config.ts`, `package.json`, las otras pruebas de `e2e/` y `e2e/verificacion/b4c-2/` (es del verificador).

## Qué hay que corregir

### 1. Doble toque de C7 (`b4c-1.verificacion.spec.ts`, prueba "C7: tras la falla real, doble toque en Guardar...", líneas 137-141)

Hoy:

```ts
// Double tap on retry
await expect(input).toHaveValue('Beto Dos');
await guardar.click();
await guardar.click({ force: true, noWaitAfter: true }).catch(() => undefined);
```

Problemas: `playwright.config.ts` no fija `actionTimeout`, así que si el modal sale del DOM antes del segundo clic, el clic forzado espera hasta los 60 s de la prueba y la hace fallar; el `.catch(() => undefined)` oculta errores (las reglas del proyecto lo prohíben), y el segundo clic suele llegar cuando el primer guardado ya terminó, así que no ejercita la guarda `guardando` de `ClienteModalComponent.guardar` (`src/app/clientes/ui/cliente.modal.ts:262-267`).

Cambio: los dos toques van en el mismo turno del navegador, como en `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts:399-403`:

```ts
await guardar.evaluate((el) => {
  (el as HTMLElement).click();
  (el as HTMLElement).click();
});
```

Sin `force`, sin `noWaitAfter` y sin `.catch`. Se mantienen todas las aserciones que siguen (el modal se cierra, el expediente muestra "Beto Dos", `{ fallidos: 1, aplicados: 1 }`, un solo cliente "Beto Dos" y ninguno "Beto Uno"). El comentario dice que los dos toques llegan mientras el primer guardado sigue en curso.

### 2. `verificarTocableConTarjetaVisible` (`e2e/helpers/falla-guardado-cliente.ts:66-84`)

Hoy da la tarjeta por visible solo si `getBoundingClientRect().width > 0`. Durante el primer cuadro de la animación de entrada (`opacity: 0`), al salir (`.app-aviso-tarjeta--saliendo`, que lleva la opacidad a 0) o con `visibility: hidden`, el ancho sigue siendo mayor que 0.

Cambio: `tarjetaVisible` exige además, con `getComputedStyle(tarjeta)`, `visibility !== 'hidden'` y `parseFloat(opacity) > 0`, y que la tarjeta no tenga la clase `app-aviso-tarjeta--saliendo`. El resto del ayudante (misma lectura de botón y tarjeta en una sola pasada, `expect.poll`, mensaje, 1000 ms) no cambia.

### 3. Prueba "C2: esperarIndicadorQuieto falla con mensaje claro si la selección quedó en otro botón" (`b4c-1.verificacion.spec.ts:100-110`)

Hoy `rejects.toThrow(/ion-segment indicator did not settle on the tapped button/)` solo comprueba el mensaje general de `expect.poll` (`e2e/helpers/segmento.ts:48`), que es el mismo para cualquier fallo del ayudante.

Cambio: la prueba exige también la causa exacta que devuelve el ayudante en ese caso, `the tapped button is not the checked one` (`e2e/helpers/segmento.ts:38`). Si el error fuera por otra causa (`the indicator is still moving`, `indicator not found`), la prueba falla. Comprueba con una ejecución real qué texto trae el error de `expect.poll` (el valor recibido aparece en el mensaje) y acota a ese texto; no uses un `try/catch` sin aserción.

### 4. `fallarProximoGuardadoDeCliente` (`e2e/helpers/falla-guardado-cliente.ts:13-40`)

Hoy captura `jeep.run.bind(jeep)` en cada llamada. Si una prueba lo llama dos veces en la misma página sin guardar en medio, el segundo envoltorio envuelve al primero y fallan dos `UPDATE clientes` seguidos.

Cambio: el `run` original se guarda una sola vez por página (por ejemplo en `window`) y cada llamada arma su envoltorio sobre ese original, con un conteo nuevo. Así, llamar dos veces deja una sola sustitución: el siguiente `UPDATE clientes` falla una vez y el que sigue se aplica. Las firmas de las cuatro funciones exportadas no cambian (las usan `expediente-avisos`, `b4b-2`, `b4b-3` y `b4c-1`).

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

## Verificación antes de terminar (manda sobre `base.md`)

No cambias `src/`, así que no hace falta `npm run test:unit` ni `npm run build`. Corre y copia el resultado:

```
npm run lint
npx playwright test --workers=1
npx playwright test e2e/expediente-avisos.spec.ts e2e/verificacion/b4b-2 e2e/verificacion/b4b-3 e2e/verificacion/b4c-1 --repeat-each=3 --workers=2
```

Playwright levanta y cierra solo el servidor de desarrollo (`playwright.config.ts`); no dejes ninguno abierto.
