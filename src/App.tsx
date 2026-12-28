import AccountSettings from './AccountSettings'
import ResetPassword from './ResetPassword'
import Tools, { toTrash } from './Tools'
import { useWork, WorkBar, ProjectMeta } from './Work'
import { applyInfo } from './extras'
import { Demo } from './MyTools'
import { downloadFull } from './fullstack'
import Mobile from './mobile/Mobile'
import { downloadBackup, downloadQr } from './extras'
import { useEffect, useState } from 'react'
import { ApiError, auth, ensureSession, startGuestSession, listProjects, saveProject, deleteProject, type Role, type Session } from './api'
import { downloadZip } from './engine/generator'
import { uid } from './engine/registry'
import { ProjectSchema, type Project } from './engine/config'
import Wizard from './Wizard'
import Editor from './Editor'
import { FormDialog, type FormField } from './Dialogs'
import Social from './Social'

type Entry = { project: Project; rev: number; role: Role }
type PromptRequest = { title: string; description: string; fields: FormField[]; onSubmit: (values: Record<string, string>) => void | Promise<void> }

function errorMessage(e: unknown) {
  if (e instanceof ApiError) return e.message
  if (e instanceof TypeError) return 'Cannot connect to the server. Start the app with npm start.'
  return 'Something went wrong.'
}

function Sidebar({ session, entries, active, onProfile, onProjects, onChat, onOpen }: {
  session: Session
  entries: Entry[]
  active: 'projects' | 'chat' | 'none'
  onProfile: () => void
  onProjects: () => void
  onChat: () => void
  onOpen: (entry: Entry) => void
}) {
  const recent = entries.slice(0, 5)
  const nav = (selected: boolean) => `workspace-nav-item ${selected ? 'workspace-nav-active' : ''}`
  return <aside className="workspace-sidebar">
    <div className="workspace-brand">
      <img src="/logo.png" alt="" className="w-10 h-10" />
      <span><b>BINAR</b><small>WEBSITE BUILDER</small></span>
    </div>
    <div className="workspace-nav-label">ПЛАТФОРМА</div>
    <nav className="grid gap-1">
      <button className={nav(active === 'projects')} onClick={onProjects}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>Проекты</button>
      <button className={nav(active === 'chat')} onClick={onChat}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Чаты</button>
    </nav>
    <div className="workspace-nav-label mt-8">ПОСЛЕДНИЕ ПРОЕКТЫ</div>
    <nav className="grid gap-1">
      {recent.map(entry => <button key={entry.project.id} className="workspace-recent-item" title={entry.project.name} onClick={() => onOpen(entry)}><span className="workspace-project-dot">{entry.project.name.slice(0, 1).toUpperCase()}</span><span className="truncate">{entry.project.name}</span></button>)}
      {!recent.length && <p className="px-3 text-xs leading-5 text-zinc-600">Созданные сайты появятся здесь</p>}
    </nav>
    <button className="workspace-account" onClick={onProfile} title="Открыть аккаунт">
      <span className="workspace-avatar">{(session.email || 'G').slice(0, 1).toUpperCase()}</span>
      <span className="min-w-0 flex-1 truncate"><b>{session.guest ? 'Гостевой аккаунт' : session.email}</b><small>Аккаунт</small></span>
      <span aria-hidden="true">↗</span>
    </button>
  </aside>
}

