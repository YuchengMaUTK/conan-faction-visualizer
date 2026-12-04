/**
 * Parsing helpers for "<Name> Appearances" pages on detectiveconanworld.com.
 *
 * Page format (checked on Shuichi Akai, Gin, Ai Haibara, Jodie Starling, Vermouth, Conan Edogawa):
 *   == Manga ==
 *   <onlyinclude>{{Appearances|chapters|Name|
 *   {{appear file|vol=29|287|The Unseen Horror}}
 *   {{appear file|vol=33|332|Bloody Valentine 2|note=Background}}
 *   }}</onlyinclude>
 *   == Anime ==
 *   <onlyinclude>{{Appearances|episodes|Name|
 *   {{appear ep|230|The Mysterious Passenger|part=1}}
 *   {{appear ep|link=The Desperate Revival|190|The Desperate Revival (The Third Choice)|note=...}}
 *   }}</onlyinclude>
 *
 * Rules (agreed with the reviewer):
 * - Only the main "Manga" and "Anime" sections count. Sub-sections (Zero's Tea Time, Hanzawa),
 *   "Special Manga", movies, OVAs, specials, openings and closings are ignored.
 * - Flashback entries count; Background entries do not (unless the note also says flashback).
 * - `option=inverse` lists (e.g. Conan Edogawa) name the issues the character is NOT in;
 *   they are expanded to 1..total minus the listed numbers.
 */

export interface AppearanceEntry {
  number: number;
  note?: string;
}

export interface AppearanceList {
  kind: 'chapters' | 'episodes';
  inverse: boolean;
  entries: AppearanceEntry[];
}

export interface ParsedAppearancePage {
  chapters?: AppearanceList;
  episodes?: AppearanceList;
  warnings: string[];
}

interface Section {
  level: number;
  title: string;
  body: string;
}

/** Split wikitext into sections; each body stops at the next heading of any level. */
export function splitSections(wikitext: string): Section[] {
  const re = /^(={2,6})\s*(.*?)\s*\1\s*$/gm;
  const heads: { level: number; title: string; start: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(wikitext))) heads.push({ level: m[1].length, title: m[2].trim(), start: m.index, end: m.index + m[0].length });
  return heads.map((h, i) => ({ level: h.level, title: h.title, body: wikitext.slice(h.end, i + 1 < heads.length ? heads[i + 1].start : undefined) }));
}

/** Split template parameters on top-level pipes (ignores pipes inside [[...]] and {{...}}). */
export function splitParams(inner: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < inner.length; i++) {
    const two = inner.slice(i, i + 2);
    if (two === '[[' || two === '{{') { depth++; cur += two; i++; continue; }
    if ((two === ']]' || two === '}}') && depth > 0) { depth--; cur += two; i++; continue; }
    if (inner[i] === '|' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += inner[i];
  }
  out.push(cur);
  return out.map(s => s.trim());
}

/** Find every top-level `{{name|...}}` template body (without the braces). */
function findTemplates(text: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text.startsWith('{{', i)) {
      let depth = 0;
      for (let j = i; j < text.length; j++) {
        if (text.startsWith('{{', j)) { depth++; j++; continue; }
        if (text.startsWith('}}', j)) {
          depth--; j++;
          if (depth === 0) { out.push(text.slice(i + 2, j - 1)); i = j; break; }
        }
      }
    }
  }
  return out;
}

/** True when an appearance note marks a background-only cameo. */
export function isBackgroundOnly(note: string | undefined): boolean {
  if (!note) return false;
  return /backg?round/i.test(note) && !/flash\s*-?back/i.test(note);
}

/** Parse one `appear ep` / `appear file` template body. */
export function parseAppearTemplate(body: string): AppearanceEntry | null {
  const params = splitParams(body);
  const name = params[0].toLowerCase().replace(/\s+/g, ' ');
  if (name !== 'appear ep' && name !== 'appear file') return null;
  let number: number | undefined;
  let note: string | undefined;
  for (const p of params.slice(1)) {
    const eq = p.match(/^([a-z0-9_-]+)\s*=(.*)$/i);
    if (eq) {
      if (eq[1].toLowerCase() === 'note') note = eq[2].trim();
      continue;
    }
    if (number === undefined) {
      const n = /^\d+$/.test(p) ? Number(p) : NaN;
      if (Number.isNaN(n)) return null;
      number = n;
    }
  }
  if (number === undefined) return null;
  return note ? { number, note } : { number };
}

