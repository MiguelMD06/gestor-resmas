[MODO EJECUTOR]

# Verificación del bloque B4E.2-revision-pr39

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `C:\Users\migue\Documents\PROYECTOS MIGUEL MEDINA DIAZ\gestor-resmas\planificacion\etapas\4e-guardado-real-b4b1\bloques\B4E.2-revision-pr39\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4e-2`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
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
   - un rechazo esperado no se acota al error exacto (tipo y código o
     mensaje), por ejemplo un `toThrow()` o `rejects.toThrow()` a secas, o
     un `pytest.raises` sin la clase exacta y `match=`;
   - hay un `try/catch` (o `try/except`) sin una aserción que falle si no se
     lanza el error;
   - un caso límite no se prueba con el valor límite exacto;
   - el valor esperado se calcula igual que en el código (por ejemplo
     `expect(suma(a, b)).toBe(a + b)`): la prueba repite la lógica del
     código, así que pasa aunque esa lógica esté mal. El esperado sale de un
     valor escrito a mano, de un ejemplo resuelto o del plan;
   - una prueba que ya existía quedó borrada, desactivada (`skip`, `xit`)
     o con menos aserciones, sin que la instrucción lo pida;
   - una prueba, nueva o vieja, quedó enfocada (`only`, `fit`, `fdescribe`):
     apaga el resto de la suite. Revisa `git status` y `git diff HEAD` de
     todo el bloque, incluidos los archivos nuevos.

   Es un detalle (no bloqueante) una prueba que depende de cómo está hecho
   el código por dentro y no de lo que hace: comprueba por un costado
   (consulta la base o el estado interno en vez de usar la función pública)
   o solo afirma que se llamó a otra pieza del mismo módulo, sin mirar el
   resultado. Se rompe al reorganizar el código aunque lo que hace siga
   igual. No cuenta simular un servicio inyectado, Supabase o la red y
   comprobar con qué se llamó, ni leer la base para comprobar que algo no
   pasó o que un permiso se respeta.
5. Busca los errores que se tragan en silencio: los que hacen que la app
   muestre "no hay datos" cuando lo que hubo fue un fallo. Es un hallazgo
   bloqueante:
   - un resultado de Supabase o de otra API (`{ data, error }`) que no
     revisa `error`, o que lo cambia por una lista vacía o `null` sin
     avisar;
   - un `catch {}` vacío, un `.catch(() => [])` o un valor por defecto que
     esconde el fallo;
   - una actualización optimista que no se deshace si la operación falla;
   - un error de una operación anterior que se queda pegado o que la
     siguiente ignora.

   Está bien un `catch` que muestra el error al usuario, que lo registra y
   lo vuelve a lanzar, o que lo convierte en un estado de error que la
   pantalla muestra; también uno que la instrucción o un comentario justifica (un
   archivo opcional que puede faltar). Pruébalo provocando el fallo (red
   caída, respuesta con `error`), no solo leyendo el código.
6. En lo que agregó o cambió el bloque (`git diff HEAD` y los archivos
   nuevos), busca lo que la instrucción no pide: abstracciones, parámetros,
   opciones o capas para casos que no existen, y código de producción que
   no alcanzan ni otro código de producción ni el framework (una prueba no
   cuenta como uso; no cuentan como huérfanas las rutas, los componentes que
   se renderizan, los manejadores registrados por nombre ni lo que exporta
   una API pública). Es un hallazgo
   bloqueante, salvo que la instrucción o un criterio lo pida. Cita el
   archivo y la línea, y di qué se quita.
7. Los archivos que el implementador podía tocar son: `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`, `e2e/verificacion/b4e-1/**`, `e2e/helpers/retener-escritura.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
8. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
9. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 e2e/verificacion/b4e-2 e2e/verificacion/b4c-1 e2e/verificacion/b4c-2 --workers=1 && npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 e2e/verificacion/b4e-2 --repeat-each=3 --workers=2`

## Criterios de aceptación

# Criterios de aceptación — B4E.2 (revisión del PR #39)

- C1: El doble toque de `e2e/verificacion/b4e-1/` es real: con la escritura `INSERT INTO ventas (` retenida, el segundo toque usa `dispatchEvent('click')` sobre **Aceptar** (`btn-aceptar-venta`). No queda `.catch(() => undefined)` ni `noWaitAfter` en `e2e/verificacion/b4e-1/`. Tras liberar la escritura, la prueba espera el aviso con el texto exacto "Venta registrada" y después comprueba que la escritura se intentó una vez, se aplicó una vez y la tabla `ventas` tiene una sola fila.
  Cómo comprobarlo (lo hace el verificador): guardar una copia de `src/app/ventas/ui/resumen-venta.modal.ts` en `mutaciones/`, dentro de la carpeta del bloque; quitar `this.guardando() ||` de la guarda al inicio de `aceptar()` (línea 326); correr la prueba del doble toque y confirmar que falla; restaurar el archivo copiando la copia encima (debe quedar idéntico). La evidencia nombra la mutación y la aserción que falló.
