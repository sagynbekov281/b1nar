import { registerReview } from './review.js'
import { registerReset } from './reset.js'
import { registerSocial } from './social.js'
import 'express-async-errors'
import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import jwt from 'jsonwebtoken'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import { scryptSync, randomBytes, timingSafeEqual, randomUUID } from 'crypto'

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) throw new Error('JWT_SECRET is required in production')
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'
const PORT = process.env.PORT === undefined ? 3001 : Number(process.env.PORT)
const KEEP = 20

// ---- Storage: MongoDB when reachable, otherwise a local JSON file ----
async function mongoStore(url) {
  const { default: mongoose } = await import('mongoose')
  await mongoose.connect(url, { serverSelectionTimeoutMS: 2500 })
  const S = mongoose.Schema, T = { timestamps: true }
  const User = mongoose.model('User', new S({ email: { type: String, unique: true }, salt: String, hash: String }, T))
  // data is a JSON string: file paths like "src/App.tsx" contain dots, awkward as Mongo field names
  const Project = mongoose.model('Project', new S({ _id: String, owner: { type: String, index: true }, members: { type: [String], index: true }, rev: { type: Number, default: 1 }, data: String }, T))
  const Pub = mongoose.model('Pub', new S({ _id: String, pid: { type: String, index: true }, html: String }, T))
  const Sub = mongoose.model('Sub', new S({ pid: { type: String, index: true }, data: String }, T))
  const Ver = mongoose.model('Ver', new S({ pid: { type: String, index: true }, label: String, data: String }, T))
  return {
    name: 'MongoDB',
    findUser: async email => { const u = await User.findOne({ email }); return u && { id: String(u._id), email: u.email, salt: u.salt, hash: u.hash } },
    findUserById: async id => { try { const u = await User.findById(id); return u && { id: String(u._id), email: u.email } } catch { return null } },
    createUser: async u => ({ id: String((await User.create(u))._id) }),
    transferProjects: async (from, to) => { await Project.updateMany({ owner: from }, { $set: { owner: to } }) },
    listProjects: async (uid, email) => (await Project.find({ $or: [{ owner: uid }, { members: email }] }).sort({ updatedAt: -1 })).map(p => ({ role: p.owner === uid ? 'owner' : 'editor', rev: p.rev, data: JSON.parse(p.data) })),
    getProject: async pid => { const p = await Project.findById(pid); return p && { owner: p.owner, members: p.members, rev: p.rev, data: p.data } },
    createProject: async (owner, pid, data) => { await Project.create({ _id: pid, owner, data, rev: 1, members: [] }); return 1 },
    updateProject: async (pid, data, expectedRev) => { const p = await Project.findOneAndUpdate(expectedRev ? { _id: pid, rev: expectedRev } : { _id: pid }, { data, $inc: { rev: 1 } }, { new: true }); return p ? p.rev : null },
    setMembers: async (pid, members) => { await Project.updateOne({ _id: pid }, { members }) },
    deleteProject: async pid => { await Promise.all([Project.deleteOne({ _id: pid }), Pub.deleteMany({ pid }), Sub.deleteMany({ pid }), Ver.deleteMany({ pid })]) },
    publish: async (pid, slug, html) => { const cur = await Pub.findById(slug); if (cur && cur.pid !== pid) throw new Error('TAKEN'); await Pub.deleteMany({ pid, _id: { $ne: slug } }); await Pub.findOneAndUpdate({ _id: slug }, { pid, html }, { upsert: true }) },
    unpublish: async pid => { await Pub.deleteMany({ pid }) },
    slugOf: async pid => (await Pub.findOne({ pid }))?._id ?? null,
    getPublished: async slug => (await Pub.findById(slug))?.html ?? null,
    addSubmission: async (pid, data) => { if (!(await Project.exists({ _id: pid }))) throw new Error('NOT_FOUND'); await Sub.create({ pid, data }) },
    listSubmissions: async pid => (await Sub.find({ pid }).sort({ createdAt: -1 }).limit(500)).map(s => ({ ts: s.createdAt.getTime(), data: JSON.parse(s.data) })),
    listVersions: async pid => (await Ver.find({ pid }).sort({ createdAt: -1 }).select('label createdAt')).map(v => ({ ts: v.createdAt.getTime(), label: v.label })),
    getVersion: async (pid, ts) => (await Ver.findOne({ pid, createdAt: new Date(ts) }))?.data ?? null,
    addVersion: async (pid, label, data) => { await Ver.create({ pid, label, data }); const old = await Ver.find({ pid }).sort({ createdAt: -1 }).skip(KEEP).select('_id'); if (old.length) await Ver.deleteMany({ _id: { $in: old.map(o => o._id) } }) },
  }
}

