/**
 * Step 5 — Review diff + merge.
 *
 * Usage:
 *   npx tsx scripts/bo-timeline/merge.ts diff [--base <data.json>]   # writes data-candidates/DIFF.md and SUMMARY.md (base defaults to public/conan-data.json)
 *   npx tsx scripts/bo-timeline/merge.ts check   # dry run: validates the merged result in scripts/cache/merged-preview.json
 *   npx tsx scripts/bo-timeline/merge.ts apply   # writes public/conan-data.json (only after review!) and validates it
 *
 * Order: manual-fixes.json ops first, then data-candidates/section-*.json, then
 * one episodeChapterMapping (start episode ↔ start chapter) per processed section.
 * Idempotent: re-running apply on merged data adds nothing (duplicates are skipped).
 */
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { ROOT } from './mw-client.ts';
import { applyManualFixes, applyCandidates, loadCandidateFiles, loadManualFixes, type Change } from './apply-lib.ts';

const mode = process.argv[2];
const DATA_FILE = path.join(ROOT, 'public/conan-data.json');
const OUT = path.join(ROOT, 'data-candidates');
// --base <file>: compare against another dataset (e.g. `git show main:public/conan-data.json > /tmp/base.json`)
// so DIFF.md still lists every change after the merge has been applied once.
const baseIdx = process.argv.indexOf('--base');
const original = JSON.parse(fs.readFileSync(baseIdx > 0 && mode === 'diff' ? process.argv[baseIdx + 1] : DATA_FILE, 'utf-8'));
const report = JSON.parse(fs.readFileSync(path.join(OUT, 'parse-report.json'), 'utf-8'));
const fixes = loadManualFixes(ROOT);
const files = loadCandidateFiles(ROOT);

const m = applyManualFixes(original, fixes);
const c = applyCandidates(m.data, files, report);
const changes: Change[] = [...m.changes, ...c.changes];
const merged = c.data;

const RANK: Record<string, number> = { low: 0, medium: 1, high: 2 };
const KIND_ZH: Record<string, string> = {
  characterEvent: '事件', link: '关系', relationshipEvent: '关系事件', correction: '纠错',
  eventTypeProposal: '类型提案', episodeChapterMapping: '集话映射', mergeEntity: '合并实体',
  personaNameZh: '中文名', sortStoryArcs: '篇章排序', metadataTotals: '元数据',
};
const conf = (x: Change) => (x.confidence === 'high' ? 'high' : `**${x.confidence}**`);
const clean = (t: string) => t.replace(/。+(?=。|$)/g, '').replace(/。。/g, '。');
const row = (x: Change) =>
  `| ${x.action} | ${KIND_ZH[x.kind] ?? x.kind} | ${conf(x)} | ${x.summary.replace(/\|/g, '\\|')}${x.confidence_reason ? `<br>*原因：${x.confidence_reason}*` : ''}${x.note ? `<br>*说明：${x.note}*` : ''} | \`${x.candidateId}\` |`;
const table = (xs: Change[]) => ['| 操作 | 类型 | 置信度 | 内容 | ID |', '|---|---|---|---|---|', ...xs.map(row)].join('\n');
const sortConf = (xs: Change[]) => [...xs].sort((a, b) => RANK[a.confidence] - RANK[b.confidence]);
const sectionTitle = (i: number) => report.sections.find((s: any) => s.index === i)?.title ?? `section ${i}`;

function count(xs: Change[], kind: string) { return xs.filter(x => x.kind === kind && x.action === 'add').length; }

