/**
 * Phase 3 gate 1 — verify roster wiki titles + Japanese names via the MediaWiki API.
 * Usage: npx tsx scripts/relations/roster-check.ts <titles.txt>   (one wiki title per line)
 * Writes JSON to stdout. Uses scripts/bo-timeline/mw-client.ts (UA, 1 req/s, cache).
 */
import * as fs from 'fs';
import { mwGet } from '../bo-timeline/mw-client.ts';

const titles = fs.readFileSync(process.argv[2], 'utf-8').split('\n').map(s => s.trim()).filter(Boolean);

function field(wt: string, name: string): string | null {
  const m = wt.match(new RegExp(`\\|\\s*${name}\\s*=([^\\n]*)`, 'i'));
  return m ? m[1].trim() : null;
}

function clean(v: string | null): string | null {
  if (!v) return null;
  return v.replace(/<ref[^>]*>.*?<\/ref>/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<br\s*\/?>/gi, ' / ')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/\s+/g, ' ').trim() || null;
}

async function main() {
  const out: any[] = [];
  for (const t of titles) {
    try {
      const j = await mwGet({ action: 'parse', page: t, prop: 'wikitext|revid', section: '0', redirects: '1' });
      const wt: string = j.parse.wikitext['*'];
      out.push({ title: t, resolved: j.parse.title, revid: j.parse.revid,
        japanese: clean(field(wt, 'japanese-name')),
        relatives: clean(field(wt, 'relatives')),
        aliases: clean(field(wt, 'aliases')),
        occupation: clean(field(wt, 'occupation')),
        softRedirect: (wt.match(/SpoilerWarningArticle\|\[\[([^|\]]+)\|[^\]]*secret identity/) || [])[1] ?? null });
    } catch (e: any) { out.push({ title: t, error: String(e.message || e) }); }
  }
  console.log(JSON.stringify(out, null, 1));
}
main();
