import { useEffect, useState } from 'react'
import { getVersion, members, publish, publishedSlug, saveVersion, setMembers, submissions, unpublish, versions } from './api'
import { previewSite } from './engine/preview'
import { slug } from './engine/registry'
import { ProjectSchema, type Project } from './engine/config'

const Modal = ({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) => (
  <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div className="panel border rounded-xl w-[620px] max-w-full max-h-[85vh] overflow-auto p-5 grid gap-4 content-start">
      <div className="flex items-center justify-between"><h2 className="font-semibold">{title}</h2><button className="btn" onClick={onClose}>Закрыть</button></div>{children}
    </div>
  </div>
)
const err = (e: unknown) => (e instanceof TypeError ? 'Server is not running: npm run server' : (e as Error).message)

export type FormField = { name: string; label: string; value?: string; placeholder?: string; type?: 'text' | 'url' | 'number'; required?: boolean; min?: number; max?: number }
export function FormDialog({ title, description, fields, onClose, onSubmit }: {
  title: string
  description?: string
  fields: FormField[]
  onClose: () => void
  onSubmit: (values: Record<string, string>) => void | Promise<void>
}) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map(f => [f.name, f.value ?? ''])))
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (fields.some(f => f.required && !values[f.name]?.trim())) { setError('Заполните обязательные поля.'); return }
    setBusy(true); setError('')
    try { await onSubmit(values); onClose() }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось выполнить действие.') }
    finally { setBusy(false) }
  }
  return <div className="platform-dialog-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose() }}>
    <form className="platform-dialog" role="dialog" aria-modal="true" aria-labelledby="platform-dialog-title" onSubmit={submit}>
      <div className="platform-dialog-heading"><span className="platform-dialog-mark">✳</span><div><h2 id="platform-dialog-title">{title}</h2><p>{description || 'Заполните данные и нажмите «Продолжить».'}</p></div><button type="button" aria-label="Закрыть" disabled={busy} onClick={onClose}>×</button></div>
      <div className="grid gap-4">{fields.map((field, index) => <label key={field.name} className="grid gap-2 text-xs font-medium text-zinc-300">{field.label}
        <input className="input platform-dialog-input" autoFocus={index === 0} type={field.type ?? 'text'} name={field.name} value={values[field.name] ?? ''} placeholder={field.placeholder} min={field.min} max={field.max} onChange={e => setValues(v => ({ ...v, [field.name]: e.target.value }))} />
      </label>)}</div>
      {error && <p className="mt-3 text-xs text-red-300">{error}</p>}
      <div className="platform-dialog-actions"><button type="button" className="btn" disabled={busy} onClick={onClose}>Отмена</button><button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Выполняем…' : 'Продолжить'}</button></div>
    </form>
  </div>
}

