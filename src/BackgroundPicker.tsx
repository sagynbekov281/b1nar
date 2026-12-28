import { backgrounds, currentBackground, setBackground } from './engine/backgrounds'
import { toAsset } from './inspector'
import type { Project } from './engine/config'

export default function BackgroundPicker({ p, change }: { p: Project; change: (fn: (q: Project) => Project) => void }) {
  const current = currentBackground(p)
  const color = (bg: string) => change(q => ({ ...q, theme: { ...q.theme, bg } }))
  return <div className="grid gap-2 text-sm">
    <b>Задний фон</b>
    <label className="flex items-center gap-2">Цвет фона<input type="color" value={p.theme.bg} onChange={e => color(e.target.value)} className="h-8 w-14 bg-transparent" /></label>
    <label className="flex items-center gap-2">Цвет текста<input type="color" value={p.theme.text} onChange={e => change(q => ({ ...q, theme: { ...q.theme, text: e.target.value } }))} className="h-8 w-14 bg-transparent" /></label>
    <div className="grid grid-cols-2 gap-1 max-h-60 overflow-auto">
      <button type="button" className={current ? 'btn' : 'btn-primary'} onClick={() => change(q => setBackground(q, ''))}>Без узора</button>
      {backgrounds.map(([name, css]) => <button type="button" key={name} className="h-14 rounded-lg border border-zinc-700 text-xs" style={{ background: `${css}, ${p.theme.bg}`, color: p.theme.text, ['--accent' as string]: p.theme.accent }} onClick={() => change(q => setBackground(q, css))}>{name}</button>)}
    </div>
    <label className="btn cursor-pointer text-center">Своё фото на фон<input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { const a = await toAsset(f); if (a.data.length > 1_200_000) return window.alert('Фото слишком большое'); change(q => setBackground(q, a.data)) } catch { window.alert('Не удалось прочитать фото') } }} /></label>
  </div>
}
