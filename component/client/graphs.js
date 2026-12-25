import { edgeIdOf, MAX_NODES } from './store.js';

const withIds = edges => edges.map(([from, to, weight]) => ({ id: edgeIdOf(from, to), from, to, weight }));

export function guessGraph() {
    return {
        directed: false,
        nodes: [
            { id: 1, x: 0, y: 130 },
            { id: 2, x: 190, y: 0 },
            { id: 3, x: 180, y: 190 },
            { id: 4, x: 380, y: 70 },
            { id: 5, x: 90, y: 340 },
            { id: 6, x: 370, y: 330 }
        ],
        edges: withIds([
            [1, 2, 4],
            [1, 3, 2],
            [2, 3, 1],
            [2, 4, 5],
            [3, 4, 8],
            [3, 5, 10],
            [4, 6, 2],
            [5, 6, 3],
            [1, 5, 7]
        ]),
        start: 1,
        end: 6
    };
}

export function predictGraph() {
    return {
        directed: false,
        nodes: [
            { id: 1, x: 0, y: 160 },
            { id: 2, x: 200, y: 0 },
            { id: 3, x: 170, y: 260 },
            { id: 4, x: 420, y: 60 },
            { id: 5, x: 400, y: 300 },
            { id: 6, x: 600, y: 170 }
        ],
        edges: withIds([
            [1, 2, 4],
            [1, 3, 1],
            [3, 2, 2],
            [2, 4, 5],
            [3, 4, 8],
            [3, 5, 9],
            [4, 6, 3],
            [5, 6, 2],
            [4, 5, 3]
        ]),
        start: 1,
        end: 6
    };
}

export const sampleGraph = guessGraph;

/** Un mapa aleatorio de 15 nodos. El `+ 0` evita coordenadas `-0`, que no sobreviven al guardarse. */
export function randomGraph(directed, random = Math.random) {
    const columns = 5;
    const rows = 3;
    const nodes = [];
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
            nodes.push({
                id: nodes.length + 1,
                x: Math.round(column * 150 + (random() - 0.5) * 60) + 0,
                y: Math.round(row * 150 + (random() - 0.5) * 60) + 0
            });
        }
    }

    const links = [];
    const link = (a, b) => {
        const weight = 1 + Math.floor(random() * 12);
        const forward = !directed || a < b || random() < 0.5;
        links.push(forward ? [a, b, weight] : [b, a, weight]);
    };
    nodes.forEach(({ id }) => {
        const column = (id - 1) % columns;
        const row = Math.floor((id - 1) / columns);
        if (column < columns - 1) link(id, id + 1);
        if (row < rows - 1) link(id, id + columns);
        if (column < columns - 1 && row < rows - 1 && random() < 0.35) link(id, id + columns + 1);
    });

    return { directed, nodes: nodes.slice(0, MAX_NODES), edges: withIds(links), start: 1, end: nodes.length };
}

export function encodeGraph({ directed, nodes, edges, start, end }) {
    return [
        directed ? 'd' : 'u',
        nodes.map(node => [node.id, Math.round(node.x), Math.round(node.y)].join('_')).join('~'),
        edges.map(edge => [edge.from, edge.to, edge.weight].join('_')).join('~'),
        `${start ?? 0}_${end ?? 0}`
    ].join('!');
}

export function decodeGraph(text) {
    const parts = String(text ?? '').split('!');
    if (parts.length !== 4 || !['d', 'u'].includes(parts[0])) return null;
    const rows = part => (part ? part.split('~').map(row => row.split('_').map(value => (value === '' ? NaN : Number(value)))) : []);

    const directed = parts[0] === 'd';
    const nodes = rows(parts[1]).map(([id, x, y]) => ({ id, x, y }));
    const ids = new Set(nodes.map(node => node.id));
    const validNodes = nodes.every(({ id, x, y }) => Number.isInteger(id) && id >= 1 && id <= MAX_NODES && Number.isFinite(x) && Number.isFinite(y));
    if (!validNodes || ids.size !== nodes.length) return null;

    const edges = rows(parts[2]).map(([from, to, weight]) => ({ id: edgeIdOf(from, to), from, to, weight }));
    const seen = new Set();
    const validEdges = edges.every(({ id, from, to, weight }) => {
        const repeated = seen.has(id) || (!directed && seen.has(edgeIdOf(to, from)));
        seen.add(id);
        return !repeated && ids.has(from) && ids.has(to) && from !== to && Number.isFinite(weight) && weight > 0;
    });
    if (!validEdges) return null;

    const [start, end] = parts[3].split('_').map(Number);
    return { directed, nodes, edges, start: ids.has(start) ? start : null, end: ids.has(end) ? end : null };
}