export function PublishDialog({ p, onClose, log }: { p: Project; onClose: () => void; log: (m: string) => void }) {
  const [slugV, setSlugV] = useState(slug(p.name)), [live, setLive] = useState<string | null>(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => { publishedSlug(p.id).then(r => { setLive(r.slug); if (r.slug) setSlugV(r.slug) }).catch(() => { /* not published or server down */ }) }, [p.id])
  const url = (s: string) => `${location.origin}/s/${s}`
  const go = async () => { setBusy(true); setMsg(''); try { const r = await publish(p.id, slugV, previewSite(p, { origin: location.origin })); setLive(r.slug); log(`Published at ${url(r.slug)}`) } catch (e) { setMsg(err(e)) } setBusy(false) }
  return (
    <Modal title="Опубликовать" onClose={onClose}>
      <p className="text-sm text-zinc-400">Publishing puts a live copy of the site at a public link, with working forms. For your own hosting use Export ZIP: that is the real React project.</p>
      <label className="grid gap-1 text-xs text-zinc-400">Адрес<div className="flex items-center gap-1"><span className="text-sm text-zinc-500">{location.origin}/s/</span><input className="input" value={slugV} onChange={e => setSlugV(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} /></div></label>
      <div className="flex gap-2"><button className="btn-primary" disabled={busy || slugV.length < 2} onClick={go}>{live ? 'Update published site' : 'Publish'}</button>{live && <button className="btn" onClick={async () => { await unpublish(p.id); setLive(null); log('Unpublished') }}>Снять с публикации</button>}</div>
      {live && <div className="text-sm grid gap-1"><span className="text-green-400">Опубликован</span><a className="text-violet-300 underline break-all" href={url(live)} target="_blank" rel="noreferrer">{url(live)}</a><button className="btn w-fit" onClick={() => navigator.clipboard?.writeText(url(live))}>Копировать ссылку</button></div>}
      {msg && <p className="text-sm text-red-400">{msg}</p>}
    </Modal>
  )
}

export function InboxDialog({ p, onClose }: { p: Project; onClose: () => void }) {
  const [rows, setRows] = useState<{ ts: number; data: Record<string, string> }[] | null>(null), [msg, setMsg] = useState('')
  useEffect(() => { submissions(p.id).then(setRows).catch(e => setMsg(err(e))) }, [p.id])
  return (
    <Modal title="Заявки" onClose={onClose}>
      {p.site.forms.provider === 'backend' || (p.site.forms.provider === 'none' && p.site.backend.mode === 'node') ? <p className="text-sm text-zinc-400">Messages sent from the published copy arrive here. The exported site stores its own messages in its backend (read them at /admin).</p> : p.site.forms.provider !== 'platform' && <p className="text-sm text-amber-300">Forms currently use “{p.site.forms.provider}”. Choose “Platform inbox” or “Your own backend” in Site settings › Forms to receive submissions here.</p>}
      {msg && <p className="text-sm text-red-400">{msg}</p>}
      {rows && rows.length === 0 && <p className="text-sm text-zinc-500">Заявок пока нет.</p>}
      {rows?.map(r => <div key={r.ts} className="rounded-lg border border-zinc-800 p-3 text-sm grid gap-1"><div className="text-xs text-zinc-500">{new Date(r.ts).toLocaleString()} · {r.data.form}</div>{Object.entries(r.data).filter(([k]) => k !== 'form').map(([k, v]) => <div key={k}><span className="text-zinc-400">{k}:</span> {v}</div>)}</div>)}
    </Modal>
  )
}

export function VersionsDialog({ p, onClose, onRestore }: { p: Project; onClose: () => void; onRestore: (v: Project) => void }) {
  const [rows, setRows] = useState<{ ts: number; label: string }[]>([]), [label, setLabel] = useState(''), [msg, setMsg] = useState('')
  const load = () => versions(p.id).then(setRows).catch(e => setMsg(err(e)))
  useEffect(() => { load() }, [])   // eslint-disable-line react-hooks/exhaustive-deps
  const restore = async (ts: number) => { try { const r = ProjectSchema.safeParse(await getVersion(p.id, ts)); if (!r.success) throw new Error('This version cannot be read'); onRestore({ ...r.data, id: p.id }); onClose() } catch (e) { setMsg(err(e)) } }
  return (
    <Modal title="История версий" onClose={onClose}>
      <p className="text-sm text-zinc-400">A version is saved automatically every 10 minutes while you edit (the last 20 are kept). Restoring can be undone with Undo.</p>
      <div className="flex gap-2"><input className="input" placeholder="Название версии" value={label} onChange={e => setLabel(e.target.value)} /><button className="btn-primary whitespace-nowrap" onClick={async () => { try { await saveVersion(p.id, label || 'Saved version'); setLabel(''); load() } catch (e) { setMsg(err(e)) } }}>Сохранить версию</button></div>
      {msg && <p className="text-sm text-red-400">{msg}</p>}
      <div className="grid gap-2">{rows.map(r => <div key={r.ts} className="flex items-center justify-between rounded-lg border border-zinc-800 p-3 text-sm"><span>{r.label}<span className="text-zinc-500"> · {new Date(r.ts).toLocaleString()}</span></span><button className="btn" onClick={() => restore(r.ts)}>Восстановить</button></div>)}{rows.length === 0 && !msg && <p className="text-sm text-zinc-500">Версий пока нет.</p>}</div>
    </Modal>
  )
}

export function ShareDialog({ p, role, onClose }: { p: Project; role: 'owner' | 'editor'; onClose: () => void }) {
  const [list, setList] = useState<string[]>([]), [email, setEmail] = useState(''), [msg, setMsg] = useState('')
  useEffect(() => { members(p.id).then(r => setList(r.members)).catch(e => setMsg(err(e))) }, [p.id])
  const save = async (next: string[]) => { try { const r = await setMembers(p.id, next); setList(r.members); setEmail(''); setMsg('') } catch (e) { setMsg(err(e)) } }
  return (
    <Modal title="Доступ к проекту" onClose={onClose}>
      <p className="text-sm text-zinc-400">People you add can open and edit this project from their own account (the email must be the one they register with). Changes arrive within a few seconds; if two people save at once, the second gets a choice instead of overwriting.</p>
      {role === 'owner' && <div className="flex gap-2"><input className="input" type="email" placeholder="teammate@example.com" value={email} onChange={e => setEmail(e.target.value)} /><button className="btn-primary whitespace-nowrap" disabled={!email.includes('@')} onClick={() => save([...list, email])}>Добавить редактора</button></div>}
      {msg && <p className="text-sm text-red-400">{msg}</p>}
      <div className="grid gap-2">{list.length === 0 && <p className="text-sm text-zinc-500">Доступ только у вас.</p>}{list.map(m => <div key={m} className="flex items-center justify-between rounded-lg border border-zinc-800 p-3 text-sm"><span>{m}<span className="text-zinc-500"> · editor</span></span>{role === 'owner' && <button className="btn" onClick={() => save(list.filter(x => x !== m))}>Убрать</button>}</div>)}</div>
      {role !== 'owner' && <p className="text-xs text-zinc-500">You are an editor of this project. Only the owner can share, publish or delete it.</p>}
    </Modal>
  )
}
