/**
 * Validate public/conan-data.json (or the file given as first argument).
 *
 * Usage: node scripts/validate-data.cjs [path/to/data.json]
 * Exits with code 1 when any check fails.
 */
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');

const file = process.argv[2] || 'public/conan-data.json';
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const schema = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/conan-data-schema.json'), 'utf8'));

const errors = [];
const fail = (msg) => errors.push(msg);

console.log('Entities:', data.entities.length);
console.log('CharacterEvents:', data.characterEvents.length);
console.log('Links:', data.links.length);
console.log('RelationshipEvents:', data.relationshipEvents.length);
console.log('StoryArcs:', data.storyArcs.length);

// 1. JSON schema
const ajv = new Ajv({ allErrors: true, strict: false, validateFormats: false });
const validate = ajv.compile(schema);
if (!validate(data)) {
  for (const e of validate.errors) fail(`schema: ${e.instancePath || '/'} ${e.message}`);
}

// 2. ID prefixes, default personas
for (const e of data.entities) {
  if (!e.entity_id.startsWith('e_')) fail(`bad entity_id ${e.entity_id}`);
  const defaults = e.personas.filter((p) => p.is_default_display);
  if (defaults.length !== 1) fail(`entity ${e.entity_id} has ${defaults.length} default personas`);
}
const allPersonas = data.entities.flatMap((e) => e.personas);
console.log('Total Personas:', allPersonas.length);

// 3. Unique entity / persona ids
const dupes = (arr) => [...new Set(arr.filter((x, i) => arr.indexOf(x) !== i))];
for (const d of dupes(data.entities.map((e) => e.entity_id))) fail(`duplicate entity_id ${d}`);
for (const d of dupes(allPersonas.map((p) => p.persona_id))) fail(`duplicate persona_id ${d}`);

// 4. References: entity_id / persona_id must exist; persona must belong to the event's entity
const entityIds = new Set(data.entities.map((e) => e.entity_id));
const personaOwner = new Map();
for (const e of data.entities) for (const p of e.personas) personaOwner.set(p.persona_id, e.entity_id);
for (const ev of data.characterEvents) {
  if (!entityIds.has(ev.entity_id)) fail(`event ${ev.id}: unknown entity_id ${ev.entity_id}`);
  if (ev.persona_id !== undefined) {
    if (!personaOwner.has(ev.persona_id)) fail(`event ${ev.id}: unknown persona_id ${ev.persona_id}`);
    else if (personaOwner.get(ev.persona_id) !== ev.entity_id)
      fail(`event ${ev.id}: persona ${ev.persona_id} belongs to ${personaOwner.get(ev.persona_id)}, not ${ev.entity_id}`);
  }
}
for (const l of data.links) {
  if (!personaOwner.has(l.source_persona_id)) fail(`link: unknown source ${l.source_persona_id}`);
  if (!personaOwner.has(l.target_persona_id)) fail(`link: unknown target ${l.target_persona_id}`);
}
for (const e of data.entities)
  for (const r of e.relatives || []) if (!entityIds.has(r.entity_id)) fail(`entity ${e.entity_id}: unknown relative ${r.entity_id}`);

// 4b. onlyIn: the excluded mode's index must be absent, the other one present
for (const ev of data.characterEvents) {
  if (ev.onlyIn === 'manga' && (ev.episodeIndex !== undefined || ev.chapterIndex === undefined)) fail(`event ${ev.id}: onlyIn=manga needs chapterIndex and no episodeIndex`);
  if (ev.onlyIn === 'anime' && (ev.chapterIndex !== undefined || ev.episodeIndex === undefined)) fail(`event ${ev.id}: onlyIn=anime needs episodeIndex and no chapterIndex`);
}

// 5. dead entities need a DEATH event (FAKE_DEATH does not count)
for (const e of data.entities) {
  if (e.status !== 'dead') continue;
  if (!data.characterEvents.some((ev) => ev.entity_id === e.entity_id && ev.type === 'DEATH'))
    fail(`entity ${e.entity_id} is dead but has no DEATH event`);
}

