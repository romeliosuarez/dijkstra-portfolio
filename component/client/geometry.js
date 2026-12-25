export const NODE_RADIUS = 22;
const ARROW_LENGTH = 11;
const ARROW_HALF_WIDTH = 5.5;
const CURVE_OFFSET = 26;
const PLATE_POSITIONS = [0.5, 0.4, 0.6, 0.32, 0.68];

const unit = (from, to) => {
    const x = to.x - from.x;
    const y = to.y - from.y;
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
};

const along = (point, direction, distance) => ({
    x: point.x + direction.x * distance,
    y: point.y + direction.y * distance
});

const text = point => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`;

export function edgeGeometry(from, to, directed, curved) {
    const direct = unit(from, to);
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const normal = { x: -direct.y, y: direct.x };
    const control = curved ? along(middle, normal, CURVE_OFFSET * 2) : middle;
    const leaving = curved ? unit(from, control) : direct;
    const arriving = curved ? unit(control, to) : direct;

    const start = along(from, leaving, NODE_RADIUS);
    const tip = along(to, arriving, -NODE_RADIUS - (directed ? 2 : 0));
    const end = directed ? along(tip, arriving, -ARROW_LENGTH + 1) : tip;

    return {
        line: curved ? `M${text(start)}Q${text(control)} ${text(end)}` : `M${text(start)}L${text(end)}`,
        arrow: directed ? arrowPath(tip, arriving) : '',
        pointAt: t => ({
            x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * control.x + t ** 2 * to.x,
            y: (1 - t) ** 2 * from.y + 2 * t * (1 - t) * control.y + t ** 2 * to.y
        })
    };
}

export function placePlate(pointAt, label, occupied) {
    const size = { halfWidth: label.length * 4 + 6.5, halfHeight: 11 };
    const candidates = PLATE_POSITIONS.map(t => ({ ...pointAt(t), ...size }));
    return candidates.find(plate => !occupied.some(other => overlaps(plate, other))) ?? candidates[0];
}

const overlaps = (a, b) =>
    Math.abs(a.x - b.x) < a.halfWidth + b.halfWidth + 2 && Math.abs(a.y - b.y) < a.halfHeight + b.halfHeight + 2;

function arrowPath(tip, direction) {
    const base = along(tip, direction, -ARROW_LENGTH);
    const side = { x: -direction.y, y: direction.x };
    return `M${text(tip)}L${text(along(base, side, ARROW_HALF_WIDTH))}L${text(along(base, side, -ARROW_HALF_WIDTH))}Z`;
}

const DIAGONAL = Math.SQRT1_2;
const SPOTS = {
    top: { x: 0, y: -1 },
    bottom: { x: 0, y: 1 },
    right: { x: 1, y: 0 },
    left: { x: -1, y: 0 },
    topRight: { x: DIAGONAL, y: -DIAGONAL },
    topLeft: { x: -DIAGONAL, y: -DIAGONAL },
    bottomRight: { x: DIAGONAL, y: DIAGONAL },
    bottomLeft: { x: -DIAGONAL, y: DIAGONAL }
};
const DISTANCE_ORDER = ['top', 'topRight', 'topLeft', 'right', 'left', 'bottomRight', 'bottomLeft', 'bottom'];
const ROLE_ORDER = ['bottom', 'bottomRight', 'bottomLeft', 'top', 'right', 'left', 'topRight', 'topLeft'];
const CLEAR_ANGLE = Math.PI / 4;

const angleBetween = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y)));

export function labelSpots(node, neighbours, hasRole) {
    const taken = neighbours.map(neighbour => unit(node, neighbour));
    const role = hasRole ? clearestSpot(ROLE_ORDER, taken) : null;
    const distance = clearestSpot(DISTANCE_ORDER, role ? [...taken, role] : taken);
    return { role: role ?? SPOTS.bottom, distance };
}

function clearestSpot(order, taken) {
    let best = SPOTS[order[0]];
    let bestClearance = -1;
    order.forEach(name => {
        const nearest = Math.min(...taken.map(direction => angleBetween(SPOTS[name], direction)), CLEAR_ANGLE);
        if (nearest > bestClearance + 0.01) {
            best = SPOTS[name];
            bestClearance = nearest;
        }
    });
    return best;
}

export function labelPosition(spot, text) {
    const halfWidth = text.length * 4;
    return { x: spot.x * (NODE_RADIUS + 8 + halfWidth), y: spot.y * (NODE_RADIUS + 14) };
}