function fileStore() {
  const dir = process.env.VWB_DATA_DIR ? path.resolve(process.env.VWB_DATA_DIR) : fileURLToPath(new URL('./data/', import.meta.url))
  const file = path.join(dir, 'db.json')
  fs.mkdirSync(dir, { recursive: true })
  const load = () => { const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}; return Object.assign({ users: [], projects: {}, pubs: {}, subs: [], vers: {} }, db) }
  const save = db => { const tmp = path.join(dir, 'db.tmp'); fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, file) }
  return {
    name: 'local file (server/data/db.json)',
    findUser: async email => load().users.find(u => u.email === email) ?? null,
    findUserById: async id => { const u = load().users.find(x => x.id === id); return u ? { id: u.id, email: u.email } : null },
    createUser: async u => { const db = load(), id = randomUUID(); db.users.push({ id, ...u }); save(db); return { id } },
    transferProjects: async (from, to) => { const db = load(); let changed = false; for (const p of Object.values(db.projects)) if (p.owner === from) { p.owner = to; changed = true } if (changed) save(db) },
    listProjects: async (uid, email) => Object.values(load().projects).filter(p => p.owner === uid || (p.members ?? []).includes(email)).sort((a, b) => b.updatedAt - a.updatedAt).map(p => ({ role: p.owner === uid ? 'owner' : 'editor', rev: p.rev ?? 1, data: JSON.parse(p.data) })),
    getProject: async pid => { const p = load().projects[pid]; return p ? { owner: p.owner, members: p.members ?? [], rev: p.rev ?? 1, data: p.data } : null },
    createProject: async (owner, pid, data) => { const db = load(); if (db.projects[pid]) throw new Error('EXISTS'); db.projects[pid] = { owner, data, rev: 1, members: [], updatedAt: Date.now() }; save(db); return 1 },
    updateProject: async (pid, data, expectedRev) => { const db = load(), p = db.projects[pid]; if (!p || (expectedRev && (p.rev ?? 1) !== expectedRev)) return null; p.data = data; p.rev = (p.rev ?? 1) + 1; p.updatedAt = Date.now(); save(db); return p.rev },
    setMembers: async (pid, members) => { const db = load(); if (db.projects[pid]) { db.projects[pid].members = members; save(db) } },
    deleteProject: async pid => { const db = load(); delete db.projects[pid]; delete db.vers[pid]; db.subs = db.subs.filter(s => s.pid !== pid); for (const k of Object.keys(db.pubs)) if (db.pubs[k].pid === pid) delete db.pubs[k]; save(db) },
    publish: async (pid, slug, html) => { const db = load(); if (db.pubs[slug] && db.pubs[slug].pid !== pid) throw new Error('TAKEN'); for (const k of Object.keys(db.pubs)) if (db.pubs[k].pid === pid) delete db.pubs[k]; db.pubs[slug] = { pid, html }; save(db) },
    unpublish: async pid => { const db = load(); for (const k of Object.keys(db.pubs)) if (db.pubs[k].pid === pid) delete db.pubs[k]; save(db) },
    slugOf: async pid => { const db = load(); return Object.keys(db.pubs).find(k => db.pubs[k].pid === pid) ?? null },
    getPublished: async slug => load().pubs[slug]?.html ?? null,
    addSubmission: async (pid, data) => { const db = load(); if (!db.projects[pid]) throw new Error('NOT_FOUND'); db.subs.push({ pid, ts: Date.now(), data }); save(db) },
    listSubmissions: async pid => load().subs.filter(s => s.pid === pid).sort((a, b) => b.ts - a.ts).slice(0, 500).map(s => ({ ts: s.ts, data: JSON.parse(s.data) })),
    listVersions: async pid => (load().vers[pid] ?? []).map(v => ({ ts: v.ts, label: v.label })),
    getVersion: async (pid, ts) => (load().vers[pid] ?? []).find(v => v.ts === ts)?.data ?? null,
    addVersion: async (pid, label, data) => { const db = load(); db.vers[pid] = [{ ts: Date.now(), label, data }, ...(db.vers[pid] ?? [])].slice(0, KEEP); save(db) },
  }
}

