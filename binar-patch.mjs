// BINAR: nickname at registration, search by nickname, intro and logo. Run inside the vwb folder: node binar-patch.mjs
import fs from 'node:fs'
const EDITS = {
 "server/social.js": [
  [
   "  const online = new Map()\n",
   "  // Similar nicknames count as the same: case, separators and look-alike letters are ignored\n  const skeleton = n => String(n).toLowerCase().replace(/[_.\\-]/g, '').replace(/[аеорсхукмтв0i1]/g, c => ({ 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', '0': 'o', i: 'l', 1: 'l' })[c])\n  const pending = new Set()\n  const nickValid = n => /^[\\p{L}\\p{N}_.-]{3,24}$/u.test(n) && skeleton(n).length >= 3\n  const nickTaken = (n, except) => pending.has(skeleton(n)) || Object.entries(db.users).some(([id, x]) => id !== except && skeleton(x.nick) === skeleton(n))\n  const online = new Map()\n"
  ],
  [
   "    if (Object.entries(db.users).some(([id, x]) => id !== req.uid && x.nick.toLowerCase() === nick.toLowerCase())) return res.status(409).json({ error: 'Никнейм занят' })",
   "    if (db.users[req.uid]?.nick !== nick && nickTaken(nick, req.uid)) return res.status(409).json({ error: 'Такой или похожий никнейм уже занят' })"
  ],
  [
   "  app.post('/api/social/add', ...named, (req, res) => {",
   "  app.get('/api/social/search', ...named, (req, res) => {\n    const q = skeleton(String(req.query.q ?? '').trim().slice(0, 24))\n    if (q.length < 2) return res.json([])\n    res.json(Object.keys(db.users).filter(id => id !== req.uid && skeleton(db.users[id].nick).includes(q)).slice(0, 10).map(person))\n  })\n  app.post('/api/social/add', ...named, (req, res) => {"
  ],
  [
   "      notes: db.notes.filter(n => n.project === id && team(n.by)).map(n => ({ ...n, nick: name(n.by) })),\n    })\n  })\n",
   "      notes: db.notes.filter(n => n.project === id && team(n.by)).map(n => ({ ...n, nick: name(n.by) })),\n    })\n  })\n  // Used by registration\n  return {\n    nickValid, nickTaken,\n    reserve: n => { pending.add(skeleton(n)); return () => pending.delete(skeleton(n)) },\n    setNick: (uid, nick) => { db.users[uid] = { nick, about: '' }; save() },\n  }\n"
  ]
 ],
 "server/index.js": [
  [
   "await registerSocial(app, auth)",
   "const social = await registerSocial(app, auth)"
  ],
  [
   "  const mail = email.toLowerCase()\n  if (await store.findUser(mail)) return res.status(409).json({ error: 'Email already registered' })\n  const salt = randomBytes(16).toString('hex')\n  const u = await store.createUser({ email: mail, salt, hash: hash(password, salt).toString('hex') })\n",
   "  const mail = email.toLowerCase(), nick = String(req.body.nick ?? '').trim()\n  if (!social.nickValid(nick)) return res.status(400).json({ error: 'Никнейм: 3–24 буквы или цифры, можно _ . -' })\n  if (social.nickTaken(nick)) return res.status(409).json({ error: 'Такой или похожий никнейм уже занят' })\n  const release = social.reserve(nick)\n  let u\n  try {\n    if (await store.findUser(mail)) return res.status(409).json({ error: 'Email already registered' })\n    const salt = randomBytes(16).toString('hex')\n    u = await store.createUser({ email: mail, salt, hash: hash(password, salt).toString('hex') })\n    social.setNick(u.id, nick)\n  } finally { release() }\n"
  ]
 ],
 "src/api.ts": [
  [
   "export async function auth(mode: 'register' | 'login', email: string, password: string) {",
   "export async function auth(mode: 'register' | 'login', email: string, password: string, nick = '') {"
  ],
  [
   "'POST', { email, password })",
   "'POST', { email, password, nick })"
  ]
 ],
 "src/App.tsx": [
  [
   "  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [err, setErr] = useState('')\n",
   "  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [err, setErr] = useState('')\n  const [nick, setNick] = useState('')\n"
  ],
  [
   "await auth(mode, email, password)",
   "await auth(mode, email, password, nick.trim())"
  ],
  [
   "          <input className=\"input\" type=\"email\" placeholder=\"Email\"",
   "          {mode === 'register' && <input className=\"input\" placeholder=\"Никнейм (по нему вас найдут друзья)\" maxLength={24} value={nick} onChange={e => setNick(e.target.value)} />}\n          <input className=\"input\" type=\"email\" placeholder=\"Email\""
  ],
  [
   "<span className=\"workspace-mark\">✳</span>",
   "<img src=\"/logo.png\" alt=\"\" className=\"w-10 h-10\" />"
  ],
  [
   "<b>VWB Studio</b>",
   "<b>BINAR</b>"
  ],
  [
   "<i>VWB<br />STUDIO</i>",
   "<i>BINAR</i>"
  ]
 ],
 "src/Social.tsx": [
  [
   "  const [panel, setPanel] = useState(false)\n",
   "  const [panel, setPanel] = useState(false)\n  const [query, setQuery] = useState(''), [found, setFound] = useState<Person[]>([]), [searchNote, setSearchNote] = useState('')\n  useEffect(() => {\n    setFound([]); setSearchNote('')\n    if (query.trim().length < 2) return\n    let stale = false\n    const timer = window.setTimeout(() => api<Person[]>(`/search?q=${encodeURIComponent(query.trim())}`)\n      .then(list => { if (!stale) { setFound(list); setSearchNote(list.length ? '' : 'Никого не найдено') } })\n      .catch(e => { if (!stale) setSearchNote((e as Error).message) }), 300)\n    return () => { stale = true; clearTimeout(timer) }\n  }, [query])\n"
  ],
  [
   "        {state?.requests.map(r =>",
   "        {state && !state.me && <button className=\"btn-primary mb-2\" onClick={editProfile}>Выбрать никнейм</button>}\n        {state?.me && <input className=\"input mb-2 w-full\" placeholder=\"Найти по никнейму…\" value={query} onChange={e => setQuery(e.target.value)} />}\n        {found.map(f => <button key={f.id} className={row(false)} onClick={() => { setProfile(f); setQuery('') }}>{bubble(f.nick, 'w-8 h-8')}<span className=\"flex-1 truncate\">{f.nick}</span></button>)}\n        {searchNote && <p className=\"text-xs text-zinc-500 px-2 mb-2\">{searchNote}</p>}\n        {state?.requests.map(r =>"
  ]
 ],
 "src/main.tsx": [
  [
   "import App from './App'",
   "import App from './App'\nimport Intro from './Intro'"
  ],
  [
   "<React.StrictMode><App /></React.StrictMode>",
   "<React.StrictMode><><Intro /><App /></></React.StrictMode>"
  ]
 ]
}
const out = {}, problems = []
if (fs.existsSync('server/social.js') && fs.readFileSync('server/social.js', 'utf8').includes('nickTaken')) { console.log('Уже применено, ничего не меняю.'); process.exit(0) }
for (const [file, edits] of Object.entries(EDITS)) {
  if (!fs.existsSync(file)) { problems.push('нет файла ' + file); continue }
  const raw = fs.readFileSync(file, 'utf8'), crlf = raw.includes('\r\n')
  let text = raw.replace(/\r\n/g, '\n')
  for (const [from, to] of edits) {
    if (!text.includes(from)) { problems.push(file + ': не найдено «' + from.trim().slice(0, 60) + '»'); continue }
    text = text.replace(from, () => to)
  }
  out[file] = { raw, text: crlf ? text.replace(/\n/g, '\r\n') : text }
}
if (problems.length) { console.log('Ничего не изменено:\n' + problems.join('\n')); process.exit(1) }
for (const [file, { raw, text }] of Object.entries(out)) { fs.writeFileSync(file + '.bak', raw); fs.writeFileSync(file, text) }
if (fs.existsSync('index.html')) fs.writeFileSync('index.html', fs.readFileSync('index.html', 'utf8').replace(/<title>.*?<\/title>/, '<title>BINAR</title>'))
console.log('Готово. Изменены: ' + Object.keys(out).join(', ') + '. Копии лежат рядом с расширением .bak')
