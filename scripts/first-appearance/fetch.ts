/**
 * Phase 3 round 2 — read every entity's infobox `first-appearance` from the wiki.
 *
 * Usage: npx tsx scripts/first-appearance/fetch.ts
 * Uses the phase-1 MediaWiki client (same User-Agent, ≤1 req/s, cached in scripts/cache/).
 * Writes data-candidates/phase3/first-appearance.json: entity → page, revid, infobox raw text, parsed value.
 * Irregular infobox values are flagged `irregular: true`; their final values are set by hand in
 * scripts/first-appearance/manual.json (see apply.ts).
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT } from '../bo-timeline/mw-client.ts';
import { parseFirstAppearance } from './parse-lib.ts';

function titleFromUrl(url: string): string {
  const m = url.match(/\/wiki\/([^?#]+)/);
  if (!m) throw new Error(`bad wiki_url ${url}`);
  return decodeURIComponent(m[1]);
}

/** Pull the `first-appearance` field out of the first infobox (value may span lines until the next `|field =`). */
export function infoboxField(wt: string, name: string): string | null {
  const re = new RegExp(`^\\s*\\|\\s*${name}\\s*=([\\s\\S]*?)(?=^\\s*\\|\\s*[\\w -]+?\\s*=|^\\}\\})`, 'im');
  const m = wt.match(re);
  return m ? m[1].trim() : null;
}

async function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8'));
  const out: Record<string, unknown> = {};
  for (const e of data.entities) {
    const title = titleFromUrl(e.wiki_url);
    const j = await mwGet({ action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1', section: '0' });
    const raw = infoboxField(j.parse.wikitext['*'], 'first-appearance');
    const parsed = raw ? parseFirstAppearance(raw) : null;
    out[e.entity_id] = { page: j.parse.title, revid: j.parse.revid, raw, ...parsed };
    console.log(`${e.entity_id.padEnd(40)} ${raw ? raw.replace(/\s+/g, ' ').slice(0, 110) : '(no field)'}`);
  }
  const file = path.join(ROOT, 'data-candidates/phase3/first-appearance.json');
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
  console.log(`wrote ${file}`);
}
main().catch(e => { console.error(e); process.exit(1); });
