# Wet Pixels en Quisqueya

La herramienta del [reel de GitTrend](https://www.instagram.com/reel/DhreM60hceS/) es
[Wet Pixels](https://github.com/DeadInternetStudios/wet-pixels). La incorporamos como
herramienta de arte local, no como dependencia del jugador ni como sustituto del
motor actual. Sirve para mesas de revisión, hojas editables, poses, tiempos,
anclas y exportación sin motor.

## Prueba reproducible

- Python 3.10+, Pillow 10+ (probados 3.12.16 y 13.0.0).
- Fuente fijada: [aefa0a4a445796c5b01ecf33c25757bdfcbc8b87](https://github.com/DeadInternetStudios/wet-pixels/commit/aefa0a4a445796c5b01ecf33c25757bdfcbc8b87),
  versión del programa 0.3.0.
- Primera preparación, con red: obtener la fuente y Pillow en un entorno
  independiente. La prueba posterior no descarga ni instala nada.

Desde Quisqueya, por ejemplo:

```sh
git clone https://github.com/DeadInternetStudios/wet-pixels.git /tmp/wet-pixels
git -C /tmp/wet-pixels checkout --detach aefa0a4a445796c5b01ecf33c25757bdfcbc8b87
python3 -m venv /tmp/quisqueya-art-venv
/tmp/quisqueya-art-venv/bin/python -m pip install 'Pillow==13.0.0'

# Se puede desconectar la red a partir de aquí.
# La carpeta de salida no debe existir.
/tmp/quisqueya-art-venv/bin/python tools/wet-pixels-proof.py \
  --wet-pixels /tmp/wet-pixels --out /tmp/quisqueya-wet-pixels-proof
```

El comando verifica la revisión y que la copia de Wet Pixels esté limpia,
ejecuta `doctor`, importa las poses y construye `proof.png`, una hoja visual
de color y siluetas al 3×. Luego exporta únicamente PNG y `actor.json`
con `--no-godot` y compara todos los píxeles RGBA con los del original.
No toca el atlas original, la instalación de agentes, el juego web ni la
compilación. El diagnóstico detecta Godot si existe, pero no lo necesita.

### Qué se comprobó

Se eligieron las cuatro poses de carrera de Solange, fila 6, celdas 1–4 del
maestro `public/assets/generaciones.png`. Según
[`src/eraArt.js`](../src/eraArt.js), la celda mide 64×52, la planta del pie
termina en y=50 (último píxel visible: 49), el ancla es (32,50) y la carrera
va a 12 cuadros por segundo. Como el registro de Wet Pixels usa milisegundos
enteros, las cuatro poses se repiten tres veces en un bucle de exactamente
1.000 ms; los límites se redondean al milisegundo más próximo (83/84 ms),
sin deriva acumulada y con un error de hasta 1/3 ms en cada límite.

Resultado comprobado en Cloud: **12 cuadros exportados, 39.936 píxeles RGBA
comparados, 0 diferencias**, misma celda y ancla, mismo orden de las cuatro
poses. [Recibo de la prueba](wet-pixels-receipt.json). Se comprobó también
la hoja visual al 3×. La prueba valida el maestro pintado: no mide el paso
de renderizado en el juego, que aplica su registro de paleta y ajuste de
inclinación (`src/tintas.js`, `src/carrera.js`).

El archivo `source-timing.json` documenta las celdas y duraciones usadas;
`export/actor.json` permite seleccionar cada `rect` por su intervalo de
tiempo y dibujar con el ancla de pies, sin alterar tamaño ni proporciones.
Los resultados no se añaden a `public/assets` automáticamente. Cualquier
cambio de arte pasa por la [guía visual](ESTILO.md) y
`npm run check:sprites`, y se revisa dentro del juego antes de publicarse.

## Lo que queda fuera de esta integración

Wet Pixels ofrece luces dinámicas, oclusión, reflejos y clima mediante
su complemento experimental para Godot 4.8; esos efectos no forman parte
del PNG exportado. Quisqueya conserva Canvas 2D/Vite y Pixelbolt para arte.
La referencia sirve para orientar futuras mejoras de lámparas, sombras y
lluvia bajo techo, con pruebas de rendimiento y sin cambiar la paleta
del proyecto. No se añadió ni instaló Godot, no se importó su escena,
ni se copió arte de los ejemplos del reel.

## Licencias

Wet Pixels es software MIT, copyright © 2026 Dead Internet Studios
([licencia](https://github.com/DeadInternetStudios/wet-pixels/blob/aefa0a4a445796c5b01ecf33c25757bdfcbc8b87/LICENSE)).
[Su NOTICE](https://github.com/DeadInternetStudios/wet-pixels/blob/aefa0a4a445796c5b01ecf33c25757bdfcbc8b87/NOTICE.md)
distingue el código de los vídeos, ilustraciones de estudio y recursos de marca.
No se redistribuye ningún código o recurso de Wet Pixels en Quisqueya:
el script usa una copia externa. La imagen comprobada procede del maestro
de Quisqueya ya versionado, no del material de demostración del tercero.
Las fichas y referencias de arte del juego conservan sus términos originales.