// 6. chapter / episode bounds
const { totalChapters, totalEpisodes } = data.metadata;
const checkBounds = (where, x) => {
  if (x.episodeIndex !== undefined && x.episodeIndex > totalEpisodes) fail(`${where}: episodeIndex ${x.episodeIndex} > totalEpisodes ${totalEpisodes}`);
  if (x.chapterIndex !== undefined && x.chapterIndex > totalChapters) fail(`${where}: chapterIndex ${x.chapterIndex} > totalChapters ${totalChapters}`);
};
data.characterEvents.forEach((ev) => checkBounds(`event ${ev.id}`, ev));
data.relationshipEvents.forEach((ev) => checkBounds(`relationshipEvent ${ev.id}`, ev));
data.episodeChapterMappings.forEach((m, i) => checkBounds(`episodeChapterMappings[${i}]`, m));
data.storyArcs.forEach((a) => {
  checkBounds(`storyArc ${a.id} start`, { episodeIndex: a.startEpisodeIndex, chapterIndex: a.startChapterIndex });
  checkBounds(`storyArc ${a.id} end`, { episodeIndex: a.endEpisodeIndex, chapterIndex: a.endChapterIndex });
});
for (const e of data.entities) for (const p of e.personas) if (p.revealedAt) checkBounds(`persona ${p.persona_id} revealedAt`, p.revealedAt);
for (const e of data.entities) for (const p of e.personas) if (p.hiddenUntilRevealed && !p.revealedAt) fail(`persona ${p.persona_id}: hiddenUntilRevealed needs revealedAt`);
data.links.forEach((l) => { if (l.revealedAt) checkBounds(`link ${l.source_persona_id}->${l.target_persona_id} revealedAt`, l.revealedAt); });
for (const e of data.entities) if (e.first_appearance) checkBounds(`entity ${e.entity_id} first_appearance`, { episodeIndex: e.first_appearance.anime_episode, chapterIndex: e.first_appearance.manga_file });

// 7. unique event ids / relationship ids (links have no id field: use source+target+type)
const allEventIds = [...data.characterEvents.map((e) => e.id), ...data.relationshipEvents.map((e) => e.id)];
for (const d of dupes(allEventIds)) fail(`duplicate event id ${d}`);
for (const d of dupes(data.storyArcs.map((a) => a.id))) fail(`duplicate storyArc id ${d}`);
const linkKeys = data.links.map((l) => [l.source_persona_id, l.target_persona_id].sort().join('|') + '|' + l.type);
for (const d of dupes(linkKeys)) fail(`duplicate link ${d}`);

