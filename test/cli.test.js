import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'hwlint.js');
const run = (args, opts = {}) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }, ...opts });

test('stdin: exit 1 on errors, 0 on clean text', () => {
  assert.equal(run(['--stdin'], { input: 'Rápido — y barato.' }).status, 1);
  assert.equal(run(['--stdin'], { input: 'Hicimos la web en tres semanas y carga en 1,8 s.' }).status, 0);
});

test('walks folders, skips node_modules, respects ignore and config', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hwlint-'));
  mkdirSync(path.join(dir, 'docs'));
  mkdirSync(path.join(dir, 'node_modules'));
  writeFileSync(path.join(dir, 'docs', 'a.md'), 'Una raya — aquí.\n');
  writeFileSync(path.join(dir, 'docs', 'b.md'), 'Otra raya — aquí.\n');
  writeFileSync(path.join(dir, 'node_modules', 'c.md'), 'Raya — ignorada.\n');
  writeFileSync(path.join(dir, 'app.js'), 'const a = "—";\n');

  const all = run(['--format', 'json'], { cwd: dir });
  const files = JSON.parse(all.stdout).results.map((r) => r.file);
  assert.deepEqual(files, ['docs/a.md', 'docs/b.md']);

  const ignored = run(['--format', 'json', '--ignore', 'docs/b.md'], { cwd: dir });
  assert.deepEqual(JSON.parse(ignored.stdout).results.map((r) => r.file), ['docs/a.md']);

  writeFileSync(path.join(dir, '.hwlintrc.json'), JSON.stringify({ rules: { 'no-dash': 'off' } }));
  assert.equal(run([], { cwd: dir }).status, 0);
});

test('github format prints annotations', () => {
  const r = run(['--stdin', '--format', 'github'], { input: 'Rápido — y barato.' });
  assert.match(r.stdout, /^::error file=<stdin>,line=1,col=8,title=hwlint no-dash::/m);
});

test('--rules lists rules', () => {
  const r = run(['--rules']);
  assert.match(r.stdout, /not-just-but/);
  assert.match(r.stdout, /empty-verbs/);
});
