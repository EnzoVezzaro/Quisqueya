# Agent Sprite Forge en el ciclo de desarrollo de Quisqueya

Fuente: [GitTrend, reel DhbN0ycBzqC](https://www.instagram.com/reel/DhbN0ycBzqC/) y [Agent Sprite Forge v1.0.0](https://github.com/0x0funky/agent-sprite-forge/tree/5375f7d274acc40ef20638d9bcc9777dc6eba599), licencia MIT del código, commit exacto `5375f7d274acc40ef20638d9bcc9777dc6eba599`. Integración HSTACK: [PR #33 — /game-art](https://github.com/EnzoVezzaro/hstack/pull/33). No es el distinto y pesado Sprite Forge basado en ComfyUI, que sigue descartado.

## Cuándo usarlo

La herramienta complementa `estudio.py`, Pixelbolt, LibreSprite y codixel; no sustituye el motor, atlas, narrativa ni colisiones. Permite aprobar una imagen maestra, fabricar y verificar clips por acción, corregir cuadros que deforman el personaje, registrar un ancla común, medir bucles y exportar manifiestos con tiempos. También prepara niveles 2D, prop packs, colisiones y mapas; no se importará una demo HTML como si fuera el juego.

| Trabajo | Ruta opcional | Aceptación de Quisqueya |
|---|---|---|
| Personaje nuevo, pose u objeto | generate2dsprite | Maestra aprobada junto a Yaí, referencia histórica con licencia, hoja a 1× y silueta coherente. |
| Correr, saltar, ataque, gesto | video2dsprite | Una animación por acción desde la misma maestra; identidad, proporciones, apoyo y orden de cuadros correctos. No fabricar ataques o personajes ajenos a la época. |
| Empaquetar arte existente sin IA | build_animation_clips.py | Copia exacta de PNG, alfa binaria, ancla, tiempo y WebP verificados. |
| Decorado/tiles/nivel | generate2dmap o codeart2d | Datos de geometría, colisiones, rutas accesibles, estilo y prueba real en el nivel existente. |
| Corrección e importación | estudio.py, codixel, LibreSprite, sprite-check | Paleta y recortes reales según ESTILO.md/SPRITES.md; conservar referencias y fuentes originales. |

## Ciclo de trabajo obligatorio

1. **Plan:** especificar época y acción, atlas consumidor, celda, ancla, orden, paleta de 43 tintas, escala real, referencias de museo y licencias. Ver [ESTILO.md](ESTILO.md) y [SPRITES.md](SPRITES.md). Personajes adultos de campaña 64×52, apoyo x32/y50 (última fila opaca 49), altura de pie 43–48 px. Las excepciones específicas del atlas y Yaí siguen intactas.
2. **Maestra visual:** usar el arte original de Yaí y el personaje actual; no una captura con luces. Aprobar reposo y pose extendida antes de gastar en otras animaciones. No subir referencias privadas ni usar generación automática por una API configurada.
3. **Movimiento y arte:** si hay una ruta gratuita explícitamente autorizada, pasar un clip por acción o las imágenes aprobadas. No utilizar automáticamente el router de medios de ASF, claves existentes, modelos locales ni servicios de pago. Sin ruta disponible, continuar con arte existente y procesamiento determinista; no simular una generación. Para las animaciones corrientes se respeta el estilo Quisqueya y no sus ejemplos de monstruos ni fachadas 3D. La opción Blender no es necesaria para empaquetar sprites y no se instala.
4. **Candidato aislado:** exportar PNG RGBA con alfa binaria, colores normalizados mediante nuestro flujo, ancla, duraciones, orden de poses y recibo (fuente, licencia, SHA, tiempo/coste). Mantener editable la hoja original. Revisar contacto a 1×/4×, bucle, silueta, pies y deformaciones; comprobar que el ataque/acción real conserva las colisiones y los eventos de juego.
5. **Comparar y probar:** integrar solo una copia candidata dentro de una rama separada. Ejecutar `npm run check:sprites`, `npm run art:sprites` si procede, `npm test`, `npm run release:check`. Probar la escena real en navegador y escritorio con el mismo héroe, ropa, cámara, movimiento/combate permitido, ambas orientaciones, screenshot/gif antes/después, tiempos y tamaño de assets. No sustituir ni reducir calidad si el resultado no mejora. Revisión independiente y aprobación visual antes de admitir el candidato. Sin nuevas publicaciones o compilaciones de entrega automáticas.
6. **Entregar:** registrar revisión, proveedor, coste, memoria/tamaño, pruebas, imagen y los resultados negativos. Si no pasa historia, identidad, paleta, rendimiento o funcionamiento, conservar la hoja actual y explicar por qué.

## Primer ensayo real (27-12-2026)

Mac M2; arte que el juego ya contiene, no generado. Baseline repo `0ddc48644ece6855c579d1d4494a4c1e4c493b82`. Recortamos sin alterar Solange, fila 6 en `generaciones.png`: reposo y cuatro cuadros de carrera, 64×52, últimos píxeles opacos en y=49, alfa binaria. El código usa 12 cuadros/s para carrera; usamos cinco ticks de 60 Hz por pose, tiempos WebP 83/84/83/83 ms. El reposo es una duración ilustrativa para el preview (500 ms), no un cambio en el motor.

- **Prueba real**, ejecutada dos veces con `--strict`: 5 cuadros, 2 clips, 0 avisos; los cinco PNG se copiaron byte a byte, WebP conserva RGB visible y alfa, reproducción temporal verificada. Empaquetado 0,32 s (primera corrida) y 0,385 s (reproductor), 152.195 bytes de bundle incluidas las revisiones. Sin llamada a modelos ni coste; ninguna modificación en `public/assets`.
- El arte histórico crudo contiene centenares de colores fuera de los 43 valores de `paleta.json`; la prueba conserva esos valores y no los declara válidos para arte nuevo. ASF marca `needs-visual-review`. Se mantiene la regla de normalización de Quisqueya; no forzar cuantización del arte existente sin revisión de su ruta de render y de la imagen en juego.
- [Recibo reproducible](evidence/agent-sprite-forge/solange-receipt.json). [Contacto real generado por ASF (arte existente)](evidence/agent-sprite-forge/solange-contact-sheet.png).

![Solange: cuatro poses reales de carrera y reposo, con ancla compartida](evidence/agent-sprite-forge/solange-contact-sheet.png)

El resultado demuestra el empaquetado offline de material de Quisqueya, **no** una mejora visual, una animación AI nueva ni una prueba gameplay. El siguiente ensayo debe comparar una pose/ciclo nuevo desde una imagen maestra autorizada, pasar el pipeline de Quisqueya y probarlo en el juego antes de reemplazar un recurso.

## Repetir el ensayo offline

En una copia revisada del upstream exacto (pinned arriba, no instalar un skill global), Python con NumPy/Pillow ya disponibles, sin credenciales o red de medios:

```sh
python3 tools/agent-sprite-forge-pilot.py --upstream /path/to/reviewed-agent-sprite-forge --out /tmp/quisqueya-asf-new
```

Especifica un directorio nuevo y exterior al repositorio del juego. El script exige commit exacto, una copia limpia, revisa el contrato de atlas/cadencia, no cambia el material ni los modelos, y produce un recibo JSON y comparación. Sin coste ni efectos de red. Se detiene si el contrato o la prueba falla. No necesita Blender.
