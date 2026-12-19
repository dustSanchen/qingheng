#!/usr/bin/env node
/**
 * 文档口径体检：核对 README.md / AGENTS.md 里的关键数字是否与代码真实值一致。
 *
 * 用法：
 *   node tools/check-docs.mjs          # 人类可读
 *   node tools/check-docs.mjs --json   # 机器可读
 *
 * 退出码：存在不一致时为 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JSON_OUT = process.argv.includes('--json');

const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const results = [];
const check = (name, ok, detail) => results.push({ name, status: ok ? 'PASS' : 'FAIL', detail });

// 1) 代码真实值
const buildPs1 = read('build.ps1');
const restJs = read('app/src/fragments/70-rest.fragment.js');
const buildVer = (buildPs1.match(/\$Version='([^']+)'/) || [])[1] || '';
const appVer = (restJs.match(/APP_VERSION = '([0-9.]+)'/) || [])[1] || '';
const fragmentCount = fs.readdirSync(path.join(ROOT, 'app/src/fragments'))
  .filter(n => n.endsWith('.fragment.js')).length;
const suiteCount = fs.readdirSync(path.join(ROOT, 'tests'))
  .filter(n => n === 'food-models.test.mjs' || /^suite-.*\.test\.mjs$/.test(n)).length;

const libSandbox = { window: {} };
vm.createContext(libSandbox);
vm.runInContext(read('app/src/main/assets/training-principles.js'), libSandbox);
const lib = libSandbox.window.TRAINING_PRINCIPLES;

const readme = read('README.md');
const agents = read('AGENTS.md');

// 2) 校验版本号
check('版本源码一致', buildVer && buildVer === appVer, `build.ps1=${buildVer} vs APP_VERSION=${appVer}`);
check('README 版本一致', readme.includes(`version-${appVer}`) && readme.includes(`当前 ${appVer}`), `期望 ${appVer}`);
const apkPath = path.join(ROOT, 'dist', `qingheng-${appVer}.apk`);
const apkBadge = (readme.match(/APK-(\d+)%20KB-lightgrey/) || [])[1];
const apkKb = fs.existsSync(apkPath) ? Math.round(fs.statSync(apkPath).size / 1024) : null;
check('APK 体积徽章一致', apkKb !== null && apkBadge === String(apkKb), apkKb === null ? `缺少 ${apkPath}` : `README=${apkBadge || '缺失'} KB vs 实际=${apkKb} KB`);

// 3) 校验 fragment 与套件数量
check('README fragment 数一致', readme.includes(`${fragmentCount} 个按编号分层`), `实际 ${fragmentCount}`);
check('AGENTS fragment 数一致', agents.includes(`${fragmentCount} 个编号片段`), `实际 ${fragmentCount}`);
check('README 测试套件数一致', readme.includes(`${suiteCount} 个测试套件`), `实际 ${suiteCount}`);
check('AGENTS 测试套件数一致', agents.includes(`${suiteCount} 套件`) || agents.includes(`${suiteCount} 个套件`), `实际 ${suiteCount}`);

// 4) 校验训练知识库版本与动作目录数
check('README 训练库版本一致', readme.includes(`v${lib.version}`), `实际 v${lib.version}`);
check('README 动作目录数一致', readme.includes(`${lib.exerciseCatalog.length} 个规范动作目录`), `实际 ${lib.exerciseCatalog.length}`);
check('AGENTS 训练库版本一致', agents.includes(`v${lib.version}`), `实际 v${lib.version}`);
check('AGENTS 动作目录数一致', agents.includes(`${lib.exerciseCatalog.length} 动作目录`), `实际 ${lib.exerciseCatalog.length}`);
check('AGENTS 规则/来源数一致', agents.includes(`${lib.sources.length} 来源`) && agents.includes(`${lib.rules.length} 规则`), `实际 ${lib.sources.length} 来源 / ${lib.rules.length} 规则`);

// 5) 防止已被推翻的旧口径回流
check('AGENTS 无「删除 Health Connect」过时现状口径', !agents.includes('随后又要求「删除手表同步与 Health Connect'), '若保留历史说明应标注已于 1.5.08 恢复');

const fails = results.filter(r => r.status === 'FAIL');
if (JSON_OUT) {
  console.log(JSON.stringify({ ok: fails.length === 0, fails: fails.length, results }, null, 2));
} else {
  for (const r of results) console.log(r.status.padEnd(5) + ' ' + r.name.padEnd(28) + ' ' + r.detail);
  console.log('-'.repeat(60));
  console.log(fails.length ? `FAIL ${fails.length} 项文档口径不一致` : `OK（${results.length} 项文档口径一致）`);
}
process.exit(fails.length ? 1 : 0);
