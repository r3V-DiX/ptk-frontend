import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = new URL('../', import.meta.url).pathname;

function walk(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name === 'tests' || name === 'node_modules') continue;
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, exts, out);
    else if (exts.some((e) => name.endsWith(e))) out.push(full);
  }
  return out;
}

const SELF_HOVER_END = /:(?:hover|focus-visible|is\(:hover[^)]*\))(?::not\([^)]*\))*$/;
const MOVES = /(?<![-\w])(?:transform|translate)\s*:[^;]*translate[XYZ3d]*\(([^)]*)\)/g;

function selfMovingHoverRules(css) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = [];
  for (const match of stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = match[1].trim().split(',').map((s) => s.trim());
    if (!selectors.some((s) => SELF_HOVER_END.test(s))) continue;
    for (const move of match[2].matchAll(MOVES)) {
      const args = move[1].split(',').map((a) => a.trim());
      const offsets = args.filter((a) => !/^-?50%$/.test(a) && !/^0(px)?$/.test(a));
      if (offsets.length) found.push(`${selectors.join(', ')} -> translate(${move[1]})`);
    }
  }
  return found;
}

test('no stylesheet moves an element away from the cursor when it is hovered', () => {
  const offenders = [];
  for (const file of walk(SRC, ['.css'])) {
    for (const rule of selfMovingHoverRules(readFileSync(file, 'utf8'))) offenders.push(`${relative(SRC, file)}: ${rule}`);
  }
  assert.deepEqual(offenders, []);
});

test('no component applies a hover translate to the element that is being hovered', () => {
  const offenders = [];
  const token = /(?<![\w-])hover:-?translate-[xy]-(?!0(?:[\s"'`]|$))[^\s"'`]+/g;
  for (const file of walk(SRC, ['.tsx', '.ts'])) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const m of line.matchAll(token)) offenders.push(`${relative(SRC, file)}:${i + 1}: ${m[0]}`);
    });
  }
  assert.deepEqual(offenders, []);
});

test('shared AI Pentest buttons keep a stable hit area on hover', () => {
  const source = readFileSync(join(SRC, 'features/ai-pentest/components/ui/buttons.ts'), 'utf8');
  assert.doesNotMatch(source, /translate/);
  assert.match(source, /active:scale-\[0\.975\]/);
});

test('the AI Pentest back arrow nudges its icon, not the button', () => {
  const css = readFileSync(join(SRC, 'features/ai-pentest/ai-pentest.css'), 'utf8');
  assert.match(css, /\.aip-back:hover > svg\s*\{\s*transform: translateX\(-2px\)/);
  assert.doesNotMatch(css, /\.aip-back:hover\s*\{[^}]*transform/);
});
