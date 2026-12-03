/**
 * Phase 4 gate 1 — validate the hand-written candidates, stamp ids + sources, and write the review files.
 *
 * Usage:
 *   npx tsx scripts/bo-timeline/fetch.ts --limit 39                 # timeline sections (cached)
 *   npx tsx scripts/bo-timeline/phase4/fetch-pages.ts               # supplementary pages (cached)
 *   npx tsx scripts/bo-timeline/phase4/build.ts                     # this script (review files + dry run)
 *   npx tsx scripts/bo-timeline/phase4/build.ts --apply             # gate 2: also write public/conan-data.json
 *
 * Input : data-candidates/phase4/raw/items.json  (groups of raw items, written by reading the cached pages)
 *         data-candidates/phase4/pages.json      (title → revid of every supplementary page)
 * Output: data-candidates/phase4/events.json, relationship-events.json, story-arcs.json,
 *         DIFF.md, POST-1110.md, and a dry-run merged preview in scripts/cache/phase4-preview.json
 *         (validated with scripts/validate-data.cjs). public/conan-data.json is only written with --apply.
 *
 * Base: public/conan-data.json as on main before phase 4 (git merge-base with origin/main), so the
 * script is idempotent after --apply. Gate 2: the reviewer's structural fixes (fixes.ts) are applied
 * to the base first, then the candidates.
 *
 * Same rules as phase 1: validateItems() from candidate-lib.ts (Chinese descriptions, confidence +
 * reason, indices inside the section range, persona belongs to entity), plus phase-4 checks:
 *   - JOIN must carry persona_id
 *   - no duplicate of an existing event (same entity + type + point)
 *   - EXPOSED vs Persona.revealedAt: same point → merged reveal line; other point → listed
 *   - PLOT at a revealedAt point of the same entity → would add a second line next to the reveal
 *   - relationshipId must resolve to an existing link (cp.ts naming: rel-<a>-<b> without "p_")
 */
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { ROOT, PAGE, getSectionWikitext, getRevision } from '../mw-client.ts';
import { parseHeading } from '../parse-lib.ts';
import { validateItems, type Candidate, type Source } from '../candidate-lib.ts';
import { applyCandidates, type Change } from '../apply-lib.ts';
import { applyPhase4Fixes } from './fixes.ts';

const OUT = path.join(ROOT, 'data-candidates/phase4');
const raw = JSON.parse(fs.readFileSync(path.join(OUT, 'raw/items.json'), 'utf-8'));
const pages: Record<string, { revid: number; title: string }> = JSON.parse(fs.readFileSync(path.join(OUT, 'pages.json'), 'utf-8'));
const APPLY = process.argv.includes('--apply');
const baseRef = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: ROOT, encoding: 'utf-8' }).trim();
const BASE = JSON.parse(execFileSync('git', ['show', `${baseRef}:public/conan-data.json`], { cwd: ROOT, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 }));
const FIXED = applyPhase4Fixes(BASE, raw.storyArcs);
const DATA = FIXED.data;

const personaOf = new Map<string, any>();
const entityOf = new Map<string, any>();
for (const e of DATA.entities) { entityOf.set(e.entity_id, e); for (const p of e.personas) personaOf.set(p.persona_id, { ...p, entity_id: e.entity_id }); }
const pname = (id?: string) => (id ? personaOf.get(id)?.name.zh ?? personaOf.get(id)?.name.en ?? id : '');
const ename = (id: string) => entityOf.get(id)?.true_name.zh ?? entityOf.get(id)?.true_name.en ?? id;
const at = (x: any) => `${x.episodeIndex !== undefined ? `ep${x.episodeIndex}` : '—'} / ${x.chapterIndex !== undefined ? `ch${x.chapterIndex}` : '—'}`;
const samePoint = (a: any, b: any) => a.episodeIndex === b.episodeIndex && a.chapterIndex === b.chapterIndex;
const esc = (s: string) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const isTimeline = (t: string) => t.replace(/ /g, '_') === PAGE;
let TIMELINE_REVID = 0;
function pageRef(title: string): { page: string; revid: number } {
  if (isTimeline(title)) return { page: PAGE, revid: TIMELINE_REVID };
  const key = title.replace(/ /g, '_');
  const hit = pages[title] ?? pages[key] ?? Object.values(pages).find((p) => p.title === title);
  if (!hit) throw new Error(`source page "${title}" is not in data-candidates/phase4/pages.json — run fetch-pages.ts "${title}"`);
  return { page: hit.title, revid: hit.revid };
}
const wikiUrl = (page: string, revid: number) => `https://www.detectiveconanworld.com/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}?oldid=${revid}`;