function Profile({ session, onAuth, onSignOut }: { session: Session; onAuth: (session: Session) => void; onSignOut: () => Promise<void> }) {
  const [mode, setMode] = useState<'login' | 'register' | null>(null)
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [err, setErr] = useState('')
  const [nick, setNick] = useState('')
  const [forgot, setForgot] = useState(false)
  const [busy, setBusy] = useState(false)
  const go = async () => {
    if (!mode) return
    setBusy(true); setErr('')
    try { onAuth(await auth(mode, email, password, nick.trim())) }
    catch (e) { setErr(errorMessage(e)) }
    finally { setBusy(false) }
  }
  return (
    <div className="max-w-2xl mx-auto p-8">
      <section className="panel border rounded-lg p-6 grid gap-4">
        {session.guest ? <p className="text-sm text-zinc-400">Вы работаете без аккаунта: проекты привязаны к этому браузеру. Зарегистрируйтесь, чтобы открыть их с другого устройства.</p> : <p className="text-sm text-zinc-400">Вы вошли как {session.email}</p>}
        {mode ? <>
          <h2 className="font-medium">{mode === 'register' ? 'Регистрация' : 'Вход'}</h2>
          {mode === 'register' && <input className="input" placeholder="Никнейм (по нему вас найдут друзья)" maxLength={24} value={nick} onChange={e => setNick(e.target.value)} />}
          <input className="input" type="email" placeholder="Логин (ваш email)" value={email} onChange={e => setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Пароль (от 8 символов)" value={password} onChange={e => setPassword(e.target.value)} />
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={() => void go()}>{busy ? 'Подождите…' : mode === 'register' ? 'Регистрация' : 'Вход'}</button>
            <button className="btn" disabled={busy} onClick={() => { setMode(null); setErr('') }}>Отмена</button>
          </div>
          {mode === 'login' && <button className="text-sm text-violet-300 w-fit" onClick={() => setForgot(true)}>Забыли пароль?</button>}
          {forgot && <ResetPassword initialEmail={email} onDone={() => setForgot(false)} />}
          {err && <p className="text-sm text-red-400">{err}</p>}
        </> : session.guest ? <div className="flex gap-2">
          <button className="btn-primary" onClick={() => setMode('register')}>Регистрация</button>
          <button className="btn" onClick={() => setMode('login')}>Войти</button>
        </div> : <button className="btn w-fit" onClick={() => void onSignOut()}>Выйти</button>}
      </section>
      <p className="mt-4 text-xs text-zinc-500">Guest projects are moved to your account when you create an account or sign in.</p>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionError, setSessionError] = useState('')
  const [view, setView] = useState<'dash' | 'wizard' | 'editor' | 'profile' | 'chat'>('dash')
  const [settingsNotice, setSettingsNotice] = useState(false)
  const [mobile, setMobile] = useState<string | null>(null)
  const [demo, setDemo] = useState(false)
  const work = useWork()
  const [entries, setEntries] = useState<Entry[]>([])
  const [current, setCurrent] = useState<Entry | null>(null)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [promptDialog, setPromptDialog] = useState<PromptRequest | null>(null)
  const loadSession = () => ensureSession().then(setSession).catch(e => setSessionError(errorMessage(e)))
  useEffect(() => { void loadSession() }, [])
  const refresh = async () => {
    try {
      const l = await listProjects()
      setEntries(l.flatMap(x => { const r = ProjectSchema.safeParse(x.data); return r.success ? [{ project: r.data, rev: x.rev, role: x.role }] : [] }))
      setError('')
    } catch (e) { setError(errorMessage(e)) }
  }
  useEffect(() => { if (session && view === 'dash') void refresh() }, [view, session])
  useEffect(() => {
    const openChat = () => setView('chat')
    window.addEventListener('vwb-chat', openChat)
    return () => window.removeEventListener('vwb-chat', openChat)
  }, [])
  const removeProject = async (project: Project) => {
    if (!toTrash(project) && !window.confirm('В корзине нет места. Удалить проект навсегда?')) return
    setDeletingId(project.id)
    setError('')
    try {
      await deleteProject(project.id)
      setEntries(current => current.filter(entry => entry.project.id !== project.id))
      await refresh()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setDeletingId(null)
    }
  }

  if (!session) return <main className="max-w-sm mx-auto mt-32 grid gap-3">
    <h1 className="text-xl font-semibold"><span className="text-violet-400">▲</span> Конструктор сайтов</h1>
    {sessionError ? <><p className="text-sm text-red-400">{sessionError}</p><button className="btn" onClick={() => { setSessionError(''); void loadSession() }}>Повторить</button><p className="text-sm text-zinc-400">Проверьте, что проект запущен командой npm start.</p></> : <p className="text-sm text-zinc-400">Загрузка…</p>}
  </main>
  if (view === 'profile') return <div className="workspace-shell">
    <Sidebar session={session} entries={entries} active="none" onProfile={() => setView('profile')} onProjects={() => setView('dash')} onChat={() => setView('chat')} onOpen={entry => { setCurrent(entry); setView('editor') }} />
    <main className="workspace-main">
      <header className="workspace-topbar"><div><span className="workspace-eyebrow">АККАУНТ</span><h1>Аккаунт</h1></div><div className="flex gap-2"><button className="btn" onClick={() => setSettingsNotice(!settingsNotice)}>Настройки</button><button className="btn" onClick={() => setView('dash')}>← К проектам</button></div></header>
      {settingsNotice && <AccountSettings email={session.guest ? null : session.email} />}
      <Profile session={session} onAuth={s => { setSession(s); setView('dash') }} onSignOut={async () => { try { setSession(await startGuestSession()); setView('dash') } catch (e) { setError(errorMessage(e)) } }} />
    </main>
  </div>
  if (view === 'chat') return <div className="workspace-shell">
    <Sidebar session={session} entries={entries} active="chat" onProfile={() => setView('profile')} onProjects={() => setView('dash')} onChat={() => setView('chat')} onOpen={entry => { setCurrent(entry); setView('editor') }} />
    <main className="workspace-main workspace-chat-main">
      <header className="workspace-topbar"><div><span className="workspace-eyebrow">ВАША РАБОЧАЯ ОБЛАСТЬ</span><h1>Чаты</h1></div></header>
      <Social embedded onClose={() => setView('dash')} />
    </main>
  </div>
  if (demo) return <Demo onClose={() => setDemo(false)} />
  if (mobile !== null) return <Mobile initialName={mobile} onClose={() => { setMobile(null); setView('dash') }} />
  if (view === 'wizard') return <Wizard onCancel={() => setView('dash')} onMobile={name => setMobile(name)} onCreate={async p => { const { rev } = await saveProject(p, 0); setCurrent({ project: p, rev, role: 'owner' }); setView('editor') }} />
  if (view === 'editor' && current) return <Editor key={current.project.id} initial={current.project} rev={current.rev} role={current.role} onExit={() => setView('dash')} />
  const arranged = work.arrange(entries)
  return <div className="workspace-shell">
    <Sidebar session={session} entries={arranged} active="projects" onProfile={() => setView('profile')} onProjects={() => { setView('dash'); work.setSearch('') }} onChat={() => setView('chat')} onOpen={entry => { setCurrent(entry); setView('editor') }} />
    <main className="workspace-main">
      <header className="workspace-topbar">
        <div><span className="workspace-eyebrow">ВАША РАБОЧАЯ ОБЛАСТЬ</span><h1>Проекты</h1></div>
        <div className="workspace-top-actions">
          <label className="workspace-search"><span aria-hidden="true">⌕</span><input aria-label="Поиск проектов" placeholder="Поиск по проектам…" value={work.search} onChange={e => work.setSearch(e.target.value)} /></label>
          <button className="btn-primary workspace-create" onClick={() => setView('wizard')}><span>＋</span> Новый проект</button>
        </div>
      </header>
      <div className="workspace-content">
        <section className="workspace-welcome">
          <div><span className="workspace-eyebrow">СТУДИЯ СОЗДАНИЯ САЙТОВ</span><h2>Всё для ваших<br /><span>лучших проектов.</span></h2><p>Создавайте, редактируйте и публикуйте сайты в одном месте.</p><button className="btn-primary" onClick={() => setView('wizard')}>Создать проект <span className="ml-2">→</span></button></div>
          <div className="workspace-welcome-art" aria-hidden="true"><div className="workspace-art-orbit workspace-art-orbit-one" /><div className="workspace-art-orbit workspace-art-orbit-two" /><span><img src="/logo.png" alt="" style={{ width: '90%', height: '90%', objectFit: 'contain' }} /></span><i>BINAR</i></div>
        </section>
        <div className="workspace-section-heading">
          <span className="workspace-eyebrow">ВАШИ РАБОТЫ</span>
          <div className="workspace-section-row">
            <h2>Недавние проекты <span>{arranged.length}</span></h2>
            <div className="workspace-section-actions"><Tools projects={entries.map(x => x.project)} refresh={() => void refresh()} /><button className="btn" onClick={() => setView('wizard')}>＋ Новый проект</button></div>
          </div>
        </div>
        <div className="workspace-controls"><WorkBar work={work} /><span className="workspace-sort-note">Сохранены в вашем аккаунте</span></div>
        {error && <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300">{error}</p>}
        {entries.length === 0 ? <div className="workspace-empty"><span>▧</span><h3>Пока нет проектов</h3><p>Начните с шаблона или соберите сайт с нуля.</p><button className="btn-primary" onClick={() => setView('wizard')}>Создать первый проект</button></div>
          : arranged.length === 0 ? <div className="workspace-empty"><span>⌕</span><h3>Совпадений не найдено</h3><p>Попробуйте изменить запрос или сбросить фильтры.</p><button className="btn" onClick={() => { work.setSearch(''); work.setStatus('') }}>Сбросить фильтры</button></div>
            : <ul className="workspace-project-grid">
              {arranged.map(({ project: p, rev, role }) => (
                <li key={p.id} className="workspace-project-card panel">
                  <span data-project={p.name} hidden />
                  <div className="workspace-project-heading flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3"><span className="workspace-project-icon">{p.name.slice(0, 1).toUpperCase()}</span><div className="workspace-project-title min-w-0"><h3 className="truncate text-sm font-semibold text-zinc-100">{p.name}</h3><p className="mt-1 truncate text-xs text-zinc-500">{p.category}{role === 'editor' && <span className="ml-2 text-violet-300">· доступ открыт вам</span>}</p></div></div>
                    <details className="relative"><summary className="workspace-more" aria-label="Дополнительные действия">•••</summary><div className="panel border rounded-xl p-2 absolute right-0 z-10 grid gap-1 w-60 shadow-xl"><button className="btn text-left" onClick={() => setMobile(p.name)}>Добавить приложение</button><button className="btn text-left" onClick={() => void downloadFull(p)}>Сайт + приложение с общей базой</button><button className="btn text-left" onClick={() => setView('wizard')}>Добавить ещё сайт</button><button className="btn text-left" onClick={() => setPromptDialog({ title: 'Копия для нового заказчика', description: 'Создайте отдельную версию проекта для нового клиента.', fields: [{ name: 'name', label: 'Название заказчика', placeholder: 'Например, Кофейня на углу', required: true }], onSubmit: async values => { const name = values.name.trim(); await saveProject({ ...applyInfo(p, name, { phone: '', email: '', address: '', whatsapp: false }), id: uid(), name }, 0); await refresh() } })}>Копия для нового заказчика</button></div></details>
                  </div>
                  <div className="workspace-project-stats"><span><b>{p.pages.length}</b> страниц</span><span><b>{p.pages.flatMap(g => g.blocks).length}</b> блоков</span><span className="workspace-status"><i /> Сохранён</span></div>
                  <ProjectMeta id={p.id} work={work} />
                  <div className="workspace-project-actions">
                    <button className="btn-primary" onClick={() => { setCurrent({ project: p, rev, role }); setView('editor') }}>Открыть редактор <span className="ml-1">→</span></button>
                    <button className="btn" onClick={() => void saveProject({ ...p, id: uid(), name: p.name + ' copy' }, 0).then(() => refresh()).catch(e => setError(errorMessage(e)))} title="Создать копию">⧉</button>
                    <button className="btn" onClick={() => setPromptDialog({ title: 'Создать QR-код', description: 'Укажите адрес опубликованного сайта для QR-кода.', fields: [{ name: 'url', label: 'Адрес сайта', value: p.site.url || 'https://', type: 'url', placeholder: 'https://example.com', required: true }], onSubmit: values => downloadQr(values.url.trim(), p.name) })}>QR</button>
                    <button className="btn" onClick={() => downloadZip(p)}>ZIP</button>
                    {role === 'owner' && <button className="btn workspace-delete" disabled={deletingId !== null} onClick={() => void removeProject(p)}>{deletingId === p.id ? 'Удаляем…' : 'Удалить'}</button>}
                  </div>
                </li>
              ))}
            </ul>}
      </div>
    </main>
    {promptDialog && <FormDialog key={promptDialog.title} title={promptDialog.title} description={promptDialog.description} fields={promptDialog.fields} onClose={() => setPromptDialog(null)} onSubmit={promptDialog.onSubmit} />}
  </div>
}
