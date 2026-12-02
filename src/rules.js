// Rules come from the Aures Software writing guide ("guía sin sello de IA").
// Each pattern rule has a language (es, en or any), a default severity, one or
// more regular expressions and a short fix.

const L = '\\p{L}\\p{N}';
// Word boundary that works with accents (\b does not in JavaScript).
const w = (body) => new RegExp(`(?<![${L}])(?:${body})(?![${L}])`, 'giu');
const words = (list) => w(list.map((x) => x.replace(/\s+/g, '\\s+')).join('|'));

// Spanish verb endings for -ar verbs (infinitive, common present, past, participle, gerund).
const AR = '(?:ar|o|as|a|amos|an|é|ó|aste|aron|ando|ado|ada|ados|adas|ará|arán|aría|e|en|emos|arlo|arla|arte|arse)';
const arVerb = (stem, { skip = [] } = {}) =>
  `${stem}(?!${skip.length ? `(?:${skip.join('|')})(?![${L}])` : '$^'})${AR}`;

export const RULES = [
  {
    id: 'no-dash',
    lang: 'any',
    severity: 'error',
    patterns: [/[—–]/gu],
    message: 'Dash (— or –)',
    fix: 'Use a comma, period, colon or parentheses',
  },
  {
    id: 'not-just-but',
    lang: 'en',
    severity: 'error',
    patterns: [
      /\bnot (?:just|only|merely|simply)\b[^.!?\n]{1,80}?\bbut(?: also)?\b/gi,
      /\b(?:isn'?t|aren'?t|wasn'?t|it'?s not|is not) (?:just|only|merely|simply)\b[^.!?\n]{1,80}?[,;:]\s*(?:it'?s|they'?re|it was|but)\b/gi,
    ],
    message: '"Not just X, but Y"',
    fix: 'Say the Y part directly',
  },
  {
    id: 'not-just-but',
    lang: 'es',
    severity: 'error',
    patterns: [w('no (?:solo|sólo|solamente|únicamente|simplemente)[^.!?¿¡\\n]{1,80}?sino(?: también| que)?')],
    message: '«No solo X, sino Y»',
    fix: 'Di directamente la parte Y',
  },
  {
    id: 'negative-parallel',
    lang: 'en',
    severity: 'error',
    patterns: [
      /\b(?:it'?s|this is|that'?s|it is) not (?!just\b|only\b|merely\b|simply\b)(?:about )?[^.!?\n,;]{1,50}[,;:]\s*(?:it'?s|this is|it is|that'?s)\b/gi,
      /\b(?:this|it) isn'?t (?!just\b|only\b|merely\b|simply\b)(?:about )?[^.!?\n,;]{1,50}[,;:]\s*(?:it'?s|this is|it is)\b/gi,
    ],
    message: '"It\'s not X, it\'s Y"',
    fix: 'State what it is, without the contrast',
  },
  {
    id: 'negative-parallel',
    lang: 'es',
    severity: 'error',
    patterns: [w('no es (?:una?|solo|sólo|el|la|lo)?\\s?[^.!?¿¡\\n,;]{1,50}[,;:]\\s*(?:es|sino)'), w('no se trata de[^.!?¿¡\\n]{1,60}?sino')],
    message: '«No es X, es Y»',
    fix: 'Di lo que es, sin el contraste',
  },
  {
    id: 'hinge-question',
    lang: 'es',
    severity: 'error',
    patterns: [/¿(?:El|La|Los|Las|Lo|Su|Sus|Y el|Y la) [\p{L} ]{2,25}\?(?=\s+\S)/gu],
    message: 'Pregunta retórica de bisagra («¿El resultado? …»)',
    fix: 'Dilo en una frase normal',
  },
  {
    id: 'hinge-question',
    lang: 'en',
    severity: 'error',
    patterns: [/\b(?:The|And the|Your) (?:result|results|answer|catch|kicker|best part|outcome|secret|twist|bottom line)\?(?=\s+\S)/g],
    message: 'Rhetorical hinge question ("The result? …")',
    fix: 'Say it in a plain sentence',
  },
  {
    id: 'chat-leftovers',
    lang: 'es',
    severity: 'error',
    patterns: [w('¡?claro que sí!|¡claro!|¡excelente pregunta!?|¡buena pregunta!?|espero que (?:esto|esta información) te (?:sirva|ayude)|¡?por supuesto!|aquí tienes|ahí lo tienes|¿listo para[^?]{0,40}\\?|si eres como yo')],
    message: 'Resto de chat',
    fix: 'Bórralo',
  },
  {
    id: 'chat-leftovers',
    lang: 'en',
    severity: 'error',
    patterns: [w("certainly!|great question!?|i hope this helps|let'?s dive in|here'?s the thing|absolutely!|as an ai(?: language model)?|i'?d be happy to help")],
    message: 'Chat leftover',
    fix: 'Delete it',
  },
  {
    id: 'emoji',
    lang: 'any',
    severity: 'error',
    patterns: [/(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)/gu],
    message: 'Emoji',
    fix: 'Remove it; if it carried meaning, use a word',
  },
  {
    id: 'empty-verbs',
    lang: 'es',
    severity: 'warn',
    patterns: [w([
      arVerb('potenci', { skip: ['a', 'as'] }),
      arVerb('impuls', { skip: ['o', 'os'] }),
      arVerb('transform'),
      arVerb('revolucion'),
      arVerb('elev', { skip: ['ado', 'ada', 'ados', 'adas'] }),
      arVerb('foment', { skip: ['o', 'os'] }),
      arVerb('desbloque'),
      arVerb('dinamiz'),
      arVerb('apalanc'),
      'empoderar\\p{L}*',
    ].join('|'))],
    message: 'Verbo vacío de marketing',
    fix: 'Escribe el efecto concreto: «que reserven sin llamar», «responder en 5 minutos»',
  },
  {
    id: 'buzzwords',
    lang: 'es',
    severity: 'warn',
    patterns: [words([
      'sinergias?', 'holístic[oa]s?', 'disruptiv[oa]s?', 'innovador(?:a|es|as)?', 'de vanguardia', 'robust[oa]s?',
      'escalables?', 'ecosistema digital', 'presencia digital sólida', 'soluciones integrales', 'experiencias únicas',
      'aliado estratégico', 'partner de confianza', 'a la medida de tus necesidades',
    ])],
    message: 'Jerga o relleno',
    fix: 'Nombra la cosa o explica qué hace',
  },
  {
    id: 'filler-openers',
    lang: 'es',
    severity: 'warn',
    patterns: [words(['en el mundo actual', 'en la era digital', 'hoy en día', 'en un mundo cada vez más', 'en los tiempos que corren', 'vivimos en una época'])],
    message: 'Arranque de relleno',
    fix: 'Empieza por la respuesta',
  },
  {
    id: 'crutches',
    lang: 'es',
    severity: 'warn',
    patterns: [words(['sin duda(?: alguna)?', 'sin lugar a dudas', 'cabe destacar', 'cabe resaltar', 'cabe mencionar', 'es importante (?:señalar|destacar|mencionar|tener en cuenta)', 'vale la pena (?:mencionar|destacar|señalar)'])],
    message: 'Muletilla',
    fix: 'Bórrala',
  },
  {
    id: 'school-closers',
    lang: 'es',
    severity: 'warn',
    patterns: [words(['en definitiva', 'en resumen', 'en conclusión', 'al final del día', 'en pocas palabras', 'para concluir', 'a modo de conclusión'])],
    message: 'Cierre escolar',
    fix: 'Termina cuando acaba la idea, con un paso concreto',
  },
  {
    id: 'cliches',
    lang: 'es',
    severity: 'warn',
    patterns: [words(['(?:llevar|lleva|llevamos|llevará|llevan) (?:tu|su|tus|sus|el|la|nuestro|nuestra)?\\s?[\\p{L}]*\\s?al (?:siguiente|próximo|otro) nivel', 'marcar la diferencia', 'marca la diferencia', 'dar el salto', 'da el salto', 'un antes y un después', 'cambiar las reglas del juego'])],
    message: 'Cliché',
    fix: 'Di qué cambia exactamente',
  },
  {
    id: 'calques',
    lang: 'es',
    severity: 'warn',
    patterns: [words(['hace(?:r)? sentido', 'tiene sentido para (?:ti|usted)', 'aplicar para (?:un|el|una|la) (?:trabajo|empleo|puesto|beca|vacante)', 'en orden de', 'jugar un rol', 'juega un rol'])],
    message: 'Calco del inglés',
    fix: 'Usa la forma española: «tener sentido», «postularse», «para», «cumplir una función»',
  },
  {
    id: 'hedging',
    lang: 'es',
    severity: 'warn',
    patterns: [words(['podría potencialmente', 'puede potencialmente', 'podría llegar a ayudar', 'podría ayudar a mejorar'])],
    message: 'Afirmación a medias',
    fix: 'Afírmalo o no lo digas',
  },
  {
    id: 'ai-vocabulary',
    lang: 'en',
    severity: 'warn',
    patterns: [words([
      'delve[sd]?', 'delving', 'tapestry', 'testament to', 'pivotal', 'intricate', 'intricacies', 'realm', 'foster(?:s|ed|ing)?',
      'underscor(?:es|ed|ing)', 'showcas(?:e|es|ed|ing)', 'seamless(?:ly)?', 'robust', 'cutting-edge', 'game-?changer',
      'elevat(?:e|es|ed|ing) your', 'empower(?:s|ed|ing)?', 'unlock(?:s|ed|ing)? (?:the|your|new)', 'supercharg(?:e|es|ed|ing)',
      'leverag(?:e|es|ed|ing)', 'embark(?:s|ed|ing)?', 'meticulous(?:ly)?', 'commendable', 'navigat(?:e|es|ing) the (?:complexities|landscape|world)',
      '(?:ever-evolving|digital|evolving|competitive) landscape', 'synerg(?:y|ies)', 'holistic', 'paradigm shift',
    ])],
    message: 'Word that shows up far more in AI text',
    fix: 'Use the plain word or a concrete fact',
  },
  {
    id: 'filler-openers',
    lang: 'en',
    severity: 'warn',
    patterns: [words(["in today'?s (?:fast-paced|digital|modern|ever-changing) (?:world|age|landscape|era)", 'in the digital age', 'in an ever-changing world', 'now more than ever'])],
    message: 'Filler opener',
    fix: 'Start with the answer',
  },
  {
    id: 'crutches',
    lang: 'en',
    severity: 'warn',
    patterns: [words(["it'?s worth noting(?: that)?", 'it is worth noting(?: that)?', "it'?s important to note(?: that)?", 'it is important to note(?: that)?', 'needless to say', 'at the end of the day', 'in conclusion', 'in summary', 'to sum up'])],
    message: 'Filler phrase',
    fix: 'Delete it',
  },
  {
    id: 'serves-as',
    lang: 'en',
    severity: 'warn',
    patterns: [words(['serv(?:es|ed|ing) as (?:a|an|the)', 'stands as (?:a|an|the)'])],
    message: '"Serves as" / "stands as" instead of "is"',
    fix: 'Write "is"',
  },
  {
    id: 'hedging',
    lang: 'en',
    severity: 'warn',
    patterns: [words(['could potentially', 'may potentially', 'might potentially', 'can potentially'])],
    message: 'Hedged claim',
    fix: 'Say it or leave it out',
  },
];