interface Group { key: string; section: number | null; numbered: boolean; title: string; chapters: any; episodes: any; rangeNote?: string; sectionNote?: string; phase1Omission?: boolean; items: Candidate[] }

async function main() {
  const rev = await getRevision();
  TIMELINE_REVID = rev.revid;
  const errors: string[] = [];
  const warnings: string[] = [];
  const groups: Group[] = [];

  for (const g of raw.groups) {
    let title = g.title, chapters = g.range?.chapters, episodes = g.range?.episodes;
    if (g.section !== null) {
      const h = parseHeading((await getSectionWikitext(String(g.section))).split('\n')[0]);
      if (g.numbered) { title = h.title; chapters = h.chapters; episodes = h.episodes; }
      else if (h.numbered) errors.push(`§${g.section}: marked unnumbered but heading has numbers`);
      else title = h.title;
    }
    const base: Source | any = g.section !== null ? { page: PAGE, section: g.section, revid: rev.revid } : null;
    const ctx = { source: base ?? { page: '(post-1110)', section: 0, revid: 0 }, chapters: chapters ?? { start: 0, end: 99999 }, episodes: episodes ?? { start: 0, end: 99999 }, allowNoEpisode: g.key === 'post-1110' };
    const items = g.items.map((it: any) => ({ ...it, description: it.description ?? it.data.description }));
    for (const e of validateItems(items, ctx, DATA)) errors.push(`[${g.key}] ${e}`);
    const n: Record<string, number> = {};
    const stamped: Candidate[] = items.map((it: any) => {
      const prefix = it.kind === 'characterEvent' ? 'evt' : it.kind === 'relationshipEvent' ? 'revt' : it.kind;
      n[prefix] = (n[prefix] ?? 0) + 1;
      const id = `${prefix}-bo-${g.section !== null ? `s${g.section}` : 'p1110'}-${String(n[prefix]).padStart(2, '0')}`;
      const also = (it.sources ?? []).map(pageRef);
      const source: any = base ? { ...base, ...(also.length ? { also } : {}) } : { ...also[0], ...(also.length > 1 ? { also: also.slice(1) } : {}) };
      const out: any = { id, kind: it.kind, data: { id, ...it.data }, description: it.description, confidence: it.confidence, source };
      if (it.persona_id) out.persona_id = it.persona_id;
      if (it.confidence_reason) out.confidence_reason = it.confidence_reason;
      if (it.note) out.note = it.note;
      return out;
    });
    groups.push({ key: g.key, section: g.section, numbered: g.numbered, title, chapters, episodes, rangeNote: g.rangeNote, sectionNote: g.sectionNote, phase1Omission: g.phase1Omission, items: stamped });
  }

  // ---- phase-4 consistency checks ----
  const all = groups.flatMap((g) => g.items.map((c) => ({ g, c })));
  const evs = all.filter((x) => x.c.kind === 'characterEvent');
  const mergedReveal = new Map<string, string>(); // candidate id → personas merged
  for (const { g, c } of evs) {
    const d = c.data;
    if (d.type === 'JOIN' && !c.persona_id) errors.push(`${c.id}: JOIN needs persona_id`);
    if (d.onlyIn) errors.push(`${c.id}: onlyIn is not used in phase 4 (not animated yet = no episodeIndex)`);
    if (d.type === 'FAKE_DEATH') {
      const r = d.revealedAt;
      if (!r) errors.push(`${c.id}: FAKE_DEATH needs revealedAt`);
      else if ((r.chapterIndex ?? Infinity) < (d.chapterIndex ?? -Infinity) || (r.episodeIndex ?? Infinity) < (d.episodeIndex ?? -Infinity)) errors.push(`${c.id}: revealedAt before the event`);
    }
    for (const x of DATA.characterEvents) {
      if (x.entity_id === d.entity_id && x.type === d.type && samePoint(x, d)) errors.push(`${c.id}: duplicates existing ${x.id}`);
      else if (x.entity_id === d.entity_id && x.type !== 'JOIN' && samePoint(x, d)) warnings.push(`${c.id}: same point as existing ${x.id} (${x.type})`);
    }
    const revealed = entityOf.get(d.entity_id).personas.filter((p: any) => p.revealedAt && samePoint(p.revealedAt, d));
    if (d.type === 'EXPOSED' || d.type === 'DEFECT') {
      if (revealed.length) mergedReveal.set(c.id, revealed.map((p: any) => p.persona_id).join(', '));
      const p = c.persona_id ? personaOf.get(c.persona_id) : null;
      if (p?.revealedAt && !samePoint(p.revealedAt, d)) warnings.push(`${c.id}: EXPOSED at ${at(d)} but ${p.persona_id}.revealedAt is ${at(p.revealedAt)}`);
    } else if (revealed.length && d.type === 'PLOT') {
      warnings.push(`${c.id}: PLOT at a revealedAt point of ${revealed.map((p: any) => p.persona_id).join(', ')} — shows as a separate line next to the reveal`);
    }
    void g;
  }
  for (const { c } of all.filter((x) => x.c.kind === 'relationshipEvent')) {
    const ok = DATA.links.some((l: any) => {
      const a = l.source_persona_id.replace(/^p_/, ''), b = l.target_persona_id.replace(/^p_/, '');
      return [`rel-${a}-${b}`, `rel-${b}-${a}`].includes(c.data.relationshipId) && l.type === 'romantic';
    });
    if (!ok) errors.push(`${c.id}: relationshipId ${c.data.relationshipId} does not match a romantic link`);
  }
  if (errors.length) { console.error('INVALID:\n  - ' + errors.join('\n  - ')); process.exit(1); }

  // ---- outputs ----
  const strip = (c: Candidate) => c;
  fs.writeFileSync(path.join(OUT, 'events.json'), JSON.stringify(evs.map((x) => strip(x.c)), null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, 'relationship-events.json'), JSON.stringify(all.filter((x) => x.c.kind === 'relationshipEvent').map((x) => x.c), null, 2) + '\n');
  const arcs = raw.storyArcs.map((a: any, i: number) => {
    const src: any = pageRef(a.source.page);
    if (a.source.section) src.section = a.source.section;
    if (a.source.also) src.also = a.source.also.map((t: string) => (t.startsWith('§') ? { page: PAGE, section: Number(t.slice(1)), revid: rev.revid } : pageRef(t)));
    const label = timelineLabel(a);
    return { id: `arc-c${String(i + 1).padStart(2, '0')}`, name: a.name, description: a.description, ...pick(a, ['startEpisodeIndex', 'startChapterIndex', 'endEpisodeIndex', 'endChapterIndex']), wikiName: a.wikiName, source: src, timelineLabel: label };
  });
  fs.writeFileSync(path.join(OUT, 'story-arcs.json'), JSON.stringify(arcs, null, 2) + '\n');

  // dry-run merge preview (not written to public/)
  const files = groups.map((g) => ({ section: g.section ?? 9999, items: g.items }));
  const report = { sections: groups.filter((g) => g.numbered).map((g) => ({ index: g.section, episodes: g.episodes, chapters: g.chapters })) };
  const { data: merged, changes } = applyCandidates(DATA, files, report);
  merged.metadata.version = '2.3.0';
  const preview = APPLY ? path.join(ROOT, 'public/conan-data.json') : path.join(ROOT, 'scripts/cache/phase4-preview.json');
  fs.writeFileSync(preview, JSON.stringify(merged, null, 2) + (APPLY ? '\n' : ''));
  let validation = '';
  try { validation = execFileSync('node', [path.join(ROOT, 'scripts/validate-data.cjs'), preview], { encoding: 'utf-8' }); }
  catch (e: any) { validation = (e.stdout ?? '') + (e.stderr ?? ''); warnings.push('preview validation FAILED'); }
  const mappings = changes.filter((x) => x.kind === 'episodeChapterMapping');

  writeDiff(groups, arcs, mergedReveal, warnings, validation, mappings, rev.revid, FIXED.changes);
  writePost1110(groups.find((g) => g.key === 'post-1110')!, groups.find((g) => g.section === 51)!);

  const cnt = (t: string) => evs.filter((x) => x.c.data.type === t).length;
  console.log(`events ${evs.length} (PLOT ${cnt('PLOT')}, DEATH ${cnt('DEATH')}, FAKE_DEATH ${cnt('FAKE_DEATH')}, EXPOSED ${cnt('EXPOSED')}, DEFECT ${cnt('DEFECT')}, JOIN ${cnt('JOIN')}), relationshipEvents ${all.filter((x) => x.c.kind === 'relationshipEvent').length}`);
  console.log(`conflicts ${raw.conflicts.length}, low ${all.filter((x) => x.c.confidence === 'low').length}, medium ${all.filter((x) => x.c.confidence === 'medium').length}, arcs ${arcs.length}, post-1110 ${groups.find((g) => g.key === 'post-1110')!.items.length}`);
  if (warnings.length) console.log(`warnings:\n  - ${warnings.join("\n  - ")}`);
  console.log(validation.trim().split('\n').slice(-3).join('\n'));
}

