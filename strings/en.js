export default {
    lang: 'en',
    ui: {
        loading: 'Starting the C++ engine…',
        ready: 'C++ engine ready',
        failed: 'This browser could not start WebAssembly, so the C++ engine cannot run here.',
        noScript: 'This tool needs JavaScript: it runs the C++ engine inside your browser.',
        canvasLabel: 'Graph canvas. Use the arrow keys to move between nodes and Enter to use the current tool.',
        lessons: 'Lessons',
        lessonOf: 'Lesson {current} of {total}',
        goToLesson: 'Go to lesson {number}: {title}',
        locked: 'Finish the previous lessons to unlock this one',
        yourTurn: 'Your turn',
        taskDone: 'Done',
        showHint: 'Show a hint',
        hideHint: 'Hide the hint',
        next: 'Next lesson',
        previous: 'Previous lesson',
        restart: 'Start the lessons again',
        tools: 'Canvas tool',
        tool: { select: 'Select', node: 'Node', edge: 'Edge' },
        toolHint: {
            select: 'Drag a node to move it. Click a weight to change it.',
            node: 'Click an empty spot to add a node.',
            edge: 'Drag from one node to another, or click them one after the other.'
        },
        direction: 'Edges',
        directed: 'Directed',
        undirected: 'Undirected',
        undo: 'Undo',
        redo: 'Redo',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        fit: 'Fit the graph to the view',
        matrix: 'Adjacency matrix',
        clear: 'Clear the graph',
        sample: 'Load an example',
        random: 'Random graph',
        selection: 'Selected item',
        setStart: 'Start here',
        setEnd: 'End here',
        weight: 'Weight',
        reverse: 'Reverse the direction',
        remove: 'Delete',
        startMarker: 'Start',
        endMarker: 'Goal',
        nodeName: 'Node {node}',
        nodes: { one: '{count} node', other: '{count} nodes' },
        edges: { one: '{count} edge', other: '{count} edges' },
        summary: '{nodes}, {edges}, {kind}',
        kindDirected: 'directed',
        kindUndirected: 'undirected',
        emptyTitle: 'Nothing here yet',
        emptyText: 'Click anywhere on this canvas to place your first node.',
        undoNotice: 'Undo',
        nodeDeleted: 'Node {node} deleted',
        edgeDeleted: 'Edge {edge} deleted',
        cleared: 'Graph cleared',
        sampleLoaded: 'Example loaded',
        randomLoaded: 'Random graph created',
        merged: { one: 'One pair of opposite edges merged, keeping the lighter weight', other: '{count} pairs of opposite edges merged, keeping the lighter weights' },
        matrixTitle: 'Adjacency matrix',
        matrixIntro: 'Each row is where an edge starts and each column where it ends. A number is the weight of that edge; ∞ means there is no edge.',
        matrixEmpty: 'Add a few nodes to see their matrix.',
        matrixCorner: 'From, to',
        close: 'Close'
    },
    errors: {
        full: 'The graph is full: it holds up to {max} nodes.',
        sameNode: 'An edge needs two different nodes.',
        edgeExists: '{edge} already exists. Select it to change its weight.',
        weight: 'Use a weight greater than 0.',
        reverseExists: '{edge} already exists, so this edge cannot be turned around.',
        needTwo: 'Add at least two nodes first.',
        chooseStart: 'Choose a start node.',
        chooseEnd: 'Choose a goal node.',
        differentNodes: 'Choose two different nodes.',
        engine: 'The C++ engine is not running in this browser.'
    },
    search: {
        title: 'Shortest path',
        start: 'Start',
        end: 'Goal',
        swap: 'Swap start and goal',
        run: 'Find the shortest path',
        step: 'Watch it step by step',
        empty: 'Pick a start and a goal, then run the search. The path appears here and on the canvas.',
        result: 'Shortest distance: {distance}',
        noPath: 'There is no path from {start} to {end}.',
        time: 'Time in C++',
        settled: 'Nodes finished',
        checked: 'Edges checked',
        waiting: 'Waiting list, closest first',
        waitingEmpty: 'Empty',
        distances: 'Distances',
        node: 'Node',
        distance: 'Distance',
        state: 'State',
        states: { path: 'On the path', current: 'Working on it', settled: 'Final', queued: 'Waiting', unseen: 'Not reached yet' },
        player: { first: 'First step', previous: 'Previous step', play: 'Play', pause: 'Pause', next: 'Next step', last: 'Jump to the result', step: 'Search step', speed: 'Playback speed' },
        narration: {
            start: '{start} starts at distance 0. Every other node starts at ∞: we know no way to reach it yet.',
            settle: '{node} has the smallest distance on the waiting list, {distance}. It becomes final.',
            improve: 'From {from}, the edge to {to} gives {base} + {weight} = {total}. That beats {old}, so {to} now has distance {total}.',
            keep: 'From {from}, the edge to {to} gives {base} + {weight} = {total}. {to} already has {old}, which is better, so nothing changes.',
            done: 'Done: {end} is final. The shortest path from {start} to {end} costs {distance}.',
            unreachable: 'The waiting list is empty and {end} was never reached. There is no path from {start}.'
        }
    },
    lessons: [
        {
            title: 'What is a graph?',
            body: [
                'A graph is a way to draw connections. It has two ingredients: nodes, which are the things, and edges, which are the connections between them.',
                'Think of a road map. Each city is a node and each road is an edge. Or think of your friends: each person is a node, and each friendship is an edge.',
                'Graphs are everywhere: the routes in your GPS, social networks, the cables of the internet. Once you can draw one, you can start asking it questions, like which is the shortest way from one place to another.'
            ],
            task: 'Click the empty canvas three times to place three nodes.',
            hint: 'Any empty spot will do. Each click drops a new node named with the next letter: A, B, C.',
            success: 'That is already a graph: three nodes. Right now they are islands, because nothing joins them. Let’s fix that.'
        },
        {
            title: 'Connect the dots',
            body: [
                'An edge joins two nodes. If there is a road between two cities, you can travel from one to the other.',
                'Pick the Edge tool, then drag from one node to another. If dragging is awkward, click the first node and then the second.',
                'A graph is connected when you can reach any node from any other, even if you have to pass through others on the way. A city with no roads is unreachable, however close it looks on the map.'
            ],
            task: 'Join your nodes so you can get from any node to any other.',
            hint: 'With three nodes, two edges are enough: A to B and B to C. A third edge, from A to C, gives you a shortcut.',
            success: 'Your graph is connected. Notice that there may be more than one way from one node to another. Which one is best? That depends on the next idea.'
        },
        {
            title: 'Weights: what a road costs',
            body: [
                'Real roads are not all the same. One takes 5 minutes, another takes 40. We write that cost on the edge and call it its weight.',
                'The cost of a path is the sum of the weights of its edges. The path A → B → C over edges weighing 2 and 3 costs 2 + 3 = 5.',
                'So the shortest path is not the one with the fewest edges, but the one whose weights add up to the least. A detour along fast roads can beat a direct but slow one, exactly like in real life.'
            ],
            task: 'Select an edge and give it a weight other than 1.',
            hint: 'With the Select tool, click the number in the middle of an edge, type a new weight and press Enter.',
            success: 'Your edges now cost different amounts, so the cheapest route may have changed. Remember this: Dijkstra’s algorithm is, at heart, a careful way of adding up weights.'
        },
        {
            title: 'One-way streets',
            body: [
                'Until now every edge has worked in both directions. That is an undirected graph: a road you can drive in either direction.',
                'In a directed graph each edge has an arrow, and you can only travel the way it points. Think of one-way streets, or of following someone online: you can follow them without them following you back.',
                'Direction changes the answers. You might reach a node from A and find no way back to A from it.'
            ],
            task: 'Switch the graph to Directed and look at the arrows that appear.',
            hint: 'The Directed / Undirected switch is in the bar above the canvas.',
            success: 'Each edge now points one way: the way you drew it. To travel back you would need a second edge pointing the other way.'
        },
        {
            title: 'Your turn: find the shortest path',
            body: [
                'Here is a new map. Your mission is to find the cheapest way from A to F.',
                'Click the nodes of your route in order, starting at A and ending at F. The total cost updates with every step. You can only move along edges.',
                'Take your time and add up the weights of a few alternatives. When you are happy with your route, check it and the C++ engine will tell you how you did.'
            ],
            task: 'Build a route from A to F with the lowest possible cost.',
            hint: 'Do not trust the route that looks most direct. Compare at least two: sometimes going around costs less than going through.',
            success: 'You found a shortest path by hand. Did you notice there is more than one route with that same cost? That is common, and any of them is a correct answer.'
        },
        {
            title: 'Think like Dijkstra',
            body: [
                'Guessing works on small maps, but a computer needs a method that never fails. Dijkstra’s idea is beautifully simple: always finish the closest node first.',
                'Every node has a distance: the cheapest way to reach it found so far. The start has 0. All the others start at ∞, because we know no way to reach them yet.',
                'Then the algorithm repeats one move. It takes the unfinished node with the smallest distance and marks it as final. No route found later can beat it, because any other route would have to pass through nodes that are already farther away.',
                'From the node it has just finished, it checks every edge and asks: is going through here cheaper than what I knew? If so, it updates that distance. The nodes waiting their turn sit in a waiting list sorted by distance, called a priority queue.'
            ],
            task: 'Each time, click the node you think Dijkstra finishes next, until F is final.',
            hint: 'Look at the waiting list under the canvas. Dijkstra always takes the node with the smallest distance, never the one that looks closest on the screen.',
            success: 'You have just run Dijkstra’s algorithm by hand. Once a node was final you never had to come back to it, and that is exactly why the algorithm is so fast.'
        },
        {
            title: 'When can you trust it?',
            body: [
                'Dijkstra’s algorithm is greedy: at every step it takes the best option in front of it and never looks back. Greed is usually risky, but here it is safe, because adding one more edge to a path can only make it longer, never shorter.',
                'That only holds if no weight is negative. A negative edge could make a path cheaper after a node had already been declared final, and the answer would be wrong. That is why this editor only accepts weights greater than 0. For negative weights there are other algorithms, such as Bellman–Ford.',
                'And how fast is it? With a priority queue, the work grows roughly with the number of edges times the logarithm of the number of nodes. That is what lets a route planner handle millions of junctions in a fraction of a second.'
            ],
            task: 'Answer the three questions below.',
            hint: 'Each wrong answer comes with an explanation. Read it, then try again.',
            success: 'You know what Dijkstra’s algorithm does, how it does it and when you can trust it. The editor is all yours now.'
        },
        {
            title: 'Free mode',
            body: [
                'Everything is unlocked. Build any graph you like, choose a start and a goal, and run the search all at once or one step at a time.',
                'Some ideas to try: build two different routes with the same cost, make a goal that cannot be reached, or load a random graph and predict the path before you run it.',
                'If you are curious about what happens inside the machine, open the C++ panel below the canvas.'
            ],
            task: '',
            hint: '',
            success: ''
        }
    ],
    guess: {
        title: 'Your route',
        empty: 'Click {start} to begin.',
        route: 'Your route: {route}',
        cost: 'Cost so far: {cost}',
        check: 'Check my route',
        back: 'Remove the last node',
        reset: 'Start again',
        mustStart: 'Your route has to begin at {start}.',
        noEdge: 'There is no edge from {from} to {to}. Choose a node connected to {from}.',
        repeated: '{node} is already on your route. A shortest path never visits a node twice.',
        incomplete: 'Your route has to end at {end}. Keep going.',
        perfect: 'Perfect. Your route costs {cost}, the lowest possible.',
        worse: 'Your route costs {cost}, but there is one that costs {best}. Look for an edge you have not tried and check again.'
    },
    predict: {
        prompt: 'Which node does Dijkstra finish next? Click it on the canvas.',
        correct: 'Right: {node} has the smallest distance on the waiting list, {distance}. It is final now.',
        wrong: 'Not yet. {picked} has distance {pickedDistance}, but {expected} has {expectedDistance}. Dijkstra always finishes the closest node first.',
        notWaiting: '{node} is not on the waiting list: no edge has reached it yet, so its distance is still ∞.',
        alreadyFinal: '{node} is already final. Pick a node that is still waiting.',
        roundTitle: 'What happened after finishing {node}',
        roundStart: 'Finishing {node} with distance {distance}.',
        noEdges: '{node} has no edges to check.',
        improve: 'To {to}: {base} + {weight} = {total}, better than {old}. Updated.',
        keep: 'To {to}: {base} + {weight} = {total}, not better than {old}. Unchanged.',
        done: '{end} is final with distance {distance}. The highlighted edges are the shortest path.',
        restart: 'Run it again'
    },
    quiz: {
        questions: [
            {
                question: 'If every edge weighed exactly 1, which simpler algorithm would give the same answer?',
                options: ['Breadth-first search (BFS)', 'Sorting the nodes alphabetically', 'Always taking the heaviest edge'],
                answer: 0,
                explanation: 'With equal weights, the cheapest path is simply the one with the fewest edges, and breadth-first search finds it by exploring level by level, without a priority queue.'
            },
            {
                question: 'Once Dijkstra marks a node as final, can its distance still change?',
                options: ['Yes, if a cheaper edge turns up later', 'No, never', 'Only in directed graphs'],
                answer: 1,
                explanation: 'Every node still waiting is at least as far away, and weights are never negative, so no detour through them can come back cheaper.'
            },
            {
                question: 'Why does this editor reject a weight of −2?',
                options: [
                    'Computers cannot store negative numbers',
                    'Negative weights only work in undirected graphs',
                    'A negative edge could make a final node cheaper, so the answer could be wrong'
                ],
                answer: 2,
                explanation: 'Dijkstra relies on paths only getting longer as they grow. A negative edge breaks that promise, so a node declared final might not really be final.'
            }
        ],
        correct: 'Correct.',
        wrong: 'Not quite.',
        tryAgain: 'Try again',
        score: '{count} of {total} answered'
    },
    advanced: {
        toggle: 'Look inside the C++ (advanced)',
        hide: 'Hide the C++',
        title: 'Inside the C++ engine',
        intro: 'This tool runs Dijkstra’s algorithm written in C++ and compiled to WebAssembly: {size} KB, with no libraries. Below is the real search loop. While a search runs, the line being executed is highlighted, and the heap shows the waiting list exactly as it sits in memory.',
        codeLabel: 'The search loop, from engine/dijkstra.hpp',
        heapTitle: 'The heap, in memory order',
        heapNote: 'The waiting list is a 4-ary heap stored in one array. Slot 0 holds the closest node, and the children of slot i live in slots 4i + 1 to 4i + 4. Each group of four children fills exactly one 64-byte cache line.',
        heapEmpty: 'The heap is empty.',
        slot: 'Slot {index}',
        practiceTitle: 'Practice (optional)',
        practiceIntro: 'Click the line of code that answers each question.',
        practiceQuestions: [
            {
                question: 'Which line takes the closest unfinished node out of the waiting list?',
                explanation: 'heap.pop removes the node with the smallest distance. The loop keeps going while the heap still has nodes waiting.'
            },
            {
                question: 'Which line ignores an edge because it does not improve the distance?',
                explanation: 'If the candidate distance is not smaller than the known one, the algorithm records it and continues with the next edge.'
            },
            {
                question: 'Which line stores a better distance for a node?',
                explanation: 'When a route is cheaper, the new distance is written into the distance table, and the node is pushed or moved up in the heap.'
            },
            {
                question: 'Which line stops the search as soon as the goal is final?',
                explanation: 'Once the goal leaves the heap its distance is final, so there is no need to explore the rest of the graph.'
            }
        ],
        right: 'Exactly.',
        wrongLine: 'Not that line. Read the question again and look for the operation it describes.',
        nextQuestion: 'Next question',
        practiceDone: 'You can read the engine’s search loop. That is the whole algorithm: around twenty lines of C++.'
    }
};
