import { components, readItems, L } from './engine/registry'
import { translate } from './api'
import type { Project } from './engine/config'

// Fields that are names, codes or contact data and must stay as they are
const SKIP = new Set(['brand', 'currency', 'email', 'phone', 'address', 'url', 'seed', 'anchor'])
const hasText = (s: string) => /\p{L}/u.test(s)
const plain = (t?: string) => t === undefined || t === 'long'

// Translates every text of the pages in one language copy (for example "ru") with the server's translation service
export async function translateLanguage(p: Project, code: string): Promise<{ project: Project; count: number }> {
  const q: Project = structuredClone(p)
  const slots: { text: string; set: (v: string) => void }[] = [], finish: (() => void)[] = []
  const fromProps = (type: string, props: Record<string, string>) => {
    for (const f of components[type]?.fields ?? []) {
      if (SKIP.has(f.k)) continue
      if (plain(f.t)) { const v = props[f.k]; if (v && hasText(v)) slots.push({ text: v, set: x => { props[f.k] = x } }) }
      else if (f.t === 'list' && f.sub) {
        const list = readItems(type, f.k, props[f.k]); let touched = false
        for (const it of list) for (const s of f.sub) if (plain(s.t) && !SKIP.has(s.k) && it[s.k] && hasText(it[s.k])) { touched = true; slots.push({ text: it[s.k], set: x => { it[s.k] = x } }) }
        if (touched) finish.push(() => { props[f.k] = L(list) })
      }
    }
  }
  const used = new Set<string>()
  for (const g of q.pages.filter(x => x.lang === code)) {
    for (const k of ['name', 'title', 'description'] as const) if (g[k] && hasText(g[k])) slots.push({ text: g[k], set: x => { g[k] = x } })
    for (const b of g.blocks) { if (b.ref && q.shared[b.ref]) used.add(b.ref); else fromProps(b.type, b.props) }
  }
  for (const k of used) fromProps(q.shared[k].type, q.shared[k].props)
  const source = p.site.lang || 'en'
  for (let i = 0; i < slots.length; i += 40) {
    const chunk = slots.slice(i, i + 40), out = await translate(chunk.map(s => s.text), source, code)
    chunk.forEach((s, j) => s.set(out[j] ?? s.text))
  }
  finish.forEach(f => f())
  return { project: q, count: slots.length }
}
