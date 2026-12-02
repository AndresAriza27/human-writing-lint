import { parseArgs } from 'node:util';
import { readFile, access } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { lintText, formatFor } from './lint.js';
import { collectFiles, DEFAULT_EXTENSIONS } from './files.js';
import { formatText, formatJson, formatGithub, summarize, BRAND_LINE } from './report.js';
import { RULES, BLOCK_RULES, FILE_RULES } from './rules.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json');

const HELP = `human-writing-lint ${version}
Finds the patterns that make text read as machine-written, in Spanish and English.

Usage
  hwlint [files or folders...] [options]
  cat draft.md | hwlint --stdin

Options
  --lang <auto|es|en>    Language rules to apply (default auto, per paragraph)
  --ext <list>           File extensions to read (default ${DEFAULT_EXTENSIONS.join(',')})
  --ignore <glob>        Skip files matching the glob (repeatable)
  --format <text|json|github>
  --stdin                Read text from standard input
  --stdin-format <markdown|html|text>  Format of stdin text (default markdown)
  --max-warnings <n>     Fail when there are more than n warnings
  --no-fix               Hide the suggested fix under each issue
  --rules                List every rule and exit
  --config <file>        Config file (default .hwlintrc.json if present)
  -v, --version
  -h, --help

Ignore a line with <!-- hwlint-disable-next-line --> or a block with
<!-- hwlint-disable --> ... <!-- hwlint-enable -->. Add rule ids to limit it.

${BRAND_LINE}`;

const OPTIONS = {
  lang: { type: 'string' },
  ext: { type: 'string' },
  ignore: { type: 'string', multiple: true },
  format: { type: 'string' },
  stdin: { type: 'boolean' },
  'stdin-format': { type: 'string' },
  'max-warnings': { type: 'string' },
  'no-fix': { type: 'boolean' },
  rules: { type: 'boolean' },
  config: { type: 'string' },
  version: { type: 'boolean', short: 'v' },
  help: { type: 'boolean', short: 'h' },
};

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function exists(f) {
  try {
    await access(f);
    return true;
  } catch {
    return false;
  }
}

function listRules() {
  const seen = new Map();
  for (const r of [...RULES, ...BLOCK_RULES, ...FILE_RULES]) {
    const key = r.id;
    if (!seen.has(key)) seen.set(key, { id: r.id, severity: r.severity, langs: new Set(), message: r.message });
    seen.get(key).langs.add(r.lang);
    if (r.lang === 'en') seen.get(key).message = r.message;
  }
  const rows = [...seen.values()];
  const w = Math.max(...rows.map((r) => r.id.length));
  return rows.map((r) => `${r.id.padEnd(w)}  ${r.severity.padEnd(5)}  ${[...r.langs].join(',').padEnd(6)}  ${r.message}`).join('\n');
}

export async function main(argv) {
  let parsed;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true });
  } catch (err) {
    console.error(err.message);
    return 2;
  }
  const { values: flags, positionals } = parsed;
  if (flags.help) return console.log(HELP), 0;
  if (flags.version) return console.log(version), 0;
  if (flags.rules) return console.log(listRules()), 0;

  const configPath = flags.config ?? ((await exists('.hwlintrc.json')) ? '.hwlintrc.json' : null);
  let config = {};
  if (configPath) {
    try {
      config = JSON.parse(await readFile(configPath, 'utf8'));
    } catch (err) {
      console.error(`Could not read ${configPath}: ${err.message}`);
      return 2;
    }
  }

  const lang = flags.lang ?? config.lang ?? 'auto';
  if (!['auto', 'es', 'en'].includes(lang)) {
    console.error('--lang must be auto, es or en');
    return 2;
  }
  const format = flags.format ?? 'text';
  const extensions = (flags.ext ? flags.ext.split(',') : config.extensions ?? DEFAULT_EXTENSIONS)
    .map((e) => (e.startsWith('.') ? e : `.${e}`).toLowerCase());
  const ignore = [...(config.ignore ?? []), ...(flags.ignore ?? [])];

  const results = [];
  if (flags.stdin) {
    const text = await readStdin();
    const { issues } = lintText(text, { format: flags['stdin-format'] ?? 'markdown', lang, config });
    results.push({ file: '<stdin>', issues });
  } else {
    let files;
    try {
      files = await collectFiles(positionals.length ? positionals : ['.'], { extensions, ignore });
    } catch (err) {
      console.error(err.message);
      return 2;
    }
    if (files.length === 0) {
      console.error('No files to check');
      return 2;
    }
    for (const file of files) {
      const text = await readFile(file, 'utf8');
      const { issues } = lintText(text, { format: formatFor(file), lang, config });
      results.push({ file, issues });
    }
  }

  if (format === 'json') console.log(formatJson(results, { version }));
  else if (format === 'github') {
    const a = formatGithub(results);
    if (a) console.log(a);
    console.log(formatText(results, { showFix: false }));
  } else console.log(formatText(results, { showFix: !flags['no-fix'] }));

  const s = summarize(results);
  const maxWarnings = flags['max-warnings'] !== undefined ? Number(flags['max-warnings']) : config.maxWarnings ?? Infinity;
  return s.errors > 0 || s.warnings > maxWarnings ? 1 : 0;
}