// 7b. no two entities may point at the same wiki page (normalised: decoded, '_' = ' ', case-insensitive).
//     Redirect pages (/wiki/Rye → Shuichi Akai) cannot be detected offline; scrape-wiki-entities.ts
//     resolves redirects through the API before creating entities.
const wikiKey = (u) => { const m = u.match(/\/wiki\/([^?#]+)/); let p = m ? m[1] : u; try { p = decodeURIComponent(p); } catch {} return p.replace(/_/g, ' ').trim().toLowerCase(); };
const wikiOwners = new Map();
for (const e of data.entities) {
  if (!e.wiki_url) continue;
  const k = wikiKey(e.wiki_url);
  if (wikiOwners.has(k)) fail(`entities ${wikiOwners.get(k)} and ${e.entity_id} share wiki_url ${e.wiki_url}`);
  else wikiOwners.set(k, e.entity_id);
}

// 8. storyArcs: a start in at least one mode, end not before start; within each level sorted by start
//    (episode when both arcs have one, otherwise chapter)
for (const a of data.storyArcs) {
  if (a.startEpisodeIndex === undefined && a.startChapterIndex === undefined) fail(`storyArc ${a.id}: needs startEpisodeIndex or startChapterIndex`);
  if (a.endEpisodeIndex !== undefined && (a.startEpisodeIndex === undefined || a.endEpisodeIndex < a.startEpisodeIndex)) fail(`storyArc ${a.id}: bad episode range`);
  if (a.endChapterIndex !== undefined && (a.startChapterIndex === undefined || a.endChapterIndex < a.startChapterIndex)) fail(`storyArc ${a.id}: bad chapter range`);
}
for (const level of [1, 2]) {
  const arcs = data.storyArcs.filter((a) => (a.level || 1) === level);
  for (let i = 1; i < arcs.length; i++) {
    const a = arcs[i - 1], b = arcs[i];
    const byEp = a.startEpisodeIndex !== undefined && b.startEpisodeIndex !== undefined;
    const out = byEp
      ? a.startEpisodeIndex > b.startEpisodeIndex || (a.startEpisodeIndex === b.startEpisodeIndex && (a.startChapterIndex ?? 0) > (b.startChapterIndex ?? 0))
      : a.startChapterIndex !== undefined && b.startChapterIndex !== undefined && a.startChapterIndex > b.startChapterIndex;
    if (out) fail(`storyArcs (level ${level}) not sorted: ${a.id} before ${b.id}`);
  }
}

// 8b. FAKE_DEATH needs revealedAt (when the viewer learns it was fake), not before the event itself
for (const ev of data.characterEvents) {
  if (ev.type === 'FAKE_DEATH') {
    const r = ev.revealedAt;
    if (!r || (r.episodeIndex === undefined && r.chapterIndex === undefined)) fail(`event ${ev.id}: FAKE_DEATH needs revealedAt`);
    else if ((r.episodeIndex !== undefined && ev.episodeIndex !== undefined && r.episodeIndex < ev.episodeIndex)
      || (r.chapterIndex !== undefined && ev.chapterIndex !== undefined && r.chapterIndex < ev.chapterIndex))
      fail(`event ${ev.id}: revealedAt ${JSON.stringify(r)} is before the event`);
    else checkBounds(`event ${ev.id} revealedAt`, r);
  } else if (ev.revealedAt) fail(`event ${ev.id}: revealedAt is only for FAKE_DEATH`);
}

// 9. every persona has a Chinese name
for (const e of data.entities) for (const p of e.personas) if (!p.name.zh) fail(`persona ${p.persona_id} has no name.zh`);
// the UI shows event text as-is: every description must be Chinese (no English templates such as "X first appearance")
const HAN = /[\u3400-\u9fff]/;
for (const ev of data.characterEvents) if (!HAN.test(ev.description || '')) fail(`event ${ev.id}: description has no Chinese text: ${JSON.stringify(ev.description)}`);
for (const e of data.entities) for (const p of e.personas) if (p.name.zh && /[A-Za-z()\[\]]/.test(p.name.zh)) fail(`persona ${p.persona_id}: name.zh has Latin letters or brackets: ${p.name.zh}`);
for (const ev of data.relationshipEvents) if (!HAN.test(ev.description || '')) fail(`relationshipEvent ${ev.id}: description has no Chinese text: ${JSON.stringify(ev.description)}`);

// 10. Chinese names must use Simplified Chinese: no kana, no Japanese-only / traditional glyphs.
//     JP_TRAD lists glyphs seen in scraped names together with the simplified form to use instead.
const JP_TRAD = {
  黒: '黑', 見: '见', 蔵: '藏', 溝: '沟', 綾: '绫', 倫: '伦', 徳: '德', 為: '为', 鈴: '铃', 岡: '冈', 倉: '仓',
  巻: '卷', 鑑: '鉴', 識: '识', 員: '员', 諸: '诸', 滝: '泷', 斉: '齐', 広: '广', 織: '织', 無: '无', 桜: '樱',
  鷹: '鹰', 恵: '惠', 貴: '贵', '𠮷': '吉', 鳥: '鸟', 澤: '泽', 沢: '泽', 辺: '边', 邊: '边', 戸: '户', 銀: '银',
  渉: '涉', 歩: '步', 円: '圆', 実: '实', 県: '县', 児: '儿', 様: '样', 華: '华', 東: '东', 長: '长', 門: '门',
  間: '间', 関: '关', 龍: '龙', 亜: '亚', 乗: '乘', 嶋: '岛', 島: '岛', 衛: '卫', 紅: '红', 葉: '叶', 達: '达',
  靜: '静', 劍: '剑', 剣: '剑', 帰: '归', 気: '气', 読: '读', 応: '应', 図: '图', 対: '对', 発: '发', 単: '单',
  変: '变', 鉄: '铁', 楽: '乐', 涼: '凉',
};
const KANA = /[぀-ヿ]/;
const zhProblems = (z) => {
  if (!z) return [];
  const out = [];
  if (KANA.test(z)) out.push('kana');
  for (const ch of z) if (JP_TRAD[ch] && JP_TRAD[ch] !== ch) out.push(`${ch}→${JP_TRAD[ch]}`);
  return out;
};
for (const e of data.entities) {
  const names = [['true_name', e.true_name.zh], ...e.personas.map((p) => [p.persona_id, p.name.zh])];
  for (const [k, z] of names) { const p = zhProblems(z); if (p.length) fail(`${e.entity_id} ${k}: name.zh "${z}" is not Simplified Chinese (${p.join(', ')})`); }
  // Japanese name sanity: no leftover "undefined", romaji in brackets or footnote markers
  for (const [k, n] of [['true_name', e.true_name], ...e.personas.map((p) => [p.persona_id, p.name])])
    if (n.ja !== undefined && /undefined|\(|\)|\[\d+\]/.test(n.ja)) fail(`${e.entity_id} ${k}: name.ja looks unclean: ${JSON.stringify(n.ja)}`);
}

// 11. A link must not be revealed before a hidden persona at either end
//     (hiddenUntilRevealed personas are not shown at all before their revealedAt).
const personaById = new Map(allPersonas.map((p) => [p.persona_id, p]));
const before = (a, b) => (a.episodeIndex !== undefined && b.episodeIndex !== undefined && a.episodeIndex < b.episodeIndex)
  || (a.chapterIndex !== undefined && b.chapterIndex !== undefined && a.chapterIndex < b.chapterIndex);
for (const l of data.links) {
  for (const id of [l.source_persona_id, l.target_persona_id]) {
    const p = personaById.get(id);
    if (!p || !p.hiddenUntilRevealed || !p.revealedAt) continue;
    if (!l.revealedAt || before(l.revealedAt, p.revealedAt))
      fail(`link ${l.source_persona_id}->${l.target_persona_id} (${l.type}) is revealed before hidden persona ${id} (${JSON.stringify(p.revealedAt)})`);
  }
}

// 12. Groups: unique ids, members exist
const groups = data.groups || [];
for (const d of dupes(groups.map((g) => g.id))) fail(`duplicate group id ${d}`);
for (const g of groups) for (const m of g.members) if (!entityIds.has(m)) fail(`group ${g.id}: unknown member ${m}`);

// 13. Every entity must be findable in the UI: at least one link, or membership in a group
//     (groups are the non-event display entry: group chips + outer-ring nodes).
const linked = new Set();
for (const l of data.links) for (const id of [l.source_persona_id, l.target_persona_id]) if (personaOwner.has(id)) linked.add(personaOwner.get(id));
const grouped = new Set(groups.flatMap((g) => g.members));
for (const e of data.entities)
  if (!linked.has(e.entity_id) && !grouped.has(e.entity_id)) fail(`entity ${e.entity_id} (${e.true_name.zh || e.true_name.en}) has no link and is in no group: it cannot be found in the UI`);

// 14. Factions (plan A): only RED or BLACK, no neutral faction. BO_RESEARCHER only with BLACK.
//     A cover identity needs a real identity on the other side in the same entity.
for (const e of data.entities)
  for (const p of e.personas) {
    if (p.faction !== 'RED' && p.faction !== 'BLACK') fail(`persona ${p.persona_id}: faction must be RED or BLACK, got ${p.faction}`);
    if (p.sub_faction === 'BO_RESEARCHER' && p.faction !== 'BLACK') fail(`persona ${p.persona_id}: BO_RESEARCHER only goes with BLACK (got ${p.faction})`);
    if (p.cover && !e.personas.some((q) => q !== p && !q.cover && q.faction !== p.faction)) fail(`persona ${p.persona_id}: cover identity without a real identity on the other side`);
  }

// 15. First appearance and JOINs
//     - every main-series entity (no canon) has a first_appearance; a medium needs a number (or a title for games)
//     - the entity's first JOIN = first_appearance (episodeIndex = anime_episode, chapterIndex = manga_file,
//       both absent when the first appearance has no main-series number)
//     - no JOIN at ep1 / File 1 unless the first appearance really is episode 1 / File 1 (old scraper placeholder)
//     - at most one evt-auto JOIN per entity
for (const e of data.entities) {
  const fa = e.first_appearance;
  if (!e.canon && !fa) fail(`entity ${e.entity_id} (main series) has no first_appearance`);
  if (fa && fa.medium && fa.number === undefined && !fa.title) fail(`entity ${e.entity_id}: first_appearance.medium ${fa.medium} needs a number or title`);
  if (fa && !fa.medium && fa.manga_file === undefined && fa.anime_episode === undefined) fail(`entity ${e.entity_id}: first_appearance is empty`);
  const joins = data.characterEvents.filter((ev) => ev.entity_id === e.entity_id && ev.type === 'JOIN');
  const autos = joins.filter((ev) => ev.id.startsWith('evt-auto-'));
  if (autos.length > 1) fail(`entity ${e.entity_id} has ${autos.length} evt-auto JOINs: ${autos.map((x) => x.id).join(', ')}`);
  if (!fa) continue;
  for (const j of joins) {
    if (j.episodeIndex === 1 && fa.anime_episode !== 1) fail(`event ${j.id}: JOIN at episode 1 but ${e.entity_id} first appears ${JSON.stringify(fa)}`);
    if (j.chapterIndex === 1 && fa.manga_file !== 1) fail(`event ${j.id}: JOIN at File 1 but ${e.entity_id} first appears ${JSON.stringify(fa)}`);
  }
  if (!joins.length) { fail(`entity ${e.entity_id} has no JOIN`); continue; }
  const first = joins.find((j) => j.episodeIndex === fa.anime_episode && j.chapterIndex === fa.manga_file);
  if (!first) fail(`entity ${e.entity_id}: no JOIN matches first_appearance ${JSON.stringify(fa)} (JOINs: ${joins.map((j) => `${j.id} ep${j.episodeIndex}/ch${j.chapterIndex}`).join(', ')})`);
  for (const j of joins) {
    const early = (j.episodeIndex !== undefined && fa.anime_episode !== undefined && j.episodeIndex < fa.anime_episode)
      || (j.chapterIndex !== undefined && fa.manga_file !== undefined && j.chapterIndex < fa.manga_file);
    // a codename can be known before the person appears (Bourbon from File 622, Amuro first appears in 793):
    // the JOIN of a BLACK persona with a codename may come before the entity's first appearance
    const jp = j.persona_id && e.personas.find((p) => p.persona_id === j.persona_id);
    if (early && jp && jp.codename && jp.faction === 'BLACK') continue;
    if (early) fail(`event ${j.id}: JOIN (ep${j.episodeIndex}/ch${j.chapterIndex}) is before ${e.entity_id}'s first_appearance ${JSON.stringify(fa)}`);
  }
}

// 16. roster (大事记 "主线" filter): known entities, no duplicates
for (const id of data.roster || []) if (!entityIds.has(id)) fail(`roster: unknown entity ${id}`);
for (const d of dupes(data.roster || [])) fail(`roster: duplicate ${d}`);

// 17. relationship events (phase 5): relationshipId must name an existing link ("rel-<a>-<b>", persona ids
//     without "p_", either order); within one relationship and one time point, `order` must not repeat
const relIds = new Set(data.links.flatMap((l) => {
  const a = l.source_persona_id.replace(/^p_/, ''), b = l.target_persona_id.replace(/^p_/, '');
  return [`rel-${a}-${b}`, `rel-${b}-${a}`];
}));
const canonRel = (id) => {
  const l = data.links.find((x) => [`rel-${x.source_persona_id.replace(/^p_/, '')}-${x.target_persona_id.replace(/^p_/, '')}`, `rel-${x.target_persona_id.replace(/^p_/, '')}-${x.source_persona_id.replace(/^p_/, '')}`].includes(id));
  return l ? `${l.source_persona_id}|${l.target_persona_id}` : id;
};
const orderSeen = new Map();
for (const ev of data.relationshipEvents) {
  if (!relIds.has(ev.relationshipId)) fail(`relationshipEvent ${ev.id}: relationshipId ${ev.relationshipId} matches no link`);
  if (ev.order === undefined) continue;
  for (const [mode, idx] of [['ep', ev.episodeIndex], ['ch', ev.chapterIndex]]) {
    if (idx === undefined) continue;
    const key = `${canonRel(ev.relationshipId)}@${mode}${idx}#${ev.order}`;
    if (orderSeen.has(key)) fail(`relationshipEvent ${ev.id}: order ${ev.order} repeats ${orderSeen.get(key)} at the same point (${mode}${idx})`);
    else orderSeen.set(key, ev.id);
  }
}

if (errors.length) {
  console.error(`\n${errors.length} check(s) failed:`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('All checks passed!');
