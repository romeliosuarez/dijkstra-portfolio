import { beforeEach, describe, expect, it } from 'vitest';
import GraphStore, { GraphError, isConnected, MAX_NODES } from '../../component/client/store.js';
import { decodeGraph, encodeGraph, guessGraph, predictGraph, randomGraph } from '../../component/client/graphs.js';
import { createText, letter } from '../../component/client/text.js';

let store;

beforeEach(() => {
    store = new GraphStore();
    [0, 1, 2].forEach(x => store.addNode({ x, y: 0 }));
});

describe('the graph store', () => {
    it('names nodes with letters and reuses free ones', () => {
        expect(store.state.nodes.map(node => letter(node.id))).toEqual(['A', 'B', 'C']);
        store.removeNode(2);
        expect(letter(store.addNode({ x: 0, y: 0 }).id)).toBe('B');
    });

    it('stops at the last letter', () => {
        while (store.nextNodeId()) store.addNode({ x: 0, y: 0 });
        expect(store.state.nodes).toHaveLength(MAX_NODES);
        expect(() => store.addNode({ x: 0, y: 0 })).toThrow(GraphError);
    });

    it('reports errors as codes the interface can translate', () => {
        const codeOf = action => {
            try {
                action();
            } catch (error) {
                return error.code;
            }
            return null;
        };
        expect(codeOf(() => store.addEdge(1, 1))).toBe('sameNode');
        expect(codeOf(() => store.addEdge(1, 2, 0))).toBe('weight');
        store.addEdge(1, 2, 3);
        expect(codeOf(() => store.addEdge(2, 1, 3))).toBe('edgeExists');
    });

    it('starts undirected and merges opposite edges when switching back', () => {
        expect(store.state.directed).toBe(false);
        store.setDirected(true);
        store.addEdge(1, 2, 5);
        store.addEdge(2, 1, 2);
        expect(store.setDirected(false)).toBe(1);
        expect(store.state.edges).toEqual([{ id: '2-1', from: 2, to: 1, weight: 2 }]);
    });

    it('knows when a graph is connected', () => {
        expect(isConnected(store.state)).toBe(false);
        store.addEdge(1, 2);
        store.addEdge(3, 2);
        expect(isConnected(store.state)).toBe(true);
    });

    it('undoes a whole drag in one step', () => {
        const before = store.state;
        for (let x = 1; x <= 10; x++) store.moveNode(1, x, 0);
        store.recordMoveFrom(before);
        store.undo();
        expect(store.node(1).x).toBe(0);
    });
});

describe('saved graphs', () => {
    it.each([['guess', guessGraph()], ['predict', predictGraph()], ['random', randomGraph(true)]])('round trip the %s graph', (_, graph) => {
        expect(decodeGraph(encodeGraph(graph))).toEqual(graph);
    });

    it('round trips coordinates that round to zero from below', () => {
        const graph = randomGraph(true, () => 0.499);
        expect(decodeGraph(encodeGraph(graph))).toEqual(graph);
    });

    it.each(['', 'x!!!', 'd!1_0_0~1_5_5!!0_0', 'd!1_0_0~2_0_0!1_2_-1!0_0', 'u!1_0_0~2_0_0!1_2_5~2_1_5!0_0'])('rejects %j', text => {
        expect(decodeGraph(text)).toBeNull();
    });
});

describe('text helpers', () => {
    it('fills placeholders, plurals and numbers per language', () => {
        const english = createText({}, 'en');
        const spanish = createText({}, 'es');
        expect(english.fill('{a} to {b}', { a: 'A', b: 'B' })).toBe('A to B');
        expect(english.plural({ one: '{count} node', other: '{count} nodes' }, 1)).toBe('1 node');
        expect(spanish.plural({ one: '{count} nodo', other: '{count} nodos' }, 3)).toBe('3 nodos');
        expect(spanish.number(0.5)).toBe('0,5');
        expect(english.number(Infinity)).toBe('∞');
    });
});
