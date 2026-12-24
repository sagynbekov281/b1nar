import { useEffect, useState } from 'react'
import { apiUrl } from './api'
import { components } from './engine/registry'
import type { Project, Page } from './engine/config'

type Note = { id: string; block: string; page: string; text: string; nick: string; done: boolean }
type Data = { here: string[]; notes: Note[] }

export default function Collab({ p, page }: { p: Project; page: Page }) {
  const [data, setData] = useState<Data>({ here: [], notes: [] })
  const [open, setOpen] = useState(false), [block, setBlock] = useState(''), [text, setText] = useState('')
  const call = async (body: object = {}) => {
    const r = await fetch(apiUrl('/social/project'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('vwb_token') ?? ''}` }, body: JSON.stringify({ project: p.id, name: p.name, ...body }) })
    if (r.ok) setData(await r.json())
    else if (open) window.alert('Нужен аккаунт с никнеймом (кнопка «Чаты»)')
  }
  const run = (body?: object) => void call(body).catch(() => {})
  useEffect(() => {
    run()
    const timer = setInterval(() => run(), 8000)
    return () => clearInterval(timer)
  }, [p.id])
  const label = (id: string) => { const b = page.blocks.find(x => x.id === id); return b ? components[b.type]?.label ?? b.type : 'Вся страница' }
  const left = data.notes.filter(n => !n.done).length
  return <>
    {data.here.length > 0 && <span className="text-xs text-green-400 self-center">Сейчас здесь: {data.here.join(', ')}</span>}
    <button className="btn" onClick={() => setOpen(true)}>Пометки{left ? ` (${left})` : ''}</button>
    {open && <div className="fixed right-0 top-0 bottom-0 z-50 w-[min(360px,100vw)] panel border-l p-3 overflow-auto grid gap-2 content-start text-sm">
      <div className="flex justify-between"><b>Пометки проекта</b><button className="btn" onClick={() => setOpen(false)}>Закрыть</button></div>
      <select className="input" value={block} onChange={e => setBlock(e.target.value)}><option value="">Вся страница</option>{page.blocks.map((b, i) => <option key={b.id} value={b.id}>{i + 1}. {label(b.id)}</option>)}</select>
      <textarea className="input" rows={3} placeholder="Что поправить?" value={text} onChange={e => setText(e.target.value)} />
      <button className="btn-primary" onClick={() => { if (text.trim()) { run({ note: { block, page: page.name, text: text.trim() } }); setText('') } }}>Оставить пометку</button>
      {data.notes.map(n => <div key={n.id} className={`border border-zinc-700 rounded p-2 ${n.done ? 'opacity-50' : ''}`}>
        <div className="text-xs text-zinc-500">{n.nick} · {n.page} · {label(n.block)}</div><div>{n.text}</div>
        <div className="flex gap-2 mt-1"><button className="btn" onClick={() => run({ toggle: n.id })}>{n.done ? 'Вернуть' : 'Исправлено'}</button><button className="btn" onClick={() => run({ remove: n.id })}>Удалить</button></div>
      </div>)}
    </div>}
  </>
}
