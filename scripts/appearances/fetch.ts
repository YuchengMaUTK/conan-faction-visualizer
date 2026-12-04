/**
 * Build public/appearances.json — the episodes and manga files each character appears in.
 *
 * Usage: npx tsx scripts/appearances/fetch.ts [--refresh]
 *
 * For every entity it reads "<Page> Appearances" through the MediaWiki API, where <Page> is the
 * entity's wiki page plus the English name of each persona (so "Conan Edogawa Appearances" is
 * merged into Shinichi Kudo, "Subaru Okiya Appearances" into Shuichi Akai, ...). Missing pages are
 * skipped. Same client as phase 1: project User-Agent, ≤1 request/s, raw responses cached in
 * scripts/cache/ (git-ignored); --refresh re-downloads.
 *
 * Pairwise co-appearance is NOT stored: the frontend counts shared issues up to the current
 * timeline point / spoiler progress so that later co-appearances do not leak.
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT } from '../bo-timeline/mw-client.ts';
import { applyExclusions, parseAppearancePage, resolveAppearances } from './parse-lib.ts';

const refresh = process.argv.includes('--refresh');
const dataFile = path.join(ROOT, 'public/conan-data.json');
const outFile = path.join(ROOT, 'public/appearances.json');

function titleFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  const m = url.match(/\/wiki\/([^?#]+)/);
  return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null;
}

async function fetchPage(title: string): Promise<{ title: string; wikitext: string } | null> {
  try {
    const j = await mwGet({ action: 'parse', page: `${title} Appearances`, prop: 'wikitext', redirects: '1' }, refresh);
    return { title: j.parse.title, wikitext: j.parse.wikitext['*'] };
  } catch (e) {
    if (/missingtitle/.test(String(e))) return null;
    throw e;
  }
}

async function main() {
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf-8'));
  const { totalEpisodes, totalChapters } = data.metadata;
  const characters: Record<string, { episodes: number[]; chapters: number[]; pages: string[] }> = {};
  const report: string[] = [];
  for (const entity of data.entities) {
    const candidates = new Set<string>();
    const t = titleFromUrl(entity.wiki_url);
    if (t) candidates.add(t);
    for (const p of entity.personas) if (p.name?.en) candidates.add(p.name.en);
    const eps = new Set<number>();
    const chs = new Set<number>();
    const pages: string[] = [];
    for (const c of candidates) {
      const page = await fetchPage(c);
      if (!page || pages.includes(page.title)) continue;
      pages.push(page.title);
      const parsed = parseAppearancePage(page.wikitext);
      resolveAppearances(parsed.episodes, totalEpisodes).forEach(n => eps.add(n));
      resolveAppearances(parsed.chapters, totalChapters).forEach(n => chs.add(n));
      for (const w of parsed.warnings) report.push(`${page.title}: ${w}`);
      if (parsed.episodes?.inverse || parsed.chapters?.inverse) report.push(`${page.title}: inverse list expanded`);
    }
    if (pages.length === 0) { report.push(`${entity.entity_id}: no Appearances page`); continue; }
    characters[entity.entity_id] = {
      episodes: applyExclusions(entity.entity_id, 'episodes', [...eps].sort((a, b) => a - b)),
      chapters: applyExclusions(entity.entity_id, 'chapters', [...chs].sort((a, b) => a - b)),
      pages,
    };
    console.log(`  ${entity.entity_id}: ${eps.size} ep, ${chs.size} ch  (${pages.join(', ')})`);
  }
  const out = {
    source: 'https://www.detectiveconanworld.com/wiki/ — "<Name> Appearances" pages (main Manga/Anime lists; background cameos excluded)',
    generated: new Date().toISOString().slice(0, 10),
    totalEpisodes,
    totalChapters,
    characters,
  };
  const json = JSON.stringify(out);
  fs.writeFileSync(outFile, json + '\n');
  console.log(`\nWrote ${outFile} — ${Object.keys(characters).length} characters, ${(json.length / 1024).toFixed(1)} KB`);
  console.log(report.map(r => '  - ' + r).join('\n'));
}
main().catch(e => { console.error(e); process.exit(1); });
