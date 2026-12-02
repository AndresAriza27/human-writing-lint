import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

export const DEFAULT_EXTENSIONS = ['.md', '.mdx', '.markdown', '.txt', '.html', '.htm'];
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.vercel', 'out', 'coverage', '.turbo', '.cache', 'vendor']);

// Turns a simple glob ("**/*.md", "docs/*.txt", "CHANGELOG.md") into a RegExp.
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*') {
      if (glob[i + 1] === '*') {
        re += '.*';
        i++;
        if (glob[i + 1] === '/') i++;
      } else re += '[^/]*';
    } else if (ch === '?') re += '[^/]';
    else re += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

export async function collectFiles(inputs, { extensions = DEFAULT_EXTENSIONS, ignore = [], cwd = process.cwd() } = {}) {
  const ignoreRes = ignore.map(globToRegExp);
  const isIgnored = (rel) => ignoreRes.some((re) => re.test(rel) || re.test(path.basename(rel)));
  const out = new Set();

  async function walk(abs) {
    const rel = path.relative(cwd, abs).split(path.sep).join('/');
    if (rel && isIgnored(rel)) return;
    let info;
    try {
      info = await stat(abs);
    } catch {
      return;
    }
    if (info.isDirectory()) {
      if (SKIP_DIRS.has(path.basename(abs))) return;
      for (const entry of await readdir(abs)) await walk(path.join(abs, entry));
    } else if (extensions.includes(path.extname(abs).toLowerCase())) {
      out.add(rel || path.basename(abs));
    }
  }

  for (const input of inputs) {
    if (/[*?]/.test(input)) {
      const re = globToRegExp(input.replace(/^\.\//, ''));
      const base = input.split(/[*?]/)[0].replace(/[^/]*$/, '') || '.';
      const all = await listAll(path.resolve(cwd, base), cwd, isIgnored);
      for (const f of all) if (re.test(f)) out.add(f);
    } else {
      const abs = path.resolve(cwd, input);
      const info = await stat(abs).catch(() => null);
      if (!info) throw new Error(`No such file or folder: ${input}`);
      if (info.isFile()) out.add(path.relative(cwd, abs).split(path.sep).join('/'));
      else await walk(abs);
    }
  }
  return [...out].sort();
}

async function listAll(dir, cwd, isIgnored) {
  const out = [];
  async function walk(abs) {
    const rel = path.relative(cwd, abs).split(path.sep).join('/');
    if (rel && isIgnored(rel)) return;
    const info = await stat(abs).catch(() => null);
    if (!info) return;
    if (info.isDirectory()) {
      if (SKIP_DIRS.has(path.basename(abs))) return;
      for (const entry of await readdir(abs)) await walk(path.join(abs, entry));
    } else out.push(rel);
  }
  await walk(dir);
  return out;
}
