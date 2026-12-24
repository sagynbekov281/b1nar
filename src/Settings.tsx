import { useState } from 'react'
import { fonts } from './engine/registry'
import { ColorInput, ImageInput, type Ctx } from './inspector'
import type { Project } from './engine/config'

const PRESETS: [string, string, string, string][] = [['Violet night', '#8b5cf6', '#0c0a14', '#f3f0ff'], ['Ocean light', '#0ea5e9', '#f8fafc', '#0f172a'], ['Forest', '#22c55e', '#0b1410', '#ecfdf5'], ['Sunset', '#f97316', '#1a0f0a', '#fff7ed'], ['Rose', '#e11d74', '#fff5f8', '#2b0a17'], ['Mono', '#ffffff', '#0a0a0a', '#fafafa'], ['Gold', '#eab308', '#0f0e0a', '#fefce8'], ['Mint', '#14b8a6', '#f0fdfa', '#042f2e']]
const LANGS = ['en', 'ru', 'de', 'fr', 'es', 'it', 'pt', 'tr', 'kk', 'ky', 'uk', 'pl', 'nl', 'ja', 'zh', 'ar']
type Tab = 'theme' | 'seo' | 'backend' | 'forms' | 'shop' | 'lang' | 'site' | 'code'

const MORE_LANGS: [string, string][] = [['ru', 'Russian'], ['de', 'German'], ['fr', 'French'], ['es', 'Spanish'], ['it', 'Italian'], ['pt', 'Portuguese'], ['tr', 'Turkish'], ['uk', 'Ukrainian'], ['pl', 'Polish'], ['nl', 'Dutch'], ['ja', 'Japanese'], ['zh', 'Chinese'], ['ar', 'Arabic'], ['kk', 'Kazakh'], ['ky', 'Kyrgyz']]

