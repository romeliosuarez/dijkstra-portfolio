import { describe, expect, it } from 'vitest';
import en from '../../strings/en.js';
import es from '../../strings/es.js';

function shape(value, path = '') {
    if (Array.isArray(value)) return value.flatMap((item, i) => shape(item, `${path}[${i}]`));
    if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => shape(item, path ? `${path}.${key}` : key));
    return [[path, typeof value === 'string' ? [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort().join() : typeof value]];
}

function leaves(value, path = '') {
    if (Array.isArray(value)) return value.flatMap((item, i) => leaves(item, `${path}[${i}]`));
    if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key));
    return typeof value === 'string' ? [[path, value]] : [];
}

describe('the two languages', () => {
    const english = new Map(shape(en));
    const spanish = new Map(shape(es));

    it('have the same keys', () => {
        expect([...spanish.keys()].sort()).toEqual([...english.keys()].sort());
    });

    it('use the same placeholders in every text', () => {
        english.forEach((placeholders, key) => {
            if (key === 'lang') return;
            expect(spanish.get(key), key).toBe(placeholders);
        });
    });

    it('have no empty texts outside the free lesson', () => {
        [en, es].forEach(strings => {
            const empty = leaves(strings).filter(([key, value]) => value.trim() === '' && !key.startsWith('lessons[7]'));
            expect(empty).toEqual([]);
        });
    });

    it('point every quiz answer at an existing option', () => {
        [en, es].forEach(strings =>
            strings.quiz.questions.forEach(question => expect(question.options[question.answer]).toBeTypeOf('string'))
        );
    });
});
