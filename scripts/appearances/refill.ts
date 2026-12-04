/**
 * Phase 4: refill public/appearances.json for main-series entities that have no appearance data.
 *
 * Usage: npx tsx scripts/appearances/refill.ts [entity_id ...]
 *   (default: every main-series entity whose episodes and chapters are both empty or missing)
 *
 * Why: pages of Magic Kaito characters ("Kaitou Kid Appearances", "Kaito Kuroba Appearances",
 * "Aoko Nakamori Appearances") call the main sections "Detective Conan Manga" / "Detective Conan
 * Anime"; the parser used to read only "Manga" / "Anime", so their lists came out empty in the
 * original scrape (commit 1e9f3b5), and the phase-3 merge of e_kaitou_kid into e_kaito_kuroba
 * (a union) merged two empty lists. parse-lib.ts now accepts both headings.
 *
 * Same client as fetch.ts (phase-1 MediaWiki client: project User-Agent, ≤1 request/s, cache in
 * scripts/cache/, not committed). Only the listed entities are touched; their new lists are the union
 * of the old list and every "<Name> Appearances" page found (wiki page title + persona English names).
 * Writes data-candidates/phase4/appearances-refill.json (entity → pages + revids + counts).
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT } from '../bo-timeline/mw-client.ts';
import { applyExclusions, parseAppearancePage, resolveAppearances } from './parse-lib.ts';

const dataFile = path.join(ROOT, 'public/conan-data.json');
const outFile = path.join(ROOT, 'public/appearances.json');
const reportFile = path.join(ROOT, 'data-candidates/phase4/appearances-refill.json');

const titleFromUrl = (url?: string) => { const m = url?.match(/\/wiki\/([^?#]+)/); return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null; };

async function main() {
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  const app = JSON.parse(fs.readFileSync(outFile, 'utf-8'));
  const { totalEpisodes, totalChapters } = data.metadata;
  const empty = (id: string) => { const r = app.characters[id]; return !r || (!r.episodes?.length && !r.chapters?.length); };
  const wanted = process.argv.slice(2);
  const targets = data.entities.filter((e: any) => (wanted.length ? wanted.includes(e.entity_id) : !e.canon && empty(e.entity_id)));
  const report: Record<string, any> = {};
  for (const e of targets) {
    const titles = new Set<string>();
    const t = titleFromUrl(e.wiki_url);
    if (t) titles.add(t);
    for (const p of e.personas) if (p.name?.en) titles.add(p.name.en);
    const rec = app.characters[e.entity_id] ?? { episodes: [], chapters: [], pages: [] };
    const eps = new Set<number>(rec.episodes), chs = new Set<number>(rec.chapters);
    const pages: { page: string; revid: number; episodes: number; chapters: number }[] = [];
    for (const title of titles) {
      let j: any;
      try { j = await mwGet({ action: 'parse', page: `${title} Appearances`, prop: 'wikitext|revid', redirects: '1' }); }
      catch (err) { if (/missingtitle/.test(String(err))) continue; throw err; }
      if (pages.some((p) => p.page === j.parse.title)) continue;
      const parsed = parseAppearancePage(j.parse.wikitext['*']);
      const pe = resolveAppearances(parsed.episodes, totalEpisodes), pc = resolveAppearances(parsed.chapters, totalChapters);
      pe.forEach((n) => eps.add(n)); pc.forEach((n) => chs.add(n));
      pages.push({ page: j.parse.title, revid: j.parse.revid, episodes: pe.length, chapters: pc.length });
    }
    const before = { episodes: rec.episodes.length, chapters: rec.chapters.length };
    rec.episodes = applyExclusions(e.entity_id, 'episodes', [...eps].sort((a, b) => a - b));
    rec.chapters = applyExclusions(e.entity_id, 'chapters', [...chs].sort((a, b) => a - b));
    rec.pages = [...new Set([...(rec.pages ?? []), ...pages.map((p) => p.page)])];
    if (pages.length) app.characters[e.entity_id] = rec;
    report[e.entity_id] = { before, after: { episodes: rec.episodes.length, chapters: rec.chapters.length }, pages };
    console.log(`  ${e.entity_id}: ep ${before.episodes} → ${rec.episodes.length}, ch ${before.chapters} → ${rec.chapters.length} (${pages.map((p) => `${p.page} ${p.revid}`).join('; ') || 'no page'})`);
  }
  fs.writeFileSync(outFile, JSON.stringify(app) + '\n');
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
}
main().catch((e) => { console.error(e); process.exit(1); });
