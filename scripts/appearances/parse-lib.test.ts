import { describe, it, expect } from 'vitest';
import {
  isBackgroundOnly,
  parseAppearancePage,
  parseAppearTemplate,
  resolveAppearances,
  splitParams,
} from './parse-lib';
import { pageKey, redirectDuplicates, redirectMapFromQuery } from '../lib/wiki-redirects';

// Trimmed from the real "Shuichi Akai Appearances" / "Gin Appearances" / "Ai Haibara Appearances" pages
const PAGE = `== Manga ==
<onlyinclude>{{Appearances|chapters|Shuichi Akai|
{{appear file|vol=29|287|The Unseen Horror}}
{{appear file|vol=33|332|Bloody Valentine 2|note=Background}}
{{appear file|vol=35|353|Golden Apple 4|note=Flashback}}
{{appear file|vol=85|894|Scarlet Suspicion|note=Flashback and background}}
{{appear file|vol=89|938|The Crime in the Blind Spot|note=Backround}}
}}</onlyinclude>

=== Zero's Tea Time Manga ===
<onlyinclude>{{Appearances|chapters|Shuichi Akai|
[[Zero's Tea Time Volume 1#File 010: I've Decided|'''File 10''': I've Decided]]
}}</onlyinclude>

== Anime ==<!--

WE USE JAPANESE EPISODE NUMBERS.

-->
<onlyinclude>{{Appearances|episodes|Shuichi Akai|
{{appear ep|230|The Mysterious Passenger|part=1}}
{{Appear ep|231|The Mysterious Passenger|part=2}}
{{appear ep|link=The Desperate Revival|190|The Desperate Revival (The Third Choice)|note=Black figure background}}
{{appear ep|267|The Truth Behind Valentine's|inside-bracket=The Reasoning|note=Flashback; no speaking role}}
}}</onlyinclude>

=== The Culprit Hanzawa Anime===
<onlyinclude>{{Appearances|episodes|Shuichi Akai|
{{appear ep|12|The First Target}}
}}</onlyinclude>

== Movies ==
<onlyinclude>{{Appearances|movies|Shuichi Akai|
{{appear movie|13|The Raven Chaser}}
}}</onlyinclude>
`;

const INVERSE = `== Anime ==<!--
This is a list of episodes where Conan **DOES NOT** appear.
-->
<onlyinclude>{{Appearances|episodes|Conan Edogawa|option=inverse|
{{appear ep|1|Roller Coaster Murder Case}}
{{appear ep|5|What She Truly Wants to Ask|link=Murderer, Shinichi Kudo}}
{{appear ep|8|Episode ZERO|note=only appears in the New Year's Greeting}}
}}</onlyinclude>

== Manga ==
<onlyinclude>{{Appearances|chapters|Conan Edogawa|option=inverse|
{{appear file|vol=1|1|Roller Coaster}}
}}</onlyinclude>
`;

