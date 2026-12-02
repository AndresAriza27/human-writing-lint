import { RULES, BLOCK_RULES, FILE_RULES } from './rules.js';

const ES_WORDS = new Set('de la que el en y los del se las por un para con una su al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros tu tus es son está están puede hacer'.split(' '));
const EN_WORDS = new Set('the and of to is in that for with it you on as are this be at by or from have an they not your we can was but all will one has more if do their what so about which when there them would been our its out who into just also how than then some these should could only other may'.split(' '));

export function detectLanguage(text) {
  let es = 0;
  let en = 0;
  for (const word of text.toLowerCase().match(/[\p{L}']+/gu) ?? []) {
    if (ES_WORDS.has(word)) es++;
    if (EN_WORDS.has(word)) en++;
  }
  if (/[ñ¿¡áéíóú]/i.test(text)) es += 2;
  if (es === 0 && en === 0) return null;
  return es >= en ? 'es' : 'en';
}

const blank = (s) => s.replace(/[^\n]/g, ' ');

// Replaces everything that isn't prose (code, tags, URLs, comments) with spaces,
// so positions in the masked text still match the original.
export function maskNonProse(text, { format = 'markdown' } = {}) {
  let t = text;
  if (format === 'html' || format === 'markdown') {
    t = t.replace(/<(script|style|pre|code)\b[\s\S]*?<\/\1>/gi, blank);
  }
  t = t.replace(/<!--[\s\S]*?-->/g, blank);
  if (format === 'markdown') {
    t = t.replace(/^(\s*)(```|~~~)[^\n]*\n[\s\S]*?^\s*\2[^\n]*$/gm, blank);
    t = t.replace(/^(?: {4}|\t)(?![-*+]|\d+\.)[^\n]*$/gm, (line, offset, all) => {
      // Indented code only when the previous line is blank.
      const prev = all.lastIndexOf('\n', offset - 2);
      const prevLine = all.slice(prev + 1, offset - 1);
      return prevLine.trim() === '' ? blank(line) : line;
    });
    t = t.replace(/(`+)[^`\n][\s\S]*?\1/g, blank);
    t = t.replace(/\]\([^)\s]*\)/g, (m) => `]${blank(m.slice(1))}`);
    t = t.replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, blank);
  }
  t = t.replace(/<\/?[a-zA-Z][^>]*>/g, blank);
  t = t.replace(/\bhttps?:\/\/[^\s)>\]"']+/g, blank);
  t = t.replace(/\b[\w.+-]+@[\w-]+\.[\w.]+\b/g, blank);
  return t;
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}

function position(starts, index) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= index) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, column: index - starts[lo] + 1 };
}

// Reads hwlint-disable comments. Returns a function that says if a rule is
// switched off at a given line.
function readDirectives(lines) {
  const ranges = [];
  const nextLine = new Map();
  let open = null;
  const parseIds = (s) => (s ? s.split(/[\s,]+/).filter(Boolean) : null);
  lines.forEach((line, i) => {
    const n = i + 1;
    let m = line.match(/hwlint-disable-next-line\b(?:\s+([\w,\s-]+?))?\s*(?:-->|\*\/|$)/);
    if (m) {
      nextLine.set(n + 1, parseIds(m[1]));
      return;
    }
    m = line.match(/hwlint-disable-line\b(?:\s+([\w,\s-]+?))?\s*(?:-->|\*\/|$)/);
    if (m) nextLine.set(n, parseIds(m[1]));
    m = line.match(/hwlint-disable\b(?!-)(?:\s+([\w,\s-]+?))?\s*(?:-->|\*\/|$)/);
    if (m) open = { from: n, ids: parseIds(m[1]) };
    if (/hwlint-enable\b/.test(line) && open) {
      ranges.push({ ...open, to: n });
      open = null;
    }
  });
  if (open) ranges.push({ ...open, to: Infinity });
  return (rule, lineNo) => {
    if (nextLine.has(lineNo)) {
      const ids = nextLine.get(lineNo);
      if (!ids || ids.includes(rule)) return true;
    }
    return ranges.some((r) => lineNo >= r.from && lineNo <= r.to && (!r.ids || r.ids.includes(rule)));
  };
}

function splitBlocks(masked, format) {
  const blocks = [];
  const re = /[^\n]+(?:\n[^\n]+)*/g;
  for (const m of masked.matchAll(re)) {
    const raw = m[0];
    if (!raw.trim()) continue;
    if (format === 'markdown') {
      // Headings are their own block even without a blank line after them.
      let offset = m.index;
      for (const line of raw.split('\n')) {
        const h = line.match(/^(\s{0,3}#{1,6}\s+)(.*)$/);
        if (h) blocks.push({ kind: 'heading', text: h[2].replace(/\s*#+\s*$/, ''), index: offset + h[1].length });
        else if (line.trim()) {
          const last = blocks[blocks.length - 1];
          if (last && last.kind === 'paragraph' && last.end === offset - 1) {
            last.text += `\n${line}`;
            last.end = offset + line.length;
          } else blocks.push({ kind: 'paragraph', text: line, index: offset, end: offset + line.length });
        }
        offset += line.length + 1;
      }
    } else {
      blocks.push({ kind: 'paragraph', text: raw, index: m.index });
    }
  }
  return blocks;
}

export function resolveSeverity(rule, config) {
  const setting = config.rules?.[rule.id];
  if (setting === 'off' || setting === false) return null;
  if (setting === 'error' || setting === 'warn') return setting;
  return rule.severity;
}

export function lintText(text, options = {}) {
  const { format = 'markdown', lang = 'auto', config = {} } = options;
  const masked = maskNonProse(text, { format });
  const starts = lineStarts(text);
  const lines = text.split('\n');
  const disabled = readDirectives(lines);
  const allow = (config.allow ?? []).map((a) => a.toLowerCase());
  const docLang = lang === 'auto' ? detectLanguage(masked) : lang;
  const langOk = (ruleLang, blockLang) => {
    if (ruleLang === 'any') return true;
    if (lang !== 'auto') return ruleLang === lang;
    return ruleLang === (blockLang ?? docLang) || (blockLang === null && docLang === null);
  };

  const issues = [];
  const push = (rule, severity, index, length, found) => {
    const { line, column } = position(starts, index);
    if (disabled(rule.id, line)) return;
    if (found && allow.includes(found.toLowerCase())) return;
    issues.push({ line, column, length, severity, rule: rule.id, message: rule.message, fix: rule.fix, found });
  };

  const blocks = splitBlocks(masked, format);
  for (const block of blocks) {
    block.lang = detectLanguage(block.text) ?? docLang;
  }
  // Short blocks (a heading, a list item) take the language of the document.
  for (const block of blocks) {
    if ((block.text.match(/[\p{L}]+/gu) ?? []).length < 6) block.lang = docLang ?? block.lang;
  }

  for (const block of blocks) {
    for (const rule of RULES) {
      if (!langOk(rule.lang, block.lang)) continue;
      const severity = resolveSeverity(rule, config);
      if (!severity) continue;
      for (const re of rule.patterns) {
        re.lastIndex = 0;
        for (const m of block.text.matchAll(re)) {
          push(rule, severity, block.index + m.index, m[0].length, m[0].replace(/\s+/g, ' '));
        }
      }
    }
    for (const rule of BLOCK_RULES) {
      if (!langOk(rule.lang, block.lang)) continue;
      const severity = resolveSeverity(rule, config);
      if (!severity) continue;
      const at = rule.test(block);
      if (at !== null && at !== undefined) push(rule, severity, block.index + at, 0, null);
    }
  }

  if (format === 'markdown') {
    for (const rule of FILE_RULES) {
      const severity = resolveSeverity(rule, config);
      if (!severity) continue;
      const lineIdx = rule.test(lines);
      if (lineIdx !== null) push(rule, severity, starts[lineIdx], 0, null);
    }
  }

  issues.sort((a, b) => a.line - b.line || a.column - b.column);
  return { language: docLang, issues };
}

export function formatFor(file) {
  if (/\.(md|mdx|markdown)$/i.test(file)) return 'markdown';
  if (/\.(html?|astro|vue|svelte)$/i.test(file)) return 'html';
  return 'text';
}
