import { byId } from './dom.js';

const STEP_MILLISECONDS = 1200;

export function createPlayer({ onFrame, labels }) {
    const panel = byId('player');
    const range = byId('player-range');
    const toggle = byId('player-toggle');
    const text = byId('player-text');
    let index = 0;
    let last = 0;
    let timer = null;

    const playing = () => timer !== null;

    const draw = () => {
        range.value = index;
        byId('player-count').textContent = `${index} / ${last}`;
        byId('player-first').disabled = index === 0;
        byId('player-previous').disabled = index === 0;
        byId('player-next').disabled = index === last;
        byId('player-last').disabled = index === last;
        toggle.dataset.playing = playing();
        const label = playing() ? labels.pause : labels.play;
        toggle.title = label;
        toggle.setAttribute('aria-label', label);
        text.setAttribute('aria-live', playing() ? 'off' : 'polite');
        const description = onFrame(index);
        text.textContent = description;
        range.setAttribute('aria-valuetext', description);
    };

    const pause = () => {
        clearTimeout(timer);
        timer = null;
    };

    const goTo = next => {
        pause();
        index = Math.max(0, Math.min(last, next));
        draw();
    };

    const schedule = () => {
        timer = setTimeout(() => {
            index += 1;
            if (index >= last) pause();
            else schedule();
            draw();
        }, STEP_MILLISECONDS / Number(byId('player-speed').value));
    };

    byId('player-first').addEventListener('click', () => goTo(0));
    byId('player-previous').addEventListener('click', () => goTo(index - 1));
    byId('player-next').addEventListener('click', () => goTo(index + 1));
    byId('player-last').addEventListener('click', () => goTo(last));
    range.addEventListener('input', () => goTo(Number(range.value)));
    toggle.addEventListener('click', () => {
        if (playing()) {
            pause();
            draw();
            return;
        }
        if (index >= last) index = 0;
        schedule();
        draw();
    });

    return {
        load(frameCount, { autoplay = false } = {}) {
            pause();
            last = frameCount;
            range.max = frameCount;
            panel.hidden = false;
            index = autoplay ? 0 : last;
            if (autoplay) schedule();
            draw();
        },
        close() {
            pause();
            panel.hidden = true;
        }
    };
}
