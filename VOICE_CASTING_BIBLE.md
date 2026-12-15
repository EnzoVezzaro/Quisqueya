# Reparto de Quisqueya

[El registro](VOICE_REGISTRY.json) contiene 21 perfiles con género, mezcla de voces Kokoro, velocidad y desplazamiento de tono en semitonos. El narrador mantiene em_alex en español y am_michael en inglés. Cada protagonista tiene una mezcla propia; en español la voz base es siempre la española (ef_dora o em_santa, al menos 60 %), para no perder el acento.

El vecino que habla en cada zona toma el género de la persona dibujada (`neighborCast` en [generaciones.js](src/generaciones.js)): «vecina» o «vecino» en el subtítulo, y la variante «.mayor» para las personas mayores. Si cambia el arte de un vecino, cambia esa tabla.

Kokoro solo trae una voz femenina española, con un tono medio de 172 Hz, cerca del masculino (140 Hz). Por eso las mujeres llevan +1,5 a +2 semitonos y los hombres ninguno o uno menos. `python3 -I tools/voz-genero.py` mide el tono de los 538 clips: mujeres desde 175 Hz (170 las mayores) y hombres hasta 150 Hz.

| Perfil | Género | Español | Inglés |
|---|---|---|---|
| memoria | hombre | em_alex · 0.96 | am_michael · 0.96 |
| Yaí | mujer | ef_dora 65 % + af_heart 35 % · 1.02, +2 st | af_heart · 1.0 |
| vecina | mujer | ef_dora 70 % + af_nova 30 % · 1.0, +1.5 st | af_sarah 50 % + af_bella 50 % · 1.0 |
| vecina.mayor | mujer | ef_dora 75 % + af_nicole 25 % · 0.9, +1.5 st | af_heart 50 % + af_sarah 50 % · 0.9 |
| vecino | hombre | em_santa 70 % + am_michael 30 % · 1.0 | am_puck 60 % + am_fenrir 40 % · 1.0 |
| vecino.mayor | hombre | em_santa 70 % + am_onyx 30 % · 0.9, -1 st | am_onyx 50 % + am_fenrir 50 % · 0.9, -0.5 st |
| abuela | mujer | ef_dora 75 % + bf_emma 25 % · 0.88, +0.5 st | af_nicole 50 % + af_heart 50 % · 0.88, +1 st |
| Aroa | mujer | ef_dora 70 % + if_sara 30 % · 1.0, +1.5 st | af_bella · 1.0 |
| Inés | mujer | ef_dora 70 % + ff_siwis 30 % · 1.0, +1.5 st | af_aoede 60 % + af_heart 40 % · 1.0, +1 st |
| Tomás | hombre | em_santa 70 % + am_adam 30 % · 1.0 | am_fenrir 60 % + am_puck 40 % · 1.0 |
| Catalina | mujer | ef_dora 70 % + af_aoede 30 % · 0.98, +1.5 st | af_bella 60 % + af_aoede 40 % · 0.98, +1 st |
| Simón | hombre | em_santa 70 % + am_puck 30 % · 1.0 | am_puck · 1.0 |
| Solange | mujer | ef_dora 70 % + af_bella 30 % · 1.0, +1.5 st | af_sarah 60 % + af_heart 40 % · 1.0 |
| Jacinto | hombre | em_santa 65 % + am_fenrir 35 % · 1.0 | am_fenrir · 1.0 |
| Clara | mujer | ef_dora 70 % + bf_emma 30 % · 1.0, +1.5 st | af_nova 50 % + af_bella 50 % · 1.0, +1 st |
| Julián | hombre | em_santa 70 % + bm_lewis 30 % · 1.0 | am_puck 50 % + am_michael 50 % · 1.0 |
| Ana | mujer | ef_dora 70 % + af_sky 30 % · 1.0, +1.5 st | af_heart 60 % + af_sky 40 % · 1.0, +1 st |
| Berto | hombre | em_santa 70 % + bm_george 30 % · 1.0, -0.5 st | am_fenrir 60 % + am_onyx 40 % · 1.0 |
| Elena | mujer | ef_dora 70 % + af_kore 30 % · 1.0, +2 st | af_heart 60 % + af_sarah 40 % · 1.0, +1 st |
| Luz | mujer | ef_dora 60 % + if_sara 40 % · 1.02, +1.5 st | af_bella 60 % + af_sky 40 % · 1.02, +1 st |
| Mar | mujer | ef_dora 65 % + af_bella 35 % · 1.02, +2 st | af_bella 60 % + af_heart 40 % · 1.04 |

La Memoria cuenta consecuencias que no se ven. En la primera escena recuerda las rutas marítimas. Cuando Yaí habla, su preocupación inmediata es el casabe. Mar, al final, devuelve al barrio la pregunta por el hospital. Dejar aire después de su pregunta antes de recuperar el motivo inicial.

[Dirección por personaje](CHARACTER_VOICE_DIRECTION.md) · [Audición y rúbrica](VOICE_CASTING_BRIEF.md) · [Pronunciación](PRONUNCIATION_GUIDE.md) · [Tomas experimentales](audicion/local/tomas.json)

Los nombres históricos aparecen en contexto y en el archivo. No se les adjudican voces auténticas ni testimonios inventados. Faltan la escucha humana y la revisión cultural. Las voces de prueba no son un reparto definitivo.
