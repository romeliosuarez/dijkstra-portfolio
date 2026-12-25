# Dijkstra Lab

Una herramienta para aprender grafos y el algoritmo de Dijkstra jugando. Empieza vacía y guía al alumno en 8 lecciones: crear nodos, unirlos, poner pesos, entender la dirección, adivinar el camino más corto, predecir paso a paso qué hace Dijkstra, un cuestionario y un modo libre. El algoritmo es C++20 escrito a mano y compilado a WebAssembly; la parte avanzada, opcional, enseña ese código y el heap tal como está en memoria.

Creado por **Romelio E. Suarez Espinosa**.

## Requisitos

| Para | Hace falta |
| --- | --- |
| Verlo y compilar la web | Node 22.23.4 o superior (22, 24 o 26) y npm |
| Pasar los tests del motor | `make` y un compilador con C++20, como g++ 14 |
| Recompilar el motor a WebAssembly | Lo anterior y Emscripten 3.1.69 |

El motor ya viene compilado: para verlo basta con Node. En Debian o Ubuntu, lo del motor se instala con `sudo apt install build-essential emscripten`.

## Levantarlo

```bash
cd playground
npm install
npm run dev      # http://localhost:4321/ en inglés y /es/ en español
```

## Compilarlo

```bash
cd playground
npm run build    # deja la web estática en playground/dist/
npm run preview  # la sirve para comprobarla
```

## Tests

```bash
cd playground && npm test   # textos, grafo, guardado y motor contra Bellman-Ford
cd engine && make test      # tests nativos con AddressSanitizer y UBSan
```

## Archivos

| Ruta | Qué es |
| --- | --- |
| `component/DijkstraLab.astro` | El componente. Pinta todo el marcado con los textos de la prop `strings` y resalta el código C++ en el build. |
| `component/Icon.astro` | Sustituto de desarrollo del `Icon` de la web, con su misma firma. Al integrarlo se borra y se cambia una línea (ver abajo). |
| `component/lab.css` | Todos los estilos, bajo `.dv`. Lo importa el propio componente. |
| `component/client/main.js` | Monta la herramienta: lecciones, modos de juego, guardado del progreso y panel avanzado. |
| `component/client/lessons.js` | Qué herramientas abre cada lección y cuándo se da por superado su reto. |
| `component/client/store.js` | El grafo: nodos con letras A–Z, aristas, historial para deshacer. Los errores salen como códigos que se traducen con `strings.errors`. |
| `component/client/graphs.js` | Los mapas de las lecciones 5 y 6, el ejemplo, el grafo aleatorio y el formato con el que se guarda el grafo. |
| `component/client/engine.js` | Puente con el WebAssembly: escribe las aristas en su memoria y lee los resultados con `DataView`, sin copias. |
| `component/client/engine-wasm.js` | El `.wasm` incrustado en base64 (generado, 16 KB). |
| `component/client/search-source.js` | Las líneas del bucle de búsqueda que se ven en el panel avanzado (generado). |
| `component/client/canvas.js`, `geometry.js` | El lienzo SVG: dibujo, arrastre, zoom, táctil y teclado. |
| `component/client/playback.js`, `look.js`, `player.js` | Reproducción paso a paso de la búsqueda y su narración. |
| `component/client/selectionBar.js`, `text.js`, `dom.js` | Barra de selección, textos con `{huecos}` y plurales, utilidades del DOM. |
| `strings/en.js`, `strings/es.js` | Todos los textos visibles. Son la fuente de la tabla de abajo. |
| `engine/` | El motor C++ (arena, grafo CSR, heap 4-ario indexado, búsqueda), sus tests y el `Makefile`. |
| `playground/` | Un Astro mínimo para verlo en `/` (inglés) y `/es/` (español), con la misma CSP por hashes que la web, y los tests de JavaScript. |
| `tools/texts-table.mjs` | Regenera la tabla de textos de este README. |

## Montarlo

1. Copia la carpeta `component/` dentro de `src/components/`, por ejemplo como `src/components/dijkstra-lab/`.
2. En `DijkstraLab.astro` cambia `import Icon from './Icon.astro';` por `import Icon from '@/components/ui/primitives/Icon/Icon.astro';` y borra `component/Icon.astro`.
3. Úsalo:

   ```astro
   ---
   import DijkstraLab from '@/components/dijkstra-lab/DijkstraLab.astro';
   import { siteStrings } from '@/i18n';
   const t = siteStrings(locale);
   ---

   <DijkstraLab strings={t.dijkstraLab} lang={locale} />
   ```

### Props

| Prop | Tipo | Obligatoria | Qué es |
| --- | --- | --- | --- |
| `strings` | objeto | sí | Todos los textos, con la forma de `strings/en.js`. El componente no tiene ningún texto escrito. |
| `lang` | `string` | sí | Código de idioma (`'en'`, `'es'`…). Decide plurales y formato de números (`0.5` / `0,5`). |
| `class` | `string` | no | Clase extra para el contenedor `.dv`. |

Un solo componente por página: los ids llevan el prefijo `dv-`. El título de la lección es un `h2`; las secciones internas, `h3` y `h4`.

### Dependencias

