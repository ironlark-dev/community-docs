import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const dist = 'dist'
const files = []
;(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    statSync(p).isDirectory() ? walk(p) : files.push(p)
  }
})(dist)

const pages = new Set(
  files.filter((f) => f.endsWith('index.html'))
    .map((f) => '/' + relative(dist, f).replace(/index\.html$/, '')),
)
const assets = new Set(files.map((f) => '/' + relative(dist, f)))

const broken = new Map()
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8')
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? ''
  for (const [, href] of main.matchAll(/href="(\/[^"#?]*)"/g)) {
    const target = decodeURIComponent(href)
    const asPage = target.endsWith('/') ? target : target + '/'
    if (!pages.has(asPage) && !assets.has(target)) {
      broken.set(target, (broken.get(target) ?? new Set()).add('/' + relative(dist, file)))
    }
  }
}

const ids = new Map()
const idsOf = (page) => {
  if (!ids.has(page)) {
    const html = readFileSync(join(dist, page, 'index.html'), 'utf8')
    ids.set(page, new Set([...html.matchAll(/\bid="([^"]*)"/g)].map((m) => m[1])))
  }
  return ids.get(page)
}

const anchors = []
for (const file of files.filter((f) => f.endsWith('index.html'))) {
  const self = '/' + relative(dist, file).replace(/index\.html$/, '')
  const main = readFileSync(file, 'utf8').match(/<main[\s\S]*?<\/main>/)?.[0] ?? ''
  for (const [, path, anchor] of main.matchAll(/href="(\/[^"#?]*)?#([^"]+)"/g)) {
    const page = path ? decodeURIComponent(path.endsWith('/') ? path : path + '/') : self
    if (!pages.has(page)) continue
    if (!idsOf(page).has(decodeURIComponent(anchor))) anchors.push(`no heading: ${page}#${anchor}  <- ${self}`)
  }
}

for (const anchor of anchors) console.error(anchor)
if (broken.size > 0) {
  for (const [href, from] of broken) console.error(`broken: ${href}  <- ${[...from].join(', ')}`)
  console.error(`\n${broken.size} internal link(s) point at nothing.`)
}
if (anchors.length > 0) console.error(`\n${anchors.length} link(s) point at a heading that the page does not have.`)
if (broken.size > 0 || anchors.length > 0) process.exit(1)
console.log(`internal links: all resolve, each heading of a link is on its page (${pages.size} pages checked)`)
