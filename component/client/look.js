export const IDLE_LOOK = {
    nodes: new Map(),
    edges: new Map(),
    distances: null,
    idleNode: 'default',
    idleEdge: 'default'
};

export function searchLook(frame, state) {
    const edgeId = (from, to) => {
        const id = `${from}-${to}`;
        return state.edges.some(edge => edge.id === id) ? id : `${to}-${from}`;
    };

    const nodes = new Map();
    frame.queue.forEach(({ node }) => nodes.set(node, 'queued'));
    frame.settled.forEach(node => nodes.set(node, 'settled'));

    const edges = new Map();
    frame.parents.forEach((from, to) => {
        if (from) edges.set(edgeId(from, to), { name: 'tree' });
    });

    const { step } = frame;
    if (step?.kind === 'settle') nodes.set(step.to, 'current');
    if (step?.kind === 'improve' || step?.kind === 'keep') {
        nodes.set(step.from, 'current');
        edges.set(edgeId(step.from, step.to), { name: step.kind });
    }

    frame.path.forEach((node, order) => {
        nodes.set(node, 'path');
        if (order === 0) return;
        const from = frame.path[order - 1];
        const id = edgeId(from, node);
        edges.set(id, { name: 'path', order: order - 1, backwards: id !== `${from}-${node}` });
    });

    return { nodes, edges, distances: frame.distances, idleNode: 'unseen', idleEdge: 'dim' };
}