function writeDiff() {
  const lines: string[] = [];
  lines.push('# 黑衣组织时间线候选数据 — 合并 diff（第一期）', '');
  lines.push(`来源：Detective Conan World wiki 页面 \`${report.page}\`，revid ${report.revid}（${report.revTimestamp}），前 ${report.limit} 个带编号小节。`, '');
  lines.push(`合计：新增事件 ${count(changes, 'characterEvent')} 条，新增关系 ${count(changes, 'link')} 条，新增关系事件 ${count(changes, 'relationshipEvent')} 条，纠错 ${changes.filter(x => x.kind === 'correction').length} 条，新增集话映射 ${count(changes, 'episodeChapterMapping')} 条，结构性修复 ${m.changes.length} 项。`, '');
  lines.push('由 `npx tsx scripts/bo-timeline/merge.ts diff` 生成，请勿手改。置信度不是 high 的条目已加粗并写明原因。', '');
  const low = changes.filter(x => x.confidence === 'low');
  lines.push(`## 低置信度条目（${low.length}）`, '', low.length ? table(low) : '无', '');
  lines.push('## 结构性修复（manual-fixes.json，均已获验收人同意）', '', table(sortConf(m.changes)), '');
  for (const p of fixes.pending ?? []) lines.push(`- 待补：${p.what}。${p.why}`);
  lines.push('');
  for (const f of files) {
    const xs = sortConf(c.changes.filter(x => x.section === f.section));
    lines.push(`## §${f.section} ${sectionTitle(f.section)}`, '');
    lines.push(`新增事件 ${count(xs, 'characterEvent')}，新增关系 ${count(xs, 'link')}`, '');
    lines.push(table(xs), '');
  }
  fs.writeFileSync(path.join(OUT, 'DIFF.md'), lines.join('\n'));
}

