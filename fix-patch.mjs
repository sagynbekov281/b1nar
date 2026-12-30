// Chat layout, typing after messages, app icon, database on a new site. Run inside the vwb folder: node fix-patch.mjs
import fs from 'node:fs'
const read = f => fs.readFileSync(f, 'utf8')
const note = m => console.log(m)

if (!read('src/index.css').includes('/* binar-chat-fix */')) fs.appendFileSync('src/index.css', `
/* binar-chat-fix */
.chat-platform > aside, .chat-platform > aside > div { overflow-x: hidden; }
.chat-platform > aside * { min-width: 0; }
.workspace-chat-main .chat-platform > aside:nth-of-type(1) { width: 260px; }
.chat-direct-heading { flex-wrap: wrap; }
`)
note('Чат: ширина исправлена.')

const main = read('src/main.tsx')
if (!main.includes("'./dialogs'")) fs.writeFileSync('src/main.tsx', "import './dialogs'\n" + main)

if (fs.existsSync('updater.cjs') && !read('updater.cjs').includes('__refocus')) fs.appendFileSync('updater.cjs', `
// Give the focus back after a system window, and use our icon
const iconPath = require('path').join(__dirname, 'build', 'icon.ico')
app.on('browser-window-created', (_event, win) => {
  if (require('fs').existsSync(iconPath)) win.setIcon(iconPath)
  win.webContents.on('page-title-updated', (_e, title) => { if (title === '__refocus') { win.blur(); win.focus() } })
})
`)

const pkg = JSON.parse(read('package.json'))
pkg.build.win.icon = 'build/icon.ico'
pkg.build.nsis.installerIcon = 'build/icon.ico'
delete pkg.build.win.signAndEditExecutable
for (const f of ['build/icon.ico', 'updater.cjs']) if (!pkg.build.files.includes(f)) pkg.build.files.push(f)
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n')
note('Значок прописан в package.json.')

let w = read('src/Wizard.tsx')
const CREATE = 'await onCreate(full)', STEP = '{step === 2 && <div className="grid gap-3">'
if (!w.includes('withDb')) {
  if (w.includes(CREATE) && w.includes(STEP) && w.includes('const [err, setErr]')) {
    w = w.replace('const [err, setErr]', () => 'const [withDb, setWithDb] = useState(true)\n  const [err, setErr]')
      .replace(CREATE, () => 'await onCreate(withDb ? addDatabase(full) : full)')
      .replace(STEP, () => STEP + '<label className="flex gap-2"><input type="checkbox" checked={withDb} onChange={e => setWithDb(e.target.checked)} />Сразу добавить базу данных (товары и заказы)</label>')
    w += `
// Ready tables: goods for everyone to see, orders only for the staff
function addDatabase(p: Project): Project {
  if (p.schema.length) return p
  const field = (name: string, type = 'text') => ({ name, type })
  return { ...p, schema: [
    { name: 'products', x: 60, y: 60, public: true, fields: [field('title'), field('price', 'number'), field('photo')] },
    { name: 'orders', x: 380, y: 60, public: false, fields: [field('customer'), field('phone'), field('product', 'ref:products'), field('status')] },
  ] }
}
`
    fs.writeFileSync('src/Wizard.tsx', w)
    note('Мастер: добавлена база данных.')
  } else note('Мастер: место не найдено, база не добавлена.')
}
note('Готово.')
