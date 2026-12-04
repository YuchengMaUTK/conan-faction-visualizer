/**
 * Phase 5 gate 1 — build the relationship-event candidates from the hand-written list in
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
 * Usage: npx tsx scripts/relation-events/build.ts
 * Nothing is written to public/ (gate 1).
 */
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { relationshipEventsUpTo } from '../../src/engines/cp.ts';
import { isRevealedAt } from '../../src/engines/spoiler.ts';
import { CANDIDATES, UNMATCHED, CONSIDERED, STATUS_PROPOSAL, EXISTING_STATUS, TEST_NOTES, STATUS_NOTES, type Cand } from './candidates.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'data-candidates/phase5');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8'));
const pages: Record<string, { revid: number }> = JSON.parse(fs.readFileSync(path.join(OUT, 'pages.json'), 'utf-8'));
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

// ---- test points -------------------------------------------------------------------------------
const merged = [...data.relationshipEvents, ...built.map(b => b.record.data)];
const linkVisible = (l: any, point: any) =>
  isRevealedAt(l.revealedAt, point, data.episodeChapterMappings) &&
  [l.source_persona_id, l.target_persona_id].every(p => isRevealedAt(personaReveal[p], point, data.episodeChapterMappings));
function stateAt(a: string, b: string, point: any) {
  const link = findLink(a, b);
  const ids = [relId(link), `rel-${link.target_persona_id.replace(/^p_/, '')}-${link.source_persona_id.replace(/^p_/, '')}`];
  const hist = relationshipEventsUpTo(merged, point, null, data.episodeChapterMappings).filter(e => ids.includes(e.relationshipId));
  const last = hist[hist.length - 1];
  return {
    visible: linkVisible(link, point),
    status: last?.newStatus ?? link.status ?? '（无事件，显示 link 原 label）',
    history: hist.map(e => `${e.newStatus}@${pt({ ch: e.chapterIndex, ep: e.episodeIndex })}`).join(' → ') || '—',
    label: link.label.zh,
  };
}
const TESTS: { title: string; a: string; b: string; points: any[] }[] = [
  { title: '赤井 ↔ 明美', a: 'p_akai_bo', b: 'p_akemi', points: [{ episodeIndex: 100 }, { episodeIndex: 128 }, { episodeIndex: 500 }] },
  { title: '新一 ↔ 兰', a: 'p_shinichi', b: 'p_ran', points: [{ episodeIndex: 600 }, { episodeIndex: 928 }] },
  { title: '降谷 ↔ 赤井', a: 'p_furuya_psb', b: 'p_akai_fbi', points: [{ chapterIndex: 850 }, { chapterIndex: 900 }] },
];
const testRows: string[] = [];
for (const t of TESTS) for (const p of t.points) {
  const s = stateAt(t.a, t.b, p);
  testRows.push(`| ${t.title} | ${p.episodeIndex !== undefined ? `第 ${p.episodeIndex} 集` : `第 ${p.chapterIndex} 话`} | ${s.visible ? '显示' : '**不显示**（关系或身份未揭晓）'} | ${s.visible ? `\`${s.status}\`` : `（数据里是 \`${s.status}\`）`} | ${s.history} |`);
}
fs.writeFileSync(path.join(OUT, 'test-points.json'), JSON.stringify(testRows, null, 2) + '\n');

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
lines.push('# 第五期 B：关系随剧情变化 — 关口 1 候选 diff', '');
lines.push('由 `npx tsx scripts/relation-events/build.ts` 从 `scripts/relation-events/candidates.ts` 生成，请勿手改。没有改 `public/`、schema、engine、界面。', '');
lines.push('读取方式同第一期：`scripts/bo-timeline/mw-client.ts`（同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存不提交）。`scripts/relation-events/fetch.ts` 读第三期名单（`conan-data.json` 的 `roster`，85 人）的人物页，`fetch-extra.ts` 读人物页 Relationships 里 `{{main|…}}` 指向的双人关系页和 Category:Relationships 里双方都在名单上的页面，以及人物 timeline 页。所有页面的 revid 在 `pages.json`。description 是自己写的中文概括。', '');
lines.push('话数/集数按现有约定：`chapterIndex` = 漫画 File 号，`episodeIndex` = 动画集号（日本播出编号）；发生在正篇之前、在回忆中揭示的变化，取 wiki 记载的第一次讲出这段往事的一话/集（同第四期 `revt-bo-s29-01`）。relationshipId 按 `src/engines/cp.ts` 的约定 `rel-<a>-<b>`（persona id 去掉 `p_`），a/b 取现有 link 的 source/target 顺序。', '');
lines.push('## 总览', '');
lines.push(`- 候选 relationshipEvents **${built.length}** 条（现有 4 条不动）：high ${count('high')} / medium ${count('medium')} / low ${count('low')}`);
lines.push(`- 涉及关系 **${byRel.size}** 条（共 304 条 link）`);
lines.push(`- 对不上现有 link 的变化点 **${UNMATCHED.length}** 条（单列在下面和 \`unmatched.json\`，不进候选）`);
lines.push(`- 带 ⚠ 的候选 **${built.filter(b => b.warnings.length).length}** 条（早于 link/身份揭晓点，或同一话/集有多条）`);
lines.push('- 文件：`relationship-events.json`（候选，格式同第一期/第四期：id / kind / data / description / confidence / confidence_reason / source{page, section?, revid, also[]}，同一话/集有多条时另有 `order`）、`unmatched.json`、`pages.json`、`test-points.json`', '');
lines.push('## 一、测试点', '');
lines.push('用"现有 4 条 + 本期候选"、按 CP 面板同样的规则（`relationshipEventsUpTo`：取该点之前、按本模式下的序号排序的最后一条；link 和两端身份都要已揭晓才画）算出来的状态：', '');
lines.push('| 关系 | 时间点 | 关系线 | 状态 | 截至该点的事件 |', '|---|---|---|---|---|', ...testRows, '');
lines.push(...TEST_NOTES, '');
lines.push(`## 二、低置信度候选（${count('low')}）`, '', head, ...sorted.filter(b => b.cand.confidence === 'low').map(row), '');
lines.push(`## 三、其余候选（${count('medium') + count('high')}）`, '', '按置信度（medium 在前）、再按关系分组。', '', head, ...sorted.filter(b => b.cand.confidence !== 'low').map(row), '');
lines.push(`## 四、对不上现有关系的变化点（${UNMATCHED.length}）`, '', '| 双方 | 话 / 集 | 变化 | 为什么对不上 | 来源 |', '|---|---|---|---|---|',
  ...UNMATCHED.map(u => `| ${u.who} | ${pt(u)} | ${u.desc} | ${u.why} | ${u.src.page.replace(/_/g, ' ')} ${revid(u.src.page)} |`), '');
