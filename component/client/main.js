import GraphStore, { DEFAULT_WEIGHT, GraphError } from './store.js';
import { decodeGraph, encodeGraph, randomGraph, sampleGraph } from './graphs.js';
import { createGraphSearch, ENGINE_KILOBYTES } from './engine.js';
import { frameAt, lastFrameIndex, narrate } from './playback.js';
import GraphCanvas from './canvas.js';
import { IDLE_LOOK, searchLook } from './look.js';
import { byId, element, PREFIX } from './dom.js';
import { createText, letter } from './text.js';
import { createPlayer } from './player.js';
import { createSelectionBar } from './selectionBar.js';
import { LESSONS, PRACTICE_ANSWERS } from './lessons.js';

const STORAGE_KEY = 'dijkstra-lab';
const TOOL_KEYS = { v: 'select', n: 'node', e: 'edge' };
const NOTICE_MILLISECONDS = 5000;

export function mountLab(root) {
    const text = createText(JSON.parse(root.dataset.strings), root.dataset.lang);
    const S = text.strings;
    const name = id => letter(id);
    const store = new GraphStore();
    const lines = [...root.querySelectorAll('.dv-line')];

    const progress = { guessSolved: false, predictSolved: false, quiz: S.quiz.questions.map(() => false) };
    let searcher = null;
    let lessonIndex = 0;
    let unlocked = 0;
    let mode = 'build';
    let tool = 'node';
    let selection = null;
    let edgeSource = null;
    let lastPointer = 'mouse';
    let route = [];
    let predict = null;
    let search = null;
    let searchKey = '';
    let playerFrame = null;
    let practiceIndex = 0;
    let noticeTimer = null;
    let nodeOptionsKey = '';

    const lesson = () => LESSONS[lessonIndex];
    const lessonText = () => S.lessons[lessonIndex];

    const canvas = new GraphCanvas(
        byId('graph-svg'),
        byId('canvas'),
        {
            onNode: activateNode,
            onEdge: id => {
                if (isEditing()) select({ type: 'edge', id });
            },
            onBackground: activateBackground,
            onConnect: connect,
            onMove: (id, x, y) => store.moveNode(id, x, y),
            onMoveEnd: before => store.recordMoveFrom(before),
            onViewChange: placeSelectionBar
        },
        {
            number: text.number,
            name,
            start: S.ui.startMarker,
            end: S.ui.endMarker,
            describe: (id, role, distance) =>
                [text.fill(S.ui.nodeName, { node: name(id) }), role, distance && `${S.search.distance} ${distance}`].filter(Boolean).join(', ')
        }
    );

    const selectionBar = createSelectionBar({
        onStart: () => setRoute(selection.id, store.state.end === selection.id ? null : store.state.end),
        onEnd: () => setRoute(store.state.start === selection.id ? null : store.state.start, selection.id),
        onWeight: changeWeight,
        onReverse: reverseSelection,
        onDelete: deleteSelection
    });

    const player = createPlayer({
        labels: S.search.player,
        onFrame(index) {
            const { state } = store;
            playerFrame = frameAt(search, state.start, index);
            showSearchFrame(playerFrame);
            draw();
            syncAdvanced();
            return narrate(playerFrame, search, state, text, name);
        }
    });

    const isEditing = () => mode === 'build' || mode === 'free';

    function message(code, vars) {
        return text.fill(S.errors[code] ?? code, vars);
    }

    function notify(content, { undoable = false } = {}) {
        clearTimeout(noticeTimer);
        byId('notice-text').textContent = content;
        byId('notice-undo').hidden = !undoable;
        byId('notice').hidden = false;
        noticeTimer = setTimeout(() => (byId('notice').hidden = true), NOTICE_MILLISECONDS);
    }

    function attempt(action) {
        try {
            return action();
        } catch (error) {
            if (!(error instanceof GraphError)) throw error;
            notify(message(error.code, error.vars));
            if (error.edgeId) select({ type: 'edge', id: error.edgeId });
            return null;
        }
    }

    function select(next) {
        selection = next;
        draw();
    }

    function setTool(next) {
        if (!lesson().tools.includes(next)) return;
        tool = next;
        edgeSource = null;
        canvas.tool = next;
        const input = root.querySelector(`[name="${PREFIX}tool"][value="${next}"]`);
        if (input) input.checked = true;
        draw();
    }

    function activateNode(id) {
        if (mode === 'guess') return guessClick(id);
        if (mode === 'predict') return predictClick(id);
        if (!isEditing()) return;

        if (tool === 'edge') {
            if (edgeSource === null || edgeSource === id) {
                edgeSource = edgeSource === id ? null : id;
                draw();
                return;
            }
            connect(edgeSource, id);
            return;
        }
        select(selection?.type === 'node' && selection.id === id ? null : { type: 'node', id });
    }

    function activateBackground(point) {
        if (isEditing() && (tool === 'node' || store.state.nodes.length === 0)) {
            attempt(() => store.addNode(point));
            return;
        }
        edgeSource = null;
        select(null);
    }

    function connect(from, to) {
        if (!isEditing()) return;
        edgeSource = null;
        const edge = attempt(() => store.addEdge(from, to, DEFAULT_WEIGHT));
        if (edge) select({ type: 'edge', id: edge.id });
        draw();
        if (selection?.type === 'edge' && lastPointer !== 'touch') selectionBar.focusWeight();
    }

    function changeWeight(weight) {
        if (selection?.type !== 'edge') return;
        attempt(() => store.setWeight(selection.id, weight));
        draw();
    }

    function reverseSelection() {
        const reversed = attempt(() => store.reverseEdge(selection.id));
        if (reversed) select({ type: 'edge', id: reversed.id });
    }

    function deleteSelection() {
        if (!selection || !isEditing()) return;
        const { type, id } = selection;
        const content =
            type === 'node'
                ? text.fill(S.ui.nodeDeleted, { node: name(id) })
                : text.fill(S.ui.edgeDeleted, { edge: store.describeEdge(store.edge(id)) });
        selection = null;
        if (type === 'node') store.removeNode(id);
        else store.removeEdge(id);
        notify(content, { undoable: true });
    }

    function setRoute(start, end) {
        store.setRoute(start, end);
    }

    function currentLook() {
        if (mode === 'guess') return guessLook();
        if (mode === 'predict' && predict) return predictLook();
        if (mode === 'free' && search && playerFrame) return searchLook(playerFrame, store.state);
        return IDLE_LOOK;
    }

    function draw() {
        const { state } = store;
        const look = currentLook();
        canvas.render(state, { ...look, roles: mode !== 'build', selection: isEditing() ? selection : null, source: edgeSource });
        byId('canvas-hint').textContent = isEditing() && state.nodes.length > 0 ? S.ui.toolHint[tool] ?? '' : '';
        byId('empty-state').hidden = state.nodes.length > 0 || !isEditing();
        byId('summary').textContent = text.fill(S.ui.summary, {
            nodes: text.plural(S.ui.nodes, state.nodes.length),
            edges: text.plural(S.ui.edges, state.edges.length),
            kind: state.directed ? S.ui.kindDirected : S.ui.kindUndirected
        });

        if (!selection || !isEditing()) {
            selectionBar.hide();
            return;
        }
        if (selection.type === 'node') {
            selectionBar.show({
                type: 'node',
                name: text.fill(S.ui.nodeName, { node: name(selection.id) }),
                state: { isStart: state.start === selection.id, isEnd: state.end === selection.id }
            });
            byId('selection-route').hidden = mode !== 'free';
        } else {
            const edge = store.edge(selection.id);
            selectionBar.show({ type: 'edge', name: store.describeEdge(edge), state, edge });
        }
        placeSelectionBar();
    }

    function placeSelectionBar() {
        if (selection && isEditing()) selectionBar.place(canvas.screenPosition(selection));
    }

    function onGraphChange(state) {
        if (selection && !(selection.type === 'node' ? store.node(selection.id) : store.edge(selection.id))) selection = null;
        if (edgeSource !== null && !store.node(edgeSource)) edgeSource = null;
        root.querySelector(`[name="${PREFIX}direction"][value="${state.directed ? 'directed' : 'undirected'}"]`).checked = true;
        byId('undo').disabled = !store.canUndo;
        byId('redo').disabled = !store.canRedo;
        byId('clear').disabled = state.nodes.length === 0;
        if (mode === 'free') syncFreeMode(state);
        draw();
        checkLesson();
        save();
    }

    function edgeFor(from, to) {
        return store.edge(`${from}-${to}`) ?? (store.state.directed ? null : store.edge(`${to}-${from}`));
    }

    function routeCost() {
        return route.slice(1).reduce((total, node, i) => total + edgeFor(route[i], node).weight, 0);
    }

    function guessLook() {
        const nodes = new Map(route.map(node => [node, 'path']));
        const edges = new Map();
        route.slice(1).forEach((node, i) => {
            const edge = edgeFor(route[i], node);
            edges.set(edge.id, { name: 'tree' });
        });
        return { nodes, edges, distances: null, idleNode: 'default', idleEdge: 'default' };
    }

    function guessFeedback(content, tone = 'warn') {
        const feedback = byId('guess-feedback');
        feedback.textContent = content;
        feedback.dataset.tone = tone;
    }

    function renderGuess() {
        const { start } = store.state;
        byId('guess-route').textContent = route.length
            ? text.fill(S.guess.route, { route: route.map(name).join(' → ') })
            : text.fill(S.guess.empty, { start: name(start) });
        byId('guess-cost').textContent = text.fill(S.guess.cost, { cost: text.number(routeCost()) });
        byId('guess-check').disabled = route.length < 2;
        byId('guess-back').disabled = route.length === 0;
    }

    function guessClick(id) {
        const { start } = store.state;
        if (route.length === 0) {
            if (id !== start) return guessFeedback(text.fill(S.guess.mustStart, { start: name(start) }));
            route = [id];
        } else if (route.includes(id)) {
            return guessFeedback(text.fill(S.guess.repeated, { node: name(id) }));
        } else if (!edgeFor(route.at(-1), id)) {
            return guessFeedback(text.fill(S.guess.noEdge, { from: name(route.at(-1)), to: name(id) }));
        } else {
            route.push(id);
        }
        guessFeedback('', 'info');
        renderGuess();
        draw();
    }

    function checkGuess() {
        const { end } = store.state;
        if (route.at(-1) !== end) return guessFeedback(text.fill(S.guess.incomplete, { end: name(end) }));
        if (!searcher) return guessFeedback(message('engine'));
        const best = searcher(store.state).distance;
        const cost = routeCost();
        if (Math.abs(cost - best) < 1e-9) {
            guessFeedback(text.fill(S.guess.perfect, { cost: text.number(cost) }), 'good');
            progress.guessSolved = true;
            checkLesson();
            save();
        } else {
            guessFeedback(text.fill(S.guess.worse, { cost: text.number(cost), best: text.number(best) }));
        }
    }

    function startPredict() {
        if (!searcher) return;
        const result = searcher(store.state);
        const rounds = [];
        result.steps.forEach((step, index) => {
            if (step.kind === 'settle') rounds.push({ settle: step, index, relax: [] });
            else rounds.at(-1).relax.push(step);
        });
        predict = { search: result, rounds, round: 0, frame: null, finished: false };
        applyRound(0);
    }

    function applyRound(index) {
        const { search: result, rounds } = predict;
        const round = rounds[index];
        const { start, end } = store.state;
        predict.round = index;
        predict.finished = round.settle.to === end;
        predict.frame = predict.finished
            ? frameAt(result, start, lastFrameIndex(result))
            : frameAt(result, start, round.index + 1 + round.relax.length);

        const base = round.settle.distance;
        const entries = [text.fill(S.predict.roundStart, { node: name(round.settle.to), distance: text.number(base) })];
        if (!predict.finished) {
            if (round.relax.length === 0) entries.push(text.fill(S.predict.noEdges, { node: name(round.settle.to) }));
            round.relax.forEach(step =>
                entries.push(
                    text.fill(step.kind === 'improve' ? S.predict.improve : S.predict.keep, {
                        to: name(step.to),
                        base: text.number(base),
                        weight: text.number(step.distance - base),
                        total: text.number(step.distance),
                        old: text.number(step.known)
                    })
                )
            );
        }
        byId('predict-log-title').textContent = text.fill(S.predict.roundTitle, { node: name(round.settle.to) });
        byId('predict-log').replaceChildren(...entries.map(entry => element('li', { text: entry })));

        if (predict.finished) {
            byId('predict-prompt').textContent = text.fill(S.predict.done, { end: name(end), distance: text.number(result.distance) });
            progress.predictSolved = true;
            checkLesson();
            save();
        } else {
            byId('predict-prompt').textContent = S.predict.prompt;
        }
        renderWaiting(byId('predict-waiting'), predict.frame);
        draw();
        syncAdvanced();
    }

    function predictClick(id) {
        if (!predict || predict.finished) return;
        const { frame, rounds, round } = predict;
        const expected = rounds[round + 1].settle.to;
        const feedback = byId('predict-feedback');
        const distanceOf = node => text.number(frame.distances.get(node));

        if (frame.settled.has(id)) {
            feedback.textContent = text.fill(S.predict.alreadyFinal, { node: name(id) });
            feedback.dataset.tone = 'warn';
            canvas.flash(id, 'is-wrong');
            return;
        }
        if (!frame.heap.includes(id)) {
            feedback.textContent = text.fill(S.predict.notWaiting, { node: name(id) });
            feedback.dataset.tone = 'warn';
            canvas.flash(id, 'is-wrong');
            return;
        }
        if (id !== expected) {
            feedback.textContent = text.fill(S.predict.wrong, {
                picked: name(id),
                pickedDistance: distanceOf(id),
                expected: name(expected),
                expectedDistance: distanceOf(expected)
            });
            feedback.dataset.tone = 'warn';
            canvas.flash(id, 'is-wrong');
            return;
        }
        feedback.textContent = text.fill(S.predict.correct, { node: name(id), distance: distanceOf(id) });
        feedback.dataset.tone = 'good';
        canvas.flash(id, 'is-right');
        applyRound(round + 1);
    }

    function predictLook() {
        const look = searchLook(predict.frame, store.state);
        if (!predict.finished) {
            const round = predict.rounds[predict.round];
            look.nodes.set(round.settle.to, 'current');
            round.relax.forEach(step => {
                const edge = edgeFor(step.from, step.to);
                if (edge) look.edges.set(edge.id, { name: step.kind });
            });
        }
        return look;
    }

    function renderWaiting(list, frame) {
        const waiting = frame.queue.filter(entry => !frame.settled.has(entry.node)).sort((a, b) => a.distance - b.distance);
        list.replaceChildren(
            ...(waiting.length
                ? waiting.map(entry => element('li', {}, element('b', { text: name(entry.node) }), ` ${text.number(entry.distance)}`))
                : [element('li', { className: 'dv-empty-item', text: S.search.waitingEmpty })])
        );
    }

    function renderQuiz() {
        const container = byId('quiz');
        container.replaceChildren(
            ...S.quiz.questions.map((item, index) => {
                const feedback = element('p', { className: 'dv-feedback', role: 'status' });
                const options = element(
                    'div',
                    { className: 'dv-options' },
                    ...item.options.map((option, choice) => {
                        const button = element('button', { type: 'button', className: 'dv-option', text: option });
                        if (progress.quiz[index] && choice === item.answer) button.dataset.state = 'right';
                        button.addEventListener('click', () => {
                            const right = choice === item.answer;
                            options.querySelectorAll('.dv-option').forEach(other => delete other.dataset.state);
                            button.dataset.state = right ? 'right' : 'wrong';
                            feedback.dataset.tone = right ? 'good' : 'warn';
                            feedback.textContent = `${right ? S.quiz.correct : S.quiz.wrong} ${item.explanation}`;
                            if (right) progress.quiz[index] = true;
                            byId('quiz-score').textContent = quizScore();
                            checkLesson();
                            save();
                        });
                        return button;
                    })
                );
                if (progress.quiz[index]) {
                    feedback.dataset.tone = 'good';
                    feedback.textContent = `${S.quiz.correct} ${item.explanation}`;
                }
                return element('fieldset', { className: 'dv-question' }, element('legend', { text: item.question }), options, feedback);
            }),
            element('p', { className: 'dv-score', id: `${PREFIX}quiz-score`, text: quizScore() })
        );
    }

    const quizScore = () => text.fill(S.quiz.score, { count: progress.quiz.filter(Boolean).length, total: progress.quiz.length });

    function searchKeyOf({ directed, nodes, edges, start, end }) {
        return JSON.stringify([directed, nodes.map(node => node.id), edges, start, end]);
    }

    function syncNodeOptions({ nodes, start, end }) {
        const key = nodes.map(node => node.id).join();
        if (key !== nodeOptionsKey) {
            nodeOptionsKey = key;
            const ids = nodes.map(node => node.id).sort((a, b) => a - b);
            root.querySelectorAll('[data-node-options]').forEach(field =>
                field.replaceChildren(element('option', { value: '', text: '–' }), ...ids.map(id => element('option', { value: id, text: name(id) })))
            );
        }
        byId('route-start').value = start ?? '';
        byId('route-end').value = end ?? '';
    }

    function syncFreeMode(state) {
        syncNodeOptions(state);
        if (search && searchKeyOf(state) !== searchKey) {
            if (state.start !== null && state.end !== null && state.start !== state.end) runSearch();
            else closeSearch();
        }
    }

    function routeError(code) {
        const error = byId('route-error');
        error.textContent = code ? message(code) : '';
    }

    function requestSearch(options = {}) {
        const { start, end, nodes } = store.state;
        if (!searcher) return routeError('engine');
        if (nodes.length < 2) return routeError('needTwo');
        if (start === null) return routeError('chooseStart');
        if (end === null) return routeError('chooseEnd');
        if (start === end) return routeError('differentNodes');
        routeError(null);
        runSearch(options);
    }

    function runSearch({ autoplay = false } = {}) {
        const { state } = store;
        search = searcher(state);
        searchKey = searchKeyOf(state);
        const found = search.status === 'found';
        const distance = byId('result-distance');
        distance.textContent = found
            ? text.fill(S.search.result, { distance: text.number(search.distance) })
            : text.fill(S.search.noPath, { start: name(state.start), end: name(state.end) });
        distance.dataset.tone = found ? 'good' : 'warn';
        byId('result-path').replaceChildren(...search.path.map(node => element('li', { text: name(node) })));
        byId('result-time').textContent = `${text.number(search.microseconds)} µs`;
        byId('result-settled').textContent = text.number(search.settled);
        byId('result-checked').textContent = text.number(search.steps.filter(step => step.kind !== 'settle').length);
        byId('result-empty').hidden = true;
        byId('result').hidden = false;
        player.load(lastFrameIndex(search), { autoplay });
    }

    function closeSearch() {
        search = null;
        playerFrame = null;
        player.close();
        byId('result').hidden = true;
        byId('result-empty').hidden = false;
        draw();
    }

    function showSearchFrame(frame) {
        renderWaiting(byId('search-waiting'), frame);
        const look = searchLook(frame, store.state);
        byId('distance-rows').replaceChildren(
            ...[...store.state.nodes]
                .sort((a, b) => a.id - b.id)
                .map(({ id }) => {
                    const state = look.nodes.get(id) ?? 'unseen';
                    return element(
                        'tr',
                        { 'data-state': state },
                        element('td', { text: name(id) }),
                        element('td', { text: text.number(frame.distances.get(id)) }),
                        element('td', { text: S.search.states[state] ?? S.search.states.unseen })
                    );
                })
        );
    }

    function advancedFrame() {
        if (mode === 'predict' && predict) return { frame: predict.frame, waiting: !predict.finished };
        if (mode === 'free' && playerFrame) return { frame: playerFrame, waiting: false };
        return null;
    }

    function lineOf(pattern) {
        return lines.findIndex(line => line.dataset.source.includes(pattern));
    }

    function syncAdvanced() {
        if (byId('advanced').hidden) return;
        const context = advancedFrame();
        lines.forEach(line => line.classList.remove('is-running'));
        const heap = byId('heap');
        if (!context) {
            heap.replaceChildren(element('li', { className: 'dv-empty-item', text: S.advanced.heapEmpty }));
            return;
        }
        const { frame, waiting } = context;
        const step = frame.step;
        let pattern = 'heap.pushOrDecrease(start';
        if (frame.finished) pattern = 'if (node == end)';
        else if (waiting) pattern = 'while (heap.pop(node))';
        else if (step?.kind === 'settle') pattern = 'observer.settled(';
        else if (step?.kind === 'improve') pattern = 'heap.pushOrDecrease(target';
        else if (step?.kind === 'keep') pattern = 'observer.kept(';
        lines[lineOf(pattern)]?.classList.add('is-running');

        heap.replaceChildren(
            ...(frame.heap.length
                ? frame.heap.map((node, index) =>
                      element(
                          'li',
                          { className: `dv-slot dv-family-${index === 0 ? 0 : Math.floor((index - 1) / 4) % 2 ? 2 : 1}` },
                          element('small', { text: text.fill(S.advanced.slot, { index }) }),
                          element('b', { text: name(node) }),
                          element('span', { text: text.number(frame.distances.get(node)) })
                      )
                  )
                : [element('li', { className: 'dv-empty-item', text: S.advanced.heapEmpty })])
        );
    }

    function renderPractice() {
        const done = practiceIndex >= S.advanced.practiceQuestions.length;
        byId('practice-question').textContent = done ? S.advanced.practiceDone : S.advanced.practiceQuestions[practiceIndex].question;
        byId('practice-feedback').textContent = '';
        byId('practice-next').hidden = true;
        lines.forEach(line => {
            line.disabled = done;
            delete line.dataset.state;
        });
    }

    function answerLine(line) {
        if (practiceIndex >= PRACTICE_ANSWERS.length) return;
        const right = PRACTICE_ANSWERS[practiceIndex].some(pattern => line.dataset.source.includes(pattern));
        const feedback = byId('practice-feedback');
        lines.forEach(other => delete other.dataset.state);
        line.dataset.state = right ? 'right' : 'wrong';
        feedback.dataset.tone = right ? 'good' : 'warn';
        feedback.textContent = right ? `${S.advanced.right} ${S.advanced.practiceQuestions[practiceIndex].explanation}` : S.advanced.wrongLine;
        byId('practice-next').hidden = !right;
    }

    function setVisible(selector, visible) {
        root.querySelectorAll(selector).forEach(node => (node.hidden = !visible));
    }

    function renderLesson() {
        const current = lesson();
        const words = lessonText();
        const total = LESSONS.length;

        byId('lesson-count').textContent = text.fill(S.ui.lessonOf, { current: lessonIndex + 1, total });
        byId('lesson-title').textContent = words.title;
        byId('lesson-body').replaceChildren(...words.body.map(paragraph => element('p', { text: paragraph })));
        byId('task').hidden = !words.task;
        byId('task-text').textContent = words.task;
        byId('hint').textContent = words.hint;
        byId('hint').hidden = true;
        byId('hint-toggle').hidden = !words.hint;
        byId('hint-toggle').setAttribute('aria-expanded', 'false');
        byId('hint-toggle-label').textContent = S.ui.showHint;
        byId('previous').disabled = lessonIndex === 0;
        byId('restart').hidden = current.mode !== 'free';

        root.querySelectorAll('[data-goto]').forEach(button => {
            const index = Number(button.dataset.goto);
            button.disabled = index > unlocked;
            button.title = index > unlocked ? S.ui.locked : S.lessons[index].title;
            button.dataset.state = index === lessonIndex ? 'current' : index < unlocked || (index === unlocked && checkDone(index)) ? 'done' : '';
            if (index === lessonIndex) button.setAttribute('aria-current', 'step');
            else button.removeAttribute('aria-current');
        });

        root.querySelectorAll('[data-feature]').forEach(node => (node.hidden = !current.features.includes(node.dataset.feature)));
        root.querySelectorAll('[data-tool-option]').forEach(node => (node.hidden = !current.tools.includes(node.dataset.toolOption)));
        byId('tools').hidden = current.tools.length === 0;
        setVisible('[data-mode]', false);
        setVisible(`[data-mode="${current.mode ?? 'build'}"]`, true);
        byId('quiz').hidden = current.mode !== 'quiz';
        if (current.mode === 'quiz') renderQuiz();
        if (!current.features.includes('advanced')) {
            byId('advanced').hidden = true;
            byId('advanced-toggle').setAttribute('aria-expanded', 'false');
        }
        checkLesson();
    }

    function checkDone(index) {
        return LESSONS[index].done({ state: store.state, progress });
    }

    function checkLesson() {
        const words = lessonText();
        const done = checkDone(lessonIndex);
        const hasTask = Boolean(words.task);
        byId('task-status').textContent = done && hasTask ? S.ui.taskDone : '';
        byId('task').dataset.done = String(done && hasTask);
        byId('success').hidden = !(done && words.success);
        byId('success-text').textContent = words.success;
        byId('next').hidden = lessonIndex === LESSONS.length - 1;
        byId('next').disabled = !done;
        if (done && unlocked < lessonIndex + 1 && lessonIndex + 1 < LESSONS.length) {
            unlocked = lessonIndex + 1;
            const step = root.querySelector(`[data-goto="${unlocked}"]`);
            if (step) {
                step.disabled = false;
                step.title = S.lessons[unlocked].title;
            }
            save();
        }
    }

    function enterLesson(index, { restoring = false } = {}) {
        lessonIndex = Math.max(0, Math.min(index, unlocked));
        const current = lesson();
        mode = current.mode ?? 'build';
        selection = null;
        edgeSource = null;
        predict = null;
        route = [];
        if (mode !== 'free') closeSearch();
        canvas.tool = mode === 'build' || mode === 'free' ? current.tool : 'select';
        tool = current.tool ?? 'select';
        if (current.tool) setTool(current.tool);

        if (current.graph && !restoring) {
            store.load(current.graph());
            canvas.fit();
        } else if (current.graph) {
            store.reset(current.graph());
            canvas.fit();
        }

        if (mode === 'guess') {
            guessFeedback('', 'info');
            renderGuess();
        }
        if (mode === 'predict') {
            byId('predict-feedback').textContent = '';
            startPredict();
        }
        if (mode === 'free') syncFreeMode(store.state);
        renderLesson();
        draw();
        syncAdvanced();
        save();
    }

    function save() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({ lesson: lessonIndex, unlocked, progress, graph: encodeGraph(store.state) })
            );
        } catch {}
    }

    function restore() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
            if (!saved) return null;
            unlocked = Math.min(Number(saved.unlocked) || 0, LESSONS.length - 1);
            Object.assign(progress, saved.progress ?? {});
            if (!Array.isArray(progress.quiz) || progress.quiz.length !== S.quiz.questions.length) progress.quiz = S.quiz.questions.map(() => false);
            const graph = decodeGraph(saved.graph);
            if (graph) store.reset(graph);
            return Number(saved.lesson) || 0;
        } catch {
            return null;
        }
    }

    function setup() {
        byId('hint-toggle').addEventListener('click', () => {
            const hint = byId('hint');
            hint.hidden = !hint.hidden;
            byId('hint-toggle').setAttribute('aria-expanded', String(!hint.hidden));
            byId('hint-toggle-label').textContent = hint.hidden ? S.ui.showHint : S.ui.hideHint;
        });
        byId('next').addEventListener('click', () => {
            enterLesson(lessonIndex + 1);
            byId('lesson-title').focus({ preventScroll: true });
        });
        byId('previous').addEventListener('click', () => enterLesson(lessonIndex - 1));
        byId('restart').addEventListener('click', () => {
            unlocked = 0;
            Object.assign(progress, { guessSolved: false, predictSolved: false, quiz: S.quiz.questions.map(() => false) });
            store.reset({});
            enterLesson(0);
        });
        root.querySelectorAll('[data-goto]').forEach(button => button.addEventListener('click', () => enterLesson(Number(button.dataset.goto))));

        root.querySelectorAll(`[name="${PREFIX}tool"]`).forEach(input => input.addEventListener('change', () => setTool(input.value)));
        root.querySelectorAll(`[name="${PREFIX}direction"]`).forEach(input =>
            input.addEventListener('change', () => {
                const merged = store.setDirected(input.value === 'directed');
                if (merged > 0) notify(text.plural(S.ui.merged, merged), { undoable: true });
            })
        );
        byId('undo').addEventListener('click', () => store.undo());
        byId('redo').addEventListener('click', () => store.redo());
        byId('zoom-in').addEventListener('click', () => canvas.zoom(1.2));
        byId('zoom-out').addEventListener('click', () => canvas.zoom(1 / 1.2));
        byId('fit').addEventListener('click', () => canvas.fit());
        byId('notice-undo').addEventListener('click', () => {
            byId('notice').hidden = true;
            store.undo();
        });
        byId('sample').addEventListener('click', () => replaceGraph(sampleGraph(), S.ui.sampleLoaded));
        byId('empty-sample').addEventListener('click', () => replaceGraph(sampleGraph(), S.ui.sampleLoaded));
        byId('random').addEventListener('click', () => replaceGraph(randomGraph(store.state.directed), S.ui.randomLoaded));
        byId('clear').addEventListener('click', () => {
            selection = null;
            store.clear();
            notify(S.ui.cleared, { undoable: true });
        });

        byId('guess-check').addEventListener('click', checkGuess);
        byId('guess-back').addEventListener('click', () => {
            route.pop();
            guessFeedback('', 'info');
            renderGuess();
            draw();
        });
        byId('guess-reset').addEventListener('click', () => {
            route = [];
            guessFeedback('', 'info');
            renderGuess();
            draw();
        });
        byId('predict-restart').addEventListener('click', () => {
            byId('predict-feedback').textContent = '';
            startPredict();
        });

        byId('route-form').addEventListener('submit', event => {
            event.preventDefault();
            requestSearch();
        });
        byId('route-step').addEventListener('click', () => requestSearch({ autoplay: true }));
        byId('route-swap').addEventListener('click', () => setRoute(store.state.end, store.state.start));
        ['route-start', 'route-end'].forEach(id =>
            byId(id).addEventListener('change', () => setRoute(Number(byId('route-start').value) || null, Number(byId('route-end').value) || null))
        );

        byId('matrix-open').addEventListener('click', openMatrix);
        root.querySelectorAll('dialog').forEach(dialog =>
            dialog.addEventListener('click', event => {
                if (event.target !== dialog) return;
                const box = dialog.getBoundingClientRect();
                const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
                if (!inside) dialog.close();
            })
        );

        byId('advanced-toggle').addEventListener('click', () => {
            const panel = byId('advanced');
            panel.hidden = !panel.hidden;
            byId('advanced-toggle').setAttribute('aria-expanded', String(!panel.hidden));
            byId('advanced-toggle-label').textContent = panel.hidden ? S.advanced.toggle : S.advanced.hide;
            if (!panel.hidden) {
                renderPractice();
                syncAdvanced();
            }
        });
        lines.forEach(line => line.addEventListener('click', () => answerLine(line)));
        byId('practice-next').addEventListener('click', () => {
            practiceIndex += 1;
            renderPractice();
        });

        byId('canvas-panel').addEventListener('keydown', event => {
            if (isTextField(event.target) || event.ctrlKey || event.metaKey || event.altKey || !isEditing()) return;
            if (event.key === 'Delete' || event.key === 'Backspace') {
                event.preventDefault();
                deleteSelection();
            } else if (TOOL_KEYS[event.key.toLowerCase()]) {
                setTool(TOOL_KEYS[event.key.toLowerCase()]);
            }
        });
        root.addEventListener('pointerdown', event => (lastPointer = event.pointerType), { capture: true });
        root.addEventListener('keydown', event => {
            lastPointer = 'keyboard';
            if (root.querySelector('dialog[open]')) return;
            if (event.key === 'Escape') {
                edgeSource = null;
                select(null);
                return;
            }
            if (!lesson().features.includes('history')) return;
            if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || isTextField(event.target)) return;
            event.preventDefault();
            if (event.shiftKey) store.redo();
            else store.undo();
        });
    }

    function replaceGraph(graph, content) {
        selection = null;
        edgeSource = null;
        store.load(graph);
        canvas.fit();
        notify(content, { undoable: true });
    }

    function openMatrix() {
        const { nodes, edges, directed } = store.state;
        const container = byId('matrix-container');
        if (nodes.length === 0) {
            container.replaceChildren(element('p', { text: S.ui.matrixEmpty }));
        } else {
            const ids = nodes.map(node => node.id).sort((a, b) => a - b);
            const weights = new Map();
            edges.forEach(({ from, to, weight }) => {
                weights.set(`${from}-${to}`, weight);
                if (!directed) weights.set(`${to}-${from}`, weight);
            });
            const head = element('tr', {}, element('th', { 'aria-label': S.ui.matrixCorner }), ...ids.map(id => element('th', { scope: 'col', text: name(id) })));
            const rows = ids.map(from =>
                element(
                    'tr',
                    {},
                    element('th', { scope: 'row', text: name(from) }),
                    ...ids.map(to => {
                        const weight = weights.get(`${from}-${to}`);
                        if (weight !== undefined) return element('td', { className: 'dv-has-edge', text: text.number(weight) });
                        return element('td', { text: from === to ? '0' : '∞' });
                    })
                )
            );
            container.replaceChildren(
                element('p', { text: S.ui.matrixIntro }),
                element('div', { className: 'dv-matrix-scroll' }, element('table', { className: 'dv-matrix' }, element('thead', {}, head), element('tbody', {}, ...rows)))
            );
        }
        byId('matrix-dialog').showModal();
    }

    function isTextField(target) {
        return target.matches('input:not([type="radio"]):not([type="range"]), select');
    }

    async function start() {
        root.classList.add('dv-ready');
        byId('advanced-intro').textContent = text.fill(S.advanced.intro, { size: ENGINE_KILOBYTES });
        setup();
        store.subscribe(onGraphChange);
        const restoredLesson = restore();
        canvas.fit();

        const status = byId('engine');
        try {
            searcher = await createGraphSearch();
            status.dataset.state = 'ready';
            status.textContent = S.ui.ready;
        } catch (error) {
            status.dataset.state = 'error';
            status.textContent = S.ui.failed;
            console.error(error);
        }
        enterLesson(restoredLesson ?? 0, { restoring: true });
        onGraphChange(store.state);
    }

    start();
}
