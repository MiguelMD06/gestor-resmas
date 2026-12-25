[MODO EJECUTOR]

# Verificación del bloque B4F.1-medio-pago-compartido

Eres el verificador independiente de este bloque. Otro agente lo implementó
siguiendo `planificacion\etapas\4f-iconos-medio-pago\bloques\B4F.1-medio-pago-compartido\instruccion.md`: léelo para entender la tarea. Tu trabajo es
comprobar con pruebas reales que cumple todos los criterios de aceptación de
abajo, e intentar romperlo. No lo arreglas tú.

## Reglas

1. No modificas ningún archivo fuera de `e2e/verificacion/b4f-1`. Ahí puedes crear tus propias pruebas para comprobar los criterios y los casos que pueden fallar.
   Tus logs, las salidas de tus pruebas y tus temporales van en `planificacion/etapas/4f-iconos-medio-pago/bloques/B4F.1-medio-pago-compartido/salidas`, con ruta absoluta; nunca en otra carpeta del repositorio, tampoco en su raíz.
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
   - una prueba que ya existía cambió su entrada (el comando, los datos, el
     fixture) o su expectativa fuera del cambio exacto que la instrucción
     pide para ella en la lista de ajustables: toda línea cambiada o
     borrada en un archivo de prueba que ya existía es de una prueba de esa
     lista, salvo ampliar un `import` o ajustar un helper o un `beforeEach`
     compartido sin cambiar la entrada ni lo que comprueban las demás
     pruebas viejas. El script las marca con la señal `pruebaCambiada`:
     justifica cada una. La señal no mira los datos de prueba que no son
     código (un `.json`, un `.snap`): esos revísalos en `git diff HEAD`;
   - el producto tiene texto o lógica puestos solo para satisfacer una
     aserción (una frase que nadie necesita, un caso especial para el dato
     de la prueba); no cuenta un `export`, un selector de prueba ni un
     punto de inyección que pida la instrucción o que haga falta para
     aislar reloj, red o entorno;
   - una prueba arma sus entradas de forma que un control del repositorio
     (una prueba diferencial, una auditoría) no las vea, por ejemplo
     componiendo por partes un comando que el control busca escrito entero,
     salvo una prueba del propio control que lo hace a propósito y lo dice;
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
5. Si el bloque agregó o cambió ramas de código, comprueba con mutaciones
   que cada una tiene una prueba que falla sin ella, aunque ningún criterio
   lo pida. Cuenta como rama un `if` o un `else`, un caso de un `switch`, un
   `catch`, una guardia o un retorno temprano, una condición de un `&&` o
   un `||` que decide algo y, en una expresión regular que reconoce una
   forma, cada ancla y cada clase de caracteres.
   - Primero lista todas las ramas nuevas o cambiadas de `git diff HEAD` y
     de los archivos nuevos, con archivo y línea. Las mutas todas, no una
     muestra.
   - Por cada rama: guarda una copia del archivo en `mutaciones/`, dentro
     de la carpeta de `planificacion\etapas\4f-iconos-medio-pago\bloques\B4F.1-medio-pago-compartido\instruccion.md`; quita o invierte la rama; corre las
     pruebas que la cubren; anota si falló al menos una, y restaura el
     archivo copiando la copia encima. Es la única excepción a la regla 1, y
     al terminar cada archivo debe quedar idéntico al de antes.
   - Puedes correr primero solo las pruebas que nombran la rama (por nombre
     o por patrón). Antes de dar una rama por sobreviviente, corre todas las
     pruebas de ese archivo.
   - Solo cuentan las pruebas del repositorio (las que ya existían y las
     del implementador). Si solo una prueba tuya atrapa la mutación, la rama
     sobrevive.
   - Una falla por sintaxis, compilación o carga del archivo no cuenta como
     atrapada: la mutación quedó mal hecha. Repítela de otra forma, por
     ejemplo cambiando la condición por `true` o `false`.
   - Una rama que sobrevive (no falla ninguna prueba) es un hallazgo
     bloqueante: archivo, línea y la mutación que no atrapó ninguna prueba.
     Hay dos excepciones, que van como detalle con el motivo: una rama que
     solo corre en otro sistema operativo y cuya plataforma no se puede
     simular, y una que, al quitarla, no cambia ningún resultado que se
     pueda observar (un atajo de rendimiento). La red, el reloj y el entorno no son excepción: se
     simulan.
   - En una re-verificación, esta regla sigue: muta también las ramas que
     agregó o cambió la corrección, aunque la re-verificación pida
     comprobar solo algunos criterios, y repite como detalle las
     excepciones de las rondas anteriores.
   - En el `resumen`, di cuántas ramas mutaste y cuántas atraparon las
     pruebas. Si un criterio ya pide las mutaciones, se hacen una vez y la
     evidencia va en ese criterio. Si el bloque no agregó ni cambió ramas
     (docs, textos, config sin lógica), dilo en el `resumen` y no mutes nada.
