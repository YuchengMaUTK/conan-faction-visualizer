/**
 * Phase 3 gate 2 — digest relationship sections from cached wikitext (run fetch.ts first).
 * Usage: npx tsx scripts/relations/extract.ts > scripts/cache/relations-digest.md
 * For each roster page: infobox relatives / first appearance, then every subsection of the
 * "Relationships" section whose heading names a known entity (stripped text, truncated).
 * Output is a reading aid for writing candidates by hand; it is not data.
 */
import * as fs from 'fs';
import * as path from 'path';
import { ROOT, CACHE_DIR } from '../bo-timeline/mw-client.ts';

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8'));
const pages: Record<string, { entity: string; revid: number; title: string }> =
  JSON.parse(fs.readFileSync(path.join(ROOT, 'data-candidates/phase3-pages.json'), 'utf-8'));
const MAX = Number(process.env.MAX || 700);

// name → entity id
const names: [string, string][] = [];
for (const e of data.entities) {
  const add = (n?: string) => n && n.length > 2 && names.push([n.toLowerCase(), e.entity_id]);
  add(e.true_name.en);
  for (const p of e.personas) add(p.name.en);
  if (e.wiki_url) add(decodeURIComponent(e.wiki_url.split('/wiki/')[1]).replace(/_/g, ' '));
}
for (const v of Object.values(pages)) names.push([v.title.toLowerCase(), v.entity]);
names.sort((a, b) => b[0].length - a[0].length);

export function strip(t: string): string {
  return t.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/\[\[(?:File|Image):[^\]]*(?:\[\[[^\]]*\]\][^\]]*)*\]\]/gi, '')
    .replace(/\{\{nihongo\|([^|}]*)[^}]*\}\}/gi, '$1').replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ').trim();
}

function match(heading: string): string[] {
  let h = ' ' + heading.toLowerCase() + ' ';
  const out: string[] = [];
  for (const [n, id] of names) if (h.includes(n)) { out.push(id); h = h.split(n).join(' '); }
  return [...new Set(out)];
}

for (const [title, info] of Object.entries(pages)) {
  const wt = fs.readFileSync(path.join(CACHE_DIR, 'relations', `${title}.wikitext`), 'utf-8');
  const field = (n: string) => strip((wt.match(new RegExp(`\\|\\s*${n}\\s*=([^\\n]*)`, 'i')) || [])[1] || '');
  console.log(`\n# ${info.title} — ${info.entity} (revid ${info.revid})`);
  console.log(`relatives: ${field('relatives')}`);
  console.log(`first: ${field('first-appearance')} | status: ${field('status')}`);
  const lines = wt.split('\n');
  let inRel = false, cur: { h: string; ids: string[]; body: string[] } | null = null;
  const flush = () => {
    if (cur && cur.ids.length) console.log(`- [${cur.h}] → ${cur.ids.join(',')}: ${strip(cur.body.join(' ')).slice(0, MAX)}`);
    cur = null;
  };
  for (const ln of lines) {
    const m = ln.match(/^(=+)\s*(.*?)\s*\1\s*$/);
    if (m) {
      const lvl = m[1].length;
      if (lvl === 2) { flush(); inRel = /relationship/i.test(m[2]); continue; }
      if (inRel) { flush(); cur = { h: strip(m[2]), ids: match(strip(m[2])).filter(x => x !== info.entity), body: [] }; }
      continue;
    }
    if (inRel && cur) cur.body.push(ln);
  }
  flush();
}
