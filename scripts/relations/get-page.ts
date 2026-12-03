/** Debug helper: npx tsx scripts/relations/get-page.ts <Page> <regex> — print matching wikitext lines (uses the cached mw-client). */
import { mwGet } from '../bo-timeline/mw-client.ts';
const [,, page, re] = process.argv;
const j = await mwGet({ action: 'parse', page, prop: 'wikitext|revid', redirects: '1' });
console.log('revid', j.parse.revid, j.parse.title);
const t: string = j.parse.wikitext['*'];
for (const ln of t.split('\n')) if (new RegExp(re, 'i').test(ln)) console.log(ln.slice(0, 300));
