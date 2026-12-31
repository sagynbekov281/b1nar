// Side panel, even buttons, block insertion, quick looks, more designs. Run inside the vwb folder: node polish-patch.mjs
import fs from 'node:fs'
const done = [], missed = []
function edit(file, mark, changes) {
  const raw = fs.readFileSync(file, 'utf8')
  if (raw.includes(mark)) return
  let text = raw.replace(/\r\n/g, '\n')
  for (const [name, find, make] of changes) {
    if (!text.includes(find)) { missed.push(name + ' (' + file + ')'); continue }
    text = text.replace(find, () => make(find)); done.push(name)
  }
  fs.writeFileSync(file + '.bak', raw)
  fs.writeFileSync(file, raw.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text)
}

const css = fs.readFileSync('src/index.css', 'utf8')
if (!css.includes('/* binar-polish */')) {
  // The panel opens for the mouse only, so a click never keeps it open
  fs.writeFileSync('src/index.css', css.replaceAll('.workspace-sidebar:focus-within', '.workspace-sidebar.binar-never').replaceAll('.workspace-sidebar:has(:focus-visible)', '.workspace-sidebar.binar-never') + `
/* binar-polish */
@media (min-width: 761px) { .workspace-shell { grid-template-columns: 68px minmax(0, 1fr) !important; }
  .workspace-sidebar { overflow: hidden; z-index: 40; white-space: nowrap; }
  .workspace-sidebar:hover { width: 250px; }
  .workspace-sidebar:not(:hover) { width: 68px !important; box-shadow: none !important; }
  .workspace-sidebar:not(:hover) .workspace-brand > span, .workspace-sidebar:not(:hover) .workspace-nav-label, .workspace-sidebar:not(:hover) nav > p,
  .workspace-sidebar:not(:hover) .workspace-recent-item > span:last-child, .workspace-sidebar:not(:hover) .workspace-account > span:not(:first-child) { opacity: 0 !important; } }
.btn, .btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; line-height: 1.2; text-align: center; }
.btn[hidden], .btn-primary[hidden] { display: none; }
.workspace-section-actions, .workspace-controls > div > div { align-items: center; flex-wrap: wrap; }
.workspace-section-actions .btn, .workspace-controls .btn, .workspace-controls .input { min-height: 34px; height: 34px; font-size: 11px; white-space: nowrap; }
.workspace-section-actions > div { display: flex; }
.editor-toolbar { row-gap: 6px; column-gap: 6px; }
.editor-toolbar span.w-28 { width: auto; }
.editor-toolbar > input.input { width: 9rem; }
.editor-toolbar .btn, .editor-toolbar .btn-primary { padding-inline: 10px; }
.editor-toolbar .btn, .editor-toolbar .btn-primary { white-space: nowrap; }
.editor-toolbar details .btn, .editor-toolbar details .btn-primary { width: 100%; }
.chat-platform > aside, .chat-platform > aside > div { overflow-x: hidden; }
.chat-platform > aside * { min-width: 0; }
.workspace-chat-main .chat-platform > aside:nth-of-type(1) { width: 260px; }
.chat-direct-heading { flex-wrap: wrap; }
`)
  done.push('боковая панель и ровные кнопки')
}

edit('src/Editor.tsx', 'BlockPresets', [
  ['вставка блоков на место', "where === 'after' ? bs.findIndex(b => b.id === selRef.current) + 1 || bs.length : where", () => "where === 'after' ? insertAt(bs, nb.type, selRef.current) : where"],
  ['прокрутка к новому блоку', 'if (pendingSel.current) { setSel(pendingSel.current); pendingSel.current = undefined }', () => `const added = pendingSel.current
    if (added) { setSel(added); pendingSel.current = undefined; setTimeout(() => frame.current?.contentDocument?.querySelector('[data-id="' + added + '"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150) }`],
  ['быстрое оформление', '<div className="grid grid-cols-3 gap-1"><button className="btn" onClick={() => moveBlock(block.id, -1)}>', x => '<BlockPresets apply={style => commit(q => patch(q, block.id, b => ({ ...b, style: { ...b.style, ...style } })))} />\n            ' + x],
  ['функция вставки', 'export default function EditorPage', x => `// Menu goes to the top, footer to the end, everything else after the selected block and always above the footer
function insertAt(blocks: Block[], type: string, selected?: string) {
  if (type === 'navbar') return 0
  if (type === 'footer') return blocks.length
  const footer = blocks.findIndex(b => b.type === 'footer')
  const limit = footer < 0 ? blocks.length : footer
  const after = blocks.findIndex(b => b.id === selected)
  return after < 0 ? limit : Math.min(after + 1, limit)
}

` + x],
  ['подключение', 'import ', x => "import BlockPresets from './BlockPresets'\n" + x],
])

edit('src/mobile/Mobile.tsx', 'binar-copy-item', [
  ['копия товара в приложении', '<button className="btn ml-auto" disabled={app.items.length === 1}', x => `<button className="btn" title="binar-copy-item" onClick={() => setApp({ ...app, items: [...app.items.slice(0, index + 1), [itemName + ' (копия)', price, itemCategory], ...app.items.slice(index + 1)] })}>Копия</button>` + x],
])

const names = 'Рассвет;Туман;Ежевика;Морская соль;Кедр;Жемчуг;Вулкан;Фисташка;Полярный;Терракота;Орхидея;Сталь и мёд;Мятный шоколад;Голубика;Шампань;Ночной город;Яблоко;Пудра;Бирюза;Антрацит;Охра;Слоновая кость;Фуксия;Хвоя'.split(';')
const colors = '#fff7ed,#431407,#c2410c #f1f5f9,#1e293b,#475569 #1a0b1f,#f7e8ff,#a21caf #f0fdff,#0c3b4a,#0e7490 #14120d,#f2ead8,#8a6d1d #fdfcfa,#27272a,#71717a #140907,#ffe8df,#dc2626 #f7fbea,#2a3300,#4d7c0f #eff8ff,#082f49,#0369a1 #fbf0ea,#431a0e,#b4441f #fdf4ff,#4a044e,#c026d3 #17171a,#f4f4f5,#b7791f #0f1a16,#e6fff4,#0f766e #f3f4ff,#1e1b4b,#4338ca #fffbf0,#3f2d0c,#92600a #05060f,#e5e7ff,#4f46e5 #f6fff4,#14361a,#15803d #fff5f7,#4c1d2b,#be185d #ecfeff,#134e4a,#0f766e #111214,#e4e4e7,#52525b #fdf8e7,#3b2a05,#a16207 #fffff0,#292524,#78716c #1a0614,#ffe4f3,#db2777 #0b140f,#e7f5ec,#166534'.split(' ')
const fonts = [['Inter', 'Inter'], ['Montserrat', 'DM Sans'], ['Playfair Display', 'Lora'], ['Poppins', 'Inter'], ['Space Grotesk', 'DM Sans'], ['Raleway', 'Inter']]
const shapes = [['soft', 'normal'], ['round', 'airy'], ['sharp', 'compact'], ['soft', 'airy']]
const added = names.map((n, i) => `  make('z${i}', '${n}', ${colors[i].split(',').map(c => `'${c}'`).join(', ')}, '${fonts[i % 6][0]}', '${fonts[i % 6][1]}', '${shapes[i % 4][0]}', '${shapes[i % 4][1]}'),\n`).join('')
edit('src/engine/styles.ts', "'z0'", [['24 новых стиля', ']\n\nexport const applyStyle', x => added + x]])

console.log('Сделано: ' + (done.join(', ') || 'уже было применено'))
if (missed.length) console.log('Не найдено: ' + missed.join(', '))