async function openStore() {
  if (process.env.STORAGE !== 'file') {
    try { return await mongoStore(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/vwb') }
    catch (e) {console.warn('Причина:', e.message); console.warn('MongoDB is not reachable: using local file storage instead. Start MongoDB (docker compose up -d) to use it.') }
  }
  return fileStore()
}
const store = await openStore()
console.log('Storage:', store.name)

// ---- HTTP API ----
const hash = (pw, salt) => scryptSync(pw, salt, 64)
const token = id => jwt.sign({ uid: id }, SECRET, { expiresIn: '7d' })
const guestUid = req => {
  try {
    const claims = jwt.verify((req.headers.authorization || '').slice(7), SECRET)
    return claims.guest === true && typeof claims.uid === 'string' && claims.uid.startsWith('guest-') ? claims.uid : null
  } catch { return null }
}
const auth = async (req, res, next) => {
  let claims
  try { claims = jwt.verify((req.headers.authorization || '').slice(7), SECRET) } catch { return res.status(401).json({ error: 'Sign in required' }) }
  const uid = claims.uid
  if (claims.guest === true && typeof uid === 'string' && uid.startsWith('guest-')) {
    req.uid = uid; req.email = `guest+${uid}@session.invalid`; req.guest = true; return next()
  }
  const u = await store.findUserById(uid)
  if (!u) return res.status(401).json({ error: 'Sign in required' })
  req.uid = uid; req.email = u.email; req.guest = false; next()
}
// need('owner') or need('editor'): the project must exist and the user must be its owner / owner or member
const need = level => async (req, res, next) => {
  const p = await store.getProject(req.params.id)
  const role = !p ? null : p.owner === req.uid ? 'owner' : p.members.includes(req.email) ? 'editor' : null
  if (!role) return res.status(404).json({ error: 'Project not found' })
  if (level === 'owner' && role !== 'owner') return res.status(403).json({ error: 'Only the owner can do this' })
  req.role = role; req.project = p; next()
}
const limiter = max => { const hits = new Map(); return (req, res, next) => { const now = Date.now(), a = (hits.get(req.ip) || []).filter(t => now - t < 60000); if (a.length >= max) return res.status(429).json({ error: 'Too many requests, try again in a minute' }); a.push(now); hits.set(req.ip, a); next() } }
const app = express()
const allowedOrigins = new Set((process.env.CORS_ORIGIN || '').split(',').map(origin => origin.trim()).filter(Boolean))
app.use((req, res, next) => {
  const origin = req.get('Origin')
  if (!origin || !allowedOrigins.has(origin)) return next()
  res.set({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, If-Match',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    Vary: 'Origin'
  })
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
app.use(express.json({ limit: '15mb' }))
app.use(['/api/login', '/api/register', '/api/guest'], limiter(20))
app.get('/api/health', (_req, res) => res.json({ ok: true, storage: store.name }))
app.post('/api/guest', (_req, res) => {
  const uid = `guest-${randomUUID()}`
  res.status(201).json({ token: jwt.sign({ uid, guest: true }, SECRET, { expiresIn: '365d' }) })
})
app.get('/api/profile', auth, (req, res) => res.json({ guest: req.guest, email: req.guest ? null : req.email }))

const social = await registerSocial(app, auth)
await registerReview(app, auth, store)
registerReset(app, store)

app.post('/api/register', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email' })
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' })
  const mail = email.toLowerCase(), nick = String(req.body.nick ?? '').trim()
  if (!social.nickValid(nick)) return res.status(400).json({ error: 'Никнейм: 3–24 буквы или цифры, можно _ . -' })
  if (social.nickTaken(nick)) return res.status(409).json({ error: 'Такой или похожий никнейм уже занят' })
  const release = social.reserve(nick)
  let u
  try {
    if (await store.findUser(mail)) return res.status(409).json({ error: 'Email already registered' })
    const salt = randomBytes(16).toString('hex')
    u = await store.createUser({ email: mail, salt, hash: hash(password, salt).toString('hex') })
    social.setNick(u.id, nick)
  } finally { release() }
  const guest = guestUid(req)
  if (guest) await store.transferProjects(guest, u.id)
  res.status(201).json({ token: token(u.id) })
})
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  const u = typeof email === 'string' && typeof password === 'string' ? await store.findUser(email.toLowerCase()) : null
  if (!u || !timingSafeEqual(hash(password, u.salt), Buffer.from(u.hash, 'hex'))) return res.status(401).json({ error: 'Wrong email or password' })
  const guest = guestUid(req)
  if (guest) await store.transferProjects(guest, u.id)
  res.json({ token: token(u.id) })
})

// Projects: owners and invited editors. Saves carry the revision they were based on (If-Match);
// a stale save is rejected with 409 so two people never silently overwrite each other.
const snapshot = async (id, data) => { const vs = await store.listVersions(id); if (!vs.length || Date.now() - vs[0].ts > 10 * 60 * 1000) await store.addVersion(id, 'Auto', data) }
app.get('/api/projects', auth, async (req, res) => res.json(await store.listProjects(req.uid, req.email)))
app.get('/api/projects/:id', auth, need('editor'), (req, res) => res.json({ rev: req.project.rev, role: req.role, data: JSON.parse(req.project.data) }))
app.get('/api/projects/:id/rev', auth, need('editor'), (req, res) => res.json({ rev: req.project.rev }))
app.put('/api/projects/:id', auth, async (req, res) => {
  const b = req.body, id = req.params.id
  if (!b || b.id !== id || typeof b.name !== 'string' || !Array.isArray(b.pages)) return res.status(400).json({ error: 'Invalid project' })
  const data = JSON.stringify(b), cur = await store.getProject(id)
  if (!cur) { try { const rev = await store.createProject(req.uid, id, data); await snapshot(id, data); return res.json({ ok: true, rev }) } catch { return res.status(403).json({ error: 'Not your project' }) } }
  if (cur.owner !== req.uid && !cur.members.includes(req.email)) return res.status(403).json({ error: 'Not your project' })
  const rev = await store.updateProject(id, data, Number(req.headers['if-match']) || undefined)
  if (rev === null) return res.status(409).json({ error: 'Someone else changed this project', rev: (await store.getProject(id)).rev })
  await snapshot(id, data); res.json({ ok: true, rev })
})
app.delete('/api/projects/:id', auth, need('owner'), async (req, res) => { await store.deleteProject(req.params.id); res.json({ ok: true }) })

// Collaboration: share by email, presence heartbeat
const presence = new Map()
app.get('/api/projects/:id/members', auth, need('editor'), (req, res) => res.json({ role: req.role, members: req.project.members }))
app.put('/api/projects/:id/members', auth, need('owner'), async (req, res) => {
  const list = Array.isArray(req.body?.emails) ? req.body.emails : null
  if (!list || list.length > 20 || !list.every(x => typeof x === 'string' && /^\S+@\S+\.\S+$/.test(x))) return res.status(400).json({ error: 'Enter valid email addresses (up to 20)' })
  const members = [...new Set(list.map(x => x.toLowerCase()))].filter(x => x !== req.email)
  await store.setMembers(req.params.id, members); res.json({ ok: true, members })
})
app.post('/api/projects/:id/presence', auth, need('editor'), (req, res) => {
  const m = presence.get(req.params.id) ?? new Map(); m.set(req.email, Date.now()); presence.set(req.params.id, m)
  res.json({ others: [...m].filter(([e, t]) => e !== req.email && Date.now() - t < 20000).map(([e]) => e) })
})

// Versions
app.get('/api/projects/:id/versions', auth, need('editor'), async (req, res) => res.json(await store.listVersions(req.params.id)))
app.post('/api/projects/:id/versions', auth, need('editor'), async (req, res) => { await store.addVersion(req.params.id, String(req.body?.label || 'Saved version').slice(0, 80), req.project.data); res.json({ ok: true }) })
app.get('/api/projects/:id/versions/:ts', auth, need('editor'), async (req, res) => {
  const data = await store.getVersion(req.params.id, Number(req.params.ts)); if (!data) return res.status(404).json({ error: 'Version not found' })
  res.type('json').send(data)
})

// Publishing: a hosted copy of the site at /s/<slug>. Tailwind is compiled here, so the page needs no CDN.
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src * data: blob:; media-src *; frame-src https://www.youtube.com https://player.vimeo.com https://www.google.com; connect-src *; base-uri 'none'"
const CDN = '<script src="https://cdn.tailwindcss.com"></script>'
async function compileCss(html) {
  const r = await postcss([tailwindcss({ content: [{ raw: html, extension: 'html' }] })]).process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined })
  return r.css
}
app.get('/api/projects/:id/publish', auth, need('owner'), async (req, res) => res.json({ slug: await store.slugOf(req.params.id) }))
app.put('/api/projects/:id/publish', auth, need('owner'), async (req, res) => {
  const { slug, html } = req.body ?? {}
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) return res.status(400).json({ error: 'Address: 2 to 41 characters, lowercase letters, digits and dashes' })
  if (typeof html !== 'string' || html.length > 12_000_000) return res.status(400).json({ error: 'Site is too large to publish' })
  const css = html.includes(CDN) ? await compileCss(html) : ''
  const out = html.includes(CDN) ? html.replace(CDN, () => `<style>${'__CSS__'}</style>`) : html
  const final = html.includes(CDN) ? out.replace('__CSS__', () => css) : out
  try { await store.publish(req.params.id, slug, final); res.json({ ok: true, slug }) }
  catch (e) { if (e.message === 'TAKEN') return res.status(409).json({ error: 'This address is already taken' }); throw e }
})
app.delete('/api/projects/:id/publish', auth, need('owner'), async (req, res) => { await store.unpublish(req.params.id); res.json({ ok: true }) })
app.get('/s/:slug', async (req, res) => {
  const html = await store.getPublished(req.params.slug)
  if (!html) return res.status(404).type('text').send('Not found')
  res.set({ 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP }).send(html)
})

