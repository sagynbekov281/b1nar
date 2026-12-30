import { useState } from 'react'
import { readQuiet, type Quiet } from './quiet'
import { chatApi } from './chatApi'

export default function QuietSettings() {
  const [q, setQ] = useState(readQuiet)
  const save = (next: Partial<Quiet>) => {
    const value = { ...q, ...next }
    setQ(value); localStorage.setItem('binar-quiet', JSON.stringify(value))
    if ('busy' in next) void chatApi('/status', { busy: value.busy }).catch(() => {})
  }
  return <div className="grid gap-2 py-3 text-sm border-b border-white/10">
    <label className="flex gap-2"><input type="checkbox" checked={q.busy} onChange={e => save({ busy: e.target.checked })} />Не беспокоить (друзья увидят «занят»)</label>
    <label className="flex gap-2"><input type="checkbox" checked={q.night} onChange={e => save({ night: e.target.checked })} />Тихие часы</label>
    {q.night && <div className="flex items-center gap-2"><input type="time" className="input !w-32" value={q.from} onChange={e => save({ from: e.target.value })} />до<input type="time" className="input !w-32" value={q.to} onChange={e => save({ to: e.target.value })} /></div>}
  </div>
}