const EMPHASIS_ES = w('clave|crucial(?:es)?|fundamental(?:es)?|esencial(?:es)?|vital(?:es)?|imprescindibles?');
const EMPHASIS_EN = w('crucial|essential|vital|key|critical|pivotal|paramount');

// Rules that look at a whole paragraph or heading instead of a single match.
export const BLOCK_RULES = [
  {
    id: 'emphasis-stack',
    lang: 'any',
    severity: 'warn',
    message: 'Several emphasis words in one paragraph (clave, crucial, fundamental…)',
    fix: 'Keep one and explain the consequence instead',
    test(block) {
      if (block.kind !== 'paragraph') return null;
      for (const re of [EMPHASIS_ES, EMPHASIS_EN]) {
        const hits = [...block.text.matchAll(re)];
        if (hits.length >= 3) return hits[0].index;
      }
      return null;
    },
  },
  {
    id: 'title-case',
    lang: 'es',
    severity: 'warn',
    message: 'Título con mayúscula en cada palabra (calco del inglés)',
    fix: 'Mayúscula solo al inicio y en nombres propios',
    test(block) {
      if (block.kind !== 'heading' || block.lang !== 'es') return null;
      const ws = block.text.match(/[\p{L}]{4,}/gu) ?? [];
      if (ws.length < 3) return null;
      return ws.every((x) => /^\p{Lu}/u.test(x)) ? 0 : null;
    },
  },
  {
    id: 'colon-title',
    lang: 'any',
    severity: 'warn',
    message: 'Heading with a colon and a promise ("Custom sites: the key to growth")',
    fix: 'Write the heading as a plain statement or a question a reader would ask',
    test(block) {
      if (block.kind !== 'heading') return null;
      const m = block.text.match(/^([^:]+):\s+(.+)$/);
      if (!m) return null;
      const before = m[1].trim().split(/\s+/);
      const after = m[2].trim().split(/\s+/);
      if (/^(?:step|paso|part|parte|option|opción|v?\d)/i.test(before[0])) return null;
      return before.length >= 2 && after.length >= 3 ? 0 : null;
    },
  },
];

export const FILE_RULES = [
  {
    id: 'bold-lead-lists',
    lang: 'any',
    severity: 'warn',
    message: 'Many list items start with a bold "Term:" lead',
    fix: 'Use that pattern once per document at most; write the rest as plain items or prose',
    test(lines) {
      const hits = [];
      lines.forEach((line, i) => {
        if (/^\s*(?:[-*+]|\d+[.)])\s+\*\*[^*]{1,60}\*\*\s*[:.]/.test(line) || /^\s*(?:[-*+]|\d+[.)])\s+\*\*[^*]{1,60}[:.]\*\*/.test(line)) hits.push(i);
      });
      return hits.length > 2 ? hits[2] : null;
    },
  },
];

export const ALL_RULE_IDS = [...new Set([...RULES, ...BLOCK_RULES, ...FILE_RULES].map((r) => r.id))];
