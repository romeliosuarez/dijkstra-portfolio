import { WASM_BASE64, WASM_BYTES } from './engine-wasm.js';

const RESULT = { distance: 0, status: 8, pathLength: 12, path: 16, stepCount: 20, steps: 24, bytesUsed: 28, settled: 32 };
const STEP_BYTES = 32;
const EDGE_BYTES = 16;
const NO_NODE = 0xffffffff;
const STATUS = ['found', 'unreachable', 'invalid', 'out-of-memory'];
const BUILD_STATUS = ['ok', 'out-of-memory', 'invalid-node', 'invalid-weight'];
const KINDS = ['settle', 'improve', 'keep'];

export const ENGINE_KILOBYTES = Math.round(WASM_BYTES / 1024);

let compiled = null;

function decodeBase64(text) {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

export function compileEngine() {
    compiled ??= WebAssembly.compile(decodeBase64(WASM_BASE64));
    return compiled;
}

export async function createEngine() {
    const instance = await WebAssembly.instantiate(await compileEngine(), {});
    const api = instance.exports;
    api._initialize();
    api.start_engine();
    const view = () => new DataView(api.memory.buffer);

    function load({ nodeCount, edges, directed }) {
        const address = api.reserve_edges(edges.length);
        const memory = view();
        edges.forEach(({ from, to, weight }, i) => {
            const base = address + i * EDGE_BYTES;
            memory.setUint32(base, from, true);
            memory.setUint32(base + 4, to, true);
            memory.setFloat64(base + 8, weight, true);
        });
        return BUILD_STATUS[api.build_graph(nodeCount, edges.length, directed ? 1 : 0)];
    }

    function readResult(withSteps) {
        const base = api.result();
        const memory = view();
        const u32 = offset => memory.getUint32(base + offset, true);
        const result = {
            status: STATUS[u32(RESULT.status)],
            distance: memory.getFloat64(base + RESULT.distance, true),
            settled: u32(RESULT.settled),
            path: [],
            steps: []
        };
        if (result.status === 'found') result.path = Array.from(new Uint32Array(api.memory.buffer, u32(RESULT.path), u32(RESULT.pathLength)));
        if (withSteps) {
            const address = u32(RESULT.steps);
            result.steps = Array.from({ length: u32(RESULT.stepCount) }, (_, i) => {
                const step = address + i * STEP_BYTES;
                const from = memory.getUint32(step + 16, true);
                const heapAddress = memory.getUint32(step + 24, true);
                return {
                    kind: KINDS[memory.getUint8(step + 30)],
                    distance: memory.getFloat64(step, true),
                    known: memory.getFloat64(step + 8, true),
                    from: from === NO_NODE ? null : from,
                    to: memory.getUint32(step + 20, true),
                    heap: Array.from(new Uint16Array(api.memory.buffer, heapAddress, memory.getUint16(step + 28, true)))
                };
            });
        }
        return result;
    }

    return {
        load,
        trace(start, end) {
            api.trace(start, end);
            return readResult(true);
        },
        microseconds(start, end, budget = 3) {
            const measure = () => {
                const began = performance.now();
                let runs = 0;
                do {
                    for (let i = 0; i < 16; i++) api.solve(start, end, 2);
                    runs += 16;
                } while (performance.now() - began < budget);
                return ((performance.now() - began) * 1000) / runs;
            };
            measure();
            return measure();
        }
    };
}

export async function createGraphSearch() {
    const engine = await createEngine();
    return state => {
        const ids = state.nodes.map(node => node.id).sort((a, b) => a - b);
        const index = new Map(ids.map((id, i) => [id, i]));
        const built = engine.load({
            nodeCount: ids.length,
            directed: state.directed,
            edges: state.edges.map(({ from, to, weight }) => ({ from: index.get(from), to: index.get(to), weight }))
        });
        if (built !== 'ok') throw new Error(`engine rejected the graph: ${built}`);

        const start = index.get(state.start);
        const end = index.get(state.end);
        const result = engine.trace(start, end);
        const toId = node => (node === null ? null : ids[node]);
        return {
            ...result,
            path: result.path.map(toId),
            steps: result.steps.map(step => ({ ...step, from: toId(step.from), to: toId(step.to), heap: step.heap.map(toId) })),
            microseconds: engine.microseconds(start, end)
        };
    };
}
