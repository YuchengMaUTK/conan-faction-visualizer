/**
 * Parse the wiki infobox `first-appearance` value into our FirstAppearance shape.
 * Regular forms (one per `<br>` segment):
 *   Manga: [[Volume 58#…|File 607]]        → manga_file 607
 *   Anime: [[Clash of Red and Black|Episode 502]] → anime_episode 502
 *   Anime: [[Captured in Her Eyes|Movie 4]] → medium movie, number 4
 *   [[Magic Kaito]] Chapter 1               → medium magic_kaito, number 1
 * Anything else (OVA, specials, missing labels, several numbers…) is flagged irregular.
 */
export interface ParsedFirstAppearance {
  manga_file?: number;
  anime_episode?: number;
  medium?: 'movie' | 'magic_kaito';
  number?: number;
  irregular?: string[];
}

export function stripWiki(s: string): string {
  return s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<(?!br)[^>]+>/gi, '')
    .trim();
}

export function parseFirstAppearance(raw: string): ParsedFirstAppearance {
  const out: ParsedFirstAppearance = {};
  const irregular: string[] = [];
  const segs = stripWiki(raw).split(/<br\s*\/?>|\n/i).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const seg of segs) {
    const mk = seg.match(/^Magic Kaito\b[^0-9]*?(?:Chapter|Volume)\s*(\d+)/i);
    if (mk) {
      if (!out.medium) { out.medium = 'magic_kaito'; out.number = Number(mk[1]); }
      else irregular.push(`extra: ${seg}`);
      if (/Volume/i.test(seg) && !/Chapter/i.test(seg)) irregular.push(`volume not chapter: ${seg}`);
      continue;
    }
    const movie = seg.match(/^(?:Anime\s*:\s*)?Movie\s*(\d+)\s*$/i);
    if (movie) {
      if (!out.medium) { out.medium = 'movie'; out.number = Number(movie[1]); }
      else irregular.push(`extra: ${seg}`);
      continue;
    }
    const manga = seg.match(/^(?:Manga\s*:\s*)?(?:File|Chapter)\s*(\d+)\s*$/i);
    if (manga && (/^Manga/i.test(seg) || /^File/i.test(seg))) {
      if (out.manga_file === undefined) out.manga_file = Number(manga[1]);
      else irregular.push(`extra: ${seg}`);
      continue;
    }
    const anime = seg.match(/^(?:Anime\s*:\s*)?Episode\s*(\d+)\s*$/i);
    if (anime) {
      if (out.anime_episode === undefined) out.anime_episode = Number(anime[1]);
      else irregular.push(`extra: ${seg}`);
      continue;
    }
    irregular.push(seg);
  }
  if (!segs.length) irregular.push('(empty)');
  if (irregular.length) out.irregular = irregular;
  return out;
}
