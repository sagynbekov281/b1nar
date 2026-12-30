import { useState } from 'react'
import { apiUrl } from './api'
import { previewSite } from './engine/preview'
import type { Project } from './engine/config'

type Comment = { name: string; text: string; at: number }

export default function ReviewLink({ p }: { p: Project }) {
  const [data, setData] = useState<{ link: string; comments: Comment[] } | null>(null), [busy, setBusy] = useState(false), [open, setOpen] = useState(false)
  const call = async (body: object) => {
    setBusy(true)
    try {
      const r = await fetch(apiUrl('/review'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('vwb_token') ?? ''}` }, body: JSON.stringify({ project: p.id, name: p.name, ...body }) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error)
      setData({ link: new URL(apiUrl('/review/' + d.token), window.location.origin).href, comments: d.comments }); setOpen(true)
    } catch (e) { window.alert((e as Error).message || 'Сервер не отвечает') }
    setBusy(false)
  }
  return <>
    <button className="btn" disabled={busy} onClick={() => void call({})}>Ссылка клиенту</button>
    {open && data && <div className="platform-dialog-backdrop" onClick={() => setOpen(false)}><div className="platform-dialog grid gap-2 text-sm" style={{ maxHeight: '80vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
      <b>Комментарии клиента</b>
      <input className="input" readOnly value={data.link} onFocus={e => e.target.select()} />
      <div className="flex gap-2"><button className="btn" onClick={() => navigator.clipboard.writeText(data.link).catch(() => {})}>Копировать</button><button className="btn-primary" disabled={busy} onClick={() => void call({ html: previewSite(p) })}>Отправить свежую версию</button></div>
      <p className="text-xs text-zinc-500">Клиент видит ту версию, которую вы отправили последней.</p>
      {data.comments.map(c => <div key={c.at} className="border border-zinc-800 rounded-lg p-2"><b>{c.name}</b> <span className="text-xs text-zinc-500">{new Date(c.at).toLocaleString('ru')}</span><div className="whitespace-pre-wrap">{c.text}</div></div>)}
      {!data.comments.length && <p className="text-zinc-500">Комментариев пока нет.</p>}
    </div></div>}
  </>
}
