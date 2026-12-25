# Tarea B4F.1 — Selector y chip de medio de pago compartidos (issue #30)

**Objetivo:** el medio de pago lleva siempre su ícono y su color en toda la app: Efectivo con el billete verde y Transferencia con las flechas violeta. Hoy solo pasa en el modal de abono y en la pestaña Abonos del expediente; en lo demás es solo texto. Se hace con dos componentes compartidos, no repitiendo íconos.

## Qué hacer

1. **`src/app/shared/ui/medio-pago.ts`:** nombre visible e ícono de cada `MedioPago`, en un solo sitio. `etiquetaMedioPago` se muda aquí desde `cartera/ui/abono-ui.helpers.ts` (no se deja una copia ni un reexport).
2. **`src/app/shared/ui/selector-medio.component.ts`** (`app-selector-medio`): el `ion-segment` con las dos opciones, cada una con ícono y texto, como el de hoy en `abono.modal.ts:188-210` (misma separación de 6 px e ícono de 18 px).
   - Entradas: `medio` (obligatoria), `disabled` (falso por defecto) y `etiquetadoPor` (obligatoria: id de la etiqueta visible, va a `aria-labelledby` del `ion-segment`). Salida: `medioChange`, de tipo `MedioPago`.
   - Emite solo cuando la persona cambia el medio: valida con `esMedioPago` y no emite si está deshabilitado o si el valor es el que ya tenía.
   - `data-testid`: `segment-medio` en el `ion-segment`, `medio-efectivo` y `medio-transferencia` en las opciones. `[disabled]` y `[attr.aria-disabled]` van en el `ion-segment`, como hoy.
3. **`src/app/shared/ui/chip-medio.component.ts`** (`app-chip-medio`): entrada `medio`; el chip que hoy está escrito en `expediente.page.ts:327-337`, con las clases `app-chip`, `app-chip-efectivo` y `app-chip-transferencia` que ya existen en `estilos/_chips.scss`.
4. **Vistas:**
   - `abono.modal.ts`, `aporte.modal.ts`, `nueva-compra.modal.ts` y `vender.page.ts` usan `app-selector-medio`. Su `onMedioChange` pasa a recibir el `MedioPago` (`onMedioChange(medio: MedioPago)`) y conserva lo demás que hace hoy: la guarda de `formularioBloqueado()` en el abono y el cálculo de la vista previa en la compra. En Vender, la etiqueta «Medio de pago» recibe un `id`.
   - `expediente.page.ts`, `resumen-venta.modal.ts` (contado y abono inicial), `resumen-abono.modal.ts` y «Saldo disponible en …» de `nueva-compra.modal.ts` usan `app-chip-medio`. Los textos se leen igual que hoy (C3).
5. **Colores:** los dos colores quedan definidos una sola vez en `src/app/shared/ui/estilos/` (por ejemplo como variables CSS) y los usan el selector y los chips. Los valores no cambian, ni los fondos de los chips.
6. **Limpieza:** quitar los estilos, imports, íconos registrados con `addIcons` y funciones que queden sin uso. En `expediente.page.ts` el ícono `cash-outline` se usa también en otro sitio (línea 308): ese se queda.
7. **Pruebas:** `selector-medio.component.spec.ts`, `chip-medio.component.spec.ts`, las de cada vista que hagan falta y una e2e nueva `e2e/medio-pago.spec.ts`. Cada rama nueva o cambiada lleva una prueba que falla sin ella; el verificador las muta todas.

No cambia nada de dominio, casos de uso, repositorios ni datos guardados.

## Pruebas ajustables (el cambio exacto de cada una)

| Archivo | Cambio |
|---|---|
| `e2e/inventario.acceptance.spec.ts:171` y `:183` | `'segment-medio-transferencia'` → `'medio-transferencia'` |
| `e2e/vender.spec.ts:179` | `segment-transferencia` → `medio-transferencia` |
| `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts:453` | `select-medio` → `segment-medio` |
| `src/app/finanzas/ui/aporte.modal.spec.ts:165` | `select-medio` → `segment-medio` |
| `src/app/inventario/ui/nueva-compra.modal.spec.ts:381` | `select-medio` → `segment-medio` |
| `src/app/cartera/ui/abono.modal.spec.ts:343` y `:770`, `src/verificacion/b4b-6/b4b-6.verificacion.spec.ts:566` | `onMedioChange(<CustomEvent con 'TRANSFERENCIA'>)` → `onMedioChange('TRANSFERENCIA')` |

En esos archivos puedes agregar pruebas nuevas. **Si falla otra prueba que ya existía, no la toques, ni a su entrada.** Si falla porque el cambio rompió algo, corrige el producto. Si falla porque contradice esta tarea, termina lo demás, déjala fallando y nómbrala en tu reporte.

## Rutas permitidas

`src/app/shared/ui/medio-pago*.ts`, `src/app/shared/ui/selector-medio.component*.ts`, `src/app/shared/ui/chip-medio.component*.ts`, `src/app/shared/ui/estilos/**`, `src/app/cartera/ui/**`, `src/app/clientes/ui/expediente.page*.ts`, `src/app/finanzas/ui/aporte.modal*.ts`, `src/app/inventario/ui/nueva-compra.modal*.ts`, `src/app/ventas/ui/resumen-venta.modal*.ts`, `src/app/ventas/ui/vender.page*.ts`, `src/verificacion/b4b-6/b4b-6.verificacion.spec.ts`, `e2e/medio-pago.spec.ts`, `e2e/helpers/**`, `e2e/inventario.acceptance.spec.ts`, `e2e/vender.spec.ts` y `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts`. `e2e/verificacion/b4f-1/` es del verificador: no la toques.

## Cómo probar (manda sobre «Verificación antes de terminar» del contexto base)

- Unitarias, siempre con pocos procesos: `npx ng test --no-watch --runner-config planificacion/herramientas/vitest-pocos-workers.mts --include <archivo>`.
- `npm run lint` y `npm run build`.
- E2e solo de los archivos que tocas, con `--workers=1`. Nada de la suite e2e completa: la corre el CI.
- `aria-disabled` queda en `true` en el botón interno de `ion-button` (issue #37): en las e2e, para saber si un botón está libre usa la clase `button-disabled` del host, como `esperarBotonLibre` de `e2e/aviso-en-modales.spec.ts`. No arregles la #37 aquí ni agregues `aria-disabled` a ningún `ion-button`.
- `node_modules` es un enlace al del checkout principal: no instales ni borres nada ahí.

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
