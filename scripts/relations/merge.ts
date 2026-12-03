/**
 * Phase 3 — relations encyclopedia: build candidates, review diff, merge.
 *
 * Usage:
 *   npx tsx scripts/relations/merge.ts diff    # writes data-candidates/phase3/{relations.json,DIFF.md} and a validated preview
 *   npx tsx scripts/relations/merge.ts diff --base <old data.json> --base-app <old appearances.json>  # same, against the pre-merge files
 *   npx tsx scripts/relations/merge.ts apply   # writes public/conan-data.json + public/appearances.json (only after review!)
 *
 * Inputs (all under data-candidates/phase3/):
 *   fixes.json      structural fixes (entity merges, new personas/entities, name fixes, link patch)
 *   relations.tsv   hand-written relation candidates, one per line, read from the wiki pages in
 *                   scripts/cache/relations/ (run fetch.ts first). Columns:
 *                   id | source persona | target persona | type | 中文 label | English label | wiki page | reveal | confidence | note
 *                   reveal = "fa" (later of the two characters' wiki first appearances),
 *                            "ch=N;ep=M" (explicit, from the wiki text quoted in the note), or "none" (movie-only / no index)
 *   groups.json     character groups
 *   proposals.json  faction / canon corrections that are listed in DIFF.md but NOT applied
 *   roster.json     the 85 main characters (coverage check)
 * Preview: scripts/cache/phase3-preview.json (+ phase3-appearances-preview.json), validated with scripts/validate-data.cjs.
 */
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { ROOT, CACHE_DIR } from '../bo-timeline/mw-client.ts';

const mode = process.argv[2] ?? 'diff';
const P3 = path.join(ROOT, 'data-candidates/phase3');
const DATA_FILE = path.join(ROOT, 'public/conan-data.json');
const APP_FILE = path.join(ROOT, 'public/appearances.json');
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, 'utf-8'));

// --base <data.json> --base-app <appearances.json>: rebuild the diff against the pre-merge files
// (e.g. `git show origin/main:public/conan-data.json`) after `apply` has been run once.
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
if (mode === 'apply' && arg('--base')) throw new Error('apply always starts from public/conan-data.json');
const base = readJson(arg('--base') ?? DATA_FILE);
const baseApp = readJson(arg('--base-app') ?? APP_FILE);
const fixes = readJson(path.join(P3, 'fixes.json'));
const groups = readJson(path.join(P3, 'groups.json')).groups;
const proposals = readJson(path.join(P3, 'proposals.json'));
const roster: { entity: string; group: string }[] = readJson(path.join(P3, 'roster.json')).roster;
const pages: Record<string, { entity: string; revid: number; title: string }> = readJson(path.join(ROOT, 'data-candidates/phase3-pages.json'));

type Conf = 'high' | 'medium' | 'low';
interface Change { id: string; kind: string; confidence: Conf; summary: string; why?: string; section?: string }
const changes: Change[] = [];
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const data = clone(base);
const app = clone(baseApp);
const entity = (id: string) => {
  const e = data.entities.find((x: any) => x.entity_id === id);
  if (!e) throw new Error(`unknown entity ${id}`);
  return e;
};
const personaOwner = () => {
  const m = new Map<string, any>();
  for (const e of data.entities) for (const p of e.personas) m.set(p.persona_id, e);
  return m;
};

