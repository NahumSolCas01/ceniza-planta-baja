# Ceniza: planta baja

Juego de terror en primera/tercera persona e isométrico, con estética de 32 bits, ambientado en una penitenciaría en ruinas. Inspirado en el tono de *Mad God* (Phil Tippett); historia, personajes y escenarios originales.

## Cómo jugar

Es una página web estática (Three.js r128 desde cdnjs). Sírvela con cualquier servidor local:

```
python -m http.server 8137
```

y abre http://localhost:8137. Abrir `index.html` directamente también suele funcionar.

## Cambios de la versión 0.2

- Mapa nuevo: «Planta baja – Nueva distribución · Nivel 0» (29 cuartos, patio de reclusos, canchas y estacionamiento).
- Ruinas más destruidas: muros rotos con varilla expuesta, boquetes, techos caídos, escombro, charcos y goteras.
- Piso sin parpadeos: suelo subdividido, mipmaps y sin temblor de vértices cerca de la cámara.
- Poses de arma corregidas en tercera persona e isométrica (pistola a una mano, escopeta a dos).
- Linterna con pilas: se encuentra en la Dirección con 2/4 barras; 5 min por barra; recargar gasta 2 pilas.
- Menos botín: materiales −25 %, curación −50 %, munición −35 %; arrojadizos igual.
- Diagrama del mando en Configuración y foco visible al navegar el diario con mando.
- Taller con ilustración del objeto y lista de materiales.
- Las partidas guardadas de la v0.1 no se cargan en la v0.2.

## Contenido de la versión 0.1

- Planta baja completa (20 cuartos del plano, patios y estacionamiento).
- Cámaras: primera persona, tercera persona e isométrica (tecla V / R3).
- Teclado + ratón y mando (mapeo estándar).
- Inventario 8x8 estilo RE4 con equipo de armadura (0–10).
- Diario: Mapa, Historia, Artículos, Guardar/Cargar (pluma + tinta), Configuración, Taller.
- Enemigo: el prisionero.
- Termina al abrir la reja del sótano ("Sótano 1: próximamente").

## Estructura

| Archivo | Contenido |
|---|---|
| `index.html` | Marcado, estilos y HUD |
| `js/core.js` | Ajustes, render PS1, texturas, colisiones, navegación |
| `js/items.js` | Objetos, iconos, inventario, recetas |
| `js/audio.js` | Sonido procedural |
| `js/world.js` | Mapa de la planta baja |
| `js/actors.js` | Jugador, modelo en mano, prisionero |
| `js/ui.js` | HUD, inventario, diario |
| `js/game.js` | Entrada, bucle de juego, combate, guardado |
