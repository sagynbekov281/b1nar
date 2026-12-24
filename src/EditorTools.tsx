import { useState } from 'react'
import { quality } from './quality'
import Collab from './Collab'
import SchemaEditor from './SchemaEditor'
import { components } from './engine/registry'
import { designStyles, applyStyle } from './engine/styles'
import { previewSite } from './engine/preview'
import type { Project, Page } from './engine/config'

function problems(p: Project): string[] {
  const out: string[] = []
  for (const g of p.pages) {
    const blocks = g.blocks.map(b => (b.ref && p.shared[b.ref] ? p.shared[b.ref].props : b.props))
    const text = JSON.stringify(blocks)
    const warn = (s: string) => out.push(`${g.name} (${g.path}): ${s}`)
    if (!g.description && !p.site.description) warn('нет описания для поиска')
    if (/\+996 ?700 ?000 ?000|\+1 555|example\.(com|kg)/.test(text)) warn('остались примерные телефон или email')
    if (text.includes('picsum.photos')) warn('остались случайные фото-заглушки')
    if (blocks.some(b => ('button' in b && b.button && 'buttonLink' in b && !b.buttonLink))) warn('кнопка без ссылки')
    if (!g.blocks.length) warn('пустая страница')
  }
  return out
}

export default function EditorTools({ p, page, commit, onAdd }: { p: Project; page: Page; commit: (fn: (q: Project) => Project) => void; onAdd: (type: string) => void }) {
  const [open, setOpen] = useState<'' | 'blocks' | 'check'>('')
  const [db, setDb] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('vwb-fav') || '[]') } catch { return [] } })
  const star = (type: string) => setFavorites(list => { const next = list.includes(type) ? list.filter(x => x !== type) : [...list, type]; try { localStorage.setItem('vwb-fav', JSON.stringify(next)) } catch { /* storage is off */ } return next })
  const issues = [...quality(p), ...problems(p)]
  const sample = (type: string) => previewSite({ ...p, pages: [{ ...page, path: '/', blocks: [{ id: 'sample', type, props: components[type].defaults, style: {} }] }] })
  return (
    <>
      <select className="input !w-32" value="" aria-label="Стиль сайта" onChange={e => { const id = e.target.value; if (id) commit(q => applyStyle(q, id)) }}>
        <option value="">Стиль…</option>{designStyles.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <Collab p={p} page={page} />
      <button className="btn" onClick={() => setDb(true)}>База данных</button>
      {db && <SchemaEditor p={p} commit={commit} onClose={() => setDb(false)} />}
      <button className="btn" onClick={() => setOpen('blocks')}>Галерея блоков</button>
      <button className="btn" onClick={() => setOpen('check')}>Проверка{issues.length ? ` (${issues.length})` : ''}</button>
      {open && <div className="fixed inset-0 z-50 bg-black/70 p-6 grid" onClick={() => setOpen('')}>
        <div className="panel border rounded-lg p-4 overflow-auto max-w-5xl w-full mx-auto" onClick={e => e.stopPropagation()}>
          <div className="flex justify-between mb-4"><h2>{open === 'blocks' ? 'Нажмите на блок, чтобы добавить' : 'Проверка перед публикацией'}</h2><button className="btn" onClick={() => setOpen('')}>Закрыть</button></div>
          {open === 'check' ? (issues.length ? <ul className="grid gap-2 text-sm">{issues.map(i => <li key={i}>{i}</li>)}</ul> : <p className="text-sm">Замечаний не найдено.</p>)
            : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{Object.entries(components).sort(([a], [b]) => Number(favorites.includes(b)) - Number(favorites.includes(a))).map(([type, c]) => (
              <button key={type} className="rounded-lg border border-zinc-700 overflow-hidden text-left hover:border-violet-500" onClick={() => { onAdd(type); setOpen('') }}>
                <div className="h-40 overflow-hidden relative"><iframe title={c.label} loading="lazy" tabIndex={-1} sandbox="allow-scripts" srcDoc={sample(type)} className="absolute top-0 left-0 pointer-events-none origin-top-left" style={{ width: '400%', height: '400%', transform: 'scale(.25)' }} /></div>
                <div className="p-2 text-sm flex justify-between">{c.label}<span role="button" title="В избранное" onClick={e => { e.stopPropagation(); star(type) }}>{favorites.includes(type) ? '★' : '☆'}</span></div>
              </button>))}</div>}
        </div>
      </div>}
    </>
  )
}