function pick(o: any, keys: string[]) { const r: any = {}; for (const k of keys) if (o[k] !== undefined) r[k] = o[k]; return r; }

/** Which existing storyArc label (timeline) overlaps the candidate's chapter range. */
function timelineLabel(a: any): string {
  const s = a.startChapterIndex, e = a.endChapterIndex ?? a.startChapterIndex;
  const hits = DATA.storyArcs.filter((x: any) => x.startChapterIndex <= e && (x.endChapterIndex ?? 99999) >= s);
  if (!hits.length) return '无对应标签（时间轴这一段没有篇章标签）';
  return hits.map((x: any) => `落在 ${x.id}「${x.name}」（ch${x.startChapterIndex}–${x.endChapterIndex ?? '…'}）内`).join('；');
}

const TYPE_ZH: Record<string, string> = { PLOT: '剧情', DEATH: '死亡', FAKE_DEATH: '假死', EXPOSED: '暴露/揭晓', DEFECT: '叛逃', JOIN: '身份启用', LEAVE: '离开' };
function row(c: Candidate, merged: Map<string, string>) {
  const d = c.data;
  const who = d.entity_id ? `${ename(d.entity_id)}${c.persona_id ? `<br>\`${c.persona_id}\`（${pname(c.persona_id)}）` : ''}` : `\`${d.relationshipId}\``;
  const type = d.type ? `${d.type}<br>${TYPE_ZH[d.type]}` : `${d.newStatus}<br>关系状态`;
  const point = `${at(d)}${d.onlyIn ? `<br>仅${d.onlyIn === 'manga' ? '漫画' : '动画'}` : ''}`;
  const src = [c.source, ...((c.source as any).also ?? [])].filter((s: any) => s?.page).map((s: any) => `${s.section ? `§${s.section} ` : ''}[${s.page}](${wikiUrl(s.page, s.revid)}) ${s.revid}`).join('<br>');
  const notes = [c.confidence_reason ? `*原因：${c.confidence_reason}*` : '', merged.has(c.id) ? `*合并：与 ${merged.get(c.id)} 的 revealedAt 同一点，大事记显示为一行*` : '', c.note ? `*说明：${c.note}*` : ''].filter(Boolean).join('<br>');
  const conf = c.confidence === 'high' ? 'high' : `**${c.confidence}**`;
  return `| ${conf} | ${type} | ${who} | ${point} | ${esc(d.description)}${notes ? `<br>${esc(notes)}` : ''} | ${src} | \`${c.id}\` |`;
}
const HEAD = ['| 置信度 | 类型 | 人物 | 时间点 | 内容 | 来源 (revid) | ID |', '|---|---|---|---|---|---|---|'];
const RANK: Record<string, number> = { low: 0, medium: 1, high: 2 };
const gname = (g: Group) => (g.section !== null ? `§${g.section} ${g.title}` : g.title);