6. Busca los errores que se tragan en silencio: los que hacen que la app
   muestre "no hay datos" cuando lo que hubo fue un fallo. Es un hallazgo
   bloqueante:
   - un resultado de Supabase o de otra API (`{ data, error }`) que no
     revisa `error`, o que lo cambia por una lista vacía o `null` sin
     avisar;
   - un `catch {}` vacío, un `.catch(() => [])` o un valor por defecto que
     esconde el fallo;
   - una actualización optimista que no se deshace si la operación falla;
   - un error de una operación anterior que se queda pegado o que la
     siguiente ignora;
   - en un control (código que vigila algo y avisa: una señal, una
     auditoría, un hook), una entrada que no puede revisar (binaria,
     demasiado grande, ilegible, en otra codificación) y que se salta sin
     avisar, a menudo por un `continue` o un `return` que ya estaba para
     otro caso; o un aviso de fallo que corta los demás avisos de esa
     misma entrada. Búscalo aunque los criterios no lo pidan.

   Está bien un `catch` que muestra el error al usuario, que lo registra y
   lo vuelve a lanzar, o que lo convierte en un estado de error que la
   pantalla muestra; también uno que la instrucción o un comentario justifica (un
   archivo opcional que puede faltar). Pruébalo provocando el fallo (red
   caída, respuesta con `error`, un archivo que el control no puede leer),
   no solo leyendo el código.
7. En lo que agregó o cambió el bloque (`git diff HEAD` y los archivos
   nuevos), busca lo que la instrucción no pide: abstracciones, parámetros,
   opciones o capas para casos que no existen, y código de producción que
   no alcanzan ni otro código de producción ni el framework (una prueba no
   cuenta como uso; no cuentan como huérfanas las rutas, los componentes que
   se renderizan, los manejadores registrados por nombre ni lo que exporta
   una API pública). Es un hallazgo
   bloqueante, salvo que la instrucción o un criterio lo pida. Cita el
   archivo y la línea, y di qué se quita.
8. Los archivos que el implementador podía tocar son: `src/app/shared/ui/medio-pago*.ts`, `src/app/shared/ui/selector-medio.component*.ts`, `src/app/shared/ui/chip-medio.component*.ts`, `src/app/shared/ui/estilos/**`, `src/app/cartera/ui/**`, `src/app/clientes/ui/expediente.page*.ts`, `src/app/finanzas/ui/aporte.modal*.ts`, `src/app/inventario/ui/nueva-compra.modal*.ts`, `src/app/ventas/ui/resumen-venta.modal*.ts`, `src/app/ventas/ui/vender.page*.ts`, `src/verificacion/b4b-6/b4b-6.verificacion.spec.ts`, `e2e/medio-pago.spec.ts`, `e2e/helpers/**`, `e2e/inventario.acceptance.spec.ts`, `e2e/vender.spec.ts`, `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`. Si
   cambió algo fuera, es un hallazgo bloqueante.
9. Lee el `CLAUDE.md` del proyecto antes de empezar. Cierra todo servidor que
   levantes para probar.
10. Al final corre el comando de prueba del bloque y anota su resultado:
   `npm run lint && npx ng test --no-watch --runner-config planificacion/herramientas/vitest-pocos-workers.mts && npm run build && npx playwright test e2e/medio-pago.spec.ts e2e/estilos-compartidos.spec.ts e2e/inventario.acceptance.spec.ts e2e/vender.spec.ts e2e/etapa-3.acceptance.spec.ts e2e/verificacion/b4b-1 e2e/verificacion/b4b-4 e2e/verificacion/b4f-1 --workers=1`

## Criterios de aceptación