- `astro` 7.5 (probado con 7.5.3). No hay más dependencias de ejecución.
- Iconos: el `Icon` de la web (paquete `lucide`). En el playground, `@lucide/astro` 1.96.0, solo para el sustituto.
- `overrides` en `playground/package.json`: fuerza versiones corregidas de `css-select`, `css-what` y `domutils`, que llegan a través de `svgo` (dependencia de Astro). Se pueden quitar cuando `svgo` las pida por su cuenta.
- Fuente: la de la página (`font-family: inherit`). No carga ninguna.
- Desarrollo: `vitest` 5.1.2. El resto está en [Requisitos](#requisitos).

Iconos que usa, en kebab-case: `arrow-left-right`, `check`, `chevron-left`, `chevron-right`, `circle-plus`, `cpu`, `lightbulb`, `maximize`, `mouse-pointer-2`, `pause`, `play`, `redo-2`, `rotate-ccw`, `route`, `shapes`, `shuffle`, `skip-back`, `skip-forward`, `spline`, `step-back`, `step-forward`, `table-2`, `trash-2`, `undo-2`, `x`, `zoom-in`, `zoom-out`. Todos con `size="sm"`.

### Tokens CSS

El componente no lee variables de la página: define las suyas en `.dv`, con modo claro y oscuro mediante `light-dark()` según el `color-scheme` de la página. Para adaptarlo al tema, redefínelas en `.dv` o en un contenedor:

| Variable | Uso |
| --- | --- |
| `--dv-ground` | Fondo del lienzo |
| `--dv-surface` | Fondo de los paneles y de los nodos |
| `--dv-sunken` | Botones secundarios, campos, filas |
| `--dv-line` | Aristas apagadas, bordes suaves, puntos del lienzo |
| `--dv-ink` | Texto y nodos definitivos |
| `--dv-muted` | Texto secundario |
| `--dv-faint` | Texto desactivado, nodos sin alcanzar |
| `--dv-accent` | Color principal: botón principal, camino encontrado, lista de espera |
| `--dv-accent-strong` | Hover del acento y texto sobre fondo suave |
| `--dv-accent-ink` | Texto sobre el acento |
| `--dv-accent-soft` | Fondo de la caja del reto y de la línea en ejecución |
| `--dv-good`, `--dv-good-soft` | Aciertos |
| `--dv-warn`, `--dv-warn-soft` | Fallos explicados |
| `--dv-danger` | Error del motor y borrar |
| `--dv-tip` | Tamaño de la punta de flecha del botón principal |

### CSP, red y almacenamiento

- Necesita `'wasm-unsafe-eval'` en `script-src`. Nada más: sin scripts inline, sin `onclick`, sin atributos `style`. Solo un `<script>` de módulo que empaqueta Astro. Comprobado en el playground con `security.csp` de Astro.
- Sin `fetch` ni workers: el `.wasm` va incrustado en `engine-wasm.js`.
- Guarda el progreso (lección, lecciones desbloqueadas, retos superados y el grafo) en `localStorage`, con la clave `dijkstra-lab`. Si el navegador lo bloquea, funciona igual sin guardar.

### Sin JavaScript

Se ve la lección 1 completa (título, explicación y reto), el lienzo vacío y el aviso `ui.noScript`, que el script oculta al arrancar. Nada más funciona: el motor es WebAssembly.

## Recompilar el motor

```bash
cd engine
make wasm    # regenera component/client/engine-wasm.js y search-source.js
```

`make wasm` compila con `em++` a un `.wasm` sin imports y lo incrusta en `engine-wasm.js`. Si cambia el bucle de `dijkstra.hpp`, el panel avanzado se actualiza solo y las respuestas de la práctica se buscan por el texto de la línea (`component/client/lessons.js`).

## Textos

Todo lo visible, retos incluidos. Las claves son rutas dentro de `strings`: `lessons[4].task` es el reto de la lección 5. Los `{huecos}` se rellenan en tiempo de ejecución y tienen que estar en todos los idiomas; los objetos con `one` y `other` son plurales. Los textos de `lessons[7]` (modo libre) tienen `task`, `hint` y `success` vacíos a propósito: esa lección no tiene reto.

| Clave | English | Español |
| --- | --- | --- |
| `ui.loading` | Starting the C++ engine… | Arrancando el motor C++… |
| `ui.ready` | C++ engine ready | Motor C++ listo |
| `ui.failed` | This browser could not start WebAssembly, so the C++ engine cannot run here. | Este navegador no pudo arrancar WebAssembly, así que el motor C++ no puede funcionar aquí. |
| `ui.noScript` | This tool needs JavaScript: it runs the C++ engine inside your browser. | Esta herramienta necesita JavaScript: ejecuta el motor C++ dentro de tu navegador. |
| `ui.canvasLabel` | Graph canvas. Use the arrow keys to move between nodes and Enter to use the current tool. | Lienzo del grafo. Usa las flechas del teclado para moverte entre nodos y Enter para usar la herramienta activa. |
| `ui.lessons` | Lessons | Lecciones |
| `ui.lessonOf` | Lesson {current} of {total} | Lección {current} de {total} |
| `ui.goToLesson` | Go to lesson {number}: {title} | Ir a la lección {number}: {title} |
| `ui.locked` | Finish the previous lessons to unlock this one | Termina las lecciones anteriores para desbloquear esta |
| `ui.yourTurn` | Your turn | Te toca |
| `ui.taskDone` | Done | Hecho |
| `ui.showHint` | Show a hint | Ver una pista |
| `ui.hideHint` | Hide the hint | Ocultar la pista |
| `ui.next` | Next lesson | Siguiente lección |
| `ui.previous` | Previous lesson | Lección anterior |
| `ui.restart` | Start the lessons again | Empezar las lecciones de nuevo |
| `ui.tools` | Canvas tool | Herramienta del lienzo |
| `ui.tool.select` | Select | Seleccionar |
| `ui.tool.node` | Node | Nodo |
| `ui.tool.edge` | Edge | Arista |
| `ui.toolHint.select` | Drag a node to move it. Click a weight to change it. | Arrastra un nodo para moverlo. Haz clic en un peso para cambiarlo. |
| `ui.toolHint.node` | Click an empty spot to add a node. | Haz clic en un hueco libre para añadir un nodo. |
| `ui.toolHint.edge` | Drag from one node to another, or click them one after the other. | Arrastra de un nodo a otro, o haz clic en uno y después en el otro. |
| `ui.direction` | Edges | Aristas |
| `ui.directed` | Directed | Dirigidas |
| `ui.undirected` | Undirected | No dirigidas |
| `ui.undo` | Undo | Deshacer |
| `ui.redo` | Redo | Rehacer |
| `ui.zoomIn` | Zoom in | Acercar |
| `ui.zoomOut` | Zoom out | Alejar |
| `ui.fit` | Fit the graph to the view | Encajar el grafo en la vista |
| `ui.matrix` | Adjacency matrix | Matriz de adyacencia |
| `ui.clear` | Clear the graph | Vaciar el grafo |
| `ui.sample` | Load an example | Cargar un ejemplo |
| `ui.random` | Random graph | Grafo aleatorio |
| `ui.selection` | Selected item | Elemento seleccionado |
| `ui.setStart` | Start here | Salir de aquí |
| `ui.setEnd` | End here | Llegar aquí |
| `ui.weight` | Weight | Peso |
| `ui.reverse` | Reverse the direction | Invertir el sentido |
| `ui.remove` | Delete | Borrar |
| `ui.startMarker` | Start | Salida |
| `ui.endMarker` | Goal | Meta |
| `ui.nodeName` | Node {node} | Nodo {node} |
| `ui.nodes.one` | {count} node | {count} nodo |
| `ui.nodes.other` | {count} nodes | {count} nodos |
| `ui.edges.one` | {count} edge | {count} arista |
| `ui.edges.other` | {count} edges | {count} aristas |
| `ui.summary` | {nodes}, {edges}, {kind} | {nodes}, {edges}, {kind} |
| `ui.kindDirected` | directed | dirigido |
| `ui.kindUndirected` | undirected | no dirigido |
| `ui.emptyTitle` | Nothing here yet | Todavía no hay nada |
| `ui.emptyText` | Click anywhere on this canvas to place your first node. | Haz clic en cualquier punto del lienzo para colocar tu primer nodo. |
| `ui.undoNotice` | Undo | Deshacer |
| `ui.nodeDeleted` | Node {node} deleted | Nodo {node} borrado |
| `ui.edgeDeleted` | Edge {edge} deleted | Arista {edge} borrada |
| `ui.cleared` | Graph cleared | Grafo vaciado |
| `ui.sampleLoaded` | Example loaded | Ejemplo cargado |
| `ui.randomLoaded` | Random graph created | Grafo aleatorio creado |
| `ui.merged.one` | One pair of opposite edges merged, keeping the lighter weight | Se unió un par de aristas opuestas y se quedó el peso menor |
| `ui.merged.other` | {count} pairs of opposite edges merged, keeping the lighter weights | Se unieron {count} pares de aristas opuestas y se quedaron los pesos menores |
| `ui.matrixTitle` | Adjacency matrix | Matriz de adyacencia |
| `ui.matrixIntro` | Each row is where an edge starts and each column where it ends. A number is the weight of that edge; ∞ means there is no edge. | Cada fila es donde empieza una arista y cada columna, donde termina. Un número es el peso de esa arista; ∞ significa que no hay arista. |
| `ui.matrixEmpty` | Add a few nodes to see their matrix. | Añade unos cuantos nodos para ver su matriz. |
| `ui.matrixCorner` | From, to | Desde, hasta |
| `ui.close` | Close | Cerrar |
| `errors.full` | The graph is full: it holds up to {max} nodes. | El grafo está lleno: admite hasta {max} nodos. |
| `errors.sameNode` | An edge needs two different nodes. | Una arista necesita dos nodos distintos. |
| `errors.edgeExists` | {edge} already exists. Select it to change its weight. | {edge} ya existe. Selecciónala para cambiar su peso. |
| `errors.weight` | Use a weight greater than 0. | Usa un peso mayor que 0. |
| `errors.reverseExists` | {edge} already exists, so this edge cannot be turned around. | {edge} ya existe, así que esta arista no se puede invertir. |
| `errors.needTwo` | Add at least two nodes first. | Primero añade al menos dos nodos. |
| `errors.chooseStart` | Choose a start node. | Elige un nodo de salida. |
| `errors.chooseEnd` | Choose a goal node. | Elige un nodo de meta. |
| `errors.differentNodes` | Choose two different nodes. | Elige dos nodos distintos. |
| `errors.engine` | The C++ engine is not running in this browser. | El motor C++ no está funcionando en este navegador. |
| `search.title` | Shortest path | Camino más corto |
| `search.start` | Start | Salida |
| `search.end` | Goal | Meta |
| `search.swap` | Swap start and goal | Intercambiar salida y meta |
| `search.run` | Find the shortest path | Buscar el camino más corto |
| `search.step` | Watch it step by step | Verlo paso a paso |
| `search.empty` | Pick a start and a goal, then run the search. The path appears here and on the canvas. | Elige una salida y una meta y lanza la búsqueda. El camino aparecerá aquí y en el lienzo. |
| `search.result` | Shortest distance: {distance} | Distancia más corta: {distance} |
| `search.noPath` | There is no path from {start} to {end}. | No hay ningún camino de {start} a {end}. |
| `search.time` | Time in C++ | Tiempo en C++ |
| `search.settled` | Nodes finished | Nodos terminados |
| `search.checked` | Edges checked | Aristas revisadas |
| `search.waiting` | Waiting list, closest first | Lista de espera, del más cercano al más lejano |
| `search.waitingEmpty` | Empty | Vacía |
| `search.distances` | Distances | Distancias |
| `search.node` | Node | Nodo |
| `search.distance` | Distance | Distancia |
| `search.state` | State | Estado |
| `search.states.path` | On the path | En el camino |
| `search.states.current` | Working on it | Trabajando en él |
| `search.states.settled` | Final | Definitivo |
| `search.states.queued` | Waiting | Esperando |
| `search.states.unseen` | Not reached yet | Sin alcanzar |
| `search.player.first` | First step | Primer paso |
| `search.player.previous` | Previous step | Paso anterior |
| `search.player.play` | Play | Reproducir |
| `search.player.pause` | Pause | Pausa |
| `search.player.next` | Next step | Paso siguiente |
| `search.player.last` | Jump to the result | Ir al resultado |
| `search.player.step` | Search step | Paso de la búsqueda |
| `search.player.speed` | Playback speed | Velocidad |
| `search.narration.start` | {start} starts at distance 0. Every other node starts at ∞: we know no way to reach it yet. | {start} empieza con distancia 0. Todos los demás empiezan en ∞: todavía no conocemos ninguna forma de llegar a ellos. |
| `search.narration.settle` | {node} has the smallest distance on the waiting list, {distance}. It becomes final. | {node} tiene la distancia más pequeña de la lista de espera, {distance}. Pasa a ser definitivo. |
| `search.narration.improve` | From {from}, the edge to {to} gives {base} + {weight} = {total}. That beats {old}, so {to} now has distance {total}. | Desde {from}, la arista hacia {to} da {base} + {weight} = {total}. Mejora el {old} que tenía, así que {to} pasa a tener distancia {total}. |
| `search.narration.keep` | From {from}, the edge to {to} gives {base} + {weight} = {total}. {to} already has {old}, which is better, so nothing changes. | Desde {from}, la arista hacia {to} da {base} + {weight} = {total}. {to} ya tiene {old}, que es mejor, así que no cambia nada. |
| `search.narration.done` | Done: {end} is final. The shortest path from {start} to {end} costs {distance}. | Listo: {end} es definitivo. El camino más corto de {start} a {end} cuesta {distance}. |
| `search.narration.unreachable` | The waiting list is empty and {end} was never reached. There is no path from {start}. | La lista de espera se ha vaciado y {end} nunca se alcanzó. No hay camino desde {start}. |
| `lessons[0].title` | What is a graph? | ¿Qué es un grafo? |
| `lessons[0].body[0]` | A graph is a way to draw connections. It has two ingredients: nodes, which are the things, and edges, which are the connections between them. | Un grafo es una forma de dibujar conexiones. Tiene dos ingredientes: los nodos, que son las cosas, y las aristas, que son las conexiones entre ellas. |
| `lessons[0].body[1]` | Think of a road map. Each city is a node and each road is an edge. Or think of your friends: each person is a node, and each friendship is an edge. | Piensa en un mapa de carreteras. Cada ciudad es un nodo y cada carretera, una arista. O piensa en tus amigos: cada persona es un nodo y cada amistad, una arista. |
| `lessons[0].body[2]` | Graphs are everywhere: the routes in your GPS, social networks, the cables of the internet. Once you can draw one, you can start asking it questions, like which is the shortest way from one place to another. | Los grafos están por todas partes: las rutas de tu GPS, las redes sociales, los cables de internet. En cuanto sabes dibujar uno, puedes empezar a hacerle preguntas, como cuál es el camino más corto de un sitio a otro. |
| `lessons[0].task` | Click the empty canvas three times to place three nodes. | Haz clic tres veces en el lienzo vacío para colocar tres nodos. |
| `lessons[0].hint` | Any empty spot will do. Each click drops a new node named with the next letter: A, B, C. | Vale cualquier hueco libre. Cada clic deja un nodo nuevo con la siguiente letra: A, B, C. |
| `lessons[0].success` | That is already a graph: three nodes. Right now they are islands, because nothing joins them. Let’s fix that. | Eso ya es un grafo: tres nodos. Ahora mismo son islas, porque nada los une. Vamos a arreglarlo. |
| `lessons[1].title` | Connect the dots | Une los puntos |
| `lessons[1].body[0]` | An edge joins two nodes. If there is a road between two cities, you can travel from one to the other. | Una arista une dos nodos. Si entre dos ciudades hay una carretera, puedes viajar de una a la otra. |
| `lessons[1].body[1]` | Pick the Edge tool, then drag from one node to another. If dragging is awkward, click the first node and then the second. | Elige la herramienta Arista y arrastra de un nodo a otro. Si arrastrar se te hace incómodo, haz clic en el primer nodo y después en el segundo. |
| `lessons[1].body[2]` | A graph is connected when you can reach any node from any other, even if you have to pass through others on the way. A city with no roads is unreachable, however close it looks on the map. | Un grafo es conexo cuando puedes llegar a cualquier nodo desde cualquier otro, aunque tengas que pasar por otros en el camino. Una ciudad sin carreteras es inalcanzable, por cerca que parezca en el mapa. |
| `lessons[1].task` | Join your nodes so you can get from any node to any other. | Une tus nodos para que se pueda ir de cualquier nodo a cualquier otro. |
| `lessons[1].hint` | With three nodes, two edges are enough: A to B and B to C. A third edge, from A to C, gives you a shortcut. | Con tres nodos bastan dos aristas: de A a B y de B a C. Una tercera, de A a C, te da un atajo. |
| `lessons[1].success` | Your graph is connected. Notice that there may be more than one way from one node to another. Which one is best? That depends on the next idea. | Tu grafo es conexo. Fíjate en que puede haber más de una forma de ir de un nodo a otro. ¿Cuál es la mejor? Depende de la siguiente idea. |
| `lessons[2].title` | Weights: what a road costs | Pesos: lo que cuesta una carretera |
| `lessons[2].body[0]` | Real roads are not all the same. One takes 5 minutes, another takes 40. We write that cost on the edge and call it its weight. | Las carreteras reales no son todas iguales. Una se recorre en 5 minutos y otra en 40. Ese coste se escribe sobre la arista y se llama su peso. |
| `lessons[2].body[1]` | The cost of a path is the sum of the weights of its edges. The path A → B → C over edges weighing 2 and 3 costs 2 + 3 = 5. | El coste de un camino es la suma de los pesos de sus aristas. El camino A → B → C por aristas que pesan 2 y 3 cuesta 2 + 3 = 5. |
| `lessons[2].body[2]` | So the shortest path is not the one with the fewest edges, but the one whose weights add up to the least. A detour along fast roads can beat a direct but slow one, exactly like in real life. | Por eso el camino más corto no es el que tiene menos aristas, sino el que suma menos. Un rodeo por vías rápidas puede ganarle a un camino directo pero lento, igual que en la vida real. |
| `lessons[2].task` | Select an edge and give it a weight other than 1. | Selecciona una arista y dale un peso distinto de 1. |
| `lessons[2].hint` | With the Select tool, click the number in the middle of an edge, type a new weight and press Enter. | Con la herramienta Seleccionar, haz clic en el número del centro de una arista, escribe un peso nuevo y pulsa Enter. |
| `lessons[2].success` | Your edges now cost different amounts, so the cheapest route may have changed. Remember this: Dijkstra’s algorithm is, at heart, a careful way of adding up weights. | Ahora tus aristas cuestan distinto, así que la ruta más barata puede haber cambiado. Recuérdalo: el algoritmo de Dijkstra es, en el fondo, una forma muy ordenada de sumar pesos. |
| `lessons[3].title` | One-way streets | Calles de sentido único |
| `lessons[3].body[0]` | Until now every edge has worked in both directions. That is an undirected graph: a road you can drive in either direction. | Hasta ahora todas las aristas funcionaban en los dos sentidos. Eso es un grafo no dirigido: una carretera que puedes recorrer de ida y de vuelta. |
| `lessons[3].body[1]` | In a directed graph each edge has an arrow, and you can only travel the way it points. Think of one-way streets, or of following someone online: you can follow them without them following you back. | En un grafo dirigido cada arista tiene una flecha y solo puedes viajar hacia donde apunta. Piensa en las calles de sentido único, o en seguir a alguien en internet: puedes seguirle sin que te siga. |
| `lessons[3].body[2]` | Direction changes the answers. You might reach a node from A and find no way back to A from it. | La dirección cambia las respuestas. Puede que llegues a un nodo desde A y que desde él no haya forma de volver a A. |
| `lessons[3].task` | Switch the graph to Directed and look at the arrows that appear. | Cambia las aristas a Dirigidas y fíjate en las flechas que aparecen. |
| `lessons[3].hint` | The Directed / Undirected switch is in the bar above the canvas. | El interruptor Dirigidas / No dirigidas está en la barra que hay sobre el lienzo. |
| `lessons[3].success` | Each edge now points one way: the way you drew it. To travel back you would need a second edge pointing the other way. | Cada arista apunta ahora en un solo sentido: el sentido en que la dibujaste. Para volver haría falta una segunda arista apuntando al revés. |
| `lessons[4].title` | Your turn: find the shortest path | Te toca: encuentra el camino más corto |
| `lessons[4].body[0]` | Here is a new map. Your mission is to find the cheapest way from A to F. | Aquí tienes un mapa nuevo. Tu misión es encontrar la forma más barata de ir de A a F. |
| `lessons[4].body[1]` | Click the nodes of your route in order, starting at A and ending at F. The total cost updates with every step. You can only move along edges. | Haz clic en los nodos de tu ruta en orden, empezando en A y terminando en F. El coste total se actualiza a cada paso. Solo puedes moverte por las aristas. |
| `lessons[4].body[2]` | Take your time and add up the weights of a few alternatives. When you are happy with your route, check it and the C++ engine will tell you how you did. | Tómate tu tiempo y suma los pesos de unas cuantas alternativas. Cuando estés conforme con tu ruta, compruébala y el motor C++ te dirá qué tal lo has hecho. |
| `lessons[4].task` | Build a route from A to F with the lowest possible cost. | Construye una ruta de A a F con el coste más bajo posible. |
| `lessons[4].hint` | Do not trust the route that looks most direct. Compare at least two: sometimes going around costs less than going through. | No te fíes de la ruta que parece más directa. Compara al menos dos: a veces dar la vuelta cuesta menos que atravesar. |
| `lessons[4].success` | You found a shortest path by hand. Did you notice there is more than one route with that same cost? That is common, and any of them is a correct answer. | Has encontrado a mano un camino más corto. ¿Te has fijado en que hay más de una ruta con ese mismo coste? Pasa a menudo, y cualquiera de ellas es una respuesta correcta. |
| `lessons[5].title` | Think like Dijkstra | Piensa como Dijkstra |
| `lessons[5].body[0]` | Guessing works on small maps, but a computer needs a method that never fails. Dijkstra’s idea is beautifully simple: always finish the closest node first. | Adivinar funciona en mapas pequeños, pero un ordenador necesita un método que no falle nunca. La idea de Dijkstra es de una sencillez preciosa: termina siempre primero el nodo más cercano. |
| `lessons[5].body[1]` | Every node has a distance: the cheapest way to reach it found so far. The start has 0. All the others start at ∞, because we know no way to reach them yet. | Cada nodo tiene una distancia: la forma más barata de llegar a él encontrada hasta el momento. La salida tiene 0. Los demás empiezan en ∞, porque todavía no conocemos ninguna forma de llegar a ellos. |
| `lessons[5].body[2]` | Then the algorithm repeats one move. It takes the unfinished node with the smallest distance and marks it as final. No route found later can beat it, because any other route would have to pass through nodes that are already farther away. | Después, el algoritmo repite un solo movimiento. Toma el nodo sin terminar con la distancia más pequeña y lo marca como definitivo. Ninguna ruta encontrada más tarde puede mejorarla, porque cualquier otra tendría que pasar por nodos que ya están más lejos. |
| `lessons[5].body[3]` | From the node it has just finished, it checks every edge and asks: is going through here cheaper than what I knew? If so, it updates that distance. The nodes waiting their turn sit in a waiting list sorted by distance, called a priority queue. | Desde el nodo que acaba de terminar, revisa cada arista y se pregunta: ¿pasar por aquí es más barato que lo que ya sabía? Si lo es, actualiza esa distancia. Los nodos que esperan su turno están en una lista de espera ordenada por distancia, que se llama cola de prioridad. |
| `lessons[5].task` | Each time, click the node you think Dijkstra finishes next, until F is final. | En cada ronda, haz clic en el nodo que crees que Dijkstra termina a continuación, hasta que F sea definitivo. |
| `lessons[5].hint` | Look at the waiting list under the canvas. Dijkstra always takes the node with the smallest distance, never the one that looks closest on the screen. | Mira la lista de espera bajo el lienzo. Dijkstra toma siempre el nodo con la distancia más pequeña, nunca el que parece más cerca en la pantalla. |
| `lessons[5].success` | You have just run Dijkstra’s algorithm by hand. Once a node was final you never had to come back to it, and that is exactly why the algorithm is so fast. | Acabas de ejecutar a mano el algoritmo de Dijkstra. Una vez que un nodo era definitivo, nunca tuviste que volver a él, y precisamente por eso el algoritmo es tan rápido. |
| `lessons[6].title` | When can you trust it? | ¿Cuándo puedes fiarte de él? |
| `lessons[6].body[0]` | Dijkstra’s algorithm is greedy: at every step it takes the best option in front of it and never looks back. Greed is usually risky, but here it is safe, because adding one more edge to a path can only make it longer, never shorter. | El algoritmo de Dijkstra es voraz: en cada paso toma la mejor opción que tiene delante y nunca mira atrás. Ser voraz suele ser arriesgado, pero aquí es seguro, porque añadir una arista más a un camino solo puede alargarlo, nunca acortarlo. |
| `lessons[6].body[1]` | That only holds if no weight is negative. A negative edge could make a path cheaper after a node had already been declared final, and the answer would be wrong. That is why this editor only accepts weights greater than 0. For negative weights there are other algorithms, such as Bellman–Ford. | Eso solo se cumple si ningún peso es negativo. Una arista negativa podría abaratar un camino después de haber declarado definitivo un nodo, y la respuesta saldría mal. Por eso este editor solo acepta pesos mayores que 0. Para pesos negativos existen otros algoritmos, como Bellman–Ford. |
| `lessons[6].body[2]` | And how fast is it? With a priority queue, the work grows roughly with the number of edges times the logarithm of the number of nodes. That is what lets a route planner handle millions of junctions in a fraction of a second. | ¿Y qué tan rápido es? Con una cola de prioridad, el trabajo crece más o menos con el número de aristas por el logaritmo del número de nodos. Eso es lo que permite a un planificador de rutas manejar millones de cruces en una fracción de segundo. |
| `lessons[6].task` | Answer the three questions below. | Responde las tres preguntas de abajo. |
| `lessons[6].hint` | Each wrong answer comes with an explanation. Read it, then try again. | Cada respuesta incorrecta trae una explicación. Léela y vuelve a intentarlo. |
| `lessons[6].success` | You know what Dijkstra’s algorithm does, how it does it and when you can trust it. The editor is all yours now. | Ya sabes qué hace el algoritmo de Dijkstra, cómo lo hace y cuándo puedes fiarte de él. El editor es todo tuyo. |
| `lessons[7].title` | Free mode | Modo libre |
| `lessons[7].body[0]` | Everything is unlocked. Build any graph you like, choose a start and a goal, and run the search all at once or one step at a time. | Todo está desbloqueado. Construye el grafo que quieras, elige una salida y una meta y lanza la búsqueda de golpe o paso a paso. |
| `lessons[7].body[1]` | Some ideas to try: build two different routes with the same cost, make a goal that cannot be reached, or load a random graph and predict the path before you run it. | Algunas ideas para probar: construye dos rutas distintas con el mismo coste, haz una meta a la que no se pueda llegar, o carga un grafo aleatorio y predice el camino antes de lanzar la búsqueda. |
| `lessons[7].body[2]` | If you are curious about what happens inside the machine, open the C++ panel below the canvas. | Si te pica la curiosidad por lo que pasa dentro de la máquina, abre el panel de C++ bajo el lienzo. |
| `lessons[7].task` |  |  |
| `lessons[7].hint` |  |  |
| `lessons[7].success` |  |  |
| `guess.title` | Your route | Tu ruta |
| `guess.empty` | Click {start} to begin. | Haz clic en {start} para empezar. |
| `guess.route` | Your route: {route} | Tu ruta: {route} |
| `guess.cost` | Cost so far: {cost} | Coste hasta ahora: {cost} |
| `guess.check` | Check my route | Comprobar mi ruta |
| `guess.back` | Remove the last node | Quitar el último nodo |
| `guess.reset` | Start again | Empezar de nuevo |
| `guess.mustStart` | Your route has to begin at {start}. | Tu ruta tiene que empezar en {start}. |
| `guess.noEdge` | There is no edge from {from} to {to}. Choose a node connected to {from}. | No hay ninguna arista de {from} a {to}. Elige un nodo conectado con {from}. |
| `guess.repeated` | {node} is already on your route. A shortest path never visits a node twice. | {node} ya está en tu ruta. Un camino más corto nunca pasa dos veces por el mismo nodo. |
| `guess.incomplete` | Your route has to end at {end}. Keep going. | Tu ruta tiene que terminar en {end}. Sigue avanzando. |
| `guess.perfect` | Perfect. Your route costs {cost}, the lowest possible. | Perfecto. Tu ruta cuesta {cost}, lo mínimo posible. |
| `guess.worse` | Your route costs {cost}, but there is one that costs {best}. Look for an edge you have not tried and check again. | Tu ruta cuesta {cost}, pero hay una que cuesta {best}. Busca alguna arista que no hayas probado y vuelve a comprobar. |
| `predict.prompt` | Which node does Dijkstra finish next? Click it on the canvas. | ¿Qué nodo termina Dijkstra a continuación? Haz clic en él en el lienzo. |
| `predict.correct` | Right: {node} has the smallest distance on the waiting list, {distance}. It is final now. | Correcto: {node} tiene la distancia más pequeña de la lista de espera, {distance}. Ya es definitivo. |
| `predict.wrong` | Not yet. {picked} has distance {pickedDistance}, but {expected} has {expectedDistance}. Dijkstra always finishes the closest node first. | Todavía no. {picked} tiene distancia {pickedDistance}, pero {expected} tiene {expectedDistance}. Dijkstra termina siempre primero el nodo más cercano. |
| `predict.notWaiting` | {node} is not on the waiting list: no edge has reached it yet, so its distance is still ∞. | {node} no está en la lista de espera: ninguna arista ha llegado aún a él, así que su distancia sigue siendo ∞. |
| `predict.alreadyFinal` | {node} is already final. Pick a node that is still waiting. | {node} ya es definitivo. Elige un nodo que siga esperando. |
| `predict.roundTitle` | What happened after finishing {node} | Qué pasó al terminar {node} |
| `predict.roundStart` | Finishing {node} with distance {distance}. | Se termina {node} con distancia {distance}. |
| `predict.noEdges` | {node} has no edges to check. | {node} no tiene aristas que revisar. |
| `predict.improve` | To {to}: {base} + {weight} = {total}, better than {old}. Updated. | Hacia {to}: {base} + {weight} = {total}, mejor que {old}. Actualizado. |
| `predict.keep` | To {to}: {base} + {weight} = {total}, not better than {old}. Unchanged. | Hacia {to}: {base} + {weight} = {total}, no mejora {old}. Sin cambios. |
| `predict.done` | {end} is final with distance {distance}. The highlighted edges are the shortest path. | {end} es definitivo con distancia {distance}. Las aristas resaltadas forman el camino más corto. |
| `predict.restart` | Run it again | Hacerlo otra vez |
| `quiz.questions[0].question` | If every edge weighed exactly 1, which simpler algorithm would give the same answer? | Si todas las aristas pesaran exactamente 1, ¿qué algoritmo más sencillo daría la misma respuesta? |
| `quiz.questions[0].options[0]` | Breadth-first search (BFS) | La búsqueda en anchura (BFS) |
| `quiz.questions[0].options[1]` | Sorting the nodes alphabetically | Ordenar los nodos alfabéticamente |
| `quiz.questions[0].options[2]` | Always taking the heaviest edge | Tomar siempre la arista más pesada |
| `quiz.questions[0].answer` | 0 | 0 |
| `quiz.questions[0].explanation` | With equal weights, the cheapest path is simply the one with the fewest edges, and breadth-first search finds it by exploring level by level, without a priority queue. | Con pesos iguales, el camino más barato es sencillamente el que tiene menos aristas, y la búsqueda en anchura lo encuentra explorando nivel a nivel, sin cola de prioridad. |
| `quiz.questions[1].question` | Once Dijkstra marks a node as final, can its distance still change? | Cuando Dijkstra marca un nodo como definitivo, ¿puede cambiar todavía su distancia? |
| `quiz.questions[1].options[0]` | Yes, if a cheaper edge turns up later | Sí, si más tarde aparece una arista más barata |
| `quiz.questions[1].options[1]` | No, never | No, nunca |
| `quiz.questions[1].options[2]` | Only in directed graphs | Solo en grafos dirigidos |
| `quiz.questions[1].answer` | 1 | 1 |
| `quiz.questions[1].explanation` | Every node still waiting is at least as far away, and weights are never negative, so no detour through them can come back cheaper. | Todos los nodos que siguen esperando están al menos igual de lejos, y los pesos nunca son negativos, así que ningún rodeo por ellos puede volver más barato. |
| `quiz.questions[2].question` | Why does this editor reject a weight of −2? | ¿Por qué este editor rechaza un peso de −2? |
| `quiz.questions[2].options[0]` | Computers cannot store negative numbers | Los ordenadores no pueden guardar números negativos |
| `quiz.questions[2].options[1]` | Negative weights only work in undirected graphs | Los pesos negativos solo funcionan en grafos no dirigidos |
| `quiz.questions[2].options[2]` | A negative edge could make a final node cheaper, so the answer could be wrong | Una arista negativa podría abaratar un nodo ya definitivo, y la respuesta podría salir mal |
| `quiz.questions[2].answer` | 2 | 2 |
| `quiz.questions[2].explanation` | Dijkstra relies on paths only getting longer as they grow. A negative edge breaks that promise, so a node declared final might not really be final. | Dijkstra se apoya en que los caminos solo se alargan a medida que crecen. Una arista negativa rompe esa promesa, y un nodo declarado definitivo podría no serlo de verdad. |
| `quiz.correct` | Correct. | Correcto. |
| `quiz.wrong` | Not quite. | No exactamente. |
| `quiz.tryAgain` | Try again | Inténtalo de nuevo |
| `quiz.score` | {count} of {total} answered | {count} de {total} respondidas |
| `advanced.toggle` | Look inside the C++ (advanced) | Ver el C++ por dentro (avanzado) |
| `advanced.hide` | Hide the C++ | Ocultar el C++ |
| `advanced.title` | Inside the C++ engine | Dentro del motor C++ |
| `advanced.intro` | This tool runs Dijkstra’s algorithm written in C++ and compiled to WebAssembly: {size} KB, with no libraries. Below is the real search loop. While a search runs, the line being executed is highlighted, and the heap shows the waiting list exactly as it sits in memory. | Esta herramienta ejecuta el algoritmo de Dijkstra escrito en C++ y compilado a WebAssembly: {size} KB, sin librerías. Abajo tienes el bucle de búsqueda real. Mientras corre una búsqueda, se resalta la línea que se está ejecutando, y el heap muestra la lista de espera tal como está en memoria. |
| `advanced.codeLabel` | The search loop, from engine/dijkstra.hpp | El bucle de búsqueda, de engine/dijkstra.hpp |
| `advanced.heapTitle` | The heap, in memory order | El heap, en el orden de la memoria |
| `advanced.heapNote` | The waiting list is a 4-ary heap stored in one array. Slot 0 holds the closest node, and the children of slot i live in slots 4i + 1 to 4i + 4. Each group of four children fills exactly one 64-byte cache line. | La lista de espera es un heap 4-ario guardado en un solo array. La posición 0 tiene el nodo más cercano, y los hijos de la posición i viven en las posiciones 4i + 1 a 4i + 4. Cada grupo de cuatro hijos ocupa exactamente una línea de caché de 64 bytes. |
| `advanced.heapEmpty` | The heap is empty. | El heap está vacío. |
| `advanced.slot` | Slot {index} | Posición {index} |
| `advanced.practiceTitle` | Practice (optional) | Práctica (opcional) |
| `advanced.practiceIntro` | Click the line of code that answers each question. | Haz clic en la línea de código que responde cada pregunta. |
| `advanced.practiceQuestions[0].question` | Which line takes the closest unfinished node out of the waiting list? | ¿Qué línea saca de la lista de espera el nodo sin terminar más cercano? |
| `advanced.practiceQuestions[0].explanation` | heap.pop removes the node with the smallest distance. The loop keeps going while the heap still has nodes waiting. | heap.pop retira el nodo con la distancia más pequeña. El bucle sigue mientras el heap tenga nodos esperando. |
| `advanced.practiceQuestions[1].question` | Which line ignores an edge because it does not improve the distance? | ¿Qué línea ignora una arista porque no mejora la distancia? |
| `advanced.practiceQuestions[1].explanation` | If the candidate distance is not smaller than the known one, the algorithm records it and continues with the next edge. | Si la distancia candidata no es menor que la conocida, el algoritmo lo anota y sigue con la siguiente arista. |
| `advanced.practiceQuestions[2].question` | Which line stores a better distance for a node? | ¿Qué línea guarda una distancia mejor para un nodo? |
| `advanced.practiceQuestions[2].explanation` | When a route is cheaper, the new distance is written into the distance table, and the node is pushed or moved up in the heap. | Cuando una ruta es más barata, la nueva distancia se escribe en la tabla de distancias, y el nodo entra en el heap o sube dentro de él. |
| `advanced.practiceQuestions[3].question` | Which line stops the search as soon as the goal is final? | ¿Qué línea detiene la búsqueda en cuanto la meta es definitiva? |
| `advanced.practiceQuestions[3].explanation` | Once the goal leaves the heap its distance is final, so there is no need to explore the rest of the graph. | Cuando la meta sale del heap, su distancia ya es definitiva, así que no hace falta explorar el resto del grafo. |
| `advanced.right` | Exactly. | Exacto. |
| `advanced.wrongLine` | Not that line. Read the question again and look for the operation it describes. | Esa no es. Vuelve a leer la pregunta y busca la operación que describe. |
| `advanced.nextQuestion` | Next question | Siguiente pregunta |
| `advanced.practiceDone` | You can read the engine’s search loop. That is the whole algorithm: around twenty lines of C++. | Ya sabes leer el bucle de búsqueda del motor. Ese es el algoritmo entero: una veintena de líneas de C++. |

## Créditos

Diseño y desarrollo: **Romelio E. Suarez Espinosa**.

Usa [Astro](https://astro.build) (MIT), los iconos de [Lucide](https://lucide.dev) (ISC) y [Emscripten](https://emscripten.org) (MIT) para compilar el motor.

## Licencia

[MIT](LICENSE) © 2026 Romelio E. Suarez Espinosa.
