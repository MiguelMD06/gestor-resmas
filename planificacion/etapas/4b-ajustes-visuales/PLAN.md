# Etapa 4B — Ajustes visuales de la Etapa 4

**Estado:** ✅ hecha (B4B.1–B4B.4), integrada con el PR #32 · **Rama del plan:** `docs/plan-etapa-4b` · **Rama de implementación:** `fix/etapa-4b-ajustes-visuales` (sale del `main` actual, con el plan ya integrado) · **Entrega:** un PR a `main` · **Pruebas:** Vitest (`ng test`) + Playwright (`e2e/`)
**Objetivo:** cerrar las observaciones visuales que quedaron de la revisión de la Etapa 4 (issues #24, #25, #26, #27 y #28) antes de empezar la Etapa 5.

## Qué hay hoy

- **`main` en `d131154`**, con la Etapa 4 integrada (PR #23). No hay PRs abiertos. Issues abiertas: #24 a #28 y #30.
- **#24, botón deshabilitado:** no hay estilo propio para `[disabled]` en `src/app/shared/ui/estilos/` (`_botones.scss` solo define tamaño, radio y color), así que Ionic aplica su opacidad por defecto y el botón deshabilitado se ve igual que el que está guardando (lima atenuado). Los mockups de la Etapa 4 (`ModalAbonoEstados.dc.html`, `ClientesEstados.dc.html`) usan `button[disabled]{background:#2A2C31;color:#8A8E96}` y, para el botón con borde, `border-color:#3A3D44;color:#6B6F78`. Los de la 3B (`ModalAporte`, `VenderEstados`) usan `#1F2125`. El estado guardando es lima con opacidad 0,6 (`VenderEstados.dc.html:95`). Hoy solo `resumen-abono.modal.ts:110` marca el botón con `aria-busy` mientras guarda.
- **#25, "Hoy" en la fecha del abono:** `formatearFechaHoraLegible` (`src/app/cartera/ui/abono-ui.helpers.ts:5`) siempre arma la fecha completa. La usan el campo de fecha del abono (`abono.modal.ts:526`), el resumen (`resumen-abono.modal.ts:55`) y las listas del expediente (`expediente.page.ts:256` y `:330`). Solo el mockup `ModalAbono.dc.html:71` dice "Hoy · 10:20 a. m."; los de Vender, compra y aporte muestran la fecha completa.
- **#26, el aviso tapa acciones:** el aviso "Abono registrado" se crea en `resumen-abono.modal.ts:387` con `duration: 2500` y `position: 'bottom'`. Tapa la barra de pestañas (`shell/tabs.page.ts:10`) y, si se abre **Pagar todo** enseguida, el botón **Revisar pago**. Los avisos de error de `abono.modal.ts:811` y `cliente.modal.ts:306` también salen abajo, encima del botón principal del modal.
- **#27, botones sin deuda:** `expediente.page.ts:196-220` deja **Registrar abono** y **Pagar todo** visibles y deshabilitados cuando `exp.deuda.total <= 0` (E5 de la Etapa 4). El esqueleto de carga (`:121` y `:131`) los muestra deshabilitados mientras carga. Lo verifican `expediente.page.spec.ts:423-425` y `src/verificacion/b4-3/b4-3.verificacion.spec.ts:240-251` y `:374`.
- **#28, segmento:** `_segmento.scss` da al `ion-segment` `padding: 4px` y `min-height: 48px`, y al botón `min-height: 40px`; el indicador activo queda casi sin separación abajo. Falta medir en el navegador de dónde salen los píxeles (el indicador de Ionic o el alto del botón).
- **#30 (íconos del medio de pago en toda la app)** es una mejora con una decisión de diseño pendiente; no entra en esta etapa (ver "Por aprobar", punto 5).

## Specs

| ID | Requisito | Fuente |
|----|-----------|--------|
| S1 | "Con deuda $ 0, ¿**Pagar todo** se oculta […] o se queda deshabilitado?" → "El #27 me gustaría que se ocultara el botón, de pago y de registrar abono ya que si no hay deuda no hay abono por realizar." | issue #27; L1 |
| S2 | "**Deshabilitado:** fondo gris y texto `#8A8E96` […] **Guardando:** lima con opacidad 0.6" | issue #24 |
| S3 | "Con la fecha del día, "Hoy · 10:20 a. m."; con otra fecha, la fecha completa como hoy." | issue #25 |
| S4 | "El aviso no tapa acciones ni la barra de pestañas." | issue #26 |
| S5 | "La misma separación de 4 px arriba, abajo y a los lados (`.segmento{padding:4px}`)" | issue #28 |
| S6 | "los estados deshabilitados se reflejan también para lectores de pantalla" · "Nunca `new Date()` directo […] siempre el token `CLOCK`" | reglas 10 y 11 de `CLAUDE.md` |

### Ejemplos de aceptación

Datos de partida: los de la Etapa 4 (Ana con F1 y F2, deuda $40.000; Beto sin compras). El `CLOCK` marca 2026-11-20 12:00.

| ID | Situación | Resultado esperado |
|----|-----------|--------------------|
| E1 | Expediente de Ana con deuda. | **Registrar abono** y **Pagar todo · $ 40.000** visibles y habilitados, como hoy |
| E2 | "Pagar todo" de Ana y vuelta al expediente. | Ana queda "Al día" y **no aparecen** ni **Registrar abono** ni **Pagar todo** (no están en el DOM, tampoco ocultos con CSS). La deuda total muestra $ 0 |
| E3 | Expediente de Beto (nunca compró). | tampoco aparecen los dos botones |
| E4 | Expediente cargando. | el esqueleto sigue mostrando los dos botones deshabilitados con `aria-disabled="true"` (regla 3): aún no se sabe si hay deuda |
| E5 | Botón principal deshabilitado (p. ej. **Revisar abono** con un monto mayor que la deuda). | fondo `#2A2C31`, texto `#8A8E96`, opacidad 1. El botón con borde deshabilitado: borde `#3A3D44`, texto `#6B6F78`. Igual en Vender, compra, aporte, cliente y abono |
| E6 | Botón principal guardando (p. ej. **Aceptar** del resumen del abono mientras guarda). | sigue lima, con opacidad 0,6, `disabled` y `aria-busy="true"`. Al terminar con error, vuelve a lima habilitado |
| E7 | Campo **Fecha del abono** con la fecha actual del `CLOCK`. | "Hoy · 12:00 p. m." |
| E8 | Fecha del abono de ayer, o el 2026-11-20 de otro año (2025-11-20 12:00). | la fecha completa: "19 nov 2026 · 12:00 p. m." y "20 nov 2025 · 12:00 p. m." |
| E9 | Fecha justo en el límite del día: 2026-11-20 00:00 y 2026-11-19 23:59. | "Hoy · 12:00 a. m." y "19 nov 2026 · 11:59 p. m." |
| E10 | Guardar un abono y tocar enseguida **Pagar todo**. | el aviso "Abono registrado" no tapa el botón **Revisar pago** ni la barra de pestañas |
| E11 | Error al guardar en el modal de abono o en el de cliente. | el aviso de error se ve y no tapa el botón principal, que queda habilitado para reintentar |
| E12 | Filtro "Todos · N" de Clientes a 390 px, y los demás segmentos (Facturas / Abonos, modos del abono, medio de pago en abono y Vender). | el fondo del botón activo queda a 4 px (±1 px) del borde del contenedor en los cuatro lados |
| E13 | Correr las pruebas unitarias y e2e que ya existen. | pasan; solo cambian las que verificaban los botones deshabilitados sin deuda (pasan a verificar que no están) |

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D1 | **Sin deuda no hay botones (#27):** con `exp.deuda.total <= 0`, el bloque `acciones-deuda` del expediente no se renderiza (`@if`). El esqueleto de carga no cambia. Se actualizan E5 de la Etapa 4 (nota de reemplazo), `comun/diseno.md` (sección Clientes) y las pruebas que lo verificaban. El mockup `ClientesEstados` mostraba **Registrar abono** deshabilitado: manda S1. | Lo decidió Miguel (L1). El dominio sigue rechazando con `SIN_DEUDA`, así que no cambia nada fuera de la vista. |
| D2 | **Gris de deshabilitado `#2A2C31`** (texto `#8A8E96`; botón con borde `#3A3D44` y `#6B6F78`), en `_botones.scss`, para `ion-button` deshabilitado que **no** tenga `aria-busy="true"`; con `aria-busy="true"` queda lima con opacidad 0,6. Se quita la opacidad por defecto de Ionic con `--opacity`/`::part(native)`. | Son los valores de los mockups más recientes (Etapa 4) y los mismos del indicador del segmento. Separar por `aria-busy` cumple a la vez S2 y la regla 10. |
| D3 | **Cada botón que guarda lleva `[attr.aria-busy]`** mientras guarda: compra, aporte, cliente, resumen de venta, abono y resumen de abono. | Sin esa marca, D2 pintaría de gris también el botón que está guardando. |
| D4 | **"Hoy" solo en el abono (#25):** función pura nueva `formatearFechaHoraRelativa(fecha, ahora)` en `abono-ui.helpers.ts`, que compara año, mes y día (no 24 horas). La usan el campo **Fecha del abono** y el resumen del abono, con `ahora` del `CLOCK`. Las listas del expediente siguen con la fecha completa. | Es lo que dicen los mockups aprobados; Vender, compra y aporte no lo usan. Comparar el día evita el error de "hace menos de 24 h". |
| D5 | **Avisos (#26):** función compartida `mostrarAviso` en `shared/ui/aviso.ts` (cubre `ToastController`). El de éxito que sale al cerrar un modal se ancla encima de la barra de pestañas (`positionAnchor` con un `id` en `ion-tab-bar`) y se descarta al abrir otro modal desde el expediente. Los de error dentro de un modal salen arriba (`position: 'top'`, debajo del encabezado y del área segura). | Cubre los dos casos de la issue: el aviso de éxito ya no tapa la barra ni el modal siguiente, y el de error no tapa el botón para reintentar. Una sola función evita repetir la configuración en cada modal. |
| D6 | **Segmento (#28):** el coordinador mide primero en el navegador a 390 px (alto del contenedor, del botón y del indicador) y deja la medida en `revision/`; la corrección va en `_segmento.scss` según esa medida. | Todavía no se sabe de dónde salen los píxeles; corregir sin medir puede romper los demás segmentos. |
| D7 | **Dos bloques con la skill `ciclo-verificado`**, en secuencia sobre la rama de implementación, con los modelos de la Etapa 4 (implementador `gemini-4-hydrogen-medium`, verificador `gemini-4-hydrogen-high`). Respaldo: para implementar, siempre `gemini-3.8-flash-high`; para verificar, `gemini-4-argon-high`. El script no cambia de modelo solo: con `SIN_CUOTA` el coordinador relanza el bloque con el respaldo y un `retoma.md`. Las pruebas del verificador quedan en `src/verificacion/<bloque>/` y `e2e/verificacion/<bloque>/`. | Igual que en la Etapa 4 (D10 y D11), con 7,2 GB de RAM. |
| D8 | **Milestone "Etapa 4B"** con las issues #24 a #28; el PR las cierra con `Closes #N`. | `comun/flujo-de-trabajo.md`. |
| D9 | **Confirmaciones y errores con tarjeta al centro (reemplaza la posición de los avisos de D5):** `mostrarAviso` deja de usar `ion-toast` y muestra una tarjeta pequeña centrada, no interactiva (no oscurece ni recibe toques), con ícono y texto. **Éxito:** chulo verde `#34D399` y el texto ("Venta registrada", "Abono registrado"); sale cuando el modal ya terminó de cerrarse y la vista ya muestra los datos nuevos; fundido de entrada (≈150 ms), 1,2 s visible, fundido de salida (≈200 ms); `role="status"`. **Error:** X roja `#FF6B6B`, un título según la acción ("No se pudo guardar", "No se pudo registrar la venta"…) y debajo el mensaje de `mensajes-error.ts`; unos 3 s; `role="alert"`; el modal o la vista quedan como estaban, con el botón habilitado. Una sola tarjeta a la vez y abrir un modal la quita (como en D5). Los errores de cada campo siguen junto al campo. | Miguel probó la APK (L5): el aviso de éxito abajo, saliendo mientras el modal se cierra y la vista se recarga, se ve como un fallo. Propuso la tarjeta al centro y pidió el mismo estilo para los errores (L6); aprobó los dos mockups (L7): `revision/mockup-confirmacion-centro.png` y `revision/mockup-errores-centro.png`. |

## Bloques

| ID | Bloque | Specs | Rutas | Implementador · verificador | Ola |
|----|--------|-------|-------|-----------------------------|-----|
| B4B.1 | Estilos compartidos: botón deshabilitado y segmento (#24, #28) | S2, S5, S6; D2, D3, D6; E5, E6, E12, E13 | `shared/ui/estilos/_botones.scss`, `_segmento.scss`; el `aria-busy` de los botones que guardan en `finanzas/ui/aporte.modal.ts`, `inventario/ui/nueva-compra.modal.ts`, `clientes/ui/cliente.modal.ts`, `ventas/ui/resumen-venta.modal.ts`, `cartera/ui/abono.modal.ts` y `resumen-abono.modal.ts`; sus pruebas | ciclo | 1 |
| B4B.2 | Expediente sin botones sin deuda, "Hoy" y avisos (#25, #26, #27) | S1, S3, S4, S6; D1, D4, D5; E1–E4, E7–E11, E13 | `clientes/ui/expediente.page.ts`, `cartera/ui/abono-ui.helpers.ts`, `abono.modal.ts`, `resumen-abono.modal.ts`, `clientes/ui/cliente.modal.ts`, `shell/tabs.page.ts`, `shared/ui/aviso.ts` (nuevo); sus pruebas, `src/verificacion/b4-3/`, `e2e/etapa-4.acceptance.spec.ts` | ciclo | 2 |
| B4B.3 | Confirmaciones y errores al centro (#26) | S4, S6; D9; E10, E11 | `shared/ui/aviso.ts`, `aviso-opciones.ts` y su prueba (la tarjeta), los diez sitios que llaman a `mostrarAviso` y sus pruebas, `tabs.page.ts` (quitar el ancla si sobra), `e2e/expediente-avisos.spec.ts` | ciclo | 3 |
| B4B.4 | Cierre del abono en un solo movimiento (#26) | D9; L8 | `cartera/ui/abono.modal.ts`, `resumen-abono.modal.ts`, `clientes/ui/expediente.page.ts`, sus pruebas, `e2e/cierre-abono.spec.ts` (nuevo) | ciclo | 4 |

**Por qué en este orden:** B4B.1 toca estilos que se ven en todas las vistas; B4B.2 toca `abono.modal.ts` y `resumen-abono.modal.ts` después de que B4B.1 les agregue el `aria-busy`, así los dos bloques no editan las mismas líneas a la vez. B4B.3 se agregó después de la prueba en el teléfono (D9) y cambia la función que dejó B4B.2. Ningún bloque corre `npm install`.

## Verificación

Además del caso feliz, los criterios de cada bloque cubren:

- **límites:** la deuda que pasa de $1 a $0 (los botones desaparecen) y de $0 a $1 en una recarga; la fecha a las 00:00 y a las 23:59 (E9), el mismo día de otro año (E8);
- **segundo y último elemento:** todos los segmentos de la app, no solo el primero (E12); todos los botones que guardan, no solo el del abono (E5, E6);
- **repetir la acción:** guardar un abono y abrir otro modal enseguida (E10); dos abonos seguidos con su aviso;
- **fallos:** error al guardar con el botón habilitado de nuevo y el aviso visible (E6, E11);
- **otro cliente:** Ana con deuda y Beto sin deuda en la misma sesión (E1, E3);
- **lectores de pantalla:** `aria-disabled` y `aria-busy` correctos en cada estado (regla 10).

### Verificación del coordinador

1. Integrar el PR del plan, crear el milestone "Etapa 4B" y la rama `fix/etapa-4b-ajustes-visuales` desde `main`.
2. Antes del B4B.1, medir el segmento a 390 px (D6) y guardar capturas de antes en `revision/`.
3. Por cada bloque: `tarea.md`, `instruccion.md` (`comun/base.md` + `tarea.md`, empieza con `[MODO EJECUTOR]`), `criterios.md` y `ciclo.json`; lanzar el ciclo en segundo plano y leer `resultado.json`. Después: `npm run lint`, `npm run build` y el commit del bloque.
4. Al terminar: `lint`, `test:unit`, `build` y `test:e2e`; capturas de después a 390 px de los estados de E2, E5, E6, E7, E10 y E12 contra los mockups; APK de debug (`npm run apk`) para la prueba de Miguel en el teléfono.
5. PR con el checklist de la regla 12 y `Closes #24`, `#25`, `#26`, `#27`, `#28`.

## Commits

1. `docs: plan de la Etapa 4B (ajustes visuales)` (PR del plan)
2. `fix: gris en botones deshabilitados y separación del segmento (#24, #28)` (B4B.1)
3. `fix: expediente sin acciones sin deuda, «Hoy» en el abono y avisos que no tapan (#25, #26, #27)` (B4B.2)
4. `fix: confirmaciones y errores con tarjeta al centro (#26)` (B4B.3)
5. `fix: cierre del abono en un solo movimiento (#26)` (B4B.4)
6. `docs: cierre de la Etapa 4B`

## Resultado

| Bloque | Commit | Ciclo | Qué quedó |
|--------|--------|-------|-----------|
| B4B.1 | `b60a69d` | aprobado, 0 correcciones (13/13) | botón deshabilitado gris y guardando lima 0,6 (#24); el gris del segmento activo a 4 px en los cuatro lados en los diez segmentos (#28) |
| B4B.2 | `6cab7f2` | aprobado, 0 correcciones (15/15) | sin deuda no aparecen **Registrar abono** ni **Pagar todo** (#27); "Hoy · …" en el campo y el resumen del abono (#25); `mostrarAviso` compartido para los diez avisos (#26) |
| B4B.3 | `89edc10` | aprobado, 1 corrección (15/15) | confirmaciones y errores con tarjeta al centro (D9); los éxitos salen desde el expediente y Vender después de cerrar el modal y recargar |
| B4B.4 | `1573402` | aprobado, 0 correcciones (9/9) | el abono cierra en un solo movimiento (L8) |

- Pruebas al cierre: `npm run lint`, 587 pruebas unitarias, `npm run build` sin advertencias y todas las e2e en verde (prueba final del ciclo del B4B.4).
- Probado por Miguel en el teléfono con la APK de debug: #24, #25, #27 y #28 (L5, L7) y la tarjeta al centro (L8). El cierre del abono del B4B.4 se verificó con cuadros cada 60 ms (`revision/b4b4-cierre-abono-antes.png` y `-despues.png`).
- Fuera de la etapa: #30 (íconos del medio de pago en toda la app), para la Etapa 5.

## Aprobado

Aprobado por Miguel el 2026-11-28 (L2 a L4).

1. ✅ **Gris de deshabilitado:** `#2A2C31` de los mockups de la Etapa 4, en lugar del `#1F2125` de la 3B (D2).
2. ✅ **"Hoy" solo en el campo y el resumen del abono,** no en Vender, compra ni aporte (D4).
3. ✅ **Avisos:** el de éxito encima de la barra de pestañas y descartado al abrir otro modal; los de error dentro de un modal, arriba (D5).
4. ✅ **Dos bloques en secuencia** con los modelos de la Etapa 4; respaldo `gemini-3.8-flash-high` para implementar y `gemini-4-argon-high` para verificar (D7).
5. ✅ **#30 queda fuera:** necesita decidir si el medio de pago lleva ícono en toda la app; se puede tratar en la Etapa 5, que también muestra medios de pago (retiros y traspasos).

## Log

Mensajes del usuario copiados textualmente; las notas del coordinador van entre corchetes.

- **L1** (2026-11-27): "El #27 me gustaría que se ocultara el botón, de pago y de registrar abono ha que si no hay deuda no hay abono por realizar. Y haz un plan para los bugs visuales" [Decisión del #27: se ocultan **Registrar abono** y **Pagar todo** cuando el cliente no tiene deuda (D1). Plan para #24, #25, #26 y #28; #30 es una mejora y queda fuera.]
- **L2** (2026-11-28): "1. De acuerdo. 2. Si. 3. De acuerdo. 4. Recuerdame los modelos antes de dar por aprobado todo. 5. Si" [Puntos 1, 2, 3 y 5 aprobados; el 4 queda pendiente.]
- **L3** (2026-11-28): "Para el respaldo se usa gemini 3.8 flash siempre que sea implementar, el respaldo de verificar es Argon. […]" [Respaldo anotado en D7.]
- **L4** (2026-11-28): "Aprobado, […] y haz el commit" [Plan aprobado.]
- **L5** (2026-11-28): "Listo, Claude, ya hice las pruebas. El cliente sin deuda, pues no le aparece el registrar abono ni pagar todo. Al registrar el abono, pues aparece el abono registrado en la parte de abajo. No tapa las pestañas, está por encima, pero pues la verdad no me gusta la forma de donde se coloca, porque el momento el modal de registrar el abono desaparece. Parece como si la aplicación se estuviera como bugueando, ¿sí? O sea, da como un efecto visual extraño que no, pues, parece agradable ni como, pues, bien a la vista, ¿sí? ¿Sí me hago entender? La fecha del abono no aparece como hoy, pero la verdad no le veo problema a eso. Pues obviamente va en contra del mockup, pero pues no hay problema que aparezca 28 de noviembre, o sea, ya uno sabe que 28 de noviembre es hoy, entonces pues no hay problema. Botones deshabilitados que se vean grises, eso aparece así tal cual, cumple con lo que me pides que revise. El gris de la opción activa queda parejo a los 4 lados, eso también aparece. Y pues la verdad lo que te dije ahorita, el venta registrada también me molesta que aparezca así abajo ahí, porque cuando se quita, o sea, cuando se actualiza la ventana parece como si estuviera bugueando el modal con la ventana. Entonces hace como un efecto visual extraño que no me agrada, la verdad. Lo que te propongo yo es que no sé si puedes hacer un mockup y pues mostrarme la ruta de la imagen y yo la busco. Donde hagas como si fuera un cuadrito, o sea, un modal pequeño. Pues obviamente no será como un modal porque no es interactuable, pero una ventana pequeña donde aparezca como un chulo de confirmado de venta exitosa, y que aparezca ahí abajo el texto venta registrada, como un modal pequeñito que diga pin, venta registrada, y pues que se quite de una vez para como evitar ese bug visual. No sé qué piensas." [Prueba de la APK de B4B.1 y B4B.2: #24, #27 y #28 bien. El aviso de éxito abajo se ve como un fallo; mockup de la tarjeta al centro en `revision/mockup-confirmacion-centro.png`.]
- **L6** (2026-11-28): "Para la primera pregunta, sí me gusta así tal cual como está, pero me gustaría también cambiar que los errores aparezcan de esa misma forma, para, pues, por lo que te decía yo, buscar que la página sea lo más homogénea posible, la aplicación, discúlpame, sea lo más homogénea posible, para que no haya como, aparece el error, una alerta pequeña, pero el éxito aparece un cuadro en el centro, entonces va a quedar como raro para el usuario. Y sobre la segunda pregunta, te envío la foto sobre en qué parte lo vi en la sección de clientes, en los abonos. Al registrar un abono, ahí hay dos secciones, ¿no? Factura y abono. En las dos aparece con fecha del 28 de noviembre, no aparece con hoy." [Tarjeta al centro aprobada; errores con el mismo estilo: mockup en `revision/mockup-errores-centro.png`. La captura era la lista de abonos del expediente, que lleva la fecha completa por D4.]
- **L7** (2026-11-28): "Aprobó el diseño del error, me parece perfecto. Y sobre lo del hoy, en la fecha pues es para hoy. Al revisar a la 1, confirmo que sí aparece. Estaba buscando donde no era, entonces está validado por mí. Y continúa con el plan como lo estableciste ahí, tal cual, para pues implementar este nuevo cambio." [D9 y B4B.3 aprobados. «Hoy» validado en el teléfono.]
- **L8** (2026-11-29): "Prueba confirmada, pues hay una cosa todavía al momento de hacer el abono que no me gusta cómo se comporta el modal, porque lo hace tan rápido que pues se hace un efecto visual raro. Entonces aún no queda bien esa parte de la transición de cierre y pues muestra la verificación de que fue exitoso el guardado. O bueno, pues que fue exitosa la acción. Luego de que verifiques esto, pues sí puedes hacer el commit de cierre y subir la rama y abrir el PR." [B4B.3 confirmado en el teléfono. Cuadros grabados del cierre del abono (`revision/b4b4-cierre-abono-antes.png`): baja el resumen, reaparece el modal de abono y baja también; dos deslizamientos seguidos. Bloque B4B.4 para cerrarlo en un solo movimiento; después, cierre de la etapa y PR.]

---

# Correcciones de la revisión del PR #32

**Estado:** ✅ hecho (L11) · **Rama:** `fix/etapa-4b-ajustes-visuales` (la misma del PR) · **Revisión:** Juan, CHANGES_REQUESTED sobre `f2277c2`, CI en verde.

## Specs de la revisión

Puntos de la revisión copiados textualmente (resumidos solo donde el texto es largo; la fuente es la revisión del PR #32).

| ID | Punto | Arreglo pedido |
|----|-------|----------------|
| R1 | "Los cinco commits (`924e61d`, `0c499b1`, `3b8ab21`, `b104a2f` y `f2277c2`) terminan con una línea `Claude-Session: https://claude.ai/code/session_…`, y la descripción del PR repite el enlace al final." | "Correr `git filter-branch --msg-filter \"sed '/^Claude-Session:/d'\" -- origin/main..HEAD`. Confirmar que el árbol no cambió: `git diff f2277c2 HEAD` debe salir vacío. Hacer `git push --force-with-lease` y borrar el enlace de la descripción del PR." |
| R2 | "\"Abono registrado\" y \"Venta registrada\" solo se muestran si `errorCarga() === null`." (`expediente.page.ts:697`, `vender.page.ts:1149`) | "mostrar el aviso de éxito después de `ROL_GUARDADO` aunque la recarga falle (la tarjeta no recibe toques y deja ver debajo el error con **Reintentar**). Hay que ajustar las pruebas que hoy exigen lo contrario: `expediente.page.spec.ts:515` y `vender.page.spec.ts:1110`." |
| R3 | "`ocultarModalParaCierre()` pone el `ion-modal` en `visibility: hidden`, `opacity: 0` y `pointer-events: none`. Si después falla `modalCtrl.dismiss(...)` […] no lo revierte." | "agregar un `restaurarModalVisible()` que devuelva `animated`, `visibility`, `opacity` y `pointerEvents`, llamarlo en los `catch` del `dismiss` de `abrirResumen()` y `cancelar()`, y cubrirlo con una prueba." |
| R4 | "`registrarAbono.registrar` guarda, pero `modalCtrl.dismiss` falla. **Aceptar** y **Volver a editar** quedan deshabilitados por `guardado()` […] y nada dice que el abono se guardó." | "mostrar la misma nota \"Abono registrado\" cuando `guardado()` sea verdadero, y agregar un botón **Cerrar** que reintente `dismiss({ guardado: true }, ROL_GUARDADO)`." |
| R5 | "si `modal.onDidDismiss()` falla después de que `alGuardar()` registró la venta, el `catch` muestra \"No se pudo abrir\"" (`vender.page.ts:1156`) | "en ese `catch`, si `ventaGuardada` es verdadero, esperar `recargaPendiente` y mostrar \"Venta registrada\" en lugar del error, como hace `abono.modal.ts:810` con `abonoGuardado`." |
| R6 | A **Confirmar venta** (`vender.page.ts:444`) le falta `[attr.aria-busy]`. | "Agregar `[attr.aria-busy]=\"abriendoResumen() \|\| guardando() ? 'true' : null\"`, como en **Revisar abono**." |
| R7 | `expediente.page.ts:649` y `:684`: sobra el `void` de `void descartarAviso()`. | "Quitar el `void` o la llamada." |
| R8 | `resumen-abono.modal.ts:326` inyecta `CLOCK` con `{ optional: true }` y cae sin avisar a la fecha completa (regla 11). | "Proveer `CLOCK` en `src/verificacion/b4-3/b4-3.verificacion.spec.ts:520` y en `src/verificacion/b4-4/b4-4.verificacion.spec.ts`, e inyectarlo sin `optional`." |
| R9 | Pruebas que dejan vivos el aviso y su timer en `document.body`: `abono.modal.spec.ts:451`, `expediente.page.spec.ts:520, 554 y 568`, `vender.page.spec.ts:1118 y 1152`, `clientes.page.spec.ts:224` y `nueva-compra.modal.spec.ts:222`. | "Llamar a `descartarAviso()` en `afterEach`, como hacen `cliente.modal.spec.ts` y `aporte.modal.spec.ts`." |
| R10 | `abono-ui.helpers.spec.ts:14-17`: falta el límite superior de "Hoy". | "Agregar `2026-11-20 23:59:59` → `Hoy · 11:59 p. m.` y `2026-11-21 00:00:00` → `21 nov 2026 · 12:00 a. m.`." |
| R11–R12 | Esperas fijas en e2e y tarjeta de error armada a mano en dos e2e. | Van a una issue con el motivo (L10). |

## Qué hay hoy (comprobado)

- R1: `git log origin/main..HEAD` tiene 5 commits con `Claude-Session:`.
- R2: `expediente.page.ts:695-699` y `vender.page.ts:1149-1151` condicionan el aviso a `errorCarga() === null`.
- R3: los `catch` de `abono.modal.ts:738` y `:805` solo tienen un comentario; `ocultarModalParaCierre()` está en `:858`.
- R4: `resumen-abono.modal.ts:385-389` ignora el fallo del `dismiss`; no hay nota de éxito. `resumen-venta.modal.ts:98-102` sí la tiene (`data-testid="mensaje-venta-registrada"`).
- R8: `resumen-abono.modal.ts:326` `inject(CLOCK, { optional: true })`.

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D10 | **R1 lo hace el coordinador** antes de lanzar el bloque: `filter-branch` sobre `origin/main..HEAD`, comprobar `git diff f2277c2 HEAD` vacío y que ningún mensaje tenga `Claude-Session`. El `push --force-with-lease` va una sola vez, al final, con el commit del bloque; ahí se borra el enlace de la descripción del PR. Los commits nuevos se hacen sin trailers. | Es git, no código. Un solo force-push evita reescribir dos veces la rama que Juan revisa. |
| D11 | **R2–R10 en un solo bloque `B4B.5`** con la skill `ciclo-verificado`: implementador `gemini-4-hydrogen-medium`, verificador `gemini-4-hydrogen-high`; respaldo `gemini-3.8-flash-high` y `gemini-4-argon-high` (D7). | Son arreglos cortos que comparten archivos (`expediente.page.ts`, `vender.page.ts`, sus pruebas); separarlos obligaría a dos ciclos sobre las mismas líneas. |
| D12 | **R2:** tras `ROL_GUARDADO` (o `ventaGuardada`) el aviso de éxito sale siempre, también si la recarga falla; la vista queda con su estado de error y **Reintentar**. | Lo pide Juan: el dato ya está guardado y ocultar la confirmación invita a registrarlo dos veces (dinero duplicado). |
| D13 | **R4:** en el resumen del abono, con `guardado()` verdadero se muestra la nota "Abono registrado" (como `resumen-venta.modal.ts`) y un botón **Cerrar** habilitado que reintenta `dismiss({ guardado: true }, ROL_GUARDADO)`, con su guarda de proceso (regla 2). | Sin eso, si el cierre falla el usuario queda sin salida ni confirmación. |
| D14 | **Un commit** `fix: correcciones de la revisión del PR #32` con R2–R10. | Es una sola entrega de revisión; queda claro para la segunda revisión de Juan. |
| D15 | **Issue** "Pruebas e2e: esperas fijas y tarjeta de error armada a mano" con R11 y R12 copiados, el motivo (más trabajo, no bloquea, no toca dinero) y milestone "Etapa 5". | Lo permite la revisión ("Si no entran en este PR, van como issue con el motivo"). |

## Bloque

| ID | Bloque | Specs | Rutas | Implementador · verificador |
|----|--------|-------|-------|-----------------------------|
| B4B.5 | Correcciones de la revisión del PR #32 | R2–R10; D12, D13 | `clientes/ui/expediente.page.ts`, `ventas/ui/vender.page.ts`, `cartera/ui/abono.modal.ts`, `cartera/ui/resumen-abono.modal.ts`; sus pruebas; `cartera/ui/abono-ui.helpers.spec.ts`, `clientes/ui/clientes.page.spec.ts`, `inventario/ui/nueva-compra.modal.spec.ts`; `src/verificacion/b4-3/`, `src/verificacion/b4-4/`; las e2e que asertan el aviso tras recargar (`e2e/expediente-avisos.spec.ts`, `e2e/vender.spec.ts`, `e2e/cierre-abono.spec.ts`, `e2e/verificacion/b4b-3/`, `e2e/verificacion/b4b-4/`), solo en esas aserciones | ciclo (Hydrogen medium · Hydrogen high) |

## Criterios de aceptación de B4B.5

- C1 (R2, expediente): abono guardado (`ROL_GUARDADO`) y `cargarExpediente` falla → se muestra la tarjeta "Abono registrado" **y** el estado de error de carga con **Reintentar**. Con recarga exitosa, igual que hoy. Con `ROL_CANCELAR`, no hay tarjeta.
- C2 (R2, Vender): venta guardada y `cargarDatos` falla → tarjeta "Venta registrada" **y** el error de carga con **Reintentar**; el formulario queda reiniciado. Cancelar no muestra tarjeta.
- C3 (R3): en `abrirResumen()` y en `cancelar()` del modal de abono, si `modalCtrl.dismiss` rechaza después de `ocultarModalParaCierre()`, el `ion-modal` vuelve a `animated` original, `visibility`, `opacity` y `pointerEvents` sin estilo en línea (visible y tocable). Con `dismiss` exitoso, sigue oculto como hoy. Cada caso con su prueba.
- C4 (R4): en el resumen del abono, si `registrar` resuelve y `dismiss` rechaza: se ve la nota "Abono registrado" (texto exacto), **Aceptar** y **Volver a editar** siguen deshabilitados y aparece **Cerrar** habilitado; tocar **Cerrar** llama a `dismiss({ guardado: true }, ROL_GUARDADO)`; dos toques seguidos con el primero en curso producen **una** llamada; si vuelve a fallar, **Cerrar** queda habilitado otra vez. `registrar` no se vuelve a llamar.
- C5 (R5): en Vender, si `onDidDismiss()` rechaza con `ventaGuardada` verdadero, se espera `recargaPendiente` y se muestra "Venta registrada", nunca "No se pudo abrir". Si rechaza sin venta guardada, sigue el error "No se pudo abrir" con su mensaje.
- C6 (R6): **Confirmar venta** tiene `aria-busy="true"` mientras `abriendoResumen()` o `guardando()`, y no tiene el atributo en reposo.
- C7 (R7): no queda `void descartarAviso()` en `expediente.page.ts`.
- C8 (R8): `resumen-abono.modal.ts` inyecta `CLOCK` sin `optional` y no usa `formatearFechaHoraLegible` como respaldo; las pruebas que montan el resumen proveen `CLOCK`.
- C9 (R9): los archivos de R9 llaman a `descartarAviso()` en `afterEach`; después de cada prueba no queda `[data-testid="tarjeta-aviso"]` en `document.body`.
- C10 (R10): `abono-ui.helpers.spec.ts` prueba `2026-11-20 23:59:59` → `Hoy · 11:59 p. m.` y `2026-11-21 00:00:00` → `21 nov 2026 · 12:00 a. m.`.
- C11: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan; las pruebas que cambian son solo las que asertaban el comportamiento viejo de R2 y R8.

## Por aprobar

1. **R1:** reescribir el historial de la rama y hacer `push --force-with-lease` al final (D10).
2. **R2–R10 en un solo bloque** con Hydrogen medium/high y el respaldo de D7 (D11), y un solo commit (D14).
3. **Issue para R11 y R12** con milestone "Etapa 5" (D15).

## Resultado de las correcciones

| Bloque | Ciclo | Qué quedó |
|--------|-------|-----------|
| B4B.5 | aprobado, 0 correcciones (11/11), 29 min | R2–R10; pruebas del verificador en `src/verificacion/b4b-5/` |

- **Ajuste del coordinador** (detalle no bloqueante del verificador, mismo caso que R3): si `onDidDismiss()` del resumen rechaza después de `alGuardar()`, el `catch` externo de `abrirResumen()` también llama `restaurarModalVisible()`. Prueba nueva en `abono.modal.spec.ts` (RED observado antes del arreglo).
- Prueba final del ciclo: `npm run lint && npm run test:unit && npm run build && npx playwright test --workers=1`, código 0. Tras el ajuste del coordinador: lint, 602 pruebas unitarias y build en verde; las e2e quedan para el CI (el ajuste solo toca una rama de error que las e2e no recorren).
- R1: historial reescrito sin `Claude-Session` y enlace quitado de la descripción del PR. R11 y R12: issue #33.

## Log de la revisión

- **L9** (2026-12-03): "Claude mi compañero Juan ya reviso nuestra PR, revisa sus comentarios" [Revisión leída y bloqueantes comprobados en el código.]
- **L10** (2026-12-03): "sí, arregla del 1 al 10 y abre el issue"
- **L11** (2026-12-03): "Sí" [Plan aprobado. R1 hecho: commits reescritos (`b60a69d`…`e47c189`), `git diff f2277c2 HEAD` vacío y ningún `Claude-Session` en los mensajes. Issue #33 abierta con R11 y R12 (milestone "Etapa 5", creado). B4B.5 lanzado con el ciclo.]

---

# Correcciones de la ronda 2 de la revisión del PR #32

**Estado:** ✅ hecho (L13) · **Rama:** `fix/etapa-4b-ajustes-visuales` · **Revisión:** Juan, CHANGES_REQUESTED sobre `b74b413`, CI en verde. Los tres puntos se comprobaron en el código.

## Specs

| ID | Punto (texto de Juan) | Arreglo pedido |
|----|-----------------------|----------------|
| Q1 | "el bloque `@if (guardado())` se pinta apenas `registrar` guarda, antes de que termine el `dismiss` de `aceptar()` […] en cualquier abono normal, mientras el resumen baja, aparecen la nota y el botón lima **Cerrar** encima de **Aceptar** en gris. Eso rompe el cierre en un solo movimiento de #26." | "Agregar `readonly falloCierre = signal(false)` y activarlo solo en el `catch` del `dismiss` de `aceptar()`. Mostrar la nota y **Cerrar** con `@if (falloCierre())`, y usar `falloCierre()` en la guarda de `cerrarTrasGuardar()`. Ajustar la prueba R4 y el C4 de `b4b-5`, y agregar una que confirme que con el `dismiss` exitoso no aparece ninguno de los dos." |
| Q2 | "cuando `restaurarModalVisible()` vuelve a mostrar el modal con `abonoRegistrado()` en `true` […] el formulario sigue editable con la deuda anterior y el botón de salida dice **Cancelar** […] no sabe si el abono quedó." | "Con `abonoRegistrado()` en `true`, mostrar la nota \"Abono registrado\", como en el resumen. Cambiar el texto de `btn-cancelar-abono` a **Cerrar**. Deshabilitar los campos y selectores con `guardando() \|\| abonoRegistrado()`. Cubrirlo en la prueba R3." |
| Q3 | "La tabla de resultado de `PLAN.md:104-107` y la tabla \"Bloques\" de la descripción del PR citan `924e61d`, `0c499b1`, `3b8ab21` y `b104a2f`, que ya no están en la rama." | "Cambiarlos por `b60a69d`, `6cab7f2`, `89edc10` y `1573402`." |

## Decisiones

| # | Decisión | Por qué |
|---|----------|---------|
| D16 | **Q1 y Q2 en un bloque `B4B.6`** con el ciclo verificado y los mismos modelos de B4B.5 (Hydrogen medium · Hydrogen high; respaldo de D7). | Los dos tocan el abono y sus pruebas; son cortos y comparten archivos. |
| D17 | **Q3 lo hace el coordinador** (solo docs: `PLAN.md` y descripción del PR). | No es código. |
| D18 | **Commits:** `fix: avisos de abono registrado solo cuando falla el cierre (revisión del PR #32)` y `docs: hashes reescritos y ronda 2 de la revisión del PR #32`; push normal (sin reescribir historial). | Revisión incremental para Juan. |

## Contraste con Carbon

Carbon (`gemini-4-carbon-high`, solo lectura) armó un plan independiente sin ver este: `bloques/B4B.6-plan-carbon/plan-carbon.md`. El coordinador comprobó sus afirmaciones nuevas en el código y en los tipos de Ionic.

| Tema | Plan del coordinador | Carbon | Se queda |
|------|----------------------|--------|----------|
| `falloCierre` en el resumen | solo en el `catch` (como Juan) | también si `dismiss` **resuelve `false`** (`modal.d.ts:346`: `dismiss(): Promise<boolean>`; `canDismiss` puede negarse sin lanzar) | Carbon |
| Guarda de **Cerrar** en el modal de abono | `cerrando` en `cancelar()` | igual, más `aria-busy` y no restaurar si el primer cierre ya tuvo éxito | los dos (iguales) |
| Bloqueo del formulario | campos con `guardando() \|\| abonoRegistrado()` | `computed formularioBloqueado()`, también guardas en los manejadores (`onModoChange`, `seleccionarFactura`, `onMedioChange`, selector de fecha), cerrar el selector de fecha al guardar y `campo-inactivo` | Carbon |
| `canDismiss` del modal de abono (`:679`) | sin cambio | rechazar `ROL_CANCELAR` con `abonoRegistrado()` (defensivo: así nadie lo cierra sin que el expediente recargue y avise) | Carbon |
| `role="status"` en las notas | sí | sí | los dos |
| E2E del cierre en un solo movimiento | no | ampliar `e2e/cierre-abono.spec.ts` para que en los cierres normales nunca aparezcan la nota ni **Cerrar** (por eso Q1 pasó) | Carbon |
| Hashes en `PLAN.md:148` | — | no tocar: es la cita textual de R1 | Carbon |
| `resumen-venta.modal.ts:98` | — | tiene el mismo `@if (guardado())`; ya estaba en `main` antes del PR | por aprobar (P2) |

## Criterios de aceptación de B4B.6

- C1 (Q1): en el resumen del abono, mientras `registrar` está en curso, mientras el `dismiss` de `aceptar()` está pendiente y cuando resuelve `true`, `falloCierre()` es falso y no existen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono`.
- C2 (Q1): si el `dismiss` de `aceptar()` rechaza **o resuelve `false`**, `falloCierre()` pasa a verdadero y se ven la nota "Abono registrado" (`role="status"`) y **Cerrar** habilitado; **Aceptar** y **Volver a editar** siguen deshabilitados con `aria-disabled="true"`.
- C3 (Q1): `cerrarTrasGuardar()` con `falloCierre()` falso no llama `dismiss`; con verdadero, dos toques con el primero en curso → un solo `dismiss({ guardado: true }, ROL_GUARDADO)` (con `aria-busy` y `aria-disabled`); si vuelve a fallar, **Cerrar** queda habilitado; `registrar` se llama una sola vez.
- C4 (Q2): con el modal de abono restaurado y `abonoRegistrado()` verdadero (por `dismiss` rechazado o `false` en `abrirResumen()`, por `onDidDismiss` rechazado tras `alGuardar()` y por `dismiss` rechazado en `cancelar()`) se ve `mensaje-abono-registrado` ("Abono registrado", `role="status"`) y `btn-cancelar-abono` dice "Cerrar".
- C5 (Q2): con `abonoRegistrado()` verdadero quedan deshabilitados, con `aria-disabled="true"` o `campo-inactivo` donde aplique, en los tres modos: `segment-modo`, el grupo de facturas y sus radios (primera, segunda y última), `input-monto-abono`, `input-monto-pagar-todo`, `segment-medio`, `btn-fecha-abono` y `btn-revisar-abono`; llamar a los manejadores no cambia el estado ni abre el selector de fecha, y al guardar el selector de fecha queda cerrado.
- C6 (Q2): dos llamadas seguidas a `cancelar()` con `abonoRegistrado()` verdadero → un solo `dismiss({ guardado: true }, ROL_GUARDADO)`; **Cerrar** deshabilitado y con `aria-busy` mientras cierra; si el cierre tuvo éxito no se restaura la visibilidad; `canDismiss` del `ion-modal` rechaza `ROL_CANCELAR` con `abonoRegistrado()` verdadero y sigue aceptando `ROL_GUARDADO`.
- C7: sin abono registrado (estado inicial, error al guardar, **Volver a editar**), el modal de abono no muestra la nota, el botón dice "Cancelar" y los campos están habilitados, como antes.
- C8 (#26): `e2e/cierre-abono.spec.ts` comprueba que en los cierres normales ("A la deuda" y "Pagar todo") nunca aparecen `mensaje-abono-registrado` ni `btn-cerrar-resumen-abono` en ningún cuadro, y el cierre sigue en un solo movimiento.
- C9: `npm run lint`, `npm run test:unit`, `npm run build` y `npx playwright test --workers=1` pasan; solo cambian las pruebas que asertaban lo viejo de R3/R4 (incluida `src/verificacion/b4b-5/`).

## Por aprobar

1. **P1:** Q1 y Q2 en el bloque B4B.6 con el ciclo (D16) y los criterios C1–C9 de arriba; Q3 a mano sin tocar `PLAN.md:148` (D17); dos commits y push normal (D18).
2. **P2:** el resumen de **venta** (`resumen-venta.modal.ts:98`) también muestra "Venta registrada" mientras baja, en toda venta normal. Ya estaba en `main` antes del PR y Juan no lo marcó. Opciones: (a) incluirlo en B4B.6 con el mismo patrón `falloCierre` (unas 10 líneas más sus pruebas); (b) abrir una issue aparte.

## Resultado de la ronda 2

| Bloque | Ciclo | Qué quedó |
|--------|-------|-----------|
| B4B.6 | intento 1 cortado por falta de memoria (trabajo a medias en el árbol); intento 2 con `retoma.md`: aprobado, 0 correcciones (10/10), 46 min. Implementador `gemini-4-hydrogen-medium`, verificador `gemini-4-carbon-high` acotado a los cambios | Q1, Q2 y Q4: la nota y **Cerrar** solo cuando el cierre falla (rechazo o `false`) en los resúmenes de abono y de venta; modal de abono restaurado con nota, botón **Cerrar**, formulario bloqueado y `canDismiss` que no deja cancelar un abono ya guardado; e2e del cierre en un solo movimiento vigilando la nota y **Cerrar**. Pruebas del verificador en `src/verificacion/b4b-6/` |

- **Ajuste del coordinador:** `cancelar()` sin abono registrado no manejaba el rechazo del `dismiss` (regla 4; ya pasaba antes del PR). Ahora lo captura y deja reintentar; prueba nueva en `abono.modal.spec.ts` (RED observado).
- Prueba final del ciclo (lint, unitarias, build y todas las e2e) con código 0. Tras el ajuste: lint, 618 pruebas unitarias y build en verde; las e2e quedan para el CI (el ajuste es una rama de error).
- Q3: hashes corregidos en `PLAN.md:104-107` y en la descripción del PR; `PLAN.md:148` queda como cita.

## Log de la ronda 2

- **L12** (2026-12-03): "Juan ya reviso y dejo otras correcciones" [Ronda 2 leída; Q1–Q3 comprobados en el código.]
- **L13** (2026-12-03): "Si Sí, apruebo el plan y de una vez comienza la implementación con los modelos de hidrógeno. Si puedes, pásales el trabajo a Hai y para el verificador pide a Carbón que revise pues solamente los cambios para que no se expanda otra vez en todos lados, sino que solamente revise lo que toca los cambios para evitar que pues haya cualquier otro error pues al momento de implementar la solución" [P1 aprobado; P2 opción (a): el resumen de venta entra en B4B.6 (Q4). Implementador `gemini-4-hydrogen-medium`; verificador `gemini-4-carbon-high`, acotado a los archivos que cambian y a lo que los usa directamente.]