- C1: Los cuatro selectores de medio de pago (Vender, compra, aporte y abono) son el mismo componente `app-selector-medio`: cada opción muestra su ícono y su texto, billete `cash-outline` de color `#8fcb6b` con «Efectivo» y flechas `swap-horizontal-outline` de color `#b49cf0` con «Transferencia». El color del ícono es el mismo con la opción elegida y sin elegir.
  Cómo comprobarlo: e2e que abre las cuatro vistas y mide el color calculado y el texto de cada opción.
- C2: `app-chip-medio` (ícono, color y texto) es el que muestra el medio en la pestaña Abonos del expediente, el resumen de venta (contado y abono inicial), el resumen de abono y «Saldo disponible en …» de la compra. Una venta fiada no muestra chip.
  Cómo comprobarlo: unitaria por vista con los dos medios, y e2e de los cuatro sitios.
- C3: Los textos que ve el usuario no cambian: «Contado · Efectivo», «Abono inicial de $ 25.000 · Transferencia», «Fiado», «Saldo disponible en Efectivo: $ 0» se leen igual que antes, sin espacios dobles ni un espacio antes de los dos puntos.
  Cómo comprobarlo: las pruebas que ya existían de esos textos pasan sin cambiar lo que esperan.
- C4: Al tocar la otra opción, `app-selector-medio` avisa una sola vez con el medio nuevo.
  No debe: avisar al cargar, cuando el valor cambia desde el código, al volver a tocar la opción ya elegida, con un valor que no es un medio de pago, ni mientras está deshabilitado.
  Cómo comprobarlo: unitarias del componente, y una e2e que toca Transferencia, Efectivo y otra vez Transferencia y comprueba el medio con el que se guarda.
- C5: En la compra, cambiar el medio vuelve a calcular la vista previa una vez por cambio, y abrir el modal no la calcula por el selector. Guardar después de cambiar dos veces usa el último medio elegido, en las cuatro vistas.
- C6: El valor inicial sigue siendo Efectivo: elegir Transferencia, cancelar y volver a abrir la compra, el aporte o el abono muestra Efectivo. En Vender, después de registrar una venta con Transferencia, el selector vuelve a Efectivo.
- C7: Bloqueo: mientras se guarda (y en Vender mientras carga, y en el abono con el formulario bloqueado), el selector queda deshabilitado y con `aria-disabled="true"`; al terminar o fallar vuelve a habilitarse.
  No debe: agregarse `aria-disabled` a ningún `ion-button`.
- C8: Accesibilidad: los íconos llevan `aria-hidden="true"`, el texto del medio está siempre presente (el color nunca es lo único que los distingue) y los cuatro selectores tienen nombre accesible por `aria-labelledby` que apunta a la etiqueta visible «Medio de pago», también en Vender, que hoy no lo tiene.
- C9: A 390, 360 y 320 px de ancho, «Efectivo» y «Transferencia» se leen completos, en una sola línea y sin salirse de su opción, en los cuatro selectores; el chip no se corta ni se sale de su fila en los cuatro sitios de C2.
  Cómo comprobarlo: e2e que compara `scrollWidth` con `clientWidth` y los rectángulos del texto y de la opción; capturas a 390×844 en la carpeta del bloque.
- C10: Nombre, ícono y colores de cada medio están definidos una sola vez, en `shared/ui`. No queda ninguna otra comparación con `'EFECTIVO'` o `'TRANSFERENCIA'` en los archivos de `ui/` de las vistas para elegir texto, ícono o clase, ni estilos `.icono-efectivo`, `.icono-transferencia` o `.medio-opcion` en ellas, ni imports, íconos registrados o funciones que ya nadie use.
  Cómo comprobarlo: `git grep`.
