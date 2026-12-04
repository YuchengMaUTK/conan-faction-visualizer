/**
 * Phase 5 gate 1 — fetch the wikitext of the 85 roster characters' pages (roster = conan-data.json
 * `roster`, page titles from scripts/relations/pages.json) via the phase-1 MediaWiki client
 * (same User-Agent, ≤1 req/s, raw responses cached in scripts/cache/, not committed).
 * Then split out the Relationships / History / Personality-free sections into
 * scripts/cache/phase5/<entity>.txt for reading, and write data-candidates/phase5/pages.json (title → revid).
 * Usage: npx tsx scripts/relation-events/fetch.ts
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT, CACHE_DIR } from '../bo-timeline/mw-client.ts';

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8'));
const pages: Record<string, string> = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/relations/pages.json'), 'utf-8'));
const roster: string[] = data.roster;
const OUT = path.join(CACHE_DIR, 'phase5');
const KEEP = /^(relationships?|history|background|story|plot|past)/i;

/** Keep level-2 sections whose heading matches KEEP (with all their subsections). */
export function pickSections(wt: string): string {
  const lines = wt.split('\n');
  const out: string[] = [];
  let keep = false;
  for (const ln of lines) {
    const m = ln.match(/^(=+)\s*(.*?)\s*\1\s*$/);
    if (m && m[1].length === 2) keep = KEEP.test(m[2]);
    if (keep) out.push(ln);
  }
  return out.join('\n');
}

async function getWithRetry(params: Record<string, string>): Promise<any> {
  for (let i = 0; ; i++) {
    try { return await mwGet(params); } catch (e) {
      if (i >= 5) throw e;
      console.warn(String(e).slice(0, 120), '— retrying');
      await new Promise(r => setTimeout(r, 15000 * (i + 1)));
    }
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const revs: Record<string, { entity: string; revid: number }> = {};
  for (const ent of roster) {
    const title = Object.keys(pages).find(t => pages[t] === ent);
    if (!title) { console.warn('no page for', ent); continue; }
    let j: any;
    try { j = await getWithRetry({ action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1' }); }
    catch (e) { console.warn('SKIP', title, String(e).slice(0, 100)); continue; }
    const wt: string = j.parse.wikitext['*'];
    fs.writeFileSync(path.join(OUT, `${ent}.txt`), `# ${j.parse.title} revid ${j.parse.revid}\n` + pickSections(wt));
    revs[j.parse.title] = { entity: ent, revid: j.parse.revid };
  }
  fs.mkdirSync(path.join(ROOT, 'data-candidates/phase5'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'data-candidates/phase5/pages.json'), JSON.stringify(revs, null, 2) + '\n');
  console.log(`fetched ${Object.keys(revs).length} pages`);
}
if (process.argv[1]?.endsWith('fetch.ts')) main().catch(e => { console.error(e); process.exit(1); });
