/**
 * Step 3 — LLM extraction (re-runnable).
 *
 * Inputs : scripts/cache/prompts/section-<index>.{md,input.json}  (from prepare.ts)
 * Outputs: data-candidates/llm-output/section-<index>.json        raw LLM JSON (committed, for review/re-ingest)
 *          data-candidates/section-<index>.json                   validated candidates with ids + source
 *
 * Usage:
 *   # Call an LLM CLI that reads the prompt on stdin and prints the answer on stdout:
 *   npx tsx scripts/bo-timeline/extract.ts run --cmd "claude -p" [--sections 4,5] [--force]
 *   # Re-validate / re-stamp existing raw outputs (no LLM call):
 *   npx tsx scripts/bo-timeline/extract.ts ingest [--sections 4,5]
 *
 * For phase 1 the raw outputs in data-candidates/llm-output/ were produced by
 * Claude (Opus) reading the generated prompts directly. Any CLI works for --cmd
 * (e.g. "claude -p", "llm -m <model>"); credentials come from that CLI's own
 * config — never put API keys in this repository.
 */
import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
import { ROOT, CACHE_DIR } from './mw-client.ts';
import { validateItems, stampItems, extractJsonArray } from './candidate-lib.ts';
import { applyManualFixes, loadManualFixes } from './apply-lib.ts';

const args = process.argv.slice(2);
const mode = args[0];
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const PROMPT_DIR = path.join(CACHE_DIR, 'prompts');
const RAW_DIR = path.join(ROOT, 'data-candidates/llm-output');
const OUT_DIR = path.join(ROOT, 'data-candidates');
// Validate against the dataset *after* the reviewer-approved manual fixes (e.g. Sharon Vineyard merged into Vermouth)
const DATA = applyManualFixes(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/conan-data.json'), 'utf-8')), loadManualFixes(ROOT)).data;
const report = JSON.parse(fs.readFileSync(path.join(OUT_DIR, 'parse-report.json'), 'utf-8'));

const wanted = opt('--sections')?.split(',').map(Number);
const sections: any[] = report.sections.filter((s: any) => !wanted || wanted.includes(s.index));

function ctxFor(s: any) {
  return { source: { page: report.page, section: s.index, revid: report.revid }, chapters: s.chapters, episodes: s.episodes };
}

function ingest(s: any): boolean {
  const rawFile = path.join(RAW_DIR, `section-${s.index}.json`);
  if (!fs.existsSync(rawFile)) { console.log(`  [${s.index}] no raw output, skipped`); return false; }
  const items = JSON.parse(fs.readFileSync(rawFile, 'utf-8'));
  const ctx = ctxFor(s);
  const errors = validateItems(items, ctx, DATA);
  if (errors.length) {
    console.error(`  [${s.index}] INVALID:\n    - ${errors.join('\n    - ')}`);
    return false;
  }
  const stamped = stampItems(items, ctx);
  fs.writeFileSync(path.join(OUT_DIR, `section-${s.index}.json`), JSON.stringify(stamped, null, 2) + '\n');
  console.log(`  [${s.index}] ok — ${stamped.length} items`);
  return true;
}

function run(s: any, cmd: string, force: boolean) {
  const rawFile = path.join(RAW_DIR, `section-${s.index}.json`);
  if (fs.existsSync(rawFile) && !force) { console.log(`  [${s.index}] raw output exists (use --force to re-ask)`); return; }
  const prompt = fs.readFileSync(path.join(PROMPT_DIR, `section-${s.index}.md`), 'utf-8');
  const stdout = execSync(cmd, { input: prompt, encoding: 'utf-8', maxBuffer: 16 * 1024 * 1024 });
  const items = extractJsonArray(stdout);
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.writeFileSync(rawFile, JSON.stringify(items, null, 2) + '\n');
}

let failed = 0;
if (mode === 'run') {
  const cmd = opt('--cmd');
  if (!cmd) { console.error('--cmd "<llm cli reading stdin>" is required'); process.exit(2); }
  for (const s of sections) { run(s, cmd, args.includes('--force')); if (!ingest(s)) failed++; }
} else if (mode === 'ingest') {
  for (const s of sections) if (!ingest(s)) failed++;
} else {
  console.error('usage: extract.ts run --cmd "<cli>" | ingest  [--sections 4,5]');
  process.exit(2);
}
process.exit(failed ? 1 : 0);
