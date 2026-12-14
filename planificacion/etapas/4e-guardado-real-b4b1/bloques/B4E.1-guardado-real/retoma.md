# Retoma del bloque B4E.1 (intento 2)

El intento 1 dejó el trabajo hecho en el árbol: `e2e/verificacion/b4b-1/b4b-1.verificacion.spec.ts` ya mide la venta y el Cancelar del abono con guardado real, y cumplió C1, C2, C3, C4, C6 y C7. Además, en `e2e/verificacion/b4e-1/` quedaron las pruebas del verificador del intento 1; no las toques.

El ciclo escaló solo por C5. El criterio estaba mal escrito: pedía que la prueba fallara al quitar `guardando() ||` del `[disabled]` de `btn-cancelar-abono`, pero con el resumen del abono abierto la app ya lo deshabilita por `abriendoResumen()` (`src/app/cartera/ui/abono.modal.ts:815-873`), así que eso no se puede distinguir desde la prueba sin tocar `src/`. **C5 está corregido** abajo: se mide el estado deshabilitado real con el resumen abierto y el guardado demorado, y la prueba debe fallar si se quita el `[disabled]` completo.

Qué hacer: revisa el archivo contra los criterios corregidos. Si ya los cumple, no lo cambies (como mucho, ajusta el comentario de la medición del Cancelar para que diga que lo deshabilitan `abriendoResumen()` y `guardando()`). Después corre los comandos de "Verificación antes de terminar" y repórtalos.

