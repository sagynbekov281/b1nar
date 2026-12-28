import BackgroundPicker from './BackgroundPicker'
import { applyInfo } from './extras'
import { useMemo, useState } from 'react'
import { categories, templates, features, buildProject } from './engine/registry'
import { designStyles, applyStyle } from './engine/styles'
import { animations } from './engine/anim'
import { previewSite } from './engine/preview'
import type { Project } from './engine/config'

const CATS: Record<string, string> = { Travel: 'Туризм', Restaurant: 'Ресторан', 'E-commerce': 'Магазин', Portfolio: 'Портфолио', Business: 'Бизнес', Blog: 'Блог', Blank: 'Пустой сайт' }
const FEATS: Record<string, string> = { contact: 'Форма связи на главной', testimonials: 'Отзывы', stats: 'Цифры и факты', faq: 'Вопросы и ответы', animations: 'Анимация при прокрутке' }
const STEPS = ['Бизнес', 'Дизайн', 'Функции']

export default function Wizard({ onCreate, onCancel, onMobile }: { onCreate: (p: Project) => void | Promise<void>; onCancel: () => void; onMobile: (name: string) => void }) {
  const [type, setType] = useState<'choose' | 'site'>('choose')
  const [step, setStep] = useState(0)
  const [name, setName] = useState('Мой сайт')
  const [cat, setCat] = useState(categories[0])
  const [tpl, setTpl] = useState(templates[0].id)
  const [style, setStyle] = useState('')
  const [accent, setAccent] = useState('')
  const [fs, setFs] = useState<string[]>([])
  const [anim, setAnim] = useState('')
  const [info, setInfo] = useState({ phone: '', email: '', address: '', whatsapp: true })
  const [mobile, setMobile] = useState(false)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [look, setLook] = useState<{ css: string; bg?: string; text?: string }>({ css: '' }), [find, setFind] = useState('')

  const project = useMemo(() => {
    const base = templates.find(t => t.id === tpl)!
    const p = applyStyle(buildProject(name.trim() || 'Мой сайт', tpl, base.theme.accent, fs), style)
    const q = accent ? { ...p, theme: { ...p.theme, accent } } : p
    return anim ? { ...q, pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(b => b.type === 'navbar' || b.type === 'footer' ? b : { ...b, style: { ...b.style, anim } }) })) } : q
  }, [name, tpl, style, accent, fs, anim])
  const full = useMemo(() => {
    const q = applyInfo(project, name.trim() === 'Мой сайт' ? '' : name.trim(), info)
    return { ...q, theme: { ...q.theme, bg: look.bg ?? q.theme.bg, text: look.text ?? q.theme.text }, site: { ...q.site, css: look.css || q.site.css } }
  }, [project, name, info, look])
  const changeLook = (fn: (q: Project) => Project) => setLook(() => { const q = fn(full); return { css: q.site.css, bg: q.theme.bg, text: q.theme.text } })
  const html = useMemo(() => previewSite(full), [full])

  const pickCat = (c: string) => { setCat(c); setTpl(templates.find(t => t.category === c)!.id); setAccent('') }
  const toggle = (id: string) => setFs(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const create = async () => {
    setBusy(true); setErr('')
    try { await onCreate(full) }
    catch (e) { setErr(e instanceof TypeError ? 'Сервер не запущен. Запустите его командой: npm run server' : (e as Error).message); setBusy(false) }
  }
  const chip = (on: boolean) => on ? 'btn-primary' : 'btn'

  if (type === 'choose') return (
    <main className="project-type-screen">
      <div className="project-type-content">
        <button className="wizard-back" onClick={onCancel} aria-label="Вернуться к проектам">←</button>
        <header className="project-type-heading">
          <span className="workspace-eyebrow">НОВЫЙ ПРОЕКТ</span>
          <h1>Что будем создавать?</h1>
          <p>Выберите тип проекта, чтобы перейти к подходящим инструментам.</p>
        </header>
        <div className="project-type-options">
          <button className="project-type-option" onClick={() => setType('site')}>
            <span className="project-type-icon">▧</span>
            <strong>Веб-сайт</strong>
            <small>Соберите сайт из готовых блоков, выберите дизайн и опубликуйте его.</small>
            <span className="project-type-link">Перейти к созданию <i>→</i></span>
          </button>
          <button className="project-type-option" onClick={() => onMobile('')}>
            <span className="project-type-icon"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg></span>
            <strong>Мобильное приложение</strong>
            <small>Выберите шаблон приложения и скачайте готовый Flutter-проект.</small>
            <span className="project-type-link">Открыть Flutter-шаблоны <i>→</i></span>
          </button>
        </div>
      </div>
    </main>
  )

  return (
    <div className="workspace-wizard grid lg:grid-cols-[360px_1fr] min-h-screen lg:h-screen">
      <aside className="wizard-side panel border-r flex flex-col min-h-0">
        <div className="wizard-heading"><button className="wizard-back" onClick={onCancel} aria-label="Вернуться к проектам">←</button><span><b>Новый проект</b><small>Создание сайта</small></span></div>
        <div className="wizard-steps">{STEPS.map((s, i) => <button key={s} className={`wizard-step ${i === step ? 'wizard-step-active' : ''} ${i < step ? 'wizard-step-done' : ''}`} onClick={() => setStep(i)}><span>{i < step ? '✓' : i + 1}</span><span>{s}</span></button>)}</div>
        <div className="flex-1 overflow-auto px-5 pb-5 grid content-start gap-5 text-sm">
          {step === 0 && <>
            <label className="grid gap-1">Название сайта<input className="input" value={name} onChange={e => setName(e.target.value)} /></label>
            {([['phone', 'Телефон'], ['email', 'Email'], ['address', 'Адрес']] as const).map(([k, l]) => <label key={k} className="grid gap-1">{l}<input className="input" value={info[k]} onChange={e => setInfo({ ...info, [k]: e.target.value })} /></label>)}
            <label className="flex gap-2"><input type="checkbox" checked={info.whatsapp} onChange={e => setInfo({ ...info, whatsapp: e.target.checked })} />Кнопка WhatsApp на этот номер</label>
            <div className="grid gap-2">Чем занимаетесь?
              <input className="input" placeholder="Найти категорию…" value={find} onChange={e => setFind(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">{categories.filter(c => (CATS[c] ?? c).toLowerCase().includes(find.toLowerCase())).map(c => <button key={c} className={chip(c === cat)} onClick={() => pickCat(c)}>{CATS[c] ?? c}</button>)}</div></div>
          </>}
          {step === 1 && <>
            <div className="grid gap-2">Структура сайта
              <div className="grid grid-cols-2 gap-2">{templates.filter(t => t.category === cat).map(t => <button key={t.id} className={chip(t.id === tpl)} onClick={() => setTpl(t.id)}>{t.name}</button>)}</div></div>
            <div className="grid gap-2">Стиль
              <div className="grid grid-cols-2 gap-2">
                {[{ id: '', name: 'Как в шаблоне', theme: templates.find(t => t.id === tpl)!.theme }, ...designStyles].map(s => (
                  <button key={s.id} onClick={() => { setStyle(s.id); setAccent(''); setLook(l => ({ css: l.css })) }} className={`rounded-lg border-2 p-3 text-left ${s.id === style ? 'border-violet-500' : 'border-transparent'}`} style={{ background: s.theme.bg, color: s.theme.text }}>
                    <span className="block h-2 w-10 rounded-full mb-2" style={{ background: s.theme.accent }} />{s.name}
                  </button>))}
              </div></div>
            <BackgroundPicker p={full} change={changeLook} />
            <label className="flex items-center gap-3">Цвет кнопок<input type="color" value={project.theme.accent} onChange={e => setAccent(e.target.value)} className="h-9 w-16 bg-transparent" /></label>
          </>}
          {step === 2 && <div className="grid gap-3"><label className="grid gap-1">Анимация блоков<select className="input" value={anim} onChange={e => setAnim(e.target.value)}><option value="">Без анимации</option>{animations.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>{features.filter(f => f.id !== 'animations').map(f => <label key={f.id} className="flex gap-2"><input type="checkbox" checked={fs.includes(f.id)} onChange={() => toggle(f.id)} />{FEATS[f.id] ?? f.label}</label>)}</div>}
        </div>
        <div className="p-5 flex gap-2">
          <button className="btn" onClick={() => step ? setStep(step - 1) : onCancel()}>{step ? 'Назад' : 'Отмена'}</button>
          {step < 2 && <button className="btn" onClick={() => setStep(step + 1)}>Дальше</button>}
          <button className="btn-primary ml-auto" disabled={busy} onClick={create}>{busy ? 'Создаём…' : 'Создать сайт'}</button>
        </div>
        {err && <p className="px-5 pb-4 text-sm text-red-400">{err}</p>}
      </aside>
      <main className="wizard-preview-shell flex flex-col gap-3 p-4 min-h-[70vh]">
        <div className="wizard-preview-bar"><span><i /> Предпросмотр сайта</span><div className="flex gap-1"><button className={chip(!mobile)} onClick={() => setMobile(false)}>▣ Компьютер</button><button className={chip(mobile)} onClick={() => setMobile(true)}>▯ Телефон</button><button className="btn" onClick={() => window.dispatchEvent(new Event('vwb-chat'))}>Чаты</button></div></div>
        <iframe title="Предпросмотр" srcDoc={html} sandbox="allow-scripts" className="flex-1 mx-auto rounded-xl border border-zinc-800" style={{ width: mobile ? 390 : '100%', maxWidth: '100%' }} />
      </main>
    </div>
  )
}
