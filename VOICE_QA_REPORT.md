# Verificación del director y las voces

## Resultado técnico

- 210 intervenciones y 55 fichas en dos idiomas. FFmpeg decodificó los 530 MP3 a PCM mono de 24 kHz. En todos hubo datos distintos de cero y la duración difirió menos de 150 ms de la tabla. Esto no mide inteligibilidad ni sincronización palabra a palabra.
- Los cambios de la apertura afectaron a apertura.nombres y apertura.dudas. Se regeneraron cuatro MP3 con Kokoro. La duración del montaje es 71,51 s en español y 77,19 s en inglés. El inicio y el cierre conservan «Esta tierra tiene memoria».
- La verificación de exportación contrastó 530 huellas, los documentos generados y 268 pruebas. La compilación produjo 582 archivos y 48,1 MiB. Las audiciones y los WAV de trabajo quedan fuera.
- El modo de desarrollo abrió los 23 relevos con la tecla Z. En cada uno se observó un clip iniciado con el identificador del subtítulo, sin solicitudes fallidas ni errores de consola. Se comprobó un momento por relevo. No se reprodujeron los 23 de principio a fin.
- En el conuco, la voz de la vecina permaneció en 0,72 s durante la pausa, avanzó a 1,22 s al continuar y reinició en inglés al cambiar de idioma. Se comprobó la lectura de la primera página del museo, el ajuste de personajes al 90 % con narración al 100 %, la llegada, el relevo V–VI y la asamblea de 2026.
- La prueba de fichero ausente simula un error del reproductor. La comprobación de mezcla usa controles y estado del reproductor, sin escucha acústica.

## Género y reparto (diciembre de 2026)

- 13 vecinos tenían voz y rótulo del género contrario a la persona dibujada: las zonas 0 y 3 del capítulo I (hombres con «vecina») y los capítulos III, IV, VI, IX, XIV, XVI, XVIII, XX, XXI, XXIII y XXV (mujeres con «vecino»). Ahora el género sale del arte.
- Antes, las 10 protagonistas compartían ef_dora y los 5 protagonistas em_santa. Ahora cada uno tiene mezcla propia. Se regeneraron 154 clips de personaje; el narrador y el museo no cambiaron.
- `tools/voz-genero.py`: 538 clips, 0 fuera de rango. `tests/voces-genero.test.js` liga cada vecino al género dibujado y cada perfil al género del hablante.
- Con Whisper tiny, una frase de prueba por perfil se transcribió con error de palabras entre 0 y 0,2; los fallos fueron homófonos (velas/belas, sails/sales) y una elisión. No sustituye la escucha humana.

## Criterios de dirección

[Writing Bastion](https://www.supergiantgames.com/blog/in-depth-writing-bastion/) orienta la decisión de reservar la narración contextual para información que añade algo a la acción. El [sistema de diálogo de Firewatch](https://www.gdcvault.com/play/1024415/Do-You-Copy-Dialog-System) y [la charla de Smith y Worch](https://www.gdcvault.com/play/1012647/What-Happened-Here-Environmental-Storytelling) sirven de referencia para caducar conversaciones al alejarse y recuperar la mesa de la asamblea en el final. Se tomó [XAG 104](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/104) como referencia para mantener hablante y subtítulo al silenciar. No se certificó conformidad.

La revisión de los nombres de la isla evita afirmar una etimología única. Véase [Balcácer sobre las versiones del nombre](https://www.diariolibre.com/opinion/columnistas/2024/02/13/de-donde-surgio-el-nombre-de-haiti/2612731). Falta cotejo historiográfico completo de los dos idiomas.

## Producción pendiente

Hay 5 pruebas de narración y 18 candidatas españolas de reparto en [la sala de escucha](audicion/local/index.html). La interfaz web se abrió en la vista previa. Se verificó la síntesis del estudio Python por separado, sin recorrer su ventana gráfica. No se aprobaron tomas ni se atribuyeron puntuaciones subjetivas. No se hizo escucha humana con intérpretes dominicanos, prueba en altavoces y móviles físicos ni recorrido manual completo de los 25 capítulos. Quedan pendientes la diferenciación final del reparto y la revisión de pronunciación, emoción, mezcla y sincronización fina.
