import { describe, it, expect } from 'vitest';
import { parseHeading, linksToText, normTitle, parseSectionWikitext } from './parse-lib';

describe('bo-timeline parse-lib', () => {
  it('replaces links with display text before reading ranges', () => {
    const h = parseHeading(
      '=== Gin, Vodka, and the Shrinking of Shinichi Kudo (Manga: [[Volume 1#Prologue - Roller Coaster Murder Case|1]], Anime: [[Roller Coaster Murder Case|1]]) ===',
    );
    expect(h.title).toBe('Gin, Vodka, and the Shrinking of Shinichi Kudo (Manga: 1, Anime: 1)');
    expect(h.name).toBe('Gin, Vodka, and the Shrinking of Shinichi Kudo');
    expect(h.chapters).toEqual({ start: 1, end: 1 });
    expect(h.episodes).toEqual({ start: 1, end: 1 });
    expect(h.numbered).toBe(true);
  });

  it('reads ranges split across two links and "Anime" without colon', () => {
    const h = parseHeading('=== Four Porsches (Manga: [[Volume 41#x|420]]-[[Volume 41#y|422]], Anime [[The Four Porsches|338-339]]) ===');
    expect(h.chapters).toEqual({ start: 420, end: 422 });
    expect(h.episodes).toEqual({ start: 338, end: 339 });
  });

  it('reads "Manga: File 906-908 ; Anime: 792-793"', () => {
    const h = parseHeading('=== The 3 Descriptions of Rum (Manga: File 906-908 ; Anime: 792-793) ===');
    expect(h.chapters).toEqual({ start: 906, end: 908 });
    expect(h.episodes).toEqual({ start: 792, end: 793 });
  });

  it('marks headings without numbers as unnumbered', () => {
    expect(parseHeading("=== Boss's phone number ===").numbered).toBe(false);
    expect(parseHeading('== History prior to Conan shrinking ==').numbered).toBe(false);
  });

  it('linksToText and normTitle', () => {
    expect(linksToText('[[Kogoro Mouri|Kogoro]] and [[Gin]]')).toBe('Kogoro and Gin');
    expect(normTitle('Shuichi_Akai')).toBe('Shuichi Akai');
    expect(normTitle('shuichi Akai#Past')).toBe('Shuichi Akai');
  });

  it('extracts plain text and distinct person links from a section', () => {
    const p = parseSectionWikitext(
      "=== Test (Manga: [[Volume 2#a|13]]-[[Volume 2#b|16]], Anime: [[Ep|128]]) ===\n[[File:x.png|thumb|cap]]\n[[Gin]] meets [[Akemi_Miyano|Akemi]] and [[Gin]].\n==== Manga version ====\nMore text.",
    );
    expect(p.heading.chapters).toEqual({ start: 13, end: 16 });
    expect(p.links).toEqual(['Gin', 'Akemi Miyano']);
    expect(p.text).toContain('Gin meets Akemi and Gin.');
    expect(p.text).toContain('## Manga version');
    expect(p.text).not.toContain('===');
  });
});
