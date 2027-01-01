/**
 * 离线统计轻衡本机导出的 vision-eval.jsonl（只读该文件，不联网、不读任何密钥）。
 *
 * 用法：node tools/eval-vision-log.mjs <vision-eval.jsonl> [--json]
 * - 按 config_tag 分组；空文件、空行、坏行、final.kcal<=0 都安全处理。
 * - 有效样本数 = 未放弃（abandoned!==true）的已保存行；撤销行仍计入有效样本并单独报撤销率。
 * - 热量偏差用记录里已算好的 diff.kcal_pct（|draft.kcal-final.kcal| / final.kcal * 100）；
 *   final.kcal<=0 时该值为 null，不计入 MAPE 与中位数。
 * - 耗时 P50/P95 采用 nearest-rank，样本包含放弃行（放弃也有耗时）。
 */
import fs from 'node:fs';

const args = process.argv.slice(2);
const jsonMode = args.includes('--json');
const file = args.find(arg => !arg.startsWith('--'));
if (!file) {
  console.error('用法: node tools/eval-vision-log.mjs <vision-eval.jsonl> [--json]');
  process.exit(2);
}
if (!fs.existsSync(file)) {
  console.error('找不到文件: ' + file);
  process.exit(2);
}

const text = fs.readFileSync(file, 'utf8');
let badLines = 0;
const records = [];
for (const raw of text.split(/\r?\n/)) {
  const line = raw.trim();
  if (!line) continue;
  try {
    const row = JSON.parse(line);
    if (row && typeof row === 'object' && !Array.isArray(row)) records.push(row);
    else badLines++;
  } catch {
    badLines++;
  }
}

const groups = new Map();
for (const row of records) {
  const tag = typeof row.config_tag === 'string' && row.config_tag.trim() ? row.config_tag.trim() : 'unknown';
  if (!groups.has(tag)) groups.set(tag, []);
  groups.get(tag).push(row);
}

const isNum = value => typeof value === 'number' && Number.isFinite(value);
const ratio = (count, total) => total > 0 ? count / total : null;
const round = (value, digits = 1) => value === null ? null : Math.round(value * 10 ** digits) / 10 ** digits;
const percentile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil(p / 100 * sorted.length));
  return sorted[Math.min(sorted.length, rank) - 1];
};
const median = values => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

function summarize(tag, rows) {
  const total = rows.length;
  const abandoned = rows.filter(row => row.abandoned === true);
  const saved = rows.filter(row => row.abandoned !== true);
  const undone = saved.filter(row => row.undone === true);
  const diffs = saved.map(row => row.diff).filter(diff => diff && typeof diff === 'object');
  const pcts = diffs.map(diff => diff.kcal_pct).filter(isNum);
  const signedKcal = diffs.map(diff => diff.kcal_signed_pct).filter(isNum);
  const fatPcts = diffs.map(diff => diff.fat_pct).filter(isNum);
  const signedFat = diffs.map(diff => diff.fat_signed_pct).filter(isNum);
  const gramsPcts = diffs.map(diff => diff.grams_pct).filter(isNum);
  const labelCount = diffs.filter(diff => diff.has_label === true).length;
  const latencies = rows.map(row => row.latency_ms).filter(isNum);
  const rate = (list, predicate) => ratio(list.filter(predicate).length, list.length);
  const avg = list => list.length ? list.reduce((sum, v) => sum + v, 0) / list.length : null;
  // 样本类型（dish/label/combo，旧日志没有该字段则归 unknown）与锚点命中数（P0-1/P1-5 新增指标）。
  const anchorHits = saved.map(row => row.anchors_hit).filter(isNum);
  const typeBuckets = new Map();
  for (const row of saved) {
    const type = typeof row.sample_type === 'string' && row.sample_type.trim() ? row.sample_type.trim() : 'unknown';
    if (!typeBuckets.has(type)) typeBuckets.set(type, []);
    typeBuckets.get(type).push(row);
  }
  const byType = {};
  for (const [type, list] of typeBuckets) {
    const typeDiffs = list.map(row => row.diff).filter(diff => diff && typeof diff === 'object');
    const kp = typeDiffs.map(d => d.kcal_pct).filter(isNum);
    const ks = typeDiffs.map(d => d.kcal_signed_pct).filter(isNum);
    const fp = typeDiffs.map(d => d.fat_pct).filter(isNum);
    const gp = typeDiffs.map(d => d.grams_pct).filter(isNum);
    byType[type] = {
      samples: list.length,
      kcalMape: avg(kp),
      kcalSignedMean: avg(ks),
      fatMape: avg(fp),
      gramsMape: avg(gp),
      anchorsHitMean: avg(list.map(row => row.anchors_hit).filter(isNum))
    };
  }
  return {
    config_tag: tag,
    total,
    saved: saved.length,
    validSamples: saved.length,
    abandoned: abandoned.length,
    undone: undone.length,
    abandonRate: ratio(abandoned.length, total),
    undoRate: ratio(undone.length, saved.length),
    kcalSamples: pcts.length,
    kcalExcluded: saved.length - pcts.length,
    kcalMape: avg(pcts),
    kcalMedian: median(pcts),
    kcalSignedMean: avg(signedKcal),
    kcalSignedMedian: median(signedKcal),
    fatSamples: fatPcts.length,
    fatMape: avg(fatPcts),
    fatSignedMean: avg(signedFat),
    gramsSamples: gramsPcts.length,
    gramsMape: avg(gramsPcts),
    labelSamples: labelCount,
    methodChangedRate: rate(diffs, diff => diff.method_changed === true),
    oilLevelChangedRate: rate(diffs, diff => diff.oil_level_changed === true),
    renamedRate: rate(diffs, diff => diff.renamed_or_swapped === true),
    addedRemovedRate: rate(diffs, diff => diff.added_or_removed === true),
    truncatedRate: rate(rows, row => row.finish_reason === 'length'),
    retriedRate: rate(rows, row => row.retried === true),
    anchorsHitSamples: anchorHits.length,
    anchorsHitMean: avg(anchorHits),
    byType,
    latencySamples: latencies.length,
    latencyP50: percentile(latencies, 50),
    latencyP95: percentile(latencies, 95)
  };
}