// Form inbox: sites send submissions here when the "Platform inbox" provider is selected
const cors = (_req, res, next) => { res.set({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }); next() }
app.options('/api/forms/:pid', cors, (_req, res) => res.sendStatus(204))
app.post('/api/forms/:pid', cors, limiter(30), async (req, res) => {
  const b = req.body
  if (!b || typeof b !== 'object' || JSON.stringify(b).length > 20000) return res.status(400).json({ error: 'Invalid submission' })
  if (b._gotcha) return res.json({ ok: true })   // honeypot: pretend success to bots
  const data = Object.fromEntries(Object.entries(b).filter(([k]) => k !== '_gotcha').map(([k, v]) => [k.slice(0, 60), String(v).slice(0, 5000)]))
  try { await store.addSubmission(req.params.pid, JSON.stringify(data)); res.json({ ok: true }) } catch { res.status(404).json({ error: 'Unknown form' }) }
})
app.get('/api/projects/:id/submissions', auth, need('editor'), async (req, res) => res.json(await store.listSubmissions(req.params.id)))

// Machine translation through any LibreTranslate-compatible server (TRANSLATE_URL, optional TRANSLATE_KEY)
app.post('/api/translate', auth, limiter(60), async (req, res) => {
  const url = process.env.TRANSLATE_URL
  if (!url) return res.status(501).json({ error: 'Machine translation is not configured on this server. Set TRANSLATE_URL to a LibreTranslate server (see README).' })
  const { texts, source, target } = req.body ?? {}, code = /^[a-z]{2,3}(-[A-Za-z]+)?$/
  if (!Array.isArray(texts) || texts.length > 100 || !texts.every(t => typeof t === 'string') || texts.join('').length > 50000 || !code.test(source) || !code.test(target)) return res.status(400).json({ error: 'Invalid translation request' })
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: texts, source, target, format: 'text', ...(process.env.TRANSLATE_KEY ? { api_key: process.env.TRANSLATE_KEY } : {}) }) })
  if (!r.ok) return res.status(502).json({ error: 'The translation service returned an error' })
  const d = await r.json(), out = Array.isArray(d.translatedText) ? d.translatedText : [d.translatedText]
  res.json({ texts: out })
})


// ---- Frontend production build ----

const distDir = fileURLToPath(
  new URL('../dist/', import.meta.url)
)

if (!fs.existsSync(distDir)) {
  console.error('Frontend build not found:', distDir)
} else {
  const indexFile = path.join(distDir, 'index.html')

  if (!fs.existsSync(indexFile)) {
    console.error('Frontend index.html not found:', indexFile)
  } else {
    app.use(express.static(distDir))

    // React Router / SPA fallback
    app.get('*', (req, res, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/s/')
      ) {
        return next()
      }

      res.sendFile(indexFile)
    })
  }
}

// ---- Error handler ----

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({
    error: 'Server error'
  })
})

// ---- Start server ----

export const server = app.listen(
  PORT,
  process.env.VWB_HOST || undefined,
  () => {
    console.log(
      `API on http://${process.env.VWB_HOST || 'localhost'}:${server.address().port}`
    )
  }
)
