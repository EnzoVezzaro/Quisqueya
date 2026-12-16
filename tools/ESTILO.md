# Quisqueya · Guía de sprites de Yaí

Esta guía rige las figuras de juego. Usar [la hoja original](../public/assets/yai.png) como referencia de dibujo y [las 43 tintas](../src/paleta.json) como única fuente de valores exactos. El JSON contiene el repertorio disponible. No hace falta usar todos los tonos en una sola figura.

![Poses, protagonistas, atuendos y enemigos](../audicion/reparto.jpg)

![Objetos sobre fondo oscuro](../audicion/estilo-objetos.jpg)

## Antes de generar

1. Identificar época, rol, acción, número y orden de poses, tamaño lógico y ancla en el código que las dibuja. Para personajes existentes adjuntar al generador la hoja de Yaí y la celda actual del personaje. Para un objeto histórico adjuntar además una referencia documentada y revisar [las licencias](../ASSET_LICENSES.md). Registrar autor, procedencia, permisos y transformaciones.
2. Probar primero el reposo y la pose más extendida. Compararlas al lado de Yaí a 1× en un lienzo de 640 × 384. Para una persona adulta de pie, usar 43–48 px de alto, cabeza de aproximadamente un quinto del cuerpo y manos legibles. Respetar las proporciones y el tono de piel de cada persona. Los animales conservan su anatomía.
3. Usar perfil lateral hacia la derecha, cámara fija y el mismo apoyo en toda la fila. Luz cálida desde arriba y delante, sombra violeta hacia atrás. Silueta de un píxel de tinta berenjena `#160e26` al tamaño final. Separar brazo, torso y piernas con sombras en grupos, dejando huecos legibles. Evitar ruido, degradados fotográficos, líneas finas flotantes, halos y suelo pintado.
4. Elegir 3–5 tonos por material. Ejemplos de oscuro a claro:

| Material | Tonos de la paleta |
|---|---|
| Cabello y sombra | `#160e26 #291939 #492551 #75356b` |
| Piel cálida, ajustar al personaje | `#521f29 #90352d #c65332 #f68144 #ffac63` |
| Tela roja | `#781633 #ba1f37 #ed3432 #ff6345` |
| Turquesa | `#123642 #126066 #119590 #31d8bb #96ffdb` |
| Acero | `#142449 #293e72 #4165a0 #729edd #b4dcff` |
| Cuero, ámbar y oro | `#533731 #835234 #b77b45 #ffc443 #ffed77` |
| Hojas | `#263836 #43603f #749448 #bdda58` |

Reservar el brillo crema para aristas y ojos. Enemigos y aliados se distinguen por silueta, gesto y accesorios incluso sin sus marcadores. El alano tiene pelaje crema, collar rojo y acero azul para separarse de la maleza. Objetos pequeños necesitan un rasgo distintivo a 16–24 px, como el sello rojo de la carta. Evitar que un color sea la única pista.

## Plantilla para el generador

Sustituir los corchetes. Adjuntar las referencias originales. Para utilería, cambiar las poses por vistas o estados del objeto y usar su base como ancla.

~~~text
Use the attached Yaí sheet as the style reference for an original Dominican
historical side-scroller. Draw [subject, era, face, costume or material].
One horizontal strip of [N] separate sprites in this exact order: [poses].
Same identity, proportions, clothing, lighting, palette and scale throughout.
Right-facing side view. Fixed camera. Readable at [height] logical pixels.
Dark aubergine #160e26 single-pixel outer contour at final scale, compact
pixel clusters, warm upper-front light, violet shadows, 3–5 flat steps per
material. Main ramps [copy hex values]. Keep complete extremities and clear
gaps between poses. Solid uniform #ff00ff background, no magenta in the
subject. No scenery, text, borders, labels, cast shadows or gradients.
~~~

## Medidas y rutas

