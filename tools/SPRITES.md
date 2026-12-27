# Sprites de Quisqueya: herramientas, banco de pruebas y reglas

Probado el 2026-12-14 en el Mac M2 de 16 GB, con 2.6 GB libres en disco, sin GPU NVIDIA y sin Aseprite.
El personaje de prueba fue Solange con la cuera (64x52, 11 cuadros).

**Norma vigente** — [Guía visual de Yaí](ESTILO.md) y [paleta única](../src/paleta.json). Los resultados históricos de este banco de pruebas no definen la paleta.

## Qué usar para cada trabajo

| Trabajo | Herramienta | Por qué |
| --- | --- | --- |
| Personajes, poses nuevas, enemigos, animales, objetos, fondos | **Generación + `tools/estudio.py`** (skill `asset-studio`) | Codex Image dibuja a partir de los sprites del juego y de fotos de objetos reales. `estudio.py` elimina el fondo por matiz y recupera la rejilla (pipeline de Pixel Studio, MIT, `tools/vendor/pixel-studio`). Fija la paleta del héroe y apoya los pies en una sola fila. Probado el 15-12-2026 con 8 cuadros de Yaí: 2,2 s, todas las suelas en la fila 49, sin semitransparencias. |
| Ropa, armaduras y retoques sobre un héroe existente | `tools/vestuario.py` (Python + Pillow, a mano) | Dibuja cuadro por cuadro sobre las celdas reales; el resultado se ve puesto. Es lo único que iguala el estilo pintado del capítulo I. |
| Efectos: explosiones, fuego, humo, agua, chispas, hechizos | **Pixelbolt** (`npx pixelbolt`, MCP `pixelbolt`) | Presets simulados y horneados en píxeles, hoja + atlas JSON, revisión automática. El estallido del trabuco sale de aquí. |
| Tiles y terreno, iconos simples, PNG de modelos de imagen a píxeles reales | **Pixelbolt** (`autotile`, `import --pixelize`) | Recetas JSON editables, reconstruibles y verificables con `pixelbolt build --check`. |
| Archivos maestros editables `.ase`, retoque píxel a píxel por MCP | **LibreSprite** (MCP `libresprite`, Docker) | Abre PNG, edita píxeles, paleta, capas y cuadros; exporta `.ase`, hoja PNG y atlas JSON compatible con Aseprite. |
| Empaquetar poses y comparar bucles, o probar una animación nueva | **Agent Sprite Forge v1.0.0** (opcional, [ciclo y prueba real](AGENT_SPRITE_FORGE.md)) | Empaquetado offline de Solange verificado; nueva generación y admisión visual todavía pendientes. Mantener las reglas de este atlas. |
| Comprobar las hojas antes de publicar | `npm run check:sprites` | Celdas vacías o sobrantes, pies fuera de la fila 50, figuras descentradas, cabeza movida en cuadros vestidos, cuadros vacíos del estallido. |

## Resultado del banco de pruebas

| Herramienta | Instalada | Resultado con Solange | Veredicto |
| --- | --- | --- | --- |
| Pixelbolt 0.25.0 (MIT, sin dependencias) | Sí, `devDependency` fija y MCP del proyecto | Esqueleto de huesos: personajes de 32x36 con sombreado plano, muy por debajo de nuestros héroes. `import --cutout` anima el cuadro quieto (8 cuadros de paseo) pero el cuerpo se desliza rígido sobre los pies. Tuvo que cuantizarse a 48 colores (límite de 256 por pieza). | No para héroes. Sí para efectos, tiles y control de calidad. |
| LibreSprite plugin 0.1.0 (MIT + LibreSprite GPL-2.0) | Sí, imagen Docker arm64 de 622 MB, MCP del proyecto | 15 herramientas. Abrir, editar 3 píxeles, añadir un cuadro, fijar duración y exportar `.ase` + hoja + JSON: 0.7 s. Sin red dentro del contenedor. | Sirve para maestros `.ase` y ediciones puntuales. No dibuja por sí solo: el arte sigue dependiendo de quien pinta. |
| Puretty Sprites | No | Puerto del MCP de Aseprite a LibreSprite más ComfyUI, Krita y Blender; instrucciones con ejecutables de Windows. | Descartado: ComfyUI y sus modelos no caben en disco. |
| Sprite Forge (comfyui-text-to-sprite-mcp) | No | Necesita ComfyUI con FLUX.2 / Qwen-Image en GPU propia; varios GB de modelos. | Descartado en esta máquina. Reconsiderar con disco libre y GPU. |
| aseprite-mcp (165 herramientas), pixel-plugin, OpenScale Aseprite Plugin | No | Los tres manejan Aseprite, que no está instalado y es de pago (o hay que compilarlo). | Descartados mientras no haya Aseprite. aseprite-mcp sería el mejor para QA si se compra. |
| libresprite-mcp (vchopDev) | No | Necesita un binario de LibreSprite en el Mac; no hay cask de Homebrew. | Cubierto por el plugin en Docker. |
| Besprited | No | Editor (fork de LibreSprite) que hay que compilar; sin MCP. | Descartado. |
| SimplePixelArt MCP | No | Servicio remoto: enviaría el arte del juego a un tercero. | Descartado. |

