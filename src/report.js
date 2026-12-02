const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const red = c(31);
const yellow = c(33);
const green = c(32);
const dim = c(2);
const bold = c(1);
const underline = c(4);

export const BRAND_LINE = 'Rules from the Aures Software writing guide · https://www.auressoftware.com';

export function summarize(results) {
  const all = results.flatMap((r) => r.issues);
  return {
    files: results.length,
    errors: all.filter((i) => i.severity === 'error').length,
    warnings: all.filter((i) => i.severity === 'warn').length,
  };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function formatText(results, { showFix = true } = {}) {
  const out = [];
  for (const r of results) {
    if (r.issues.length === 0) continue;
    out.push(underline(r.file));
    const posWidth = Math.max(...r.issues.map((i) => `${i.line}:${i.column}`.length));
    const ruleWidth = Math.max(...r.issues.map((i) => i.rule.length));
    for (const i of r.issues) {
      const sev = i.severity === 'error' ? red('error') : yellow('warn ');
      const found = i.found ? ` ${dim('«')}${i.found.length > 50 ? `${i.found.slice(0, 47)}...` : i.found}${dim('»')}` : '';
      out.push(`  ${dim(`${i.line}:${i.column}`.padEnd(posWidth))}  ${sev}  ${dim(i.rule.padEnd(ruleWidth))}  ${i.message}${found}`);
      if (showFix && i.fix) out.push(`  ${' '.repeat(posWidth)}         ${' '.repeat(ruleWidth)}  ${dim(`→ ${i.fix}`)}`);
    }
    out.push('');
  }
  const s = summarize(results);
  const line = `${plural(s.files, 'file')} · ${plural(s.errors, 'error')} · ${plural(s.warnings, 'warning')}`;
  if (s.errors === 0 && s.warnings === 0) out.push(green(`Reads like a person wrote it. ${line}`));
  else out.push(bold(s.errors ? red(line) : yellow(line)));
  out.push(dim(BRAND_LINE));
  return out.join('\n');
}

export function formatJson(results, { version }) {
  return JSON.stringify({ tool: 'human-writing-lint', version, summary: summarize(results), results }, null, 2);
}

const escapeData = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeProp = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

export function formatGithub(results) {
  return results
    .flatMap((r) => r.issues.map((i) => {
      const kind = i.severity === 'error' ? 'error' : 'warning';
      const msg = `${i.message}${i.found ? ` («${i.found}»)` : ''}. ${i.fix ?? ''}`.trim();
      return `::${kind} file=${escapeProp(r.file)},line=${i.line},col=${i.column},title=${escapeProp(`hwlint ${i.rule}`)}::${escapeData(msg)}`;
    }))
    .join('\n');
}
