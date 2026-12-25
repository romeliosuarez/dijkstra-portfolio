import { edgeGeometry, labelPosition, labelSpots, NODE_RADIUS, placePlate } from './geometry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MIN_SCALE = 0.2;
const MAX_SCALE = 4;
const FIT_MAX_SCALE = 1.4;
const FIT_WORLD_MARGIN = { x: 36, y: 48 };
const FIT_SCREEN_MARGIN = { x: 16, y: 36 };
const KEYBOARD_MOVE = 10;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const create = (name, className, parent) => {
    const element = document.createElementNS(SVG_NS, name);
    element.setAttribute('class', className);
    parent?.append(element);
    return element;
};

const setAll = (element, attributes) =>
    Object.entries(attributes).forEach(([name, value]) => {
        const next = String(value);
        if (element.getAttribute(name) !== next) element.setAttribute(name, next);
    });

const setText = (element, text) => {
    if (element.textContent !== text) element.textContent = text;
};

export default class GraphCanvas {
    #svg;
    #labels;
    #flashing = new Map();
    #container;
    #handlers;
    #world;
    #dots;
    #edgeLayer;
    #nodeLayer;
    #preview;
    #edges = new Map();
    #nodes = new Map();
    #state = { nodes: [], edges: [], directed: true };
    #view = { x: 0, y: 0, scale: 1 };
    #viewTouched = false;
    #pointers = new Map();
    #bounds = null;
    #gesture = null;
    #focusedNode = null;
    #tool = 'select';

    constructor(svg, container, handlers, labels) {
        this.#labels = labels;
        this.#svg = svg;
        this.#container = container;
        this.#handlers = handlers;
        const pattern = create('pattern', 'dot-pattern', create('defs', 'defs', svg));
        setAll(pattern, { id: 'dv-dots', width: 28, height: 28, patternUnits: 'userSpaceOnUse' });
        setAll(create('circle', 'dots', pattern), { cx: 1.5, cy: 1.5, r: 1.25 });
        this.#dots = pattern;
        setAll(create('rect', 'dot-field', svg), { width: '100%', height: '100%', fill: 'url(#dv-dots)' });
        this.#world = create('g', 'world', svg);
        this.#edgeLayer = create('g', 'edges', this.#world);
        this.#preview = create('line', 'edge-preview', this.#world);
        this.#nodeLayer = create('g', 'nodes', this.#world);
        this.#listen();
    }

    set tool(tool) {
        this.#tool = tool;
        this.#container.dataset.tool = tool;
    }

