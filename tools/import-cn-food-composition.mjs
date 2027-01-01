// Builds tools/cn-food-catalogue.json from a downloaded copy of
// https://github.com/Sanotsu/china-food-composition-data
// (json_data_v3_20260825_qwen38max_kimi_k3_fixed, 《中国食物成分表标准版(第6版)》 community transcription).
//
// Usage: node tools/import-cn-food-composition.mjs [sourceDir]   (default: build/cn-food)
//
// The export is a reviewable view of what we import; build-food-library.mjs compiles it into
// app/src/main/assets/food-models.js. Filters keep only rows that satisfy the app's library
// invariants (finite non-negative numbers, bounds, 4/4/9-consistent within max(30 kcal, 20%)),
// skip names already present in the library, and de-duplicate within the source.
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const sourceDir = path.resolve(process.argv[2] || path.join(root, 'build', 'cn-food'));
if (!existsSync(sourceDir)) {
  console.error('source dir missing: ' + sourceDir + '\nDownload json_data_v3_20260825_qwen38max_kimi_k3_fixed into it first.');
  process.exit(1);
}

const CATEGORY_MAP = [
  ['谷类及其制品', 'grain'], ['薯类淀粉及其制品', 'grain'], ['干豆类及其制品', 'soy'],
  ['蔬菜类及其制品', 'vegetable'], ['菌藻类', 'vegetable'], ['水果类及其制品', 'fruit'],
  ['坚果种子类', 'nut'], ['畜肉类及其制品', 'meat'], ['禽肉类及其制品', 'meat'],
  ['乳类及其制品', 'dairy'], ['蛋类及其制品', 'egg'], ['鱼虾蟹贝类', 'seafood'],
  ['植物油', 'oil'], ['动物油脂类', 'oil'],
];
// 冷门/混杂类别不进本地库：野生蔬菜与罕见畜种对日常估算帮助小，反而拉大资源体积。
const SKIP_PREFIXES = ['蔬菜类及其制品-野生蔬菜类', '畜肉类及其制品-马', '畜肉类及其制品-驴', '禽肉类及其制品-火鸡', '蛋类及其制品-鹅蛋', '乳类及其制品-奶油', '乳类及其制品-奶粉', '其他类-其他'];

function parseNum(value) {
  const s = String(value == null ? '' : value).trim();
  if (!s || ['Tr', '—', '-', '...', '/', '…'].includes(s)) return null;
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}
const round1 = v => Math.round(v * 10) / 10;
const norm = s => String(s || '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, '');

// Existing library aliases (so CN rows never shadow an entry users already rely on).
// Rows already imported from this same source are ignored here so re-running stays idempotent.
const require = createRequire(import.meta.url);
const foods = require(path.join(root, 'app', 'src', 'main', 'assets', 'food-models.js'));
const taken = new Set();
for (const entry of (foods.entries || [])) {
  if (entry.sourceStatus === 'cn-food-composition') continue;
  for (const alias of entry.aliases || []) taken.add(norm(alias));
}

const rows = [];
const seen = new Set();
const stats = {source: 0, numeric: 0, duplicateLibrary: 0, duplicateSource: 0, outOfBounds: 0, macroMismatch: 0, kept: 0};
const files = readdirSync(sourceDir).filter(f => f.endsWith('.json') && f.startsWith('merged_')).sort();
for (const file of files) {
  const rawCat = file.replace(/^merged_/, '').replace(/\.json$/, '');
  if (SKIP_PREFIXES.some(prefix => rawCat === prefix || rawCat.startsWith(prefix))) continue;
  const mapped = CATEGORY_MAP.find(([prefix]) => rawCat.startsWith(prefix));
  if (!mapped) continue;
  const category = mapped[1];
  for (const row of JSON.parse(readFileSync(path.join(sourceDir, file), 'utf8'))) {
    stats.source++;
    const name = String(row.foodName || '').replace(/\s+/g, '').trim();
    const code = String(row.foodCode || '').trim();
    const kcal = parseNum(row.energyKCal), p = parseNum(row.protein), f = parseNum(row.fat), c = parseNum(row.CHO);
    if (!name || name.length > 40 || !code || kcal === null || p === null || f === null || c === null) { stats.numeric++; continue; }
    const key = norm(name);
    if (taken.has(key)) { stats.duplicateLibrary++; continue; }
    if (seen.has(key)) { stats.duplicateSource++; continue; }
    if (kcal < 0 || kcal > 900 || p < 0 || p > 100 || f < 0 || f > 100 || c < 0 || c > 100) { stats.outOfBounds++; continue; }
    if (p + f + c > 105) { stats.outOfBounds++; continue; }
    if (Math.abs(4 * (p + c) + 9 * f - kcal) > Math.max(30, kcal * 0.2)) { stats.macroMismatch++; continue; }
    seen.add(key);
    rows.push([code, name, category, round1(kcal), round1(p), round1(f), round1(c)]);
    stats.kept++;
  }
}

writeFileSync(path.join(here, 'cn-food-catalogue.json'), JSON.stringify(rows) + '\n', 'utf8');
console.log(JSON.stringify(stats));
console.log('wrote tools/cn-food-catalogue.json: ' + rows.length + ' rows, ' + JSON.stringify(rows).length + ' chars');