describe('appearance page parsing', () => {
  it('splits template params on top-level pipes only', () => {
    expect(splitParams('appear ep|1|[[A|B]]|note={{x|y}}')).toEqual(['appear ep', '1', '[[A|B]]', 'note={{x|y}}']);
  });

  it('reads the number even after named params, any capitalisation', () => {
    expect(parseAppearTemplate('appear ep|link=X|190|Title|note=n')).toEqual({ number: 190, note: 'n' });
    expect(parseAppearTemplate('Appear ep|231|T|part=2')).toEqual({ number: 231 });
    expect(parseAppearTemplate('appear file|vol=29|287|The Unseen Horror')).toEqual({ number: 287 });
    expect(parseAppearTemplate('appear movie|13|X')).toBeNull();
  });

  it('background cameos do not count, flashbacks do', () => {
    expect(isBackgroundOnly('Background')).toBe(true);
    expect(isBackgroundOnly('Backround')).toBe(true);
    expect(isBackgroundOnly('background / silhouette')).toBe(true);
    expect(isBackgroundOnly('Flashback and background')).toBe(false);
    expect(isBackgroundOnly('Flashback; no speaking role')).toBe(false);
    expect(isBackgroundOnly(undefined)).toBe(false);
  });

  it('uses only the main Manga and Anime sections', () => {
    const p = parseAppearancePage(PAGE);
    expect(p.chapters?.entries.map((e) => e.number)).toEqual([287, 332, 353, 894, 938]);
    expect(p.episodes?.entries.map((e) => e.number)).toEqual([230, 231, 190, 267]);
    expect(resolveAppearances(p.chapters, 1200)).toEqual([287, 353, 894]);
    expect(resolveAppearances(p.episodes, 1200)).toEqual([230, 231, 267]);
    expect(p.warnings).toEqual([]);
  });

  it('expands option=inverse lists (Conan) to every issue not listed', () => {
    const p = parseAppearancePage(INVERSE);
    expect(p.episodes?.inverse).toBe(true);
    expect(p.chapters?.inverse).toBe(true);
    expect(resolveAppearances(p.episodes, 10)).toEqual([2, 3, 4, 6, 7, 9, 10]);
    expect(resolveAppearances(p.chapters, 4)).toEqual([2, 3, 4]);
  });

  it('empty sections give empty lists without warnings', () => {
    const p = parseAppearancePage('== Manga ==\n\n== Anime ==\n\n== Movies ==\n');
    expect(resolveAppearances(p.chapters, 10)).toEqual([]);
    expect(p.warnings).toEqual([]);
  });
});

describe('scraper redirect handling', () => {
  it('normalises page names and URLs', () => {
    expect(pageKey('https://www.detectiveconanworld.com/wiki/Shuichi_Akai')).toBe('shuichi akai');
    expect(pageKey('Man_in_bar_(Black_Organization)')).toBe('man in bar (black organization)');
    expect(pageKey('/wiki/Kir%C3%A9')).toBe('kiré');
  });
  it('reads redirects from an action=query response', () => {
    const m = redirectMapFromQuery({ query: { normalized: [{ from: 'rye', to: 'Rye' }], redirects: [{ from: 'Rye', to: 'Shuichi Akai' }] } });
    expect(m.get('rye')).toBe('Shuichi Akai');
    expect(m.get('Rye')).toBe('Shuichi Akai');
  });
  it('skips pages that redirect to an existing or discovered character', () => {
    const resolved = new Map([['Rye', 'Shuichi Akai'], ['Sherry', 'Shiho Miyano'], ['Gin', 'Gin'], ['Bourbon', 'Rei Furuya']]);
    const skip = redirectDuplicates(['Rye', 'Sherry', 'Gin', 'Bourbon'], resolved, ['https://www.detectiveconanworld.com/wiki/Shuichi_Akai', 'https://www.detectiveconanworld.com/wiki/Shiho_Miyano']);
    expect([...skip.keys()].sort()).toEqual(['Rye', 'Sherry']);
    const skip2 = redirectDuplicates(['Bourbon', 'Rei_Furuya'], resolved, []);
    expect([...skip2.keys()]).toEqual(['Bourbon']);
  });
});

describe('appearance exclusions', () => {
  it('drops Akemi Miyano\'s anime episode 13 (reintroduced in 128) and nothing else', async () => {
    const { applyExclusions, APPEARANCE_EXCLUSIONS } = await import('./parse-lib');
    expect(applyExclusions('e_akemi', 'episodes', [13, 128, 129])).toEqual([128, 129]);
    expect(applyExclusions('e_akemi', 'chapters', [13, 14, 16])).toEqual([13, 14, 16]);
    expect(applyExclusions('e_gin', 'episodes', [13])).toEqual([13]);
    expect(APPEARANCE_EXCLUSIONS.e_akemi.why).toMatch(/407671/);
  });

  it('public/appearances.json no longer lists episode 13 for Akemi', async () => {
    const app = (await import('../../public/appearances.json')).default as any;
    expect(app.characters.e_akemi.episodes).not.toContain(13);
    expect(app.characters.e_akemi.episodes[0]).toBe(128);
    expect(app.characters.e_akemi.chapters).toContain(13);
  });
});