| Recurso | Geometría y control |
|---|---|
| Yaí original y yucayeque | Recortes variables en [ancestralArt](../src/ancestralArt.js). Quitar magenta, reducir una vez, fijar alfa y aplicar tintas. Altura normal 48. |
| Ocho poses nuevas de Yaí | 64 × 64, último píxel opaco en y=61. Recortar por caja alfa real, sumando el origen de celda. No asumir x=0. |
| Protagonistas y atuendos | 64 × 52, cintura x=32, último píxel y=49. Las 11 poses por atuendo conservan cabeza, apoyo y articulaciones del original. Ver [orden y fórmulas](SPRITES.md). |
| Rivales, acompañantes, alano y mayoral | 64 × 52, y=49. Cuatro columnas en pasos, ocho en mayoral. La fila 19 del alano contiene agachado, impulso, vuelo y caída. Comprobar ambas orientaciones y el indicador. |
| Vecinos | 48 × 64, reposo y cuatro pasos, seis filas. La neblina se aplica después del color base. |
| Objetos, oro, higüero | 96 × 96, anclaje inferior salvo el flotador con línea de agua y=72. El oro y los objetos se ven también a 48 px. |
| Museo, iconos, destellos | 64 × 64, 16 × 16 y 40 × 40 respectivamente. La última franja de destellos contiene adornos. No recortar como si fuera otra animación. |
| Remera, balanza, equipo, vehículos, efectos | Respetar los rectángulos y pivotes del consumidor. Remera usa cadera, no pies. No desplazar las cajas de juego para corregir el dibujo. |

## Procesar y comprobar

Desde la raíz, con Python y Pillow compatibles con `get_flattened_data`. Ejemplo para una tira de cuatro poses con la primera de pie. Sustituir la ruta por la hoja recibida.

~~~sh
python3 -P tools/estudio.py entrada.png --out .ohmygame/local/estudio/prueba \
  --cell 64x52 --height 48 --sole 49 --cols 4 --names idle,run1,run2,jump \
  --palette src/paleta.json --edge '#160e26'
~~~

Si el borde ya mide un píxel, omitir `--edge` para no duplicarlo. Si la postura de pie está en otra posición, usar `--scale-from` con índice desde cero. Para Yaí usar 64x64 y suela 61. Para un objeto ajustar altura y base al atlas. El borde se añade antes de colocar el dibujo en la celda. Mantener una escala común y aumentar la celda de trabajo si el movimiento rebasa sus límites.

Revisar la hoja, la vista previa y los metadatos. Exigir cantidad y orden correctos, `clipped=false`, `halfAlpha=0` en figuras sólidas, apoyo constante y `offPaletteFinal=0`. El campo histórico `offPalette` cuenta píxeles que necesitaban corrección antes de ajustar el color. Revisar los puntos sueltos que se quitaron para no perder accesorios. Las coordenadas `source` pertenecen a la entrada original.

Integrar solo las celdas previstas. Mantener el maestro PNG y actualizar el WebP sin pérdida si corresponde con `python3 tools/web-art.py --sprites`. Para hojas nuevas revisar [artFiles](../src/artFiles.js), [la exportación](../vite.config.js) y el cargador. Dar de alta las hojas en `spriteSheets` de artFiles.js. Esta lista alimenta [la galería](../audicion/estilo.html) y la compilación. Si falta un archivo registrado, la compilación falla al leerlo. Un archivo en .ohmygame no se publica.

En el cargador usar `spriteSheet(img)` tras decodificar, o `tintPixels(pixels.data)` después de quitar el fondo y reducir si hay recortes de alta resolución. Ambos vienen de [tintas](../src/tintas.js). Para imágenes de carga tardía cachear el resultado. Evitar aplicar el filtro a la escena completa. Fondos, texto, iluminación, marcadores dibujados y mezclas de transparencia conservan su propio tratamiento. La paleta se exige al sprite base, no a cada píxel de una captura JPEG. En el rescate de la costa usar fenómenos naturales y fauna local. No reintroducir monstruos, fantasmas ni modelos 3D del prototipo.

~~~sh
npm run check:sprites
npm test
npm run build
~~~

Abrir en la vista de desarrollo [la galería](../audicion/estilo.html) y [el reparto](../audicion/reparto.html). Alternar original y paleta sobre fondos claros, oscuros y verdes. La galería muestra la hoja sin iluminación. El reparto usa el dibujo del juego. Comprobar escala real y ampliar para revisar esquinas, huecos y apoyos. Probar en el capítulo correspondiente, en ambos sentidos, en reposo, carrera, salto y ataque cuando apliquen. Revisar también con equipo y durante los destellos. En el capítulo I mirar la pierna de Yaí al cargar en el aire. En el IV comprobar al alano delante del ingenio. Verificar que el color no oculte pistas ni altere colisiones. Guardar captura, pruebas y casos pendientes. Las pruebas automáticas no evalúan anatomía ni legibilidad.
