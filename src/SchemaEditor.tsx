import { useState } from 'react'
import type { Project, Table } from './engine/config'

const f = (name: string, type = 'text') => ({ name, type })
const t = (name: string, x: number, y: number, pub: boolean, ...fields: Table['fields']): Table => ({ name, x, y, public: pub, fields })
const READY: Record<string, Table[]> = {
  'Магазин': [t('categories', 40, 40, true, f('name')), t('products', 340, 40, true, f('title'), f('price', 'number'), f('photo'), f('category', 'ref:categories')), t('orders', 640, 40, false, f('customer'), f('phone'), f('product', 'ref:products'), f('status'))],
  'Запись к мастеру': [t('services', 40, 40, true, f('title'), f('price', 'number')), t('masters', 40, 260, true, f('name'), f('photo')), t('bookings', 360, 100, false, f('client'), f('phone'), f('date', 'date'), f('service', 'ref:services'), f('master', 'ref:masters'))],
  'Учебный центр': [t('courses', 40, 40, true, f('title'), f('price', 'number')), t('students', 40, 260, false, f('name'), f('phone')), t('enrollments', 360, 120, false, f('student', 'ref:students'), f('course', 'ref:courses'), f('date', 'date'))],
  'Отель': [t('rooms', 40, 40, true, f('title'), f('price', 'number'), f('photo')), t('reservations', 360, 40, false, f('guest'), f('phone'), f('room', 'ref:rooms'), f('from', 'date'), f('to', 'date'))],
}
const SQL: Record<string, string> = { text: 'TEXT', number: 'DECIMAL(10,2)', date: 'DATE' }
const toSql = (list: Table[]) => list.map(t => `CREATE TABLE "${t.name}" (\n  "id" UUID PRIMARY KEY,\n${t.fields.map(f => `  "${f.name}" ${f.type.startsWith('ref:') ? 'UUID' : SQL[f.type]}`).join(',\n')}\n);`).join('\n\n') +
  '\n\n' + list.flatMap(t => t.fields.filter(f => f.type.startsWith('ref:')).map(f => `ALTER TABLE "${t.name}" ADD FOREIGN KEY ("${f.name}") REFERENCES "${f.type.slice(4)}"("id");`)).join('\n')
const ident = (s: string) => s.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40)
const W = 240, HEAD = 40, ROW = 34

