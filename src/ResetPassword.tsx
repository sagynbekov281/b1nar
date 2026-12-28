import { useState } from 'react'
import { apiUrl } from './api'

async function post(path: string, body: unknown) {
  const r = await fetch(apiUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.error || 'Сервер не отвечает')
}

export default function ResetPassword({ initialEmail = '', onDone }: { initialEmail?: string; onDone: () => void }) {
  const [email, setEmail] = useState(initialEmail), [code, setCode] = useState(''), [password, setPassword] = useState('')
  const [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState('')
  const run = async (action: () => Promise<void>) => { setBusy(true); setNote(''); try { await action() } catch (e) { setNote((e as Error).message) } setBusy(false) }
  return <div className="grid gap-3">
    <input className="input" type="email" placeholder="Логин (ваш email)" value={email} disabled={sent} onChange={e => setEmail(e.target.value)} />
    {sent && <>
      <p className="text-xs text-zinc-400">Если такой аккаунт есть, письмо с кодом придёт в течение пары минут. Проверьте папку «Спам».</p>
      <input className="input" inputMode="numeric" maxLength={6} placeholder="Код из письма" value={code} onChange={e => setCode(e.target.value)} />
      <input className="input" type="password" placeholder="Новый пароль (от 8 символов)" value={password} onChange={e => setPassword(e.target.value)} />
    </>}
    <button className="btn-primary" disabled={busy} onClick={() => void run(async () => {
      if (!sent) { await post('/forgot', { email }); setSent(true) }
      else { await post('/reset', { email, code: code.trim(), password }); window.alert('Пароль изменён. Войдите с новым паролем.'); onDone() }
    })}>{busy ? 'Подождите…' : sent ? 'Сменить пароль' : 'Получить код'}</button>
    {sent && <button className="btn" onClick={() => { setSent(false); setCode('') }}>Отправить код заново</button>}
    {note && <p className="text-sm text-red-400">{note}</p>}
  </div>
}
