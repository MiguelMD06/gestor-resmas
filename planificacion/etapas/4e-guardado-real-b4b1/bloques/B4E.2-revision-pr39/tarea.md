# Tarea del bloque B4E.2 — Correcciones de la revisión del PR #39

## Objetivo

Corregir en las pruebas e2e los seis hallazgos que dejó la revisión del PR #39 sobre el bloque B4E.1. **Solo se tocan pruebas; el código de `src/` no cambia.**

## Rutas

**Permitidas:**
- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`
- `e2e/verificacion/b4e-1/**` (crear `b4e-1.verificacion.spec.ts` y borrar `b4e-1.verificador.spec.ts`)
- `e2e/helpers/retener-escritura.ts` (nuevo)

**Prohibidas:** todo lo demás, en especial `src/`, `playwright.config.ts`, `package.json`, `e2e/helpers/falla-guardado-cliente.ts`, `e2e/helpers/segmento.ts`, `e2e/helpers/errores-consola.ts`, las otras pruebas de `e2e/` y `e2e/verificacion/b4e-2/` (es del verificador).

No uses git (regla 2 de este contexto): el renombrado se hace creando el archivo nuevo con el contenido corregido y borrando el viejo.

## Comandos que puedes usar

Corre solo las pruebas de los archivos que tocas; no corras la suite completa.

- `npm run lint`
- `npx playwright test e2e/verificacion/b4b-1 e2e/verificacion/b4e-1 --workers=1` (y con `--repeat-each=3 --workers=2`)
- git de solo lectura: `git status`, `git diff`, `git log`, `git show`, `git ls-files`, `git grep`
- lectura de archivos y búsquedas

No corras `npm run test:unit`, `npm run build` ni `npm run test:e2e` completo: el coordinador los corre al cerrar. Esto manda sobre la sección "Verificación antes de terminar" del contexto.

## Qué hay hoy

- `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:73-131` define `retenerEscrituraSqlite(page, fragmentoSql)`: sustituye `run` de `jeep-sqlite`, guarda el original en `jeep.__origRun`, retiene las sentencias que contienen el fragmento hasta que la prueba llama `liberar()` y devuelve `{ liberar, obtenerConteo }`. Se usa con `'INSERT INTO ventas ('` y `'INSERT INTO abonos ('`.
- `e2e/verificacion/b4e-1/b4e-1.verificador.spec.ts` (196 líneas) tiene su propia copia, `instalarRetencion` (líneas 9-51), que no guarda el original, y dos tests que repiten la misma preparación (líneas 64-102 y 131-166).
- `e2e/helpers/falla-guardado-cliente.ts` (en `main`) guarda el `run` original **una sola vez por página** en `window.__runOriginalJeep` con `??=`, y nunca envuelve una sustitución anterior. El PR #38 agrega `e2e/helpers/falla-escritura.ts` con la misma clave.
- La app: `src/app/ventas/ui/resumen-venta.modal.ts:325-330` (`aceptar()` sale si `guardando() || guardado()` y después pone `guardando` en `true`); la venta exitosa muestra el aviso "Venta registrada" (`src/app/ventas/ui/vender.page.ts:1150`). `src/app/cartera/ui/resumen-abono.modal.ts:122-130`: **Aceptar** del abono lleva `[disabled]="guardando() || guardado() || volviendo()"`, `[attr.aria-disabled]` igual y `[attr.aria-busy]="guardando() ? 'true' : null"`. Las escrituras pasan por una cola FIFO (`SerialQueue`, `src/app/shared/infrastructure/sqlite/capacitor-sql-database.adapter.ts:74`).
- Ionic pone `pointer-events: none` en un `ion-button` deshabilitado, así que `click({ force: true })` no llega al manejador; `locator.dispatchEvent('click')` sí llega al `(click)` del host.
- El segmento de abonos del expediente muestra `Abonos · {{ n }}` (`src/app/clientes/ui/expediente.page.ts:227-229`); al cerrarse el modal del abono, el expediente se recarga y cambia su contenido por el de carga.

## Qué hay que hacer (decisiones aprobadas D6 a D9)

1. **Ayudante compartido (D8).** Crear `e2e/helpers/retener-escritura.ts` con `export async function retenerEscrituraSqlite(page, fragmentoSql)`. Guarda el `run` original en `window.__runOriginalJeep` con `??=` (misma clave y tipo que `falla-guardado-cliente.ts`) y sustituye `run` sobre ese original, así que nunca envuelve otra sustitución. Retiene las sentencias que contienen el fragmento hasta `liberar()`. Debe exponer lo que necesitan las dos pruebas: cuántas veces se intentó la sentencia y cuántas se aplicaron (terminó el `run` original). Comentarios en inglés. Usarlo en `b4b-1` (borrar la copia local) y en `b4e-1` (borrar `instalarRetencion`). El conteo de filas de `b4e-1` (consulta con `jeep.query`) puede quedarse en el spec o pasar al ayudante.
2. **Doble toque real (D6).** En la prueba de la venta de `b4e-1`: quitar `aceptar.click({ force: true, noWaitAfter: true, timeout: 2000 }).catch(() => undefined)`. Con la escritura retenida y **Aceptar** ya deshabilitado y con `aria-busy="true"`, hacer el segundo toque con `await aceptar.dispatchEvent('click')`. Comprobar que mientras está retenida no hay nada aplicado. Liberar, esperar el aviso con el texto exacto "Venta registrada" y, después, comprobar: se intentó 1 vez, se aplicó 1 vez y `ventas` tiene 1 fila. (Si la guarda de `aceptar()` faltara, el segundo guardado entraría a la cola y para cuando aparece el aviso ya habría corrido: la prueba fallaría.)
3. **Aceptar del abono mientras guarda (D7).** Con `INSERT INTO abonos (` retenida, comprobar que `btn-aceptar-abono` está deshabilitado y con `aria-busy="true"`: dentro del `expect.poll` de `b4b-1` (hoy líneas 408-426, agregando esos campos al objeto que se compara) y en la prueba del abono de `b4e-1`, junto a la aserción de `btn-cancelar-abono`.
4. **Preparación en una función (D8).** En `b4e-1`, sacar a una función la preparación común (aporte de 200000, compra de 1 caja a 100000, cliente Ana Pérez, venta a fiado de 1 unidad a 15000 hasta abrir el resumen) y usarla en los dos tests.
5. **Detalles (D9).**
   - `b4b-1`: los dos `fill` del monto del abono (hoy líneas 390 y 397) usan `[data-testid="input-monto-abono"] input:not(.cloned-input)`.
   - `b4b-1`: antes del clic en `segment-abonos` (hoy línea 435), `await expect(segmento).toHaveText('Abonos · 1')` o equivalente con ese texto exacto.
   - Renombrar la prueba a `e2e/verificacion/b4e-1/b4e-1.verificacion.spec.ts` (crear el nuevo, borrar el viejo).

Todo lo demás de las dos pruebas (mediciones de colores y opacidades, `BOTONES_MEDICION`, una sola venta y un solo abono) queda igual. Sin esperas fijas (`waitForTimeout`, `setTimeout` con tiempo, `page.clock`).

## Criterios de aceptación

El verificador comprobará exactamente estos (`criterios.md` del bloque):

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
