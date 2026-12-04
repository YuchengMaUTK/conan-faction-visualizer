/** validate-data.cjs (phase 5): relationshipId must match a link; `order` must not repeat at one point. */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rawData = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/conan-data.json'), 'utf-8'));
type RelationshipEvent = { id: string; relationshipId: string; order?: number };

describe('validate-data: order must not repeat within one relationship and point', () => {
  const run = (d: unknown) => {
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'p5-')), 'data.json');
    fs.writeFileSync(f, JSON.stringify(d));
    try {
      execFileSync('node', [path.join(__dirname, 'validate-data.cjs'), f], { stdio: 'pipe' });
      return { ok: true, out: '' };
    } catch (e) {
      return { ok: false, out: String((e as { stderr?: Buffer }).stderr ?? '') };
    }
  };
  it('the real data passes', () => {
    expect(run(rawData).ok).toBe(true);
  });
  it('a repeated order fails', () => {
    const d = JSON.parse(JSON.stringify(rawData));
    const death = d.relationshipEvents.find((e: RelationshipEvent) => e.id === 'revt5-akai-akemi-death');
    death.order = 1; // same as revt-bo-s29-01 at ch599 / ep497
    const r = run(d);
    expect(r.ok).toBe(false);
    expect(r.out).toMatch(/order 1 repeats revt-bo-s29-01/);
  });
  it('an unknown relationshipId fails', () => {
    const d = JSON.parse(JSON.stringify(rawData));
    d.relationshipEvents[0].relationshipId = 'rel-nobody-noone';
    expect(run(d).out).toMatch(/matches no link/);
  });
});

