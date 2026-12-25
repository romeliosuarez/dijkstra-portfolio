import { letter } from './text.js';

export const MAX_NODES = 26;
export const DEFAULT_WEIGHT = 1;
const HISTORY_LIMIT = 100;

export class GraphError extends Error {
    constructor(code, vars = {}, { field = null, edgeId = null } = {}) {
        super(code);
        this.name = 'GraphError';
        this.code = code;
        this.vars = vars;
        this.field = field;
        this.edgeId = edgeId;
    }
}

export const edgeIdOf = (from, to) => `${from}-${to}`;

const emptyState = () => ({ directed: false, nodes: [], edges: [], start: null, end: null });

export default class GraphStore {
    #state = emptyState();
    #past = [];
    #future = [];
    #listeners = new Set();

    get state() {
        return this.#state;
    }

    get canUndo() {
        return this.#past.length > 0;
    }

    get canRedo() {
        return this.#future.length > 0;
    }

    subscribe(listener) {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    }

    node(id) {
        return this.#state.nodes.find(node => node.id === id) ?? null;
    }

    edge(id) {
        return this.#state.edges.find(edge => edge.id === id) ?? null;
    }

    edgeBetween(from, to) {
        return this.edge(edgeIdOf(from, to)) ?? (this.#state.directed ? null : this.edge(edgeIdOf(to, from)));
    }

    nextNodeId() {
        const used = new Set(this.#state.nodes.map(node => node.id));
        for (let id = 1; id <= MAX_NODES; id++) {
            if (!used.has(id)) return id;
        }
        return null;
    }

    addNode({ x, y }) {
        const id = this.nextNodeId();
        if (id === null) throw new GraphError('full', { max: MAX_NODES });
        const node = { id, x, y };
        this.#commit({ ...this.#state, nodes: [...this.#state.nodes, node] });
        return node;
    }

    removeNode(id) {
        const { nodes, edges, start, end } = this.#state;
        this.#commit({
            ...this.#state,
            nodes: nodes.filter(node => node.id !== id),
            edges: edges.filter(edge => edge.from !== id && edge.to !== id),
            start: start === id ? null : start,
            end: end === id ? null : end
        });
    }

    moveNode(id, x, y) {
        this.#replace({ ...this.#state, nodes: this.#state.nodes.map(node => (node.id === id ? { ...node, x, y } : node)) });
    }

    recordMoveFrom(previous) {
        if (previous === this.#state) return;
        this.#remember(previous);
        this.#notify();
    }

    addEdge(from, to, weight = DEFAULT_WEIGHT) {
        if (from === to) throw new GraphError('sameNode', {}, { field: 'to' });
        this.#requireWeight(weight);
        const existing = this.edgeBetween(from, to);
        if (existing) throw new GraphError('edgeExists', { edge: this.describeEdge(existing) }, { edgeId: existing.id });

        const edge = { id: edgeIdOf(from, to), from, to, weight };
        this.#commit({ ...this.#state, edges: [...this.#state.edges, edge] });
        return edge;
    }

    setWeight(id, weight) {
        this.#requireWeight(weight);
        if (this.edge(id)?.weight === weight) return;
        this.#commit({ ...this.#state, edges: this.#state.edges.map(edge => (edge.id === id ? { ...edge, weight } : edge)) });
    }

    reverseEdge(id) {
        const current = this.edge(id);
        const reversedId = edgeIdOf(current.to, current.from);
        if (this.edge(reversedId)) throw new GraphError('reverseExists', { edge: this.describeEdge(this.edge(reversedId)) });
        const reversed = { ...current, id: reversedId, from: current.to, to: current.from };
        this.#commit({ ...this.#state, edges: this.#state.edges.map(edge => (edge.id === id ? reversed : edge)) });
        return reversed;
    }

    removeEdge(id) {
        this.#commit({ ...this.#state, edges: this.#state.edges.filter(edge => edge.id !== id) });
    }

    setDirected(directed) {
        if (directed === this.#state.directed) return 0;
        const edges = directed ? this.#state.edges : mergeOpposites(this.#state.edges);
        const merged = this.#state.edges.length - edges.length;
        this.#commit({ ...this.#state, directed, edges });
        return merged;
    }

    setRoute(start, end) {
        if (start === this.#state.start && end === this.#state.end) return;
        this.#replace({ ...this.#state, start, end });
    }

    load(graph) {
        this.#commit({ ...emptyState(), ...graph });
    }

    reset(graph) {
        this.#past = [];
        this.#future = [];
        this.#replace({ ...emptyState(), ...graph });
    }

    clear() {
        this.#commit({ ...emptyState(), directed: this.#state.directed });
    }

    undo() {
        if (!this.canUndo) return;
        this.#future.push(this.#state);
        this.#replace(this.#past.pop());
    }

    redo() {
        if (!this.canRedo) return;
        this.#past.push(this.#state);
        this.#replace(this.#future.pop());
    }

    describeEdge(edge) {
        return `${letter(edge.from)} ${this.#state.directed ? '→' : '—'} ${letter(edge.to)}`;
    }

    #requireWeight(weight) {
        if (!Number.isFinite(weight) || weight <= 0) throw new GraphError('weight', {}, { field: 'weight' });
    }

    #commit(next) {
        this.#remember(this.#state);
        this.#replace(next);
    }

    #remember(state) {
        this.#past.push(state);
        if (this.#past.length > HISTORY_LIMIT) this.#past.shift();
        this.#future = [];
    }

    #replace(next) {
        this.#state = next;
        this.#notify();
    }

    #notify() {
        this.#listeners.forEach(listener => listener(this.#state));
    }
}

function mergeOpposites(edges) {
    const byPair = new Map();
    edges.forEach(edge => {
        const key = edgeIdOf(Math.min(edge.from, edge.to), Math.max(edge.from, edge.to));
        const known = byPair.get(key);
        if (!known || edge.weight < known.weight) byPair.set(key, edge);
    });
    return [...byPair.values()];
}

export function isConnected({ nodes, edges }) {
    if (nodes.length < 2) return false;
    const neighbours = new Map(nodes.map(node => [node.id, []]));
    edges.forEach(({ from, to }) => {
        neighbours.get(from).push(to);
        neighbours.get(to).push(from);
    });
    const seen = new Set([nodes[0].id]);
    const queue = [nodes[0].id];
    while (queue.length > 0) {
        neighbours.get(queue.shift()).forEach(next => {
            if (seen.has(next)) return;
            seen.add(next);
            queue.push(next);
        });
    }
    return seen.size === nodes.length;
}
