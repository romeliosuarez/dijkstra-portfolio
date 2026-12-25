import { isConnected } from './store.js';
import { guessGraph, predictGraph } from './graphs.js';

export const LESSONS = [
    { features: [], tools: ['node'], tool: 'node', done: ({ state }) => state.nodes.length >= 3 },
    {
        features: ['history'],
        tools: ['edge', 'node', 'select'],
        tool: 'edge',
        done: ({ state }) => isConnected(state) && state.edges.length >= state.nodes.length - 1
    },
    {
        features: ['history'],
        tools: ['select', 'node', 'edge'],
        tool: 'select',
        done: ({ state }) => state.edges.some(edge => edge.weight !== 1)
    },
    { features: ['history', 'direction'], tools: ['select', 'node', 'edge'], tool: 'select', done: ({ state }) => state.directed },
    { mode: 'guess', graph: guessGraph, features: [], tools: [], done: ({ progress }) => progress.guessSolved },
    { mode: 'predict', graph: predictGraph, features: ['advanced'], tools: [], done: ({ progress }) => progress.predictSolved },
    { mode: 'quiz', features: [], tools: [], done: ({ progress }) => progress.quiz.every(Boolean) },
    {
        mode: 'free',
        features: ['history', 'direction', 'free', 'advanced'],
        tools: ['select', 'node', 'edge'],
        tool: 'select',
        done: () => true
    }
];

export const PRACTICE_ANSWERS = [
    ['while (heap.pop(node))'],
    ['if (candidate >= known)', 'observer.kept(', 'continue;'],
    ['tables.distance[target] = candidate;'],
    ['if (node == end)', 'return;']
];
