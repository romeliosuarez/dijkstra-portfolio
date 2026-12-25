import { describe, expect, it } from 'vitest';
import { compileEngine, createEngine, createGraphSearch } from '../../component/client/engine.js';
import { guessGraph, predictGraph } from '../../component/client/graphs.js';

function seededRandom(seed) {
    let value = seed;
    return () => {
        value = (value * 1664525 + 1013904223) % 4294967296;
        return value / 4294967296;
    };
}

function bellmanFord(nodeCount, edges, directed, start) {
    const distance = Array(nodeCount).fill(Infinity);
    distance[start] = 0;
    for (let pass = 0; pass < nodeCount; pass++) {
        edges.forEach(({ from, to, weight }) => {
            distance[to] = Math.min(distance[to], distance[from] + weight);
            if (!directed) distance[from] = Math.min(distance[from], distance[to] + weight);
        });
    }
    return distance;
}

describe('the C++ engine', () => {
    it('imports nothing', async () => {
        expect(WebAssembly.Module.imports(await compileEngine())).toEqual([]);
    });

    it('agrees with Bellman-Ford on random graphs', async () => {
        const engine = await createEngine();
        const random = seededRandom(26);
        for (let round = 0; round < 120; round++) {
            const nodeCount = 2 + Math.floor(random() * 25);
            const directed = round % 2 === 0;
            const edges = Array.from({ length: Math.floor(random() * nodeCount * 3) }, () => ({
                from: Math.floor(random() * nodeCount),
                to: Math.floor(random() * nodeCount),
                weight: 1 + Math.floor(random() * 30)
            }));
            expect(engine.load({ nodeCount, edges, directed })).toBe('ok');
            const expected = bellmanFord(nodeCount, edges, directed, 0);
            for (let end = 0; end < nodeCount; end++) {
                const result = engine.trace(0, end);
                if (expected[end] === Infinity) expect(result.status).toBe('unreachable');
                else expect(result.distance).toBe(expected[end]);
            }
        }
    });
});

describe('the lesson maps', () => {
    it('lesson 5 has a shortest path of 10 reachable in two different ways', async () => {
        const search = await createGraphSearch();
        expect(search(guessGraph()).distance).toBe(10);
    });

    it('lesson 6 never asks the learner to break a tie', async () => {
        const search = await createGraphSearch();
        const result = search(predictGraph());
        const settled = result.steps.filter(step => step.kind === 'settle');
        settled.slice(1).forEach((step, i) => {
            const before = result.steps[result.steps.indexOf(step) - 1];
            const waiting = before.heap.filter(node => !settled.slice(0, i + 1).some(done => done.to === node));
            const distances = waiting.map(node => {
                const improvements = result.steps.slice(0, result.steps.indexOf(step)).filter(s => s.kind === 'improve' && s.to === node);
                return improvements.at(-1).distance;
            });
            expect(distances.filter(distance => distance === step.distance)).toHaveLength(1);
        });
        expect(result.path).toEqual([1, 3, 2, 4, 6]);
        expect(result.distance).toBe(11);
    });
});
