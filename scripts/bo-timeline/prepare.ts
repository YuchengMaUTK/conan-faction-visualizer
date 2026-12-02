/**
 * Step 2 — Parse cached sections and prepare LLM prompt inputs.
 *
 * Usage: npx tsx scripts/bo-timeline/prepare.ts [--limit 20]
 * (run fetch.ts first; this script only reads scripts/cache/ plus redirect
 * lookups, which are themselves cached)
 *
 * Outputs:
 *   scripts/cache/prompts/section-<index>.md  prompt for the LLM (git-ignored, contains wiki text)
 *   data-candidates/parse-report.json         sections, ranges, matched/unmatched people (committed)
 */
import * as fs from 'fs';
import * as path from 'path';
import { ROOT, CACHE_DIR, PAGE, mwGet, getSections, getSectionWikitext, getRevision } from './mw-client.ts';
import { parseSectionWikitext, normTitle, type Range } from './parse-lib.ts';
import { buildPrompt } from './prompt.ts';

const args = process.argv.slice(2);
const limitIdx = args.indexOf('--limit');
const LIMIT = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 20;
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8'));
const OUT_DIR = path.join(ROOT, 'data-candidates');
const PROMPT_DIR = path.join(CACHE_DIR, 'prompts');

/** Pages linked from the timeline that are clearly not people. */
const NON_CHARACTER = /^(Volume \d+|APTX|Black Organization$|Tropical Land|FBI$|CIA$|Public Security|Tokyo Metropolitan|Detective Boys$|Teitan|Haido|Beika|List of|Episode|Chapter|Mantendo|Shinkansen)/i;

// entity lookup by normalized wiki page title
const byTitle = new Map<string, any>();
for (const e of DATA.entities) {
  if (e.wiki_url) byTitle.set(normTitle(e.wiki_url.split('/wiki/')[1]), e);
}
/** Persona pages (e.g. "Conan Edogawa", "Ai Haibara") that have their own wiki page but are personas of an entity. */
const byPersonaTitle = new Map<string, any>();
for (const e of DATA.entities) for (const p of e.personas) {
  const t = normTitle(p.name.en);
  if (!byTitle.has(t)) byPersonaTitle.set(t, e);
}

/**
 * Name-mention index for people mentioned in plain text without a link
 * (the wiki only links a name the first time it appears on the page).
 * Uses full English names, codenames and unambiguous name tokens.
 */
const STOP = new Set(['The', 'Man', 'Black', 'Organization', 'Detective', 'Doctor', 'Officer', 'Inspector', 'Miss', 'Mister', 'Boss', 'Woman', 'Bar', 'Shrunk', 'Kid']);
const mentionIndex = new Map<string, Set<string>>();
function addAlias(alias: string | null | undefined, entityId: string) {
  if (!alias) return;
  const a = alias.trim();
  if (a.length < 3 || STOP.has(a)) return;
  if (!mentionIndex.has(a)) mentionIndex.set(a, new Set());
  mentionIndex.get(a)!.add(entityId);
}
for (const e of DATA.entities) {
  const names = [e.true_name.en, ...e.personas.map((p: any) => p.name.en)];
  for (const n of names) {
    if (/[()]/.test(n)) continue;
    addAlias(n, e.entity_id);
    // Only split real personal names: skip descriptive names ("Female forensics member")
    // and title + surname names ("Detective Hirota", whose surname clashes with an alias in the plot).
    if (/\b[a-z]/.test(n) || /^(Detective|Inspector|Officer|Doctor|Dr\.|Professor|Superintendent)\b/.test(n)) continue;
    for (const tok of n.split(/\s+/)) if (tok.length >= 4) addAlias(tok, e.entity_id);
  }
  for (const p of e.personas) addAlias(p.codename, e.entity_id);
}
function mentionedEntities(text: string): string[] {
  const found: string[] = [];
  for (const [alias, ids] of mentionIndex) {
    if (ids.size !== 1) continue; // ambiguous token (e.g. "Kudo", "Miyano")
    const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
    if (re.test(text)) { const id = [...ids][0]; if (!found.includes(id)) found.push(id); }
  }
  return found;
}

/** Resolve redirects + categories for titles (batched, cached). */
async function resolveTitles(titles: string[]): Promise<Map<string, { target: string; categories: string[]; missing: boolean }>> {
  const out = new Map<string, { target: string; categories: string[]; missing: boolean }>();
  const sorted = [...new Set(titles)].sort();
  for (let i = 0; i < sorted.length; i += 40) {
    const batch = sorted.slice(i, i + 40);
    const j = await mwGet({ action: 'query', titles: batch.join('|'), redirects: '1', prop: 'categories', cllimit: 'max' });
    const redirect = new Map<string, string>();
    for (const n of j.query.normalized ?? []) redirect.set(n.from, n.to);
    const redir2 = new Map<string, string>();
    for (const r of j.query.redirects ?? []) redir2.set(r.from, r.to);
    const pages = new Map<string, any>();
    for (const p of Object.values<any>(j.query.pages)) pages.set(p.title, p);
    for (const t of batch) {
      let target = redirect.get(t) ?? t;
      target = redir2.get(target) ?? target;
      const p = pages.get(target);
      out.set(t, {
        target: normTitle(target),
        categories: (p?.categories ?? []).map((c: any) => String(c.title).replace(/^Category:/, '')),
        missing: !p || 'missing' in p,
      });
    }
  }
  return out;
}

