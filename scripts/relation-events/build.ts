/**
 * Phase 5 — build the relationship-event candidates from the hand-written list in
 * scripts/relation-events/candidates.ts (read from the wiki pages fetched by fetch.ts / fetch-extra.ts).
 *
 * - matches every candidate to one of the existing links (either persona order) and derives
 *   relationshipId the way src/engines/cp.ts does ("rel-<a>-<b>", persona ids without "p_");
 * - fills source.revid from data-candidates/phase5/pages.json;
 * - checks ordering problems (event earlier than the link's revealedAt, ties at the same point);
 * - evaluates the acceptance test points with the same filter the CP panel uses
 *   (relationshipEventsUpTo from src/engines/cp.ts) on top of the existing 4 events;
 * - writes data-candidates/phase5/{relationship-events.json, unmatched.json, DIFF.md}.
 *
 * Gate 2: the reviewer's decisions are applied first (GATE2_FIXES: link revealedAt / label / source,
 * the new p_akai_fbi ↔ p_gin link, revt-002, order on revt-bo-s29-01), then the candidates are added.
 * The build is idempotent: events with the `revt5-` prefix already in public/ are dropped and rebuilt.
 *
 * Usage: npx tsx scripts/relation-events/build.ts [--apply]   (--apply writes public/conan-data.json)
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { relationshipEventsUpTo } from '../../src/engines/cp.ts';
import { isRevealedAt, filterLinksBySpoiler } from '../../src/engines/spoiler.ts';
import { computeSnapshot } from '../../src/engines/event-engine.ts';
import { buildScene, snapshotStates } from '../../src/engines/scene.ts';
import { linkStatesAt, linkKey } from '../../src/engines/relationship-engine.ts';
import { CANDIDATES, UNMATCHED, CONSIDERED, STATUS_PROPOSAL, EXISTING_STATUS, TEST_NOTES, STATUS_NOTES, GATE2_FIXES, type Cand } from './candidates.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'data-candidates/phase5');
const DATA_FILE = path.join(ROOT, 'public/conan-data.json');
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const pages: Record<string, { revid: number }> = JSON.parse(fs.readFileSync(path.join(OUT, 'pages.json'), 'utf-8'));
const APPLY = process.argv.includes('--apply');
// idempotent: drop what an earlier --apply added, then re-apply the gate-2 fixes
data.relationshipEvents = data.relationshipEvents.filter((e: any) => !e.id.startsWith('revt5-'));
const fixLog = GATE2_FIXES.map((f) => ({ ...f, result: f.apply(data, (page: string) => revid(page)) }));
const WIKI = 'https://www.detectiveconanworld.com/wiki/';

const personaName: Record<string, string> = {};
const personaReveal: Record<string, any> = {};
for (const e of data.entities) for (const p of e.personas) { personaName[p.persona_id] = p.name.zh; personaReveal[p.persona_id] = p.revealedAt; }

function revid(page: string): number {
  const key = page.replace(/_/g, ' ');
  const hit = pages[key] ?? pages[page];
  if (!hit) throw new Error(`no revid for page ${page} — fetch it first`);
  return hit.revid;
}
const findLink = (a: string, b: string) =>
  data.links.find((l: any) => (l.source_persona_id === a && l.target_persona_id === b) || (l.source_persona_id === b && l.target_persona_id === a));
const relId = (l: any) => `rel-${l.source_persona_id.replace(/^p_/, '')}-${l.target_persona_id.replace(/^p_/, '')}`;
const pt = (c: { ep?: number; ch?: number }) => [c.ch !== undefined ? `ch${c.ch}` : null, c.ep !== undefined ? `ep${c.ep}` : null].filter(Boolean).join(' / ');
const cmpCh = (a?: { chapterIndex?: number }, ch?: number) => a?.chapterIndex !== undefined && ch !== undefined && ch < a.chapterIndex;
const cmpEp = (a?: { episodeIndex?: number }, ep?: number) => a?.episodeIndex !== undefined && ep !== undefined && ep < a.episodeIndex;

interface Built { cand: Cand; link: any; record: any; warnings: string[] }
const built: Built[] = [];
for (const c of CANDIDATES) {
  const link = findLink(c.a, c.b);
  if (!link) throw new Error(`${c.id}: no link ${c.a} ↔ ${c.b} (move it to UNMATCHED)`);
  const data_: any = { id: c.id, relationshipId: relId(link) };
  if (c.ep !== undefined) data_.episodeIndex = c.ep;
  if (c.ch !== undefined) data_.chapterIndex = c.ch;
  data_.newStatus = c.status;
  data_.description = c.desc;
  const warnings: string[] = [];
  if (cmpCh(link.revealedAt, c.ch) || cmpEp(link.revealedAt, c.ep))
    warnings.push(`早于这条关系的 revealedAt（${pt({ ch: link.revealedAt.chapterIndex, ep: link.revealedAt.episodeIndex })}），按现有过滤规则在揭晓前看不到`);
  for (const p of [c.a, c.b]) if (cmpCh(personaReveal[p], c.ch) || cmpEp(personaReveal[p], c.ep))
    warnings.push(`早于 ${personaName[p]}（${p}）的 revealedAt`);
  const record = {
    id: c.id,
    kind: 'relationshipEvent',
    data: data_,
    description: c.desc,
    confidence: c.confidence,
    source: { page: c.src.page, ...(c.src.section ? { section: c.src.section } : {}), revid: revid(c.src.page), also: (c.also ?? []).map(p => ({ page: p, revid: revid(p) })) },
    confidence_reason: c.reason,
    ...(c.order !== undefined ? { order: c.order } : {}),
  };
  built.push({ cand: c, link, record, warnings });
}
// ties: several events of one relationship at the same point (ordering then relies on array order)
const byRel = new Map<string, Built[]>();
for (const b of built) byRel.set(b.record.data.relationshipId, [...(byRel.get(b.record.data.relationshipId) ?? []), b]);
for (const [, list] of byRel) for (const b of list) {
  const twins = list.filter(o => o !== b && o.cand.ch === b.cand.ch && o.cand.ep === b.cand.ep);
  if (twins.length) b.warnings.push(`与 ${twins.map(t => t.cand.id).join('、')} 同一话/集，先后靠数组顺序（order 字段）`);
}

fs.writeFileSync(path.join(OUT, 'relationship-events.json'), JSON.stringify(built.map(b => b.record), null, 2) + '\n');
fs.writeFileSync(path.join(OUT, 'unmatched.json'), JSON.stringify(UNMATCHED.map(u => ({ ...u, source: { page: u.src.page, revid: revid(u.src.page) } })), null, 2) + '\n');

// ---- merged dataset + test points (same pipeline as the app: snapshot → spoiler-filtered links → scene) ----
data.relationshipEvents.push(...built.map(b => b.record.data));
if (APPLY) {
  data.metadata.version = '2.4.0';
  data.metadata.lastUpdated = '2026-12-04';
}
const sceneAt = (point: any) => buildScene(
  data, snapshotStates(computeSnapshot(data, point)), filterLinksBySpoiler(data.links, point, null, data.episodeChapterMappings), point,
  { factionFilters: {}, linkState: (() => { const m = linkStatesAt(data, point, null); return (l: any) => m.get(linkKey(l)); })() });
function stateAt(a: string, b: string, point: any) {
  const scene = sceneAt(point);
  const na = scene.personaNode.get(a), nb = scene.personaNode.get(b);
  const edge = scene.edges.find(e => (e.source === na && e.target === nb) || (e.source === nb && e.target === na));
  const link = findLink(a, b);
  const st = linkStatesAt(data, point, null).get(linkKey(link));
  return { edge, history: st?.history.map(e => `${e.newStatus}@${pt({ ch: e.chapterIndex, ep: e.episodeIndex })}`).join(' → ') || '—' };
}
const TESTS: { title: string; a: string; b: string; points: any[] }[] = [
  { title: '赤井 ↔ 明美', a: 'p_akai_bo', b: 'p_akemi', points: [{ episodeIndex: 100 }, { episodeIndex: 128 }, { episodeIndex: 500 }] },
  { title: '新一 ↔ 兰', a: 'p_shinichi', b: 'p_ran', points: [{ episodeIndex: 600 }, { episodeIndex: 928 }] },
  { title: '降谷 ↔ 赤井', a: 'p_furuya_psb', b: 'p_akai_fbi', points: [{ chapterIndex: 850 }, { chapterIndex: 900 }, { chapterIndex: 940 }] },
  { title: '赤井 ↔ 柯南', a: 'p_akai_fbi', b: 'p_conan', points: [{ episodeIndex: 600 }, { chapterIndex: 823 }, { chapterIndex: 824 }] },
];
const testRows: string[] = [];
for (const t of TESTS) for (const p of t.points) {
  const { edge, history } = stateAt(t.a, t.b, p);
  const when = p.episodeIndex !== undefined ? `第 ${p.episodeIndex} 集` : `第 ${p.chapterIndex} 话`;
  testRows.push(edge
    ? `| ${t.title} | ${when} | 画出 | ${edge.status ? `\`${edge.status}\`（${edge.statusLabel}）` : '—（基础样式）'}${edge.dead ? '，一端已故 → 淡灰' : ''} | ${edge.label} | ${history} |`
    : `| ${t.title} | ${when} | **不画**（关系或身份未揭晓） | — | — | ${history} |`);
}
fs.writeFileSync(path.join(OUT, 'test-points.json'), JSON.stringify(testRows, null, 2) + '\n');
if (APPLY) fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n');

// ---- DIFF.md -----------------------------------------------------------------------------------
const confOrder: Record<string, number> = { low: 0, medium: 1, high: 2 };
const sorted = [...built].sort((x, y) => confOrder[x.cand.confidence] - confOrder[y.cand.confidence]);
const count = (c: string) => built.filter(b => b.cand.confidence === c).length;
const statusUse = (s: string) => built.filter(b => b.cand.status === s).length;
const row = (b: Built) => {
  const c = b.cand; const r = b.record;
  const src = [`[${c.src.page.replace(/_/g, ' ')}](${WIKI}${c.src.page.replace(/ /g, '_')}?oldid=${r.source.revid}) ${r.source.revid}${c.src.section ? ` §${c.src.section}` : ''}`,
    ...r.source.also.map((a: any) => `[${a.page.replace(/_/g, ' ')}](${WIKI}${a.page.replace(/ /g, '_')}?oldid=${a.revid}) ${a.revid}`)].join('<br>');
  return `| \`${c.id}\` | ${personaName[c.a]} ↔ ${personaName[c.b]}<br>\`${r.data.relationshipId}\`<br>「${b.link.label.zh}」 | ${pt(c)} | \`${c.status}\` | ${c.desc} | ${c.confidence} | ${c.reason}${b.warnings.length ? `<br>⚠ ${b.warnings.join('；')}` : ''} | ${src} |`;
};
const head = '| ID | 关系 | 话 / 集 | newStatus | 描述 | 置信度 | 说明 | 来源 |\n|---|---|---|---|---|---|---|---|';
const lines: string[] = [];
lines.push('# 第五期 B：关系随剧情变化 — 候选 diff（关口 1 候选 + 关口 2 验收决定）', '');
lines.push('由 `npx tsx scripts/relation-events/build.ts` 从 `scripts/relation-events/candidates.ts` 生成，请勿手改。关口 1 已通过验收；关口 2 按验收决定修改候选后，用 `build.ts --apply` 合进了 `public/conan-data.json`（可重复运行：先去掉已合入的 `revt5-*` 再重建）。', '');
lines.push('## 关口 2：按验收决定应用的修改', '', '| ID | 内容 |', '|---|---|', ...fixLog.map(f => `| \`${f.id}\` | ${f.summary}${f.result ? `（${f.result}）` : ''} |`), '');
lines.push('验收决定删掉的候选：`revt5-kir-fbi-captured`（CAPTURED 不加；基尔被 FBI 带走已由 evt-bo-s26-02 记录）、`revt5-furuya-akai-truce`、`revt5-amuro-conan-allied`、`revt5-kir-gin-mole`、`revt5-heiji-kazuha-dating`（平次↔和叶只保留 CONFESSED）。死亡自动变灰：按场景节点的状态（读者已知死亡；FAKE_DEATH 揭晓前算死亡、揭晓后恢复）在引擎里算，不写成事件；有 ENDED_BY_DEATH 事件的关系以事件标签为准。', '');
lines.push('读取方式同第一期：`scripts/bo-timeline/mw-client.ts`（同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存不提交）。`scripts/relation-events/fetch.ts` 读第三期名单（`conan-data.json` 的 `roster`，85 人）的人物页，`fetch-extra.ts` 读人物页 Relationships 里 `{{main|…}}` 指向的双人关系页和 Category:Relationships 里双方都在名单上的页面，以及人物 timeline 页。所有页面的 revid 在 `pages.json`。description 是自己写的中文概括。', '');
lines.push('话数/集数按现有约定：`chapterIndex` = 漫画 File 号，`episodeIndex` = 动画集号（日本播出编号）；发生在正篇之前、在回忆中揭示的变化，取 wiki 记载的第一次讲出这段往事的一话/集（同第四期 `revt-bo-s29-01`）。relationshipId 按 `src/engines/cp.ts` 的约定 `rel-<a>-<b>`（persona id 去掉 `p_`），a/b 取现有 link 的 source/target 顺序。', '');
lines.push('## 总览', '');
lines.push(`- 合入的 relationshipEvents **${built.length}** 条（现有 4 条保留，按验收决定改了 2 条）：high ${count('high')} / medium ${count('medium')} / low ${count('low')}`);
lines.push(`- 涉及关系 **${byRel.size}** 条（共 ${data.links.length} 条 link）`);
lines.push(`- 对不上现有 link 的变化点 **${UNMATCHED.length}** 条（单列在下面和 \`unmatched.json\`，不进候选）`);
lines.push(`- 带 ⚠ 的候选 **${built.filter(b => b.warnings.length).length}** 条（早于 link/身份揭晓点，或同一话/集有多条）`);
lines.push('- 文件：`relationship-events.json`（候选，格式同第一期/第四期：id / kind / data / description / confidence / confidence_reason / source{page, section?, revid, also[]}，同一话/集有多条时另有 `order`）、`unmatched.json`、`pages.json`、`test-points.json`', '');
lines.push('## 一、测试点', '');
lines.push('合并后的数据、和界面同一条管线（快照 → 防剧透过滤 link → `buildScene` + `linkStatesAt`）算出来的结果：', '');
lines.push('| 关系 | 时间点 | 关系线 | 状态 | 线上 label | 截至该点的事件 |', '|---|---|---|---|---|---|', ...testRows, '');
lines.push(...TEST_NOTES, '');
lines.push(`## 二、低置信度候选（${count('low')}）`, '', head, ...sorted.filter(b => b.cand.confidence === 'low').map(row), '');
lines.push(`## 三、其余候选（${count('medium') + count('high')}）`, '', '按置信度（medium 在前）、再按关系分组。', '', head, ...sorted.filter(b => b.cand.confidence !== 'low').map(row), '');
lines.push(`## 四、对不上现有关系的变化点（${UNMATCHED.length}）`, '', '| 双方 | 话 / 集 | 变化 | 为什么对不上 | 来源 |', '|---|---|---|---|---|',
  ...UNMATCHED.map(u => `| ${u.who} | ${pt(u)} | ${u.desc} | ${u.why} | ${u.src.page.replace(/_/g, ' ')} ${revid(u.src.page)} |`), '');
lines.push('## 五、newStatus', '', '### 现有的值（schema `RelationshipEvent.newStatus` enum）', '',
  '| 值 | 含义 | 现在怎么显示 | 关口 2 打算怎么画 | 现有事件 | 本期候选 |', '|---|---|---|---|---|---|',
  ...EXISTING_STATUS.map(s => `| \`${s.value}\` | ${s.meaning} | ${s.now} | ${s.draw} | ${data.relationshipEvents.filter((e: any) => !e.id.startsWith('revt5-') && e.newStatus === s.value).length} | ${statusUse(s.value)} |`), '');
lines.push('### 新增的值（验收已接受；CAPTURED 未接受）', '', '| 值 | 含义 | 界面上怎么画 | 本期事件 |', '|---|---|---|---|',
  ...STATUS_PROPOSAL.map(s => `| \`${s.value}\` | ${s.meaning} | ${s.draw} | ${statusUse(s.value)} |`), '');
lines.push(...STATUS_NOTES, '');
lines.push(`## 六、看过但没有做成候选的（${CONSIDERED.length}）`, '', '| 关系 | 为什么没做 |', '|---|---|', ...CONSIDERED.map(c => `| ${c.who} | ${c.why} |`), '');
fs.writeFileSync(path.join(OUT, 'DIFF.md'), lines.join('\n'));
const unknown = built.filter(b => ![...EXISTING_STATUS, ...STATUS_PROPOSAL].some(s => s.value === b.cand.status));
if (unknown.length) throw new Error(`status not in proposal: ${unknown.map(u => u.cand.id).join(', ')}`);
console.log(`candidates ${built.length} (low ${count('low')}), relationships ${byRel.size}, unmatched ${UNMATCHED.length}`);
for (const r of testRows) console.log(r);

