# Ceniza: planta baja

## [▶ Jugar en el navegador](https://nahumsolcas01.github.io/ceniza-planta-baja/)

Juego de terror en primera/tercera persona e isométrico, con estética de 32 bits, ambientado en una penitenciaría en ruinas. Inspirado en el tono de *Mad God* (Phil Tippett); historia, personajes y escenarios originales.

## Cómo jugar

- **Windows:** descarga `Ceniza-v0.4.0-windows.exe` desde Releases y ábrelo; no se instala. F11 cambia la pantalla completa. No está firmado: Windows puede mostrar «Más información → Ejecutar de todas formas».
- **Android 7 o posterior:** descarga `Ceniza-v0.4.0-android.apk` y permite instalar apps de esa fuente.
- **Navegador, sin descargar nada:** abre https://nahumsolcas01.github.io/ceniza-planta-baja/. Se actualiza con cada cambio en `main`.
- **Navegador, sin internet:** es una página web estática y no necesita internet (Three.js y las fuentes vienen en `lib/`). Descarga el repositorio (Code → Download ZIP), descomprímelo y haz doble clic en `index.html`. No hace falta un servidor.

  Si prefieres un servidor local, inícialo **dentro de la carpeta del juego**; si no, mostrará los archivos de la carpeta donde estés. `--bind 127.0.0.1` evita que otros equipos de la red lo vean:

```
cd ruta/a/ceniza-planta-baja
python -m http.server 8137 --bind 127.0.0.1
```

y abre http://localhost:8137.

## Cambios de la versión 0.4 (Beta 4)

- **Combate:** el daño que recibes es (daño del rival / armadura) × 2 en Fácil, × 4 en Medio, × 6 en Difícil y × 8 en Insano. Atacan cada 3, 2, 1 y 0.5 segundos.
- **Enemigos:** 13 al inicio (antes 10), nunca en el salón, el vestíbulo, el patio frontal ni el estacionamiento hasta que cae el primero. Llega uno más por muerte cada 3 minutos (5 en Fácil). Modelo nuevo, más enfermo.
- **Objetos:** 15 % más de materiales y de munición.
- **Mapa:** más mobiliario y letreros en patio frontal, estacionamiento, vestíbulo y salón; patio de reclusos con gradas, pista de atletismo, bebederos y mancuernas.
- **Techos caídos:** ahora son sólidos.
- **Rejas:** chapa y travesaños del color de su llave, también en el mapa.
- **Armadura:** se fabrica en una mesa de trabajo (hay cinco, marcadas con T en el mapa).
- **Ayudas:** pantalla con lo básico al empezar, consejos durante la partida (se apagan en Configuración) y un aviso sobre los internos en el camino de entrada. Las notas brillan.
- **Lluvia:** el sonido se apaga poco a poco al entrar y se oye por los huecos del techo.
- **Isométrica:** se corre en cualquier dirección, el cursor sobre la cabeza cuenta como golpe a la cabeza, los objetos se ven más grandes y los enemigos detrás de un muro no se dibujan.
- **Correcciones:** salir del casillero, texto encimado en Historia, notas flotando y abrir rejas de lado.
- **Modo espectador:** en el menú principal, con clave.
- **Mejoras gráficas:** paredes blancas arriba y azules abajo con una raya amarilla (menos las de ladrillo) y todos los cuartos amueblados de nuevo. El ala norte es 12 m más larga: el auditorio baja en gradas hacia un escenario y la esclusa es un solo camino marcado con líneas. Alrededor de la prisión hay bosque.
- **Lugares nuevos:** las dos casetas se pueden visitar, el salón tiene un cuarto de guardia y seis cabinas telefónicas, los casilleros tienen duchas, la armería tiene campo de tiro, la enfermería tiene consultorio y la Dirección esconde algo.
- **Cámaras de seguridad:** en el Centro de Control CCTV se pueden ver 11 cámaras. El juego sigue mientras miras.
- **Registrar y mover:** casilleros, botiquines y cajas con objetos; cortinas de la enfermería que tapan la vista.
- **Escalera de visitas:** está puesta, pero tapada por un derrumbe hasta que exista el segundo piso.
- Las partidas de la v0.3 y de la primera v0.4 se pueden cargar.

## Cambios de la versión 0.3 (Beta 3)

- **Piso:** profundidad de 24 bits, sin capas encimadas ni temblor de vértices, y texturas nuevas de 128 px.
- **Rejas y llaves:** reja a la entrada de cada pasillo, otra a la altura de las escaleras (norte–sur), y puertas en Control y revisión, Sala de visitas y Dirección. Siete llaves al azar en cada partida; el juego comprueba que siempre exista una ruta.
- El patio interior se abre desde adentro (reja con pasador) y el hueco patio–Casilleros se cerró, para que las rejas no se puedan rodear.
- **Clima:** lluvia, relámpagos, truenos y neblina (espesa en exteriores, ligera adentro).
- **Ruido:** barra de ruido; los enemigos cercanos van directo al origen y los lejanos se acercan a medias.
- **Regeneración:** cada muerte trae reemplazos lejos del jugador: uno más por cada 5 minutos (tope de 40 vivos).
- **Dificultad:** Fácil, Medio, Difícil e Insano.
- **Casilleros:** 15 más por partida, al azar. Si te ven entrar, te sacan; si no, buscan 10 segundos y se van.
- **Baterías:** linterna, 3 min por barra; visión nocturna, 7 min y se recarga junto con la linterna. La visión nocturna alcanza 10.8 m (6 personajes).
- **Mando:** navegación libre en el diario, stick derecho para desplazar, A para editar ajustes, y B ya no agacha al cerrar menús.
- **Táctil:** palanca, mirar arrastrando y botones.
- Las partidas de la v0.2 no se cargan en la v0.3.

## Compilar

```
cd apps/windows && npm install && npm run dist     # dist/windows/*.exe
node apps/android/build.js                         # dist/android/*.apk (necesita SDK de Android y JDK 17+)
```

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
| `js/decor.js` | Mobiliario y letreros |
| `js/rooms.js` | Piezas compartidas, exterior, bosque, casetas, auditorio, esclusa y taller |
| `js/rooms2.js` | Mobiliario del resto de los cuartos, patios y cámaras |
| `js/weather.js` | Lluvia, truenos y neblina |
| `js/touch.js` | Controles táctiles |
| `js/actors.js` | Jugador, modelo en mano, prisionero |
| `js/ui.js` | HUD, inventario, diario |
| `js/game.js` | Entrada, bucle de juego, combate, guardado |
| `apps/` | Envoltorios de Windows (Electron) y Android (WebView) |
| `lib/` | Three.js y fuentes (licencias en `lib/LICENCIAS.md`) |
