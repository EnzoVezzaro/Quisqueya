# Producción local de voz

Los MP3 del juego son tomas sintéticas provisionales. No hay intérpretes contratados ni muestras clonadas. La generación y la aprobación son pasos distintos.

## Verificar sin instalar modelos

Desde la raíz, con Node 22, ejecutar `node tools/voces.mjs --check` y `node tools/narrativa.mjs --check`. El primer comando coteja la huella de cada encargo, los bytes del MP3 y su duración registrada. El segundo compara el guion con la documentación generada. Un cambio en el texto leído, el reparto o la velocidad invalida la toma. La primera huella de las grabaciones heredadas se calculó sobre los archivos encontrados. No demuestra que un intérprete haya leído exactamente el texto.

## Grabar una prueba

Se necesitan FFmpeg, FFprobe, Python 3.12 con Tk para la interfaz, y los [pesos de Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) descritos en [el registro de procedencia](VOICE_REFERENCE_SOURCES.json). Guardar los pesos en `~/.cache/kokoro-onnx`. El juego publicado no los descarga.

```sh
uv venv --python 3.12 .venv-voz
uv pip install --python .venv-voz/bin/python kokoro-onnx==0.6.1 soundfile
.venv-voz/bin/python tools/audicion.py
```

El estudio permite cambiar personaje, texto, idioma, voz y ritmo. A y B quedan en el disco local. La escucha usa afplay. Aprobar o rechazar guarda una anotación en voice-masters/audition/reviews.jsonl. Las opciones de intención modifican el ritmo, no garantizan la emoción. Los ensayos del sistema Apple se reservan para comparación local.

[La sala de escucha](audicion/local/index.html) permite comparar cinco pruebas de narración y las versiones vigentes de 18 papeles con mezclas experimentales en español. Abrir dentro del proyecto en desarrollo. `node tools/candidatas.mjs .venv-voz/bin/python` prepara esas mezclas. Los WAV de esta tanda son locales. Las mezclas se identifican por el texto y los pesos usados.

## Incorporar una corrección

1. Revisar fuente, intención, lectura natural y equivalencia de los dos idiomas. Mantener el identificador en [guion.js](src/guion.js). Las fichas provienen de [museo.js](src/museo.js).
2. Registrar solo pronunciaciones validadas en [el diccionario](PRONUNCIATION_DICTIONARY.json). Ajustar perfiles en [el reparto](VOICE_REGISTRY.json). La grafía del subtítulo se conserva.
3. Revisar la lista de tomas pendientes con `node tools/voces.mjs --check`. Regenerar las necesarias. Se pueden combinar filtros exactos de capítulo, personaje, idioma e identificador.

```sh
node tools/voces.mjs ~/.cache/kokoro-onnx .venv-voz/bin/python chapter=1 lang=es who=memoria
node tools/narrativa.mjs
node tools/voces.mjs --check
npm run release:check
```

La toma WAV se conserva por huella en voice-masters. La copia de distribución usa mono a 24 kHz y 48 kb/s. FFmpeg recorta los extremos y apunta a −16 LUFS y −1,5 dBTP. FFprobe mide la duración del archivo. La distribución del texto dentro del clip es proporcional a su longitud, no una alineación fonética.

El montaje final requiere escuchar la toma completa, comparar con la anterior, verificar lengua y pronunciación, revisar el plano en juego y documentar la aprobación. Una toma técnica nunca implica aprobación cultural o artística.
