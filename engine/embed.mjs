import { readFileSync, writeFileSync } from 'node:fs';

const [wasmPath, sourcePath, wasmOut, sourceOut] = process.argv.slice(2);

const bytes = readFileSync(wasmPath);
writeFileSync(wasmOut, `export const WASM_BASE64 = '${bytes.toString('base64')}';\nexport const WASM_BYTES = ${bytes.byteLength};\n`);

const source = readFileSync(sourcePath, 'utf8');
const excerpt = source.slice(source.indexOf('template <typename Heap, typename Observer>')).trim().split('\n');
writeFileSync(sourceOut, `export const SEARCH_SOURCE = ${JSON.stringify(excerpt, null, 4)};\n`);
