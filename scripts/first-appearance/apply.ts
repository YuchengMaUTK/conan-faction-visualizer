/**
 * Phase 3 round 2 — write first_appearance onto every entity and make every JOIN agree with it.
 *
 * Usage: npx tsx scripts/first-appearance/apply.ts [--dry]
 * Inputs (no network): data-candidates/phase3/first-appearance.json (fetch.ts), scripts/first-appearance/manual.json,
 * public/appearances.json (wiki "<Name> Appearances" pages, phase 2).
 * Rules:
 *  - first_appearance = regular infobox value, or the manual value for irregular infoboxes.
 *  - An entity whose infobox names only a movie / Magic Kaito / special but that does appear in the main
 *    series (per its wiki Appearances page) also gets that first main-series episode / file.
 *  - Each entity's first JOIN = first_appearance (episodeIndex = anime_episode, chapterIndex = manga_file,
 *    absent when absent). No main-series number at all → the JOIN has no index (always shown).
 *  - At most one evt-auto JOIN per entity; duplicate JOINs at the same point are removed.
 * Writes public/conan-data.json and data-candidates/phase3/join-changes.md.
 */
import * as fs from 'fs';
import * as path from 'path';
import { ROOT } from '../bo-timeline/mw-client.ts';

const DRY = process.argv.includes('--dry');
const DATA = path.join(ROOT, 'public/conan-data.json');
const data = JSON.parse(fs.readFileSync(DATA, 'utf-8'));
const fetched: Record<string, any> = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-candidates/phase3/first-appearance.json'), 'utf-8'));
const manual: Record<string, any> = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/first-appearance/manual.json'), 'utf-8'));
const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/appearances.json'), 'utf-8')).characters;

type FA = { medium?: string; number?: number; title?: string; manga_file?: number; anime_episode?: number };
const ordered = (v: FA): FA => {
  const o: FA = {};
  for (const k of ['medium', 'number', 'title', 'manga_file', 'anime_episode'] as const) if (v[k] !== undefined) (o as any)[k] = v[k];
  return o;
};
const MEDIUM_ZH: Record<string, (n?: number, t?: string) => string> = {
  movie: (n) => `剧场版第 ${n} 部`,
  magic_kaito: (n) => `《魔术快斗》第 ${n} 话`,
  tv_special: (n) => `TV 特别篇第 ${n} 部`,
  game: (_n, t) => `游戏《${t}》`,
};

const report: string[] = [];
const faRows: string[] = [];
const joinRows: string[] = [];
const fmt = (e: any) => (e ? `ep${e.episodeIndex ?? '—'} / ch${e.chapterIndex ?? '—'}` : '(none)');

// duplicates that the review asked to drop
const DROP = new Set([
  'evt-bo-s4-02', // second ep1/ch1 JOIN of e_shinichi (p_conan); evt-001 already says he shrinks into Conan
  'evt-auto-e_sharon_vineyard', // second JOIN of e_vermouth at the same first appearance (File 239 / Episode 176)
  'evt-auto-e_kaitou_kid', // merged into evt-auto-e_kaito_kuroba (one evt-auto JOIN per entity)
]);
const dropped = data.characterEvents.filter((e: any) => DROP.has(e.id));
data.characterEvents = data.characterEvents.filter((e: any) => !DROP.has(e.id));
for (const e of dropped) joinRows.push(`| ${e.entity_id} | \`${e.id}\` | ${fmt(e)} | **removed** | duplicate JOIN |`);

