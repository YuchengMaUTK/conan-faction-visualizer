/**
 * Phase 5 gate 1 — fetch the dedicated relationship pages ("A and B", from {{main|…}} links in the roster
 * pages' Relationships sections and from Category:Relationships) plus character timeline pages, via the
 * phase-1 client (same User-Agent, ≤1 req/s, cache in scripts/cache/, not committed).
 * Writes scripts/cache/phase5/extra/<Title>.txt and merges the revids into data-candidates/phase5/pages.json.
 * Usage: npx tsx scripts/relation-events/fetch-extra.ts [extra titles…]
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT, CACHE_DIR } from '../bo-timeline/mw-client.ts';

const SRC = path.join(CACHE_DIR, 'phase5');
const OUT = path.join(SRC, 'extra');
const PAGES = path.join(ROOT, 'data-candidates/phase5/pages.json');

async function getWithRetry(params: Record<string, string>): Promise<any> {
  for (let i = 0; ; i++) {
    try { return await mwGet(params); } catch (e) {
      if (i >= 3) throw e;
      console.warn(String(e).slice(0, 120), '— retrying');
      await new Promise(r => setTimeout(r, 5000 * (i + 1)));
    }
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const titles = new Set<string>(process.argv.slice(2));
  for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.txt'))) {
    const t = fs.readFileSync(path.join(SRC, f), 'utf-8');
    for (const m of t.matchAll(/\{\{main\|([^}|]+)/g)) {
      const title = m[1].trim();
      if (/ and | timeline$/.test(title)) titles.add(title);
    }
  }
  // only keep category pages whose two sides are both roster characters (page titles or persona aliases)
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8'));
  const pageMap: Record<string, string> = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/relations/pages.json'), 'utf-8'));
  const names = new Set<string>(['Conan Edogawa', 'Ai Haibara', 'Kaitou Kid', 'Bourbon', 'Kir', 'Rye', 'Scotch', 'Sherry', 'Tooru Amuro', 'Subaru Okiya', 'Rena Mizunashi', 'Rum', 'Hidemi Hondou']);
  for (const [t, e] of Object.entries(pageMap)) if (data.roster.includes(e)) names.add(t.replace(/_/g, ' '));
  const bothRoster = (t: string) => { const m = t.match(/^(.+?) and (.+)$/); return !!m && names.has(m[1]) && names.has(m[2]); };
  const cat = await getWithRetry({ action: 'query', list: 'categorymembers', cmtitle: 'Category:Relationships', cmlimit: '500' });
  for (const p of cat.query?.categorymembers ?? []) if (bothRoster(p.title)) titles.add(p.title);
  const revs = fs.existsSync(PAGES) ? JSON.parse(fs.readFileSync(PAGES, 'utf-8')) : {};
  for (const title of [...titles].sort()) {
    const file = path.join(OUT, `${title.replace(/[\/ ]/g, '_')}.txt`);
    try {
      const j = await getWithRetry({ action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1' });
      fs.writeFileSync(file, `# ${j.parse.title} revid ${j.parse.revid}\n` + j.parse.wikitext['*']);
      revs[j.parse.title] = { entity: null, revid: j.parse.revid };
    } catch (e) { console.warn('skip', title, String(e).slice(0, 100)); }
  }
  fs.writeFileSync(PAGES, JSON.stringify(revs, null, 2) + '\n');
  console.log(`fetched ${titles.size} extra titles`);
}
main().catch(e => { console.error(e); process.exit(1); });