function looksLikeCharacter(title: string, categories: string[]): boolean {
  if (NON_CHARACTER.test(title)) return false;
  if (categories.length === 0) return false;
  return categories.some(c => /characters|members|agents|officers|detectives|criminals|culprits|victims|suspects|deceased|family/i.test(c));
}

async function main() {
  const rev = await getRevision();
  const sections = await getSections();
  const report: any = { page: PAGE, revid: rev.revid, revTimestamp: rev.timestamp, limit: LIMIT, sections: [], unnumbered: [], possibleNewCharacters: [] };
  const parsed: { index: string; p: ReturnType<typeof parseSectionWikitext> }[] = [];
  let numbered = 0;
  for (const s of sections) {
    if (numbered >= LIMIT) break;
    const wt = await getSectionWikitext(s.index);
    const p = parseSectionWikitext(wt);
    if (Number(s.level) !== 3) {
      // level 1/2 containers and level 4 subsections (already included in their parent's wikitext)
      if (Number(s.level) <= 2 || !p.heading.numbered) {
        report.unnumbered.push({ index: s.index, level: Number(s.level), title: p.heading.title, reason: Number(s.level) === 4 ? 'subsection (merged into parent section)' : 'container / no chapter-episode numbers' });
      }
      continue;
    }
    if (!p.heading.numbered) {
      report.unnumbered.push({ index: s.index, level: 3, title: p.heading.title, reason: 'no chapter/episode numbers in heading — skipped' });
      continue;
    }
    numbered++;
    parsed.push({ index: s.index, p });
  }

  const allLinks = parsed.flatMap(x => x.p.links).filter(t => !byTitle.has(t));
  const resolved = await resolveTitles(allLinks);
  const newChars = new Map<string, { title: string; sections: string[]; categories: string[] }>();

  fs.mkdirSync(PROMPT_DIR, { recursive: true });
  for (const { index, p } of parsed) {
    const people: any[] = [];
    const unmatched: string[] = [];
    for (const t of p.links) {
      let e = byTitle.get(t) ?? byPersonaTitle.get(t);
      let via: string | undefined = byTitle.has(t) ? undefined : byPersonaTitle.has(t) ? 'persona page' : undefined;
      if (!e) {
        const r = resolved.get(t);
        if (r && (byTitle.has(r.target) || byPersonaTitle.has(r.target))) { e = byTitle.get(r.target) ?? byPersonaTitle.get(r.target); via = `redirect → ${r.target}`; }
        else if (r && !r.missing && looksLikeCharacter(r.target, r.categories)) {
          unmatched.push(r.target);
          const n = newChars.get(r.target) ?? { title: r.target, sections: [], categories: r.categories.slice(0, 6) };
          n.sections.push(index);
          newChars.set(r.target, n);
        }
      }
      if (e && !people.some(x => x.entity_id === e.entity_id)) {
        people.push({
          entity_id: e.entity_id,
          match: 'wiki link',
          wiki_title: t,
          ...(via ? { via } : {}),
          name: e.true_name.zh ?? e.true_name.en,
          status: e.status,
          personas: e.personas.map((x: any) => ({ persona_id: x.persona_id, name: x.name.zh ?? x.name.en, en: x.name.en, faction: x.faction, codename: x.codename ?? null })),
        });
      }
    }
    for (const id of mentionedEntities(p.text)) {
      if (people.some(x => x.entity_id === id)) continue;
      const e = DATA.entities.find((x: any) => x.entity_id === id);
      people.push({
        entity_id: id, match: 'name mention (no link in this section)',
        name: e.true_name.zh ?? e.true_name.en, status: e.status,
        personas: e.personas.map((x: any) => ({ persona_id: x.persona_id, name: x.name.zh ?? x.name.en, en: x.name.en, faction: x.faction, codename: x.codename ?? null })),
      });
    }
    const input = {
      source: { page: PAGE, section: Number(index), revid: rev.revid },
      title: p.heading.title,
      name: p.heading.name,
      chapters: p.heading.chapters as Range,
      episodes: p.heading.episodes as Range,
      text: p.text,
      people,
    };
    fs.writeFileSync(path.join(PROMPT_DIR, `section-${index}.input.json`), JSON.stringify(input, null, 2));
    fs.writeFileSync(path.join(PROMPT_DIR, `section-${index}.md`), buildPrompt(input));
    report.sections.push({
      index: Number(index), title: p.heading.title, chapters: p.heading.chapters, episodes: p.heading.episodes,
      linkedPeople: people.filter(x => x.match === 'wiki link').map(x => x.entity_id + (x.via ? ` (${x.via})` : '')),
      mentionedPeople: people.filter(x => x.match !== 'wiki link').map(x => x.entity_id),
      unmatchedCharacters: unmatched,
    });
  }
  report.possibleNewCharacters = [...newChars.values()];
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'parse-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(`Prepared ${parsed.length} sections; ${report.unnumbered.length} unnumbered; ${newChars.size} possible new characters.`);
  console.log(`Prompts: ${path.relative(ROOT, PROMPT_DIR)}/section-<index>.md`);
}
main().catch(e => { console.error(e); process.exit(1); });
