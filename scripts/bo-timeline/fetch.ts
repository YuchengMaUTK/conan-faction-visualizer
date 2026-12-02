/**
 * Step 1 — Fetch Black Organization timeline via the MediaWiki API.
 *
 * Usage: npx tsx scripts/bo-timeline/fetch.ts [--refresh] [--limit 20]
 *
 * Fetches the section list, the page revision, and the wikitext of every
 * section up to (and including) the N-th numbered section. Raw responses are
 * cached in scripts/cache/ (git-ignored); --refresh re-downloads.
 */
import { getSections, getSectionWikitext, getRevision } from './mw-client.ts';
import { parseHeading } from './parse-lib.ts';

const args = process.argv.slice(2);
const refresh = args.includes('--refresh');
const limitIdx = args.indexOf('--limit');
const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 20;

async function main() {
  const rev = await getRevision(undefined, refresh);
  console.log(`Revision ${rev.revid} (${rev.timestamp})`);
  const sections = await getSections(refresh);
  let numbered = 0;
  for (const s of sections) {
    if (numbered >= limit) break;
    const wt = await getSectionWikitext(s.index, refresh);
    const h = parseHeading(wt.split('\n')[0]);
    if (h.numbered && Number(s.level) === 3) numbered++;
    console.log(`  [${s.index}] ${h.numbered ? 'numbered' : 'unnumbered'}: ${h.title}`);
  }
  console.log(`Fetched sections through ${numbered} numbered sections.`);
}
main().catch(e => { console.error(e); process.exit(1); });
