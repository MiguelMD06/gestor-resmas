# Retoma del bloque B4C.1 (intento 2)

El intento 1 ya hizo casi todo el bloque y el trabajo está en el árbol, sin commits. **No lo rehagas:** revísalo contra los criterios, completa lo que falta y corre la verificación.

## Qué quedó del intento 1

- `e2e/helpers/segmento.ts` (nuevo): `esperarIndicadorQuieto(boton)` espera con `expect.poll` a que el botón tocado esté marcado, con el indicador encima, sin transiciones y con dos lecturas iguales.
- `e2e/helpers/falla-guardado-cliente.ts` (nuevo): rechaza una sola vez `UPDATE clientes`, cuenta los guardados y consulta el cliente por nombre.
- `estilos-compartidos.spec.ts`, `b4b-1.adversarial.spec.ts` y `b4b-1.verificacion.spec.ts` usan el ayudante del segmento; las esperas de 50 y 100 ms de `b4b-1.verificacion.spec.ts` usan `expect.poll` sobre el estilo.
- `cierre-abono.spec.ts`, `b4b-4.verificacion.spec.ts`, `expediente-avisos.spec.ts` y `b4b-3.verificacion.spec.ts` usan `toHaveCount(0, { timeout: 2000 })` para la tarjeta de éxito.
- `expediente-avisos.spec.ts` y `b4b-3.verificacion.spec.ts` provocan la tarjeta de error con la falla real al guardar el cliente y comprueban el reintento.
- Resultado del intento 1: lint en verde; las e2e fallaban solo en dos pruebas, por el cruce de la tarjeta con **Cancelar** (dos `expect.soft`). El verificador no alcanzó a revisar: se cortó por cuota.

## Lo que falta (las dos cosas que el intento 1 dejó pendientes ya tienen decisión)

1. **Cancelar (D6, decisión de Juan del 2026-12-03):** con la hoja del cliente a 0,65, la tarjeta real tapa parte de **Cancelar**. Se acepta por ahora y se corrige en la issue #35. Cambia los `expect.soft` de cruce: quita la aserción "no se cruza con Cancelar" y en su lugar comprueba que **Cancelar** se puede tocar con la tarjeta visible, sin cerrar el modal (`click({ trial: true })` de Playwright, o `document.elementFromPoint` en el centro de **Cancelar** devuelve el botón y no la tarjeta). La aserción "no se cruza con Guardar" se queda como aserción normal, no `soft`. Ver C6 y C6b.
2. **`b4b-2.verificacion.spec.ts` ya está en tus rutas permitidas:** cambia `inyectarToastErrorYVerificarSinCruce` (`:62-100`, usada en `:356`) para que la tarjeta salga de la misma falla real (usa `e2e/helpers/falla-guardado-cliente.ts`), con las mismas comprobaciones de C6 y C6b, y deja el resto del recorrido igual.

## Aprendizajes del intento 1

- `ion-button` pasa `aria-disabled` a su botón interno: "habilitado" se comprueba sobre `locator('button')`.
- Para esperar un `ion-segment` hay que indicar el botón tocado, porque el indicador del botón anterior también puede parecer quieto.
