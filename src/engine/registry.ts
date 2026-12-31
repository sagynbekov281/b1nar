import { catalog } from './catalog'
import type { Block, Page, Project } from './config'

export const e = (s: unknown = '') => String(s).replace(/[&<>"{}=]/g, c => `&#${c.charCodeAt(0)};`)
export const uid = () => Math.random().toString(36).slice(2, 9)
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'page'
export const href = (v = '') => v || '#'
type P = Record<string, string>
export type Item = P
export type Field = { k: string; l: string; t?: 'long' | 'image' | 'link' | 'list' | 'select' | 'number' | 'color'; opts?: [string, string][]; sub?: Sub[]; add?: Item }
export type Sub = Omit<Field, 'sub' | 'add'>
export type ComponentDef = { label: string; group: string; hint: string; defaults: P; fields: Field[]; legacy?: Record<string, (s: string) => Item[]>; markup: (p: P) => string }
export const L = (a: Item[]) => JSON.stringify(a)
export const items = (s = '', legacy?: (s: string) => Item[]): Item[] => {
  try { const a = JSON.parse(s); if (Array.isArray(a)) return a } catch { /* legacy string */ }
  return legacy ? legacy(s) : []
}
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
export const ph = (s = '') => { const h = hue(s); return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},55%,42%)"/><stop offset="1" stop-color="hsl(${(h + 60) % 360},55%,22%)"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/></svg>`) }

const W = 'px-6 sm:px-10 py-[var(--py)] max-w-[var(--w)] mx-auto', WN = 'px-6 sm:px-10 py-[var(--py)] max-w-3xl mx-auto'
const LINE = 'border-[color:var(--line)]', ACC = 'text-[color:var(--accent)]'
export const num = (v?: string) => (/^\d{1,4}$/.test(v ?? '') ? v! : '')
export const sec = (v?: string) => (/^\d(\.\d{1,2})?$/.test(v ?? '') ? v! : '0.6')
export const hex = (v = '') => (/^#[0-9a-fA-F]{3,8}$/.test(v) ? v : '')
const COLS: Record<string, string> = { '2': 'sm:grid-cols-2', '3': 'sm:grid-cols-2 lg:grid-cols-3', '4': 'sm:grid-cols-2 lg:grid-cols-4' }
const cols = (v = '3') => COLS[v] ?? COLS['3']
const colsOpt: Field = { k: 'cols', l: 'Колонки', t: 'select', opts: [['3', '3 columns'], ['2', '2 columns'], ['4', '4 columns']] }
const R = 'rounded-[var(--r)]', RB = 'rounded-[var(--rb)]'
const embed = (u = '') => {
  const y = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/); if (y) return { k: 'i', src: `https://www.youtube.com/embed/${y[1]}` }
  const v = u.match(/vimeo\.com\/(\d+)/); if (v) return { k: 'i', src: `https://player.vimeo.com/video/${v[1]}` }
  return /^(https?:\/\/|\.\/assets\/)[^\s"'<>]+\.(mp4|webm)$/i.test(u) ? { k: 'v', src: u } : null
}
const free = (i: Item, n: number) => {
  const pos = `position:absolute;left:${num(i.x) || 0}%;top:${num(i.y) || 0}px;width:${num(i.w) || 20}%`, hh = `;height:${num(i.h) || 40}px`, rad = `;border-radius:${num(i.radius) || 0}px`, col = hex(i.color)
  if (i.kind === 'image') return `<div data-el="${n}" style="${pos}${hh}${rad};overflow:hidden"><img data-f="items.${n}.image" src="${e(i.image || ph('free' + n))}" alt="" class="w-full h-full object-cover" /></div>`
  if (i.kind === 'button') return `<a data-el="${n}" href="${e(href(i.link))}" class="flex items-center justify-center font-medium text-white hover:opacity-90 transition" style="${pos}${hh}${rad};background:${col || 'var(--accent)'}">${e(i.text)}</a>`
  if (i.kind === 'shape') return `<div data-el="${n}" style="${pos}${hh}${rad};background:${col || 'var(--accent)'}"></div>`
  return `<div data-el="${n}" style="${pos};font-size:${num(i.size) || 18}px;white-space:pre-line${col ? ';color:' + col : ''}">${e(i.text)}</div>`
}
export const money = (v = '') => (/^\d{1,6}(\.\d{1,2})?$/.test(v) ? v : '')
const cartAttrs = (id: string, title = '', price = '', image = '') => `data-add="${e(id)}" data-title="${e(title)}" data-price="${price}" data-image="${e(image)}"`
const BTN = `inline-block px-6 py-3 ${RB} bg-[var(--accent)] text-white font-medium hover:opacity-90 transition`
const CARD = `rounded-[var(--r)] border ${LINE} bg-[var(--surface)] overflow-hidden`
const head = (p: P, sub = '') => `<div class="mb-8"><h2 class="text-3xl font-semibold">${e(p.heading)}</h2>${sub && p[sub] ? `<p class="mt-2 opacity-70 max-w-2xl">${e(p[sub])}</p>` : ''}</div>`
const inl = (s: string) => e(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t: string, u: string) => (/^(https?:|\/|#|mailto:)/.test(u) ? `<a href="${u}" class="underline">${t}</a>` : t))
const paras = (s = '') => s.split(/\n\s*\n/).filter(Boolean).map(x => {
  const t = x.trim()
  if (t.startsWith('## ')) return `<h3 class="mt-6 text-xl font-semibold">${inl(t.slice(3))}</h3>`
  if (t.startsWith('# ')) return `<h2 class="mt-6 text-2xl font-semibold">${inl(t.slice(2))}</h2>`
  if (t.split('\n').every(l => /^[-*] /.test(l))) return `<ul class="mt-4 list-disc pl-5 grid gap-1 opacity-80">${t.split('\n').map(l => `<li>${inl(l.slice(2))}</li>`).join('')}</ul>`
  return `<p class="mt-4 opacity-80 leading-relaxed">${inl(t)}</p>`
}).join('')
const navLegacy = (s: string) => s.split(',').filter(Boolean).map(l => { const [label, link = '/'] = l.split(':'); return { label: label.trim(), link: link.trim() } })
const featLegacy = (s: string) => s.split('|').filter(Boolean).map(i => { const [title, text = ''] = i.split(':'); return { title, text } })
const link = (t: string): Sub => ({ k: t, l: 'Переход', t: 'link' })

export const components: Record<string, ComponentDef> = {
  navbar: { label: 'Меню', group: 'Основные', hint: 'Logo, menu links and a button', legacy: { links: navLegacy },
    defaults: { logo: '', brand: 'Brand', links: L([{ label: 'Home', link: '/' }]), cta: '', ctaLink: '/' },
    fields: [{ k: 'logo', l: 'Логотип', t: 'image' }, { k: 'brand', l: 'Название' }, { k: 'links', l: 'Меню', t: 'list', sub: [{ k: 'label', l: 'Подпись' }, link('link')], add: { label: 'Link', link: '/' } }, { k: 'cta', l: 'Текст кнопки (не обязательно)' }, { k: 'ctaLink', l: 'Куда ведёт кнопка', t: 'link' }],
    markup: p => { const ls = items(p.links, navLegacy).map(i => `<a href="${e(href(i.link))}" class="hover:opacity-100">${e(i.label)}</a>`).join('')
      return `<nav class="flex items-center justify-between gap-4 px-6 sm:px-10 py-4 border-b ${LINE}"><a href="/" class="font-bold text-lg">${p.logo ? `<img src="${e(p.logo)}" alt="${e(p.brand)}" class="h-10" />` : e(p.brand)}</a><div class="flex items-center gap-4 text-sm"><div class="hidden sm:flex gap-6 opacity-80">${ls}</div>${p.cta ? `<a href="${e(href(p.ctaLink))}" class="${BTN} !py-2">${e(p.cta)}</a>` : ''}<details class="sm:hidden relative"><summary class="cursor-pointer list-none px-3 py-2 rounded-[var(--rb)] border ${LINE}">Меню</summary><div class="absolute right-0 mt-2 grid gap-2 p-4 rounded-[var(--r)] border ${LINE} bg-[var(--bg)] min-w-[10rem] z-20">${ls}</div></details></div></nav>` } },
  hero: { label: 'Обложка', group: 'Основные', hint: 'Big headline with image and button, four layouts',
    defaults: { title: 'Your headline', subtitle: 'Say what you offer in one sentence.', button: 'Get started', buttonLink: '/', image: '', layout: 'split' },
    fields: [{ k: 'title', l: 'Название' }, { k: 'subtitle', l: 'Подзаголовок', t: 'long' }, { k: 'button', l: 'Текст кнопки' }, { k: 'buttonLink', l: 'Куда ведёт кнопка', t: 'link' }, { k: 'image', l: 'Фото', t: 'image' }, { k: 'layout', l: 'Расположение', t: 'select', opts: [['split', 'Image right'], ['split-reverse', 'Image left'], ['centered', 'Centered'], ['bg', 'Background image']] }],
    markup: p => {
      const lay = p.layout || 'split', mid = lay === 'centered' || lay === 'bg'
      const h1 = `<h1 class="text-4xl md:text-6xl font-bold leading-tight">${e(p.title)}</h1><p class="mt-4 opacity-80 max-w-xl${mid ? ' mx-auto' : ''}">${e(p.subtitle)}</p>${p.button ? `<a href="${e(href(p.buttonLink))}" class="${BTN} mt-8">${e(p.button)}</a>` : ''}`
      const src = e(p.image || ph(p.title))
      if (lay === 'bg') return `<section class="relative text-white"><img data-f="image" src="${src}" alt="" class="absolute inset-0 w-full h-full object-cover" /><div class="absolute inset-0 bg-black/55 pointer-events-none"></div><div class="relative px-6 sm:px-10 py-28 max-w-[var(--w)] mx-auto text-center">${h1}</div></section>`
      if (lay === 'centered') return `<section class="${W} text-center"><div class="max-w-3xl mx-auto">${h1}</div><img data-f="image" src="${src}" alt="${e(p.title)}" class="mt-12 ${R} w-full h-72 md:h-[28rem] object-cover" /></section>`
      return `<section class="${W} grid md:grid-cols-2 gap-10 items-center"><div>${h1}</div><img data-f="image" src="${src}" alt="${e(p.title)}" class="${lay === 'split-reverse' ? 'md:order-first ' : ''}${R} w-full h-72 md:h-96 object-cover" /></section>`
    } },
  text: { label: 'Текст', group: 'Основные', hint: 'Heading with paragraphs',
    defaults: { heading: 'About us', body: 'Write a few paragraphs here.\n\nLeave an empty line to start a new paragraph.' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'body', l: 'Текст', t: 'long' }],
    markup: p => `<section class="${WN}"><h2 class="text-3xl font-semibold">${e(p.heading)}</h2>${paras(p.body)}</section>` },
  cta: { label: 'Призыв', group: 'Основные', hint: 'Banner with a button',
    defaults: { heading: 'Ready to start?', text: 'Tell us about your plans and we will get back to you.', button: 'Contact us', buttonLink: '/contact' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'text', l: 'Текст', t: 'long' }, { k: 'button', l: 'Текст кнопки' }, { k: 'buttonLink', l: 'Куда ведёт кнопка', t: 'link' }],
    markup: p => `<section class="${W}"><div class="rounded-[var(--r)] p-10 sm:p-14 text-center border ${LINE} bg-[var(--surface)]"><h2 class="text-3xl font-semibold">${e(p.heading)}</h2>${p.text ? `<p class="mt-3 opacity-70 max-w-xl mx-auto">${e(p.text)}</p>` : ''}<a href="${e(href(p.buttonLink))}" class="${BTN} mt-6">${e(p.button)}</a></div></section>` },
  footer: { label: 'Подвал', group: 'Основные', hint: 'Copyright and links', legacy: {},
    defaults: { text: '© 2026 Brand', links: L([{ label: 'Home', link: '/' }]) },
    fields: [{ k: 'text', l: 'Текст' }, { k: 'links', l: 'Ссылки', t: 'list', sub: [{ k: 'label', l: 'Подпись' }, link('link')], add: { label: 'Link', link: '/' } }],
    markup: p => `<footer class="border-t ${LINE} px-6 sm:px-10 py-10 text-sm"><div class="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4"><span class="opacity-60">${e(p.text)}</span><div class="flex flex-wrap gap-5 opacity-80">${items(p.links).map(i => `<a href="${e(href(i.link))}">${e(i.label)}</a>`).join('')}</div></div></footer>` },
  cards: { label: 'Карточки', group: 'Карточки и списки', hint: 'Tours, products, dishes, projects. Each card can open its own page',
    defaults: { heading: 'Featured', subtitle: 'A short line about this section.', linkText: 'View details', items: L([{ title: 'Card one', text: 'Short description.', price: '$99', image: '', link: '' }, { title: 'Card two', text: 'Short description.', price: '$129', image: '', link: '' }, { title: 'Card three', text: 'Short description.', price: '$149', image: '', link: '' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'subtitle', l: 'Подзаголовок' }, { k: 'linkText', l: 'Текст ссылки' }, colsOpt, { k: 'items', l: 'Карточки', t: 'list', sub: [{ k: 'title', l: 'Название' }, { k: 'text', l: 'Описание', t: 'long' }, { k: 'price', l: 'Цена (не обязательно)' }, { k: 'image', l: 'Фото', t: 'image' }, link('link'), { k: 'buy', l: 'Ссылка на оплату', t: 'link' }], add: { title: 'New card', text: 'Description', price: '', image: '', link: '', buy: '' } }],
    markup: p => `<section class="${W}">${head(p, 'subtitle')}<div class="grid ${cols(p.cols)} gap-6">${items(p.items).map((i, n) => `<a href="${e(href(i.link))}" class="${CARD} group block hover:border-[color:var(--accent)] transition"><img data-f="items.${n}.image" src="${e(i.image || ph(i.title))}" alt="${e(i.title)}" class="h-48 w-full object-cover" /><div class="p-5"><div class="flex items-start justify-between gap-3"><h3 class="font-semibold">${e(i.title)}</h3>${i.price ? `<span class="${ACC} font-semibold whitespace-nowrap">${e(i.price)}</span>` : ''}</div><p class="mt-2 text-sm opacity-70">${e(i.text)}</p>${i.link ? `<span class="mt-4 inline-block text-sm ${ACC}">${e(p.linkText || 'View details')} →</span>` : ''}</div></a>`).join('')}</div></section>` },
  features: { label: 'Преимущества', group: 'Карточки и списки', hint: 'Numbered benefits', legacy: { items: featLegacy },
    defaults: { heading: 'Why choose us', items: L([{ title: 'Fast', text: 'Loads in a blink.' }, { title: 'Simple', text: 'Easy to use.' }, { title: 'Yours', text: 'Full source code.' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, colsOpt, { k: 'items', l: 'Элементы', t: 'list', sub: [{ k: 'title', l: 'Название' }, { k: 'text', l: 'Текст', t: 'long' }], add: { title: 'New feature', text: 'Describe it.' } }],
    markup: p => `<section class="${W}">${head(p)}<div class="grid ${cols(p.cols)} gap-6">${items(p.items, featLegacy).map((i, n) => `<div class="p-6 rounded-[var(--r)] border ${LINE} bg-[var(--surface)]"><span class="inline-flex h-8 w-8 items-center justify-center rounded-[var(--rb)] bg-[var(--accent)] text-white text-sm font-semibold">${n + 1}</span><h3 class="mt-4 font-semibold">${e(i.title)}</h3><p class="mt-2 text-sm opacity-70">${e(i.text)}</p></div>`).join('')}</div></section>` },
  gallery: { label: 'Галерея', group: 'Карточки и списки', hint: 'Image grid',
    defaults: { heading: 'Gallery', items: L([{ image: '' }, { image: '' }, { image: '' }]) }, legacy: { items: s => s ? [] : [] },
    fields: [{ k: 'heading', l: 'Заголовок' }, colsOpt, { k: 'items', l: 'Фото', t: 'list', sub: [{ k: 'image', l: 'Фото', t: 'image' }], add: { image: '' } }],
    markup: p => { const g = items(p.items, () => [1, 2, 3].map(n => ({ image: p['img' + n] || `https://picsum.photos/seed/${p.seed || 'gallery'}${n}/600/400` })))
      return `<section class="${W}">${head(p)}<div class="grid grid-cols-2 ${cols(p.cols).replace('sm:grid-cols-2', '')} gap-4">${g.map((i, n) => `<img data-f="items.${n}.image" src="${e(i.image || ph((p.heading || 'g') + n))}" alt="${e((p.heading || 'Gallery') + ' ' + (n + 1))}" class="rounded-[var(--r)] w-full h-48 sm:h-56 object-cover" />`).join('')}</div></section>` } },
  team: { label: 'Команда', group: 'Карточки и списки', hint: 'People with photos',
    defaults: { heading: 'Meet the team', items: L([{ name: 'Alex Morgan', role: 'Founder', image: '' }, { name: 'Sam Lee', role: 'Designer', image: '' }, { name: 'Jo Rivera', role: 'Engineer', image: '' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Люди', t: 'list', sub: [{ k: 'name', l: 'Имя' }, { k: 'role', l: 'Должность' }, { k: 'image', l: 'Фото', t: 'image' }], add: { name: 'New person', role: 'Role', image: '' } }],
    markup: p => `<section class="${W}">${head(p)}<div class="grid grid-cols-2 md:grid-cols-4 gap-6">${items(p.items).map((i, n) => `<div class="text-center"><img data-f="items.${n}.image" src="${e(i.image || ph(i.name))}" alt="${e(i.name)}" class="mx-auto h-28 w-28 rounded-full object-cover" /><h3 class="mt-4 font-semibold">${e(i.name)}</h3><p class="text-sm opacity-60">${e(i.role)}</p></div>`).join('')}</div></section>` },
  stats: { label: 'Цифры', group: 'Карточки и списки', hint: 'Big numbers',
    defaults: { items: L([{ value: '10k+', label: 'Customers' }, { value: '99%', label: 'Satisfaction' }, { value: '24/7', label: 'Support' }, { value: '5y', label: 'Experience' }]) },
    fields: [{ k: 'items', l: 'Цифры', t: 'list', sub: [{ k: 'value', l: 'Значение' }, { k: 'label', l: 'Подпись' }], add: { value: '100', label: 'Подпись' } }],
    markup: p => `<section class="${W}"><div class="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">${items(p.items).map(i => `<div><div class="text-4xl font-bold ${ACC}">${e(i.value)}</div><div class="mt-1 text-sm opacity-70">${e(i.label)}</div></div>`).join('')}</div></section>` },
  testimonials: { label: 'Отзывы', group: 'Доверие', hint: 'Customer quotes',
    defaults: { heading: 'What people say', items: L([{ quote: 'Everything was smooth from start to finish.', name: 'Anna K.', role: 'Customer' }, { quote: 'Exactly what we needed. Highly recommended.', name: 'Mark T.', role: 'Customer' }, { quote: 'Friendly team and great results.', name: 'Elena R.', role: 'Customer' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Отзывы', t: 'list', sub: [{ k: 'quote', l: 'Отзыв', t: 'long' }, { k: 'name', l: 'Имя' }, { k: 'role', l: 'Должность' }], add: { quote: 'Great!', name: 'Name', role: 'Role' } }],
    markup: p => `<section class="${W}">${head(p)}<div class="grid md:grid-cols-3 gap-6">${items(p.items).map(i => `<figure class="${CARD} p-6"><blockquote class="opacity-90">“${e(i.quote)}”</blockquote><figcaption class="mt-4 text-sm"><span class="font-semibold">${e(i.name)}</span> <span class="opacity-60">${e(i.role)}</span></figcaption></figure>`).join('')}</div></section>` },
  pricing: { label: 'Тарифы', group: 'Доверие', hint: 'Plans with feature lists',
    defaults: { heading: 'Pricing', items: L([{ name: 'Starter', price: '$9', text: '1 project\nBasic support', button: 'Choose', link: '/contact' }, { name: 'Pro', price: '$29', text: 'Unlimited projects\nPriority support\nCustom domain', button: 'Choose', link: '/contact' }, { name: 'Team', price: '$79', text: 'Everything in Pro\n10 seats\nSLA', button: 'Choose', link: '/contact' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Тарифы', t: 'list', sub: [{ k: 'name', l: 'Тариф' }, { k: 'price', l: 'Цена' }, { k: 'text', l: 'Пункты (по одному в строке)', t: 'long' }, { k: 'button', l: 'Текст кнопки' }, link('link')], add: { name: 'Plan', price: '$0', text: 'Feature', button: 'Choose', link: '/contact' } }],
    markup: p => `<section class="${W}">${head(p)}<div class="grid md:grid-cols-3 gap-6">${items(p.items).map((i, n) => `<div class="p-6 rounded-[var(--r)] border ${n === 1 ? 'border-[color:var(--accent)]' : LINE} bg-[var(--surface)]"><h3 class="font-semibold">${e(i.name)}</h3><div class="mt-3 text-4xl font-bold">${e(i.price)}</div><ul class="mt-5 grid gap-2 text-sm opacity-80">${(i.text || '').split('\n').filter(Boolean).map(l => `<li class="flex gap-2"><span class="${ACC}">✓</span>${e(l)}</li>`).join('')}</ul><a href="${e(href(i.link))}" class="${BTN} mt-6 w-full text-center">${e(i.button)}</a></div>`).join('')}</div></section>` },
  faq: { label: 'Вопросы и ответы', group: 'Доверие', hint: 'Questions and answers',
    defaults: { heading: 'Frequently asked questions', items: L([{ q: 'How does it work?', a: 'Tell us what you need and we take care of the rest.' }, { q: 'Can I change my mind?', a: 'Yes, you can change or cancel at any time.' }, { q: 'How do I get in touch?', a: 'Use the contact form and we will reply within a day.' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Вопросы', t: 'list', sub: [{ k: 'q', l: 'Вопрос' }, { k: 'a', l: 'Ответ', t: 'long' }], add: { q: 'Question?', a: 'Answer.' } }],
    markup: p => `<section class="${WN}">${head(p)}<div class="grid gap-3">${items(p.items).map(i => `<details class="rounded-[var(--r)] border ${LINE} bg-[var(--surface)] p-4"><summary class="cursor-pointer font-medium">${e(i.q)}</summary><p class="mt-3 text-sm opacity-70">${e(i.a)}</p></details>`).join('')}</div></section>` },
  booking: { label: 'Онлайн-запись', group: 'Медиа и формы', hint: 'Запись на дату и время, заявки видны в админке',
    defaults: { heading: 'Онлайн-запись', subtitle: 'Выберите удобные дату и время.', button: 'Записаться', services: 'Консультация, Услуга' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'subtitle', l: 'Описание' }, { k: 'services', l: 'Услуги через запятую' }, { k: 'button', l: 'Текст кнопки' }],
    markup: p => { const inp = `w-full p-3 ${RB} bg-[var(--bg)] text-[var(--text)] border ${LINE}`
      return `<section class="${WN}"><h2 class="text-3xl font-semibold">${e(p.heading)}</h2><p class="mt-2 mb-6 opacity-70">${e(p.subtitle)}</p><form data-form="booking" class="grid sm:grid-cols-2 gap-3"><select class="${inp} sm:col-span-2" name="service" aria-label="Услуга">${p.services.split(',').map(s => `<option>${e(s.trim())}</option>`).join('')}</select><input class="${inp}" name="date" type="date" required aria-label="Дата" /><input class="${inp}" name="time" type="time" required aria-label="Время" /><input class="${inp}" name="name" required placeholder="Ваше имя" aria-label="Имя" /><input class="${inp}" name="phone" type="tel" required placeholder="Телефон" aria-label="Телефон" /><input class="hidden" name="_gotcha" /><button type="submit" class="${BTN} sm:col-span-2">${e(p.button)}</button><p data-status></p></form></section>` } },
  decor: { label: '3D-декор', group: 'Медиа и формы', hint: 'Анимированные кристаллы, ноутбук, куб или сферы',
    defaults: { kind: 'crystals' },
    fields: [{ k: 'kind', l: 'Фигура', t: 'select', opts: [['crystals', 'Кристаллы'], ['laptop', 'Ноутбук'], ['cube', 'Куб'], ['orbs', 'Сферы']] }],
    markup: p => `<div class="dc dc-${['laptop', 'cube', 'orbs'].includes(p.kind) ? p.kind : 'crystals'}" aria-hidden="true"><div><i></i><i></i><i></i><i></i><i></i><i></i></div></div>` },
  whatsapp: { label: 'Кнопка WhatsApp', group: 'Медиа и формы', hint: 'Плавающая кнопка в углу сайта',
    defaults: { phone: '+996700000000', text: 'Здравствуйте!', label: 'WhatsApp' },
    fields: [{ k: 'phone', l: 'Номер с кодом страны' }, { k: 'text', l: 'Первое сообщение' }, { k: 'label', l: 'Текст кнопки' }],
    markup: p => `<div><a href="${e(`https://wa.me/${p.phone.replace(/\D/g, '')}?text=${encodeURIComponent(p.text)}`)}" target="_blank" rel="noopener noreferrer" class="fixed bottom-5 right-5 z-50 rounded-full bg-[#25d366] text-black font-semibold px-5 py-3 shadow-lg">${e(p.label)}</a></div>` },
  data: { label: 'Из базы данных', group: 'Медиа и формы', hint: 'Карточки из таблицы с поиском, обновляются из кабинета',
    defaults: { heading: 'Каталог', table: 'products' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'table', l: 'Имя таблицы из «Базы данных»' }],
    markup: p => `<section class="${WN}"><h2 class="text-3xl font-semibold mb-6">${e(p.heading)}</h2><div data-table="${e(p.table)}" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4"><p class="opacity-60">Здесь появятся записи из таблицы на опубликованном сайте.</p></div></section>` },
  float: { label: 'Свободный объект', group: 'Медиа и формы', hint: 'Текст, фото или эмодзи: перетащите мышью куда угодно',
    defaults: { content: '💎', x: '70', y: '40', size: '64', angle: '0' },
    fields: [{ k: 'content', l: 'Текст, эмодзи или ссылка на фото' }, { k: 'size', l: 'Размер' }, { k: 'angle', l: 'Поворот, градусы' }],
    markup: p => { const n = (v: string, d: number) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : d), size = n(p.size, 64), pic = /^(https?:|data:image|\/)/.test(p.content)
      return `<div data-float="1" style="position:absolute;left:${n(p.x, 70)}%;margin-top:${n(p.y, 40)}px;transform:rotate(${n(p.angle, 0)}deg);z-index:30">${pic ? `<img src="${e(p.content)}" alt="" draggable="false" style="width:${size * 3}px" />` : `<span style="font-size:${size}px;line-height:1.1">${e(p.content)}</span>`}</div>` } },
  qrmenu: { label: 'Меню с заказом', group: 'Медиа и формы', hint: 'Блюда, номер стола и заказ',
    defaults: { heading: 'Меню', items: 'Плов|320\nЛагман|290\nСамса|90\nЧай|60', button: 'Заказать' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Блюда: название|цена, в конце |нет, если закончилось', t: 'long' }, { k: 'button', l: 'Текст кнопки' }],
    markup: p => { const inp = `p-3 ${RB} bg-[var(--bg)] text-[var(--text)] border ${LINE}`
      return `<section class="${WN}"><h2 class="text-3xl font-semibold mb-6">${e(p.heading)}</h2><form data-form="menu" class="grid gap-3"><input class="${inp}" name="table" type="number" min="1" placeholder="Номер стола" aria-label="Номер стола" />${p.items.split('\n').filter(l => l.trim()).map(l => { const [n, price = '', out = ''] = l.split('|'), dish = e(`${n.trim()}, ${price.trim()} сом`); if (out.trim().toLowerCase() === 'нет') return `<p class="flex justify-between opacity-50"><span>${dish}</span><span>нет в наличии</span></p>`; return `<label class="flex justify-between items-center gap-3"><span>${dish}</span><input class="${inp} w-20" type="number" min="0" max="50" name="${dish}" placeholder="0" /></label>` }).join('')}<input class="hidden" name="_gotcha" /><button type="submit" class="${BTN}">${e(p.button)}</button><p data-status></p></form></section>` } },
  hours: { label: 'Часы работы', group: 'Медиа и формы', hint: 'График по дням',
    defaults: { heading: 'Часы работы', items: 'Пн–Пт|09:00–20:00\nСб|10:00–18:00\nВс|выходной' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Дни|время, по одному в строке', t: 'long' }],
    markup: p => `<section class="${WN}"><h2 class="text-3xl font-semibold mb-4">${e(p.heading)}</h2>${p.items.split('\n').filter(l => l.trim()).map(l => { const [a, b = ''] = l.split('|'); return `<p class="flex justify-between py-2 border-b ${LINE}"><span>${e(a)}</span><span>${e(b)}</span></p>` }).join('')}</section>` },
  totop: { label: 'Кнопка «Наверх»', group: 'Медиа и формы', hint: 'Возвращает в начало страницы', defaults: { label: '↑ Наверх' }, fields: [{ k: 'label', l: 'Текст' }],
    markup: p => `<div class="text-center py-6"><a href="#" class="${BTN}">${e(p.label)}</a></div>` },
  rsvp: { label: 'Запись на событие', group: 'Медиа и формы', hint: 'Приглашение или билет: имя, телефон, число мест',
    defaults: { heading: 'Вы придёте?', date: '2027-06-12', place: 'Бишкек', button: 'Приду' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'date', l: 'Дата (год-месяц-день)' }, { k: 'place', l: 'Место' }, { k: 'button', l: 'Текст кнопки' }],
    markup: p => { const inp = `p-3 ${RB} bg-[var(--bg)] text-[var(--text)] border ${LINE}`
      return `<section class="${WN} text-center"><h2 class="text-3xl font-semibold">${e(p.heading)}</h2><p class="my-4 opacity-70">${e(p.date.split('-').reverse().join('.'))} · ${e(p.place)}</p><form data-form="rsvp" class="grid gap-3"><input class="${inp}" name="name" required placeholder="Ваше имя" aria-label="Имя" /><input class="${inp}" name="phone" type="tel" required placeholder="Телефон" aria-label="Телефон" /><input class="${inp}" name="guests" type="number" min="1" max="20" placeholder="Сколько человек" aria-label="Сколько человек" /><input class="hidden" name="_gotcha" /><button type="submit" class="${BTN}">${e(p.button)}</button><p data-status></p></form></section>` } },
  works: { label: 'Портфолио по видам', group: 'Медиа и формы', hint: 'Фото работ, раскрывающиеся по видам',
    defaults: { heading: 'Наши работы', items: 'Стрижки|https://picsum.photos/seed/a/400\nОкрашивание|https://picsum.photos/seed/b/400' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Вид|ссылка на фото, по одному в строке', t: 'long' }],
    markup: p => { const groups = new Map<string, string[]>(); for (const l of p.items.split('\n')) { const [k, u] = l.split('|'); if (k?.trim() && u?.trim()) groups.set(k.trim(), [...(groups.get(k.trim()) ?? []), u.trim()]) }
      return `<section class="${WN}"><h2 class="text-3xl font-semibold mb-4">${e(p.heading)}</h2>${[...groups].map(([k, list]) => `<details class="border-b ${LINE} py-3"><summary class="cursor-pointer font-semibold">${e(k)}</summary><div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">${list.map(u => `<img src="${e(u)}" alt="${e(k)}" loading="lazy" class="${RB} w-full aspect-square object-cover" />`).join('')}</div></details>`).join('')}</section>` } },
  linklist: { label: 'Список ссылок', group: 'Медиа и формы', hint: 'Все контакты одной страницей',
    defaults: { title: 'Мы на связи', items: 'WhatsApp|https://wa.me/996700000000\nInstagram|https://instagram.com/\nTelegram|https://t.me/' },
    fields: [{ k: 'title', l: 'Заголовок' }, { k: 'items', l: 'Название|ссылка, по одной в строке', t: 'long' }],
    markup: p => `<section class="${WN} text-center"><h1 class="text-3xl font-semibold mb-6">${e(p.title)}</h1><div class="grid gap-3 max-w-sm mx-auto">${p.items.split('\n').map(l => l.split('|')).filter(([n, u]) => n?.trim() && /^(https?:|tel:|mailto:)/.test(u?.trim() ?? '')).map(([n, u]) => `<a class="${BTN}" href="${e(u.trim())}" target="_blank" rel="noopener noreferrer">${e(n.trim())}</a>`).join('')}</div></section>` },
  columns: { label: 'Колонки', group: 'Макет и свой код', hint: '2, 3 или 4 колонки с фото и текстом',
    defaults: { count: '3', items: 'Первая|Текст первой колонки\nВторая|Текст второй колонки\nТретья|Текст третьей колонки' },
    fields: [{ k: 'count', l: 'Колонок', t: 'select', opts: [['2', '2'], ['3', '3'], ['4', '4']] }, { k: 'items', l: 'Заголовок|текст|ссылка на фото, по одной колонке в строке', t: 'long' }],
    markup: p => { const cols = ({ '2': 'sm:grid-cols-2', '4': 'sm:grid-cols-2 lg:grid-cols-4' } as Record<string, string>)[p.count] ?? 'sm:grid-cols-3'
      return `<section class="${WN}"><div class="grid gap-6 ${cols}">${p.items.split('\n').filter(l => l.trim()).map(l => { const [title = '', body = '', photo = ''] = l.split('|'); return `<div>${/^https?:/.test(photo.trim()) ? `<img src="${e(photo.trim())}" alt="" loading="lazy" class="${RB} w-full aspect-video object-cover mb-3" />` : ''}<h3 class="text-xl font-semibold mb-2">${e(title)}</h3><p class="opacity-70">${e(body)}</p></div>` }).join('')}</div></section>` } },
  contact: { label: 'Форма связи', group: 'Медиа и формы', hint: 'Form with contact details. Connect it in Site settings > Forms',
    defaults: { heading: 'Get in touch', subtitle: 'We usually reply within one business day.', button: 'Send message', email: 'hello@example.com', phone: '+1 555 010 200', address: '12 Main Street' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'subtitle', l: 'Подзаголовок' }, { k: 'email', l: 'Email' }, { k: 'phone', l: 'Телефон' }, { k: 'address', l: 'Адрес' }, { k: 'button', l: 'Текст кнопки' }],
    markup: p => { const inp = `w-full p-3 ${RB} bg-[var(--surface)] border ${LINE}`
      return `<section class="${W} grid md:grid-cols-2 gap-10"><div><h2 class="text-3xl font-semibold">${e(p.heading)}</h2><p class="mt-3 opacity-70">${e(p.subtitle)}</p><ul class="mt-6 grid gap-2 text-sm opacity-80"><li>${e(p.email)}</li><li>${e(p.phone)}</li><li>${e(p.address)}</li></ul></div><form data-form="contact" class="grid gap-3"><input class="${inp}" name="name" required placeholder="${/[а-яё]/i.test(p.button) ? 'Ваше имя' : 'Your name'}" aria-label="Name" /><input class="${inp}" name="email" type="email" required placeholder="Email" aria-label="Email" /><textarea class="${inp} h-28" name="message" required placeholder="${/[а-яё]/i.test(p.button) ? 'Сообщение' : 'Message'}" aria-label="Message"></textarea><input class="hidden" name="_gotcha" /><button type="submit" class="${BTN}">${e(p.button)}</button><p data-status></p></form></section>` } },
  detail: { label: 'Подробности', group: 'Макет и свой код', hint: 'Details page for one card. Add a cart price to sell it',
    defaults: { title: 'Item title', subtitle: '', image: '', body: 'Describe this item in detail.', price: '', cartPrice: '', button: 'Back', buttonLink: '/' },
    fields: [{ k: 'title', l: 'Название' }, { k: 'subtitle', l: 'Мелкая подпись' }, { k: 'image', l: 'Фото', t: 'image' }, { k: 'body', l: 'Текст (Markdown)', t: 'long' }, { k: 'price', l: 'Цена текстом' }, { k: 'cartPrice', l: 'Цена для корзины (число)', t: 'number' }, { k: 'button', l: 'Текст кнопки' }, { k: 'buttonLink', l: 'Куда ведёт кнопка', t: 'link' }],
    markup: p => { const cp = money(p.cartPrice)
      return `<section class="${W} grid md:grid-cols-2 gap-10 items-start"><img data-f="image" src="${e(p.image || ph(p.title))}" alt="${e(p.title)}" class="${R} w-full h-72 md:h-[26rem] object-cover" /><div>${p.subtitle ? `<span class="text-sm ${ACC}">${e(p.subtitle)}</span>` : ''}<h1 class="mt-1 text-4xl font-bold">${e(p.title)}</h1>${p.price ? `<div class="mt-3 text-2xl font-semibold ${ACC}">${e(p.price)}</div>` : ''}${paras(p.body)}<div class="mt-8 flex flex-wrap gap-3">${cp ? `<button type="button" ${cartAttrs(slug(p.title || 'item'), p.title, cp, p.image)} class="${BTN}">Add to cart</button>` : ''}<a href="${e(href(p.buttonLink))}" class="${cp ? `inline-block px-6 py-3 ${RB} border border-[color:var(--accent)] ${ACC} font-medium` : BTN}">${e(p.button)}</a></div></div></section>` } },
  split: { label: 'Фото и текст', group: 'Основные', hint: 'Photo next to text, on either side',
    defaults: { heading: 'A section with a photo', body: 'Explain something in a few lines.', button: 'Learn more', buttonLink: '/', image: '', side: 'right' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'body', l: 'Текст', t: 'long' }, { k: 'button', l: 'Текст кнопки' }, { k: 'buttonLink', l: 'Куда ведёт кнопка', t: 'link' }, { k: 'image', l: 'Фото', t: 'image' }, { k: 'side', l: 'Сторона фото', t: 'select', opts: [['right', 'Right'], ['left', 'Left']] }],
    markup: p => `<section class="${W} grid md:grid-cols-2 gap-10 items-center"><div class="${p.side === 'left' ? 'md:order-last' : ''}"><h2 class="text-3xl font-semibold">${e(p.heading)}</h2>${paras(p.body)}${p.button ? `<a href="${e(href(p.buttonLink))}" class="${BTN} mt-6">${e(p.button)}</a>` : ''}</div><img data-f="image" src="${e(p.image || ph(p.heading))}" alt="${e(p.heading)}" class="${R} w-full h-72 object-cover" /></section>` },
  image: { label: 'Фото', group: 'Основные', hint: 'One photo with a caption. Double-click it on the canvas to change it',
    defaults: { image: '', caption: '', link: '', size: 'normal' },
    fields: [{ k: 'image', l: 'Фото', t: 'image' }, { k: 'caption', l: 'Подпись' }, { k: 'link', l: 'Переход по клику', t: 'link' }, { k: 'size', l: 'Ширина', t: 'select', opts: [['normal', 'Normal'], ['narrow', 'Narrow'], ['full', 'Full width']] }],
    markup: p => { const im = `<img data-f="image" src="${e(p.image || ph(p.caption || 'photo'))}" alt="${e(p.caption)}" class="w-full ${p.size === 'full' ? '' : R} object-cover max-h-[36rem]" />`
      return `<figure class="${p.size === 'full' ? '' : p.size === 'narrow' ? WN : W}">${p.link ? `<a href="${e(href(p.link))}">${im}</a>` : im}${p.caption ? `<figcaption class="mt-3 text-sm opacity-60 text-center">${e(p.caption)}</figcaption>` : ''}</figure>` } },
  button: { label: 'Кнопка', group: 'Основные', hint: 'A standalone button',
    defaults: { text: 'Click me', link: '/', align: 'center', style: 'solid' },
    fields: [{ k: 'text', l: 'Текст' }, { k: 'link', l: 'Переход', t: 'link' }, { k: 'align', l: 'Выравнивание', t: 'select', opts: [['center', 'Center'], ['left', 'Left'], ['right', 'Right']] }, { k: 'style', l: 'Стиль', t: 'select', opts: [['solid', 'Solid'], ['outline', 'Outline']] }],
    markup: p => `<div class="px-6 sm:px-10 py-6 max-w-[var(--w)] mx-auto ${p.align === 'left' ? 'text-left' : p.align === 'right' ? 'text-right' : 'text-center'}"><a href="${e(href(p.link))}" class="${p.style === 'outline' ? `inline-block px-6 py-3 ${RB} border border-[color:var(--accent)] ${ACC} font-medium hover:opacity-80 transition` : BTN}">${e(p.text)}</a></div>` },
  banner: { label: 'Объявление', group: 'Основные', hint: 'Thin bar with a message',
    defaults: { text: 'Free shipping this week', linkText: 'Shop now', link: '/' },
    fields: [{ k: 'text', l: 'Сообщение' }, { k: 'linkText', l: 'Текст ссылки' }, { k: 'link', l: 'Переход', t: 'link' }],
    markup: p => `<div class="bg-[var(--accent)] text-white text-center text-sm px-4 py-2">${e(p.text)} ${p.linkText ? `<a href="${e(href(p.link))}" class="underline font-medium ml-1">${e(p.linkText)}</a>` : ''}</div>` },
  steps: { label: 'Шаги', group: 'Карточки и списки', hint: 'Numbered how-it-works',
    defaults: { heading: 'How it works', items: L([{ title: 'Tell us', text: 'Share what you need.' }, { title: 'We plan', text: 'We prepare everything.' }, { title: 'You enjoy', text: 'Relax and see the results.' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Шаги', t: 'list', sub: [{ k: 'title', l: 'Название' }, { k: 'text', l: 'Текст', t: 'long' }], add: { title: 'Step', text: 'Describe it.' } }],
    markup: p => `<section class="${W}">${head(p)}<ol class="grid md:grid-cols-3 gap-8">${items(p.items).map((i, n) => `<li><span class="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-[color:var(--accent)] ${ACC} font-semibold">${n + 1}</span><h3 class="mt-4 font-semibold">${e(i.title)}</h3><p class="mt-2 text-sm opacity-70">${e(i.text)}</p></li>`).join('')}</ol></section>` },
  logos: { label: 'Логотипы', group: 'Карточки и списки', hint: 'Row of partner logos or names',
    defaults: { heading: 'Trusted by', items: L([{ name: 'Acme', image: '' }, { name: 'Globex', image: '' }, { name: 'Initech', image: '' }, { name: 'Umbrella', image: '' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Логотипы', t: 'list', sub: [{ k: 'name', l: 'Имя' }, { k: 'image', l: 'Логотип', t: 'image' }], add: { name: 'Company', image: '' } }],
    markup: p => `<section class="${W} !py-10 text-center"><p class="text-sm opacity-60">${e(p.heading)}</p><div class="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 opacity-80">${items(p.items).map((i, n) => i.image ? `<img data-f="items.${n}.image" src="${e(i.image)}" alt="${e(i.name)}" class="h-8 w-auto" />` : `<span class="text-lg font-semibold tracking-wide">${e(i.name)}</span>`).join('')}</div></section>` },
  video: { label: 'Видео', group: 'Медиа и формы', hint: 'YouTube, Vimeo or .mp4',
    defaults: { heading: 'Watch the film', url: '' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'url', l: 'Ссылка на видео' }],
    markup: p => { const v = embed(p.url); return `<section class="${WN}">${p.heading ? head(p) : ''}<div class="aspect-video overflow-hidden ${R} border ${LINE} bg-[var(--surface)]">${!v ? '<div class="h-full flex items-center justify-center text-sm opacity-60">Paste a YouTube, Vimeo or .mp4 link</div>' : v.k === 'i' ? `<iframe src="${e(v.src)}" title="${e(p.heading || 'Video')}" class="h-full w-full" allow="fullscreen; autoplay; encrypted-media"></iframe>` : `<video src="${e(v.src)}" controls class="h-full w-full"></video>`}</div></section>` } },
  map: { label: 'Карта', group: 'Медиа и формы', hint: 'Google Map for an address',
    defaults: { heading: 'Find us', address: 'Eiffel Tower, Paris', height: '360' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'address', l: 'Адрес' }, { k: 'height', l: 'Высота (px)', t: 'number' }],
    markup: p => `<section class="${W}">${p.heading ? head(p) : ''}<iframe src="${e('https://www.google.com/maps?q=' + encodeURIComponent(p.address || 'Paris') + '&output=embed')}" title="Map" loading="lazy" class="w-full ${R} border ${LINE}" style="height:${num(p.height) || 360}px"></iframe></section>` },
  newsletter: { label: 'Подписка', group: 'Медиа и формы', hint: 'Email signup box. Connect it in Site settings > Forms',
    defaults: { heading: 'Stay in the loop', text: 'One short email a month. No spam.', placeholder: 'you@example.com', button: 'Subscribe' },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'text', l: 'Текст' }, { k: 'placeholder', l: 'Подсказка в поле' }, { k: 'button', l: 'Текст кнопки' }],
    markup: p => `<section class="${W}"><div class="${R} border ${LINE} bg-[var(--surface)] p-8 sm:p-12 text-center"><h2 class="text-2xl font-semibold">${e(p.heading)}</h2><p class="mt-2 opacity-70">${e(p.text)}</p><form data-form="newsletter" class="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto"><input name="email" type="email" required class="flex-1 p-3 ${RB} bg-[var(--bg)] border ${LINE}" placeholder="${e(p.placeholder)}" aria-label="Email" /><input class="hidden" name="_gotcha" /><button type="submit" class="${BTN}">${e(p.button)}</button></form><p data-status></p></div></section>` },
  socials: { label: 'Соцсети', group: 'Медиа и формы', hint: 'Row of link pills',
    defaults: { heading: 'Follow us', items: L([{ label: 'Instagram', link: 'https://instagram.com' }, { label: 'Twitter', link: 'https://twitter.com' }, { label: 'YouTube', link: 'https://youtube.com' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'items', l: 'Ссылки', t: 'list', sub: [{ k: 'label', l: 'Подпись' }, link('link')], add: { label: 'Link', link: 'https://' } }],
    markup: p => `<section class="${W} !py-10 text-center">${p.heading ? `<p class="text-sm opacity-60">${e(p.heading)}</p>` : ''}<div class="mt-4 flex flex-wrap justify-center gap-3">${items(p.items).map(i => `<a href="${e(href(i.link))}" class="px-4 py-2 ${RB} border ${LINE} bg-[var(--surface)] text-sm hover:border-[color:var(--accent)] transition">${e(i.label)}</a>`).join('')}</div></section>` },
  free: { label: 'Свободный холст', group: 'Макет и свой код', hint: 'Place text, photos, buttons and shapes anywhere. Drag and resize them right on the canvas',
    defaults: { height: '420', items: L([{ kind: 'text', text: 'Drag me anywhere', x: '8', y: '60', w: '50', h: '80', size: '40', color: '', link: '', image: '', radius: '0' }, { kind: 'image', text: '', x: '60', y: '40', w: '32', h: '260', size: '', color: '', link: '', image: '', radius: '16' }, { kind: 'button', text: 'Click me', x: '8', y: '200', w: '20', h: '48', size: '', color: '', link: '/contact', image: '', radius: '10' }]) },
    fields: [{ k: 'height', l: 'Высота холста (px)', t: 'number' }, { k: 'items', l: 'Элементы', t: 'list', sub: [{ k: 'kind', l: 'Тип', t: 'select', opts: [['text', 'Text'], ['image', 'Image'], ['button', 'Button'], ['shape', 'Shape']] }, { k: 'text', l: 'Текст' }, { k: 'image', l: 'Фото', t: 'image' }, link('link'), { k: 'x', l: 'Позиция по X (%)', t: 'number' }, { k: 'y', l: 'Позиция по Y (px)', t: 'number' }, { k: 'w', l: 'Ширина (%)', t: 'number' }, { k: 'h', l: 'Высота (px)', t: 'number' }, { k: 'size', l: 'Размер шрифта (px)', t: 'number' }, { k: 'color', l: 'Цвет', t: 'color' }, { k: 'radius', l: 'Скругление (px)', t: 'number' }], add: { kind: 'text', text: 'New text', x: '10', y: '20', w: '30', h: '60', size: '24', color: '', link: '', image: '', radius: '0' } }],
    markup: p => `<section class="relative w-full overflow-hidden" style="height:${num(p.height) || 420}px">${items(p.items).map((i, n) => free(i, n)).join('')}</section>` },
  spacer: { label: 'Отступ / линия', group: 'Макет и свой код', hint: 'Empty space with an optional line',
    defaults: { height: '48', line: 'none' },
    fields: [{ k: 'height', l: 'Высота (px)', t: 'number' }, { k: 'line', l: 'Линия', t: 'select', opts: [['none', 'No line'], ['line', 'Show line']] }],
    markup: p => `<div class="px-6 sm:px-10 max-w-[var(--w)] mx-auto flex items-center" style="height:${num(p.height) || 48}px">${p.line === 'line' ? `<div class="w-full border-t ${LINE}"></div>` : ''}</div>` },
  html: { label: 'Свой HTML', group: 'Макет и свой код', hint: 'Paste your own HTML. Scripts run only in the exported site',
    defaults: { code: '<div class="px-6 py-10 text-center">Your HTML here</div>' },
    fields: [{ k: 'code', l: 'HTML', t: 'long' }],
    markup: p => `<div data-raw>${p.code}</div>` },
  form: { label: 'Конструктор форм', group: 'Медиа и формы', hint: 'Booking, quote or any custom form: choose the fields',
    defaults: { heading: 'Book a table', text: 'Fill in the form and we will confirm by email.', button: 'Send request', items: L([{ label: 'Имя', type: 'text', required: 'yes', options: '' }, { label: 'Email', type: 'email', required: 'yes', options: '' }, { label: 'Телефон', type: 'tel', required: 'no', options: '' }, { label: 'Date', type: 'date', required: 'yes', options: '' }, { label: 'Guests', type: 'number', required: 'no', options: '' }, { label: 'Notes', type: 'textarea', required: 'no', options: '' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'text', l: 'Текст' }, { k: 'button', l: 'Текст кнопки' }, { k: 'items', l: 'Поля', t: 'list', sub: [{ k: 'label', l: 'Подпись' }, { k: 'type', l: 'Тип', t: 'select', opts: [['text', 'Text'], ['email', 'Email'], ['tel', 'Phone'], ['number', 'Number'], ['date', 'Date'], ['textarea', 'Long text'], ['select', 'Dropdown'], ['checkbox', 'Checkbox']] }, { k: 'required', l: 'Обязательное', t: 'select', opts: [['no', 'No'], ['yes', 'Yes']] }, { k: 'options', l: 'Варианты списка (через запятую)' }], add: { label: 'Field', type: 'text', required: 'no', options: '' } }],
    markup: p => { const inp = `w-full p-3 ${RB} bg-[var(--surface)] border ${LINE}`
      const fl = items(p.items).map((i, n) => { const nm = slug(i.label || 'field' + n).replace(/-/g, '_'), req = i.required === 'yes' ? ' required' : ''
        if (i.type === 'textarea') return `<label class="grid gap-1 text-sm">${e(i.label)}<textarea class="${inp} h-28" name="${nm}"${req}></textarea></label>`
        if (i.type === 'select') return `<label class="grid gap-1 text-sm">${e(i.label)}<select class="${inp}" name="${nm}"${req}>${(i.options || '').split(',').map(o => o.trim()).filter(Boolean).map(o => `<option value="${e(o)}">${e(o)}</option>`).join('')}</select></label>`
        if (i.type === 'checkbox') return `<label class="flex items-center gap-2 text-sm"><input type="checkbox" name="${nm}"${req} />${e(i.label)}</label>`
        return `<label class="grid gap-1 text-sm">${e(i.label)}<input class="${inp}" type="${['email', 'tel', 'number', 'date'].includes(i.type) ? i.type : 'text'}" name="${nm}"${req} /></label>` }).join('')
      return `<section class="${WN}">${head(p, 'text')}<form data-form="${slug(p.heading || 'form')}" class="grid gap-4">${fl}<input class="hidden" name="_gotcha" /><button type="submit" class="${BTN}">${e(p.button)}</button><p data-status></p></form></section>` } },
  breadcrumbs: { label: 'Хлебные крошки', group: 'Макет и свой код', hint: 'Home / Section / Page trail',
    defaults: { items: L([{ label: 'Home', link: '/' }, { label: 'Section', link: '/' }, { label: 'This page', link: '' }]) },
    fields: [{ k: 'items', l: 'Путь', t: 'list', sub: [{ k: 'label', l: 'Подпись' }, link('link')], add: { label: 'Page', link: '' } }],
    markup: p => `<nav aria-label="Breadcrumb" class="px-6 sm:px-10 max-w-[var(--w)] mx-auto pt-6 text-sm opacity-70"><ol class="flex flex-wrap gap-2">${items(p.items).map((i, n, a) => `<li class="flex gap-2">${i.link && n < a.length - 1 ? `<a href="${e(href(i.link))}" class="hover:underline">${e(i.label)}</a>` : `<span aria-current="page">${e(i.label)}</span>`}${n < a.length - 1 ? '<span aria-hidden="true">/</span>' : ''}</li>`).join('')}</ol></nav>` },
  language: { label: 'Выбор языка', group: 'Макет и свой код', hint: 'Links between translated pages (duplicate a page and translate it)',
    defaults: { items: L([{ label: 'EN', link: '/' }]) },
    fields: [{ k: 'items', l: 'Языки', t: 'list', sub: [{ k: 'label', l: 'Подпись' }, link('link')], add: { label: 'RU', link: '/' } }],
    markup: p => `<div class="px-6 sm:px-10 max-w-[var(--w)] mx-auto py-3 flex justify-end gap-2 text-sm">${items(p.items).map(i => `<a href="${e(href(i.link))}" class="px-3 py-1 ${RB} border ${LINE} hover:border-[color:var(--accent)]">${e(i.label)}</a>`).join('')}</div>` },
  products: { label: 'Товары', group: 'Магазин', hint: 'Product grid with Add to cart. Set up checkout in Site settings > Shop',
    defaults: { heading: 'Products', subtitle: 'Everything is ready to order.', currency: '$', button: 'Add to cart', cols: '3', items: L([{ id: 'item-one', title: 'Product one', text: 'Short description.', price: '49', image: '', link: '' }, { id: 'item-two', title: 'Product two', text: 'Short description.', price: '79', image: '', link: '' }, { id: 'item-three', title: 'Product three', text: 'Short description.', price: '99', image: '', link: '' }]) },
    fields: [{ k: 'heading', l: 'Заголовок' }, { k: 'subtitle', l: 'Подзаголовок' }, { k: 'currency', l: 'Значок валюты' }, { k: 'button', l: 'Текст кнопки' }, colsOpt, { k: 'items', l: 'Товары', t: 'list', sub: [{ k: 'title', l: 'Имя' }, { k: 'text', l: 'Описание', t: 'long' }, { k: 'price', l: 'Цена (число)', t: 'number' }, { k: 'image', l: 'Фото', t: 'image' }, { k: 'link', l: 'Страница подробностей', t: 'link' }], add: { id: '', title: 'New product', text: 'Description', price: '10', image: '', link: '' } }],
    markup: p => `<section class="${W}">${head(p, 'subtitle')}<div class="grid ${cols(p.cols)} gap-6">${items(p.items).map((i, n) => `<div class="${CARD} flex flex-col"><a href="${e(href(i.link))}" class="block"><img data-f="items.${n}.image" src="${e(i.image || ph(i.title))}" alt="${e(i.title)}" class="h-52 w-full object-cover" /></a><div class="p-5 flex flex-col flex-1"><div class="flex items-start justify-between gap-3"><h3 class="font-semibold">${e(i.title)}</h3><span class="${ACC} font-semibold whitespace-nowrap">${e(p.currency)}${e(i.price)}</span></div><p class="mt-2 text-sm opacity-70 flex-1">${e(i.text)}</p><button type="button" ${cartAttrs(i.id || slug(i.title || 'item') + n, i.title, money(i.price), i.image)} class="${BTN} mt-4 w-full text-center">${e(p.button)}</button></div></div>`).join('')}</div></section>` },
}

export const features = [
  { id: 'contact', label: 'Contact form on the home page', block: 'contact' },
  { id: 'testimonials', label: 'Отзывы', block: 'testimonials' },
  { id: 'stats', label: 'Цифры', block: 'stats' },
  { id: 'faq', label: 'Вопросы и ответы', block: 'faq' },
  { id: 'animations', label: 'Scroll animations on all sections', block: '' },
]
export const fonts: { label: string; value: string; g?: string }[] = [
  { label: 'System sans', value: 'system-ui, sans-serif' }, { label: 'Georgia serif', value: 'Georgia, serif' }, { label: 'Monospace', value: 'ui-monospace, monospace' }, { label: 'Humanist', value: "'Trebuchet MS', sans-serif" }, { label: 'Rounded', value: "ui-rounded, 'Segoe UI', sans-serif" },
  { label: 'Inter', value: "'Inter', sans-serif", g: 'Inter:wght@400;500;600;700' }, { label: 'Poppins', value: "'Poppins', sans-serif", g: 'Poppins:wght@400;500;600;700' }, { label: 'Montserrat', value: "'Montserrat', sans-serif", g: 'Montserrat:wght@400;500;600;700' },
  { label: 'Space Grotesk', value: "'Space Grotesk', sans-serif", g: 'Space+Grotesk:wght@400;500;700' }, { label: 'DM Sans', value: "'DM Sans', sans-serif", g: 'DM+Sans:wght@400;500;700' }, { label: 'Raleway', value: "'Raleway', sans-serif", g: 'Raleway:wght@400;600;700' }, { label: 'Nunito', value: "'Nunito', sans-serif", g: 'Nunito:wght@400;600;700' },
  { label: 'Playfair Display', value: "'Playfair Display', serif", g: 'Playfair+Display:wght@400;600;700' }, { label: 'Lora', value: "'Lora', serif", g: 'Lora:wght@400;600;700' }, { label: 'DM Serif Display', value: "'DM Serif Display', serif", g: 'DM+Serif+Display' }, { label: 'Merriweather', value: "'Merriweather', serif", g: 'Merriweather:wght@400;700' }, { label: 'Roboto Mono', value: "'Roboto Mono', monospace", g: 'Roboto+Mono:wght@400;600' },
]

// ---- Blocks and pages ----
type PV = string | Item[]
export type BD = [type: string, props?: Record<string, PV>, style?: P, ref?: string]
const conv = (pr: Record<string, PV> = {}): P => Object.fromEntries(Object.entries(pr).map(([k, v]) => [k, typeof v === 'string' ? v : L(v)]))
export function makeBlocks(q: Project, specs: BD[]): [Block[], Record<string, number>] {
  const used = new Set(q.pages.flatMap(g => g.blocks.map(b => b.id))), seq = { ...q.seq }
  const out = specs.map(([type, props = {}, style = {}, ref]) => { let n = (seq[type] ?? 0) + 1; while (used.has(type + n)) n++; seq[type] = n; used.add(type + n); return { id: type + n, type, style: { ...style }, props: { ...components[type].defaults, ...conv(props) }, ...(ref ? { ref } : {}) } })
  return [out, seq]
}
export const readItems = (type: string, k: string, v = '') => items(v, components[type]?.legacy?.[k])
export const navAdd = (s: string, label: string, to: string) => L([...items(s, navLegacy), { label, link: to }])
export const navRemove = (s: string, to: string) => L(items(s, navLegacy).filter(i => i.link !== to))

export const effective = (p: Project, b: Block): Block => { const s = b.ref ? p.shared[b.ref] : undefined; return s ? { ...b, type: s.type, props: s.props, style: s.style } : b }
// Shared sections (like Webflow symbols) are expanded into plain blocks before rendering or exporting
export const resolveShared = (p: Project): Project => ({ ...p, pages: p.pages.map(g => ({ ...g, blocks: g.blocks.map(b => effective(p, b)) })) })
export function mapProps(q: Project, fn: (type: string, props: P) => P): Project {
  return { ...q, pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(b => (b.ref && q.shared[b.ref] ? b : { ...b, props: fn(b.type, b.props) })) })), shared: Object.fromEntries(Object.entries(q.shared).map(([k, s]) => [k, { ...s, props: fn(s.type, s.props) }])) }
}
// Point every link that targeted `from` somewhere else (used when a page path changes or the page is deleted)
export function retarget(p: Project, from: string, to: string): Project {
  const fix = (v: string) => {
    if (v === from) return to
    if (v.startsWith('[')) { try { const a = JSON.parse(v); if (Array.isArray(a)) return JSON.stringify(a.map((o: Item) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, x === from ? to : x])))) } catch { /* not JSON */ } }
    return v
  }
  return mapProps(p, (_t, pr) => Object.fromEntries(Object.entries(pr).map(([k, v]) => [k, fix(v)])))
}

// A card was turned into its own page: navbar + detail + footer, copied from the page the card lives on
export function addDetailPage(q: Project, from: Page, it: Item): [Project, string, string] {
  const name = it.title || 'Details'
  let path = '/' + slug(name); while (q.pages.some(g => g.path === path)) path += '-2'
  let id = slug(name); while (q.pages.some(g => g.id === id)) id += '-2'
  const spec = (t: string): BD[] => { const raw = from.blocks.find(x => x.type === t) ?? q.pages.flatMap(g => g.blocks).find(x => x.type === t); if (!raw) return []; const b = effective(q, raw); return [[t, b.props, b.style, raw.ref]] }
  const specs: BD[] = [...spec('navbar'), ['breadcrumbs', { items: [{ label: 'Home', link: '/' }, { label: from.name, link: from.path }, { label: name, link: '' }] }], ['detail', { title: name, image: it.image ?? '', body: it.text ?? '', price: it.price ?? '', button: it.buy ? 'Buy now' : 'Back', buttonLink: it.buy || from.path }], ...spec('footer')]
  const [blocks, seq] = makeBlocks(q, specs)
  return [{ ...q, seq, pages: [...q.pages, { id, name, path, lang: '', title: '', description: '', blocks }] }, path, id]
}


const mapStr = (v: string, fn: (s: string) => string): string => {
  if (v.startsWith('[')) { try { const a = JSON.parse(v); if (Array.isArray(a)) return JSON.stringify(a.map((o: Item) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, typeof x === 'string' ? fn(x) : x])))) } catch { /* plain text */ } }
  return fn(v)
}
// Copy every page into a language folder (/ru, /ru/about ...): links are rewritten, shared sections are copied,
// and every page gets a language switcher that links to its translations.
export function addLanguage(q: Project, code: string): Project {
  if (q.pages.some(g => g.lang === code)) return q
  const src = q.pages.filter(g => !g.lang), prefix = '/' + code, paths = new Set(src.map(g => g.path))
  const loc = (v: string) => (paths.has(v) ? (v === '/' ? prefix : prefix + v) : v)
  const fix = (pr: P): P => Object.fromEntries(Object.entries(pr).map(([k, v]) => [k, mapStr(v, loc)]))
  const keyMap: Record<string, string> = {}, shared = { ...q.shared }
  for (const [k, s] of Object.entries(q.shared)) { keyMap[k] = `${k}-${code}`; shared[keyMap[k]] = { ...s, props: fix(s.props) } }
  let cur: Project = { ...q, shared }, made: Page[] = []
  for (const g of src) {
    const specs = g.blocks.map(b => (b.ref ? [b.type, {}, {}, keyMap[b.ref]] : [b.type, fix(b.props), b.style]) as BD)
    const [blocks, seq] = makeBlocks({ ...cur, pages: [...cur.pages, ...made] }, specs)
    cur = { ...cur, seq }
    made = [...made, { id: `${g.id}-${code}`, name: g.name, path: loc(g.path), lang: code, title: g.title, description: g.description, blocks }]
  }
  const all: Page[] = [...q.pages, ...made], base = (q.site.lang || 'en').toUpperCase(), langs = [...new Set(all.map(g => g.lang).filter(Boolean))]
  const out: Page[] = []
  let work: Project = { ...cur, pages: all }
  for (const g of all) {
    const s = src.find(x => x.id === g.id || langs.some(l => g.id === `${x.id}-${l}`))
    const peers = s ? [s, ...langs.map(l => all.find(x => x.id === `${s.id}-${l}`))].filter((x): x is Page => !!x) : [g]
    const [[sw], seq] = makeBlocks(work, [['language', { items: peers.map(x => ({ label: x.lang ? x.lang.toUpperCase() : base, link: x.path })) }]])
    work = { ...work, seq }
    out.push({ ...g, blocks: [sw, ...g.blocks.filter(b => b.type !== 'language')] })
  }
  return { ...work, pages: out }
}

// ---- Template Registry ----
export const categories = ['Travel', 'Restaurant', 'E-commerce', 'Portfolio', 'Business', 'Blog', 'Blank']
const CAT: Record<string, { cards: string; sub: string; link: string; perks: string; perk: [string, string][]; stats: [string, string][]; about: string; contact: string }> = {
  Travel: { cards: 'Популярные туры', sub: 'Поездки с местными гидами.', link: 'Подробнее', perks: 'Почему с нами', perk: [['Малые группы', 'До 12 человек.'], ['Местные гиды', 'Знают каждую тропу.'], ['Гибкая бронь', 'Даты можно перенести.']], stats: [['120+', 'направлений'], ['8000', 'туристов'], ['10', 'лет работы'], ['4.9', 'оценка']], about: 'О компании', contact: 'Расскажите, куда хотите поехать.' },
  Restaurant: { cards: 'Из нашего меню', sub: 'Готовим из свежих продуктов.', link: 'Подробнее', perks: 'Что нас отличает', perk: [['Местные продукты', 'От фермеров рядом.'], ['Открытая кухня', 'Всё на виду.'], ['Банкеты', 'От 10 до 60 гостей.']], stats: [['15', 'лет'], ['40', 'блюд'], ['4.8', 'оценка'], ['24', 'места']], about: 'О нас', contact: 'Забронируйте столик.' },
  'E-commerce': { cards: 'Хиты продаж', sub: 'Вещи, которые служат долго.', link: 'Подробнее', perks: 'Почему мы', perk: [['Доставка', 'По всему Кыргызстану.'], ['Возврат', 'В течение 14 дней.'], ['Оплата', 'Удобным способом.']], stats: [['5000', 'заказов'], ['4.8', 'оценка'], ['14', 'дней на возврат'], ['7', 'областей']], about: 'О магазине', contact: 'Поможем выбрать.' },
  Portfolio: { cards: 'Избранные работы', sub: 'Несколько проектов.', link: 'Подробнее', perks: 'Что делаю', perk: [['Дизайн', 'Понятные интерфейсы.'], ['Разработка', 'Быстрые сайты.'], ['Стратегия', 'С чего начать.']], stats: [['60+', 'проектов'], ['9', 'лет'], ['25', 'клиентов'], ['3', 'награды']], about: 'Обо мне', contact: 'Обсудим ваш проект.' },
  Business: { cards: 'Решения', sub: 'Выберите своё.', link: 'Подробнее', perks: 'Почему выбирают нас', perk: [['Быстрый старт', 'Запуск за час.'], ['Безопасность', 'Данные защищены.'], ['Поддержка', 'Отвечают люди.']], stats: [['2000', 'команд'], ['99.9%', 'аптайм'], ['40', 'интеграций'], ['24/7', 'поддержка']], about: 'О нас', contact: 'Напишите нам.' },
  Blog: { cards: 'Новые статьи', sub: 'Истории и заметки.', link: 'Подробнее', perks: 'Почему читают', perk: [['Честно', 'Только из опыта.'], ['Полезно', 'Практичные советы.'], ['Коротко', 'Пять минут на статью.']], stats: [['120', 'статей'], ['8000', 'читателей'], ['4', 'года'], ['2', 'автора']], about: 'О блоге', contact: 'Пришлите свою историю.' },
  Blank: { cards: '', sub: '', link: '', perks: '', perk: [], stats: [], about: '', contact: '' },
}
type Spec = { id: string; name: string; category: string; blurb: string; theme: [string, string, string]; brand: string; hero: [string, string, string]; cards: [string, string, string][]; about: string; mid?: BD[] }
const img = (s: string, w = 800, h = 600) => `https://picsum.photos/seed/${slug(s)}/${w}/${h}`
type SitePage = { name: string; path: string; blocks: BD[] }
function site(o: Spec): SitePage[] {
  const c = CAT[o.category], links = [{ label: 'Главная', link: '/' }, { label: 'О нас', link: '/about' }, { label: 'Контакты', link: '/contact' }], shop = o.category === 'E-commerce'
  const nav: BD = ['navbar', { brand: o.brand, links, cta: 'Связаться', ctaLink: '/contact' }, {}, 'nav'], foot: BD = ['footer', { text: `© 2026 ${o.brand}`, links }, {}, 'foot']
  const cards = o.cards.map(([title, text, price], n) => ({ title, text, price, image: img(o.id + title), link: `/${o.id}-${n + 1}` }))
  const cta: BD = ['cta', { heading: 'Готовы начать?', text: c.contact, button: 'Связаться', buttonLink: '/contact' }]
  const crumb = (name: string): BD => ['breadcrumbs', { items: [{ label: 'Главная', link: '/' }, { label: c.cards, link: '/' }, { label: name, link: '' }] }]
  const list: BD = shop ? ['products', { heading: c.cards, subtitle: c.sub, currency: 'сом ', items: cards.map(x => ({ id: x.link.slice(1), title: x.title, text: x.text, price: x.price.replace(/[^\d.]/g, ''), image: x.image, link: x.link })) }] : ['cards', { heading: c.cards, subtitle: c.sub, linkText: c.link, items: cards }]
  return [
    { name: 'Главная', path: '/', blocks: [nav, ['hero', { title: o.hero[0], subtitle: o.hero[1], button: o.hero[2], buttonLink: '/contact', image: img(o.brand, 1000, 800) }], list, ['features', { heading: c.perks, items: c.perk.map(([title, text]) => ({ title, text })) }], ...(o.mid ?? []), cta, foot] },
    { name: 'О нас', path: '/about', blocks: [nav, ['text', { heading: c.about, body: o.about }], ['stats', { items: c.stats.map(([value, label]) => ({ value, label })) }], cta, foot] },
    { name: 'Контакты', path: '/contact', blocks: [nav, ['contact', { heading: 'Связаться с нами', subtitle: c.contact, button: 'Отправить', email: 'info@example.kg', phone: '+996 700 000 000', address: 'Бишкек' }], foot] },
    ...cards.map((x): SitePage => ({ name: x.title, path: x.link, blocks: [nav, crumb(x.title), ['detail', { title: x.title, subtitle: c.cards, image: x.image, body: `${x.text}\n\n${o.hero[1]}`, price: x.price, cartPrice: shop ? x.price.replace(/[^\d.]/g, '') : '', button: 'Назад', buttonLink: '/' }], cta, foot] })),
  ]
}
const S = (o: Spec) => ({ id: o.id, name: o.name, category: o.category, blurb: o.blurb, theme: { accent: o.theme[0], bg: o.theme[1], text: o.theme[2] }, pages: site(o) })
export const templates: ReturnType<typeof S>[] = [
  S({ id: 'voyage', name: 'Voyage', category: 'Travel', blurb: 'Dark, adventurous tour operator', theme: ['#8b5cf6', '#0c0a14', '#f3f0ff'], brand: 'Voyage', hero: ['Найдите свой горизонт', 'Туры малыми группами.', 'Подобрать тур'], cards: [['Иссык-Куль', '5 дней у озера и в ущельях.', '25 000 сом'], ['Сон-Куль', 'Юрты, кони и звёзды.', '18 000 сом'], ['Ала-Арча', 'Горный треккинг на день.', '2 500 сом']], about: 'Мы начинали с одной машины, а теперь водим группы по всей стране.' }),
  S({ id: 'wanderly', name: 'Wanderly', category: 'Travel', blurb: 'Light, airy beach and city breaks', theme: ['#0ea5e9', '#f8fafc', '#0f172a'], brand: 'Wanderly', hero: ['Выходные, которые запомнятся', 'Короткие поездки под ключ.', 'Смотреть туры'], cards: [['Бухара и Самарканд', '4 дня древних городов.', '32 000 сом'], ['Алматы на выходные', 'Горы и город.', '9 000 сом'], ['Арсланбоб', 'Ореховые леса и водопады.', '11 000 сом']], about: 'Вы выбираете направление, мы берём остальное.' }),
  S({ id: 'bistro', name: 'Bistro', category: 'Restaurant', blurb: 'Warm, dark neighbourhood restaurant', theme: ['#e11d74', '#16110f', '#f5ede6'], brand: 'Bistro Nord', hero: ['Ужин, ради которого стоит прийти', 'Сезонное меню и открытый огонь.', 'Забронировать стол'], cards: [['Печёный порей', 'Копчёное масло и орехи.', '380 сом'], ['Форель на дровах', 'С молодым картофелем.', '850 сом'], ['Медовый тарт', 'С морской солью.', '320 сом']], about: 'Готовим на огне и меняем меню по сезону.', mid: [['gallery', { heading: 'Наш зал' }]] }),
  S({ id: 'sakura', name: 'Sakura', category: 'Restaurant', blurb: 'Bright, minimal sushi bar', theme: ['#dc2626', '#fffaf5', '#2a1a14'], brand: 'Sakura Sushi', hero: ['Свежо, просто, точно', 'Суши-бар в центре города.', 'Забронировать место'], cards: [['Омакасе сет', '12 кусочков от шефа.', '1 900 сом'], ['Лосось абури', 'С соусом юдзу.', '520 сом'], ['Матча парфе', 'С кунжутом.', '300 сом']], about: 'Рыбу получаем каждое утро.' }),
  S({ id: 'shopfront', name: 'Shopfront', category: 'E-commerce', blurb: 'Dark minimalist online store', theme: ['#7c3aed', '#101014', '#ededf2'], brand: 'Shopfront', hero: ['Сделано надолго', 'Вещи от небольших мастерских.', 'В каталог'], cards: [['Дорожная сумка', 'Плотный холст и кожа.', '4500'], ['Керамический дриппер', 'Ручная глазурь.', '1200'], ['Шерстяной плед', 'Мягкий и тёплый.', '3500']], about: 'Работаем с мастерами напрямую.' }),
  S({ id: 'atelier', name: 'Atelier', category: 'E-commerce', blurb: 'Light fashion and lifestyle boutique', theme: ['#059669', '#fafaf9', '#1c1917'], brand: 'Atelier', hero: ['Тихая одежда, громкое качество', 'Небольшая вневременная коллекция.', 'Смотреть коллекцию'], cards: [['Льняная рубашка', 'Свободный крой.', '2900'], ['Широкие брюки', 'Высокая посадка.', '3400'], ['Шерстяное пальто', 'С полной подкладкой.', '11000']], about: 'Делаем меньше вещей, но лучше.' }),
  S({ id: 'folio', name: 'Folio', category: 'Portfolio', blurb: 'Dark portfolio for designers and developers', theme: ['#a78bfa', '#0d0d10', '#eeeef2'], brand: 'Alex Morgan', hero: ['Проектирую и создаю сайты', 'Избранные работы.', 'Смотреть проекты'], cards: [['Кошелёк Pulse', 'Редизайн мобильного банка.', ''], ['Панель Atlas', 'Аналитика для логистики.', ''], ['Бренд Northwind', 'Айдентика и сайт кофейни.', '']], about: 'Я дизайнер и разработчик, помогаю стартапам и малому бизнесу.' }),
  S({ id: 'studio', name: 'Studio', category: 'Portfolio', blurb: 'Light creative studio site', theme: ['#f97316', '#ffffff', '#18181b'], brand: 'Studio Nine', hero: ['Бренды, которые запоминают', 'Небольшая творческая студия.', 'Наши работы'], cards: [['Кофейня Fjord', 'Упаковка и айдентика.', ''], ['Lumen Energy', 'Сайт и дизайн-система.', ''], ['Oak and Ivy', 'Интерьер и навигация.', '']], about: 'Нас шестеро, и мы берём немного проектов сразу.' }),
  S({ id: 'launchpad', name: 'Launchpad', category: 'Business', blurb: 'SaaS landing with pricing and FAQ', theme: ['#6366f1', '#0b0d17', '#eef0ff'], brand: 'Launchpad', hero: ['Запускайте продукт быстрее', 'Рабочее пространство для команд.', 'Начать бесплатно'], cards: [['Стартапам', 'Шаблоны и автоматизация.', 'от 900 сом'], ['Агентствам', 'Все клиенты в одном месте.', 'от 2500 сом'], ['Компаниям', 'Выделенная поддержка.', 'по запросу']], about: 'Мы устали от десяти инструментов и собрали один.' }),
  S({ id: 'journal', name: 'Journal', category: 'Blog', blurb: 'Light editorial blog with posts', theme: ['#b45309', '#fffbf5', '#1c1917'], brand: 'The Journal', hero: ['Заметки о дизайне и путешествиях', 'Эссе и гиды с дороги.', 'Читать'], cards: [['Неспешное утро в Оше', 'Прогулка и лучший чай.', '4 марта'], ['Как мы планируем поездку', 'Наш чек-лист.', '18 февраля'], ['О маленьких отелях', 'Как их находить.', '30 января']], about: 'Маленький блог двух друзей.' }),
  { id: 'blank', name: 'Blank', category: 'Blank', blurb: 'Start from an empty page and drag in sections', theme: { accent: '#8b5cf6', bg: '#0e0e12', text: '#f3f0ff' }, pages: [{ name: 'Home', path: '/', blocks: [] as BD[] }] },
]

// Two quick sites: a QR menu for cafes and a one-page business card
for (const [id, cat, name] of [['t90-menu', 'Меню по QR', 'Кафе'], ['t91-card', 'Визитка', 'Визитка']]) {
  categories.splice(categories.indexOf('Blank'), 0, cat)
  const foot: BD = ['footer', { text: `© 2026 ${name}`, links: [] }, {}, 'foot']
  const blocks: BD[] = id === 't90-menu' ? [['navbar', { brand: name, links: [], cta: '' }, {}, 'nav'], ['qrmenu', {}], foot]
    : [['hero', { title: 'Ваше имя или компания', subtitle: 'Чем вы занимаетесь, одним предложением.', button: 'Написать', buttonLink: '#contact', image: '', layout: 'center' }],
      ['contact', { heading: 'Контакты', subtitle: 'Оставьте заявку или напишите нам.', button: 'Отправить', email: 'info@example.kg', phone: '+996 700 000 000', address: 'Бишкек' }],
      ['map', { heading: 'Где мы', address: 'Бишкек', height: '320' }], ['whatsapp', {}], foot]
  templates.push({ id, name, category: cat, blurb: cat, theme: { accent: '#b45309', bg: '#ffffff', text: '#1c1917' }, pages: [{ name: 'Главная', path: '/', blocks }] })
}

// Invitation, events, price list and portfolio
for (const [id, cat, name, main, buttonText] of [['t92-toy', 'Приглашение', 'Наш той', 'rsvp', 'Приду'], ['t93-afisha', 'Афиша', 'Афиша', 'rsvp', 'Записаться'], ['t94-price', 'Прайс по QR', 'Прайс', 'hours', ''], ['t95-works', 'Портфолио мастера', 'Мастер', 'works', '']]) {
  categories.splice(categories.indexOf('Blank'), 0, cat)
  const block: BD = id === 't94-price' ? ['qrmenu', { heading: 'Прайс и заявка', items: 'Стрижка|700\nМаникюр|800\nМойка|400', button: 'Оставить заявку' }]
    : main === 'works' ? ['works', {}] : ['rsvp', { button: buttonText, heading: id === 't93-afisha' ? 'Ближайшее событие' : 'Приглашаем на той' }]
  templates.push({ id, name, category: cat, blurb: cat, theme: { accent: '#9d174d', bg: '#fffaf7', text: '#2a1520' },
    pages: [{ name: 'Главная', path: '/', blocks: [['navbar', { brand: name, links: [], cta: '' }, {}, 'nav'], block, ['map', { heading: 'Где мы', address: 'Бишкек', height: '300' }], ['footer', { text: `© 2026 ${name}`, links: [] }, {}, 'foot']] }] })
}

// One-page links and a promotion page
for (const [id, cat, name] of [['t96-links', 'Ссылки для Instagram', 'Ссылки'], ['t97-promo', 'Страница акции', 'Акция']]) {
  categories.splice(categories.indexOf('Blank'), 0, cat)
  const block: BD = id === 't96-links' ? ['linklist', {}]
    : ['hero', { title: 'Скидка 20% до конца месяца', subtitle: 'Одно предложение и одна кнопка.', button: 'Получить скидку', buttonLink: 'https://wa.me/996700000000', image: '', layout: 'center' }]
  templates.push({ id, name, category: cat, blurb: cat, theme: { accent: '#7c3aed', bg: '#0f0b1a', text: '#f5f3ff' }, pages: [{ name: 'Главная', path: '/', blocks: [block] }] })
}

// Russian-language templates from the catalog: two layouts per business type
for (const [cat, a, b, accent, title, sub, button, heading, offers, perks] of catalog) {
  categories.splice(categories.indexOf('Blank'), 0, cat)
  const cards = offers.map(o => { const [name, text, price] = o.split('|'); return { title: name, text, price, image: img(cat + name), link: '' } })
  ;[a, b].forEach((brand, n) => {
    const links = [{ label: 'Главная', link: '/' }, { label: 'Контакты', link: '/contact' }]
    const nav: BD = ['navbar', { brand, links, cta: button, ctaLink: '/contact' }, {}, 'nav'], foot: BD = ['footer', { text: `© 2026 ${brand}`, links }, {}, 'foot']
    const hero: BD = ['hero', { title, subtitle: sub, button, buttonLink: '/contact', image: img(brand, 1000, 800) }]
    const list: BD = ['cards', { heading, subtitle: '', linkText: '', items: cards }]
    const why: BD = ['features', { heading: 'Почему мы', items: perks.map(t => ({ title: t, text: '' })) }]
    const cta: BD = ['cta', { heading: 'Остались вопросы?', text: 'Напишите нам, и мы ответим.', button: 'Связаться', buttonLink: '/contact' }]
    const book: BD = ['booking', { services: cards.map(c => c.title).join(', ') }]
    templates.push({ id: slug('t' + catalog.findIndex(x => x[0] === cat) + '-' + n), name: brand, category: cat, blurb: sub,
      theme: n ? { accent, bg: '#ffffff', text: '#17171c' } : { accent, bg: '#111015', text: '#f4f2f7' },
      pages: [{ name: 'Главная', path: '/', blocks: n ? [nav, hero, why, list, book, cta, foot] : [nav, hero, ['decor', { kind: 'crystals' }], list, why, book, cta, foot] },
        { name: 'Контакты', path: '/contact', blocks: [nav, ['contact', { heading: 'Связаться с нами', subtitle: sub, button: 'Отправить', email: 'info@example.kg', phone: '+996 700 000 000', address: 'Бишкек' }], foot] }] })
    if (!n) {
      const map: BD = ['map', { heading: 'Где мы', address: 'Бишкек', height: '300' }], hours: BD = ['hours', {}]
      const layouts: [string, BD[]][] = [['Лендинг', [nav, hero, why, list, cta, foot]], ['Сразу услуги', [nav, list, book, hours, foot]], ['С картой', [nav, hero, list, map, book, foot]], ['Мобильный', [nav, hero, list, ['whatsapp', {}], foot]]]
      layouts.forEach(([label, blocks], v) => templates.push({ id: `t${catalog.findIndex(x => x[0] === cat)}-v${v}`, name: `${brand} · ${label}`, category: cat, blurb: sub,
        theme: { accent, bg: v % 2 ? '#ffffff' : '#111015', text: v % 2 ? '#17171c' : '#f4f2f7' },
        pages: [{ name: 'Главная', path: '/', blocks }, { name: 'Контакты', path: '/contact', blocks: [nav, ['contact', { heading: 'Связаться с нами', subtitle: sub, button: 'Отправить', email: 'info@example.kg', phone: '+996 700 000 000', address: 'Бишкек' }], foot] }] }))
    }
  })
}

export function buildProject(name: string, templateId: string, accent: string, enabled: string[]): Project {
  const t = templates.find(x => x.id === templateId)!
  let q: Project = { id: uid(), name, category: t.category, templateId, theme: { ...t.theme, accent, font: fonts[0].value, head: '', radius: 'soft', width: 'normal', density: 'normal' }, features: enabled, schema: [], assets: [], overrides: {}, seq: {}, shared: {}, site: { lang: 'en', description: '', ogImage: '', analytics: '', headHtml: '', css: '', url: '', routing: 'clean', backend: { mode: 'node' }, forms: { provider: 'backend', endpoint: '', key: '', success: 'Thanks! Your message was sent.', error: 'Something went wrong. Please try again.' }, features: [], cookieText: 'We use cookies to improve your experience.', notFoundTitle: 'Page not found', notFoundText: 'The page you are looking for does not exist.', shop: { mode: 'form', currency: 'usd', thanks: 'Thank you! We received your order.' } }, pages: [] }
  for (const sp of t.pages) {
    const specs = [...sp.blocks]
    if (sp.path === '/') for (const f of features) if (enabled.includes(f.id) && f.block) { const at = specs.findIndex(s => s[0] === 'cta'); specs.splice(at < 0 ? Math.max(specs.length - 1, 0) : at, 0, [f.block]) }
    for (const [type, props = {}, style = {}, ref] of specs) if (ref && !q.shared[ref]) q = { ...q, shared: { ...q.shared, [ref]: { type, props: { ...components[type].defaults, ...conv(props) }, style: { ...style } } } }
    const [blocks, seq] = makeBlocks(q, specs)
    let id = slug(sp.name) || slug(sp.path) || 'home'; while (q.pages.some(g => g.id === id)) id += '-2'
    q = { ...q, seq, pages: [...q.pages, { id, name: sp.name, path: sp.path, lang: '', title: '', description: '', blocks }] }
  }
  if (templateId !== 'blank') q = { ...q, site: { ...q.site, lang: 'ru', forms: { ...q.site.forms, success: 'Спасибо! Заявка отправлена.', error: 'Не отправлено. Возможно, это время уже занято: выберите другое.' }, cookieText: 'Мы используем cookie.', notFoundTitle: 'Страница не найдена', notFoundText: 'Такой страницы нет.' } }
  if (enabled.includes('animations')) q = { ...q, pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(b => (b.type === 'navbar' || b.type === 'footer' ? b : { ...b, style: { ...b.style, anim: 'slide-up' } })) })) }
  return q
}
