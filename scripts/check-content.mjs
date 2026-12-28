import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'

import { pages, parent, redirects } from '../sidebar.mjs'

const ROOT = 'src/content/docs'

/** Non-ASCII characters this site deliberately uses. Anything else is a mistake. */
const ALLOWED = new Set([...'×—…→─│└'])

/** Not published: a link to one is a dead end for a reader outside the team. */
const INTERNAL = /\b(adr[-\s/]?\d{2,}|git\.ywa\.red|\/docs\/design\/|internal wiki)\b/i

/** The first word of the title of a task page: a verb in its simple form. */
const VERBS = new Set([
  'add', 'change', 'connect', 'control', 'declare', 'depend', 'disable', 'find', 'fix', 'get', 'give',
  'handle', 'host', 'install', 'join', 'know', 'let', 'make', 'manage', 'play', 'publish', 'put',
  'react', 'remove', 'repair', 'select', 'send', 'set', 'show', 'sign', 'spawn', 'start', 'test', 'write',
])
const TASKS = new Set(['how-to', 'tutorial'])
const MARKS = /[,:;–—]|\s-\s/
/** One list of three single words is one line of the sidebar. */
const WORD_LIST = /^[A-Za-z]+, [a-z]+ and [a-z]+$/

const ACCOUNT_WORDS =
  /\blog ?(in|out)\b|\blogin\b|\blogout\b|\bregist(er|ers|ered|ering|ration)\b(?=[^.\n]{0,40}\baccount)|\baccount\b(?=[^.\n]{0,40}\bregist(er|ers|ered|ering|ration)\b)/gi

const LINK = /(?:\]\(|href=")(\/[^)"#?\s]*)/g
const CARD = /<LinkCard\b[^>]*>/g
const HUB_LINE = /^\s*(?:[-*]|\d+\.)\s+(?:\*\*)?\[([^\]]+)\]\((\/[^)#?\s]*)[^)]*\)(?:\*\*)?(?=\s+—|$)/gm

const problems = []

function walk(dir) {
  const found = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) found.push(...walk(path))
    else if (name.endsWith('.md') || name.endsWith('.mdx')) found.push(path)
  }
  return found
}

function at(text, index) {
  const before = text.slice(0, index)
  const line = before.split('\n').length
  return `${line}:${index - before.lastIndexOf('\n')}`
}

function fences(text) {
  const spans = []
  for (const match of text.matchAll(/^```[\s\S]*?^```/gm)) {
    spans.push([match.index, match.index + match[0].length])
  }
  return spans
}

/** Changes code and the address of each link to spaces. Each word keeps its position. */
function prose(text) {
  const blank = (m) => m.replace(/[^\n]/g, ' ')
  return text
    .replace(/^```[\s\S]*?^```/gm, blank)
    .replace(/`[^`\n]*`/g, blank)
    .replace(/\]\([^)]*\)/g, blank)
    .replace(/(href|src)="[^"]*"/g, blank)
}

const all = pages()
const isIndex = (p) => /^index\.mdx?$/.test(basename(p.file))
const titleOf = new Map(all.map((p) => [`/${p.slug}`.replace(/\/$/, '') || '/', p.title]))
const target = (href) => {
  const key = href.replace(/\/$/, '') || '/'
  return redirects[key] ?? key
}

const orders = new Map()
for (const p of all) {
  const first = (p.title ?? '').split(/\s+/)[0].toLowerCase()
  if (TASKS.has(p.kind) && !VERBS.has(first)) {
    problems.push(
      first.endsWith('ing')
        ? `${p.file} [A] title "${p.title}" begins with "${first}": the title of a task begins with a verb in its base form`
        : `${p.file} [A] title "${p.title}" begins with "${first}", which is not in VERBS: add it to VERBS only if it is a verb in its base form`,
    )
  }

  for (const key of ['title', 'sidebar.label']) {
    if (p[key] && MARKS.test(p[key]) && !WORD_LIST.test(p[key])) {
      problems.push(`${p.file} [B] ${key} "${p[key]}" has a comma, colon, semicolon or dash: a line of the sidebar holds one topic`)
    }
  }

  if (p['sidebar.label'] && !isIndex(p)) {
    problems.push(`${p.file} [C] has sidebar.label: only an index page has one, every other page shows its title`)
  }

  if (!isIndex(p) && !p.kind) problems.push(`${p.file} [D] has no kind`)

  if (p.slug === '') continue
  const order = p['sidebar.order']
  if (!/^\d+$/.test(order ?? '')) {
    problems.push(`${p.file} [E] has no number in sidebar.order`)
    continue
  }
  const place = `${parent(p.slug)} ${order}`
  if (orders.has(place)) problems.push(`${p.file} [E] has sidebar.order ${order}, the same as ${orders.get(place)}`)
  else orders.set(place, p.file)
}

for (const [from, to] of Object.entries(redirects)) {
  if (to in redirects) {
    problems.push(`sidebar.mjs [F] redirect ${from} points at ${to}, which is a redirect too: point it at ${redirects[to]}`)
  } else if (!titleOf.has(to)) {
    problems.push(`sidebar.mjs [F] redirect ${from} points at ${to}, which is not a page`)
  }
}

for (const file of walk(ROOT)) {
  const text = readFileSync(file, 'utf8')
  const code = fences(text)
  const inCode = (i) => code.some(([from, to]) => i >= from && i < to)

  for (const match of text.matchAll(/[^\x00-\x7F]/g)) {
    if (ALLOWED.has(match[0]) || inCode(match.index)) continue
    problems.push(
      `${file}:${at(text, match.index)} non-ASCII character ${JSON.stringify(match[0])}` +
        ' — the site is written in English; translate it or use the ASCII equivalent',
    )
  }

  const internal = text.match(INTERNAL)
  if (internal) {
    problems.push(
      `${file}:${at(text, internal.index)} references internal documentation ` +
        `(${JSON.stringify(internal[0])}) — readers of this site cannot open it`,
    )
  }

  for (const match of text.matchAll(LINK)) {
    const key = match[1].replace(/\/$/, '')
    if (key in redirects) {
      problems.push(
        `${file}:${at(text, match.index)} [F] links to ${match[1]}, which only resolves through a redirect: ` +
          `point it at ${redirects[key]}/ instead`,
      )
    }
  }

  for (const match of prose(text).matchAll(ACCOUNT_WORDS)) {
    problems.push(`${file}:${at(text, match.index)} [H] "${match[0]}": the product says sign in, sign up and sign out`)
  }

  const cards = [...text.matchAll(CARD)].map((m) => ({
    index: m.index,
    title: m[0].match(/\btitle="([^"]*)"/)?.[1],
    href: m[0].match(/\bhref="(\/[^"#?]*)/)?.[1],
  }))
  const lines = basename(file).startsWith('index.')
    ? [...text.matchAll(HUB_LINE)].map((m) => ({ index: m.index, title: m[1], href: m[2] }))
    : []
  for (const link of [...cards, ...lines]) {
    if (!link.title || !link.href) continue
    const title = titleOf.get(target(link.href))
    if (title !== undefined && title !== link.title) {
      problems.push(`${file}:${at(text, link.index)} [I] the link "${link.title}" opens the page "${title}": use its title`)
    }
  }

  if (!/^title:/m.test(text)) problems.push(`${file} has no title`)
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  console.error(`\n${problems.length} problem(s).`)
  process.exit(1)
}
console.log(`content: ${walk(ROOT).length} pages checked`)
