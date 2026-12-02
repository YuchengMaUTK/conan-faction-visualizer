/**
 * Minimal MediaWiki API client for detectiveconanworld.com.
 * - Identifies itself with a project User-Agent (no personal info).
 * - Throttles to at most 1 request per second.
 * - Caches raw JSON responses under scripts/cache/ (git-ignored).
 */
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '../..');
export const CACHE_DIR = path.join(ROOT, 'scripts/cache');
export const API = 'https://www.detectiveconanworld.com/wiki/api.php';
export const PAGE = 'Black_Organization_timeline';
const USER_AGENT =
  'conan-faction-visualizer-data/0.1 (+https://github.com/YuchengMaUTK/conan-faction-visualizer)';

let lastRequest = 0;
async function throttle(): Promise<void> {
  const wait = lastRequest + 1100 - Date.now();
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  lastRequest = Date.now();
}

function cacheFile(params: Record<string, string>): string {
  const key = Object.entries(params).sort().map(([k, v]) => `${k}=${v}`).join('&');
  const slug = key.replace(/[^a-zA-Z0-9=&_-]+/g, '_').slice(0, 80);
  const hash = crypto.createHash('sha1').update(key).digest('hex').slice(0, 8);
  return path.join(CACHE_DIR, `${slug}-${hash}.json`);
}

/** Call the API (or read from cache unless refresh=true). */
export async function mwGet(params: Record<string, string>, refresh = false): Promise<any> {
  const full = { ...params, format: 'json' };
  const file = cacheFile(full);
  if (!refresh && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf-8'));
  await throttle();
  const url = `${API}?${new URLSearchParams(full).toString()}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const json = await res.json();
  if (json.error) throw new Error(`API error ${json.error.code}: ${json.error.info}`);
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(json, null, 2));
  return json;
}

export interface SectionInfo {
  index: string; // MediaWiki section index (string in API)
  line: string; // heading text (wikitext, may include links)
  level: string;
  number: string;
}

export async function getSections(refresh = false): Promise<SectionInfo[]> {
  const j = await mwGet({ action: 'parse', page: PAGE, prop: 'sections' }, refresh);
  return j.parse.sections;
}

export async function getSectionWikitext(index: string, refresh = false): Promise<string> {
  const j = await mwGet({ action: 'parse', page: PAGE, prop: 'wikitext', section: index }, refresh);
  return j.parse.wikitext['*'];
}

export async function getRevision(title = PAGE, refresh = false): Promise<{ revid: number; timestamp: string }> {
  const j = await mwGet({ action: 'query', titles: title, prop: 'revisions', rvprop: 'ids|timestamp' }, refresh);
  const page: any = Object.values(j.query.pages)[0];
  return { revid: page.revisions[0].revid, timestamp: page.revisions[0].timestamp };
}