Ninguna herramienta gratuita y local genera personajes al nivel del capítulo I.
Los héroes siguen teniendo que pintarse a mano sobre sus celdas (`tools/vestuario.py`) o generarse con un modelo de imagen y limpiarse.

## Reglas de arte (medidas en `public/assets/generaciones.png`)

- Celda de héroe: 64x52. Pies en la fila 50 (último píxel opaco en la fila 49). Cintura en x 32.
- Altura de la figura en los cuadros de pie: de 43 a 48 px desde la coronilla a la suela.
- Fila de cada héroe (`héroe*8 + 0..7`): quieto, carrera 1-4, salto, lanzamiento 6, lanzamiento 7.
- Cuadros aéreos: `18*8 + (héroe-1)*3 + {0 impulso, 1 caída, 2 trepada}`. Yaí (héroe 0) usa su propio atlas.
- Estilo: usar las 43 tintas compartidas. Seleccionar 3–5 tonos por material y tinta #160e26. Mantener los originales editables.
- Luz: el tono claro va al frente de la figura y el oscuro a la espalda, como en las celdas originales.
- Alfa binario: sin píxeles translúcidos.
- Objetos reales: cada prenda u objeto se basa en una foto de un original de museo (ver la memoria del proyecto y `ASSET_LICENSES.md`).

## Recetas

Pixelbolt, un efecto nuevo para el juego:

```sh
npx pixelbolt presets --find smoke
npx pixelbolt compile --preset <nombre> --out art/pixelbolt/<nombre>.pixel.json
npx pixelbolt render art/pixelbolt/<nombre>.pixel.json --out /tmp/<nombre> --name <archivo> --plain --look
# mirar /tmp/<nombre>/look.png, copiar la hoja a public/assets/, añadirla a campaignArt en vite.config.js
```

LibreSprite por MCP (Docker Desktop abierto): `run_command` con `name: "OpenFile"` y `params.filename: "/work/<ruta>"`, luego `pixels_set`, `run_command NewFrame`, `frame_duration`, y `export_sheet` con una ruta `.ase`, que escribe a su lado el `.png` y el `.json`.

Ropa sobre un héroe: añadir una entrada a `SETS` en `tools/vestuario.py`, `python3 tools/vestuario.py preview` (deja `/tmp/vestuario.png`), mirarla ampliada, `python3 tools/vestuario.py build`, `npm run check:sprites` y probarla en el juego con `?area=N&god&armor=i`.

## Revisión de coherencia con codixel (2026-12-15)