let filled = 0;
for (const ent of data.entities) {
  const id = ent.entity_id;
  const f = fetched[id];
  let value: FA;
  if (manual[id]) value = { ...manual[id].value };
  else {
    if (!f || f.irregular || !f.raw) throw new Error(`${id}: irregular or missing infobox and no manual value: ${f?.raw}`);
    const { raw: _r, page: _p, revid: _v, irregular: _i, ...rest } = f;
    value = rest;
  }
  // infobox names only a movie / MK / special, but the wiki Appearances page lists main-series issues
  if (value.manga_file === undefined && value.anime_episode === undefined && !ent.canon && app[id]) {
    const ep = app[id].episodes[0], ch = app[id].chapters[0];
    if (ep !== undefined) value.anime_episode = ep;
    if (ch !== undefined) value.manga_file = ch;
    if (ep !== undefined || ch !== undefined)
      report.push(`| ${id} | ${(f?.raw ?? '').replace(/\|/g, '\\|')} | ${JSON.stringify(ordered(value))} | infobox only names ${value.medium} ${value.number}; first main-series ${ep !== undefined ? `Episode ${ep}` : ''}${ch !== undefined ? ` File ${ch}` : ''} from "${app[id].pages[0]}" |`);
  }
  if (manual[id]) report.push(`| ${id} | ${(f?.raw ?? '(no infobox)').replace(/\|/g, '\\|').replace(/\n/g, ' ')} | ${JSON.stringify(ordered(value))} | ${manual[id].why}${manual[id].page ? ` (source: ${manual[id].page})` : ''} |`);
  const before = JSON.stringify(ent.first_appearance ?? null);
  ent.first_appearance = ordered(value);
  if (!before || before === 'null') filled++;
  if (before !== 'null' && before !== JSON.stringify(ent.first_appearance)) faRows.push(`| ${id} | ${before} | ${JSON.stringify(ent.first_appearance)} |`);

  // ---- JOINs ----
  const fa = ent.first_appearance as FA;
  const target: any = {};
  if (fa.anime_episode !== undefined) target.episodeIndex = fa.anime_episode;
  if (fa.manga_file !== undefined) target.chapterIndex = fa.manga_file;
  const joins = data.characterEvents.filter((e: any) => e.entity_id === id && e.type === 'JOIN');
  const t = (e: any) => e.episodeIndex ?? (e.chapterIndex !== undefined ? e.chapterIndex : -1);
  joins.sort((a: any, b: any) => t(a) - t(b));
  const zh = ent.true_name.zh || ent.true_name.en;
  const src = fa.medium ? MEDIUM_ZH[fa.medium](fa.number, fa.title) : '';
  let primary = joins.find((e: any) => e.id === `evt-auto-${id}`) ?? joins[0];
  if (!primary) {
    primary = { id: `evt-auto-${id}`, entity_id: id, type: 'JOIN', description: '' };
    data.characterEvents.push(primary);
    joinRows.push(`| ${id} | \`${primary.id}\` | (none) | ${fmt(target)} | new JOIN (entity had none) |`);
  } else if (primary.episodeIndex !== target.episodeIndex || primary.chapterIndex !== target.chapterIndex) {
    joinRows.push(`| ${id} | \`${primary.id}\` | ${fmt(primary)} | ${fmt(target)} | ${JSON.stringify(fa)} |`);
  }
  delete primary.episodeIndex;
  delete primary.chapterIndex;
  delete primary.onlyIn;
  Object.assign(primary, target);
  if (id === 'e_kaito_kuroba') { primary.persona_id = 'p_kaitou_kid'; primary.description = '怪盗基德首次登场'; }
  else if (primary.id.startsWith('evt-auto-')) {
    primary.description = target.episodeIndex === undefined && target.chapterIndex === undefined ? `${zh}首次登场（${src}）` : `${zh}首次登场`;
  }
  // any other JOIN before the primary one would break "first JOIN = first_appearance"
  for (const j of joins) {
    if (j === primary) continue;
    if (j.id.startsWith('evt-auto-')) throw new Error(`${id}: second evt-auto JOIN ${j.id}`);
    const early = (j.episodeIndex !== undefined && target.episodeIndex !== undefined && j.episodeIndex < target.episodeIndex)
      || (j.chapterIndex !== undefined && target.chapterIndex !== undefined && j.chapterIndex < target.chapterIndex);
    if (early) throw new Error(`${id}: JOIN ${j.id} (${fmt(j)}) is before first_appearance ${fmt(target)}`);
  }
}

// keep the evt-auto JOINs in entity order next to each other (stable diff): no re-sort of characterEvents
const md = [
  '# Phase 3 round 2 — first appearance and JOIN changes',
  '',
  'Generated by `scripts/first-appearance/apply.ts` from `data-candidates/phase3/first-appearance.json` (infobox `first-appearance`, fetched with the phase-1 MediaWiki client) and `scripts/first-appearance/manual.json`.',
  '',
  `first_appearance filled for ${filled} entities (all ${data.entities.length} now have one).`,
  '',
  '## Hand-picked values (irregular infobox)',
  '',
  '| entity | infobox text | value | why |',
  '|---|---|---|---|',
  ...report,
  '',
  '## Existing first_appearance values that changed',
  '',
  '| entity | before | after (wiki) |',
  '|---|---|---|',
  ...faRows,
  '',
  '## JOIN changes',
  '',
  '| entity | event | before | after | first_appearance |',
  '|---|---|---|---|---|',
  ...joinRows,
  '',
];
fs.writeFileSync(path.join(ROOT, 'data-candidates/phase3/join-changes.md'), md.join('\n'));
console.log(`filled ${filled}; manual ${report.length}; fa changed ${faRows.length}; JOIN rows ${joinRows.length}`);
if (!DRY) fs.writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n');
