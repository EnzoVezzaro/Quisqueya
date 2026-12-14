# Pruebas locales de síntesis

Apple M2 con 16 GB. Una ejecución por motor, sin medir batería, temperatura sostenida o latencia de servicio. El tiempo se midió con /usr/bin/time antes de normalizar. Las cargas son distintas y no establecen una clasificación de calidad.

| Motor | Tarea | Duración generada | Tiempo real | Memoria residente máxima del proceso |
|---|---|---:|---:|---:|
| Kokoro ONNX 0.6.1, FP16 | Tres voces ES y dos EN en lote | 32,45 s | 17,41 s | 426 MiB |
| Apple say, Paulina | Una voz es-MX | 6,63 s | 0,96 s | 35 MiB |

El valor de say excluye procesos auxiliares. Kokoro mantiene los archivos de juego independientes del sistema operativo. [Las tres voces de español](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) aportan una base limitada. La escucha dominicana está pendiente.

## Candidatos estudiados sin medición local

- [Chatterbox](https://github.com/resemble-ai/chatterbox) publica soporte latinoamericano. [CosyVoice](https://github.com/FunAudioLLM/CosyVoice), [OpenVoice V2](https://github.com/myshell-ai/OpenVoice) e [IndexTTS](https://github.com/index-tts/index-tts) documentan español. Falta probar la variante precisa, el consumo y la pronunciación en este equipo.
- [F5-TTS](https://github.com/SWivid/F5-TTS) distingue el código de sus pesos no comerciales. [XTTS v2](https://huggingface.co/coqui/XTTS-v2) usa la licencia de modelos de Coqui. [Fish Speech](https://github.com/fishaudio/fish-speech) tiene condiciones según la versión. No se incorporaron esos pesos.
- [StyleTTS2](https://github.com/yl4579/StyleTTS2) y las [implementaciones MLX](https://github.com/Neywa-Labs/mlx-audio/blob/main/docs/models/tts/index.md) requieren mediciones propias. No se deduce rendimiento en Metal o MPS de las cifras de ONNX.