[codixel](https://github.com/mankidev/codixel) (MIT) es un método más que un generador: no dibujar de memoria, partir de una referencia, mostrar cada paso en una hoja numerada y **medir antes de mostrar** (`P.edgeCheck`, `P.colorCount`, alfa binaria, velocidad de movimiento). El método está en `.claude/skills/codixel` (commit 604a9dc; esa carpeta no entra en git) y su `core/pixel.js`, sin dependencias ni red, en `tools/codixel/` con su `LICENSE`, que es lo que usan la auditoría, la herramienta y las pruebas.
Su regla de "píxeles cambiados por cuadro" no sirve para arte pintado (todos cambian); para la carrera se mide la cara y la cadera en cada cuadro.

Qué encontró en los 15 héroes, la gente del pueblo, los rivales y el mayoral:

| Problema | Medida | Arreglo |
| --- | --- | --- |
| La heroína 14 en el aire tenía otro peinado rojizo y la piel más clara; la 8, pelo castaño en vez de negro | Tonos de cabeza en el aire contra en tierra | `tools/coherencia.mjs`: zonas de pelo leídas con `P.ruler`, tonos llevados por rango de brillo a los del mismo héroe en tierra |
| Cuadros en el aire de los héroes 7-14 y los 24 vecinos sin contorno oscuro | 41-60 % del borde oscuro; el reparto pintado en tierra, 65-87 % | Contorno dentro de la silueta, un tono más claro del lado de la luz (selout de codixel); ahora 78-93 % |
| Al correr, 10 héroes balanceaban la cabeza 4-8 px entre pasos (la cadera queda fija en x 32) | Frente de la cara por cuadro | Tabla `src/carreraAtlas.js`; `src/carrera.js` inclina las filas sobre la cintura al cargar (piernas, suelas y ropa intactas); ahora ≤ 3 px como los héroes 2, 8 y 9 |
| Yaí se dibujaba suavizada de 275 a 48 px: 400-500 píxeles semitransparentes por cuadro | Alfa del cuadro reducido | `ancestralArt.js` reduce cada cuadro una vez y deja la alfa binaria, como `vida.js` |
| `mayoral.png` no se publicaba: el látigo del mayoral caía al dibujo de respaldo | Build | Añadido a `campaignArt`; `release-check.mjs` ahora falla si el código carga un `assets/…` que el build no lleva |

Bien de entrada: alturas (48 px de pie, 45-46 corriendo en los 14 héroes), suelas en la fila 50 en todo el reparto y los rivales, rivales y vecinos con la cabeza estable al caminar (≤ 2 px).

Cómo repetirlo: `node tools/sprite-audit.mjs --report` (también corre en `npm run check:sprites`), `node tools/coherencia.mjs preview` deja las hojas en `.ohmygame/local/previews/coherencia-*.png` y `.gif`; `build` solo con el visto bueno. Después de `build`, `python3 tools/web-art.py --sprites` y `python3 tools/vestuario.py build` (las celdas vestidas copian la cabeza de `generaciones.png`).

## Outfits drawn on every hero (tools/cuerpos.py + tools/atavios.py)

Every outfit a hero can wear is painted onto that hero's 11 frames and kept in
`public/assets/vestuario.png` (+ `.webp`), indexed by `src/vestuarioAtlas.js`.
The overlay in `src/atuendos.js` is only the fallback (Yaí's high-res art).

- `python3 tools/cuerpos.py` fits Solange's body maps (shoulder row, waist,
  torso edges, arm boxes) to heroes 1-14 and writes `tools/cuerpos.json`.
  Fix a bad fit with an entry in `FIX`.
- `ONLY=1 OUT=/tmp/a.png python3 tools/atavios.py preview <armour> <heroes>`
  previews one outfit; `python3 tools/atavios.py build` writes the sheet and
  atlas; then `python3 tools/web-art.py --sprites` and `npm run check:sprites`.
- Helmets, feathers and face paint (armours 1, 3, 5, 8) may change the head;
  the check then holds the feet silhouette still instead.

Weapons: each one's motion is its own key table in `src/cuchillos.js`
(`strokes` + `swingTime` for blades, `shotKeys` for bows and guns) and its
look in `src/armas.js` (`trails`, `muzzles`). `tests/armas.html?hero=5` shows
every weapon frame by frame.
| El loro (ave local) era enemigo de los capítulos 1492-1930 | Fila 19 de `pasos.png` | `tools/alano.py` monta el alano con armadura de `tools/dog-sheets/alano.png` (agacharse, impulso, estirarse, caer); la fila 8 del loro queda para la cotorra amiga de `src/amigos.js` |
