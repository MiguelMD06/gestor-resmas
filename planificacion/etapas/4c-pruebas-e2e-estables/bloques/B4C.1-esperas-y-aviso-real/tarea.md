# Tarea del bloque B4C.1 — Esperas estables y tarjeta de error real (issue #33)

## Objetivo

Estabilizar las pruebas e2e: quitar las esperas fijas (`page.waitForTimeout`) y hacer que la tarjeta de error que miden dos pruebas la cree la app, no la prueba. **Solo se tocan pruebas; el código de `src/` no cambia.**

## Rutas

**Permitidas:**

- `e2e/estilos-compartidos.spec.ts`
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`
- `e2e/verificacion/b4b-1/b4b-1.adversarial.spec.ts`
- `e2e/expediente-avisos.spec.ts`
- `e2e/verificacion/b4b-3/b4b-3.verificacion.spec.ts`
- `e2e/cierre-abono.spec.ts`
- `e2e/verificacion/b4b-4/b4b-4.verificacion.spec.ts`
- `e2e/helpers/` (archivos nuevos o los que ya hay)

**Prohibidas:** todo lo demás, en especial `src/`, `playwright.config.ts`, `package.json` y `e2e/verificacion/b4c-1/` (es del verificador).

## Qué hay hoy

- **22 esperas fijas** en esos 7 archivos:
  - 11 de 450 ms antes de medir un `ion-segment` tras cambiar de opción, mientras se anima el indicador: `estilos-compartidos.spec.ts:68` (dentro de `verificarSegmento`, con `esperarAnimacion`), `b4b-1.verificacion.spec.ts:357, 411 y 441`, `b4b-1.adversarial.spec.ts:99, 102, 140, 143, 160, 189 y 214`.
  - 2 antes de medir un botón: `b4b-1.verificacion.spec.ts:199` (50 ms, después de llenar el monto del aporte, antes de medir **Guardar** habilitado) y `:262` (100 ms, después de forzar `disabled`, antes de medir).
  - 9 de 2000 ms antes de comprobar que la tarjeta de éxito se fue: `cierre-abono.spec.ts:324, 345 y 363`; `expediente-avisos.spec.ts:219`; `b4b-3.verificacion.spec.ts:399`; `b4b-4.verificacion.spec.ts:407, 426, 444 y 458`. La tarjeta de éxito dura 1200 ms más 200 ms de salida (`src/app/shared/ui/aviso.ts:12-14`).
- **Dos tarjetas de error armadas a mano** con `document.createElement`: `expediente-avisos.spec.ts:89-122` (`inyectarTarjetaError`, usada en `:268` sobre el modal de abono) y `b4b-3.verificacion.spec.ts:252-320`. Si `aviso.ts` cambia sus clases o su rol, siguen pasando.
- Ese error ("La fecha del abono es anterior a una factura que paga") **no se puede provocar desde la interfaz**: el modal de abono deshabilita **Revisar** con esa fecha, y la falla al guardar el abono sale dentro del resumen, no en la tarjeta.

## Qué hacer

1. **Esperas antes de medir un segmento (D1).** Crea en `e2e/helpers/` un ayudante que espere con `expect.poll` (o `expect(...).toPass`) hasta que el indicador del segmento quede quieto: dos lecturas seguidas iguales de su posición y su ancho, o el indicador alineado con el botón marcado. Úsalo en lugar de las 11 esperas de 450 ms. Si el indicador nunca se estabiliza o queda en otro botón, la prueba tiene que fallar con un mensaje claro (no se traga el error ni sigue como si nada).
2. **Esperas antes de medir un botón.** Cambia las de `b4b-1.verificacion.spec.ts:199` y `:262` por `expect.poll` sobre el estilo calculado que la prueba compara después, hasta que tenga el valor esperado. No cambies que `:254-275` fuerza `disabled` a mano: queda fuera de este bloque.
3. **Esperas de 2000 ms (D2).** Cámbialas por `await expect(<tarjeta>).toHaveCount(0, { timeout: 2000 })`. Antes de cada una, la prueba ya debe haber comprobado que la tarjeta apareció con su texto (hoy lo hace con `toContainText`).
4. **Tarjeta de error real (D3).** En `expediente-avisos.spec.ts` (C12) y en `b4b-3.verificacion.spec.ts:252-320`, provoca una falla real:
   - desde el expediente, toca **Editar** (`btn-editar-cliente`), cambia el nombre en el modal del cliente (`app-cliente-modal`, `input-nombre`);
   - antes de guardar, sustituye `run` del elemento `jeep-sqlite` para que rechace **una sola vez** la sentencia que contiene `UPDATE clientes` (patrón de `e2e/etapa-3.acceptance.spec.ts:374-390`, con `Object.defineProperty`);
   - toca **Guardar** (`btn-guardar-cliente`): la app muestra con `mostrarAviso` la tarjeta "No se pudo guardar el cliente" / "Ocurrió un error inesperado" (`cliente.modal.ts:306`, `TITULOS_ERROR.guardarCliente` y `MENSAJE_ERROR_GENERICO` de `src/app/shared/ui/mensajes-error.ts`);
   - mide esa tarjeta como se medía la armada a mano: centrada y de 280 px, `role="alert"`, sin cruzarse con **Cancelar** (`btn-cancelar`) ni **Guardar** del modal del cliente, el detalle cabe y, en `b4b-3`, el mismo objeto de estilos esperado;
   - **reintento:** comprueba que el modal sigue abierto con el nombre escrito y **Guardar** habilitado; vuelve a guardar (ya sin falla) y comprueba que se cierra, que el expediente muestra el nombre nuevo y que una consulta a `jeep-sqlite` (como `etapa-3.acceptance.spec.ts:412-422`) devuelve un solo cliente con ese nombre.
   - Borra `inyectarTarjetaError` y el armado manual de `b4b-3`. Ajusta lo que venga después en cada prueba para que el resto del recorrido (por ejemplo, el abono que sigue) parta del estado correcto.
   - Si la prueba captura errores de consola (`e2e/helpers/errores-consola.ts`), filtra solo el error esperado de la falla simulada, por su texto.
   - Actualiza el título o el comentario del escenario para que diga que la tarjeta sale de una falla real al guardar el cliente.
5. Todo lo demás de cada prueba sigue comprobando lo mismo (mismas posiciones, colores y textos).

## Criterios de aceptación

- C1: No queda ningún `waitForTimeout` en `e2e/`, y ninguna espera fija lo reemplaza (`setTimeout` dentro de `evaluate`, `page.clock`, bucles con pausa fija, `new Promise` con temporizador en la prueba). Las demoras que sustituyen `run` de `jeep-sqlite` para simular una escritura lenta, si las hay, no cuentan.
  Cómo comprobarlo: `grep -rn "waitForTimeout" e2e` sin resultados; leer el diff de los 7 archivos y de `e2e/helpers/` buscando temporizadores.
- C2: Después de cambiar la opción de un `ion-segment`, las pruebas esperan con `expect.poll` (o `expect(...).toPass`) a que el indicador quede quieto antes de medir: dos lecturas seguidas iguales de su posición y ancho, o el indicador sobre el botón marcado. Cubre las 11 esperas de 450 ms: `estilos-compartidos.spec.ts:68` (`verificarSegmento`), `b4b-1.verificacion.spec.ts:357, 411 y 441` y `b4b-1.adversarial.spec.ts:99, 102, 140, 143, 160, 189 y 214`. Si el indicador terminara en otro botón, la prueba falla (la espera no se traga el error).
  Cómo comprobarlo: leer el ayudante; una prueba del verificador que cambia el segmento y mide enseguida con el ayudante obtiene la posición final, la misma que tras dejar terminar la animación.
- C3: Las esperas de 50 ms (`b4b-1.verificacion.spec.ts:199`) y 100 ms (`:262`) antes de medir un botón se cambian por `expect.poll` sobre el estilo calculado que la prueba compara después, hasta que tenga el valor esperado.
- C4: Las 9 esperas de 2000 ms antes de comprobar que la tarjeta de éxito se fue (`cierre-abono.spec.ts:324, 345 y 363`; `expediente-avisos.spec.ts:219`; `b4b-3.verificacion.spec.ts:399`; `b4b-4.verificacion.spec.ts:407, 426, 444 y 458`) se cambian por `expect(<tarjeta>).toHaveCount(0, { timeout: 2000 })`, y antes de cada una la prueba ya comprobó que la tarjeta apareció con su texto.
- C5: En `expediente-avisos.spec.ts` (C12, hoy `inyectarTarjetaError` en `:89-122`, usada en `:268`) y en `b4b-3.verificacion.spec.ts:252-320`, la tarjeta de error la crea la app: desde el expediente se edita el cliente (`btn-editar-cliente`), se cambia el nombre y se guarda con `run` del elemento `jeep-sqlite` sustituido para que rechace una sola vez la sentencia que contiene `UPDATE clientes` (patrón de `e2e/etapa-3.acceptance.spec.ts:374-390`). La función `inyectarTarjetaError` desaparece y ninguna prueba de `e2e/` crea la tarjeta: no hay `createElement` que arme la capa, la tarjeta, el ícono, el título ni el detalle del aviso.
  Cómo comprobarlo: `grep -rn "app-aviso-tarjeta\|app-aviso-capa" e2e` solo aparece en selectores y lecturas; leer las dos pruebas.
- C6: Sobre la tarjeta real se mantienen las mediciones de antes: título "No se pudo guardar el cliente" y detalle "Ocurrió un error inesperado" exactos, `role="alert"`, 280 px de ancho y centrada (`verificarTarjetaCentradaYNoTactil` o `esperarTarjetaEstable`, según el archivo), sin cruzarse con **Cancelar** (`btn-cancelar`) ni con **Guardar** (`btn-guardar-cliente`) del modal del cliente, el detalle cabe en la tarjeta y, en `b4b-3`, los mismos estilos esperados (fondo, borde, radio, ícono de 60 px con borde rojo, tamaños y pesos del título y del detalle).
- C7: Reintento (regla 5 de `CLAUDE.md`): después de la falla, el modal del cliente sigue abierto con el nombre escrito y **Guardar** habilitado; al tocar **Guardar** otra vez se guarda una sola vez: el modal se cierra, el expediente muestra el nombre nuevo y una consulta a `jeep-sqlite` (como `etapa-3.acceptance.spec.ts:412-422`) devuelve un solo cliente con ese nombre. La sustitución falla solo la primera vez.
- C8: No cambia ningún archivo fuera de los 7 de la tarea y `e2e/helpers/`. Cada prueba sigue comprobando lo mismo que antes (mismas aserciones de posición, color y texto), salvo el escenario de C5, cuyo título o comentario dice que la tarjeta sale de una falla real al guardar el cliente. Si una prueba captura errores de consola (`e2e/helpers/errores-consola.ts`), el error esperado de la falla simulada se filtra de forma acotada (por su texto), sin desactivar la captura.
- C9: `npm run lint` y `npx playwright test --workers=1` pasan, y las pruebas tocadas pasan tres veces seguidas en paralelo: `npx playwright test e2e/estilos-compartidos.spec.ts e2e/expediente-avisos.spec.ts e2e/cierre-abono.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-3 e2e/verificacion/b4b-4 --repeat-each=3 --workers=2`.

## Verificación antes de terminar (manda sobre `base.md`)

No cambias `src/`, así que no hace falta `npm run test:unit` ni `npm run build`. Corre y copia el resultado:

```
npm run lint
npx playwright test --workers=1
npx playwright test e2e/estilos-compartidos.spec.ts e2e/expediente-avisos.spec.ts e2e/cierre-abono.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-3 e2e/verificacion/b4b-4 --repeat-each=3 --workers=2
```

Playwright levanta y cierra solo el servidor de desarrollo (`playwright.config.ts`); no dejes ninguno abierto.
