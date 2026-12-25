import fs from 'node:fs'

const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="${d}"/></svg>`

function change(file, pairs) {
  let s = fs.readFileSync(file, 'utf8')
  for (const [from, to] of pairs) {
    if (!s.includes(from)) { console.log('Не найдено в ' + file + ': ' + from); continue }
    s = s.replace(from, () => to)
    console.log('Заменено: ' + from)
  }
  fs.writeFileSync(file, s)
}

change('src/App.tsx', [
  ['<span>▧</span>Проекты', svg('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z') + 'Проекты'],
  ['<span>◌</span>Чаты', svg('M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z') + 'Чаты'],
  ['<span>✳</span><i>', `<span><img src="/logo.png" alt="" style={{ width: '90%', height: '90%', objectFit: 'contain' }} /></span><i>`],
])

if (!fs.readFileSync('index.html', 'utf8').includes('rel="icon"'))
  change('index.html', [['</title>', '</title>\n    <link rel="icon" type="image/png" href="/logo.png" />']])