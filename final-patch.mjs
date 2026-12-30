// Do-not-disturb and quiet hours, mockup preview, forwarding, client link. Run after react-patch.mjs: node final-patch.mjs
import fs from 'node:fs'
const files = {}, problems = []
const load = f => (files[f] ??= { raw: fs.readFileSync(f, 'utf8'), text: fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') })
function put(f, find, make) {
  const file = load(f), found = typeof find === 'string' ? (file.text.includes(find) ? find : null) : file.text.match(find)?.[0]
  if (!found) return problems.push(f + ': не найдено ' + String(find).slice(0, 60))
  file.text = file.text.replace(found, () => make(found))
}
if (load('server/index.js').text.includes('registerReview')) { console.log('Уже применено.'); process.exit(0) }

put('server/index.js', /^.*await registerSocial\(app, auth\).*$/m, x => x + '\nawait registerReview(app, auth, store)')
put('server/social.js', "online: online.has(uid) })", () => "online: online.has(uid), busy: !!db.users[uid]?.busy })")
put('server/social.js', "db.users[req.uid] = { nick, about }", () => "db.users[req.uid] = { ...db.users[req.uid], nick, about }")
put('server/social.js', "  app.post('/api/social/add'", x => `  app.post('/api/social/status', ...named, (req, res) => { db.users[req.uid].busy = !!req.body.busy; save(); res.json({ ok: true }) })\n` + x)
put('src/Social.tsx', "if (window.Notification?.permission === 'granted')", () => "if (!quiet() && window.Notification?.permission === 'granted')")
put('src/Social.tsx', '<span className="flex-1">{f.nick}</span>', () => `<span className="flex-1">{f.nick}{(f as { busy?: boolean }).busy && <small className="ml-2 text-amber-300">занят</small>}</span>`)
put('src/AccountSettings.tsx', /^.*\{row\('Горячие клавиши'.*$/m, x => '    <QuietSettings />\n' + x)
put('src/Editor.tsx', '<MyTools p={p}', x => '<ReviewLink p={p} />' + x)

if (problems.length) { console.log('Ничего не изменено:\n' + problems.join('\n')); process.exit(1) }
const imports = { 'server/index.js': "import { registerReview } from './review.js'", 'src/Social.tsx': "import { quiet } from './quiet'", 'src/AccountSettings.tsx': "import QuietSettings from './QuietSettings'", 'src/Editor.tsx': "import ReviewLink from './ReviewLink'" }
for (const [f, { raw, text }] of Object.entries(files)) {
  const out = imports[f] ? imports[f] + '\n' + text : text
  fs.writeFileSync(f + '.bak', raw); fs.writeFileSync(f, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out)
}
console.log('Готово.')
