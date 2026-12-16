import fs from 'node:fs';
const lines = fs.readFileSync('tools/archive/one-off/training-library.mjs','utf8').split(/\r?\n/);
lines.slice(88, 112).forEach((l, i) => console.log((i + 89) + ': ' + l));
