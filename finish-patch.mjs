// Ready pages, columns block, new app blocks. Run inside the vwb folder: node finish-patch.mjs
import fs from 'node:fs'
function edit(file, mark, changes) {
  const raw = fs.readFileSync(file, 'utf8')
  if (raw.includes(mark)) return console.log(file + ': уже применено')
  let text = raw.replace(/\r\n/g, '\n')
  for (const [find, make] of changes) {
    if (!text.includes(find)) return console.log(file + ': не найдено «' + find.slice(0, 60) + '», файл не изменён')
    text = text.replace(find, () => make(find))
  }
  fs.writeFileSync(file + '.bak', raw)
  fs.writeFileSync(file, raw.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text)
  console.log(file + ': готово')
}

edit('src/Editor.tsx', 'PageTemplates', [
  ["<div hidden={ltab !== 'pages'}>", x => x + '<PageTemplates p={p} page={page} commit={commit} onDone={id => { setPageId(id); setSel(undefined) }} />'],
  ['import ', x => "import PageTemplates from './PageTemplates'\n" + x],
])

edit('src/engine/registry.ts', 'columns: {', [
  ['  contact: {', x => `  columns: { label: 'Колонки', group: 'Макет и свой код', hint: '2, 3 или 4 колонки с фото и текстом',
    defaults: { count: '3', items: 'Первая|Текст первой колонки\\nВторая|Текст второй колонки\\nТретья|Текст третьей колонки' },
    fields: [{ k: 'count', l: 'Колонок', t: 'select', opts: [['2', '2'], ['3', '3'], ['4', '4']] }, { k: 'items', l: 'Заголовок|текст|ссылка на фото, по одной колонке в строке', t: 'long' }],
    markup: p => { const cols = ({ '2': 'sm:grid-cols-2', '4': 'sm:grid-cols-2 lg:grid-cols-4' } as Record<string, string>)[p.count] ?? 'sm:grid-cols-3'
      return \`<section class="\${WN}"><div class="grid gap-6 \${cols}">\${p.items.split('\\n').filter(l => l.trim()).map(l => { const [title = '', body = '', photo = ''] = l.split('|'); return \`<div>\${/^https?:/.test(photo.trim()) ? \`<img src="\${e(photo.trim())}" alt="" loading="lazy" class="\${RB} w-full aspect-video object-cover mb-3" />\` : ''}<h3 class="text-xl font-semibold mb-2">\${e(title)}</h3><p class="opacity-70">\${e(body)}</p></div>\` }).join('')}</div></section>\` } },
` + x],
])

edit('src/mobile/apps.ts', "id: 'about'", [
  ["{ id: 'contacts', name: 'Контакты' },\n", x => x + "  { id: 'about', name: 'О нас' },\n  { id: 'hours', name: 'Часы работы' },\n"],
  ['blocks: MobileBlock[]; phone: string;', () => 'blocks: MobileBlock[]; about?: string; hours?: string; phone: string;'],
  ['const cartTitle = ${d(app.cart)};\n', x => x + "const aboutText = ${d(look.about || 'Расскажите о себе')};\nconst hoursText = ${d(look.hours || 'Ежедневно 09:00–20:00')};\n"],
])

edit('src/mobile/main.dart', "case 'about':", [
  ["      default:\n        return [];", x => `      case 'about':
        return [const Card(child: ListTile(leading: Icon(Icons.info_outline), title: Text('О нас'), subtitle: Text(aboutText))), const SizedBox(height: 8)];
      case 'hours':
        return [const Card(child: ListTile(leading: Icon(Icons.schedule), title: Text('Часы работы'), subtitle: Text(hoursText))), const SizedBox(height: 8)];
` + x],
])

edit('src/mobile/Mobile.tsx', 'binar-mobile-texts', [
  ["const [url, setUrl] = useState(''), [key, setKey] = useState('')\n", x => x + `  const [texts, setTexts] = useState<{ about: string; hours: string }>(() => { try { return { about: '', hours: '', ...JSON.parse(localStorage.getItem('binar-mobile-texts') || '{}') } } catch { return { about: '', hours: '' } } })
  const setText = (next: Partial<{ about: string; hours: string }>) => setTexts(old => { const value = { ...old, ...next }; localStorage.setItem('binar-mobile-texts', JSON.stringify(value)); return value })
`],
  ["      case 'promo':\n", x => `      case 'about':
        return <div className="flutter-preview-promo" style={{ borderColor: t.accent + '55' }}><b>О нас</b><span>{texts.about || 'Расскажите о себе'}</span></div>
      case 'hours':
        return <div className="flutter-preview-promo" style={{ borderColor: t.accent + '55' }}><b>Часы работы</b><span>{texts.hours || 'Ежедневно 09:00–20:00'}</span></div>
` + x],
  ['url: url.trim(), key: key.trim() }', () => 'url: url.trim(), key: key.trim(), about: texts.about.trim(), hours: texts.hours.trim() }'],
  ["{previewScreen === 'contacts' && contacts}", x => `{previewScreen === 'home' && <div className="grid gap-2">
            <label className="grid gap-1">О нас<textarea className="input h-20" value={texts.about} onChange={e => setText({ about: e.target.value })} placeholder="Для блока «О нас»" /></label>
            <label className="grid gap-1">Часы работы<input className="input" value={texts.hours} onChange={e => setText({ hours: e.target.value })} placeholder="Пн–Сб 09:00–19:00" /></label>
          </div>}
          ` + x],
])