    render(state, look) {
        this.#state = state;
        const positions = new Map(state.nodes.map(node => [node.id, node]));
        const ids = new Set(state.edges.map(edge => edge.id));

        this.#sync(this.#edges, state.edges, edge => this.#createEdge(edge));
        this.#sync(this.#nodes, state.nodes, node => this.#createNode(node));

        this.#placeEdges(state, positions, ids);
        state.edges.forEach(edge => this.#updateEdge(this.#edges.get(edge.id), edge, look));

        if (!positions.has(this.#focusedNode)) this.#focusedNode = state.nodes[0]?.id ?? null;
        const neighbours = new Map(state.nodes.map(node => [node.id, []]));
        state.edges.forEach(({ from, to }) => {
            neighbours.get(from).push(positions.get(to));
            neighbours.get(to).push(positions.get(from));
        });
        state.nodes.forEach(node => this.#updateNode(this.#nodes.get(node.id), node, look, neighbours.get(node.id)));
    }

    fit() {
        const { width, height } = this.#svg.getBoundingClientRect();
        const { nodes } = this.#state;
        this.#viewTouched = false;
        if (!width || !height) return;
        if (nodes.length === 0) {
            this.#setView({ x: 0, y: 0, scale: 1 });
            return;
        }

        const xs = nodes.map(node => node.x);
        const ys = nodes.map(node => node.y);
        const left = Math.min(...xs);
        const top = Math.min(...ys);
        const spanX = Math.max(...xs) - left;
        const spanY = Math.max(...ys) - top;
        const scale = Math.max(
            MIN_SCALE,
            Math.min(
                FIT_MAX_SCALE,
                (width - FIT_SCREEN_MARGIN.x * 2) / (spanX + FIT_WORLD_MARGIN.x * 2),
                (height - FIT_SCREEN_MARGIN.y * 2) / (spanY + FIT_WORLD_MARGIN.y * 2)
            )
        );
        this.#setView({
            scale,
            x: width / 2 - (left + spanX / 2) * scale,
            y: height / 2 - (top + spanY / 2) * scale
        });
    }

    zoom(factor) {
        const { width, height } = this.#svg.getBoundingClientRect();
        this.#zoomAt({ x: width / 2, y: height / 2 }, factor);
    }

    centerPoint() {
        const { width, height } = this.#svg.getBoundingClientRect();
        return this.#toWorld({ x: width / 2, y: height / 2 });
    }

    screenPosition(selection) {
        if (selection.type === 'node') {
            const node = this.#state.nodes.find(({ id }) => id === selection.id);
            return { ...this.#toScreen(node), gap: NODE_RADIUS * this.#view.scale };
        }
        const { plateBox } = this.#edges.get(selection.id);
        return { ...this.#toScreen(plateBox), gap: 14 * this.#view.scale };
    }

    flash(id, className) {
        const group = this.#nodes.get(id)?.group;
        if (!group) return;
        clearTimeout(this.#flashing.get(id)?.timer);
        group.classList.remove(className);
        group.getBoundingClientRect();
        group.classList.add(className);
        const timer = setTimeout(() => {
            this.#flashing.delete(id);
            group.classList.remove(className);
        }, 700);
        this.#flashing.set(id, { className, timer });
    }

    focusNode(id) {
        this.#focusedNode = id;
        this.#nodes.forEach((parts, nodeId) => parts.group.setAttribute('tabindex', nodeId === id ? '0' : '-1'));
        this.#nodes.get(id)?.group.focus({ preventScroll: true });
    }

    #sync(known, items, build) {
        const wanted = new Set(items.map(item => item.id));
        known.forEach((parts, id) => {
            if (wanted.has(id)) return;
            parts.group.remove();
            known.delete(id);
        });
        items.forEach(item => {
            if (!known.has(item.id)) known.set(item.id, build(item));
        });
    }

    #placeEdges(state, positions, ids) {
        const moved = [];
        const occupied = state.nodes.map(({ x, y }) => ({ x, y, halfWidth: NODE_RADIUS, halfHeight: NODE_RADIUS }));
        state.edges.forEach(edge => {
            const parts = this.#edges.get(edge.id);
            const curved = state.directed && ids.has(`${edge.to}-${edge.from}`);
            const inputs = [edge, positions.get(edge.from), positions.get(edge.to), state.directed, curved];
            if (parts.inputs?.every((input, i) => input === inputs[i])) {
                occupied.push(parts.plateBox);
                return;
            }
            parts.inputs = inputs;
            moved.push({ parts, edge, geometry: edgeGeometry(...inputs.slice(1)) });
        });

        moved.forEach(({ parts, edge, geometry }) => {
            const label = this.#labels.number(edge.weight);
            const plate = placePlate(geometry.pointAt, label, occupied);
            occupied.push(plate);
            parts.plateBox = plate;
            [parts.hit, parts.line, parts.trace].forEach(path => setAll(path, { d: geometry.line }));
            setAll(parts.arrow, { d: geometry.arrow });
            setAll(parts.plate, {
                x: plate.x - plate.halfWidth,
                y: plate.y - plate.halfHeight,
                width: plate.halfWidth * 2,
                height: plate.halfHeight * 2
            });
            setAll(parts.weight, { x: plate.x, y: plate.y });
            setText(parts.weight, label);
        });
    }

    #createEdge(edge) {
        const group = create('g', 'edge', this.#edgeLayer);
        group.dataset.edge = edge.id;
        const parts = {
            group,
            hit: create('path', 'edge-hit', group),
            line: create('path', 'edge-line', group),
            trace: create('path', 'edge-trace', group),
            arrow: create('path', 'edge-arrow', group),
            plate: create('rect', 'edge-plate', group),
            weight: create('text', 'edge-weight', group),
            inputs: null,
            plateBox: null
        };
        parts.trace.setAttribute('pathLength', '1');
        parts.plate.setAttribute('rx', '6');
        return parts;
    }

    #updateEdge(parts, edge, look) {
        const state = look.edges.get(edge.id) ?? { name: look.idleEdge };
        const selected = look.selection?.type === 'edge' && look.selection.id === edge.id;
        const relation = look.selection?.type === 'node' && !look.distances ? relationTo(look.selection.id, edge) : '';

        setAll(parts.group, {
            class: ['edge', `is-${state.name}`, relation, selected && 'is-selected'].filter(Boolean).join(' ')
        });
        if (state.order !== undefined) parts.group.style.setProperty('--order', state.order);
        parts.trace.classList.toggle('is-backwards', Boolean(state.backwards));
    }

    #createNode(node) {
        const group = create('g', 'node', this.#nodeLayer);
        group.dataset.node = node.id;
        setAll(group, { role: 'button', tabindex: '-1' });
        const parts = {
            group,
            hit: create('circle', 'node-hit', group),
            ring: create('circle', 'node-ring', group),
            shape: create('circle', 'node-shape', group),
            label: create('text', 'node-label', group),
            distance: create('text', 'node-distance', group),
            role: create('text', 'node-role', group)
        };
        parts.hit.setAttribute('r', NODE_RADIUS + 6);
        parts.ring.setAttribute('r', NODE_RADIUS + 5);
        parts.shape.setAttribute('r', NODE_RADIUS);
        parts.label.textContent = this.#labels.name(node.id);
        return parts;
    }

    #updateNode(parts, node, look, neighbours) {
        const name = look.nodes.get(node.id) ?? look.idleNode;
        const selected = look.selection?.type === 'node' && look.selection.id === node.id;
        const showRoles = look.roles !== false;
        const role = !showRoles ? '' : node.id === this.#state.start ? this.#labels.start : node.id === this.#state.end ? this.#labels.end : '';
        const distance = look.distances ? this.#labels.number(look.distances.get(node.id) ?? Infinity) : '';
        const classes = ['node', `is-${name}`, selected && 'is-selected', look.source === node.id && 'is-source', this.#flashing.get(node.id)?.className];

        setAll(parts.group, {
            class: classes.filter(Boolean).join(' '),
            transform: `translate(${node.x} ${node.y})`,
            tabindex: node.id === this.#focusedNode ? '0' : '-1',
            'aria-pressed': String(selected),
            'aria-label': this.#labels.describe(node.id, role, distance)
        });
        const spots = labelSpots(node, neighbours, role !== '');
        setAll(parts.distance, labelPosition(spots.distance, distance));
        setAll(parts.role, labelPosition(spots.role, role));
        setText(parts.distance, distance);
        setText(parts.role, role);
    }

    #listen() {
        const svg = this.#svg;
        svg.addEventListener('pointerdown', event => this.#onPointerDown(event));
        svg.addEventListener('pointermove', event => this.#onPointerMove(event));
        svg.addEventListener('pointerup', event => this.#onPointerUp(event));
        svg.addEventListener('pointercancel', event => this.#cancelPointer(event));
        svg.addEventListener('touchstart', event => {
            if (event.cancelable && (event.touches.length > 1 || nodeIdOf(event.target) !== null)) event.preventDefault();
        }, { passive: false });
        svg.addEventListener('wheel', event => this.#onWheel(event), { passive: false });
        svg.addEventListener('keydown', event => this.#onKeyDown(event));
        svg.addEventListener('focusin', event => {
            const id = nodeIdOf(event.target);
            if (id !== null) this.#focusedNode = id;
        });
        new ResizeObserver(() => {
            if (this.#viewTouched) this.#handlers.onViewChange();
            else this.fit();
        }).observe(this.#container);
    }

    #onPointerDown(event) {
        if (event.button !== 0) return;
        this.#bounds = this.#svg.getBoundingClientRect();
        const point = this.#localPoint(event);
        this.#pointers.set(event.pointerId, point);
        this.#svg.setPointerCapture(event.pointerId);

        if (this.#pointers.size === 2) {
            this.#abortGesture();
            this.#gesture = { kind: 'pinch', ...this.#pinchState() };
            return;
        }
        if (this.#pointers.size > 2) return;

        const node = nodeIdOf(event.target);
        const edge = event.target.closest('[data-edge]')?.dataset.edge ?? null;
        this.#gesture = {
            kind: 'press',
            node,
            edge,
            origin: point,
            view: { ...this.#view },
            before: this.#state,
            slop: event.pointerType === 'touch' ? 10 : 4
        };
    }

    #onPointerMove(event) {
        const gesture = this.#gesture;
        if (!gesture || !this.#pointers.has(event.pointerId)) return;
        const point = this.#localPoint(event);
        this.#pointers.set(event.pointerId, point);

        if (gesture.kind === 'pinch') {
            this.#updatePinch(gesture);
            return;
        }

        const dx = point.x - gesture.origin.x;
        const dy = point.y - gesture.origin.y;
        if (gesture.kind === 'press') {
            if (Math.hypot(dx, dy) < gesture.slop) return;
            gesture.kind = this.#dragKind(gesture);
            this.#container.dataset.gesture = gesture.kind;
        }

        if (gesture.kind === 'pan') {
            this.#viewTouched = true;
            this.#setView({ ...gesture.view, x: gesture.view.x + dx, y: gesture.view.y + dy });
        } else if (gesture.kind === 'move') {
            const start = gesture.before.nodes.find(({ id }) => id === gesture.node);
            const { scale } = this.#view;
            this.#handlers.onMove(gesture.node, Math.round(start.x + dx / scale), Math.round(start.y + dy / scale));
        } else if (gesture.kind === 'connect') {
            this.#drawPreview(gesture.node, this.#toWorld(point));
        }
    }

    #onPointerUp(event) {
        this.#onPointerMove(event);
        const gesture = this.#gesture;
        if (!this.#pointers.delete(event.pointerId) || !gesture) return;
        const point = this.#localPoint(event);
        this.#endGesture();

        if (gesture.kind === 'press') {
            if (gesture.node !== null) this.#handlers.onNode(gesture.node);
            else if (gesture.edge) this.#handlers.onEdge(gesture.edge);
            else this.#handlers.onBackground(this.#toWorld(point));
        } else if (gesture.kind === 'move') {
            this.#handlers.onMoveEnd(gesture.before);
        } else if (gesture.kind === 'connect') {
            const target = nodeIdOf(document.elementFromPoint(event.clientX, event.clientY));
            if (target !== null && target !== gesture.node) this.#handlers.onConnect(gesture.node, target);
        }
    }

    #cancelPointer(event) {
        this.#pointers.delete(event.pointerId);
        this.#abortGesture();
    }

    #abortGesture() {
        const gesture = this.#gesture;
        this.#endGesture();
        if (gesture?.kind === 'move') this.#handlers.onMoveEnd(gesture.before);
    }

    #endGesture() {
        this.#gesture = null;
        this.#preview.classList.remove('is-visible');
        delete this.#container.dataset.gesture;
    }

    #dragKind({ node }) {
        if (node === null) return 'pan';
        return this.#tool === 'edge' ? 'connect' : 'move';
    }

    #drawPreview(from, to) {
        const node = this.#state.nodes.find(({ id }) => id === from);
        setAll(this.#preview, { x1: node.x, y1: node.y, x2: to.x, y2: to.y });
        this.#preview.classList.add('is-visible');
    }

    #pinchState() {
        const [a, b] = [...this.#pointers.values()];
        return {
            distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
            center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        };
    }

    #updatePinch(gesture) {
        if (this.#pointers.size < 2) return;
        const { distance, center } = this.#pinchState();
        this.#zoomAt(center, distance / gesture.distance, {
            x: center.x - gesture.center.x,
            y: center.y - gesture.center.y
        });
        Object.assign(gesture, { distance, center });
    }

    #onWheel(event) {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
        const delta = Math.max(-60, Math.min(60, event.deltaY * lines));
        this.#zoomAt(this.#localPoint(event), Math.exp(-delta * 0.004));
    }

    #onKeyDown(event) {
        const id = nodeIdOf(event.target);
        if (id === null || event.ctrlKey || event.metaKey || event.altKey) return;

        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.#handlers.onNode(id);
            return;
        }

        const direction = ARROWS[event.key];
        if (!direction) return;
        event.preventDefault();
        const node = this.#state.nodes.find(candidate => candidate.id === id);
        if (event.shiftKey) {
            const before = this.#state;
            this.#handlers.onMove(id, node.x + direction[0] * KEYBOARD_MOVE, node.y + direction[1] * KEYBOARD_MOVE);
            this.#handlers.onMoveEnd(before);
            return;
        }
        const next = nearestTowards(node, this.#state.nodes, direction);
        if (next) this.focusNode(next.id);
    }

    #zoomAt(point, factor, shift = { x: 0, y: 0 }) {
        const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, this.#view.scale * factor));
        const ratio = scale / this.#view.scale;
        this.#viewTouched = true;
        this.#setView({
            scale,
            x: point.x - (point.x - shift.x - this.#view.x) * ratio,
            y: point.y - (point.y - shift.y - this.#view.y) * ratio
        });
    }

