/**
 * Phase 4 gate 1 — fetch supplementary wiki pages (Volume_N plot summaries, character History)
 * through the phase-1 MediaWiki client (same User-Agent, ≤1 req/s, cached in scripts/cache/).
 *
 * Usage: npx tsx scripts/bo-timeline/phase4/fetch-pages.ts [Title ...]
 *   with no titles, fetches every title listed in scripts/bo-timeline/phase4/pages.json.
 * Writes scripts/cache/phase4/<Title>.wikitext (git-ignored) and merges title → revid into
 * data-candidates/phase4/pages.json (committed, so every candidate source can be checked).
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT, CACHE_DIR } from '../mw-client.ts';

const LIST = path.join(ROOT, 'scripts/bo-timeline/phase4/pages.json');
const REVS = path.join(ROOT, 'data-candidates/phase4/pages.json');
const OUT = path.join(CACHE_DIR, 'phase4');
export const pageFile = (title: string) => path.join(OUT, `${title.replace(/[\/ ]/g, '_')}.wikitext`);

async function main() {
  const args = process.argv.slice(2);
  const titles: string[] = args.length ? args : JSON.parse(fs.readFileSync(LIST, 'utf-8'));
  fs.mkdirSync(OUT, { recursive: true });
  const revs: Record<string, { revid: number; title: string }> = fs.existsSync(REVS) ? JSON.parse(fs.readFileSync(REVS, 'utf-8')) : {};
  for (const title of titles) {
    try {
      const j = await mwGet({ action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1' });
      fs.writeFileSync(pageFile(title), j.parse.wikitext['*']);
      revs[title] = { revid: j.parse.revid, title: j.parse.title };
      console.log(`  ${title} → ${j.parse.title} rev ${j.parse.revid} (${j.parse.wikitext['*'].length} chars)`);
    } catch (e: any) {
      console.log(`  ${title}: ${e.message}`);
    }
  }
  const sorted = Object.fromEntries(Object.entries(revs).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));
  fs.writeFileSync(REVS, JSON.stringify(sorted, null, 2) + '\n');
}
main().catch(e => { console.error(e); process.exit(1); });