export default function SchemaEditor({ p, commit, onClose }: { p: Project; commit: (fn: (q: Project) => Project) => void; onClose: () => void }) {
  const [list, setList] = useState<Table[]>(p.schema)
  const [drag, setDrag] = useState<{ i: number; dx: number; dy: number } | null>(null)
  const edit = (i: number, fn: (t: Table) => Table) => setList(l => l.map((t, n) => n === i ? fn(t) : t))
  const rename = (i: number, name: string) => setList(l => l.map((t, n) => ({ ...t, name: n === i ? name : t.name, fields: t.fields.map(f => f.type === `ref:${l[i].name}` ? { ...f, type: `ref:${name}` } : f) })))
  const valid = list.every(t => t.name && t.fields.every(f => f.name && f.name !== 'id') && new Set(t.fields.map(f => f.name)).size === t.fields.length) && new Set(list.map(t => t.name)).size === list.length
  const sql = () => { const a = document.createElement('a'); a.href = 'data:text/sql;charset=utf-8,' + encodeURIComponent(toSql(list)); a.download = 'schema.sql'; a.click() }
  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col text-sm">
      <div className="panel border-b p-2 flex gap-2 flex-wrap items-center">
        <button className="btn" onClick={() => setList(l => { let n = 1; while (l.some(t => t.name === 'table' + n)) n++; return [...l, t('table' + n, 60 + l.length * 30, 60 + l.length * 30, false, f('title'))] })}>+ Таблица</button>
        <select className="input !w-48" value="" onChange={e => { const r = READY[e.target.value]; if (r && (!list.length || window.confirm('Заменить текущие таблицы?'))) setList(r) }}><option value="">Готовая схема…</option>{Object.keys(READY).map(k => <option key={k}>{k}</option>)}</select>
        <button className="btn" disabled={!list.length || !valid} onClick={sql}>Скачать SQL</button>
        {!valid && <span className="text-red-400">Имена не должны быть пустыми, повторяться или называться id</span>}
        <button className="btn ml-auto" onClick={onClose}>Отмена</button>
        <button className="btn-primary" disabled={!valid} onClick={() => { commit(q => ({ ...q, schema: list })); onClose() }}>Сохранить</button>
      </div>
      <div className="flex-1 overflow-auto" onPointerMove={e => { if (!drag) return; const r = e.currentTarget, b = r.getBoundingClientRect(); edit(drag.i, t => ({ ...t, x: Math.max(0, e.clientX - b.left + r.scrollLeft - drag.dx), y: Math.max(0, e.clientY - b.top + r.scrollTop - drag.dy) })) }} onPointerUp={() => setDrag(null)}>
        <div className="relative" style={{ width: 2000, height: 1400 }}>
          <svg className="absolute inset-0 pointer-events-none" width="2000" height="1400">{list.flatMap(a => a.fields.map((fl, n) => { const b = list.find(t => `ref:${t.name}` === fl.type); if (!b) return null; const right = b.x > a.x, x1 = a.x + (right ? W : 0), x2 = b.x + (right ? 0 : W), y1 = a.y + HEAD + ROW * n + ROW / 2, y2 = b.y + HEAD / 2, m = (x1 + x2) / 2; return <path key={a.name + n} d={`M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2}`} fill="none" stroke="#a78bfa" strokeWidth="2" /> }))}</svg>
          {list.map((tb, i) => <div key={i} className="absolute panel border rounded-lg" style={{ left: tb.x, top: tb.y, width: W }}>
            <div className="flex gap-1 items-center px-2 bg-violet-600 rounded-t-lg cursor-move" style={{ height: HEAD }} onPointerDown={e => { if ((e.target as HTMLElement).tagName === 'DIV') { const b = e.currentTarget.getBoundingClientRect(); setDrag({ i, dx: e.clientX - b.left, dy: e.clientY - b.top }) } }}>
              <span>⠿</span><input className="bg-transparent w-full font-medium" value={tb.name} onChange={e => rename(i, ident(e.target.value))} />
              <button title="Удалить таблицу" onClick={() => setList(l => l.filter((_, n) => n !== i).map(t => ({ ...t, fields: t.fields.map(f => f.type === `ref:${tb.name}` ? { ...f, type: 'text' } : f) })))}>✕</button>
            </div>
            {tb.fields.map((fl, n) => <div key={n} className="flex gap-1 items-center px-2" style={{ height: ROW }}>
              <input className="bg-transparent w-24" value={fl.name} onChange={e => edit(i, t => ({ ...t, fields: t.fields.map((x, k) => k === n ? { ...x, name: ident(e.target.value) } : x) }))} />
              <select className="bg-zinc-900 rounded w-24" value={fl.type} onChange={e => edit(i, t => ({ ...t, fields: t.fields.map((x, k) => k === n ? { ...x, type: e.target.value } : x) }))}><option value="text">текст</option><option value="number">число</option><option value="date">дата</option>{list.filter(o => o !== tb).map(o => <option key={o.name} value={`ref:${o.name}`}>→ {o.name}</option>)}</select>
              <button className="ml-auto" title="Удалить поле" onClick={() => edit(i, t => ({ ...t, fields: t.fields.filter((_, k) => k !== n) }))}>✕</button>
            </div>)}
            <div className="p-2 grid gap-1"><button className="btn" onClick={() => edit(i, t => { let n = 1; while (t.fields.some(x => x.name === 'field' + n)) n++; return { ...t, fields: [...t.fields, f('field' + n)] } })}>+ Поле</button>
              <label className="flex gap-2"><input type="checkbox" checked={tb.public} onChange={e => edit(i, t => ({ ...t, public: e.target.checked }))} />Видна всем посетителям</label></div>
          </div>)}
        </div>
      </div>
    </div>
  )
}