lines.push('## 五、新增 newStatus 的提案', '', '### 现有的值（schema `RelationshipEvent.newStatus` enum）', '',
  '| 值 | 含义 | 现在怎么显示 | 关口 2 打算怎么画 | 现有事件 | 本期候选 |', '|---|---|---|---|---|---|',
  ...EXISTING_STATUS.map(s => `| \`${s.value}\` | ${s.meaning} | ${s.now} | ${s.draw} | ${data.relationshipEvents.filter((e: any) => e.newStatus === s.value).length} | ${statusUse(s.value)} |`), '');
lines.push('### 准备新增的值', '', '| 值 | 含义 | 界面上打算怎么画 | 本期候选 |', '|---|---|---|---|',
  ...STATUS_PROPOSAL.map(s => `| \`${s.value}\` | ${s.meaning} | ${s.draw} | ${statusUse(s.value)} |`), '');
lines.push(...STATUS_NOTES, '');
lines.push(`## 六、看过但没有做成候选的（${CONSIDERED.length}）`, '', '| 关系 | 为什么没做 |', '|---|---|', ...CONSIDERED.map(c => `| ${c.who} | ${c.why} |`), '');
fs.writeFileSync(path.join(OUT, 'DIFF.md'), lines.join('\n'));
const unknown = built.filter(b => ![...EXISTING_STATUS, ...STATUS_PROPOSAL].some(s => s.value === b.cand.status));
if (unknown.length) throw new Error(`status not in proposal: ${unknown.map(u => u.cand.id).join(', ')}`);
console.log(`candidates ${built.length} (low ${count('low')}), relationships ${byRel.size}, unmatched ${UNMATCHED.length}`);
for (const r of testRows) console.log(r);