- C11: Los `data-testid` del selector son los mismos en las cuatro vistas: `segment-medio`, `medio-efectivo` y `medio-transferencia`. No queda ninguna prueba con `select-medio`, `segment-medio-efectivo`, `segment-medio-transferencia`, `segment-efectivo` ni `segment-transferencia`.
- C12: Regresión: pasan las pruebas de todo lo que usa el medio de pago (`comandoPrueba`), con el estilo del segmento sin cambios (`e2e/estilos-compartidos.spec.ts`).
- C13: El bloque no debilita las pruebas ni los controles.
  No debe: borrar, desactivar (`skip`, `xit`) ni quitarles aserciones a pruebas que ya existían; cambiar la entrada o la expectativa de una prueba que ya existía, salvo el cambio exacto que la instrucción pide para cada prueba ajustable; agregar al producto texto o lógica puestos solo para satisfacer una aserción; dejar enfocada ninguna prueba (`only`, `fit`, `fdescribe`); agregar comentarios que apagan el lint o los tipos; cambiar la configuración del lint, de las pruebas o del `tsconfig`, ni agregar dependencias.
  Cómo comprobarlo: `git status`, `git diff HEAD` con los archivos nuevos, y la sección «Señales del script» de `verificacion.md`. Toda línea cambiada en una prueba que ya existía es de una prueba ajustable de la instrucción, salvo ampliar un `import`.
- C14: `impeccable detect --json` sobre los archivos de interfaz que cambió el bloque (estilos y componentes con plantilla) no reporta hallazgos nuevos frente a `HEAD`.
  Cómo comprobarlo: correr `~/.claude/skills/impeccable/scripts/impeccable` sobre cada archivo y sobre su versión de `HEAD` (`git show HEAD:<ruta>`, copiada a la carpeta del bloque) y comparar `antipattern` y `snippet`. En un archivo nuevo, todo hallazgo cuenta como nuevo.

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

Una `pruebaCambiada` son líneas cambiadas o borradas de una prueba que ya existía. Compárala con la lista de pruebas ajustables de la instrucción: se acepta solo el cambio exacto que pide para esa prueba, ampliar un `import`, o ajustar un helper o un `beforeEach` compartido sin cambiar la entrada ni lo que comprueban las demás pruebas viejas. El detalle va recortado: lee el grupo completo en `git diff HEAD`.

- `pruebaCambiada` en `e2e/inventario.acceptance.spec.ts:171`: HEAD 171: antes: await seleccionarSegmento(page, 'segment-medio-transferencia'); | ahora: await seleccionarSegmento(page, 'medio-transferencia');
- `pruebaCambiada` en `e2e/inventario.acceptance.spec.ts:183`: HEAD 183: antes: await seleccionarSegmento(page, 'segment-medio-transferencia'); | ahora: await seleccionarSegmento(page, 'medio-transferencia');
- `pruebaCambiada` en `e2e/vender.spec.ts:179`: HEAD 179: antes: await venderPage.locator('[data-testid="segment-transferencia"]').click(); | ahora: await venderPage.locator('[data-testid="medio-transferencia"]').click();
- `pruebaCambiada` en `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:453`: HEAD 453: antes: mediciones.push(await medirSegmento(modalCompra.locator('[data-testid="select-medio"]'), 'compra-medio')); | ahora: mediciones.push(await medirSegmento(modalCompra.locator('[data-testid="segment-medio"]'), 'compra-medio'));
- `pruebaCambiada` en `src/app/cartera/ui/abono.modal.spec.ts:343`: HEAD 343: antes: component.onMedioChange({ detail: { value: 'TRANSFERENCIA' } } as CustomEvent); | ahora: component.onMedioChange('TRANSFERENCIA');
- `pruebaCambiada` en `src/app/cartera/ui/abono.modal.spec.ts:770`: HEAD 770: antes: component.onMedioChange(new CustomEvent('ionChange', { detail: { value: 'TRANSFERENCIA' } })); | ahora: component.onMedioChange('TRANSFERENCIA');
- `pruebaCambiada` en `src/app/finanzas/ui/aporte.modal.spec.ts:165`: HEAD 165: antes: const selectMedio = fixture.debugElement.query(By.css('[data-testid="select-medio"]')); | ahora: const selectMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]'));
- `pruebaCambiada` en `src/app/inventario/ui/nueva-compra.modal.spec.ts:381`: HEAD 381: antes: const selectMedio = fixture.debugElement.query(By.css('[data-testid="select-medio"]')); | ahora: const selectMedio = fixture.debugElement.query(By.css('[data-testid="segment-medio"]'));
- `pruebaCambiada` en `src/verificacion/b4b-6/b4b-6.verificacion.spec.ts:566`: HEAD 566: antes: cascada.component.onMedioChange(new CustomEvent('ionChange', { detail: { value: 'TRANSFERENCIA' } })); | ahora: cascada.component.onMedioChange('TRANSFERENCIA');
