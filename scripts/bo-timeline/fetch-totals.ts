/**
 * Look up the latest aired anime episode and the latest published manga chapter
 * on the wiki (used for metadata.totalEpisodes / totalChapters).
 *
 * Usage: npx tsx scripts/bo-timeline/fetch-totals.ts [--season "Season 31"] [--today YYYY-MM-DD] [--refresh]
 *
 * - Episodes: the highest {{SeasonItem|<ep>|…|<air date>}} on the current season page aired on or before today.
 * - Chapters: the highest chapter number on "Chapters not yet scheduled to animate"
 *   (the list of published chapters that have not been adapted yet).
 */
import { mwGet } from './mw-client.ts';

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const refresh = args.includes('--refresh');
const season = opt('--season') ?? 'Season 31';
const today = new Date(opt('--today') ?? new Date().toISOString().slice(0, 10));

async function main() {
  const s = await mwGet({ action: 'parse', page: season, prop: 'wikitext' }, refresh);
  const sw: string = s.parse.wikitext['*'];
  let latestEp = 0;
  let latestDate = '';
  for (const m of sw.matchAll(/\{\{SeasonItem\|(\d+)\|[^|]*\|[\s\S]*?\|([A-Z][a-z]+ \d{1,2}, \d{4})\|/g)) {
    const ep = Number(m[1]);
    const d = new Date(m[2] + ' UTC');
    if (d <= today && ep > latestEp) { latestEp = ep; latestDate = m[2]; }
  }
  const c = await mwGet({ action: 'parse', page: 'Chapters not yet scheduled to animate', prop: 'wikitext' }, refresh);
  const cw: string = c.parse.wikitext['*'];
  const dc = cw.split('== Magic Kaito ==')[0];
  const chapters = [...dc.matchAll(/\((\d{3,4})(?:-(\d{3,4}))?\)/g)].map(m => Number(m[2] ?? m[1]));
  const latestCh = Math.max(...chapters);
  console.log(JSON.stringify({ season, today: today.toISOString().slice(0, 10), totalEpisodes: latestEp, latestEpisodeAirDate: latestDate, totalChapters: latestCh }, null, 2));
}
main().catch(e => { console.error(e); process.exit(1); });
