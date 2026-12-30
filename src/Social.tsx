import { quiet } from './quiet'
  import { apiUrl, listProjects, saveProject } from './api'
  import { ProjectSchema, type Project } from './engine/config'
  import { useCallback, useEffect, useRef, useState } from 'react'

  type Person = { id: string; nick: string; about: string; online: boolean }
  type Player = { url: string; playing: boolean; position: number; at: number } | null
  type Chat = { id: string; group: boolean; name: string; members: Person[]; player: Player }
  type Msg = { edited?: boolean; from: string; id: string; nick: string; at: number; text: string; file?: { name: string; data: string } }
  type State = { me: Person | null; friends: Person[]; requests: Person[]; chats: Chat[] }
  type PromptField = { key: string; label: string; value: string; placeholder?: string; multiline?: boolean; required?: boolean }
  type FormPrompt = { title: string; description?: string; fields: PromptField[]; onSubmit: (values: Record<string, string>) => void }

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('vwb_token') ?? ''}` })
  async function api<T>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(apiUrl('/social' + path), { method: body ? 'POST' : 'GET', headers: headers(), body: body ? JSON.stringify(body) : undefined })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'Сервер не отвечает')
    return d as T
  }

  // Plays the same YouTube video at the same moment; Yandex Music shows the same track to everyone
  function Shared({ chat, run }: { chat: Chat; run: (p: Promise<unknown>) => void }) {
    const [link, setLink] = useState(''), frame = useRef<HTMLIFrameElement>(null)
    const p = chat.player
    const yt = p?.url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)?.[1]
    const ya = p?.url.match(/music\.yandex\.[a-z]+\/album\/(\d+)\/track\/(\d+)/)
    const command = (func: string, args: unknown[] = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube.com')
    const now = () => p ? p.position + (p.playing ? (Date.now() - p.at) / 1000 : 0) : 0
    const sync = () => { if (!p || !yt) return; command('seekTo', [now(), true]); command(p.playing ? 'playVideo' : 'pauseVideo') }
    useEffect(sync, [p?.at])
    const set = (url: string, playing: boolean, position: number) => run(api(`/chats/${chat.id}/player`, { url, playing, position }))
    return <div className="border-b border-zinc-800 p-2 grid gap-2">
      <div className="flex gap-2"><input className="input flex-1" placeholder="Ссылка YouTube или трека Яндекс Музыки" value={link} onChange={e => setLink(e.target.value)} /><button className="btn" onClick={() => { set(link.trim(), true, 0); setLink('') }}>Включить всем</button>{p && <button className="btn" onClick={() => set('', false, 0)}>✕</button>}</div>
      {yt && <><iframe ref={frame} key={yt} title="YouTube" className="w-full h-52" allow="autoplay; encrypted-media" src={`https://www.youtube.com/embed/${yt}?enablejsapi=1`} onLoad={() => setTimeout(sync, 1000)} />
        <div className="flex gap-2"><button className="btn" onClick={() => set(p!.url, !p!.playing, now())}>{p!.playing ? 'Пауза всем' : 'Играть всем'}</button><button className="btn" onClick={() => set(p!.url, p!.playing, Math.max(0, now() - 10))}>−10 с</button><button className="btn" onClick={() => set(p!.url, p!.playing, now() + 10)}>+10 с</button><button className="btn" onClick={sync}>Догнать</button></div></>}
      {ya && <><iframe title="Яндекс Музыка" className="w-full h-44" allow="autoplay" src={`https://music.yandex.ru/iframe/album/${ya[1]}/track/${ya[2]}`} /><p className="text-xs text-zinc-500">Трек открылся у всех, нажмите ▶ у себя.</p></>}
      {p && !yt && !ya && <p className="text-xs text-red-400">Ссылка не распознана</p>}
    </div>
  }

  export default function Social({ embedded = false, onClose }: { embedded?: boolean; onClose?: () => void }) {
    const [open, setOpen] = useState(embedded), [state, setState] = useState<State | null>(null), [error, setError] = useState('')
    const [chatId, setChatId] = useState(''), [messages, setMessages] = useState<Msg[]>([]), [text, setText] = useState('')
    const [unread, setUnread] = useState<Record<string, number>>({}), [profile, setProfile] = useState<Person | null>(null)
    const [formPrompt, setFormPrompt] = useState<FormPrompt | null>(null)
    const active = useRef(''); active.current = open ? chatId : ''
    const end = useRef<HTMLDivElement>(null), typed = useRef(0), typingTimer = useRef(0)
    const [typing, setTyping] = useState(''), [projects, setProjects] = useState<Project[] | null>(null)
    const chat = state?.chats.find(c => c.id === chatId)
    const close = () => embedded ? onClose?.() : setOpen(false)

    const refresh = useCallback(async () => { try { setState(await api<State>('/me')); setError('') } catch (e) { setState(null); setError((e as Error).message) } }, [])
    const load = useCallback(async (id: string) => { if (id) setMessages(await api<Msg[]>(`/chats/${id}`)) }, [])
    const run = (p: Promise<unknown>) => { p.then(() => refresh()).catch(e => window.alert((e as Error).message)) }
    const notify = (title: string, body: string) => { if (!quiet() && window.Notification?.permission === 'granted') new Notification(title, { body }) }

    useEffect(() => { if (open) void refresh() }, [open, refresh])
    const [panel, setPanel] = useState(false)
    const [query, setQuery] = useState(''), [found, setFound] = useState<Person[]>([]), [searchNote, setSearchNote] = useState('')
    useEffect(() => {
      setFound([]); setSearchNote('')
      if (query.trim().length < 2) return
      let stale = false
      const timer = window.setTimeout(() => api<Person[]>(`/search?q=${encodeURIComponent(query.trim())}`)
        .then(list => { if (!stale) { setFound(list); setSearchNote(list.length ? '' : 'Никого не найдено') } })
        .catch(e => { if (!stale) setSearchNote((e as Error).message) }), 300)
      return () => { stale = true; clearTimeout(timer) }
    }, [query])
    const show = () => { setOpen(true); void window.Notification?.requestPermission() }
    useEffect(() => { window.addEventListener('vwb-chat', show); return () => window.removeEventListener('vwb-chat', show) }, [])
    // Live events; reconnects by itself, also after signing in
    useEffect(() => {
      const stop = new AbortController()
      const listen = async () => {
        while (!stop.signal.aborted) {
          try {
            const r = await fetch(apiUrl('/social/events'), { headers: headers(), signal: stop.signal })
            if (r.ok && r.body) {
              void refresh(); void load(active.current)
              const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
              let buffer = ''
              for (;;) {
                const { value, done } = await reader.read()
                if (done) break
                const parts = (buffer + value).split('\n\n'); buffer = parts.pop()!
                for (const part of parts.filter(x => x.startsWith('data: '))) {
                  const e = JSON.parse(part.slice(6))
                  if (e.type === 'typing') { if (e.chat === active.current) { setTyping(e.nick); clearTimeout(typingTimer.current); typingTimer.current = window.setTimeout(() => setTyping(''), 3000) } continue }
                  if (e.type === 'changed') { if (e.chat === active.current) void load(e.chat); continue }
                  if (e.type === 'request') notify('Заявка в друзья', e.from)
                  if (e.type === 'message') {
                    if (e.chat === active.current) void load(e.chat)
                    else setUnread(u => ({ ...u, [e.chat]: (u[e.chat] ?? 0) + 1 }))
                    if (e.chat !== active.current || document.hidden) notify(e.nick, e.text)
                  } else void refresh()
                }
              }
            }
          } catch { /* offline: try again */ }
          await new Promise(ok => setTimeout(ok, 4000))
        }
      }
      void listen()
      return () => stop.abort()
    }, [refresh, load])
    useEffect(() => { setMessages([]); setTyping(''); setProjects(null); void load(chatId).catch(() => {}); setUnread(u => ({ ...u, [chatId]: 0 })) }, [chatId, load])
    useEffect(() => { end.current?.scrollIntoView() }, [messages])

    const send = (file?: { name: string; data: string }) => { if (!text.trim() && !file) return; run(api(`/chats/${chatId}`, { text, file })); setText('') }
    const attach = (f?: File) => { if (!f) return; if (f.size > 5_000_000) return window.alert('Файл не больше 5 МБ'); const r = new FileReader(); r.onload = () => send({ name: f.name, data: r.result as string }); r.readAsDataURL(f) }
    const shareProject = (p: Project) => {
      const data = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(p))}`
      if (data.length > 7_000_000) return window.alert('Проект слишком большой: уменьшите фото')
      run(api(`/chats/${chatId}`, { text: `Проект «${p.name}»`, file: { name: `${p.name}.vwb.json`, data } })); setProjects(null)
    }
    const take = async (data: string) => {
      if (!data.startsWith('data:') || !window.confirm('Добавить копию проекта к себе? Страница обновится.')) return
      try { const p = ProjectSchema.parse(JSON.parse(await (await fetch(data)).text())); await saveProject({ ...p, id: 'p' + crypto.randomUUID().slice(0, 12), name: p.name + ' (от друга)' }, 0); window.location.reload() }
      catch { window.alert('Не удалось открыть проект') }
    }
    const direct = async (id: string) => { try { const c = await api<{ id: string }>('/chats', { members: [id] }); await refresh(); setChatId(c.id); setProfile(null) } catch (e) { window.alert((e as Error).message) } }
    const editProfile = () => setFormPrompt({
      title: state?.me ? 'Настроить профиль' : 'Создать профиль',
      description: 'Имя и короткое описание будут видны вашим собеседникам.',
      fields: [
        { key: 'nick', label: 'Никнейм', value: state?.me?.nick ?? '', placeholder: 'Например, alex', required: true },
        { key: 'about', label: 'О себе', value: state?.me?.about ?? '', placeholder: 'Расскажите немного о себе', multiline: true },
      ],
      onSubmit: values => { const nick = values.nick.trim(); if (nick) run(api('/profile', { nick, about: values.about })) },
    })
    const addFriend = () => setFormPrompt({
      title: 'Добавить друга',
      description: 'Введите никнейм, чтобы отправить запрос на добавление.',
      fields: [{ key: 'nick', label: 'Никнейм', value: '', placeholder: 'Никнейм друга', required: true }],
      onSubmit: values => { const nick = values.nick.trim(); if (nick) run(api('/add', { nick })) },
    })
    const newGroup = () => {
      if (!state) { setError('Войдите в аккаунт на странице «Аккаунт», чтобы создать группу.'); return }
      setFormPrompt({
        title: 'Новая группа',
        description: 'Задайте название и выберите участников по никнейму.',
        fields: [
          { key: 'name', label: 'Название группы', value: '', placeholder: 'Например, Команда', required: true },
          { key: 'nicks', label: 'Никнеймы друзей через запятую', value: state.friends.map(f => f.nick).join(', '), placeholder: 'alex, maria', required: true },
        ],
        onSubmit: values => {
          const name = values.name.trim(), wanted = values.nicks.toLowerCase().split(',').map(s => s.trim())
          if (name) run(api('/chats', { name, members: state.friends.filter(f => wanted.includes(f.nick.toLowerCase())).map(f => f.id) }))
        },
      })
    }
    const total = Object.values(unread).reduce((a, b) => a + b, 0) + (state?.requests.length ?? 0)

    if (!open) return embedded ? null : <button className="social-launcher btn-primary fixed bottom-4 right-4 z-40" onClick={show}>Чаты{total ? ` (${total})` : ''}</button>
    const groups = state?.chats.filter(c => c.group) ?? [], directs = state?.chats.filter(c => !c.group) ?? []
    const pick = (id: string) => { setChatId(id); setProfile(null) }
    const bubble = (nick: string, size = 'w-10 h-10') => <span className={`${size} rounded-full grid place-items-center shrink-0 font-semibold text-white`} style={{ background: `hsl(${[...nick].reduce((n, c) => n + c.charCodeAt(0) * 7, 0) % 360} 55% 52%)` }}>{nick[0]?.toUpperCase()}</span>
    const rail = (active: boolean) => `relative w-12 h-12 grid place-items-center font-semibold transition-all ${active ? 'rounded-2xl bg-violet-600 text-white' : 'rounded-3xl bg-[#23222c] hover:rounded-2xl hover:bg-violet-700'}`
    const badge = (n?: number) => n ? <b className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full px-1.5">{n}</b> : null
    const row = (active: boolean) => `flex items-center gap-2 text-left rounded-lg px-2 py-1.5 ${active ? 'bg-violet-600/20 text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'}`
    const round = 'w-8 h-8 rounded-full bg-[#292733] hover:bg-violet-700 grid place-items-center'
    const listProjectsToggle = () => { if (projects) setProjects(null); else listProjects().then(l => setProjects(l.flatMap(x => { const r = ProjectSchema.safeParse(x.data); return r.success ? [r.data] : [] }))).catch(e => window.alert((e as Error).message)) }
    const people = (title: string, list: Person[]) => list.length > 0 && <div className="mb-4"><p className="text-xs text-zinc-400 mb-1">{title} — {list.length}</p>{list.map(f => <button key={f.id} className={row(false) + ' w-full'} onClick={() => setProfile(f)}>{bubble(f.nick, 'w-8 h-8')}<span className="flex-1">{f.nick}{(f as { busy?: boolean }).busy && <small className="ml-2 text-amber-300">занят</small>}</span><span style={{ color: f.online ? '#23a55a' : '#80848e' }}>●</span></button>)}</div>
    return <div className={`chat-platform ${embedded ? 'chat-embedded' : 'fixed inset-0 z-50'} bg-[#111117] text-zinc-100 text-sm flex`}>
      <nav className="w-[72px] shrink-0 bg-[#101016] border-r border-white/5 flex flex-col items-center gap-2 py-3 overflow-auto">
        <button className={rail(false)} title="На главную" onClick={close}>←</button>
        <span className="w-8 border-t border-zinc-700" />
        {groups.map(c => <button key={c.id} className={rail(c.id === chatId)} title={c.name} onClick={() => pick(c.id)}>{c.name.slice(0, 2).toUpperCase()}{badge(unread[c.id])}</button>)}
      </nav>
      <aside className="w-44 sm:w-60 shrink-0 bg-[#17171f] border-r border-white/5 flex flex-col min-h-0">
        <div className="h-12 shrink-0 border-b border-black/30 px-3 flex items-center justify-between font-semibold">{chat?.group ? chat.name : 'Сообщения'}</div>
        <div className="flex-1 overflow-auto p-2 flex flex-col gap-0.5">
          {state && !state.me && <button className="btn-primary mb-2" onClick={editProfile}>Выбрать никнейм</button>}
          {state?.me && <input className="input mb-2 w-full" placeholder="Найти по никнейму…" value={query} onChange={e => setQuery(e.target.value)} />}
          {found.map(f => <button key={f.id} className={row(false)} onClick={() => { setProfile(f); setQuery('') }}>{bubble(f.nick, 'w-8 h-8')}<span className="flex-1 truncate">{f.nick}</span></button>)}
          {searchNote && <p className="text-xs text-zinc-500 px-2 mb-2">{searchNote}</p>}
          {state?.requests.map(r => <div key={r.id} className="flex items-center gap-1 bg-[#232428] rounded p-2"><span className="flex-1">{r.nick} хочет дружить</span><button className={round} onClick={() => run(api('/answer', { id: r.id, accept: true }))}>✓</button><button className={round} onClick={() => run(api('/answer', { id: r.id, accept: false }))}>✕</button></div>)}
          <div className="chat-direct-heading">
            <p>ЛИЧНЫЕ СООБЩЕНИЯ</p>
            <div className="flex gap-1"><button className="chat-list-action" title="Создать группу" aria-label="Создать группу" onClick={newGroup}>+ Группа</button><button className="chat-list-action" title="Добавить друга" aria-label="Добавить друга" onClick={addFriend}>+ Друг</button></div>
          </div>
          {directs.map(c => <button key={c.id} className={row(c.id === chatId)} onClick={() => pick(c.id)}>{bubble(c.name, 'w-8 h-8')}<span className="flex-1 truncate">{c.name}</span>{unread[c.id] ? <b className="bg-red-600 text-white rounded-full px-2">{unread[c.id]}</b> : null}</button>)}
          {groups.length > 0 && <p className="text-xs text-zinc-400 mt-4 mb-1">ГРУППЫ</p>}
          {groups.map(c => <button key={c.id} className={row(c.id === chatId)} onClick={() => pick(c.id)}># {c.name}</button>)}
        </div>
        {state?.me && <button className="bg-[#232428] p-2 flex items-center gap-2 text-left" title="Изменить профиль" onClick={editProfile}>{bubble(state.me.nick, 'w-9 h-9')}<span className="truncate"><b>{state.me.nick}</b><br /><span className="text-xs text-green-500">в сети</span></span></button>}
      </aside>
      <main className="flex-1 flex flex-col min-h-0 min-w-0">
        <div className="h-12 shrink-0 border-b border-black/30 px-4 flex items-center gap-2 font-semibold">
          <span className="flex-1 truncate">{chat ? `${chat.group ? '# ' : '@ '}${chat.name}` : 'Выберите чат'}</span>
          {chat && <button className="chat-text-action" title="Участники и друзья" onClick={() => setPanel(!panel)}>👥 Участники</button>}
          {chat?.group && <button className="chat-text-action" title="Выйти из группы" onClick={() => { if (window.confirm('Выйти из группы?')) { run(api(`/chats/${chat.id}/leave`, {})); setChatId('') } }}>Выйти из группы</button>}
        </div>
        {error && <p className="p-4">{error}</p>}
        {chat ? <>
          {chat.group && <Shared key={chat.id} chat={chat} run={run} />}
          <div className="flex-1 overflow-auto p-4">
            {messages.map((m, i) => {
              const day = new Date(m.at).toLocaleDateString('ru', { day: 'numeric', month: 'long' }), newDay = i === 0 || day !== new Date(messages[i - 1].at).toLocaleDateString('ru', { day: 'numeric', month: 'long' })
              return <div key={m.id}>
                {newDay && <div className="flex items-center gap-2 my-3 text-xs text-zinc-400"><span className="flex-1 border-t border-zinc-600" />{day}<span className="flex-1 border-t border-zinc-600" /></div>}
                <div className="flex gap-3 py-2 group">{bubble(m.nick)}<div className="min-w-0 flex-1">
                  <b>{m.nick}</b> <span className="text-xs text-zinc-400">{new Date(m.at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}{m.edited ? ' · изменено' : ''}</span>
                  {m.from === state?.me?.id && <span className="ml-2 text-xs text-zinc-400 opacity-0 group-hover:opacity-100 focus-within:opacity-100"><button onClick={() => setFormPrompt({ title: 'Изменить сообщение', fields: [{ key: 'text', label: 'Текст сообщения', value: m.text, multiline: true, required: true }], onSubmit: values => { const text = values.text.trim(); if (text) run(api(`/chats/${chatId}/msg/${m.id}`, { text })) } })}>изменить</button> · <button onClick={() => { if (window.confirm('Удалить сообщение?')) run(api(`/chats/${chatId}/msg/${m.id}`, { remove: true })) }}>удалить</button></span>}
                  <div className="whitespace-pre-wrap break-words">{m.text}</div>
                  {m.file && <a className="text-sky-400 underline" href={m.file.data} download={m.file.name}>{/^data:image\/(png|jpeg|gif|webp)/.test(m.file.data) && <img src={m.file.data} alt="" className="max-h-64 max-w-full rounded-lg my-1" />}{m.file.name}</a>}
                  {m.file?.name.endsWith('.vwb.json') && <button className="btn ml-2" onClick={() => void take(m.file!.data)}>Добавить к себе</button>}
                </div></div>
              </div>
            })}
            <div ref={end} />
          </div>
          {typing && <p className="px-4 text-xs text-zinc-400">{typing} печатает…</p>}
          {projects && <div className="px-4 pb-2 flex flex-wrap gap-2">{projects.length ? projects.map(p => <button key={p.id} className="btn" onClick={() => shareProject(p)}>{p.name}</button>) : 'Проектов нет'}</div>}
          <div className="mx-4 mb-4 rounded-lg bg-[#383a40] flex items-center gap-2 px-3 py-2">
            <label className="chat-text-action cursor-pointer" title="Файл до 5 МБ">📎 Файл<input type="file" hidden onChange={e => { attach(e.target.files?.[0]); e.target.value = '' }} /></label>
            <input className="flex-1 min-w-0 bg-transparent outline-none py-1" placeholder={`Написать ${chat.group ? '#' : '@'}${chat.name}`} value={text} onChange={e => { setText(e.target.value); if (Date.now() - typed.current > 2000) { typed.current = Date.now(); void api(`/chats/${chatId}/typing`, {}).catch(() => {}) } }} onKeyDown={e => { if (e.key === 'Enter') send() }} />
            <button className="chat-text-action" title="Отправить свой проект" onClick={listProjectsToggle}>🗂 Проект</button>
            <button className="chat-text-action" onClick={() => send()}>Отправить</button>
          </div>
        </> : <div className="flex-1 overflow-auto p-6 max-w-md w-full mx-auto">{people('ДРУЗЬЯ', state?.friends ?? [])}</div>}
      </main>
      {(panel || profile) && <aside className="w-60 shrink-0 bg-[#17171f] border-l border-white/5 p-3 overflow-auto absolute right-0 top-12 bottom-0 lg:static">
        {profile && <div className="bg-[#232428] rounded-lg p-3 mb-3 grid gap-2 justify-items-center">{bubble(profile.nick, 'w-16 h-16 text-2xl')}<b>{profile.nick}</b><span className="text-zinc-400">{profile.about || 'Нет описания'}</span>{state?.friends.some(f => f.id === profile.id) ? <><button className="btn-primary" onClick={() => void direct(profile.id)}>Написать</button><button className="btn" onClick={() => { if (window.confirm('Удалить из друзей?')) { run(api('/unfriend', { id: profile.id })); setProfile(null) } }}>Удалить из друзей</button></> : profile.id !== state?.me?.id && <button className="btn" onClick={() => run(api('/add', { nick: profile.nick }))}>Добавить в друзья</button>}<button className="btn" onClick={() => setProfile(null)}>Закрыть</button></div>}
        {chat?.group && people('УЧАСТНИКИ', chat.members)}
        {people('ДРУЗЬЯ', state?.friends ?? [])}
      </aside>}
      {formPrompt && <div className="platform-dialog-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setFormPrompt(null) }}>
        <form className="platform-dialog" role="dialog" aria-modal="true" aria-labelledby="chat-dialog-title" onSubmit={e => {
          e.preventDefault()
          const values = Object.fromEntries(formPrompt.fields.map(field => [field.key, (e.currentTarget.elements.namedItem(field.key) as HTMLInputElement | HTMLTextAreaElement).value]))
          formPrompt.onSubmit(values); setFormPrompt(null)
        }}>
          <div className="platform-dialog-heading"><span className="platform-dialog-mark">✳</span><div><h2 id="chat-dialog-title">{formPrompt.title}</h2><p>{formPrompt.description || 'Изменения сохраняются в вашем аккаунте.'}</p></div><button type="button" aria-label="Закрыть" onClick={() => setFormPrompt(null)}>×</button></div>
          <div className="grid gap-4">{formPrompt.fields.map(field => <label key={field.key} className="grid gap-2 text-xs font-medium text-zinc-300">{field.label}
            {field.multiline ? <textarea className="input platform-dialog-input min-h-24 resize-y" name={field.key} defaultValue={field.value} placeholder={field.placeholder} required={field.required} autoFocus={field.key === formPrompt.fields[0].key} />
              : <input className="input platform-dialog-input" name={field.key} defaultValue={field.value} placeholder={field.placeholder} required={field.required} autoFocus={field.key === formPrompt.fields[0].key} />}
          </label>)}</div>
          <div className="platform-dialog-actions"><button type="button" className="btn" onClick={() => setFormPrompt(null)}>Отмена</button><button type="submit" className="btn-primary">Сохранить</button></div>
        </form>
      </div>}
    </div>
  }