export default function Settings({ p, commit, ctx, onClose, onAddLanguage, onTranslate, langNote }: { p: Project; commit: (fn: (q: Project) => Project) => void; ctx: Ctx; onClose: () => void; onAddLanguage: (code: string) => void; onTranslate: (code: string) => void; langNote: string }) {
  const [tab, setTab] = useState<Tab>('theme')
  const th = (k: keyof Project['theme'], v: string) => commit(q => ({ ...q, theme: { ...q.theme, [k]: v } }))
  const st = <K extends keyof Project['site']>(k: K, v: Project['site'][K]) => commit(q => ({ ...q, site: { ...q.site, [k]: v } }))
  const fm = (k: keyof Project['site']['forms'], v: string) => commit(q => ({ ...q, site: { ...q.site, forms: { ...q.site.forms, [k]: v } } }))
  const Sel = ({ k, label, opts }: { k: 'radius' | 'width' | 'density'; label: string; opts: [string, string][] }) => <label className="grid gap-1 text-xs text-zinc-400">{label}<select className="input" value={p.theme[k]} onChange={e => th(k, e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
  const toggle = (id: string) => st('features', p.site.features.includes(id) ? p.site.features.filter(x => x !== id) : [...p.site.features, id])
  const sh = (k: keyof Project['site']['shop'], v: string) => commit(q => ({ ...q, site: { ...q.site, shop: { ...q.site.shop, [k]: v } } }))
  const [newLang, setNewLang] = useState('ru')
  const have = [...new Set(p.pages.map(g => g.lang).filter(Boolean))]
  const prov = p.site.forms.provider
  const hint: Record<string, string> = { backend: 'The exported site stores every message in its own database. Read them at /admin on your server. Hosted copies made with Publish use the builder’s inbox instead.', platform: 'Submissions arrive in Form inbox in this builder. The site must be published here, or the builder must be reachable from your hosting.', formspree: 'Paste your Formspree form id (the part after /f/).', web3forms: 'Add your Web3Forms access key below.', webhook: 'Any URL that accepts a JSON POST (Zapier, Make, n8n, your own API).', mailto: 'Opens the visitor’s email app. Enter your email address.' }
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="panel border rounded-xl w-[700px] max-w-full max-h-[88vh] overflow-auto p-5 grid gap-4 content-start">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Настройки сайта</h2><button className="btn" onClick={onClose}>Закрыть</button></div>
        <div className="flex gap-1 flex-wrap">{([['theme', 'Дизайн'], ['seo', 'Поиск'], ['backend', 'Бэкенд'], ['forms', 'Формы'], ['shop', 'Магазин'], ['lang', 'Языки'], ['site', 'Функции и хостинг'], ['code', 'Скрипты и CSS']] as [Tab, string][]).map(([k, l]) => <button key={k} className={tab === k ? 'btn-primary' : 'btn'} onClick={() => setTab(k)}>{l}</button>)}</div>
        {tab === 'theme' && <div className="grid gap-4">
          <div><div className="text-xs text-zinc-400 mb-2">Готовые цвета</div><div className="flex flex-wrap gap-2">{PRESETS.map(([n, a, b, t]) => <button key={n} title={n} className="rounded-lg border border-zinc-700 p-1 text-xs flex items-center gap-2 hover:border-violet-500" onClick={() => commit(q => ({ ...q, theme: { ...q.theme, accent: a, bg: b, text: t } }))}><span className="h-6 w-10 rounded" style={{ background: b, border: `3px solid ${a}` }} />{n}</button>)}</div></div>
          <div className="grid grid-cols-3 gap-3">{(['accent', 'bg', 'text'] as const).map(k => <label key={k} className="grid gap-1 text-xs text-zinc-400 capitalize">{k === 'bg' ? 'Background' : k}<ColorInput value={p.theme[k]} onChange={v => v && th(k, v)} /></label>)}</div>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-xs text-zinc-400">Шрифт текста<select className="input" value={p.theme.font} onChange={e => th('font', e.target.value)}>{fonts.map(f => <option key={f.label} value={f.value}>{f.label}</option>)}</select></label>
            <label className="grid gap-1 text-xs text-zinc-400">Шрифт заголовков<select className="input" value={p.theme.head} onChange={e => th('head', e.target.value)}><option value="">Как у текста</option>{fonts.map(f => <option key={f.label} value={f.value}>{f.label}</option>)}</select></label>
            <Sel k="radius" label="Углы" opts={[['soft', 'Мягкие'], ['sharp', 'Острые'], ['round', 'Круглые']]} /><Sel k="width" label="Ширина страницы" opts={[['normal', 'Обычная'], ['narrow', 'Узкая'], ['wide', 'Широкая'], ['full', 'Во всю ширину']]} />
            <Sel k="density" label="Отступы блоков" opts={[['normal', 'Обычная'], ['compact', 'Плотно'], ['airy', 'Свободно']]} />
          </div>
        </div>}
        {tab === 'seo' && <div className="grid gap-3">
          <label className="grid gap-1 text-xs text-zinc-400">Название сайта<input className="input" value={p.name} onChange={e => commit(q => ({ ...q, name: e.target.value }))} /></label>
          <label className="grid gap-1 text-xs text-zinc-400">Описание сайта<textarea className="input h-20" value={p.site.description} onChange={e => st('description', e.target.value)} placeholder="Shown in search results and link previews" /></label>
          <label className="grid gap-1 text-xs text-zinc-400">Язык<select className="input" value={p.site.lang} onChange={e => st('lang', e.target.value)}>{LANGS.map(l => <option key={l}>{l}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-zinc-400">Social preview image (use a full https:// link for it to work on social networks)<ImageInput value={p.site.ogImage} ctx={ctx} onChange={v => st('ogImage', v)} /></label>
          <p className="text-xs text-zinc-500">Every page also has its own title and description: select a page and click an empty area of the canvas.</p>
        </div>}
        {tab === 'backend' && <div className="grid gap-3">
          <label className="grid gap-1 text-xs text-zinc-400">Бэкенд скачанного проекта<select className="input" value={p.site.backend.mode} onChange={e => commit(q => ({ ...q, site: { ...q.site, backend: { mode: e.target.value } } }))}><option value="node">Node.js server (Express + database): included</option><option value="none">None: a static site you can host anywhere</option></select></label>
          {p.site.backend.mode === 'node' ? <div className="text-xs text-zinc-400 grid gap-2">
            <p>The export gets a <b>server/</b> folder: one Node.js process serves the site and an API.</p>
            <ul className="list-disc pl-5 grid gap-1"><li>Forms, newsletter and bookings are saved in a database (SQLite, or a JSON file if SQLite cannot be installed)</li><li>Admin panel at /admin: messages, subscribers, orders, CSV download</li><li>Shop: orders are checked on the server (prices come from the catalog); Stripe Checkout and a signed payment webhook</li><li>New messages and orders can go to Slack, Discord, Zapier or email</li><li>Spam protection, rate limits, Dockerfile, render.yaml and tests</li></ul>
            <p>Set ADMIN_PASSWORD in .env to enable the admin. It needs a host that runs Node.js (Docker, Render, Fly.io, Railway, a VPS).</p></div>
            : <p className="text-xs text-zinc-400">A static site: forms need an outside service (Formspree and others, see Forms) and card payments need serverless functions. Hosts like Netlify, Vercel and GitHub Pages work.</p>}
        </div>}
        {tab === 'forms' && <div className="grid gap-3">
          <p className="text-xs text-zinc-400">Contact, newsletter and form-builder sections send their data to the service you choose. No server of your own is needed.</p>
          <label className="grid gap-1 text-xs text-zinc-400">Куда отправлять формы<select className="input" value={prov} onChange={e => fm('provider', e.target.value)}><option value="none">Nowhere yet (shows “not connected”)</option><option value="backend">Your own backend (included in the export)</option><option value="platform">Platform inbox (this builder)</option><option value="formspree">Formspree</option><option value="web3forms">Web3Forms</option><option value="webhook">Webhook (JSON POST)</option><option value="mailto">Email (mailto)</option></select></label>
          {hint[prov] && <p className="text-xs text-zinc-500">{hint[prov]}</p>}
          {['formspree', 'webhook', 'mailto'].includes(prov) && <label className="grid gap-1 text-xs text-zinc-400">{prov === 'formspree' ? 'Form id' : prov === 'mailto' ? 'Your email' : 'Webhook URL'}<input className="input" value={p.site.forms.endpoint} onChange={e => fm('endpoint', e.target.value)} /></label>}
          {prov === 'web3forms' && <label className="grid gap-1 text-xs text-zinc-400">Access key<input className="input" value={p.site.forms.key} onChange={e => fm('key', e.target.value)} /></label>}
          <label className="grid gap-1 text-xs text-zinc-400">Сообщение об успехе<input className="input" value={p.site.forms.success} onChange={e => fm('success', e.target.value)} /></label>
          <label className="grid gap-1 text-xs text-zinc-400">Сообщение об ошибке<input className="input" value={p.site.forms.error} onChange={e => fm('error', e.target.value)} /></label>
        </div>}
        {tab === 'shop' && <div className="grid gap-3">
          <p className="text-xs text-zinc-400">Add the “Products” section (group Shop), or give a details page a cart price. Visitors get a cart; this decides what happens at checkout.</p>
          <label className="grid gap-1 text-xs text-zinc-400">Оформление заказа<select className="input" value={p.site.shop.mode} onChange={e => sh('mode', e.target.value)}><option value="form">Order by form: the order is sent through your Forms provider</option><option value="stripe">Card payment with Stripe Checkout</option></select></label>
          {p.site.shop.mode === 'stripe' && <p className="text-xs text-amber-300">The export contains a serverless function (api/checkout.js for Vercel, netlify/functions/checkout.mjs for Netlify). Set the environment variable STRIPE_SECRET_KEY in your host settings. Prices are read from the catalog in that function, so they cannot be changed in the browser. The hosted “Publish” copy cannot take card payments.</p>}
          <label className="grid gap-1 text-xs text-zinc-400">Currency code (usd, eur, gbp…)<input className="input" value={p.site.shop.currency} onChange={e => sh('currency', e.target.value.toLowerCase().replace(/[^a-z]/g, '').slice(0, 3))} /></label>
          <label className="grid gap-1 text-xs text-zinc-400">Сообщение благодарности<input className="input" value={p.site.shop.thanks} onChange={e => sh('thanks', e.target.value)} /></label>
        </div>}
        {tab === 'lang' && <div className="grid gap-3">
          <p className="text-xs text-zinc-400">Adding a language copies every page into a folder such as /ru, rewrites the links, copies the shared navbar and footer, and adds a language switcher to each page. Then translate the texts yourself, or let the server translate them.</p>
          {have.length === 0 && <p className="text-sm text-zinc-500">Only the main language ({p.site.lang}) so far.</p>}
          {have.map(c => <div key={c} className="flex items-center justify-between rounded-lg border border-zinc-800 p-3 text-sm"><span>{c.toUpperCase()} <span className="text-zinc-500">· {p.pages.filter(g => g.lang === c).length} pages under /{c}</span></span><button className="btn" onClick={() => onTranslate(c)}>Translate texts automatically</button></div>)}
          {langNote && <p className="text-xs text-violet-300">{langNote}</p>}
          <div className="flex gap-2"><select className="input" value={newLang} onChange={e => setNewLang(e.target.value)}>{MORE_LANGS.filter(([c]) => c !== p.site.lang && !have.includes(c)).map(([c, n]) => <option key={c} value={c}>{n} ({c})</option>)}</select><button className="btn-primary whitespace-nowrap" disabled={have.includes(newLang) || newLang === p.site.lang} onClick={() => onAddLanguage(newLang)}>Add language</button></div>
          <p className="text-xs text-zinc-500">Automatic translation needs a LibreTranslate server: set TRANSLATE_URL for the builder server (see README). Names, emails and prices are not translated.</p>
        </div>}
        {tab === 'site' && <div className="grid gap-4">
          <label className="grid gap-1 text-xs text-zinc-400">Адреса страниц<select className="input" value={p.site.routing} onChange={e => st('routing', e.target.value)}><option value="clean">Clean URLs: /about (best for search engines; site must be at the root of a domain)</option><option value="hash">Hash URLs: #/about (works on any host and in any folder)</option></select></label>
          <label className="grid gap-1 text-xs text-zinc-400">Site address, used for sitemap.xml (clean URLs only)<input className="input" placeholder="https://example.com" value={p.site.url} onChange={e => st('url', e.target.value)} /></label>
          <div className="grid gap-2 text-sm"><div className="text-xs text-zinc-400">Extras added to the exported site</div>
            {([['themeToggle', 'Light / dark toggle button'], ['cookie', 'Уведомление о cookie'], ['toTop', 'Кнопка «Наверх»']] as const).map(([id, l]) => <label key={id} className="flex items-center gap-2"><input type="checkbox" checked={p.site.features.includes(id)} onChange={() => toggle(id)} />{l}</label>)}</div>
          {p.site.features.includes('cookie') && <label className="grid gap-1 text-xs text-zinc-400">Текст про cookie<input className="input" value={p.site.cookieText} onChange={e => st('cookieText', e.target.value)} /></label>}
          <div className="grid grid-cols-2 gap-3"><label className="grid gap-1 text-xs text-zinc-400">404 page title<input className="input" value={p.site.notFoundTitle} onChange={e => st('notFoundTitle', e.target.value)} /></label><label className="grid gap-1 text-xs text-zinc-400">404 page text<input className="input" value={p.site.notFoundText} onChange={e => st('notFoundText', e.target.value)} /></label></div>
        </div>}
        {tab === 'code' && <div className="grid gap-3">
          <label className="grid gap-1 text-xs text-zinc-400">Google Analytics ID (G-XXXXXXXXXX)<input className="input" value={p.site.analytics} onChange={e => st('analytics', e.target.value.trim())} /></label>
          <label className="grid gap-1 text-xs text-zinc-400">Extra HTML for &lt;head&gt; (meta tags, fonts, pixels)<textarea className="input h-24 font-mono" value={p.site.headHtml} onChange={e => st('headHtml', e.target.value)} /></label>
          <label className="grid gap-1 text-xs text-zinc-400">Custom CSS (saved to src/custom.css, also applied on the canvas)<textarea className="input h-40 font-mono" value={p.site.css} onChange={e => st('css', e.target.value)} placeholder={'h1 { letter-spacing: -0.02em; }'} /></label>
        </div>}
      </div>
    </div>
  )
}