function writeDiff(groups: Group[], arcs: any[], merged: Map<string, string>, warnings: string[], validation: string, mappings: any[], revid: number, fixes: Change[]) {
  const L: string[] = [];
  const all = groups.flatMap((g) => g.items);
  const evs = all.filter((c) => c.kind === 'characterEvent');
  const cnt = (t: string) => evs.filter((c) => c.data.type === t).length;
  L.push('# 第四期：黑衣组织主线后半段数据 diff（关口 1 候选 + 关口 2 验收决定）', '');
  L.push('由 `npx tsx scripts/bo-timeline/phase4/build.ts` 从 `data-candidates/phase4/raw/items.json` 和 `scripts/bo-timeline/phase4/fixes.ts` 生成，请勿手改。关口 1 已通过验收；关口 2 按验收决定修改后，用 `build.ts --apply` 合进了 `public/conan-data.json`（diff 以合并前的 main 为基准）。', '');
  L.push(`主来源：\`${PAGE}\` revid ${revid}，§25–§51（§26 之前第一期已处理）。补充来源：Volume_N 页、各话页面、动画篇章页、人物页和人物 timeline 页，revid 见 \`data-candidates/phase4/pages.json\`。读取方式同第一期：\`scripts/bo-timeline/mw-client.ts\`（同一 User-Agent、≤1 请求/秒、\`scripts/cache/\` 缓存不提交）。description 是自己写的中文概括。`, '');
  L.push('## 总览', '');
  L.push(`- 事件 **${evs.length}** 条：PLOT ${cnt('PLOT')}，DEATH ${cnt('DEATH')}，FAKE_DEATH ${cnt('FAKE_DEATH')}，EXPOSED ${cnt('EXPOSED')}，DEFECT ${cnt('DEFECT')}，JOIN ${cnt('JOIN')}（身份启用，均带 persona_id）`);
  L.push(`- relationshipEvents **${all.filter((c) => c.kind === 'relationshipEvent').length}** 条`);
  L.push(`- 置信度：high ${all.filter((c) => c.confidence === 'high').length} / medium ${all.filter((c) => c.confidence === 'medium').length} / low ${all.filter((c) => c.confidence === 'low').length}`);
  L.push(`- 与已有 revealedAt 冲突：**${raw.conflicts.length}** 处（只列出，没有改）`);
  L.push(`- 与已有揭晓点合并成一行的 EXPOSED：${merged.size} 条（${[...merged.keys()].map((k) => `\`${k}\``).join('、')}）`);
  L.push(`- 候选新篇章 **${arcs.length}** 个（不写进数据）；1110 话以后的事件 **${groups.find((g) => g.key === 'post-1110')!.items.length}** 条，清单见 \`POST-1110.md\``);
  L.push('- 文件：`events.json`（事件）、`relationship-events.json`、`story-arcs.json`（候选篇章），格式同第一期 `section-*.json`（id / kind / data / persona_id / description / confidence / confidence_reason / source{page, section, revid, also[]}）', '');
  L.push('合并预演（`scripts/cache/phase4-preview.json`，用第一期 `applyCandidates` 合并后跑 `node scripts/validate-data.cjs`）：', '', '```', validation.trim(), '```', '');

  L.push(`## 一、与已有 revealedAt 冲突（${raw.conflicts.length}）`, '');
  L.push('wiki 写的揭晓话数和我们记的不一样。每处后面是验收人的决定。', '');
  for (const x of raw.conflicts) {
    L.push(`### §${x.section} · \`${x.target}\` — 我们：${at(x.ours)}`, '');
    L.push('| wiki 页面 | 位置 | 写的是 |', '|---|---|---|');
    for (const w of x.wiki) { const r = pageRef(w.page); L.push(`| [${r.page}](${wikiUrl(r.page, r.revid)}) ${r.revid} | ${esc(w.where)} | ${esc(w.says)} |`); }
    L.push('', `${x.note}`, '', `**验收决定：** ${x.decision ?? '（无）'}`, '');
  }
  L.push(`## 关口 2：按验收决定应用的修改（${fixes.length}）`, '');
  L.push('| ID | 类型 | 内容 |', '|---|---|---|', ...fixes.map((f) => `| \`${f.candidateId}\` | ${f.kind} | ${esc(f.summary)}${f.note ? `<br>*说明：${esc(f.note)}*` : ''} |`), '');
  L.push('代码侧（同一个 PR）：CharacterEvent.revealedAt（FAKE_DEATH 揭晓前按死亡显示）、带 persona_id 的 JOIN / DEATH / FAKE_DEATH 只作用于该身份、动画模式下只有话数且超出最后一条集话映射的事件不显示、StoryArc.level（level 2 只作气泡副标题和大事记小节标题）、带代号的黑方身份 JOIN 可以早于 first_appearance（File 793 之前波本画成剪影）。', '');

  const nonHigh = groups.map((g) => ({ g, xs: [...g.items].filter((c) => c.confidence !== 'high').sort((a, b) => RANK[a.confidence] - RANK[b.confidence]) })).filter((x) => x.xs.length);
  L.push(`## 二、低置信度条目（low ${all.filter((c) => c.confidence === 'low').length} / medium ${all.filter((c) => c.confidence === 'medium').length}，按小节）`, '');
  for (const { g, xs } of nonHigh) { L.push(`### ${gname(g)}`, '', ...HEAD, ...xs.map((c) => row(c, merged)), ''); }

  L.push('## 三、按小节的完整清单', '');
  for (const g of groups) {
    L.push(`### ${gname(g)}${g.numbered ? '' : '（无编号小节）'}`, '');
    if (g.chapters) L.push(`范围：漫画 ${g.chapters.start}–${g.chapters.end}，动画 ${g.episodes.start}–${g.episodes.end}${g.numbered ? '（取自小节标题）' : ''}。${g.rangeNote ?? ''}`, '');
    else if (g.rangeNote) L.push(g.rangeNote, '');
    if (g.sectionNote) L.push(`*${g.sectionNote}*`, '');
    L.push(g.items.length ? [...HEAD, ...g.items.map((c) => row(c, merged))].join('\n') : '（无新事件）', '');
  }
  if (warnings.length) L.push('### 脚本检查提示', '', ...warnings.map((w) => `- ${w}`), '');
  if (mappings.length) {
    L.push('### 集话映射（合并时按第一期做法自动加：每个带编号小节的起始集 ↔ 起始话）', '');
    L.push('| 映射 | 小节 |', '|---|---|', ...mappings.map((m: any) => `| ${m.summary} | §${m.section} |`), '');
  }

  L.push(`## 四、候选新篇章（${arcs.length}，只列出，不写进 storyArcs）`, '');
  L.push('现有 storyArcs 13 个。下面按 wiki 的主线小节 / 案件名补缺；\"时间轴标签\" 一栏是这一段在现有时间轴篇章标签里的位置。', '');
  L.push('| ID | 名称 | 动画 | 漫画 | wiki 名称 | 来源 (revid) | 与时间轴标签的对应 |', '|---|---|---|---|---|---|---|');
  for (const a of arcs) {
    const eps = a.startEpisodeIndex ? `${a.startEpisodeIndex}–${a.endEpisodeIndex}` : '未动画化';
    const srcs = [a.source, ...(a.source.also ?? [])].map((s: any) => `${s.section ? `§${s.section} ` : ''}${s.page} ${s.revid}`).join('<br>');
    L.push(`| \`${a.id}\` | ${a.name}<br>*${esc(a.description)}* | ${eps} | ${a.startChapterIndex}–${a.endChapterIndex} | ${esc(a.wikiName)} | ${srcs} | ${a.timelineLabel} |`);
  }
  L.push('', '已有篇章与 wiki 的对照：', '', ...raw.arcNotes.map((n: string) => `- ${n}`), '');

  L.push('## 五、无编号小节与第一期遗漏', '');
  L.push('Black_Organization_timeline 的这些小节和带编号小节同级（level 3），标题里没有话数，不属于任何父小节，没有可并入的父小节（第一期 §6、§7 那种 level 4 子小节在 §26 之后没有出现）。处理方式：', '');
  L.push('| 小节 | 标题 | 正文 | 处理 |', '|---|---|---|---|');
  for (const g of groups.filter((x) => !x.numbered && x.section !== null)) {
    L.push(`| §${g.section} | ${esc(g.title)} | ${g.items.length ? '有' : g.chapters ? '一行' : '空'} | ${g.items.length ? `按补充来源定话数，补 ${g.items.length} 条（${g.rangeNote}）` : esc(g.rangeNote ?? '无事件')}${g.phase1Omission ? ' **第一期遗漏**' : ''} |`);
  }
  L.push('', '**第一期实际处理到 §26**（前 20 个带编号小节：§4、§5、§8–§24、§26），§20 到 §26 之间的带编号小节没有遗漏。唯一跳过的是 §25「Boss\'s phone number」（无话数，第一期按\"无编号\"跳过），它讲的是柯南破解老板号码，属于主线，本期补了 1 条（`evt-bo-s25-01`）。', '');
  L.push('另外，§29、§31、§51 在 wiki 上只有标题没有正文，事件全部取自补充来源（已在各条 source.also 里列出）。', '');

  L.push('## 六、需要验收人决定的问题', '');
  for (const q of raw.questions ?? []) L.push(`- ${q}`);
  L.push('');
  fs.writeFileSync(path.join(OUT, 'DIFF.md'), L.join('\n'));
}