- C2: Con la escritura `INSERT INTO abonos (` retenida, `btn-aceptar-abono` está deshabilitado y con `aria-busy="true"`, comprobado dentro del `expect.poll` del abono de `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts` y en la prueba del abono de `e2e/verificacion/b4e-1/`.
  Cómo comprobarlo (verificador, con copia en `mutaciones/` y restauración idéntica): en `src/app/cartera/ui/resumen-abono.modal.ts`, quitar `[attr.aria-busy]="guardando() ? 'true' : null"` de `btn-aceptar-abono` y confirmar que fallan las dos pruebas; restaurar; después quitar `guardando() || ` de su `[disabled]` y de su `[attr.aria-disabled]` y confirmar que fallan las dos; restaurar.
- C3: `retenerEscrituraSqlite` vive solo en `e2e/helpers/retener-escritura.ts` (exportada) y la usan `b4b-1.verificacion.spec.ts` y la prueba de `b4e-1`. Ninguno de los dos specs sustituye `run` de `jeep-sqlite` por su cuenta (no queda `instalarRetencion`, `__origRun` ni `Object.defineProperty(jeep, 'run'` en ellos). El ayudante guarda el `run` original en `window.__runOriginalJeep` con `??=`, la misma clave de `e2e/helpers/falla-guardado-cliente.ts`.
  No debe: envolver una sustitución anterior. Llamar al ayudante dos veces en la misma página, o después de `fallarProximoGuardadoDeCliente`, deja una sola capa sobre el `run` original.
  Cómo comprobarlo: prueba del verificador en `e2e/verificacion/b4e-2/` que llama a los ayudantes en ese orden y comprueba que una escritura pasa una sola vez por la sustitución vigente y que `window.__runOriginalJeep` no es el `run` sustituido.
- C4: La preparación que repetían los dos tests de `b4e-1` (aporte, compra, cliente Ana Pérez y venta a fiado hasta abrir el resumen) está en una sola función que usan los dos tests.
- C5: `b4b-1.verificacion.spec.ts` llena el monto del abono con el locator `[data-testid="input-monto-abono"] input:not(.cloned-input)` en los dos `fill` (hoy en las líneas 390 y 397).
- C6: Antes de tocar `segment-abonos` en el expediente, `b4b-1.verificacion.spec.ts` espera a que ese segmento muestre el texto "Abonos · 1".
- C7: La prueba se llama `e2e/verificacion/b4e-1/b4e-1.verificacion.spec.ts` y `e2e/verificacion/b4e-1/b4e-1.verificador.spec.ts` ya no existe; no queda otro archivo en esa carpeta.
- C8: Las mediciones de B4E.1 siguen iguales: los colores, opacidades y etiquetas de `medirBoton`, el `console.log` de `BOTONES_MEDICION`, la venta y el abono registrados una sola vez.
  No debe: tocar nada en `src/`, `e2e/helpers/falla-guardado-cliente.ts`, `playwright.config.ts`, `package.json` ni otro archivo fuera de las rutas del bloque; agregar `waitForTimeout`, `setTimeout` con tiempo fijo, `page.clock` ni bucles con espera fija.
- C9: El bloque no debilita las pruebas ni los controles.
  No debe: borrar, desactivar (`skip`, `fixme`) ni quitarles aserciones a pruebas que ya existían (salvo el doble toque falso que C1 reemplaza); dejar enfocada ninguna prueba, nueva o vieja (`only`); agregar comentarios que apagan el lint o los tipos (`eslint-disable`, `@ts-ignore`, `@ts-expect-error`) en ningún archivo; cambiar la configuración del lint, de Playwright o del `tsconfig`, ni agregar dependencias.
  Cómo comprobarlo: revisar `git status` y `git diff HEAD` de todo el bloque, incluidos los archivos nuevos, y la sección "Señales del script" de `verificacion.md`.
- C10: `npm run lint` pasa; `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 e2e/verificacion/b4e-2 e2e/verificacion/b4c-1 e2e/verificacion/b4c-2 --workers=1` pasa (las de `b4c` usan `falla-guardado-cliente.ts`, que comparte la clave de C3), y `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 e2e/verificacion/b4e-2 --repeat-each=3 --workers=2` pasa.

## Respuesta

Responde con el formato JSON pedido:

- `veredicto`: `APROBADO` solo si todos los criterios se cumplen y no hay
  hallazgos bloqueantes; si no, `CAMBIOS`.
- `criterios`: uno por cada id de arriba, sin omitir ninguno, con `cumple` y
  `evidencia` (qué corriste y qué salió).
- `hallazgos`: cada uno con `archivo`, `linea` si aplica, `criterio` (el id, o
  vacío si no corresponde a uno), `bloqueante` y una `descripcion` concreta:
  qué falla y cómo reproducirlo. Es bloqueante todo lo que una regla de
  arriba declara bloqueante y todo lo que incumple un criterio, rompe algo o
  es un riesgo; de lo demás, es un detalle lo que no cambia el
  comportamiento.
- `resumen`: una o dos frases.

## Señales del script

El script comparó los cambios del bloque con `HEAD` y encontró esto. Por cada señal: si la instrucción o un criterio la pide, dilo en la evidencia del criterio que corresponda; si no, es un hallazgo bloqueante. Una prueba enfocada (`foco`) siempre es bloqueante: apaga el resto de la suite sin cambiar el código de salida.

- `pruebaBorrada` en `e2e/verificacion/b4e-1/b4e-1.verificador.spec.ts`: borrado
