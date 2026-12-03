import type { Entity, Faction, SubFaction, I18nName } from '../types';
import { CODENAME_ZH } from './labels';

/**
 * Search result: an Entity and all its Persona IDs.
 */
export interface SearchResult {
  entity_id: string;
  matched_persona_ids: string[];
}

/** Lower-case, spaces / middle dots removed: "工藤 新一" = "工藤新一", "james black" = "jamesblack". */
function norm(v: string): string {
  return v.toLowerCase().replace(/[\s·・\-_]/g, '');
}

/**
 * Check if any language field in an I18nName matches the query (case-insensitive).
 */
function matchesI18nName(name: I18nName, query: string): boolean {
  const q = norm(query);
  return Object.values(name).some((v) => typeof v === 'string' && norm(v).includes(q));
}

/**
 * Multi-language fuzzy search across Entities and their Personas: Chinese / Japanese / English /
 * romaji names, codenames (English and Chinese, e.g. "Rum" / "朗姆") and nicknames / aliases.
 *
 * Spoiler-safe: only the personas that actually matched are returned. A match on the entity's
 * true name or a nickname returns the persona carrying that name (or the default persona),
 * never the entity's other identities — so searching "胁田" does not light up 朗姆 before
 * the reveal, and "降谷零" does not light up 安室透 / 波本.
 */
export function search(entities: Entity[], query: string): SearchResult[] {
  if (!query || query.trim() === '') return [];
  const q = query.trim();
  const results: SearchResult[] = [];

  for (const entity of entities) {
    const hit = new Set<string>();
    for (const persona of entity.personas) {
      if (matchesI18nName(persona.name, q)) hit.add(persona.persona_id);
      const cn = persona.codename;
      if (cn && (norm(cn).includes(norm(q)) || (CODENAME_ZH[cn] && norm(CODENAME_ZH[cn]).includes(norm(q))))) hit.add(persona.persona_id);
    }
    const trueNameHit = matchesI18nName(entity.true_name, q) || (entity.nicknames ?? []).some((n) => matchesI18nName(n, q));
    if (trueNameHit && hit.size === 0) {
      const same = entity.personas.filter((p) => p.name.en === entity.true_name.en || p.name.zh === entity.true_name.zh);
      const target = same.length ? same : entity.personas.filter((p) => p.is_default_display);
      for (const p of target) hit.add(p.persona_id);
    }
    if (hit.size) results.push({ entity_id: entity.entity_id, matched_persona_ids: [...hit] });
  }

  return results;
}

/**
 * Filter entities by faction and optionally sub_faction.
 * Returns entities where at least one Persona matches the given faction
 * (and optionally sub_faction).
 *
 * Requirements: 7.4
 */
export function filterByFaction(
  entities: Entity[],
  faction?: Faction,
  subFaction?: SubFaction
): Entity[] {
  if (!faction && !subFaction) return entities;

  return entities.filter((entity) =>
    entity.personas.some((persona) => {
      if (faction && persona.faction !== faction) return false;
      if (subFaction && persona.sub_faction !== subFaction) return false;
      return true;
    })
  );
}
