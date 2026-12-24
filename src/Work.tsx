import { useState } from 'react'
import type { Project } from './engine/config'

export type Meta = { pin?: boolean; status?: string; note?: string; tasks?: { text: string; done: boolean }[] }
type All = Record<string, Meta>
const KEY = 'vwb-work'
const STATUSES = ['Идея', 'В работе', 'На согласовании', 'Готово']
const MESSAGES = [
  ['Согласование дизайна', 'Здравствуйте! Подготовили первый вариант сайта, посмотрите, пожалуйста: [ссылка]. Напишите, что изменить.'],
  ['Запрос материалов', 'Здравствуйте! Для сайта нужны: логотип, фото, цены, телефон и адрес.'],
  ['Сайт готов', 'Здравствуйте! Сайт готов: [ссылка]. Проверьте, пожалуйста, телефоны и цены.'],
]

export type Work = ReturnType<typeof useWork>
export function useWork() {
  const [all, setAll] = useState<All>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } })
  const [search, setSearch] = useState(''), [status, setStatus] = useState(''), [byName, setByName] = useState(false)
  const set = (id: string, m: Meta) => setAll(a => { const next = { ...a, [id]: { ...a[id], ...m } }; try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage is full or off */ } return next })
  const arrange = <T extends { project: Project }>(list: T[]) => list
    .filter(x => `${x.project.name} ${x.project.category}`.toLowerCase().includes(search.toLowerCase()) && (!status || all[x.project.id]?.status === status))
    .sort((a, b) => Number(!!all[b.project.id]?.pin) - Number(!!all[a.project.id]?.pin) || (byName ? a.project.name.localeCompare(b.project.name, 'ru') : 0))
  return { all, set, arrange, search, setSearch, status, setStatus, byName, setByName }
}

export function WorkBar({ work }: { work: Work }) {
  const [panel, setPanel] = useState<'' | 'msg' | 'help'>('')
  return <div className="grid gap-2 mb-3">
    <div className="flex flex-wrap gap-2">
      <select className="input !w-44" value={work.status} onChange={e => work.setStatus(e.target.value)}><option value="">Все статусы</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      <button className="btn" onClick={() => work.setByName(!work.byName)}>{work.byName ? 'По имени' : 'Обычный порядок'}</button>
      <button className="btn" onClick={() => setPanel(panel === 'msg' ? '' : 'msg')}>Сообщения клиенту</button>
      <button className="btn" onClick={() => setPanel(panel === 'help' ? '' : 'help')}>Помощь</button>
    </div>
    {panel === 'msg' && <div className="panel border rounded-lg p-3 grid gap-2 text-sm">{MESSAGES.map(([title, text]) => <div key={title} className="flex gap-2 items-center justify-between"><span><b>{title}.</b> {text}</span><button className="btn" onClick={() => navigator.clipboard.writeText(text).catch(() => window.alert('Не скопировалось'))}>Копировать</button></div>)}</div>}
    {panel === 'help' && <ol className="panel border rounded-lg p-3 text-sm list-decimal pl-8"><li>«Новый сайт»: название, контакты, вид бизнеса и дизайн.</li><li>В редакторе двойной клик меняет текст, клик по блоку открывает настройки.</li><li>Меню ⋯: логотип, заготовки, цвета, QR для столов.</li><li>«Скачать ZIP» даёт готовый сайт.</li></ol>}
  </div>
}

export function ProjectMeta({ id, work }: { id: string; work: Work }) {
  const m = work.all[id] ?? {}
  return <div className="flex flex-wrap gap-2 w-full">
    <button className="btn" title="Закрепить наверху" onClick={() => work.set(id, { pin: !m.pin })}>{m.pin ? '★' : '☆'}</button>
    <select className="input !w-44" aria-label="Статус" value={m.status ?? ''} onChange={e => work.set(id, { status: e.target.value })}><option value="">Без статуса</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
    <input className="input flex-1" placeholder="Заметка: клиент, что доделать" value={m.note ?? ''} onChange={e => work.set(id, { note: e.target.value })} />
    <details className="w-full"><summary className="cursor-pointer text-sm">Задачи: {(m.tasks ?? []).filter(t => t.done).length} из {(m.tasks ?? []).length}</summary>
      {(m.tasks ?? []).map((t, i) => <div key={i} className="flex gap-2 text-sm"><input type="checkbox" checked={t.done} onChange={() => work.set(id, { tasks: m.tasks!.map((x, n) => n === i ? { ...x, done: !x.done } : x) })} /><span className="flex-1">{t.text}</span><button onClick={() => work.set(id, { tasks: m.tasks!.filter((_, n) => n !== i) })}>✕</button></div>)}
      <input className="input w-full" placeholder="Новая задача (кто и что делает), затем Enter" onKeyDown={e => { const text = e.currentTarget.value.trim(); if (e.key === 'Enter' && text) { work.set(id, { tasks: [...(m.tasks ?? []), { text, done: false }] }); e.currentTarget.value = '' } }} />
    </details>
  </div>
}