// ---------------------------------------------------------------- fixes
for (const op of fixes.ops) {
  const ch = (summary = op.summary, confidence: Conf = op.confidence, why = op.why) =>
    changes.push({ id: op.id, kind: op.op, confidence, summary, why });
  switch (op.op) {
    case 'mergeEntity': {
      const from = entity(op.from), into = entity(op.into);
      for (const p of from.personas) into.personas.push(p);
      Object.assign(into, op.entityPatch ?? {});
      for (const [pid, patch] of Object.entries(op.personaPatch ?? {})) Object.assign(into.personas.find((p: any) => p.persona_id === pid), patch);
      const moved: string[] = [];
      for (const ev of data.characterEvents.filter((x: any) => x.entity_id === op.from)) {
        const spec = (op.events ?? []).find((s: any) => s.id === ev.id);
        if (!spec) throw new Error(`${op.id}: event ${ev.id} of ${op.from} has no assignment`);
        ev.entity_id = op.into;
        ev.persona_id = spec.persona_id;
        moved.push(ev.id);
        changes.push({ id: `${op.id}:${ev.id}`, kind: 'moveEvent', confidence: spec.confidence, summary: `事件 ${ev.id}（${ev.type} ep${ev.episodeIndex ?? '—'}/ch${ev.chapterIndex ?? '—'}「${ev.description}」）改挂 ${op.into} / ${spec.persona_id}`, why: spec.why });
      }
      data.entities = data.entities.filter((x: any) => x.entity_id !== op.from);
      for (const g of [data.relationshipEvents, data.storyArcs]) if (JSON.stringify(g).includes(op.from)) throw new Error(`${op.id}: ${op.from} still referenced`);
      if (op.appearances === 'union' && app.characters[op.from]) {
        const a = app.characters[op.from], b = (app.characters[op.into] ??= { episodes: [], chapters: [] });
        for (const k of ['episodes', 'chapters']) b[k] = [...new Set([...(b[k] ?? []), ...(a[k] ?? [])])].sort((x: number, y: number) => x - y);
        delete app.characters[op.from];
        changes.push({ id: `${op.id}:appearances`, kind: 'appearances', confidence: op.appearancesConfidence ?? 'high', summary: `appearances.json：${op.from} 的出场列表并入 ${op.into}（并集）`, why: op.appearancesWhy });
      }
      ch(`${op.summary}；改挂事件 ${moved.length} 条，指向 ${op.from} 的关系 0 条（原数据里没有）`);
      break;
    }
    case 'patchEvent': {
      const ev = data.characterEvents.find((x: any) => x.id === op.event);
      const old = `${ev.type} ep${ev.episodeIndex}/ch${ev.chapterIndex}「${ev.description}」`;
      Object.assign(ev, op.patch);
      ch(`${op.summary}（原：${old}）`);
      break;
    }
    case 'addPersona': {
      const e = entity(op.entity);
      e.personas.push(op.persona);
      Object.assign(e, op.entityPatch ?? {});
      for (const [pid, patch] of Object.entries(op.personaPatch ?? {})) Object.assign(e.personas.find((p: any) => p.persona_id === pid), patch);
      ch();
      break;
    }
    case 'addEntity':
    case 'addEntities': {
      for (const e of op.entities ?? [op.entity]) data.entities.push(e);
      for (const ev of op.events ?? []) data.characterEvents.push(ev);
      ch();
      break;
    }
    case 'renameZh': {
      for (const it of op.items) {
        const e = entity(it.entity), old = e.true_name.zh;
        e.true_name.zh = it.zh;
        for (const p of e.personas) if (p.name.zh === old) p.name.zh = it.zh;
        changes.push({ id: `${op.id}:${it.entity}`, kind: 'renameZh', confidence: op.confidence, summary: `${it.entity}：${old} → ${it.zh}`, why: it.why });
      }
      break;
    }
    case 'patchNames': {
      for (const it of op.items) {
        const e = entity(it.entity), old = e.true_name.ja;
        for (const n of [e.true_name, ...e.personas.filter((p: any) => p.name.ja === old || p.name.ja === undefined).map((p: any) => p.name)]) {
          n.ja = it.ja;
          if (it.ja_romaji) n.ja_romaji = it.ja_romaji;
        }
        if (it.nickname) (e.nicknames ??= []).push(it.nickname);
        changes.push({ id: `${op.id}:${it.entity}`, kind: 'patchNames', confidence: op.confidence, summary: `${it.entity} name.ja：${JSON.stringify(old ?? null)} → 「${it.ja}」`, why: it.why });
      }
      break;
    }
    case 'patchLink': {
      const m = op.match;
      const l = data.links.find((x: any) => x.type === m.type && [x.source_persona_id, x.target_persona_id].sort().join() === [m.source, m.target].sort().join());
      if (!l) throw new Error(`${op.id}: link not found`);
      Object.assign(l, op.patch);
      ch();
      break;
    }
    case 'patchPersonas': {
      const own = personaOwner();
      for (const it of op.items) {
        const e = own.get(it.persona);
        if (!e) throw new Error(`${op.id}: unknown persona ${it.persona}`);
        const p = e.personas.find((x: any) => x.persona_id === it.persona);
        const old = `${p.faction}${p.sub_faction ? ' / ' + p.sub_faction : ''}`;
        for (const [k, v] of Object.entries(it.patch)) { if (v === null) delete p[k]; else p[k] = v; }
        changes.push({ id: `${op.id}:${it.persona}`, kind: 'faction', confidence: op.confidence, summary: `${it.persona}（${p.name.zh}）：${old} → ${p.faction}${p.sub_faction ? ' / ' + p.sub_faction : ''}` });
      }
      break;
    }
    case 'patchEntities': {
      for (const it of op.items) {
        Object.assign(entity(it.entity), it.patch);
        changes.push({ id: `${op.id}:${it.entity}`, kind: 'canon', confidence: op.confidence, summary: `${it.entity}（${entity(it.entity).true_name.zh}）：${JSON.stringify(it.patch)}` });
      }
      break;
    }
    case 'note':
      ch();
      break;
    default:
      throw new Error(`unknown op ${op.op}`);
  }
}

