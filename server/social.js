// Friends, direct and group chats, files, shared player. Stored in server/data/social.json
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export async function registerSocial(app, auth) {
  // With MONGO_URL everything is kept in MongoDB (survives redeploys), otherwise in a file
  const dir = process.env.VWB_DATA_DIR ? path.resolve(process.env.VWB_DATA_DIR) : fileURLToPath(new URL('./data/', import.meta.url))
  const file = path.join(dir, 'social.json')
  let Blob = null
  if (process.env.MONGO_URL && process.env.STORAGE !== 'file') {
    const { default: mongoose } = await import('mongoose')
    if (mongoose.connection.readyState === 1) Blob = mongoose.models.SocialBlob ?? mongoose.model('SocialBlob', new mongoose.Schema({ _id: String, data: String }))
    else console.warn('Chats: MongoDB is not connected, using a local file')
  }
  let db = { users: {}, requests: [], friends: [], chats: {} }
  if (Blob) for (const d of await Blob.find().lean()) { if (d._id === 'main') Object.assign(db, JSON.parse(d.data)); else db.chats[d._id] = JSON.parse(d.data) }
  else if (fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file, 'utf8'))
  const store = (id, value) => Blob.updateOne({ _id: id }, { data: JSON.stringify(value) }, { upsert: true }).catch(e => console.error('Chats not saved:', e.message))
  const save = (chat) => {
    if (!Blob) { fs.mkdirSync(dir, { recursive: true }); return fs.writeFileSync(file, JSON.stringify(db)) }
    if (chat) store(chat.id, chat)
    else store('main', { users: db.users, requests: db.requests, friends: db.friends, tasks: db.tasks, feed: db.feed, notes: db.notes })
  }
  // Similar nicknames count as the same: case, separators and look-alike letters are ignored
  const skeleton = n => String(n).toLowerCase().replace(/[_.\-]/g, '').replace(/[аеорсхукмтв0i1]/g, c => ({ 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'к': 'k', 'м': 'm', 'т': 't', 'в': 'b', '0': 'o', i: 'l', 1: 'l' })[c])
  const pending = new Set()
  const nickValid = n => /^[\p{L}\p{N}_.-]{3,24}$/u.test(n) && skeleton(n).length >= 3
  const nickTaken = (n, except) => pending.has(skeleton(n)) || Object.entries(db.users).some(([id, x]) => id !== except && skeleton(x.nick) === skeleton(n))
  const online = new Map()
  const push = (uids, event) => uids.forEach(u => online.get(u)?.forEach(res => res.write(`data: ${JSON.stringify(event)}\n\n`)))
  const name = uid => db.users[uid]?.nick ?? '?'
  const person = uid => ({ id: uid, nick: name(uid), about: db.users[uid]?.about ?? '', online: online.has(uid), busy: !!db.users[uid]?.busy })
  const areFriends = (a, b) => db.friends.some(f => f.includes(a) && f.includes(b))
  const member = [auth, (req, res, next) => (req.guest ? res.status(403).json({ error: 'Войдите в аккаунт в разделе «Аккаунт»' }) : next())]
  const named = [...member, (req, res, next) => (db.users[req.uid] ? next() : res.status(409).json({ error: 'Сначала выберите никнейм' }))]
  const chatOf = (req, res, next) => { const c = db.chats[req.params.id]; if (!c || !c.members.includes(req.uid)) return res.status(404).json({ error: 'Нет такого чата' }); req.chat = c; next() }
  const chatView = (c, uid) => ({ id: c.id, group: c.group, name: c.group ? c.name : name(c.members.find(m => m !== uid)), members: c.members.map(person), player: c.player })

  app.get('/api/social/events', ...named, (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' })
    res.write(': ok\n\n')
    const set = online.get(req.uid) ?? new Set(); online.set(req.uid, set.add(res))
    const ping = setInterval(() => res.write(': ping\n\n'), 25000)
    req.on('close', () => { clearInterval(ping); set.delete(res); if (!set.size) online.delete(req.uid) })
  })
  app.get('/api/social/me', ...member, (req, res) => {
    const u = req.uid
    res.json({ me: db.users[u] ? person(u) : null,
      friends: db.friends.filter(f => f.includes(u)).map(f => person(f.find(x => x !== u))),
      requests: db.requests.filter(r => r.to === u).map(r => person(r.from)),
      chats: Object.values(db.chats).filter(c => c.members.includes(u)).map(c => chatView(c, u)) })
  })
  app.post('/api/social/profile', ...member, (req, res) => {
    const nick = String(req.body.nick ?? '').trim(), about = String(req.body.about ?? '').slice(0, 200)
    if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(nick)) return res.status(400).json({ error: 'Никнейм: 3–24 буквы, цифры, _ . -' })
    if (db.users[req.uid]?.nick !== nick && nickTaken(nick, req.uid)) return res.status(409).json({ error: 'Такой или похожий никнейм уже занят' })
    db.users[req.uid] = { ...db.users[req.uid], nick, about }; save(); res.json(person(req.uid))
  })
  app.get('/api/social/search', ...named, (req, res) => {
    const q = skeleton(String(req.query.q ?? '').trim().slice(0, 24))
    if (q.length < 2) return res.json([])
    res.json(Object.keys(db.users).filter(id => id !== req.uid && skeleton(db.users[id].nick).includes(q)).slice(0, 10).map(person))
  })
  app.post('/api/social/status', ...named, (req, res) => { db.users[req.uid].busy = !!req.body.busy; save(); res.json({ ok: true }) })
  app.post('/api/social/add', ...named, (req, res) => {
    const nick = String(req.body.nick ?? '').trim().toLowerCase(), id = Object.keys(db.users).find(k => db.users[k].nick.toLowerCase() === nick)
    if (!id || id === req.uid) return res.status(404).json({ error: 'Пользователь не найден' })
    if (areFriends(id, req.uid)) return res.status(409).json({ error: 'Вы уже друзья' })
    if (!db.requests.some(r => r.from === req.uid && r.to === id)) db.requests.push({ from: req.uid, to: id })
    save(); push([id], { type: 'request', from: name(req.uid) }); res.json({ ok: true })
  })
  app.post('/api/social/answer', ...named, (req, res) => {
    const from = String(req.body.id), had = db.requests.some(r => r.from === from && r.to === req.uid)
    if (!had) return res.status(404).json({ error: 'Заявки нет' })
    db.requests = db.requests.filter(r => !(r.from === from && r.to === req.uid) && !(r.from === req.uid && r.to === from))
    if (req.body.accept) db.friends.push([from, req.uid])
    save(); push([from, req.uid], { type: 'refresh' }); res.json({ ok: true })
  })
  // One friend gives a direct chat; a name gives a group (creator plus at least one friend)
  app.post('/api/social/chats', ...named, (req, res) => {
    const others = [...new Set([].concat(req.body.members ?? []))].filter(id => id !== req.uid && areFriends(id, req.uid))
    const title = String(req.body.name ?? '').trim().slice(0, 60)
    if (!others.length) return res.status(400).json({ error: 'Выберите хотя бы одного друга' })
    const id = title ? randomUUID() : [req.uid, others[0]].sort().join('_')
    db.chats[id] ??= { id, group: !!title, name: title, members: title ? [req.uid, ...others] : [req.uid, others[0]], messages: [], player: null }
    save(db.chats[id]); push(db.chats[id].members, { type: 'refresh' }); res.json({ id })
  })
  app.get('/api/social/chats/:id', ...named, chatOf, (req, res) => res.json(req.chat.messages.slice(-100).map(m => ({ ...m, nick: name(m.from) }))))
  app.post('/api/social/chats/:id', ...named, chatOf, (req, res) => {
    if (!req.chat.group && !areFriends(...req.chat.members)) return res.status(403).json({ error: 'Вы больше не друзья' })
    const text = String(req.body.text ?? '').trim().slice(0, 4000), f = req.body.file
    if (f && (typeof f.data !== 'string' || !f.data.startsWith('data:') || f.data.length > 7_000_000)) return res.status(400).json({ error: 'Файл не больше 5 МБ' })
    if (!text && !f) return res.status(400).json({ error: 'Пустое сообщение' })
    req.chat.messages.push({ id: randomUUID(), from: req.uid, at: Date.now(), text, ...(f ? { file: { name: String(f.name).slice(0, 120), data: f.data } } : {}) })
    req.chat.messages = req.chat.messages.slice(-500)
    while (JSON.stringify(req.chat.messages).length > 12_000_000) req.chat.messages.shift()
    save(req.chat)
    push(req.chat.members, { type: 'message', chat: req.chat.id, from: req.uid, nick: name(req.uid), text: text || 'Файл' }); res.json({ ok: true })
  })
  app.post('/api/social/chats/:id/player', ...named, chatOf, (req, res) => {
    const { url, playing, position } = req.body
    req.chat.player = url ? { url: String(url).slice(0, 300), playing: !!playing, position: Math.max(0, Number(position) || 0), at: Date.now() } : null
    save(req.chat); push(req.chat.members, { type: 'refresh' }); res.json({ ok: true })
  })
  app.post('/api/social/chats/:id/msg/:mid', ...named, chatOf, (req, res) => {
    const m = req.chat.messages.find(x => x.id === req.params.mid && x.from === req.uid)
    if (!m) return res.status(403).json({ error: 'Можно менять только свои сообщения' })
    if (req.body.remove) req.chat.messages = req.chat.messages.filter(x => x !== m)
    else { const text = String(req.body.text ?? '').trim().slice(0, 4000); if (!text) return res.status(400).json({ error: 'Пустое сообщение' }); m.text = text; m.edited = true }
    save(req.chat); push(req.chat.members, { type: 'changed', chat: req.chat.id }); res.json({ ok: true })
  })
  app.post('/api/social/chats/:id/leave', ...named, chatOf, (req, res) => {
    const c = req.chat, before = c.members
    if (!c.group) return res.status(400).json({ error: 'Это личный чат' })
    c.members = c.members.filter(m => m !== req.uid); save(c); push(before, { type: 'refresh' }); res.json({ ok: true })
  })
  app.post('/api/social/chats/:id/typing', ...named, chatOf, (req, res) => { push(req.chat.members.filter(m => m !== req.uid), { type: 'typing', chat: req.chat.id, nick: name(req.uid) }); res.json({ ok: true }) })
  app.post('/api/social/unfriend', ...named, (req, res) => {
    const id = String(req.body.id)
    db.friends = db.friends.filter(f => !(f.includes(id) && f.includes(req.uid))); save(); push([id, req.uid], { type: 'refresh' }); res.json({ ok: true })
  })
  // Task board shared by friends
  const boardFor = uid => {
    const team = id => id === uid || areFriends(id, uid)
    return { tasks: (db.tasks ?? []).filter(t => team(t.by)).map(t => ({ ...t, nick: name(t.by) })), feed: (db.feed ?? []).filter(f => team(f.by)).slice(-30).reverse() }
  }
  app.get('/api/social/board', ...named, (req, res) => res.json(boardFor(req.uid)))
  app.post('/api/social/board', ...named, (req, res) => {
    const { id, title, bug, column, take, remove } = req.body
    db.tasks ??= []; db.feed ??= []
    const task = id ? db.tasks.find(t => t.id === id && (t.by === req.uid || areFriends(t.by, req.uid))) : null
    let did = ''
    if (!id) {
      const clean = String(title ?? '').trim().slice(0, 300)
      if (!clean || db.tasks.length >= 500) return res.status(400).json({ error: 'Пустая задача или доска заполнена' })
      db.tasks.push({ id: randomUUID(), by: req.uid, title: clean, bug: !!bug, column: 0, who: '' }); did = (bug ? 'сообщил об ошибке: ' : 'добавил: ') + clean
    } else if (!task) return res.status(404).json({ error: 'Задачи нет' })
    else if (remove) { db.tasks = db.tasks.filter(t => t !== task); did = 'удалил: ' + task.title }
    else if (take) { task.who = name(req.uid); did = 'взял: ' + task.title }
    else if ([0, 1, 2].includes(column)) { task.column = column; did = ['вернул в «Сделать»: ', 'в работе: ', 'готово: '][column] + task.title }
    if (did) db.feed = [...db.feed, { by: req.uid, at: Date.now(), text: name(req.uid) + ' ' + did }].slice(-200)
    save()
    const me = req.uid
    push([me, ...db.friends.filter(f => f.includes(me)).map(f => f.find(v => v !== me))], { type: 'refresh' })
    res.json(boardFor(me))
  })
  // Who is in a project now, and notes on its blocks. Visible to the author and friends only
  const seen = new Map()
  app.post('/api/social/project', ...named, (req, res) => {
    const { project, note, toggle, remove } = req.body, me = req.uid
    const id = String(project ?? '')
    if (!/^[\w-]{1,60}$/.test(id) || id === '__proto__') return res.status(400).json({ error: 'Нет проекта' })
    const team = u => u === me || areFriends(u, me)
    const key = `${id}:${me}`
    if (Date.now() - (seen.get(key)?.at ?? 0) > 10 * 60_000) { db.feed = [...(db.feed ?? []), { by: me, at: Date.now(), text: `${name(me)} открыл проект «${String(req.body.name ?? '').slice(0, 60)}»` }].slice(-200); save() }
    seen.set(key, { at: Date.now(), id, user: me })
    db.notes ??= []
    if (note?.text && db.notes.length < 2000) { db.notes.push({ id: randomUUID(), project: id, by: me, block: String(note.block ?? ''), page: String(note.page ?? '').slice(0, 60), text: String(note.text).slice(0, 1000), done: false }); save() }
    const target = db.notes.find(n => n.id === (toggle ?? remove) && n.project === id && team(n.by))
    if (target) { if (remove) db.notes = db.notes.filter(n => n !== target); else target.done = !target.done; save() }
    res.json({
      here: [...seen.values()].filter(v => v.id === id && v.user !== me && team(v.user) && Date.now() - v.at < 20_000).map(v => name(v.user)),
      notes: db.notes.filter(n => n.project === id && team(n.by)).map(n => ({ ...n, nick: name(n.by) })),
    })
  })
  // Used by registration
  return {
    nickValid, nickTaken,
    reserve: n => { pending.add(skeleton(n)); return () => pending.delete(skeleton(n)) },
    setNick: (uid, nick) => { db.users[uid] = { nick, about: '' }; save() },
  }
}
