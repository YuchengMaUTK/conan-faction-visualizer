/**
 * Pure parsing helpers for Black Organization timeline sections (wtf_wikipedia based).
 */
import wtf from 'wtf_wikipedia';

export interface Range { start: number; end: number }
export interface Heading {
  raw: string;
  /** Heading with wiki links replaced by their display text */
  title: string;
  /** Title without the trailing "(Manga: …, Anime: …)" part */
  name: string;
  chapters: Range | null;
  episodes: Range | null;
  numbered: boolean;
}

/** Replace [[target|text]] / [[target]] links with their display text. */
export function linksToText(s: string): string {
  return s.replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_m, target: string, text?: string) =>
    text !== undefined && text !== '' ? text : target,
  );
}

function parseRange(text: string, label: 'Manga' | 'Anime'): Range | null {
  // "Manga: 13-16", "Manga: File 906-908", "Anime 338-339" (colon optional)
  const re = new RegExp(`${label}\\s*:?\\s*(?:Files?\\s*)?(\\d+)(?:\\s*[-–—~]\\s*(\\d+))?`, 'i');
  const m = text.match(re);
  if (!m) return null;
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : start;
  return { start, end: Math.max(start, end) };
}

export function parseHeading(line: string): Heading {
  const raw = line.trim().replace(/^=+\s*/, '').replace(/\s*=+$/, '').trim();
  const title = linksToText(raw).replace(/\s+/g, ' ').trim();
  const chapters = parseRange(title, 'Manga');
  const episodes = parseRange(title, 'Anime');
  const name = title.replace(/\s*\((?:[^()]*(?:Manga|Anime)[^()]*)\)\s*$/i, '').trim();
  return { raw, title, name, chapters, episodes, numbered: Boolean(chapters && episodes) };
}

/** Normalize a wiki page title: underscores == spaces, first letter case-insensitive, drop #anchor. */
export function normTitle(t: string): string {
  let s = decodeURIComponent(t).split('#')[0].replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  if (s) s = s[0].toUpperCase() + s.slice(1);
  return s;
}

export interface ParsedSection {
  heading: Heading;
  /** Plain text of the body (all subsections, sub-headings kept as "## title" lines) */
  text: string;
  /** Distinct internal link targets (normalized), in first-seen order */
  links: string[];
}

export function parseSectionWikitext(wikitext: string): ParsedSection {
  const lines = wikitext.split('\n');
  const heading = parseHeading(lines[0]);
  // Feed wtf a plain heading: it mis-parses headings whose links contain "#anchors"
  // (heading links only point at volume/episode pages, so nothing is lost).
  const doc = wtf([`=== ${heading.title} ===`, ...lines.slice(1)].join('\n'));
  const parts: string[] = [];
  doc.sections().forEach((s: any, i: number) => {
    const body = s.text().trim();
    if (i > 0 && s.title()) parts.push(`## ${s.title()}`);
    if (body) parts.push(body);
  });
  const seen = new Set<string>();
  const links: string[] = [];
  for (const l of doc.links() as any[]) {
    const j = l.json();
    if (j.type !== 'internal' || !j.page) continue;
    const t = normTitle(j.page);
    if (/^(File|Image|Category|Template):/i.test(t)) continue;
    if (!seen.has(t)) { seen.add(t); links.push(t); }
  }
  return { heading, text: parts.join('\n\n'), links };
}
