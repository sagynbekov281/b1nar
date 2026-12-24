import { useEffect, useState } from 'react'
import { apiUrl } from './api'

type Task = { id: string; title: string; column: number; who: string; bug: boolean; nick: string }
type Board = { tasks: Task[]; feed: { at: number; text: string }[] }
const COLUMNS = ['Сделать', 'В работе', 'Готово']
const NEWS = ['Общая доска задач и лента изменений', 'Кнопка «Сообщить об ошибке»', 'Страницы ссылок и акции', 'Статус заказа и подарочные сертификаты']

async function api(body?: unknown): Promise<Board> {
  const r = await fetch(apiUrl('/social/board'), { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('vwb_token') ?? ''}` }, body: body ? JSON.stringify(body) : undefined })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'Сервер не отвечает')
  return d
}

export default function Team() {
  const [open, setOpen] = useState(false), [board, setBoard] = useState<Board | null>(null), [error, setError] = useState(''), [title, setTitle] = useState('')
  const run = (body?: unknown) => api(body).then(b => { setBoard(b); setError('') }).catch(e => setError((e as Error).message))
  useEffect(() => {
    if (!open) return
    void run()
    const timer = setInterval(() => void run(), 5000)
    return () => clearInterval(timer)
  }, [open])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === '?' && !(e.target as HTMLElement).closest('input,textarea,[contenteditable]')) setOpen(o => !o)
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('vwb-team', show)
    return () => window.removeEventListener('vwb-team', show)
  }, [])
  const add = (bug: boolean) => { if (title.trim()) { void run({ title: title.trim() + (bug ? ` (окно ${window.innerWidth}×${window.innerHeight})` : ''), bug }); setTitle('') } }
  if (!open) return <button className="team-launcher btn fixed bottom-4 right-28 z-40" onClick={() => setOpen(true)}>Команда</button>
  return <div className="fixed inset-0 z-50 bg-zinc-950 overflow-auto p-4 text-sm">
    <div className="max-w-5xl mx-auto grid gap-4">
      <div className="flex justify-between"><h2 className="text-xl font-semibold">Доска команды</h2><button className="btn" onClick={() => setOpen(false)}>Закрыть</button></div>
      <div className="flex flex-wrap gap-2"><input className="input flex-1" placeholder="Новая задача или что сломалось" value={title} onChange={e => setTitle(e.target.value)} /><button className="btn-primary" onClick={() => add(false)}>Добавить задачу</button><button className="btn" onClick={() => add(true)}>Сообщить об ошибке</button></div>
      {error && <p className="text-red-400">{error}</p>}
      <div className="grid md:grid-cols-3 gap-3">{COLUMNS.map((name, c) => <div key={name} className="panel border rounded-lg p-3 grid gap-2 content-start"><b>{name}</b>
        {board?.tasks.filter(t => t.column === c).map(t => <div key={t.id} className="border border-zinc-700 rounded p-2 grid gap-1"><span>{t.bug ? '🐞 ' : ''}{t.title}</span><span className="text-xs text-zinc-500">добавил {t.nick}{t.who && ` · делает ${t.who}`}</span>
          <div className="flex gap-1">{c > 0 && <button className="btn" onClick={() => void run({ id: t.id, column: c - 1 })}>←</button>}{c < 2 && <button className="btn" onClick={() => void run({ id: t.id, column: c + 1 })}>→</button>}<button className="btn" onClick={() => void run({ id: t.id, take: true })}>Беру</button><button className="btn ml-auto" onClick={() => { if (window.confirm('Удалить?')) void run({ id: t.id, remove: true }) }}>✕</button></div></div>)}
      </div>)}</div>
      <div><b>Лента изменений</b>{board?.feed.map((f, i) => <p key={i} className="text-zinc-400">{new Date(f.at).toLocaleString('ru')} · {f.text}</p>)}</div>
      <div className="grid md:grid-cols-2 gap-3"><div><b>Что нового</b>{NEWS.map(n => <p key={n}>• {n}</p>)}</div><div><b>Горячие клавиши</b><p>?: эта доска</p><p>Ctrl+K: поиск проекта</p><p>Ctrl+C / Ctrl+V: копировать блок</p><p>Esc: закрыть</p></div></div>
    </div>
  </div>
}
