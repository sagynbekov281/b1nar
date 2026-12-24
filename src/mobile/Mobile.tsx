import { useState } from 'react'
import JSZip from 'jszip'
import { designStyles } from '../engine/styles'
import { mobileApps, flutterFiles, itemImage } from './apps'

export default function Mobile({ onClose, initialName }: { onClose: () => void; initialName: string }) {
  const [app, setApp] = useState(mobileApps[0])
  const [from, setFrom] = useState(-1)
  const move = (to: number) => { if (from < 0 || from === to) return; const items = [...app.items]; items.splice(to, 0, ...items.splice(from, 1)); setApp({ ...app, items }); setFrom(-1) }
  const [group, setGroup] = useState('Все')
  const [style, setStyle] = useState(designStyles[1])
  const [name, setName] = useState(initialName)
  const [grid, setGrid] = useState(true)
  const [url, setUrl] = useState(''), [key, setKey] = useState('')
  const title = name.trim() || app.name
  const t = style.theme
  const chip = (on: boolean) => on ? 'btn-primary' : 'btn'
  const download = async () => {
    const zip = new JSZip()
    for (const [path, text] of Object.entries(flutterFiles(app, { name: title, accent: t.accent, bg: t.bg, grid, url: url.trim(), key: key.trim() }))) zip.file(path, text)
    const href = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }))
    const link = document.createElement('a'); link.href = href; link.download = `${app.id}-flutter.zip`; link.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }
  return (
    <div className="grid lg:grid-cols-[1fr_400px] min-h-screen text-sm">
      <div className="p-6 grid gap-5 content-start">
        <div className="flex justify-between"><h1 className="text-xl font-semibold">Мобильное приложение</h1><button className="btn" onClick={onClose}>Назад</button></div>
        <div className="flex gap-2 flex-wrap">{['Все', ...new Set(mobileApps.map(a => a.group))].map(g => <button key={g} className={chip(g === group)} onClick={() => setGroup(g)}>{g}</button>)}</div>
        <div className="grid sm:grid-cols-3 gap-2">{mobileApps.filter(a => group === 'Все' || a.group === group).map(a => <button key={a.id} className={chip(a.id === app.id)} onClick={() => setApp(a)}>{a.name}</button>)}</div>
        <div>Стиль<div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-2">{designStyles.map(s => <button key={s.id} onClick={() => setStyle(s)} className={`rounded-lg border-2 p-2 ${s.id === style.id ? 'border-violet-500' : 'border-transparent'}`} style={{ background: s.theme.bg, color: s.theme.text }}><span className="block h-2 rounded-full mb-1" style={{ background: s.theme.accent }} />{s.name}</button>)}</div></div>
        <div className="flex gap-2"><button className={chip(grid)} onClick={() => setGrid(true)}>Сетка</button><button className={chip(!grid)} onClick={() => setGrid(false)}>Список</button></div>
        <label className="grid gap-1">Название<input className="input" placeholder={app.name} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="grid gap-1">Supabase URL (можно вписать позже)<input className="input" value={url} onChange={e => setUrl(e.target.value)} /></label>
        <label className="grid gap-1">Supabase anon key (не service_role)<input className="input" value={key} onChange={e => setKey(e.target.value)} /></label>
        <button className="btn-primary" onClick={download}>Скачать проект Flutter</button>
      </div>
      <div className="p-6 grid place-items-center">
        <div className="w-[320px] h-[640px] rounded-[40px] border-8 border-zinc-800 overflow-hidden flex flex-col" style={{ background: t.bg, color: t.text, fontFamily: t.font }}>
          <div className="p-4 text-lg font-semibold">{title}</div>
          <div className="flex-1 overflow-auto px-3"><div className={`grid gap-2 ${grid ? 'grid-cols-2' : ''}`}>{app.items.map(([n, price], i) => <div key={n} draggable onDragStart={() => setFrom(i)} onDragOver={e => e.preventDefault()} onDrop={() => move(i)} className="rounded-xl overflow-hidden border cursor-move" style={{ borderColor: t.accent + '55' }}><img draggable={false} src={itemImage(app, i)} alt="" className={`w-full object-cover ${grid ? 'h-24' : 'h-36'}`} /><div className="p-2">{n}<div style={{ color: t.accent }}>{price} сом</div></div></div>)}</div></div>
          <div className="grid grid-cols-3 text-center py-3 text-xs" style={{ borderTop: `1px solid ${t.accent}55` }}><span style={{ color: t.accent }}>Главная</span><span>{app.cart}</span><span>Профиль</span></div>
        </div>
      </div>
    </div>
  )
}
