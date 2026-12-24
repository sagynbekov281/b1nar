import { useEffect, useState } from 'react'
import { saveProject } from './api'
import type { Project } from './engine/config'

type Kept = { at: number; project: Project }
const read = <T,>(key: string, none: T): T => { try { return JSON.parse(localStorage.getItem(key) || '') as T } catch { return none } }
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false } }
const MONTH = 30 * 86400e3

// Keeps a deleted project for 30 days. Returns false if the browser has no room for it
export const toTrash = (project: Project) => write('vwb-trash', [{ at: Date.now(), project }, ...read<Kept[]>('vwb-trash', []).filter(x => Date.now() - x.at < MONTH)].slice(0, 10))

export default function Tools({ projects, refresh }: { projects: Project[]; refresh: () => void }) {
  const [panel, setPanel] = useState<'' | 'trash' | 'find'>('')
  const [query, setQuery] = useState(''), [light, setLight] = useState(() => read('vwb-light', false))
  useEffect(() => { document.documentElement.classList.toggle('light', light); write('vwb-light', light) }, [light])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); setPanel('find') } if (e.key === 'Escape') setPanel('') }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  // Once a day
  useEffect(() => {
    const day = new Date().toISOString().slice(0, 10)
    if (projects.length && read<{ day?: string }>('vwb-auto', {}).day !== day) write('vwb-auto', { day, projects })
  }, [projects])
  const restore = async (p: Project) => {
    try { await saveProject({ ...p, id: 'p' + crypto.randomUUID().slice(0, 12) }, 0); write('vwb-trash', read<Kept[]>('vwb-trash', []).filter(x => x.project.id !== p.id)); setPanel(''); refresh() }
    catch { window.alert('Не удалось восстановить') }
  }
  const auto = read<{ day?: string; projects?: Project[] }>('vwb-auto', {})
  const open = (name: string) => {
    const card = [...document.querySelectorAll<HTMLElement>('[data-project]')].find(x => x.dataset.project === name)?.parentElement
    setPanel(''); card?.scrollIntoView({ block: 'center' }); card?.querySelector('button.btn-primary')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }
  return <>
    <div className="flex flex-wrap gap-2 mb-3">
      <button className="btn" onClick={() => setPanel('find')}>Поиск (Ctrl+K)</button>
      <button className="btn" onClick={() => setPanel(panel === 'trash' ? '' : 'trash')}>Корзина и автокопия</button>
      <button className="btn" onClick={() => setLight(!light)}>{light ? 'Тёмная тема' : 'Светлая тема'}</button>
    </div>
    {panel === 'trash' && <div className="panel border rounded-lg p-3 mb-3 grid gap-2 text-sm">
      {read<Kept[]>('vwb-trash', []).map(x => <div key={x.project.id} className="flex justify-between items-center"><span>{x.project.name} · удалён {new Date(x.at).toLocaleDateString('ru')}</span><button className="btn" onClick={() => void restore(x.project)}>Вернуть</button></div>)}
      {auto.projects ? <button className="btn" onClick={() => { const a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(auto.projects)); a.download = `vwb-auto-${auto.day}.json`; a.click() }}>Скачать автокопию за {auto.day}</button> : <span>Автокопии пока нет.</span>}
    </div>}
    {panel === 'find' && <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm grid place-items-start justify-center pt-[12vh]" onClick={() => setPanel('')}>
      <div className="panel border border-white/10 rounded-2xl p-4 w-[min(560px,92vw)] grid gap-3 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-zinc-950/70 px-3">
          <span className="text-zinc-500" aria-hidden="true">⌕</span>
          <input className="flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-zinc-500" autoFocus aria-label="Найти проект" placeholder="Название или тип проекта…" value={query} onChange={e => setQuery(e.target.value)} />
          <kbd className="rounded border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-500">ESC</kbd>
        </div>
        <p className="px-1 text-[11px] font-medium uppercase tracking-[.16em] text-zinc-500">Проекты</p>
        {projects.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || p.category.toLowerCase().includes(query.toLowerCase())).slice(0, 8).map(p => <button key={p.id} className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition hover:border-violet-500/30 hover:bg-violet-500/10" onClick={() => open(p.name)}><span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-500/15 text-violet-300">▧</span><span className="min-w-0 flex-1"><b className="block truncate text-sm font-medium">{p.name}</b><span className="text-xs text-zinc-500">{p.category}</span></span><span className="text-zinc-600">↵</span></button>)}
        {!projects.some(p => p.name.toLowerCase().includes(query.toLowerCase()) || p.category.toLowerCase().includes(query.toLowerCase())) && <p className="px-3 py-5 text-center text-sm text-zinc-500">Ничего не найдено</p>}
      </div>
    </div>}
  </>
}
