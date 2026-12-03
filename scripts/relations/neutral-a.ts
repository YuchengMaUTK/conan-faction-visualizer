/**
 * Phase 3 round 2 — plan A for the neutral characters: no OTHER faction any more, everyone is RED or BLACK
 * by what the viewer knows at the time (sub-factions kept).
 * Usage: npx tsx scripts/relations/neutral-a.ts   (idempotent; fails if an OTHER persona is not listed)
 */
import * as fs from 'fs';
import * as path from 'path';
import { ROOT } from '../bo-timeline/mw-client.ts';

const FILE = path.join(ROOT, 'public/conan-data.json');
const data = JSON.parse(fs.readFileSync(FILE, 'utf-8'));
const PLAN: Record<string, { faction: 'RED' | 'BLACK'; sub_faction?: string; cover?: true }> = {
  // surface identity of Rum: red until p_rum is revealed (File 1066), then merged into the black zone
  p_kanenori_wakita: { faction: 'RED', cover: true },
  p_kaito_kuroba: { faction: 'RED', sub_faction: 'MAGIC_KAITO' },
  p_kaitou_kid: { faction: 'RED', sub_faction: 'KAITOU_KID' },
  p_toichi_kuroba: { faction: 'RED', sub_faction: 'MAGIC_KAITO' },
  p_toichi_kid: { faction: 'RED', sub_faction: 'KAITOU_KID' },
  p_chikage_kuroba: { faction: 'RED', sub_faction: 'MAGIC_KAITO' },
  p_amanda_hughes: { faction: 'RED' },
  // Vermouth's identity: follows her entity into the black zone
  p_sharon_vineyard: { faction: 'BLACK' },
  p_atsushi_miyano: { faction: 'BLACK', sub_faction: 'BO_RESEARCHER' },
  p_elena_miyano: { faction: 'BLACK', sub_faction: 'BO_RESEARCHER' },
};
for (const e of data.entities)
  for (const p of e.personas) {
    const plan = PLAN[p.persona_id];
    if (!plan) {
      if (p.faction === 'OTHER') throw new Error(`${p.persona_id} is OTHER and not in the plan`);
      continue;
    }
    p.faction = plan.faction;
    if (plan.sub_faction) p.sub_faction = plan.sub_faction;
    if (plan.cover) p.cover = true;
  }
fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
console.log('done');
