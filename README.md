# matachuncho-invaders

**Jugar online:** https://jalvarezamadogeologo.github.io/matachuncho-invaders/

Juego arcade tipo Space Invaders en un único `index.html` autocontenido (canvas 2D, sin dependencias).

- Portada "Chxncho Invaders": chunchos azules con "U" roja contra un mapuche de cintillo blanco y camiseta de Colo-Colo.
- Niveles progresivos, 3 vidas, barricadas de neumáticos encendidos, trofeo Huemul de Plata y Copa Libertadores cada 10 niveles.
- Música propia con WebAudio, carga de `.mid` (parser interno) y de audio local en loop.
- Récord en `localStorage`.
- Controles: teclado y mouse en escritorio; arrastre y toque en móvil.

## Jugar en el teléfono

Es el mismo `index.html`, sin versión aparte ni dependencias. En un teléfono:

- El lienzo se ajusta a la pantalla manteniendo la proporción 900:660 y se centra (bandas negras a los lados en horizontal).
- Al tocar la pantalla por primera vez se pide pantalla completa y, si el navegador lo permite, bloqueo en horizontal. En iPhone Safari no existe `requestFullscreen`: se juega igual, y un aviso invita a girar el teléfono.
- Controles: arrastra el dedo para mover al mapuche y mantén para disparar. Los overlays (título, pausa, fin) se tocan para continuar.
- El botón `≡` (arriba a la derecha) abre el menú y pausa: música, sonido, cargar MIDI, cargar audio, pantalla completa y reiniciar.
- Se pausa solo al cambiar de pestaña o minimizar el navegador.

## Escritorio

`← →` / `A D` mover, `Espacio` disparar, `P` o `Esc` pausa, `M` sonido, `N` música, `O` menú.

## Pruebas

`pruebas/prueba-humo.js` simula canvas, WebAudio y DOM con Node (sin dependencias): juego, menú táctil, parser MIDI y reproductor. Desde esta carpeta:

```
node pruebas/prueba-humo.js index.html 900 basic
node pruebas/prueba-humo.js index.html 900 sweep
```
