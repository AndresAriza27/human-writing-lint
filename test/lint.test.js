import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintText, detectLanguage, maskNonProse } from '../src/lint.js';

const rules = (text, opts) => lintText(text, opts).issues.map((i) => i.rule);

test('detects language', () => {
  assert.equal(detectLanguage('Hacemos páginas web para negocios pequeños en Zipaquirá'), 'es');
  assert.equal(detectLanguage('We build websites for small businesses and the people who run them'), 'en');
});

test('flags em and en dashes', () => {
  assert.deepEqual(rules('Fast sites — that is what we do.'), ['no-dash']);
  assert.deepEqual(rules('Del 2019 – 2020 hicimos esto.'), ['no-dash']);
});

test('Spanish contrast structures', () => {
  assert.ok(rules('Tu web no es un gasto, es una inversión para el negocio.').includes('negative-parallel'));
  assert.ok(rules('No solo atraes visitas, sino también clientes que pagan.').includes('not-just-but'));
});

test('English contrast structures', () => {
  assert.ok(rules("Your site isn't just a brochure, it's a salesperson for the business.").includes('not-just-but'));
  assert.ok(rules('This is not only fast but also cheap for the team.').includes('not-just-but'));
  assert.ok(rules("It's not about speed, it's about trust in the end.").includes('negative-parallel'));
});

test('hinge questions', () => {
  assert.ok(rules('¿El resultado? Más reservas en la barbería de la esquina.').includes('hinge-question'));
  assert.ok(rules('The result? More bookings for the shop this month.').includes('hinge-question'));
  assert.ok(!rules('## ¿Cuánto cuesta una página web?').includes('hinge-question'));
});

test('empty verbs, but not nouns or adjectives that look like them', () => {
  assert.ok(rules('Queremos potenciar tu negocio con una web nueva.').includes('empty-verbs'));
  assert.ok(rules('Impulsamos marcas en todo el país con nuestras webs.').includes('empty-verbs'));
  assert.deepEqual(rules('La potencia del servidor y el costo elevado de la luz.'), []);
  assert.deepEqual(rules('Le dio un impulso a las ventas de la tienda.'), []);
});

test('ignores code, links and URLs', () => {
  const md = 'Usa `potenciar()` y mira [la guía](https://a.co/robust-delve) en el código.\n\n```\nleverage — delve\n```\n';
  assert.deepEqual(rules(md), []);
});

test('masking keeps positions', () => {
  const src = 'a `b` c';
  assert.equal(maskNonProse(src).length, src.length);
});

test('reports line and column', () => {
  const { issues } = lintText('Primera línea normal de texto.\nSegunda — con raya.');
  assert.equal(issues[0].line, 2);
  assert.equal(issues[0].column, 9);
});

test('disable comments', () => {
  const md = '<!-- hwlint-disable-next-line -->\nUna raya — aquí.\n\nOtra raya — aquí.';
  const { issues } = lintText(md);
  assert.equal(issues.length, 1);
  assert.equal(issues[0].line, 4);

  const block = '<!-- hwlint-disable no-dash -->\nRaya — uno.\n<!-- hwlint-enable -->\nRaya — dos.';
  assert.deepEqual(lintText(block).issues.map((i) => i.line), [4]);
});

test('config can turn rules off or change severity, and allow words', () => {
  const text = 'We leverage a robust process — every week.';
  const off = lintText(text, { config: { rules: { 'no-dash': 'off' } } }).issues;
  assert.ok(!off.some((i) => i.rule === 'no-dash'));
  const err = lintText(text, { config: { rules: { 'ai-vocabulary': 'error' } } }).issues;
  assert.ok(err.filter((i) => i.rule === 'ai-vocabulary').every((i) => i.severity === 'error'));
  const allowed = lintText(text, { config: { allow: ['robust'] } }).issues;
  assert.ok(!allowed.some((i) => i.found === 'robust'));
});

test('lang option limits rules to one language', () => {
  const text = 'Sin duda, we leverage everything for the client.';
  assert.ok(!rules(text, { lang: 'es' }).includes('ai-vocabulary'));
  assert.ok(rules(text, { lang: 'es' }).includes('crutches'));
});

test('Spanish title case headings', () => {
  assert.ok(rules('# Cómo Elegir Tu Hosting Ideal\n\nTexto en español para el negocio de la esquina.').includes('title-case'));
  assert.ok(!rules('# Cómo elegir tu hosting\n\nTexto en español para el negocio de la esquina.').includes('title-case'));
});

test('emoji', () => {
  assert.ok(rules('Lanzamos la web nueva 🚀').includes('emoji'));
  assert.ok(!rules('Precio: 1.500.000 COP (IVA incluido)').includes('emoji'));
});

test('bold-lead lists are allowed twice, flagged on the third', () => {
  const two = '- **Fast:** loads quickly\n- **Clear:** easy to read\n';
  const three = `${two}- **Cheap:** costs less\n`;
  assert.ok(!rules(two).includes('bold-lead-lists'));
  assert.ok(rules(three).includes('bold-lead-lists'));
});

test('clean text passes', () => {
  const es = 'Hicimos la web de una barbería en Zipaquirá. Ahora reciben reservas por WhatsApp sin llamar, y la página carga en 1,8 s en un celular con 4G.';
  const en = 'We built a site for a barbershop in Zipaquirá. Customers now book on WhatsApp without calling, and the page loads in 1.8 s on a 4G phone.';
  assert.deepEqual(rules(es), []);
  assert.deepEqual(rules(en), []);
});