// ---------------------------------------------------------------- first appearances (wiki infobox)
const pageOf = new Map<string, string>();
for (const [t, v] of Object.entries(pages)) pageOf.set(v.entity, t);
// Messy infobox values resolved by hand (each from the same infobox field; see DIFF.md).
const FA_OVERRIDE: Record<string, { ch?: number; ep?: number; why: string }> = {
  e_takagi: { ch: 171, ep: 66, why: 'infobox: Episode 21 (prototype) / Episode 66 (official)' },
  e_miyano_shiho: { ch: 178, ep: 129, why: '灰原哀/雪莉身份在 File 178 / 动画 129 揭晓（同 p_miyano_shiho.revealedAt）' },
  e_akemi: { ch: 13, ep: 128, why: 'infobox: 动画第13集的登场被后来的第128集取代' },
  e_toichi_kuroba: { ch: 573, ep: 219, why: '正篇漫画首次（回忆）出场取「新一的童年冒险」篇 File 573；动画取 infobox Episode 219' },
  e_chihaya_hagiwara: { ch: 1073, ep: 1098, why: 'infobox: Episode 1038 是动画原创的童年形象' },
  e_hachizo_onizuka: { ch: 1135, ep: 1029, why: 'infobox: File 1135 / Episode 1029' },
  e_muga_iori: { ch: 983, why: 'infobox: File 981 化名出场，File 983 以本人身份出现；动画只有剧场版' },
  e_natalie_kuruma: { ch: 804, ep: 681, why: '没有独立页面，取所在案件 Manga 804–808 / Anime 681–683' },
  e_kohji_haneda: { ch: 948, ep: 861, why: 'infobox: File 947 只有剪影，File 948 / Episode 861 露脸' },
};
function firstAppearance(eid: string): { ch?: number; ep?: number } {
  if (FA_OVERRIDE[eid]) return FA_OVERRIDE[eid];
  const t = pageOf.get(eid);
  if (!t) throw new Error(`no wiki page cached for ${eid}`);
  const wt = fs.readFileSync(path.join(CACHE_DIR, 'relations', `${t}.wikitext`), 'utf-8');
  const field = ((wt.match(/\|\s*first-appearance\s*=([^\n]*)/) || [])[1] || '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '');
  const chm = field.match(/File\s*(\d+)/i), epm = field.match(/Episode\s*(\d+)/i);
  return { ch: chm ? +chm[1] : undefined, ep: epm ? +epm[1] : undefined };
}

// ---------------------------------------------------------------- relations
const owner = personaOwner();
const allPersonas = new Map<string, any>();
for (const e of data.entities) for (const p of e.personas) allPersonas.set(p.persona_id, p);
const tsv = fs.readFileSync(path.join(P3, 'relations.tsv'), 'utf-8').split('\n');
const relCandidates: any[] = [];
let section = '';
const relKey = (a: string, b: string, t: string) => [a, b].sort().join('|') + '|' + t;
const existingKeys = new Set(data.links.map((l: any) => relKey(l.source_persona_id, l.target_persona_id, l.type)));
for (const raw of tsv) {
  const line = raw.trim();
  if (!line) continue;
  if (line.startsWith('## ')) { section = line.slice(3); continue; }
  if (line.startsWith('#')) continue;
  const [id, src, tgt, type, zh, en, page, reveal, confidence, note] = line.split('|');
  for (const pid of [src, tgt]) if (!allPersonas.has(pid)) throw new Error(`${id}: unknown persona ${pid}`);
  const info = pages[page];
  if (!info) throw new Error(`${id}: page ${page} not fetched`);
  let revealedAt: any;
  let basis: string;
  if (reveal === 'fa') {
    const a = firstAppearance(owner.get(src).entity_id), b = firstAppearance(owner.get(tgt).entity_id);
    revealedAt = {};
    if (a.ep !== undefined && b.ep !== undefined) revealedAt.episodeIndex = Math.max(a.ep, b.ep);
    if (a.ch !== undefined && b.ch !== undefined) revealedAt.chapterIndex = Math.max(a.ch, b.ch);
    basis = '两人中较晚的首次登场（wiki infobox）';
    if (!Object.keys(revealedAt).length) {
      // neither medium is known for both: fall back to whatever the side that does appear in the main series has
      for (const k of ['ep', 'ch'] as const) {
        const v = Math.max(a[k] ?? -1, b[k] ?? -1);
        if (v >= 0) revealedAt[k === 'ep' ? 'episodeIndex' : 'chapterIndex'] = v;
      }
      if (!Object.keys(revealedAt).length) revealedAt = undefined;
      basis = '只有一方在正篇有首次登场记录，取该方的首次登场（wiki infobox）';
    }
  } else if (reveal === 'none') {
    revealedAt = undefined;
    basis = '不设（默认显示）';
  } else {
    revealedAt = {};
    for (const kv of reveal.split(';')) {
      const [k, v] = kv.split('=');
      if (k === 'ch') revealedAt.chapterIndex = +v;
      else if (k === 'ep') revealedAt.episodeIndex = +v;
      else throw new Error(`${id}: bad reveal ${reveal}`);
    }
    basis = 'wiki 正文写明的揭晓篇';
  }
  // never before a hidden persona at either end
  for (const pid of [src, tgt]) {
    const p = allPersonas.get(pid);
    if (!p.hiddenUntilRevealed || !p.revealedAt) continue;
    // Only raise the media the link already has; a medium the link leaves open stays open
    // (it is converted through the mapping), so one character's episode number is never put on
    // a link whose other end has no TV episode (e.g. Kazami: Movie 20 / File 998).
    // Hidden personas are not drawn at all before their reveal, so their links cannot leak.
    const fresh = !revealedAt;
    const r = (revealedAt ??= {});
    let bumped = false;
    for (const k of ['episodeIndex', 'chapterIndex'] as const)
      if (p.revealedAt[k] !== undefined && (fresh || r[k] !== undefined) && (r[k] === undefined || r[k] < p.revealedAt[k])) { r[k] = p.revealedAt[k]; bumped = true; }
    if (bumped) basis += `；不早于 ${pid} 的揭晓点`;
  }
  const key = relKey(src, tgt, type);
  if (existingKeys.has(key)) throw new Error(`${id}: duplicates an existing link ${key}`);
  existingKeys.add(key);
  const link: any = { source_persona_id: src, target_persona_id: tgt, type, label: { en, zh } };
  if (revealedAt) link.revealedAt = revealedAt;
  data.links.push(link);
  relCandidates.push({ id, kind: 'link', section, data: link, confidence, note: note || undefined, revealBasis: basis,
    source: { page: info.title, revid: info.revid, url: `https://www.detectiveconanworld.com/wiki/${encodeURIComponent(info.title.replace(/ /g, '_'))}?oldid=${info.revid}` } });
}

// ---------------------------------------------------------------- groups
data.groups = groups;
changes.push({ id: 'groups', kind: 'groups', confidence: 'high', summary: `新增 groups ${groups.length} 个（快捷入口 ${groups.filter((g: any) => g.quick).length} 个）：${groups.map((g: any) => `${g.name.zh}(${g.members.length})`).join('、')}` });

data.metadata.lastUpdated = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------- write preview + validate
const previewFile = path.join(CACHE_DIR, 'phase3-preview.json');
fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.writeFileSync(previewFile, JSON.stringify(data, null, 2) + '\n');
fs.writeFileSync(path.join(CACHE_DIR, 'phase3-appearances-preview.json'), JSON.stringify(app) + '\n');
let validation = '';
let validOk = true;
try {
  validation = execFileSync('node', [path.join(ROOT, 'scripts/validate-data.cjs'), previewFile], { encoding: 'utf-8' });
} catch (e: any) {
  validOk = false;
  validation = (e.stdout ?? '') + (e.stderr ?? '');
}

fs.writeFileSync(path.join(P3, 'relations.json'), JSON.stringify({ _comment: 'Generated by scripts/relations/merge.ts from relations.tsv — do not edit by hand.', relations: relCandidates }, null, 2) + '\n');

// ---------------------------------------------------------------- coverage
const owner2 = personaOwner();
const linkCount = new Map<string, number>();
for (const l of data.links) for (const pid of new Set([l.source_persona_id, l.target_persona_id])) {
  const eid = owner2.get(pid).entity_id;
  linkCount.set(eid, (linkCount.get(eid) ?? 0) + 1);
}
const uncovered = roster.filter(r => !linkCount.get(r.entity));

// ---------------------------------------------------------------- DIFF.md
const conf = (c: string) => (c === 'high' ? 'high' : `**${c}**`);
const esc = (t: string) => (t ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const rp = (r: any) => (r ? [r.episodeIndex !== undefined ? `ep${r.episodeIndex}` : null, r.chapterIndex !== undefined ? `ch${r.chapterIndex}` : null].filter(Boolean).join(' / ') : '—');
const nameOf = (pid: string) => `${allPersonas.get(pid)?.name.zh ?? pid}`;
const relRow = (r: any) => `| ${conf(r.confidence)} | ${nameOf(r.data.source_persona_id)} ↔ ${nameOf(r.data.target_persona_id)}<br>\`${r.data.source_persona_id}\` ↔ \`${r.data.target_persona_id}\` | ${r.data.type} | ${esc(r.data.label.zh)} | ${rp(r.data.revealedAt)}<br>*${esc(r.revealBasis)}* | [${esc(r.source.page)}](${r.source.url}) ${r.source.revid} | ${esc(r.note ?? '')} | \`${r.id}\` |`;
const relHead = ['| 置信度 | 两端 | 类型 | 中文 label | revealedAt | 来源 (revid) | 说明 | ID |', '|---|---|---|---|---|---|---|---|'];
const fixRow = (c: Change) => `| ${conf(c.confidence)} | ${c.kind} | ${esc(c.summary)}${c.why ? `<br>*${esc(c.why)}*` : ''} | \`${c.id}\` |`;
const fixHead = ['| 置信度 | 操作 | 内容 | ID |', '|---|---|---|---|'];

const L: string[] = [];
const newLinks = relCandidates.length, totalLinks = data.links.length;
const byConf = (c: string) => relCandidates.filter(r => r.confidence === c).length;
L.push('# 第三期 · 关口 2：人物关系候选数据 diff', '');
L.push('由 `npx tsx scripts/relations/merge.ts diff` 生成，请勿手改。关口 2 验收通过后已用 `merge.ts apply` 合进 `public/conan-data.json`（diff 以合并前的 main 为基准：`--base`）。', '');
L.push('来源：Detective Conan World wiki，经第一期 MediaWiki 客户端（`scripts/bo-timeline/mw-client.ts`：同一 User-Agent、≤1 请求/秒、`scripts/cache/` 缓存）读取。每条关系都附页面和 revid；label 是自己写的中文概括，不是 wiki 原文。', '');
L.push('## 总览', '');
L.push(`- 关系：现有 ${base.links.length} 条 + 新增 ${newLinks} 条 = **${totalLinks} 条**（high ${byConf('high')} / medium ${byConf('medium')} / low ${byConf('low')}）`);
const types: Record<string, number> = {};
for (const r of relCandidates) types[r.data.type] = (types[r.data.type] ?? 0) + 1;
L.push(`- 新增关系按类型：${Object.entries(types).map(([k, v]) => `${k} ${v}`).join('，')}（classmate 为本期新增类型）`);
L.push(`- 主要人物 ${roster.length} 人，至少一条关系：**${roster.length - uncovered.length} / ${roster.length}**${uncovered.length ? `（未覆盖：${uncovered.map(r => r.entity).join('、')}）` : ''}`);
L.push(`- 实体：${base.entities.length} → ${data.entities.length}（合并 2，新增 ${data.entities.length - base.entities.length + 2}）；结构性修复 ${changes.length} 项`);
L.push(`- 预览校验（\`node scripts/validate-data.cjs scripts/cache/phase3-preview.json\`）：**${validOk ? '通过' : '失败'}**`, '');
L.push('```', validation.trim(), '```', '');

const lowRel = relCandidates.filter(r => r.confidence === 'low');
const lowFix = changes.filter(c => c.confidence === 'low');
L.push(`## 低置信度条目（${lowRel.length + lowFix.length}）`, '');
if (lowFix.length) L.push(...fixHead, ...lowFix.map(fixRow), '');
if (lowRel.length) L.push(...relHead, ...lowRel.map(relRow), '');

L.push('## 结构性修复（fixes.json）', '', ...fixHead, ...changes.filter(c => !['renameZh', 'patchNames', 'faction', 'canon'].includes(c.kind)).map(fixRow), '');
L.push('## 阵营 / canon 修正（fixes.json）', '', ...fixHead, ...changes.filter(c => c.kind === 'faction' || c.kind === 'canon').map(fixRow), '');
L.push('## 中文名 / 日文名修正', '', ...fixHead, ...changes.filter(c => c.kind === 'renameZh' || c.kind === 'patchNames').map(fixRow), '');
L.push('validate-data 新增检查：中文名里不能有假名或日文/繁体字形（附对照表）；日文名不能残留 undefined、括号罗马字或脚注；关系不能早于两端被隐藏身份的揭晓点；每个 entity 至少一条关系或属于一个 group（UI 可找到）。', '');

L.push('## 修正建议（proposals.json；关口 2 验收已全部批准，由 fix-factions / fix-canon 应用）', '');
L.push('| 对象 | 现状 | 建议 | wiki 依据 |', '|---|---|---|---|');
for (const p of proposals.items) L.push(`| \`${p.target}\` ${esc(p.name)} | ${esc(p.current)} | ${esc(p.proposed)} | ${esc(p.evidence)} |`);
L.push('');

L.push('## 首次登场取值说明', '', '`fa` 型 revealedAt 取两人在 wiki infobox「first-appearance」里最早的 File / Episode 编号中较晚的那个；某一栏只有一方有编号时，那一栏不设（该模式按集话映射换算）；两栏都凑不齐时（一方只在《魔术快斗》出场），取另一方的首次登场。以下 infobox 写法不规整，手工取值：', '');
for (const [k, v] of Object.entries(FA_OVERRIDE)) L.push(`- \`${k}\`：${rp({ chapterIndex: v.ch, episodeIndex: v.ep })} — ${v.why}`);
L.push('');

const sections = [...new Set(relCandidates.map(r => r.section))];
for (const s of sections) {
  const rs = relCandidates.filter(r => r.section === s).sort((a, b) => ({ low: 0, medium: 1, high: 2 } as any)[a.confidence] - ({ low: 0, medium: 1, high: 2 } as any)[b.confidence]);
  L.push(`## 新增关系 · ${s}（${rs.length}）`, '', ...relHead, ...rs.map(relRow), '');
}

L.push('## 主要人物关系数', '', '| 群组 | 人物 | 关系数 |', '|---|---|---|');
for (const r of roster) L.push(`| ${r.group} | ${esc(entity(r.entity).true_name.zh)} \`${r.entity}\` | ${linkCount.get(r.entity) ?? 0} |`);
L.push('');
fs.writeFileSync(path.join(P3, 'DIFF.md'), L.join('\n'));

console.log(`links ${base.links.length} + ${newLinks} = ${totalLinks}; low ${lowRel.length + lowFix.length}; roster covered ${roster.length - uncovered.length}/${roster.length}; validate ${validOk ? 'OK' : 'FAILED'}`);
if (!validOk) console.log(validation.split('\n').filter(l => l.startsWith('  -')).slice(0, 40).join('\n'));

if (mode === 'apply') {
  if (!validOk) { console.error('refusing to apply: preview does not validate'); process.exit(1); }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + '\n');
  fs.writeFileSync(APP_FILE, JSON.stringify(app) + '\n');
  console.log('applied to public/conan-data.json and public/appearances.json');
}
