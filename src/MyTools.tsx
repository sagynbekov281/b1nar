import { useState } from 'react'
import JSZip from 'jszip'
import QRCode from 'qrcode'
import { logoColors } from './quality'
import { templates } from './engine/registry'
import { buildProject } from './engine/registry'
import { previewSite } from './engine/preview'
import type { Project, Page, Block } from './engine/config'
import { FormDialog, type FormField } from './Dialogs'

export function Demo({ onClose }: { onClose: () => void }) {
  const list = templates.filter(t => t.id !== 'blank')
  const [id, setId] = useState(list[0].id)
  const t = list.find(x => x.id === id)!
  return <div className="h-screen flex flex-col gap-3 p-4">
    <div className="flex gap-2"><button className="btn" onClick={onClose}>Назад</button>
      <select className="input !w-80" value={id} onChange={e => setId(e.target.value)}>{list.map(x => <option key={x.id} value={x.id}>{x.category} · {x.name}</option>)}</select></div>
    <iframe title="Демо" sandbox="allow-scripts" className="flex-1 rounded-lg border border-zinc-800" srcDoc={previewSite(buildProject(t.name, t.id, t.theme.accent, []))} />
  </div>
}

type Preset = { name: string; blocks: Block[] }
const KEY = 'vwb-presets'
const load = (): Preset[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const uid = () => Math.random().toString(36).slice(2, 8)

export default function MyTools({ p, page, commit }: { p: Project; page: Page; commit: (fn: (q: Project) => Project) => void }) {
  const [presets, setPresets] = useState(load)
  const [dialog, setDialog] = useState<{ title: string; description: string; fields: FormField[]; onSubmit: (values: Record<string, string>) => void | Promise<void> } | null>(null)
  const store = (next: Preset[]) => { setPresets(next); try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { window.alert('Не хватает места в браузере') } }
  const save = () => {
    const blocks = page.blocks.map(b => (b.ref && p.shared[b.ref] ? { ...b, ref: undefined, props: p.shared[b.ref].props } : b)).filter(b => b.type !== 'navbar' && b.type !== 'footer')
    if (!blocks.length) return
    setDialog({ title: 'Сохранить заготовку', description: 'Эти блоки можно будет вставлять на другие страницы.', fields: [{ name: 'name', label: 'Название заготовки', placeholder: 'Например, Главный экран', required: true }], onSubmit: values => store([...presets, { name: values.name.trim(), blocks }]) })
  }
  const insert = (preset: Preset) => commit(q => ({ ...q, pages: q.pages.map(g => {
    if (g.id !== page.id) return g
    const at = g.blocks[g.blocks.length - 1]?.type === 'footer' ? g.blocks.length - 1 : g.blocks.length
    return { ...g, blocks: [...g.blocks.slice(0, at), ...preset.blocks.map(b => ({ ...b, id: b.type + uid() })), ...g.blocks.slice(at)] }
  }) }))
  const createLogo = (value: string) => {
    const brand = value.trim()
    if (!brand) return
    const safe = brand.slice(0, 24).replace(/[&<>"']/g, '')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${60 + safe.length * 17}" height="48"><rect width="48" height="48" rx="${Math.random() > 0.5 ? 24 : 12}" fill="${p.theme.accent}"/><text x="24" y="33" font-family="sans-serif" font-size="26" font-weight="700" fill="#fff" text-anchor="middle">${safe[0]?.toUpperCase() ?? ''}</text><text x="58" y="32" font-family="sans-serif" font-size="24" font-weight="700" fill="${p.theme.text}">${safe}</text></svg>`
    const url = 'data:image/svg+xml,' + encodeURIComponent(svg)
    commit(q => {
      const set = (type: string, props: Record<string, string>) => type === 'navbar' ? { ...props, logo: url } : props
      return { ...q, shared: Object.fromEntries(Object.entries(q.shared).map(([k, s]) => [k, { ...s, props: set(s.type, s.props) }])), pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(b => ({ ...b, props: set(b.type, b.props) })) })) }
    })
  }
  const logo = () => setDialog({ title: 'Создать логотип', description: 'Логотип будет создан из названия и текущих цветов проекта.', fields: [{ name: 'brand', label: 'Название для логотипа', value: p.name, required: true }], onSubmit: values => createLogo(values.brand) })
  const fromLogo = async (file: File) => {
    try {
      const c = await logoColors(file)
      commit(q => {
        const set = (type: string, props: Record<string, string>) => type === 'navbar' ? { ...props, logo: c.logo } : props
        return { ...q, theme: { ...q.theme, accent: c.accent, bg: c.bg, text: c.text }, shared: Object.fromEntries(Object.entries(q.shared).map(([k, s]) => [k, { ...s, props: set(s.type, s.props) }])), pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(b => ({ ...b, props: set(b.type, b.props) })) })) }
      })
    } catch { window.alert('Не удалось прочитать картинку') }
  }
  const tableQr = async (rawUrl: string, rawCount: string) => {
    const url = rawUrl.trim(), count = Math.min(100, Number(rawCount) || 0)
    if (!url || count < 1) throw new Error('Укажите адрес и хотя бы один стол.')
    const zip = new JSZip()
    try {
      const base = new URL(url)
      if (base.protocol !== 'http:' && base.protocol !== 'https:') throw new Error('unsupported protocol')
      for (let n = 1; n <= count; n++) { const link = new URL(base.href); link.searchParams.set('table', String(n)); zip.file(`stol-${n}.png`, (await QRCode.toDataURL(link.href, { width: 800, margin: 2 })).split(',')[1], { base64: true }) }
    } catch { throw new Error('Проверьте адрес опубликованного сайта.') }
    const href = URL.createObjectURL(await zip.generateAsync({ type: 'blob' })), a = document.createElement('a')
    a.href = href; a.download = 'qr-stoly.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(href), 1000)
  }
  return <>
    <label className="btn cursor-pointer text-center">Цвета из логотипа<input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fromLogo(f) }} /></label>
    <button className="btn" onClick={() => setDialog({ title: 'QR-коды столов', description: 'Создайте отдельную ссылку с QR-кодом для каждого стола.', fields: [{ name: 'url', label: 'Адрес опубликованного меню', value: 'https://', type: 'url', required: true }, { name: 'count', label: 'Количество столов', value: '10', type: 'number', min: 1, max: 100, required: true }], onSubmit: values => tableQr(values.url, values.count) })}>QR для столов</button>
    <button className="btn" onClick={logo}>Сделать логотип</button>
    <button className="btn" onClick={save}>Сохранить страницу как заготовку</button>
    {presets.map((x, i) => <div key={i} className="flex gap-1"><button className="btn flex-1" onClick={() => insert(x)}>+ {x.name}</button><button className="btn" title="Удалить заготовку" onClick={() => store(presets.filter((_, n) => n !== i))}>✕</button></div>)}
    {dialog && <FormDialog key={dialog.title} title={dialog.title} description={dialog.description} fields={dialog.fields} onClose={() => setDialog(null)} onSubmit={dialog.onSubmit} />}
  </>
}
