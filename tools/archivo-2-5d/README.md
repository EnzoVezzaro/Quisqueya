# El cuarto de los mapas

Prueba de arte jugable para Quisqueya, inspirada en [la explicación de @jpindiedev sobre MOUSE: P.I. For Hire](https://www.youtube.com/shorts/HoGMQq2EkQU). No contiene arte, audio ni código del juego de referencia. El cuarto y el archivista son ficticios; no reconstruyen un lugar ni una persona histórica.

## Probar

Desde la raíz del repo, `npm ci` y `npm run dev`. Abrir `/tools/archivo-2-5d/` en la dirección que imprima Vite. También funciona con un servidor estático local, sin paquetes: `python3 -m http.server 8754 --bind 127.0.0.1`.

1. Acércate al archivista con flechas, WASD o los botones.
2. Enciende la lámpara (Espacio o botón) hasta ver «Mapa encontrado». Apágala: cambia la luz del cuarto, no la tinta del archivista.
3. Pulsa «Girar dibujo» ocho veces. Cinco siluetas cubren el giro; las otras tres se reflejan, sin imágenes extra. «Ver color» muestra la misma escena sin el tratamiento monocromo.
4. Reinicia. El juego original se abre en `/`; este laboratorio no forma parte de su compilación.

## Qué prueba y qué no

- Canvas proyecta vértices en perspectiva y recorta superficies contra el plano cercano. El personaje es un dibujo plano con dirección discreta, no un modelo 3D; sus luces no dependen de las del cuarto. Lámpara y mano van en una capa de primer plano.
- No hay locomoción animada del archivista, fotogramas de impacto, niebla ni simulación física. La prueba no requiere reemplazar los sprites de campaña ni cambiar a primera persona.
- Si la dirección funciona, el próximo paso es probar una sola transición narrativa con arte de Quisqueya, comparar legibilidad y coste con la escena equivalente, y decidir entonces si la técnica entra en campaña. No hay comparación de rendimiento en dispositivos físicos todavía.

`node --test tests/archivo-2-5d.test.js` cubre proyección, límites y vistas. `npm run release:check` conserva las comprobaciones de la edición de producción.

## Banco de animación: Yaí

La segunda referencia, [el Short de @jpindiedev sobre Dead Cells](https://www.youtube.com/shorts/ud9rOfhxFE8), aporta un proceso distinto: posar una figura articulada en 3D, renderizarla a baja resolución y retocar los fotogramas que lo pidan. En `/tools/archivo-2-5d/personajes.html` se compara, cuadro a cuadro, la proyección de la malla con su salida de 64 × 64 a 12 cuadros por segundo. Hay reposo, carrera y salto (anticipación, vuelo y aterrizaje), tres ángulos y una tira PNG descargable por combinación. Las articulaciones y el compositor se pueden reutilizar; el único personaje probado es Yaí.

La figura de prueba retoma el pelo, la cinta roja y el fajín turquesa de su hoja original. Es geometría propia, no un modelo de Dead Cells ni un reemplazo del sprite de producción. El render final usa la paleta compartida y alfa binario; la hoja conserva el ancla baja, con elevación en los cuadros aéreos. El atlas aún necesita limpieza a mano y comparación dentro del capítulo antes de importarlo. La herramienta no escribe ni modifica archivos de la campaña.
