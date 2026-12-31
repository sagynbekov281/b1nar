import { restructure } from './structure'
import { motionProps as ANIM } from './anim'
import JSZip from 'jszip'
import { components, e, slug, fonts, num, sec, hex, resolveShared, items, money } from './registry'
import { BACKEND_DEPLOY, BACKEND_ENV, BACKEND_README, backendFiles } from './backend'
import type { Asset, Block, Project } from './config'
export { num, sec }

const pascal = (s: string) => s[0].toUpperCase() + s.slice(1)
const compName = (b: Block) => pascal(b.type) + (b.id.startsWith(b.type) ? b.id.slice(b.type.length) : b.id)
export const animOf = (b: Block) => (ANIM[b.style.anim ?? ''] ? b.style.anim! : '')
const isDark = (h: string) => { const n = parseInt(h.replace('#', '').padEnd(6, '0').slice(0, 6), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140 }
const RAD: Record<string, string[]> = { sharp: ['0px', '0px'], soft: ['16px', '10px'], round: ['28px', '999px'] }
const WID: Record<string, string> = { narrow: '60rem', normal: '72rem', wide: '84rem', full: '100%' }
const DEN: Record<string, string> = { compact: '2.5rem', normal: '4rem', airy: '6rem' }

const DECOR = `@media(max-width:640px){h1{font-size:2rem!important;line-height:1.15!important}h2{font-size:1.5rem!important;line-height:1.2!important}}
.dc{height:280px;display:grid;place-items:center;perspective:800px;overflow:hidden}.dc>div{position:relative;width:240px;height:200px;transform-style:preserve-3d}.dc i{position:absolute;display:none}
.dc-crystals i{display:block;width:44px;height:100px;top:50px;background:linear-gradient(135deg,#fff,var(--accent) 45%,#1118);clip-path:polygon(50% 0,100% 28%,78% 100%,22% 100%,0 28%);animation:dcf 4s ease-in-out infinite alternate}.dc-crystals i:nth-child(1){left:0}.dc-crystals i:nth-child(2){left:40px;top:10px;animation-delay:-1s}.dc-crystals i:nth-child(3){left:80px;height:150px;top:20px;animation-delay:-2s}.dc-crystals i:nth-child(4){left:130px;animation-delay:-3s}.dc-crystals i:nth-child(5){left:170px;top:20px;animation-delay:-1.5s}.dc-crystals i:nth-child(6){left:205px;animation-delay:-2.5s}@keyframes dcf{to{transform:translateY(-18px) rotate(6deg)}}
.dc-laptop>div{animation:dcw 6s ease-in-out infinite alternate}.dc-laptop i:nth-child(1){display:block;left:30px;top:20px;width:180px;height:115px;border:6px solid #52525b;border-radius:10px;background:linear-gradient(135deg,var(--accent),#111)}.dc-laptop i:nth-child(2){display:block;left:10px;top:136px;width:220px;height:14px;border-radius:0 0 14px 14px;background:#71717a}@keyframes dcw{from{transform:rotateY(-25deg)}to{transform:rotateY(25deg)}}
.dc-cube>div{width:120px;height:120px;animation:dcs 9s linear infinite}.dc-cube i{display:block;inset:0;border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 25%,transparent);transform:translateZ(60px)}.dc-cube i:nth-child(2){transform:rotateY(180deg) translateZ(60px)}.dc-cube i:nth-child(3){transform:rotateY(90deg) translateZ(60px)}.dc-cube i:nth-child(4){transform:rotateY(-90deg) translateZ(60px)}.dc-cube i:nth-child(5){transform:rotateX(90deg) translateZ(60px)}.dc-cube i:nth-child(6){transform:rotateX(-90deg) translateZ(60px)}@keyframes dcs{to{transform:rotateX(360deg) rotateY(360deg)}}
.dc-orbs i{display:block;width:70px;height:70px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fff,var(--accent) 55%,#000);animation:dcf 3s ease-in-out infinite alternate}.dc-orbs i:nth-child(2){left:90px;top:80px;width:100px;height:100px;animation-delay:-1s}.dc-orbs i:nth-child(3){left:180px;top:10px;width:50px;height:50px;animation-delay:-2s}@media (prefers-reduced-motion:reduce){.dc,.dc *{animation:none!important}}
`
export const vars = (p: Project) => {
  const d = isDark(p.theme.bg), [r, rb] = RAD[p.theme.radius] ?? RAD.soft
  const alt = p.site.features.includes('themeToggle') ? `:root[data-theme='alt'] {\n  --bg: ${d ? '#ffffff' : '#0b0b10'};\n  --text: ${d ? '#0f172a' : '#f4f4f5'};\n  --line: ${d ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.12)'};\n  --surface: ${d ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.05)'};\n}\n` : ''
  return `${DECOR}:root {\n  --accent: ${p.theme.accent};\n  --bg: ${p.theme.bg};\n  --text: ${p.theme.text};\n  --line: ${d ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)'};\n  --surface: ${d ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'};\n  --r: ${r};\n  --rb: ${rb};\n  --w: ${WID[p.theme.width] ?? WID.normal};\n  --py: ${DEN[p.theme.density] ?? DEN.normal};\n  --head: ${p.theme.head || 'inherit'};\n}\nhtml { scroll-behavior: smooth; }\nbody {\n  margin: 0;\n  background: var(--bg);\n  color: var(--text);\n  font-family: ${p.theme.font};\n}\nh1, h2, h3, h4 { font-family: var(--head); }\n${alt}`
}
export const googleHref = (p: Project) => {
  const fam = [p.theme.font, p.theme.head].map(v => fonts.find(f => f.value === v)?.g).filter((x, i, a): x is string => !!x && a.indexOf(x) === i)
  return fam.length ? `https://fonts.googleapis.com/css2?${fam.map(x => 'family=' + x).join('&')}&display=swap` : ''
}
export const assetFile = (a: Asset) => `${a.id}-${a.name}`
export const resolver = (p: Project, mode: 'preview' | 'export') => (v: string) => {
  if (!v.startsWith('asset:')) return v
  const a = p.assets.find(x => x.id === v.slice(6))
  return a ? (mode === 'preview' ? a.data : (p.site.routing === 'hash' ? './assets/' : '/assets/') + assetFile(a)) : ''
}
const sanitize = (h: string) => h.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/javascript:/gi, '')