/** Parse the `{{Appearances|chapters|...}}` / `{{Appearances|episodes|...}}` block of a section. */
export function parseAppearancesBlock(sectionBody: string): AppearanceList | null {
  for (const t of findTemplates(sectionBody)) {
    const params = splitParams(t);
    if (params[0].toLowerCase() !== 'appearances') continue;
    const kind = params[1]?.toLowerCase();
    if (kind !== 'chapters' && kind !== 'episodes') continue;
    const inverse = params.some(p => /^option\s*=\s*inverse$/i.test(p));
    const entries: AppearanceEntry[] = [];
    for (const inner of findTemplates(t)) {
      const e = parseAppearTemplate(inner);
      if (e) entries.push(e);
    }
    return { kind, inverse, entries };
  }
  return null;
}

/** Parse a whole "<Name> Appearances" page. */
export function parseAppearancePage(rawWikitext: string): ParsedAppearancePage {
  // HTML comments sit right after headings on some pages ("== Anime ==<!-- ... -->")
  const wikitext = rawWikitext.replace(/<!--[\s\S]*?-->/g, '');
  const warnings: string[] = [];
  const result: ParsedAppearancePage = { warnings };
  for (const s of splitSections(wikitext)) {
    if (s.level !== 2) continue;
    // pages of Magic Kaito characters name the main sections "Detective Conan Manga" / "Detective Conan Anime"
    // (next to "Magic Kaito Manga", which does not count); before phase 4 these were skipped, so Kid, Kaito
    // and Aoko had empty lists
    const isManga = /^(detective conan\s+)?manga$/i.test(s.title);
    const isAnime = /^(detective conan\s+)?anime(\s*\(.*\))?$/i.test(s.title);
    if (!isManga && !isAnime) continue;
    const list = parseAppearancesBlock(s.body);
    if (!list) {
      if (s.body.trim()) warnings.push(`no Appearances block in non-empty section "${s.title}"`);
      continue;
    }
    const expected = isManga ? 'chapters' : 'episodes';
    if (list.kind !== expected) warnings.push(`section "${s.title}" holds a ${list.kind} list`);
    const raw = (s.body.match(/\[\[[^\]]*'''(File|Episode) \d+'''/g) ?? []).length;
    if (raw) warnings.push(`${raw} raw link entr${raw === 1 ? 'y' : 'ies'} in "${s.title}" ignored`);
    if (list.kind === 'chapters') result.chapters = list;
    else result.episodes = list;
  }
  return result;
}

/**
 * Resolve a parsed list into the sorted set of numbers the character counts as appearing in.
 * Background-only entries are dropped; inverse lists are expanded against 1..total.
 */
export function resolveAppearances(list: AppearanceList | undefined, total: number): number[] {
  if (!list) return [];
  if (list.inverse) {
    const absent = new Set(list.entries.map(e => e.number));
    const out: number[] = [];
    for (let i = 1; i <= total; i++) if (!absent.has(i)) out.push(i);
    return out;
  }
  const set = new Set<number>();
  for (const e of list.entries) if (!isBackgroundOnly(e.note) && e.number >= 1 && e.number <= total) set.add(e.number);
  return [...set].sort((a, b) => a - b);
}

/**
 * Per-character exclusions applied after parsing (re-scrapes must not bring these back).
 * - e_akemi, anime episode 13: Akemi Miyano page (revid 407671) infobox — "She is reintroduced in 128,
 *   though her previous appearance is ignored". Her anime first appearance counts as episode 128;
 *   the manga keeps File 13.
 */
export const APPEARANCE_EXCLUSIONS: Record<string, { episodes?: number[]; chapters?: number[]; why: string }> = {
  e_akemi: { episodes: [13], why: 'Akemi Miyano (revid 407671): "She is reintroduced in 128, though her previous appearance is ignored"' },
};

/** Drop the excluded issues of one entity from a resolved list. */
export function applyExclusions(entityId: string, kind: 'episodes' | 'chapters', numbers: number[]): number[] {
  const drop = new Set(APPEARANCE_EXCLUSIONS[entityId]?.[kind] ?? []);
  return drop.size ? numbers.filter((n) => !drop.has(n)) : numbers;
}