function writeSummary() {
  const L: string[] = [];
  L.push('# 验收摘要：黑衣组织主线数据（第一期）', '');
  L.push(`- 来源：\`${report.page}\` revid ${report.revid}，处理了前 ${report.sections.length} 个带编号小节（§${report.sections.map((s: any) => s.index).join(', §')}）。`);
  L.push(`- 合计新增事件 **${count(changes, 'characterEvent')}** 条（不含纠错），新增关系连线 **${count(changes, 'link')}** 条，新增关系状态事件 ${count(changes, 'relationshipEvent')} 条（前 20 节没有恋爱关系的状态变化）。`);
  L.push(`- 完整 diff：\`data-candidates/DIFF.md\`，各小节候选：\`data-candidates/section-<index>.json\`。`, '');
  L.push('## 各小节新增', '', '| 小节 | 标题 | 事件 | 关系 | 纠错 | 非 high 条目 |', '|---|---|---|---|---|---|');
  for (const f of files) {
    const xs = c.changes.filter(x => x.section === f.section);
    L.push(`| §${f.section} | ${sectionTitle(f.section)} | ${count(xs, 'characterEvent')} | ${count(xs, 'link')} | ${xs.filter(x => x.kind === 'correction').length} | ${xs.filter(x => x.confidence !== 'high' && x.kind !== 'episodeChapterMapping').length} |`);
  }
  L.push('');
  const low = changes.filter(x => x.confidence === 'low');
  L.push(`## 低置信度条目（${low.length}）`, '');
  for (const x of low) L.push(`- \`${x.candidateId}\`：${clean(x.summary)}。原因：${x.confidence_reason}`);
  L.push('');
  L.push('## 需要验收人留意的 medium 条目（结构性修复 / 纠错 / 推断）', '');
  for (const x of changes.filter(x => x.confidence === 'medium' && ['mergeEntity', 'personaNameZh', 'metadataTotals', 'correction'].includes(x.kind)))
    L.push(`- \`${x.candidateId}\`：${clean(x.summary)}。原因：${x.confidence_reason}`);
  L.push('- 其余 medium 条目多是因为本节横跨多话、只能估计具体话数，或者事件是回忆、发生在正篇之前，详见 DIFF.md。', '');
  L.push('## 无编号 / 跳过的小节', '');
  for (const u of report.unnumbered) L.push(`- §${u.index} "${u.title}"：${u.reason}`);
  L.push('');
  L.push('## 可能的新角色（只列出，没有自动新建）', '');
  for (const n of report.possibleNewCharacters) L.push(`- ${n.title}（出现在 §${n.sections.join(', §')}；wiki 分类：${n.categories.join(' / ')}）`);
  L.push('- 说明：Night Baron（夜之男爵）本是工藤优作小说里的虚构人物，这一节指的是以它命名的组织电脑病毒，不是实际出场的人物，建议不建 entity。Conan Edogawa、Ai Haibara 已按 persona 名对应到 p_conan、p_haibara。', '');
  L.push('## 新事件类型（已获验收人同意并实现）', '');
  L.push('- `PLOT`：剧情节点，只做时间轴标注，不改变角色状态；只有 PLOT 事件的角色不会提前出现在图中。');
  L.push('- `FAKE_DEATH`：假死。表世界模式下按已死亡处理（不在关系图中显示），上帝视角下按存活显示。前 20 节里没有用到（赤井在来叶山的假死在 §29）。');
  L.push('- `CharacterEvent.persona_id`（可选）：必须属于同一个 entity，由校验脚本和 data-store 检查。');
  L.push('- 待定：莎朗·温亚德的"死亡"是 e_vermouth 某一个 persona 的假死。按现在的规则（假死作用于整个 entity），如果给它加 FAKE_DEATH，贝尔摩德整个人都会在表世界里被隐藏，所以本期没有加。以后如果需要，可以考虑让带 persona_id 的 FAKE_DEATH 只作用于那一个 persona。', '');
  L.push('## 其他需要知道的', '');
  L.push('- 动画播出顺序和漫画顺序不一致（§5 ep128↔ch13、§11 ep118↔ch185、§15 ep222↔ch281、§19 ep274↔ch355），所以新加的集话映射不是单调递增的。时间轴现在按当前模式直接用事件自己的集数或话数筛选，只有缺少该编号时才用映射换算。原有那条错误的 ep128↔ch176 已删除。');
  L.push('- 留给 UI 改版（本期不改）：指向 p_renya_karasuma 的 lnk-bo-s24-05、lnk-bo-s24-06（老板身份很后面才揭示，做防剧透模式时要处理）。');
  L.push('- 已处理：evt-bo-s8-01 只在漫画版成立（动画第5集换成了长相相似的路人），已去掉 episodeIndex 并标 onlyIn=manga，动画模式下不显示。');
  fs.writeFileSync(path.join(OUT, 'SUMMARY.md'), L.join('\n') + '\n');
}

if (mode === 'diff') {
  writeDiff();
  writeSummary();
  console.log(`Wrote data-candidates/DIFF.md and data-candidates/SUMMARY.md (${changes.length} changes).`);
} else if (mode === 'check') {
  // dry run: validate the would-be merged dataset without touching public/
  const preview = path.join(ROOT, 'scripts/cache/merged-preview.json');
  fs.writeFileSync(preview, JSON.stringify(merged, null, 2) + '\n');
  execFileSync('node', [path.join(ROOT, 'scripts/validate-data.cjs'), preview], { stdio: 'inherit' });
} else if (mode === 'apply') {
  merged.metadata.lastUpdated = new Date().toISOString().slice(0, 10);
  const [maj, min] = merged.metadata.version.split('.').map(Number);
  if (JSON.stringify(original) !== JSON.stringify({ ...merged, metadata: original.metadata })) merged.metadata.version = `${maj}.${min + 1}.0`;
  else merged.metadata = original.metadata;
  fs.writeFileSync(DATA_FILE, JSON.stringify(merged, null, 2) + '\n');
  console.log(`Merged into public/conan-data.json (${changes.filter(x => x.action !== 'skip').length} changes applied).`);
  execFileSync('node', [path.join(ROOT, 'scripts/validate-data.cjs')], { stdio: 'inherit' });
} else {
  console.error('usage: merge.ts diff | check | apply');
  process.exit(2);
}
