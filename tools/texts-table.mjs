import en from '../strings/en.js';
import es from '../strings/es.js';

function leaves(value, path = '') {
    if (Array.isArray(value)) return value.flatMap((item, i) => leaves(item, `${path}[${i}]`));
    if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key));
    return [[path, String(value)]];
}

const spanish = new Map(leaves(es));
const cell = text => text.replaceAll('|', '\\|').replaceAll('\n', ' ');
const rows = leaves(en)
    .filter(([key]) => key !== 'lang')
    .map(([key, text]) => `| \`${key}\` | ${cell(text)} | ${cell(spanish.get(key) ?? '')} |`);

console.log(['| Clave | English | Español |', '| --- | --- | --- |', ...rows].join('\n'));
