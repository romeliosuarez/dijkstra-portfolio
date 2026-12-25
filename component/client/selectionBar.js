import { byId } from './dom.js';

const EDGE_MARGIN = 8;

export function createSelectionBar({ onStart, onEnd, onWeight, onReverse, onDelete }) {
    const bar = byId('selection-bar');
    const weight = byId('selection-weight');
    const container = byId('canvas');

    byId('set-start').addEventListener('click', onStart);
    byId('set-end').addEventListener('click', onEnd);
    byId('reverse-edge').addEventListener('click', onReverse);
    byId('delete-selection').addEventListener('click', onDelete);
    byId('weight-form').addEventListener('submit', event => {
        event.preventDefault();
        onWeight(weight.valueAsNumber);
    });
    weight.addEventListener('change', () => onWeight(weight.valueAsNumber));

    return {
        show({ type, name, state, edge }) {
            bar.hidden = false;
            byId('selection-name').textContent = name;
            bar.querySelectorAll('[data-for]').forEach(group => {
                group.hidden = group.dataset.for !== type;
            });
            if (type === 'node') {
                byId('set-start').setAttribute('aria-pressed', state.isStart);
                byId('set-end').setAttribute('aria-pressed', state.isEnd);
            } else {
                byId('reverse-edge').hidden = !state.directed;
                weight.value = edge.weight;
            }
        },
        place({ x, y, gap }) {
            const maxX = container.clientWidth - bar.offsetWidth - EDGE_MARGIN;
            const maxY = container.clientHeight - bar.offsetHeight - EDGE_MARGIN;
            const below = y + gap + 28;
            const top = below > maxY ? y - gap - 28 - bar.offsetHeight : below;
            const left = Math.max(EDGE_MARGIN, Math.min(maxX, x - bar.offsetWidth / 2));
            bar.style.transform = `translate(${left}px, ${Math.max(EDGE_MARGIN, Math.min(maxY, top))}px)`;
        },
        hide() {
            bar.hidden = true;
        },
        focusWeight() {
            weight.focus({ preventScroll: true });
            weight.select();
        }
    };
}
