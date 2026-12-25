export const lastFrameIndex = search => search.steps.length + 1;

export function frameAt(search, start, index) {
    const distances = new Map([[start, 0]]);
    const parents = new Map();
    const settled = new Set();
    const applied = search.steps.slice(0, Math.min(index, search.steps.length));

    applied.forEach(step => {
        if (step.kind === 'settle') settled.add(step.to);
        if (step.kind === 'improve') {
            distances.set(step.to, step.distance);
            parents.set(step.to, step.from);
        }
    });

    const step = applied.at(-1) ?? null;
    const heap = step ? step.heap : index === 0 ? [start] : [];
    const finished = index > search.steps.length;
    return {
        index,
        finished,
        step: finished ? null : step,
        distances,
        parents,
        settled,
        heap,
        queue: heap.map(node => ({ node, distance: distances.get(node) })),
        path: finished ? search.path : []
    };
}

export function narrate(frame, search, { start, end }, text, name) {
    const { narration } = text.strings.search;
    if (frame.finished) {
        return search.status === 'found'
            ? text.fill(narration.done, { start: name(start), end: name(end), distance: text.number(search.distance) })
            : text.fill(narration.unreachable, { start: name(start), end: name(end) });
    }

    const { step } = frame;
    if (!step) return text.fill(narration.start, { start: name(start) });
    if (step.kind === 'settle') return text.fill(narration.settle, { node: name(step.to), distance: text.number(step.distance) });

    const base = frame.distances.get(step.from);
    return text.fill(step.kind === 'improve' ? narration.improve : narration.keep, {
        from: name(step.from),
        to: name(step.to),
        base: text.number(base),
        weight: text.number(step.distance - base),
        total: text.number(step.distance),
        old: text.number(step.known)
    });
}
