export default {
    lang: 'es',
    ui: {
        loading: 'Arrancando el motor C++…',
        ready: 'Motor C++ listo',
        failed: 'Este navegador no pudo arrancar WebAssembly, así que el motor C++ no puede funcionar aquí.',
        noScript: 'Esta herramienta necesita JavaScript: ejecuta el motor C++ dentro de tu navegador.',
        canvasLabel: 'Lienzo del grafo. Usa las flechas del teclado para moverte entre nodos y Enter para usar la herramienta activa.',
        lessons: 'Lecciones',
        lessonOf: 'Lección {current} de {total}',
        goToLesson: 'Ir a la lección {number}: {title}',
        locked: 'Termina las lecciones anteriores para desbloquear esta',
        yourTurn: 'Te toca',
        taskDone: 'Hecho',
        showHint: 'Ver una pista',
        hideHint: 'Ocultar la pista',
        next: 'Siguiente lección',
        previous: 'Lección anterior',
        restart: 'Empezar las lecciones de nuevo',
        tools: 'Herramienta del lienzo',
        tool: { select: 'Seleccionar', node: 'Nodo', edge: 'Arista' },
        toolHint: {
            select: 'Arrastra un nodo para moverlo. Haz clic en un peso para cambiarlo.',
            node: 'Haz clic en un hueco libre para añadir un nodo.',
            edge: 'Arrastra de un nodo a otro, o haz clic en uno y después en el otro.'
        },
        direction: 'Aristas',
        directed: 'Dirigidas',
        undirected: 'No dirigidas',
        undo: 'Deshacer',
        redo: 'Rehacer',
        zoomIn: 'Acercar',
        zoomOut: 'Alejar',
        fit: 'Encajar el grafo en la vista',
        matrix: 'Matriz de adyacencia',
        clear: 'Vaciar el grafo',
        sample: 'Cargar un ejemplo',
        random: 'Grafo aleatorio',
        selection: 'Elemento seleccionado',
        setStart: 'Salir de aquí',
        setEnd: 'Llegar aquí',
        weight: 'Peso',
        reverse: 'Invertir el sentido',
        remove: 'Borrar',
        startMarker: 'Salida',
        endMarker: 'Meta',
        nodeName: 'Nodo {node}',
        nodes: { one: '{count} nodo', other: '{count} nodos' },
        edges: { one: '{count} arista', other: '{count} aristas' },
        summary: '{nodes}, {edges}, {kind}',
        kindDirected: 'dirigido',
        kindUndirected: 'no dirigido',
        emptyTitle: 'Todavía no hay nada',
        emptyText: 'Haz clic en cualquier punto del lienzo para colocar tu primer nodo.',
        undoNotice: 'Deshacer',
        nodeDeleted: 'Nodo {node} borrado',
        edgeDeleted: 'Arista {edge} borrada',
        cleared: 'Grafo vaciado',
        sampleLoaded: 'Ejemplo cargado',
        randomLoaded: 'Grafo aleatorio creado',
        merged: { one: 'Se unió un par de aristas opuestas y se quedó el peso menor', other: 'Se unieron {count} pares de aristas opuestas y se quedaron los pesos menores' },
        matrixTitle: 'Matriz de adyacencia',
        matrixIntro: 'Cada fila es donde empieza una arista y cada columna, donde termina. Un número es el peso de esa arista; ∞ significa que no hay arista.',
        matrixEmpty: 'Añade unos cuantos nodos para ver su matriz.',
        matrixCorner: 'Desde, hasta',
        close: 'Cerrar'
    },
    errors: {
        full: 'El grafo está lleno: admite hasta {max} nodos.',
        sameNode: 'Una arista necesita dos nodos distintos.',
        edgeExists: '{edge} ya existe. Selecciónala para cambiar su peso.',
        weight: 'Usa un peso mayor que 0.',
        reverseExists: '{edge} ya existe, así que esta arista no se puede invertir.',
        needTwo: 'Primero añade al menos dos nodos.',
        chooseStart: 'Elige un nodo de salida.',
        chooseEnd: 'Elige un nodo de meta.',
        differentNodes: 'Elige dos nodos distintos.',
        engine: 'El motor C++ no está funcionando en este navegador.'
    },
    search: {
        title: 'Camino más corto',
        start: 'Salida',
        end: 'Meta',
        swap: 'Intercambiar salida y meta',
        run: 'Buscar el camino más corto',
        step: 'Verlo paso a paso',
        empty: 'Elige una salida y una meta y lanza la búsqueda. El camino aparecerá aquí y en el lienzo.',
        result: 'Distancia más corta: {distance}',
        noPath: 'No hay ningún camino de {start} a {end}.',
        time: 'Tiempo en C++',
        settled: 'Nodos terminados',
        checked: 'Aristas revisadas',
        waiting: 'Lista de espera, del más cercano al más lejano',
        waitingEmpty: 'Vacía',
        distances: 'Distancias',
        node: 'Nodo',
        distance: 'Distancia',
        state: 'Estado',
        states: { path: 'En el camino', current: 'Trabajando en él', settled: 'Definitivo', queued: 'Esperando', unseen: 'Sin alcanzar' },
        player: { first: 'Primer paso', previous: 'Paso anterior', play: 'Reproducir', pause: 'Pausa', next: 'Paso siguiente', last: 'Ir al resultado', step: 'Paso de la búsqueda', speed: 'Velocidad' },
        narration: {
            start: '{start} empieza con distancia 0. Todos los demás empiezan en ∞: todavía no conocemos ninguna forma de llegar a ellos.',
            settle: '{node} tiene la distancia más pequeña de la lista de espera, {distance}. Pasa a ser definitivo.',
            improve: 'Desde {from}, la arista hacia {to} da {base} + {weight} = {total}. Mejora el {old} que tenía, así que {to} pasa a tener distancia {total}.',
            keep: 'Desde {from}, la arista hacia {to} da {base} + {weight} = {total}. {to} ya tiene {old}, que es mejor, así que no cambia nada.',
            done: 'Listo: {end} es definitivo. El camino más corto de {start} a {end} cuesta {distance}.',
            unreachable: 'La lista de espera se ha vaciado y {end} nunca se alcanzó. No hay camino desde {start}.'
        }
    },
    lessons: [
        {
            title: '¿Qué es un grafo?',
            body: [
                'Un grafo es una forma de dibujar conexiones. Tiene dos ingredientes: los nodos, que son las cosas, y las aristas, que son las conexiones entre ellas.',
                'Piensa en un mapa de carreteras. Cada ciudad es un nodo y cada carretera, una arista. O piensa en tus amigos: cada persona es un nodo y cada amistad, una arista.',
                'Los grafos están por todas partes: las rutas de tu GPS, las redes sociales, los cables de internet. En cuanto sabes dibujar uno, puedes empezar a hacerle preguntas, como cuál es el camino más corto de un sitio a otro.'
            ],
            task: 'Haz clic tres veces en el lienzo vacío para colocar tres nodos.',
            hint: 'Vale cualquier hueco libre. Cada clic deja un nodo nuevo con la siguiente letra: A, B, C.',
            success: 'Eso ya es un grafo: tres nodos. Ahora mismo son islas, porque nada los une. Vamos a arreglarlo.'
        },
        {
            title: 'Une los puntos',
            body: [
                'Una arista une dos nodos. Si entre dos ciudades hay una carretera, puedes viajar de una a la otra.',
                'Elige la herramienta Arista y arrastra de un nodo a otro. Si arrastrar se te hace incómodo, haz clic en el primer nodo y después en el segundo.',
                'Un grafo es conexo cuando puedes llegar a cualquier nodo desde cualquier otro, aunque tengas que pasar por otros en el camino. Una ciudad sin carreteras es inalcanzable, por cerca que parezca en el mapa.'
            ],
            task: 'Une tus nodos para que se pueda ir de cualquier nodo a cualquier otro.',
            hint: 'Con tres nodos bastan dos aristas: de A a B y de B a C. Una tercera, de A a C, te da un atajo.',
            success: 'Tu grafo es conexo. Fíjate en que puede haber más de una forma de ir de un nodo a otro. ¿Cuál es la mejor? Depende de la siguiente idea.'
        },
        {
            title: 'Pesos: lo que cuesta una carretera',
            body: [
                'Las carreteras reales no son todas iguales. Una se recorre en 5 minutos y otra en 40. Ese coste se escribe sobre la arista y se llama su peso.',
                'El coste de un camino es la suma de los pesos de sus aristas. El camino A → B → C por aristas que pesan 2 y 3 cuesta 2 + 3 = 5.',
                'Por eso el camino más corto no es el que tiene menos aristas, sino el que suma menos. Un rodeo por vías rápidas puede ganarle a un camino directo pero lento, igual que en la vida real.'
            ],
            task: 'Selecciona una arista y dale un peso distinto de 1.',
            hint: 'Con la herramienta Seleccionar, haz clic en el número del centro de una arista, escribe un peso nuevo y pulsa Enter.',
            success: 'Ahora tus aristas cuestan distinto, así que la ruta más barata puede haber cambiado. Recuérdalo: el algoritmo de Dijkstra es, en el fondo, una forma muy ordenada de sumar pesos.'
        },
        {
            title: 'Calles de sentido único',
            body: [
                'Hasta ahora todas las aristas funcionaban en los dos sentidos. Eso es un grafo no dirigido: una carretera que puedes recorrer de ida y de vuelta.',
                'En un grafo dirigido cada arista tiene una flecha y solo puedes viajar hacia donde apunta. Piensa en las calles de sentido único, o en seguir a alguien en internet: puedes seguirle sin que te siga.',
                'La dirección cambia las respuestas. Puede que llegues a un nodo desde A y que desde él no haya forma de volver a A.'
            ],
            task: 'Cambia las aristas a Dirigidas y fíjate en las flechas que aparecen.',
            hint: 'El interruptor Dirigidas / No dirigidas está en la barra que hay sobre el lienzo.',
            success: 'Cada arista apunta ahora en un solo sentido: el sentido en que la dibujaste. Para volver haría falta una segunda arista apuntando al revés.'
        },
        {
            title: 'Te toca: encuentra el camino más corto',
            body: [
                'Aquí tienes un mapa nuevo. Tu misión es encontrar la forma más barata de ir de A a F.',
                'Haz clic en los nodos de tu ruta en orden, empezando en A y terminando en F. El coste total se actualiza a cada paso. Solo puedes moverte por las aristas.',
                'Tómate tu tiempo y suma los pesos de unas cuantas alternativas. Cuando estés conforme con tu ruta, compruébala y el motor C++ te dirá qué tal lo has hecho.'
            ],
            task: 'Construye una ruta de A a F con el coste más bajo posible.',
            hint: 'No te fíes de la ruta que parece más directa. Compara al menos dos: a veces dar la vuelta cuesta menos que atravesar.',
            success: 'Has encontrado a mano un camino más corto. ¿Te has fijado en que hay más de una ruta con ese mismo coste? Pasa a menudo, y cualquiera de ellas es una respuesta correcta.'
        },
        {
            title: 'Piensa como Dijkstra',
            body: [
                'Adivinar funciona en mapas pequeños, pero un ordenador necesita un método que no falle nunca. La idea de Dijkstra es de una sencillez preciosa: termina siempre primero el nodo más cercano.',
                'Cada nodo tiene una distancia: la forma más barata de llegar a él encontrada hasta el momento. La salida tiene 0. Los demás empiezan en ∞, porque todavía no conocemos ninguna forma de llegar a ellos.',
                'Después, el algoritmo repite un solo movimiento. Toma el nodo sin terminar con la distancia más pequeña y lo marca como definitivo. Ninguna ruta encontrada más tarde puede mejorarla, porque cualquier otra tendría que pasar por nodos que ya están más lejos.',
                'Desde el nodo que acaba de terminar, revisa cada arista y se pregunta: ¿pasar por aquí es más barato que lo que ya sabía? Si lo es, actualiza esa distancia. Los nodos que esperan su turno están en una lista de espera ordenada por distancia, que se llama cola de prioridad.'
            ],
            task: 'En cada ronda, haz clic en el nodo que crees que Dijkstra termina a continuación, hasta que F sea definitivo.',
            hint: 'Mira la lista de espera bajo el lienzo. Dijkstra toma siempre el nodo con la distancia más pequeña, nunca el que parece más cerca en la pantalla.',
            success: 'Acabas de ejecutar a mano el algoritmo de Dijkstra. Una vez que un nodo era definitivo, nunca tuviste que volver a él, y precisamente por eso el algoritmo es tan rápido.'
        },
        {
            title: '¿Cuándo puedes fiarte de él?',
            body: [
                'El algoritmo de Dijkstra es voraz: en cada paso toma la mejor opción que tiene delante y nunca mira atrás. Ser voraz suele ser arriesgado, pero aquí es seguro, porque añadir una arista más a un camino solo puede alargarlo, nunca acortarlo.',
                'Eso solo se cumple si ningún peso es negativo. Una arista negativa podría abaratar un camino después de haber declarado definitivo un nodo, y la respuesta saldría mal. Por eso este editor solo acepta pesos mayores que 0. Para pesos negativos existen otros algoritmos, como Bellman–Ford.',
                '¿Y qué tan rápido es? Con una cola de prioridad, el trabajo crece más o menos con el número de aristas por el logaritmo del número de nodos. Eso es lo que permite a un planificador de rutas manejar millones de cruces en una fracción de segundo.'
            ],
            task: 'Responde las tres preguntas de abajo.',
            hint: 'Cada respuesta incorrecta trae una explicación. Léela y vuelve a intentarlo.',
            success: 'Ya sabes qué hace el algoritmo de Dijkstra, cómo lo hace y cuándo puedes fiarte de él. El editor es todo tuyo.'
        },
        {
            title: 'Modo libre',
            body: [
                'Todo está desbloqueado. Construye el grafo que quieras, elige una salida y una meta y lanza la búsqueda de golpe o paso a paso.',
                'Algunas ideas para probar: construye dos rutas distintas con el mismo coste, haz una meta a la que no se pueda llegar, o carga un grafo aleatorio y predice el camino antes de lanzar la búsqueda.',
                'Si te pica la curiosidad por lo que pasa dentro de la máquina, abre el panel de C++ bajo el lienzo.'
            ],
            task: '',
            hint: '',
            success: ''
        }
    ],
    guess: {
        title: 'Tu ruta',
        empty: 'Haz clic en {start} para empezar.',
        route: 'Tu ruta: {route}',
        cost: 'Coste hasta ahora: {cost}',
        check: 'Comprobar mi ruta',
        back: 'Quitar el último nodo',
        reset: 'Empezar de nuevo',
        mustStart: 'Tu ruta tiene que empezar en {start}.',
        noEdge: 'No hay ninguna arista de {from} a {to}. Elige un nodo conectado con {from}.',
        repeated: '{node} ya está en tu ruta. Un camino más corto nunca pasa dos veces por el mismo nodo.',
        incomplete: 'Tu ruta tiene que terminar en {end}. Sigue avanzando.',
        perfect: 'Perfecto. Tu ruta cuesta {cost}, lo mínimo posible.',
        worse: 'Tu ruta cuesta {cost}, pero hay una que cuesta {best}. Busca alguna arista que no hayas probado y vuelve a comprobar.'
    },
    predict: {
        prompt: '¿Qué nodo termina Dijkstra a continuación? Haz clic en él en el lienzo.',
        correct: 'Correcto: {node} tiene la distancia más pequeña de la lista de espera, {distance}. Ya es definitivo.',
        wrong: 'Todavía no. {picked} tiene distancia {pickedDistance}, pero {expected} tiene {expectedDistance}. Dijkstra termina siempre primero el nodo más cercano.',
        notWaiting: '{node} no está en la lista de espera: ninguna arista ha llegado aún a él, así que su distancia sigue siendo ∞.',
        alreadyFinal: '{node} ya es definitivo. Elige un nodo que siga esperando.',
        roundTitle: 'Qué pasó al terminar {node}',
        roundStart: 'Se termina {node} con distancia {distance}.',
        noEdges: '{node} no tiene aristas que revisar.',
        improve: 'Hacia {to}: {base} + {weight} = {total}, mejor que {old}. Actualizado.',
        keep: 'Hacia {to}: {base} + {weight} = {total}, no mejora {old}. Sin cambios.',
        done: '{end} es definitivo con distancia {distance}. Las aristas resaltadas forman el camino más corto.',
        restart: 'Hacerlo otra vez'
    },
    quiz: {
        questions: [
            {
                question: 'Si todas las aristas pesaran exactamente 1, ¿qué algoritmo más sencillo daría la misma respuesta?',
                options: ['La búsqueda en anchura (BFS)', 'Ordenar los nodos alfabéticamente', 'Tomar siempre la arista más pesada'],
                answer: 0,
                explanation: 'Con pesos iguales, el camino más barato es sencillamente el que tiene menos aristas, y la búsqueda en anchura lo encuentra explorando nivel a nivel, sin cola de prioridad.'
            },
            {
                question: 'Cuando Dijkstra marca un nodo como definitivo, ¿puede cambiar todavía su distancia?',
                options: ['Sí, si más tarde aparece una arista más barata', 'No, nunca', 'Solo en grafos dirigidos'],
                answer: 1,
                explanation: 'Todos los nodos que siguen esperando están al menos igual de lejos, y los pesos nunca son negativos, así que ningún rodeo por ellos puede volver más barato.'
            },
            {
                question: '¿Por qué este editor rechaza un peso de −2?',
                options: [
                    'Los ordenadores no pueden guardar números negativos',
                    'Los pesos negativos solo funcionan en grafos no dirigidos',
                    'Una arista negativa podría abaratar un nodo ya definitivo, y la respuesta podría salir mal'
                ],
                answer: 2,
                explanation: 'Dijkstra se apoya en que los caminos solo se alargan a medida que crecen. Una arista negativa rompe esa promesa, y un nodo declarado definitivo podría no serlo de verdad.'
            }
        ],
        correct: 'Correcto.',
        wrong: 'No exactamente.',
        tryAgain: 'Inténtalo de nuevo',
        score: '{count} de {total} respondidas'
    },
    advanced: {
        toggle: 'Ver el C++ por dentro (avanzado)',
        hide: 'Ocultar el C++',
        title: 'Dentro del motor C++',
        intro: 'Esta herramienta ejecuta el algoritmo de Dijkstra escrito en C++ y compilado a WebAssembly: {size} KB, sin librerías. Abajo tienes el bucle de búsqueda real. Mientras corre una búsqueda, se resalta la línea que se está ejecutando, y el heap muestra la lista de espera tal como está en memoria.',
        codeLabel: 'El bucle de búsqueda, de engine/dijkstra.hpp',
        heapTitle: 'El heap, en el orden de la memoria',
        heapNote: 'La lista de espera es un heap 4-ario guardado en un solo array. La posición 0 tiene el nodo más cercano, y los hijos de la posición i viven en las posiciones 4i + 1 a 4i + 4. Cada grupo de cuatro hijos ocupa exactamente una línea de caché de 64 bytes.',
        heapEmpty: 'El heap está vacío.',
        slot: 'Posición {index}',
        practiceTitle: 'Práctica (opcional)',
        practiceIntro: 'Haz clic en la línea de código que responde cada pregunta.',
        practiceQuestions: [
            {
                question: '¿Qué línea saca de la lista de espera el nodo sin terminar más cercano?',
                explanation: 'heap.pop retira el nodo con la distancia más pequeña. El bucle sigue mientras el heap tenga nodos esperando.'
            },
            {
                question: '¿Qué línea ignora una arista porque no mejora la distancia?',
                explanation: 'Si la distancia candidata no es menor que la conocida, el algoritmo lo anota y sigue con la siguiente arista.'
            },
            {
                question: '¿Qué línea guarda una distancia mejor para un nodo?',
                explanation: 'Cuando una ruta es más barata, la nueva distancia se escribe en la tabla de distancias, y el nodo entra en el heap o sube dentro de él.'
            },
            {
                question: '¿Qué línea detiene la búsqueda en cuanto la meta es definitiva?',
                explanation: 'Cuando la meta sale del heap, su distancia ya es definitiva, así que no hace falta explorar el resto del grafo.'
            }
        ],
        right: 'Exacto.',
        wrongLine: 'Esa no es. Vuelve a leer la pregunta y busca la operación que describe.',
        nextQuestion: 'Siguiente pregunta',
        practiceDone: 'Ya sabes leer el bucle de búsqueda del motor. Ese es el algoritmo entero: una veintena de líneas de C++.'
    }
};
