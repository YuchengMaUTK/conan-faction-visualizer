/**
 * Redirect handling for the entity scraper: pages such as /wiki/Rye or /wiki/Sherry are
 * redirects to an existing character (Shuichi Akai, Shiho Miyano). Without resolving them
 * the scraper created duplicate entities (e_rye, e_sherry — removed in the UI redesign PR).
 */
import { mwGet } from '../bo-timeline/mw-client.ts';

/** Normalise a wiki page name or URL to a comparable key ("Shuichi_Akai" → "shuichi akai"). */
export function pageKey(pageOrUrl: string): string {
  const m = pageOrUrl.match(/\/wiki\/([^?#]+)/);
  const page = m ? m[1] : pageOrUrl;
  let decoded = page;
  try { decoded = decodeURIComponent(page); } catch { /* keep raw */ }
  return decoded.replace(/_/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Parse the `redirects` / `normalized` arrays of an action=query response into from→to. */
export function redirectMapFromQuery(json: any): Map<string, string> {
  const map = new Map<string, string>();
  const norm = new Map<string, string>();
  for (const n of json?.query?.normalized ?? []) norm.set(n.from, n.to);
  const redirects = new Map<string, string>();
  for (const r of json?.query?.redirects ?? []) redirects.set(r.from, r.to);
  const follow = (t: string) => {
    let cur = norm.get(t) ?? t;
    for (let i = 0; i < 5 && redirects.has(cur); i++) cur = redirects.get(cur)!;
    return cur;
  };
  for (const from of [...norm.keys(), ...redirects.keys()]) map.set(from, follow(from));
  return map;
}

/** Resolve redirects for many page names (50 per API call). Returns page → final title. */
export async function resolveRedirects(pages: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < pages.length; i += 50) {
    const batch = pages.slice(i, i + 50).map(p => p.replace(/_/g, ' '));
    const json = await mwGet({ action: 'query', titles: batch.join('|'), redirects: '1' });
    const map = redirectMapFromQuery(json);
    for (const p of batch) out.set(p, map.get(p) ?? p);
  }
  return out;
}

/**
 * Decide which discovered pages are redirects onto a character we already have
 * (existing entity URL, or another discovered page). Returns the pages to skip with reasons.
 */
export function redirectDuplicates(
  discovered: string[],
  resolved: Map<string, string>,
  existingUrls: string[]
): Map<string, string> {
  const existing = new Set(existingUrls.map(pageKey));
  const discoveredKeys = new Set(discovered.map(pageKey));
  const skip = new Map<string, string>();
  for (const page of discovered) {
    const target = resolved.get(page.replace(/_/g, ' ')) ?? page;
    if (pageKey(target) === pageKey(page)) continue;
    if (existing.has(pageKey(target))) skip.set(page, `redirects to existing entity page "${target}"`);
    else if (discoveredKeys.has(pageKey(target))) skip.set(page, `redirects to discovered page "${target}"`);
  }
  return skip;
}
