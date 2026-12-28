import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = 'src/content/docs'
const PROJECT = 'About Ironlark'
const COLLAPSED = new Set(['reference'])

/** Enough of a YAML reader for the frontmatter these pages actually carry. */
function frontmatter(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---/)
  if (!block) return {}
  const out = {}
  let inSidebar = false
  for (const line of block[1].split('\n')) {
    const nested = line.match(/^ {2}(\w+):\s*(.+)$/)
    if (inSidebar && nested) {
      out[`sidebar.${nested[1]}`] = nested[2].replace(/^["']|["']$/g, '')
      continue
    }
    const top = line.match(/^(\w[\w-]*):\s*(.*)$/)
    if (!top) continue
    inSidebar = top[1] === 'sidebar'
    if (!inSidebar) out[top[1]] = top[2].replace(/^["']|["']$/g, '')
  }
  return out
}

export function pages(dir = ROOT) {
  const found = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      found.push(...pages(path))
    } else if (name.endsWith('.md') || name.endsWith('.mdx')) {
      const slug = relative(ROOT, path).replace(/\.mdx?$/, '').replace(/\/?index$/, '')
      found.push({ slug, file: path, ...frontmatter(readFileSync(path, 'utf8')) })
    }
  }
  return found
}

export const parent = (slug) => slug.slice(0, Math.max(slug.lastIndexOf('/'), 0))
const byOrder = (a, b) => Number(a['sidebar.order']) - Number(b['sidebar.order'])
const label = (p) => p['sidebar.label'] ?? p.title
const link = (p) => ({
  label: label(p),
  slug: p.slug,
  ...(p.state ? { badge: { text: p.state, variant: 'caution' } } : {}),
})

/** A folder is a group with the title of its index as name: the index first, then the pages of the folder. */
function entry(all, page) {
  const inside = all.filter((p) => p.slug !== page.slug && parent(p.slug) === page.slug).sort(byOrder)
  if (inside.length === 0) return link(page)
  return {
    label: page.title,
    ...(COLLAPSED.has(page.slug) ? { collapsed: true } : {}),
    items: [link(page), ...inside.map((p) => entry(all, p))],
  }
}

export function sidebar() {
  const all = pages()
  const top = all
    .filter((p) => p.slug !== '' && parent(p.slug) === '')
    .sort(byOrder)
    .map((p) => entry(all, p))
  return [...top.filter((e) => e.items), { label: PROJECT, items: top.filter((e) => !e.items) }]
}

/** Permanent: repointed when a target moves, never deleted, never chained. */
export const redirects = {
  '/getting-started': '/start/install',
  '/troubleshooting': '/modding/troubleshooting',
  '/concepts': '/modding',
  '/concepts/players-identities-entities': '/modding/world/entities',
  '/build/players-identities-entities': '/modding/world/entities',
  '/guides': '/modding',
  '/guides/first-gamemode': '/modding/gamemodes',
  '/guides/gamemodes': '/modding/gamemodes',
  '/guides/maps': '/modding/maps',
  '/guides/mods': '/modding',
  '/manual': '/modding',
  '/manual/addons-and-identity': '/modding/mod/identity',
  '/manual/archetypes': '/modding/world/archetypes',
  '/manual/broadcast-and-rpc': '/modding/messaging/signals',
  '/manual/components': '/modding/world/components',
  '/manual/contact-events': '/modding/world/contact',
  '/manual/entities-and-control': '/modding/world/entities',
  '/manual/gamemodes': '/modding/gamemodes',
  '/manual/interaction': '/modding/world/interaction',
  '/manual/languages': '/modding/languages',
  '/manual/limits': '/modding/limits',
  '/manual/mod-manifest': '/modding/mod/manifest',
  '/manual/not-yet': '/boundary',
  '/manual/realms-and-lifecycle': '/modding/lifecycle',
  '/manual/signals': '/modding/messaging/signals',
  '/manual/spatial-queries': '/modding/world/spatial',
  '/addons': '/modding/mod',
  '/addons/addons-and-identity': '/modding/mod/identity',
  '/addons/archetypes': '/modding/world/archetypes',
  '/addons/mod-manifest': '/modding/mod/manifest',
  '/build': '/modding',
  '/build/body-decoration': '/modding/presentation/body-decoration',
  '/build/broadcast-and-rpc': '/modding/messaging/signals',
  '/build/components': '/modding/world/components',
  '/build/contact-events': '/modding/world/contact',
  '/build/entities-and-control': '/modding/world/entities',
  '/build/entity-ownership': '/modding/world/ownership',
  '/build/gamemodes': '/modding/gamemodes',
  '/build/interaction': '/modding/world/interaction',
  '/build/languages': '/modding/languages',
  '/build/limits': '/modding/limits',
  '/build/playing-sound': '/modding/presentation/sound',
  '/build/realms-and-lifecycle': '/modding/lifecycle',
  '/build/signals': '/modding/messaging/signals',
  '/build/spatial-queries': '/modding/world/spatial',
  '/build/troubleshooting': '/modding/troubleshooting',
  '/build/users-and-entities': '/modding/world/entities',
  '/maps': '/modding/maps',
  '/server/enabled-addons': '/server/enabled-mods',
  '/start/first-balloon': '/modding/first-mod',
  '/start/first-gamemode': '/modding/gamemodes',
  '/start/cli': '/modding/cli',
  '/start/account': '/modding/publish/account',
  '/start/author': '/modding/publish',
  '/start/publish': '/modding/publish',
  '/start/tokens': '/modding/publish/pipeline',
  '/modding/mod/walking-bodies': '/modding/world/walking-bodies',
  '/modding/mod/archetypes': '/modding/world/archetypes',
  '/reference/broadcast': '/reference/signal',
  '/reference/rpc-out': '/reference/request',
  '/reference/gamemode': '/reference/spawn',
  '/reference/profile': '/reference/session',
}
