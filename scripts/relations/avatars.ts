/**
 * Phase 3 — avatars for the new characters, only from images that already exist on the wiki
 * (the infobox "image" of the character page, or the case-list thumbnail for characters without
 * a page). Nothing is drawn or generated. Characters whose image cannot be fetched keep the
 * generic silhouette (public/avatars/silhouette.svg) and are listed at the end.
 *
 * Usage: npx tsx scripts/relations/avatars.ts
 * Uses the phase-1 MediaWiki client for the API (same User-Agent, ≤1 req/s, cached); the image
 * download itself uses the same User-Agent and is throttled the same way.
 */
import * as fs from 'fs';
import * as path from 'path';
import { mwGet, ROOT, CACHE_DIR } from '../bo-timeline/mw-client.ts';

const USER_AGENT = 'conan-faction-visualizer-data/0.1 (+https://github.com/YuchengMaUTK/conan-faction-visualizer)';
const AVATARS = path.join(ROOT, 'public/avatars');
const DATA = path.join(ROOT, 'public/conan-data.json');

// persona → [cached wiki page, how to find the image]
const TARGETS: { persona: string; page: string; file?: string }[] = [
  { persona: 'p_irish', page: 'Irish' },
  { persona: 'p_curacao', page: 'Curaçao' },
  { persona: 'p_shiro_suzuki', page: 'Shiro_Suzuki' },
  { persona: 'p_tomoko_suzuki', page: 'Tomoko_Suzuki' },
  { persona: 'p_ayako_suzuki', page: 'Ayako_Suzuki' },
  // no own page: thumbnail used in the "List of notable case characters" row
  { persona: 'p_natalie_kuruma', page: 'Natalie_Kuruma', file: 'Natalie Kuruma.jpg' },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const data = JSON.parse(fs.readFileSync(DATA, 'utf-8'));
  const persona = (id: string) => data.entities.flatMap((e: any) => e.personas).find((p: any) => p.persona_id === id);
  const missing: string[] = [];
  for (const t of TARGETS) {
    const p = persona(t.persona);
    let file = t.file;
    if (!file) {
      const wt = fs.readFileSync(path.join(CACHE_DIR, 'relations', `${t.page}.wikitext`), 'utf-8');
      file = (wt.match(/^\|\s*image\s*=\s*(.+?)\s*$/m) || [])[1];
    }
    try {
      if (!file) throw new Error('no image on the page');
      const j = await mwGet({ action: 'query', titles: `File:${file}`, prop: 'imageinfo', iiprop: 'url' });
      const info: any = Object.values(j.query.pages)[0];
      const url: string | undefined = info?.imageinfo?.[0]?.url;
      if (!url) throw new Error(`File:${file} not found`);
      const ext = path.extname(new URL(url).pathname).toLowerCase() || '.jpg';
      const dest = path.join(AVATARS, `${t.persona}${ext}`);
      if (!fs.existsSync(dest)) {
        await sleep(1100);
        const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      }
      p.avatar = `avatars/${t.persona}${ext}`;
      console.log(`OK   ${t.persona} ← File:${file}`);
    } catch (e: any) {
      p.avatar = 'avatars/silhouette.svg';
      missing.push(`${t.persona}: ${e.message}`);
      console.log(`MISS ${t.persona}: ${e.message}`);
    }
  }
  fs.writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n');
  console.log(missing.length ? `\nSilhouette placeholders:\n${missing.join('\n')}` : '\nNo silhouette placeholders needed.');
}
main().catch((e) => { console.error(e); process.exit(1); });
