import { animations } from './engine/anim'
import { readItems, L, uid, type Field, type Item, type Sub } from './engine/registry'
import type { Block, Project } from './engine/config'

export async function toAsset(file: File) {
  const base = file.name.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-') || 'image'
  if (file.type === 'image/svg+xml') {
    const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file) })
    return { id: uid(), name: base + '.svg', data }
  }
  const img = await createImageBitmap(file)
  const s = Math.min(1, 1280 / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const png = file.type === 'image/png' ? c.toDataURL('image/png') : '', usePng = png.length > 0 && png.length < 900_000
  return { id: uid(), name: base + (usePng ? '.png' : '.jpg'), data: usePng ? png : c.toDataURL('image/jpeg', 0.82) }
}

export type Ctx = { p: Project; addAsset: (f: File) => Promise<string>; browse?: (path: string) => void }
export const Num = ({ label, value, onChange, ph }: { label: string; value?: string; onChange: (v: string) => void; ph?: string }) => (
  <label className="grid gap-1 text-xs text-zinc-400">{label}<input className="input" inputMode="decimal" placeholder={ph ?? 'auto'} value={value ?? ''} onChange={e => onChange(e.target.value.replace(/[^\d.]/g, ''))} /></label>
)
export const ColorInput = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div className="flex items-center gap-2"><input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#8b5cf6'} onChange={e => onChange(e.target.value)} className="h-8 w-12 bg-transparent" /><span className="text-xs text-zinc-500 flex-1">{value || 'not set'}</span>{value && <button className="btn" onClick={() => onChange('')}>Очистить</button>}</div>
)
export function LinkInput({ value, ctx, onChange }: { value: string; ctx: Ctx; onChange: (v: string) => void }) {
  const isPage = ctx.p.pages.some(g => g.path === value)
  return (
    <div className="grid gap-1">
      <select className="input" value={isPage ? value : value ? '__custom' : ''} onChange={e => onChange(e.target.value === '__custom' ? 'https://' : e.target.value)}>
        <option value="">Без ссылки</option>
        {ctx.p.pages.map(g => <option key={g.id} value={g.path}>Страница: {g.name} ({g.path})</option>)}
        <option value="__custom">Внешняя ссылка, email или #раздел…</option>
      </select>
      {!isPage && value && <input className="input" value={value} onChange={e => onChange(e.target.value)} placeholder="https://…  mailto:…  #anchor" />}
    </div>
  )
}
export function ImageInput({ value, ctx, onChange, path }: { value: string; ctx: Ctx; onChange: (v: string) => void; path?: string }) {
  return (
    <div className="grid gap-1">
      <input className="input" value={value.startsWith('asset:') ? '' : value} placeholder="Ссылка на фото" onChange={e => onChange(e.target.value)} />
      {value.startsWith('asset:') && <div className="text-[11px] text-violet-300">Загруженное фото: {ctx.p.assets.find(a => 'asset:' + a.id === value)?.name ?? '(missing)'}</div>}
      <div className="flex gap-1">
        <label className="btn cursor-pointer whitespace-nowrap">Загрузить<input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onChange('asset:' + await ctx.addAsset(f)) }} /></label>
        {ctx.browse && path && <button className="btn" onClick={() => ctx.browse!(path)}>Выбрать фото</button>}
        {value && <button className="btn" onClick={() => onChange('')}>Убрать</button>}
      </div>
    </div>
  )
}
export function SubInput({ s, value, ctx, onChange, path }: { s: Sub | Field; value: string; ctx: Ctx; onChange: (v: string) => void; path: string }) {
  if (s.t === 'link') return <LinkInput value={value} ctx={ctx} onChange={onChange} />
  if (s.t === 'image') return <ImageInput value={value} ctx={ctx} onChange={onChange} path={path} />
  if (s.t === 'long') return <textarea className="input h-24" value={value} onChange={e => onChange(e.target.value)} />
  if (s.t === 'select') return <select className="input" value={value || s.opts![0][0]} onChange={e => onChange(e.target.value)}>{s.opts!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  if (s.t === 'number') return <input className="input" inputMode="decimal" value={value} onChange={e => onChange(e.target.value.replace(/[^\d.]/g, ''))} />
  if (s.t === 'color') return <ColorInput value={value} onChange={onChange} />
  return <input className="input" value={value} onChange={e => onChange(e.target.value)} />
}
export function ListEditor({ f, block, ctx, setProp, onDetail }: { f: Field; block: Block; ctx: Ctx; setProp: (k: string, v: string) => void; onDetail: (k: string, i: number) => void }) {
  const its = readItems(block.type, f.k, block.props[f.k])
  const save = (n: Item[]) => setProp(f.k, L(n))
  const mv = (i: number, d: number) => { const n = [...its], j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; save(n) }
  const title = (it: Item) => it[f.sub![0].k] || it.text || it.title || it.name || ''
  return (
    <div className="grid gap-2">
      {its.map((it, i) => (
        <details key={i} open={i === 0} className="rounded-md border border-zinc-800 bg-zinc-900/60">
          <summary className="px-2 py-1.5 text-sm cursor-pointer flex items-center justify-between gap-2">
            <span className="truncate">{block.type === 'free' ? `${it.kind}: ` : ''}{title(it) || `Пункт ${i + 1}`}</span>
            <span className="flex gap-1 text-zinc-400" onClick={e => e.preventDefault()}>
              <button onClick={() => mv(i, -1)} aria-label="Выше">↑</button><button onClick={() => mv(i, 1)} aria-label="Ниже">↓</button>
              <button onClick={() => save([...its.slice(0, i + 1), { ...it }, ...its.slice(i + 1)])} aria-label="Копия">⧉</button>
              <button className="hover:text-red-400" onClick={() => save(its.filter((_, j) => j !== i))} aria-label="Убрать">✕</button>
            </span>
          </summary>
          <div className="p-2 grid gap-2">
            {f.sub!.map(s => <label key={s.k} className="grid gap-1 text-xs text-zinc-400">{s.l}<SubInput s={s} value={it[s.k] ?? ''} ctx={ctx} path={`${f.k}.${i}.${s.k}`} onChange={v => save(its.map((x, j) => (j === i ? { ...x, [s.k]: v } : x)))} /></label>)}
            {block.type === 'cards' && <button className="btn-primary" onClick={() => onDetail(f.k, i)}>Сделать страницу из карточки</button>}
          </div>
        </details>
      ))}
      {block.type === 'free'
        ? <div className="grid grid-cols-4 gap-1">{(['text', 'image', 'button', 'shape'] as const).map(k => <button key={k} className="btn" onClick={() => save([...its, { ...f.add, kind: k, text: k === 'text' ? 'New text' : k === 'button' ? 'Button' : '', ...(k === 'shape' ? { h: '120', w: '20' } : k === 'image' ? { h: '200', w: '30' } : {}) }])}>+ {k}</button>)}</div>
        : <button className="btn" onClick={() => save([...its, { ...f.add }])}>+ Добавить</button>}
    </div>
  )
}

const Sec = ({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) => (
  <details open={open} className="border-t border-zinc-800 pt-2"><summary className="text-xs text-zinc-400 cursor-pointer py-1">{title}</summary><div className="grid gap-2 pt-2">{children}</div></details>
)
export function StyleEditor({ style, set, ctx, sel }: { style: Record<string, string>; set: (k: string, v: string) => void; ctx: Ctx; sel: string }) {
  const S = (k: string, opts: [string, string][]) => <select className="input" value={style[k] ?? ''} onChange={e => set(k, e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  return (
    <div className="grid gap-2">
      <Sec title="Размер и отступы" open>
        <div className="grid grid-cols-3 gap-2"><Num label="Мин. высота" value={style.h} onChange={v => set('h', v)} /><Num label="Макс. ширина" value={style.w} onChange={v => set('w', v)} /><Num label="Отступ по высоте" value={style.py} onChange={v => set('py', v)} ph="0" /></div>
        <div className="grid grid-cols-4 gap-2"><Num label="Сверху" value={style.pt} onChange={v => set('pt', v)} ph="0" /><Num label="Снизу" value={style.pb} onChange={v => set('pb', v)} ph="0" /><Num label="Снаружи ↑" value={style.mt} onChange={v => set('mt', v)} ph="0" /><Num label="Снаружи ↓" value={style.mb} onChange={v => set('mb', v)} ph="0" /></div>
        <label className="grid gap-1 text-xs text-zinc-400">Выравнивание{S('align', [['', 'Как обычно'], ['left', 'Слева'], ['center', 'По центру'], ['right', 'Справа']])}</label>
      </Sec>
      <Sec title="Вид">
        <label className="grid gap-1 text-xs text-zinc-400">Цвет фона<ColorInput value={style.bg ?? ''} onChange={v => set('bg', v)} /></label>
        <label className="grid gap-1 text-xs text-zinc-400">Цвет текста<ColorInput value={style.fg ?? ''} onChange={v => set('fg', v)} /></label>
        <label className="grid gap-1 text-xs text-zinc-400">Фото фона<ImageInput value={style.bgimg ?? ''} ctx={ctx} onChange={v => set('bgimg', v)} path="style.bgimg" /></label>
        <div className="grid grid-cols-3 gap-2"><Num label="Затемнить фото %" value={style.overlay} onChange={v => set('overlay', v)} ph="0" /><Num label="Скругление px" value={style.radius} onChange={v => set('radius', v)} ph="0" /><Num label="Прозрачность %" value={style.opacity} onChange={v => set('opacity', v)} ph="100" /></div>
        <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-xs text-zinc-400">Тень{S('shadow', [['', 'Нет'], ['sm', 'Маленький'], ['md', 'Средний'], ['lg', 'Большой']])}</label><label className="grid gap-1 text-xs text-zinc-400">Рамка{S('border', [['', 'Нет'], ['1', 'Тонкая линия']])}</label></div>
      </Sec>
      <Sec title="Телефон и якорь">
        <label className="grid gap-1 text-xs text-zinc-400">Где показывать{S('hide', [['', 'Показывать везде'], ['mobile', 'Скрыть на телефоне'], ['desktop', 'Скрыть на компьютере']])}</label>
        <label className="grid gap-1 text-xs text-zinc-400">Якорь для ссылки (#{style.anchor || 'имя'})<input className="input" value={style.anchor ?? ''} onChange={e => set('anchor', e.target.value.replace(/[^\w-]/g, '').slice(0, 40))} /></label>
      </Sec>
      <Sec title="Анимация (смотрите в «Просмотр»)">
        <div className="grid grid-cols-2 gap-2">{S('anim', [['', 'Без анимации'], ...animations.map(a => [a.id, a.name] as [string, string])])}<Num label="" ph="0.6 s" value={style.dur} onChange={v => set('dur', v)} /></div>
      </Sec>
      <button className="text-xs text-zinc-500 text-left hover:text-zinc-300" key={sel} onClick={() => ['h', 'w', 'py', 'pt', 'pb', 'mt', 'mb', 'align', 'bg', 'fg', 'bgimg', 'overlay', 'radius', 'opacity', 'shadow', 'border', 'hide', 'anchor', 'anim', 'dur'].forEach(k => style[k] && set(k, ''))}>Сбросить оформление</button>
    </div>
  )
}

const STOCK = ['travel', 'mountain', 'beach', 'city', 'forest', 'food', 'coffee', 'restaurant', 'fashion', 'product', 'workspace', 'team', 'laptop', 'architecture', 'interior', 'portrait', 'abstract', 'nature', 'sky', 'street', 'sport', 'music', 'art', 'lights']
export function PhotosPanel({ p, target, onApply, onUpload, onDelete }: { p: Project; target: string; onApply: (v: string) => void; onUpload: (f: FileList | null) => void; onDelete: (id: string) => void }) {
  return (
    <div className="h-64 overflow-auto border-t border-zinc-800 p-3 grid gap-3 content-start">
      <div className="flex items-center gap-3 flex-wrap">
        <label className="btn cursor-pointer">Загрузить фото<input type="file" accept="image/*" multiple hidden onChange={e => { onUpload(e.target.files); e.target.value = '' }} /></label>
        <span className="text-xs text-zinc-400">{target ? `Click a photo to use it for: ${target}` : 'Tip: double-click any photo on the canvas to replace it, or drop image files onto the canvas. Use “Browse photos” in an image field to pick from here.'}</span>
      </div>
      {p.assets.length > 0 && <div><div className="text-xs text-zinc-500 mb-1">Ваши фото</div><div className="flex gap-3 flex-wrap">{p.assets.map(a => <figure key={a.id} className="w-28 text-xs"><button onClick={() => onApply('asset:' + a.id)}><img src={a.data} alt="" className="h-20 w-28 object-cover rounded hover:ring-2 ring-violet-500" /></button><figcaption className="truncate mt-1">{a.name}</figcaption><button className="text-red-400" onClick={() => onDelete(a.id)}>Удалить</button></figure>)}</div></div>}
      <div><div className="text-xs text-zinc-500 mb-1">Готовые фото (нужен интернет)</div><div className="flex gap-3 flex-wrap">{STOCK.map(s => <button key={s} onClick={() => onApply(`https://picsum.photos/seed/${s}/1200/800`)} title={s}><img loading="lazy" src={`https://picsum.photos/seed/${s}/240/160`} alt={s} className="h-20 w-28 object-cover rounded hover:ring-2 ring-violet-500" /></button>)}</div></div>
    </div>
  )
}
