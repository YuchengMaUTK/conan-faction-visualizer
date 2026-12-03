/**
 * Phase 3 round 2 — event fixes for the 大事记 merge rule (one line per reveal).
 * Usage: npx tsx scripts/relations/event-fixes.ts   (idempotent)
 * - evt-018 (Furuya's PSB identity exposed): File 898 → File 897. Rei Furuya page (rev 416084):
 *   "his main appearance as a PSB investigator is during the Scarlet Showdown … Volume 85, File 4 (897):
 *   'Scarlet Truth'", which is also p_furuya_psb.revealedAt (ep783 / ch897). With both at 897 the panel
 *   shows a single line in manga mode too.
 * - e_toshiro_odagiri → canon: movie. "Toshiro Odagiri Appearances" (rev 353849): the Manga and Anime
 *   sections are empty; he only appears in Movies 4, 14, 15 and 22 (cameo). first_appearance stays Movie 4.
 */
import * as fs from 'fs';
import * as path from 'path';
import { ROOT } from '../bo-timeline/mw-client.ts';

const FILE = path.join(ROOT, 'public/conan-data.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf-8'));
const ev = data.characterEvents.find((e: any) => e.id === 'evt-018');
if (!ev || ev.entity_id !== 'e_furuya' || ev.type !== 'EXPOSED') throw new Error('evt-018 not as expected');
ev.chapterIndex = 897;
const odagiri = data.entities.find((e: any) => e.entity_id === 'e_toshiro_odagiri');
if (!odagiri || odagiri.first_appearance?.medium !== 'movie') throw new Error('e_toshiro_odagiri not as expected');
odagiri.canon = 'movie';
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log('evt-018 → ep783 / ch897; e_toshiro_odagiri canon: movie');
