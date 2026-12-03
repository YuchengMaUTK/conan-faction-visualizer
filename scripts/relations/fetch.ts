/**
 * Phase 3 gate 2 — fetch full wikitext of every roster page via the phase-1 MediaWiki client
 * (same User-Agent, ≤1 req/s, cached in scripts/cache/).
 * Usage: npx tsx scripts/relations/fetch.ts            # titles from scripts/relations/pages.json
 * Writes scripts/cache/relations/<Title>.wikitext and data-candidates/phase3-pages.json (title → revid).
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT, CACHE_DIR } from '../bo-timeline/mw-client.ts';

const pages: Record<string, string> = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/relations/pages.json'), 'utf-8'));
const OUT = path.join(CACHE_DIR, 'relations');

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const revs: Record<string, { entity: string; revid: number; title: string }> = {};
  for (const [title, entity] of Object.entries(pages)) {
    const j = await mwGet({ action: 'parse', page: title, prop: 'wikitext|revid', redirects: '1' });
    fs.writeFileSync(path.join(OUT, `${title.replace(/[\/]/g, '_')}.wikitext`), j.parse.wikitext['*']);
    revs[title] = { entity, revid: j.parse.revid, title: j.parse.title };
  }
  fs.writeFileSync(path.join(ROOT, 'data-candidates/phase3-pages.json'), JSON.stringify(revs, null, 2) + '\n');
  console.log(`fetched ${Object.keys(revs).length} pages`);
}
main().catch(e => { console.error(e); process.exit(1); });
