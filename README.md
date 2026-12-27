# Quisqueya · 1492–2026

**[Jugar en el navegador](https://enzovezzaro.github.io/Quisqueya/)** · [Museo y catálogo](MUSEO.md) · [Fuentes históricas](HISTORICAL_SOURCES.md) · [Cambios por versión](CHANGELOG.md) · [Apoyar el proyecto](#apoyar-el-proyecto)

Aventura de plataformas en español e inglés sobre la historia de la isla y la República Dominicana. La campaña recorre 25 capítulos desde la vida taína anterior a 1492 hasta 2026. Las historias de los protagonistas son ficticias. El museo incluye 55 fichas con ilustraciones, audioguía y referencias.

## Apoyar el proyecto

Quisqueya sigue siendo gratis. Puedes [jugar en el navegador](https://enzovezzaro.github.io/Quisqueya/) o descargar la alpha para Windows de 64 bits.

- **[itch.io](https://enzovezzaro.itch.io/quisqueya):** descarga gratuita, con un aporte opcional sugerido de **US$2.99**.
- **[Payhip](https://payhip.com/b/HOQsb):** edición de apoyo de **US$2.99** con la misma build de Windows. La ficha ya está visible, pero los pagos aún no están habilitados.

También puedes apoyar compartiendo el juego o [reportando un problema](https://github.com/EnzoVezzaro/Quisqueya/issues).

## Controles

Usa las flechas para moverte, **Z** para saltar, **X** para actuar y **C** para impulsarte. **I** abre el museo, **R** muestra la historia y **L** cambia el idioma. También hay controles táctiles. La partida se guarda en el navegador del dispositivo.

## Desarrollo

Con Node.js 22 y npm, ejecuta `npm ci` y luego `npm run dev`. Para ejecutar las pruebas usa `npm test`. El comando `npm run release:check` compila, ejecuta las pruebas y comprueba la exportación estática.

Para elaborar y comprobar sprites, animaciones y mapas, consultar [el ciclo de arte de Quisqueya](tools/AGENT_SPRITE_FORGE.md), con Agent Sprite Forge opcional, las reglas de Yaí y pruebas en el juego.

GitHub Actions publica el contenido de `dist/` en GitHub Pages después de comprobar cada actualización de `main`.

## Créditos

Proyecto creado con OhMyGame. La ilustración de la campaña combina recursos generados para el proyecto con animaciones programadas y dibujos originales. La música y los efectos se sintetizan en el navegador. El [catálogo](MUSEO.md) documenta las fuentes visuales y las voces sintéticas. La tipografía Press Start 2P se distribuye con su [licencia OFL](public/fonts/PressStart2P-OFL.txt).