const summaries = [...groups.entries()].map(([tag, rows]) => summarize(tag, rows));
const report = { file, records: records.length, badLines, groups: summaries };
if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

const pct = value => value === null ? '—' : (value * 100).toFixed(1) + '%';
const num = (value, digits = 1) => value === null ? '—' : round(value, digits).toFixed(digits);
console.log(`文件 ${file}：有效记录 ${records.length} 条` + (badLines ? `，忽略坏行 ${badLines} 行` : ''));
if (!summaries.length) {
  console.log('没有可统计的样本。');
  process.exit(0);
}
for (const s of summaries) {
  console.log(`\n[${s.config_tag}]`);
  console.log(`  有效样本 ${s.validSamples}（放弃 ${s.abandoned}，撤销 ${s.undone}）｜放弃率 ${pct(s.abandonRate)}｜撤销率 ${pct(s.undoRate)}`);
  const signed = v => v === null ? '—' : (v > 0 ? '+' : '') + num(v, 2) + '%';
  console.log(`  热量偏差 MAPE ${s.kcalMape === null ? '—' : num(s.kcalMape, 2) + '%'}｜中位数 ${s.kcalMedian === null ? '—' : num(s.kcalMedian, 2) + '%'}｜均值方向 ${signed(s.kcalSignedMean)}（样本 ${s.kcalSamples}，排除 ${s.kcalExcluded}）`);
  console.log(`  脂肪偏差 MAPE ${s.fatMape === null ? '—' : num(s.fatMape, 2) + '%'}｜方向 ${signed(s.fatSignedMean)}｜克重 MAPE ${s.gramsMape === null ? '—' : num(s.gramsMape, 2) + '%'}｜标签项 ${s.labelSamples}`);
  console.log(`  改写率：做法 ${pct(s.methodChangedRate)}｜油档 ${pct(s.oilLevelChangedRate)}｜改名/替换 ${pct(s.renamedRate)}｜增删 ${pct(s.addedRemovedRate)}`);
  console.log(`  截断率 ${pct(s.truncatedRate)}｜重试率 ${pct(s.retriedRate)}｜耗时 P50 ${s.latencyP50 === null ? '—' : s.latencyP50 + ' ms'} / P95 ${s.latencyP95 === null ? '—' : s.latencyP95 + ' ms'}（样本 ${s.latencySamples}）`);
  if (s.anchorsHitSamples) console.log(`  锚点命中均值 ${num(s.anchorsHitMean, 1)}（样本 ${s.anchorsHitSamples}）`);
  for (const [type, t] of Object.entries(s.byType)) {
    console.log(`  样本类型 ${type}：${t.samples} 条｜热量 MAPE ${t.kcalMape === null ? '—' : num(t.kcalMape, 2) + '%'}｜方向 ${signed(t.kcalSignedMean)}｜脂肪 MAPE ${t.fatMape === null ? '—' : num(t.fatMape, 2) + '%'}｜克重 MAPE ${t.gramsMape === null ? '—' : num(t.gramsMape, 2) + '%'}`);
  }
}