// One markup source for preview and export. Section style options become a wrapper element.
export function blockMarkup(b: Block, res: (v: string) => string, mode: 'preview' | 'export' = 'export') {
  const props = Object.fromEntries(Object.entries(b.props).map(([k, v]) => [k, res(v)]))
  if (b.type === 'html' && mode === 'preview') props.code = sanitize(props.code ?? '')
  const m = components[b.type]?.markup(props) ?? ''
  const s = b.style, st: string[] = [], cls: string[] = []
  const px = (k: string, css: string) => { const v = num(s[k]); if (v !== '') st.push(`${css}:${v}px`) }
  px('h', 'min-height'); px('w', 'max-width'); px('mt', 'margin-top'); px('mb', 'margin-bottom')
  const pt = num(s.pt) || num(s.py), pb = num(s.pb) || num(s.py)
  if (pt !== '') st.push(`padding-top:${pt}px`)
  if (pb !== '') st.push(`padding-bottom:${pb}px`)
  if (num(s.h) !== '') cls.push('flex flex-col justify-center')
  if (num(s.w) !== '') st.push('margin-left:auto', 'margin-right:auto')
  if (hex(s.bg)) st.push(`background-color:${s.bg}`)
  if (hex(s.fg)) st.push(`color:${s.fg}`)
  const img = s.bgimg ? res(s.bgimg) : ''
  if (/^(data:image\/[\w+.-]+;base64,[\w+/=]+|https?:\/\/[^\s"'();<>]+|(?:\.)?\/assets\/[\w.-]+)$/.test(img)) {
    const o = Math.min(90, Number(num(s.overlay)) || 0), a = (o / 100).toFixed(2)
    st.push(`background-image:${o ? `linear-gradient(rgba(0,0,0,${a}),rgba(0,0,0,${a})),` : ''}url('${img}')`, 'background-size:cover', 'background-position:center')
  }
  if (num(s.radius) !== '') st.push(`border-radius:${num(s.radius)}px`, 'overflow:hidden')
  if (s.border === '1') st.push('border:1px solid var(--line)')
  if (num(s.opacity) !== '' && Number(s.opacity) < 100) st.push(`opacity:${(Number(s.opacity) / 100).toFixed(2)}`)
  if (['left', 'center', 'right'].includes(s.align)) cls.push('text-' + s.align)
  if (['sm', 'md', 'lg'].includes(s.shadow)) cls.push('shadow-' + s.shadow)
  if (s.hide === 'mobile') cls.push('max-md:hidden')
  if (s.hide === 'desktop') cls.push('md:hidden')
  const id = /^[a-z][\w-]{0,40}$/i.test(s.anchor ?? '') ? ` id="${s.anchor}"` : ''
  if (!cls.length && !st.length && !id) return m
  return `<div${id}${cls.length ? ` class="${cls.join(' ')}"` : ''}${st.length ? ` style="${st.join(';')}"` : ''}>${m}</div>`
}

// HTML markup -> JSX (class, style objects; editor-only data attributes removed)
export function toJsx(html: string, hash = false) {
  const h = hash ? html.replace(/ href="\/(?!\/)/g, ' href="#/') : html
  return h.replace(/ (?:data-f|data-el)="[^"]*"/g, '').replace(/ class=/g, ' className=').replace(/ style="([^"]*)"/g, (_m, css: string) => {
    const props = css.split(';').filter(x => x.trim()).map(d => { const i = d.indexOf(':'); return `${d.slice(0, i).trim().replace(/-([a-z])/g, (_x, c: string) => c.toUpperCase())}: ${JSON.stringify(d.slice(i + 1).trim())}` })
    return ` style={{ ${props.join(', ')} }}`
  })
}

export function formsConfig(p: Project, origin = '', target: 'export' | 'preview' = 'preview') {
  const f = p.site.forms, v = f.endpoint.trim(), backend = p.site.backend.mode === 'node'
  let provider = f.provider
  if (provider === 'none' && backend) provider = 'backend'
  if (provider === 'backend' && target === 'preview') provider = 'platform'   // hosted copies deliver to the builder's inbox
  const endpoint = provider === 'backend' ? (backend ? '/api/forms' : '') : provider === 'formspree' ? (v ? `https://formspree.io/f/${v.replace(/^.*\//, '')}` : '') : provider === 'web3forms' ? 'https://api.web3forms.com/submit' : provider === 'platform' ? (origin ? `${origin}/api/forms/${p.id}` : '') : provider === 'webhook' || provider === 'mailto' ? v : ''
  return { provider, endpoint, key: f.key.trim(), success: f.success, error: f.error }
}

export function resolveDeps(p: Project) {
  const deps: Record<string, string> = { react: '^18.3.1', 'react-dom': '^18.3.1' }
  if (p.pages.some(g => g.blocks.some(animOf))) deps['framer-motion'] = '^11.2.0'
  return deps
}
export const uniquePages = (p: Project) => p.pages.filter((g, i) => p.pages.findIndex(x => x.path === g.path) === i)

// Code Generator: a complete Vite + React + TypeScript + Tailwind project
const USE_FORM = `import { useState, type FormEvent } from 'react'
import { forms } from '../data/forms'

type Status = { state: 'idle' | 'sending' | 'done' | 'error'; message: string }
type Result = { ok: boolean; message: string }

export async function sendForm(name: string, data: Record<string, string>): Promise<Result> {
  if (data._gotcha) return { ok: true, message: '' }
  if (forms.provider === 'mailto') {
    const body = Object.entries(data).map(([key, value]) => key + ': ' + value).join('\\n')
    window.location.href = 'mailto:' + forms.endpoint + '?subject=' + encodeURIComponent('Message from the website') + '&body=' + encodeURIComponent(body)
    return { ok: true, message: '' }
  }
  if (!forms.endpoint) return { ok: false, message: 'This form is not connected yet.' }
  try {
    const payload = { ...data, form: name, ...(forms.provider === 'web3forms' ? { access_key: forms.key } : {}) }
    const url = forms.provider === 'backend' ? forms.endpoint + '/' + encodeURIComponent(name) : forms.endpoint
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
    if (!response.ok) throw new Error(String(response.status))
    return { ok: true, message: forms.success }
  } catch {
    return { ok: false, message: forms.error }
  }
}

export function useForm(name: string) {
  const [status, setStatus] = useState<Status>({ state: 'idle', message: '' })

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>
    setStatus({ state: 'sending', message: 'Sending…' })
    const result = await sendForm(name, data)
    if (result.ok) form.reset()
    setStatus({ state: result.ok ? 'done' : 'error', message: result.message })
  }

  return { onSubmit, status }
}
`
const CART_LIB = `import { useSyncExternalStore } from 'react'

export type CartItem = { id: string; title: string; price: number; image: string; qty: number }
type Snapshot = { items: CartItem[]; open: boolean; count: number; total: number }

const KEY = 'cart'
const read = (): CartItem[] => {
  if (typeof localStorage === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}
const build = (items: CartItem[], open: boolean): Snapshot => ({
  items,
  open,
  count: items.reduce((n, item) => n + item.qty, 0),
  total: items.reduce((n, item) => n + item.qty * item.price, 0),
})

const listeners = new Set<() => void>()
let snapshot = build(read(), false)
const EMPTY = build([], false)

function update(items: CartItem[], open = snapshot.open) {
  snapshot = build(items, open)
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    /* storage is not available */
  }
  listeners.forEach(listener => listener())
}

export const addToCart = (item: Omit<CartItem, 'qty'>) => {
  const found = snapshot.items.find(i => i.id === item.id)
  update(found ? snapshot.items.map(i => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i)) : [...snapshot.items, { ...item, qty: 1 }], true)
}
export const setQty = (id: string, qty: number) =>
  update(qty <= 0 ? snapshot.items.filter(i => i.id !== id) : snapshot.items.map(i => (i.id === id ? { ...i, qty: Math.min(qty, 99) } : i)))
export const removeFromCart = (id: string) => setQty(id, 0)
export const clearCart = () => update([], false)
export const openCart = () => update(snapshot.items, true)
export const closeCart = () => update(snapshot.items, false)

export function useCart() {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => snapshot,
    () => EMPTY,
  )
}
`
const CART_UI = `import { useEffect, useState, type FormEvent } from 'react'
import { shop } from '../../data/shop'
import { clearCart, closeCart, openCart, removeFromCart, setQty, useCart } from '../../lib/cart'
import { sendForm } from '../../lib/useForm'

const money = (n: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: shop.currency.toUpperCase() }).format(n)
const field = 'w-full rounded-[var(--rb)] border border-[color:var(--line)] bg-[var(--surface)] p-3'

export default function Cart() {
  const { items, open, count, total } = useCart()
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('paid')) {
      clearCart()
      setNotice({ ok: true, message: shop.thanks })
      openCart()
    }
  }, [])

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>
    if (data.table === '') data.table = new URLSearchParams(window.location.search).get('table') ?? ''
    setBusy(true)
    setNotice(null)
    if (shop.mode === 'stripe' || shop.backend) {
      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: items.map(item => ({ id: item.id, qty: item.qty })), customer: data }),
        })
        const result = (await response.json()) as { url?: string }
        if (!response.ok) throw new Error('checkout failed')
        if (result.url) {
          window.location.href = result.url
          return
        }
        clearCart()
        setNotice({ ok: true, message: shop.thanks })
      } catch {
        setNotice({ ok: false, message: shop.mode === 'stripe' ? 'Online payment is not available right now. Please try again later.' : 'Something went wrong. Please try again.' })
      }
    } else {
      const order = items.map(item => item.qty + ' x ' + item.title + ' (' + money(item.price) + ')').join('\\n')
      const result = await sendForm('order', { ...data, order, total: money(total) })
      if (result.ok) {
        clearCart()
        setNotice({ ok: true, message: shop.thanks })
      } else {
        setNotice({ ok: false, message: result.message })
      }
    }
    setBusy(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={openCart}
        aria-label={'Open cart, ' + count + (count === 1 ? ' item' : ' items')}
        className="fixed bottom-20 right-5 z-40 flex h-12 items-center rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-white shadow-lg"
      >
        Cart{count > 0 ? ' (' + count + ')' : ''}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={closeCart}>
          <aside
            role="dialog"
            aria-label="Your cart"
            onClick={event => event.stopPropagation()}
            className="h-full w-full max-w-md overflow-auto border-l border-[color:var(--line)] bg-[var(--bg)] p-6 text-[color:var(--text)]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Your cart</h2>
              <button type="button" onClick={closeCart} aria-label="Close cart">✕</button>
            </div>
            {notice ? <p className={notice.ok ? 'mt-3 text-sm text-green-500' : 'mt-3 text-sm text-red-500'}>{notice.message}</p> : null}
            {items.length === 0 ? (
              <p className="mt-6 opacity-70">Your cart is empty.</p>
            ) : (
              <>
                <ul className="mt-6 grid gap-4">
                  {items.map(item => (
                    <li key={item.id} className="flex items-center gap-3">
                      {item.image ? <img src={item.image} alt="" className="h-14 w-14 rounded object-cover" /> : null}
                      <div className="flex-1">
                        <div className="font-medium">{item.title}</div>
                        <div className="text-sm opacity-70">{money(item.price)}</div>
                      </div>
                      <input
                        type="number"
                        min={1}
                        aria-label={'Quantity of ' + item.title}
                        value={item.qty}
                        onChange={event => setQty(item.id, Number(event.target.value))}
                        className="w-16 rounded border border-[color:var(--line)] bg-transparent p-1"
                      />
                      <button type="button" onClick={() => removeFromCart(item.id)} aria-label={'Remove ' + item.title}>✕</button>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-lg font-semibold">Total: {money(total)}</p>
                <form onSubmit={checkout} className="mt-4 grid gap-3">
                  {shop.mode === 'stripe' ? null : (
                    <>
                      <input name="name" required placeholder="Your name" aria-label="Name" className={field} />
                      <input name="email" type="email" required placeholder="Email" aria-label="Email" className={field} />
                      <textarea name="notes" placeholder="Address or notes" aria-label="Notes" className={field + ' h-20'} />
                    </>
                  )}
                  <button type="submit" disabled={busy} className="rounded-[var(--rb)] bg-[var(--accent)] px-6 py-3 font-medium text-white">
                    {shop.mode === 'stripe' ? 'Pay with card' : 'Place order'}
                  </button>
                </form>
              </>
            )}
          </aside>
        </div>
      ) : null}
    </>
  )
}
`
const ENTRY_SERVER = `import { renderToString } from 'react-dom/server'
import App from './App'
import { site } from './data/site'

export const pages = site.pages.map(page => ({
  path: page.path,
  lang: page.lang || site.lang,
  title: (page.title || page.name) + ' | ' + site.name,
  description: page.description || site.description,
}))

export const render = (path: string) => renderToString(<App path={path} />)
`
const PRERENDER = `// Renders every page to static HTML after the build, so search engines and link previews see real content.
// The browser then hydrates the same HTML with React.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pages, render } from '../dist-server/entry-server.js'

const template = readFileSync('dist/index.html', 'utf8')
const esc = text => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

for (const page of pages) {
  const html = template
    .replace('<div id="root"></div>', () => '<div id="root">' + render(page.path) + '</div>')
    .replace(/<html lang="[^"]*"/, () => '<html lang="' + esc(page.lang) + '"')
    .replace(/<title>[^<]*<\\/title>/, () => '<title>' + esc(page.title) + '</title>')
    .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + esc(page.description))
  const dir = page.path === '/' ? 'dist' : 'dist' + page.path
  mkdirSync(dir, { recursive: true })
  writeFileSync(dir + '/index.html', html)
}
writeFileSync('dist/404.html', template)
console.log('Prerendered ' + pages.length + ' pages')
`
const stripeCore = (catalog: { id: string; title: string; price: number }[], currency: string) => [
  '// Creates a Stripe Checkout session. Prices come from this catalog, never from the browser.',
  'const catalog = ' + JSON.stringify(catalog, null, 2),
  'const currency = ' + JSON.stringify(currency),
  '',
  'async function createSession(items, origin, secret) {',
  "  if (!secret) return { status: 500, body: { error: 'STRIPE_SECRET_KEY is not set' } }",
  "  const params = new URLSearchParams({ mode: 'payment', success_url: origin + '/?paid=1', cancel_url: origin + '/' })",
  '  let n = 0',
  '  for (const item of Array.isArray(items) ? items : []) {',
  '    const product = catalog.find(entry => entry.id === item.id)',
  '    const qty = Math.min(Math.max(parseInt(item.qty, 10) || 0, 0), 99)',
  '    if (!product || !qty) continue',
  "    params.set('line_items[' + n + '][quantity]', String(qty))",
  "    params.set('line_items[' + n + '][price_data][currency]', currency)",
  "    params.set('line_items[' + n + '][price_data][unit_amount]', String(Math.round(product.price * 100)))",
  "    params.set('line_items[' + n + '][price_data][product_data][name]', product.title)",
  '    n++',
  '  }',
  "  if (!n) return { status: 400, body: { error: 'Your cart is empty' } }",
  "  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {",
  "    method: 'POST',",
  "    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/x-www-form-urlencoded' },",
  '    body: params,',
  '  })',
  '  const data = await response.json()',
  "  return response.ok ? { status: 200, body: { url: data.url } } : { status: 502, body: { error: 'Payment provider error' } }",
  '}',
  '',
].join('\n')
const ROUTE_CLEAN = `import { useEffect, useState } from 'react'

const read = () => typeof location === 'undefined' ? '/' : location.pathname.replace(/\\/+$/, '') || '/'
const listeners = new Set<() => void>()

export function navigate(to: string) {
  history.pushState({}, '', to)
  window.scrollTo(0, 0)
  listeners.forEach(listener => listener())
}

// Clean URLs (/about) without a router library: internal links use pushState
export function useRoute(initial?: string) {
  const [path, setPath] = useState(() => initial ?? read())
  useEffect(() => {
    const update = () => setPath(read())
    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest('a')
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || link.target === '_blank') return
      const href = link.getAttribute('href')
      if (!href || !href.startsWith('/') || href.startsWith('//')) return
      event.preventDefault()
      navigate(href)
    }
    listeners.add(update)
    window.addEventListener('popstate', update)
    document.addEventListener('click', onClick)
    return () => {
      listeners.delete(update)
      window.removeEventListener('popstate', update)
      document.removeEventListener('click', onClick)
    }
  }, [])
  return path
}
`
const ROUTE_HASH = `import { useEffect, useState } from 'react'

const read = () => typeof location === 'undefined' ? '/' : location.hash.slice(1).split('?')[0].replace(/\\/+$/, '') || '/'

// Hash routing (#/about) works on any static host and in any folder
export function useRoute(initial?: string) {
  const [path, setPath] = useState(() => initial ?? read())
  useEffect(() => {
    const onHash = () => { setPath(read()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return path
}
`
const A11Y = `
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
`
const WF_CI = ['name: CI', 'on: [push, pull_request]', 'jobs:', '  check:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - uses: actions/setup-node@v4', '        with:', '          node-version: 20', '      - run: npm install', '      - run: npm run lint', '      - run: npm test', '      - run: npm run build', ''].join('\n')
const WF_PAGES = ['name: Deploy to GitHub Pages', 'on:', '  push:', '    branches: [main]', 'permissions:', '  contents: read', '  pages: write', '  id-token: write', 'jobs:', '  deploy:', '    runs-on: ubuntu-latest', '    environment:', '      name: github-pages', '      url: $' + '{{ steps.deployment.outputs.page_url }}', '    steps:', '      - uses: actions/checkout@v4', '      - uses: actions/setup-node@v4', '        with:', '          node-version: 20', '      - run: npm install', '      - run: npm run build', '      - uses: actions/upload-pages-artifact@v3', '        with:', '          path: dist', '      - id: deployment', '        uses: actions/deploy-pages@v4', ''].join('\n')

export function generateFiles(project: Project, origin = typeof location !== 'undefined' ? location.origin : ''): Record<string, string> {
  const p = resolveShared(project), res = resolver(p, 'export'), pages = uniquePages(p), f: Record<string, string> = {}
  const hash = p.site.routing === 'hash', backend = p.site.backend.mode === 'node', ft = p.site.features, all = pages.flatMap(g => g.blocks)
  const desc = p.site.description || all.find(b => b.type === 'hero')?.props.subtitle || p.name
  const compile = (b: Block, lazy: boolean) => {
    let jsx = b.type === 'html'
      ? toJsx(blockMarkup({ ...b, props: { ...b.props, code: '__RAW__' } }, res), hash).replace('data-raw>__RAW__</div>', `dangerouslySetInnerHTML={{ __html: ${JSON.stringify(b.props.code ?? '')} }} />`)
      : toJsx(blockMarkup(b, res), hash)
    if (lazy) jsx = jsx.replace(/<img /g, '<img loading="lazy" decoding="async" ')
    jsx = jsx.replace(/<button type="button" data-add="([^"]*)" data-title="([^"]*)" data-price="([^"]*)" data-image="([^"]*)"/g, (_m, id: string, title: string, price: string, image: string) => {
      const d = (v: string) => JSON.stringify(v.replace(/&#(\d+);/g, (_x, n: string) => String.fromCharCode(Number(n))))
      return `<button type="button" onClick={() => addToCart({ id: ${d(id)}, title: ${d(title)}, price: ${Number(price) || 0}, image: ${d(image)} })}`
    })
    const cart = jsx.includes('addToCart(')
    const form = jsx.match(/data-form="([^"]*)"/)?.[1] ?? ''
    if (form) jsx = jsx.replace(/<form data-form="[^"]*"/, '<form onSubmit={onSubmit}').replace(/<button type="submit"/g, '<button type="submit" disabled={status.state === \'sending\'}').replace('<p data-status></p>', "{status.message ? <p role=\"status\" className={status.state === 'error' ? 'mt-2 text-sm text-red-500' : 'mt-2 text-sm text-green-500'}>{status.message}</p> : null}")
    return { jsx, form, cart }
  }
  const byJsx = new Map<string, string>(), nameOf = new Map<string, string>()
  for (const g of pages) g.blocks.forEach((b, i) => {
    const c = compile(b, i >= 2), key = c.jsx + '|' + c.form; let n = byJsx.get(key)
    if (!n) { n = compName(b); byJsx.set(key, n); f[`src/components/${n}.tsx`] = `${c.form ? "import { useForm } from '../lib/useForm'\n" : ''}${c.cart ? "import { addToCart } from '../lib/cart'\n" : ''}${c.form || c.cart ? '\n' : ''}export default function ${n}() {\n${c.form ? `  const { onSubmit, status } = useForm('${c.form}')\n` : ''}  return (\n    ${c.jsx}\n  )\n}\n` }
    nameOf.set(b.id, n)
  })
  const used = new Set<string>()
  const files = pages.map(g => {
    let base = g.name.replace(/[^a-zA-Z0-9]+/g, ' ').split(' ').filter(Boolean).map(pascal).join('') || 'Page'
    if (/^\d/.test(base)) base = 'Page' + base
    let n = base, i = 2; while (used.has(n)) n = base + i++
    used.add(n); return { g, file: n, fn: n + 'Page' }
  })
  files.forEach(({ g, file, fn }) => {
    const wrap = (b: Block) => { const a = animOf(b), c = nameOf.get(b.id)!; return a ? `      <motion.div ${ANIM[a]} viewport={{ once: true }} transition={{ duration: ${sec(b.style.dur)} }}>\n        <${c} />\n      </motion.div>` : `      <${c} />` }
    const imports = [...new Set(g.blocks.map(b => nameOf.get(b.id)!))].map(c => `import ${c} from '../components/${c}'`)
    f[`src/pages/${file}.tsx`] = `${g.blocks.some(animOf) ? "import { motion } from 'framer-motion'\n" : ''}${imports.join('\n')}\n\nexport default function ${fn}() {\n  return (\n    <main id="main" tabIndex={-1} className="outline-none">\n${g.blocks.map(wrap).join('\n')}\n    </main>\n  )\n}\n`
  })
  const nf = p.site
  f['src/pages/NotFound.tsx'] = `import { site } from '../data/site'\n\nexport default function NotFound() {\n  return (\n    <main id="main" tabIndex={-1} className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-6 outline-none">\n      <h1 className="text-5xl font-bold">404</h1>\n      <h2 className="text-xl font-semibold">{${JSON.stringify(nf.notFoundTitle)}}</h2>\n      <p className="opacity-70">{${JSON.stringify(nf.notFoundText)}}</p>\n      <div className="flex flex-wrap justify-center gap-4">\n        {site.pages.map(page => (\n          <a key={page.path} href={${hash ? "'#' + page.path" : 'page.path'}} className="text-[color:var(--accent)] underline">{page.name}</a>\n        ))}\n      </div>\n    </main>\n  )\n}\n`
  f['src/data/site.ts'] = `export const site = ${JSON.stringify({ name: p.name, description: desc, lang: p.site.lang, pages: pages.map(g => ({ name: g.name, path: g.path, lang: g.lang, title: g.title, description: g.description })) }, null, 2)}\n`
  f['src/data/forms.ts'] = `// Where forms are sent. Change it here or in the builder's Site settings > Forms.\nexport const forms = ${JSON.stringify(formsConfig(p, origin, 'export'), null, 2)}\n`
  f['src/lib/useForm.ts'] = USE_FORM
  f['src/lib/useRoute.ts'] = hash ? ROUTE_HASH : ROUTE_CLEAN
  const shopMode = p.site.shop.mode === 'stripe' ? 'stripe' : 'form'
  const catalog: { id: string; title: string; price: number }[] = []
  const addCatalog = (id: string, title: string, price: string) => { if (money(price) && !catalog.some(x => x.id === id)) catalog.push({ id, title, price: Number(price) }) }
  for (const b of all) {
    if (b.type === 'products') items(b.props.items).forEach((i, n) => addCatalog(i.id || slug(i.title || 'item') + n, i.title, i.price))
    if (b.type === 'detail') addCatalog(slug(b.props.title || 'item'), b.props.title, b.props.cartPrice)
  }
  const shopOn = all.some(b => b.type === 'products' || (b.type === 'detail' && money(b.props.cartPrice)))
  if (shopOn) {
    f['src/data/shop.ts'] = `export const shop = ${JSON.stringify({ mode: shopMode, backend, currency: p.site.shop.currency.toLowerCase(), thanks: p.site.shop.thanks }, null, 2)}\n`
    f['src/lib/cart.ts'] = CART_LIB
    f['src/components/ui/Cart.tsx'] = CART_UI
    const cartPage = pages.find(g => g.blocks.some(b => b.type === 'products' || (b.type === 'detail' && money(b.props.cartPrice))))!
    f['src/Shop.test.tsx'] = `import { render, fireEvent } from '@testing-library/react'\nimport { describe, expect, it } from 'vitest'\nimport App from './App'\n\ndescribe('shop', () => {\n  it('adds a product to the cart and shows the total', () => {\n    ${hash ? `window.location.hash = '${cartPage.path}'` : `window.history.pushState({}, '', '${cartPage.path}')`}\n    const { container } = render(<App />)\n    const add = Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'Add to cart')\n    expect(add).toBeDefined()\n    fireEvent.click(add!)\n    expect(container.textContent).toContain('Your cart')\n    expect(container.textContent).toContain('Total:')\n  })\n})\n`
    if (shopMode === 'stripe' && !backend) {
      f['netlify/functions/checkout.mjs'] = stripeCore(catalog, p.site.shop.currency.toLowerCase()) + "\nexport default async request => {\n  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })\n  const body = await request.json().catch(() => ({}))\n  const result = await createSession(body.items, new URL(request.url).origin, process.env.STRIPE_SECRET_KEY)\n  return Response.json(result.body, { status: result.status })\n}\n"
      f['api/checkout.js'] = stripeCore(catalog, p.site.shop.currency.toLowerCase()) + "\nexport default async function handler(request, response) {\n  if (request.method !== 'POST') return response.status(405).end()\n  const origin = (request.headers['x-forwarded-proto'] || 'https') + '://' + request.headers.host\n  const result = await createSession(request.body?.items, origin, process.env.STRIPE_SECRET_KEY)\n  return response.status(result.status).json(result.body)\n}\n"
    }
  }
  if (!hash) { f['src/entry-server.tsx'] = ENTRY_SERVER; f['scripts/prerender.mjs'] = PRERENDER }
  const extras = [['themeToggle', 'ThemeToggle', "import { useEffect, useState } from 'react'\n\nexport default function ThemeToggle() {\n  const [alt, setAlt] = useState(false)\n  useEffect(() => setAlt(localStorage.getItem('theme') === 'alt'), [])\n  useEffect(() => {\n    document.documentElement.dataset.theme = alt ? 'alt' : ''\n    localStorage.setItem('theme', alt ? 'alt' : 'default')\n  }, [alt])\n  return (\n    <button type=\"button\" onClick={() => setAlt(!alt)} aria-label=\"Toggle light and dark theme\" className=\"fixed bottom-5 left-5 z-40 h-11 w-11 rounded-full border border-[color:var(--line)] bg-[var(--bg)] text-lg shadow-lg\">\n      {alt ? '☀' : '☾'}\n    </button>\n  )\n}\n"],
    ['cookie', 'CookieBanner', `import { useEffect, useState } from 'react'\n\nexport default function CookieBanner() {\n  const [open, setOpen] = useState(false)\n  useEffect(() => setOpen(localStorage.getItem('cookies') !== 'ok'), [])\n  if (!open) return null\n  return (\n    <div role="dialog" aria-label="Cookie notice" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl items-center justify-between gap-4 rounded-[var(--r)] border border-[color:var(--line)] bg-[var(--bg)] p-4 text-sm shadow-xl">\n      <p>{${JSON.stringify(nf.cookieText)}}</p>\n      <button type="button" className="rounded-[var(--rb)] bg-[var(--accent)] px-4 py-2 font-medium text-white" onClick={() => { localStorage.setItem('cookies', 'ok'); setOpen(false) }}>OK</button>\n    </div>\n  )\n}\n`],
    ['toTop', 'BackToTop', "import { useEffect, useState } from 'react'\n\nexport default function BackToTop() {\n  const [show, setShow] = useState(false)\n  useEffect(() => {\n    const onScroll = () => setShow(window.scrollY > 400)\n    onScroll()\n    window.addEventListener('scroll', onScroll, { passive: true })\n    return () => window.removeEventListener('scroll', onScroll)\n  }, [])\n  if (!show) return null\n  return (\n    <button type=\"button\" aria-label=\"Back to top\" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className=\"fixed bottom-5 right-5 z-40 h-11 w-11 rounded-full bg-[var(--accent)] text-white shadow-lg\">\n      ↑\n    </button>\n  )\n}\n"]].filter(x => ft.includes(x[0]))
  for (const [, n, code] of extras) f[`src/components/ui/${n}.tsx`] = code
  const anim = pages.some(g => g.blocks.some(animOf))
  f['src/App.tsx'] = `import { useEffect } from 'react'\n${anim ? "import { MotionConfig } from 'framer-motion'\n" : ''}${extras.map(x => `import ${x[1]} from './components/ui/${x[1]}'\n`).join('')}${shopOn ? "import Cart from './components/ui/Cart'\n" : ''}import { site } from './data/site'\nimport { useRoute } from './lib/useRoute'\nimport NotFound from './pages/NotFound'\n${files.map(x => `import ${x.fn} from './pages/${x.file}'`).join('\n')}\n\nconst routes: Record<string, () => JSX.Element> = {\n${files.map(x => `  '${x.g.path}': ${x.fn},`).join('\n')}\n}\n\nexport default function App({ path: ssrPath }: { path?: string }) {\n  const path = useRoute(ssrPath)\n  const Page = routes[path] ?? NotFound\n  useEffect(() => {\n    const current = site.pages.find(page => page.path === path)\n    document.documentElement.lang = current?.lang || site.lang\n    document.title = current ? \`\${current.title || current.name} | \${site.name}\` : \`Not found | \${site.name}\`\n    document.querySelector('meta[name="description"]')?.setAttribute('content', current?.description || site.description)\n  }, [path])\n  return (\n    ${anim ? '<MotionConfig reducedMotion="user">' : '<>'}\n      <a\n        href="#main"\n        onClick={event => { event.preventDefault(); document.getElementById('main')?.focus() }}\n        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-white"\n      >\n        Skip to content\n      </a>\n      <Page />\n${shopOn ? '      <Cart />\n' : ''}${extras.map(x => `      <${x[1]} />\n`).join('')}    ${anim ? '</MotionConfig>' : '</>'}\n  )\n}\n`
  f['src/main.tsx'] = `import React from 'react'\nimport { createRoot } from 'react-dom/client'\nimport App from './App'\nimport './index.css'\nimport './custom.css'\n\ncreateRoot(document.getElementById('root')!).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>\n)\n`
  if (!hash) f['src/main.tsx'] = `import React from 'react'\nimport { createRoot, hydrateRoot } from 'react-dom/client'\nimport App from './App'\nimport './index.css'\nimport './custom.css'\n\nconst root = document.getElementById('root')!\nconst app = (\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>\n)\n\n// The build prerenders every page, so the browser hydrates real HTML\nif (root.hasChildNodes()) hydrateRoot(root, app)\nelse createRoot(root).render(app)\n`
  f['src/custom.css'] = p.site.css.trim() ? p.site.css + '\n' : '/* Your own CSS goes here. */\n'
  f['src/vite-env.d.ts'] = '/// <reference types="vite/client" />\n'
  f['src/index.css'] = `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\n${vars(p)}${A11Y}`
  f['src/setupTests.ts'] = "// jsdom has no IntersectionObserver or scrollTo; the site and Framer Motion use them\nclass FakeObserver {\n  observe() {}\n  unobserve() {}\n  disconnect() {}\n}\nglobalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver\nif (typeof window !== 'undefined') window.scrollTo = () => {}\n"
  f['src/App.test.tsx'] = `import { render } from '@testing-library/react'\nimport { describe, expect, it } from 'vitest'\nimport App from './App'\nimport { site } from './data/site'\n\ndescribe('site', () => {\n  for (const page of site.pages) {\n    it(\`renders \${page.path}\`, () => {\n      ${hash ? 'window.location.hash = page.path' : "window.history.pushState({}, '', page.path)"}\n      const { container, unmount } = render(<App />)\n      expect(container.querySelector('main')).not.toBeNull()\n      unmount()\n    })\n  }\n\n  it('shows the 404 page for unknown paths', () => {\n    ${hash ? "window.location.hash = '/does-not-exist'" : "window.history.pushState({}, '', '/does-not-exist')"}\n    const { container, unmount } = render(<App />)\n    expect(container.textContent).toContain('404')\n    unmount()\n  })\n})\n`
  f['public/favicon.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${p.theme.accent}"/></svg>\n`
  let robots = 'User-agent: *\nAllow: /\n'
  const base = p.site.url.trim().replace(/\/+$/, '')
  if (!hash && /^https?:\/\/[^\s<>&"]+$/.test(base)) {
    f['public/sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(g => `  <url><loc>${base}${g.path}</loc></url>`).join('\n')}\n</urlset>\n`
    robots += `\nSitemap: ${base}/sitemap.xml\n`
  }
  f['public/robots.txt'] = robots
  const gf = googleHref(p), og = res(p.site.ogImage), ga = /^G-[A-Z0-9]{4,}$/.test(p.site.analytics) ? p.site.analytics : '', rel = hash ? './' : '/'
  f['index.html'] = `<!doctype html>\n<html lang="${e(p.site.lang || 'en')}">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <meta name="description" content="${e(desc)}" />\n    <meta property="og:title" content="${e(p.name)}" />\n    <meta property="og:description" content="${e(desc)}" />\n    <meta property="og:type" content="website" />\n${/^https?:\/\//.test(og) ? `    <meta property="og:image" content="${e(og)}" />\n` : ''}    <meta name="theme-color" content="${p.theme.bg}" />\n    <link rel="icon" type="image/svg+xml" href="${rel}favicon.svg" />\n${gf ? `    <link rel="preconnect" href="https://fonts.googleapis.com" />\n    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n    <link rel="stylesheet" href="${gf}" />\n` : ''}    <title>${e(p.name)}</title>\n${ga ? `    <script async src="https://www.googletagmanager.com/gtag/js?id=${ga}"></script>\n    <script>window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments)}gtag('js', new Date());gtag('config', '${ga}');</script>\n` : ''}${p.site.headHtml.trim() ? '    ' + p.site.headHtml.trim() + '\n' : ''}  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`
  if (backend) f['index.html'] = f['index.html']!.replace('</body>', '  <script defer src="/api/widgets.js"></script>\n  </body>')
  if (backend && p.pages.some(g => g.blocks.some(b => b.type === 'data'))) f['index.html'] = f['index.html']!.replace('</body>', '  <script defer src="/api/data.js"></script>\n  </body>')
  f['package.json'] = JSON.stringify({
    name: slug(p.name), private: true, type: 'module', version: '1.0.0',
    scripts: { dev: 'vite', build: hash ? 'tsc --noEmit && vite build' : 'tsc --noEmit && vite build && vite build --ssr src/entry-server.tsx --outDir dist-server && node scripts/prerender.mjs', preview: 'vite preview', lint: 'eslint .', test: 'vitest run', format: 'prettier --write .' },
    dependencies: resolveDeps(p),
    devDependencies: { '@eslint/js': '^9.9.0', globals: '^15.9.0', '@testing-library/dom': '^10.4.0', '@testing-library/react': '^16.0.0', '@types/react': '^18.3.3', '@types/react-dom': '^18.3.0', '@vitejs/plugin-react': '^4.3.1', autoprefixer: '^10.4.19', eslint: '^9.9.0', 'eslint-plugin-react-hooks': '^5.1.0', jsdom: '^25.0.0', postcss: '^8.4.38', prettier: '^3.3.0', tailwindcss: '^3.4.4', typescript: '^5.4.5', 'typescript-eslint': '^8.2.0', vite: '^5.3.1', vitest: '^2.0.5' },
  }, null, 2) + '\n'
  f['vite.config.ts'] = `import react from '@vitejs/plugin-react'\nimport { defineConfig } from 'vitest/config'\n\n${hash ? "// base './' lets the built site work from any folder or static host" : '// Clean URLs need the site to live at the root of its domain (base "/")'}\nexport default defineConfig({\n  base: '${hash ? './' : '/'}',\n  plugins: [react()],\n  test: { environment: 'jsdom', setupFiles: './src/setupTests.ts' },\n})\n`
  f['eslint.config.js'] = "import js from '@eslint/js'\nimport globals from 'globals'\nimport reactHooks from 'eslint-plugin-react-hooks'\nimport tseslint from 'typescript-eslint'\n\nexport default tseslint.config(\n  { ignores: ['dist', 'dist-server'] },\n  js.configs.recommended,\n  ...tseslint.configs.recommended,\n  { files: ['api/**/*.js', 'netlify/**/*.mjs', 'scripts/**/*.mjs', 'server/**/*.js'], languageOptions: { globals: globals.node } },\n  { plugins: { 'react-hooks': reactHooks }, rules: reactHooks.configs.recommended.rules },\n)\n"
  if (backend) {
    Object.assign(f, backendFiles(p, { catalog, shopMode, routing: p.site.routing, slug: slug(p.name) }))
    const pkg = JSON.parse(f['package.json'])
    pkg.dependencies.express = '^4.19.2'
    pkg.optionalDependencies = { 'better-sqlite3': '^13.0.0' }
    pkg.devDependencies.concurrently = '^8.2.2'
    Object.assign(pkg.scripts, { start: 'node server/index.js', server: 'node server/index.js', 'dev:full': 'concurrently -k -n api,web "npm:server" "npm:dev"' })
    f['package.json'] = JSON.stringify(pkg, null, 2) + '\n'
    f['vite.config.ts'] = f['vite.config.ts'].replace('plugins: [react()],', "plugins: [react()],\n  server: { proxy: { '/api': 'http://localhost:3000' } },")
  }
  f['tailwind.config.js'] = `/** @type {import('tailwindcss').Config} */\nexport default {\n  content: ['./index.html', './src/**/*.{ts,tsx}'],\n  theme: { extend: {} },\n  plugins: [],\n}\n`
  f['postcss.config.js'] = `export default { plugins: { tailwindcss: {}, autoprefixer: {} } }\n`
  f['tsconfig.json'] = JSON.stringify({ compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['src', 'vite.config.ts'] }, null, 2) + '\n'
  f['.gitignore'] = 'node_modules\ndist\ndist-server\ndata\n.env\n.DS_Store\n'
  f['.env.example'] = backend ? BACKEND_ENV : '# Add environment variables here (they must start with VITE_ to reach the browser)\n# VITE_API_URL=\n' + (shopMode === 'stripe' && shopOn ? '\n# Stripe Checkout: set this in the Netlify / Vercel settings, never in the browser\n# STRIPE_SECRET_KEY=sk_live_...\n' : '')
  f['.prettierrc'] = JSON.stringify({ semi: false, singleQuote: true, printWidth: 100 }, null, 2) + '\n'
  f['.prettierignore'] = 'dist\ndist-server\nnode_modules\n'
  f['.editorconfig'] = 'root = true\n\n[*]\nindent_style = space\nindent_size = 2\nend_of_line = lf\ninsert_final_newline = true\n'
  f['.github/workflows/ci.yml'] = WF_CI
  if (!backend) f['.github/workflows/pages.yml'] = WF_PAGES
  if (!hash && !backend) {
    f['netlify.toml'] = '[build]\n  command = "npm run build"\n  publish = "dist"\n' + (shopMode === 'stripe' && shopOn ? '\n[[redirects]]\n  from = "/api/checkout"\n  to = "/.netlify/functions/checkout"\n  status = 200\n' : '') + '\n[[redirects]]\n  from = "/*"\n  to = "/index.html"\n  status = 200\n'
    f['vercel.json'] = JSON.stringify({ rewrites: [{ source: '/((?!api/).*)', destination: '/index.html' }] }, null, 2) + '\n'
  }
  f['README.md'] = `# ${p.name}\n\nGenerated with Visual Website Builder: React + TypeScript + Tailwind CSS + Vite.\n\n## Run\n\n    npm install\n    npm run dev      # development server\n    npm run build    # type-check and build into dist/\n    npm run preview  # serve the production build\n    npm run lint     # ESLint\n    npm test         # Vitest: every page renders\n    npm run format   # Prettier\n\n## Structure\n\n    src/pages        one file per page (${pages.map(g => g.path).join(', ')})\n    src/components   sections used by the pages (shared ones are reused)\n    src/data         site.ts (name, pages) and forms.ts (where forms are sent)\n    src/lib          router hook and form hook\n    src/index.css    Tailwind and the theme (CSS variables)\n    src/custom.css   your own CSS\n    public           favicon, robots.txt${!hash && base ? ', sitemap.xml' : ''}, public/assets for images\n\n## Forms\n\n${p.site.forms.provider === 'none' ? 'Forms are not connected yet. Set provider and endpoint in src/data/forms.ts (Formspree, Web3Forms, a webhook or mailto).' : `Forms are sent with the "${p.site.forms.provider}" provider (see src/data/forms.ts).`}\n\n${backend ? BACKEND_README : ''}## Deploy\n\n${backend ? BACKEND_DEPLOY : hash ? '- Hash routing (#/about) works on any static host and in any folder: GitHub Pages (a workflow is included), Netlify, Vercel, S3.' : '- Clean URLs (/about) need the site at the root of a domain.\n- Netlify: netlify.toml is included. Vercel: vercel.json is included.\n- GitHub Pages: a workflow is included; `npm run build` also creates dist/404.html so refreshing a page works. Use a custom domain or a user site (name.github.io); for a project subfolder switch the builder to hash routing.'}\n\n${shopOn ? '## Shop\n\nProducts use a small cart (src/lib/cart.ts, src/components/ui/Cart.tsx). ' + (shopMode === 'stripe' ? 'Checkout uses Stripe through a serverless function (api/checkout.js on Vercel, netlify/functions/checkout.mjs on Netlify): set STRIPE_SECRET_KEY in the host settings.\n\n' : 'Orders are sent through the forms provider (src/data/forms.ts).\n\n') : ''}${!hash ? '## SEO\n\nEvery page is prerendered to static HTML during npm run build and React hydrates it in the browser, so search engines and link previews see the real content.\n\n' : ''}Add a page: create a file in src/pages and register its path in src/App.tsx and src/data/site.ts.\n`
  const ov = Object.fromEntries(Object.entries(p.overrides).filter(([k]) => !/^src\/(components|pages)\//.test(k) || k in f))
  return { ...f, ...ov }
}

export const assetEntries = (p: Project) => p.assets.map(a => [`public/assets/${assetFile(a)}`, a.data.split(',')[1] ?? ''] as const)
export async function zipProject(p: Project) {
  const z = new JSZip()
  for (const [path, content] of Object.entries(generateFiles(p))) z.file(path, content)
  for (const [path, b64] of assetEntries(p)) z.file(path, b64, { base64: true })
  return restructure(z, uniquePages(p)).then(o => o.generateAsync({ type: 'blob' }))
}
const save = (blob: Blob, name: string) => { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url) }
export const downloadZip = async (p: Project) => save(await zipProject(p), `${slug(p.name)}.zip`)
export const downloadJson = (p: Project) => save(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }), `${slug(p.name)}.project.json`)
