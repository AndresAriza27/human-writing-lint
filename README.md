# human-writing-lint

[![CI](https://github.com/AndresAriza27/human-writing-lint/actions/workflows/ci.yml/badge.svg)](https://github.com/AndresAriza27/human-writing-lint/actions/workflows/ci.yml)

A linter for text that reads as machine-written. It works in Spanish and English and points at the exact line: dashes, `not just X, but Y`, rhetorical hinge questions, empty marketing verbs and the rest.

```bash
npx github:AndresAriza27/human-writing-lint content/
```

![human-writing-lint output in a terminal](docs/terminal.png)

*En español: un linter que marca lo que hace que un texto suene a IA, en español e inglés. [Léelo en español](README.es.md).*

## Why it exists

At [Aures Software](https://www.auressoftware.com) we write the pages of small-business websites (barbershops, dental clinics, law firms) and we draft with AI assistants. The drafts are fast, and readers notice the patterns anyway. A barbershop owner in Zipaquirá doesn't trust a page that sounds like every other page.

So we wrote a guide of what to avoid and checked every page against it by hand. This tool is that check, automated. It runs in CI on our own docs, including this README.

## What it flags

Run `hwlint --rules` for the full list. The short version:

| Rule | Severity | Example it catches |
| --- | --- | --- |
| `no-dash` | error | Em and en dashes, the most frequent tell |
| `not-just-but` | error | `not just a website, but…`, `no solo… sino también` |
| `negative-parallel` | error | `It's not X, it's Y`, `no es un gasto, es una inversión` |
| `hinge-question` | error | `The result? More clients.`, `¿El resultado? …` |
| `chat-leftovers` | error | `Great question!`, `I hope this helps`, `¡Claro!` |
| `emoji` | error | Any emoji in prose |
| `empty-verbs` | warn | `potenciar`, `impulsar`, `transformar`, `elevar` in every form |
| `ai-vocabulary` | warn | `delve`, `leverage`, `seamless`, `cutting-edge`, `testament to` |
| `filler-openers` | warn | `In today's fast-paced world`, `en la era digital` |
| `crutches` | warn | `It's worth noting`, `cabe destacar`, `sin duda` |
| `school-closers` | warn | `en resumen`, `en conclusión` |
| `cliches` | warn | `llevar tu marca al siguiente nivel`, `marcar la diferencia` |
| `buzzwords` | warn | `sinergia`, `disruptivo`, `soluciones integrales` |
| `calques` | warn | `hace sentido`, `aplicar para un trabajo` |
| `serves-as` | warn | `serves as a` where `is` would do |
| `hedging` | warn | `could potentially`, `podría potencialmente` |
| `emphasis-stack` | warn | Three or more of `clave`, `crucial`, `fundamental` in one paragraph |
| `title-case` | warn | Spanish headings with Every Word Capitalized |
| `colon-title` | warn | Headings like `Custom sites: the key to growth` |
| `bold-lead-lists` | warn | More than two list items that open with a bold label and a colon |

Errors exit with code 1. Warnings don't, unless you set `--max-warnings`.

It skips code blocks, inline code, link targets, URLs, emails and HTML tags, so `potenciar()` in a snippet is fine.

## Usage

```bash
# A folder (reads .md, .mdx, .markdown, .txt, .html, .htm)
npx github:AndresAriza27/human-writing-lint docs/

# Some files
npx github:AndresAriza27/human-writing-lint README.md blog/*.mdx

# Text from another tool, for example a draft you just generated
pbpaste | npx github:AndresAriza27/human-writing-lint --stdin

# Only Spanish rules, and fail if there are more than 5 warnings
npx github:AndresAriza27/human-writing-lint content/ --lang es --max-warnings 5
```

In a project:

```bash
npm i -D github:AndresAriza27/human-writing-lint
```

```json
{
  "scripts": {
    "lint:copy": "hwlint content/ --max-warnings 0"
  }
}
```

### Ignoring a line

Sometimes a dash or a phrase is the right call, for example when you quote someone.

```md
<!-- hwlint-disable-next-line -->
A quote with a dash — kept on purpose.

<!-- hwlint-disable no-dash, emoji -->
Several lines here are ignored for those two rules.
<!-- hwlint-enable -->
```

### Config

Put a `.hwlintrc.json` at the project root:

```json
{
  "lang": "auto",
  "ignore": ["CHANGELOG.md", "content/legal/**"],
  "allow": ["robust"],
  "rules": {
    "ai-vocabulary": "error",
    "colon-title": "off"
  },
  "maxWarnings": 10
}
```

`allow` takes exact words to accept. `rules` takes `"off"`, `"warn"` or `"error"` per rule id.

### From code

```js
import { lintText } from 'aures-human-writing-lint';

const { issues } = lintText(draft, { format: 'markdown', lang: 'auto' });
```

Each issue has `line`, `column`, `rule`, `severity`, `message`, `fix` and the text it `found`.

## GitHub Action

Issues show up as annotations on the lines of the pull request.

```yaml
name: copy
on: pull_request

jobs:
  hwlint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: AndresAriza27/human-writing-lint@v0.1.0
        with:
          paths: content/ README.md
          max-warnings: 0
```

## Where the rules come from

The rules are the Aures Software writing guide turned into regular expressions. The guide draws on the Wikipedia editors' catalog [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), the study of excess vocabulary in scientific abstracts by [Kobak and others (2024)](https://arxiv.org/abs/2406.07016), the Washington Post's analysis of ChatGPT conversations, and articles from Maldita.es and Genbeta on how these patterns look in Spanish.

The Wikipedia editors make a point worth repeating here. These patterns are symptoms. Deleting them from a weak text makes it harder to detect, and it stays weak. The fix is a sentence that could be false: a number, a date, a name, a decision.

## Limits

- It doesn't detect AI text and can't tell you who wrote something. People write "crucial" too. It points at patterns so a human can decide.
- It can't judge rhythm (paragraphs of the same length, sentences of the same shape), lists of three, or whether a sentence says anything. Those are still a job for an editor.
- The vocabulary that gives AI away changes with each model. The structures (contrasts, hinge questions, dashes) change much less, which is why they're errors and the word lists are warnings.
- Spanish verbs are matched by stem, so a rare noun can trigger `empty-verbs`. Add it to `allow` if that happens.

## About

Made by [Andrés Ariza](https://github.com/AndresAriza27) at [Aures Software](https://www.auressoftware.com), a web studio in Zipaquirá, Colombia. We build custom websites for small businesses and write every page for the people who will read it. If you want copy like that for your business, [write to us](mailto:hola@auressoftware.com).

Also from Aures: [ship-check](https://github.com/AndresAriza27/ship-check), which checks a website before you release it.

MIT License