    #setView(view) {
        this.#view = view;
        this.#world.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.scale})`);
        this.#dots.setAttribute('patternTransform', `translate(${view.x} ${view.y}) scale(${view.scale})`);
        this.#handlers.onViewChange();
    }

    #localPoint(event) {
        const { left, top } = this.#pointers.size > 0 ? this.#bounds : this.#svg.getBoundingClientRect();
        return { x: event.clientX - left, y: event.clientY - top };
    }

    #toWorld({ x, y }) {
        const { x: left, y: top, scale } = this.#view;
        return { x: Math.round((x - left) / scale), y: Math.round((y - top) / scale) };
    }

    #toScreen({ x, y }) {
        const { x: left, y: top, scale } = this.#view;
        return { x: x * scale + left, y: y * scale + top };
    }
}

function nodeIdOf(target) {
    const id = target?.closest?.('[data-node]')?.dataset.node;
    return id === undefined ? null : Number(id);
}

function relationTo(nodeId, edge) {
    if (edge.from === nodeId) return 'is-outgoing';
    if (edge.to === nodeId) return 'is-incoming';
    return '';
}

function nearestTowards(origin, nodes, [dx, dy]) {
    let best = null;
    let bestScore = Infinity;
    nodes.forEach(node => {
        const x = node.x - origin.x;
        const y = node.y - origin.y;
        const forward = x * dx + y * dy;
        if (node.id === origin.id || forward <= 0) return;
        const score = forward + Math.abs(x * dy - y * dx) * 2;
        if (score < bestScore) {
            best = node;
            bestScore = score;
        }
    });
    return best;
}
