// Training-library schema + reference validator (P2 versioning workflow).
// Usage: node tools/verify-training-library.mjs
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('app/src/main/assets/training-principles.js', 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(source, sandbox);
const lib = sandbox.window.TRAINING_PRINCIPLES;
const errors = [];
const need = (cond, message) => { if (!cond) errors.push(message); };

need(lib && lib.schemaVersion >= 2, 'schemaVersion must be >= 2');
need(typeof lib.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(lib.updatedAt), 'updatedAt must be YYYY-MM-DD');
need(Array.isArray(lib.changelog) && lib.changelog.length > 0, 'changelog must be non-empty');
need(!JSON.stringify(lib.designNotes || {}).includes('opus'), 'designNotes must not contain unrelated visual-design notes');
const topicSet = new Set(lib.topics || []);
for (const rule of lib.rules || []) need(topicSet.has(rule.topic), `rule ${rule.id}: topic not declared (${rule.topic})`);
const sourceIds = new Set((lib.sources || []).map(source => source.id));
for (const rule of lib.rules || []) {
  need(sourceIds.has(rule.source), `rule ${rule.id}: unknown source ${rule.source}`);
  need(['high', 'moderate-high', 'moderate', 'low-moderate', 'low'].includes(rule.confidenceLevel), `rule ${rule.id}: bad confidenceLevel`);
  need(rule.sourceTier && ['A', 'B', 'C', 'other'].includes(rule.sourceTier), `rule ${rule.id}: bad sourceTier`);
}
const ids = new Set();
for (const rule of lib.rules || []) { need(!ids.has(rule.id), `duplicate rule id ${rule.id}`); ids.add(rule.id); }
for (const key of ['push', 'pull', 'legs', 'upper', 'lower', 'full']) {
  const day = lib.dayTemplates && lib.dayTemplates[key];
  need(day && Array.isArray(day.exercises) && day.exercises.length >= 5, `dayTemplates.${key}: need >=5 exercises`);
  for (const item of (day && day.exercises) || []) {
    need(item.canonicalName && item.equipment && item.bodyPart && item.role, `dayTemplates.${key}/${item.name}: missing canonical metadata`);
  }
}
need(lib.moves && Array.isArray(lib.moves.other) && lib.moves.other.length >= 4, 'moves.other: need >=4 entries');
need(Array.isArray(lib.exerciseCatalog) && lib.exerciseCatalog.length >= 17, 'exerciseCatalog: need >=17 canonical actions');
const catalogNames = new Set((lib.exerciseCatalog || []).map(entry => entry.name));
const validJointTags = new Set(Array.isArray(lib.jointStressTags) ? lib.jointStressTags : []);
need(validJointTags.size >= 4, 'jointStressTags: need >=4 declared tags');
for (const entry of lib.exerciseCatalog || []) {
  need(entry.name && entry.id && entry.equipment && entry.bodyPart && entry.role, `catalog ${entry.id || '?'}: incomplete`);
  need(Array.isArray(entry.jointStress), `catalog ${entry.id}: jointStress must be an array`);
  for (const tag of entry.jointStress || []) need(validJointTags.has(tag), `catalog ${entry.id}: unknown jointStress tag (${tag})`);
  need(Array.isArray(entry.substitutes) && entry.substitutes.length >= 1, `catalog ${entry.id}: substitutes must be non-empty`);
  for (const sub of entry.substitutes || []) {
    need(sub !== entry.name, `catalog ${entry.id}: substitutes must not reference itself`);
    need(catalogNames.has(sub), `catalog ${entry.id}: substitute not found in exerciseCatalog (${sub})`);
  }
}
const meso = lib.mesocycleDefaults;
need(meso && Number(meso.cycleWeeks) >= 4 && Number(meso.cycleWeeks) <= 8 && Number(meso.deloadVolumeScale) > 0 && Number(meso.deloadVolumeScale) < 1 && Number(meso.tooMuchStreakForDeload) >= 2, 'mesocycleDefaults: invalid bounds');
for (const [alias, canonical] of Object.entries(lib.actionAliases || {})) {
  need((lib.exerciseCatalog || []).some(entry => entry.name === canonical), `alias ${alias}: canonical action not found (${canonical})`);
}
const policy = lib.evidencePolicy;
need(policy && policy.internalOnly === true && policy.userFacing === false, 'evidencePolicy must stay internal-only');
need(policy && typeof policy.pickMoreReliable === 'function' && policy.sourceTierRank && policy.sourceTierRank.A > policy.sourceTierRank.B && policy.sourceTierRank.B > policy.sourceTierRank.C, 'evidencePolicy reliability ranking missing');
const seenClaims = new Map();
for (const rule of lib.rules || []) {
  if (!policy || typeof policy.sameClaim !== 'function') break;
  const duplicate = (lib.rules || []).find(other => other.id !== rule.id && policy.sameClaim(rule, other));
  if (duplicate) seenClaims.set([rule.id, duplicate.id].sort().join('<->'), true);
}
for (const pair of seenClaims.keys()) errors.push(`duplicate claim pair ${pair}: merge with evidencePolicy.pickMoreReliable`);
if (errors.length) {
  console.error('FAIL training-library validation:');
  for (const error of errors) console.error('  - ' + error);
  process.exitCode = 1;
} else {
  console.log(`PASS training-library validation: version ${lib.version || '?'} schema ${lib.schemaVersion}, ${lib.sources.length} sources, ${lib.rules.length} rules, ${Object.keys(lib.dayTemplates).length} templates, ${lib.exerciseCatalog.length} catalog actions`);
}