function writePost1110(post: Group, s51: Group) {
  const L: string[] = [];
  L.push('# 1110 话以后补了哪些事件', '');
  L.push('`Black_Organization_timeline`（revid 见 DIFF.md）最晚只写到 File 1109（§51 Hunting Asaka，且该节正文为空）。下面是从补充来源补的 File 1110 以后的主线事件，数据里最新是漫画 File 1169、动画第 1221 集。File 1144 以后还没有动画化，这些事件只带 chapterIndex、标 `onlyIn: "manga"`。', '');
  L.push('| ID | 时间点 | 人物 | 类型 | 内容 | 来源（page + revid） |', '|---|---|---|---|---|---|');
  for (const c of post.items) {
    const srcs = [c.source, ...((c.source as any).also ?? [])].map((s: any) => `[${s.page}](${wikiUrl(s.page, s.revid)}) ${s.revid}`).join('<br>');
    L.push(`| \`${c.id}\` | ${at(c.data)}${c.data.onlyIn ? '（仅漫画）' : ''} | ${ename(c.data.entity_id)}（${pname(c.persona_id)}） | ${c.data.type} | ${esc(c.data.description)} | ${srcs} |`);
  }
  L.push('', `共 ${post.items.length} 条。另：§51（1103–1109）的 ${s51.items.length} 条同样全部来自补充来源，列在 DIFF.md §51。`, '');
  L.push('## 看过但没有补的', '');
  for (const s of raw.post1110Skipped ?? []) L.push(`- ${s}`);
  L.push('');
  fs.writeFileSync(path.join(OUT, 'POST-1110.md'), L.join('\n'));
}

main().catch((e) => { console.error(e); process.exit(1); });
