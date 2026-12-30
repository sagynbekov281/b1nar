// A link for the client: the site snapshot and comments, no account needed
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export async function registerReview(app, auth, store) {
  const dir = process.env.VWB_DATA_DIR ? path.resolve(process.env.VWB_DATA_DIR) : fileURLToPath(new URL('./data/', import.meta.url))
  const file = path.join(dir, 'review.json')
  let Blob = null
  if (process.env.MONGO_URL && process.env.STORAGE !== 'file') {
    const { default: mongoose } = await import('mongoose')
    if (mongoose.connection.readyState === 1) Blob = mongoose.models.ReviewBlob ?? mongoose.model('ReviewBlob', new mongoose.Schema({ _id: String, data: String }))
  }
  const all = {}
  if (Blob) for (const d of await Blob.find().lean()) all[d._id] = JSON.parse(d.data)
  else if (fs.existsSync(file)) Object.assign(all, JSON.parse(fs.readFileSync(file, 'utf8')))
  const save = async token => {
    if (Blob) return void await Blob.updateOne({ _id: token }, { data: JSON.stringify(all[token]) }, { upsert: true })
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(all))
  }
  const item = (req, res) => { const t = Object.hasOwn(all, req.params.token) && all[req.params.token]; if (!t) res.status(404).send('Ссылка не найдена'); return t }

  app.post('/api/review', auth, async (req, res) => {
    const { project, name, html } = req.body ?? {}
    const found = !req.guest && typeof project === 'string' && await store.getProject(project)
    if (!found || (found.owner !== req.uid && !found.members.includes(req.email))) return res.status(403).json({ error: 'Войдите в аккаунт и откройте свой проект' })
    let token = Object.keys(all).find(k => all[k].project === project)
    if (!token) { token = randomBytes(18).toString('base64url'); all[token] = { project, name: '', html: '', comments: [] } }
    if (typeof html === 'string' && html.length < 8_000_000) all[token].html = html
    all[token].name = String(name ?? '').slice(0, 80)
    await save(token)
    res.json({ token, comments: all[token].comments })
  })

  const hits = new Map()
  app.post('/api/review/:token/comment', express.urlencoded({ extended: false, limit: '10kb' }), async (req, res) => {
    const review = item(req, res)
    if (!review) return
    const now = Date.now(), list = (hits.get(req.ip) || []).filter(t => now - t < 60_000)
    const name = String(req.body?.name ?? '').trim().slice(0, 60), text = String(req.body?.text ?? '').trim().slice(0, 1000)
    if (name && text && list.length < 5 && review.comments.length < 200) { hits.set(req.ip, [...list, now]); review.comments.push({ name, text, at: now }); await save(req.params.token) }
    res.redirect(303, '../' + req.params.token)
  })
  // The site is user content: the sandbox header cuts it off from this server's origin
  app.get('/api/review/:token/site', (req, res) => {
    const review = item(req, res)
    if (review) res.set('Content-Security-Policy', 'sandbox allow-scripts').type('html').send(review.html || '<p style="font-family:sans-serif;padding:40px">Версия ещё не отправлена.</p>')
  })
  app.get('/api/review/:token', (req, res) => {
    const review = item(req, res)
    if (!review) return
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    const t = req.params.token
    res.type('html').send(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(review.name)}</title>
<style>body{margin:0;font-family:system-ui;display:flex;flex-wrap:wrap;background:#111;color:#eee}iframe{flex:3 1 600px;height:100vh;border:0;background:#fff}aside{flex:1 1 280px;padding:16px;max-height:100vh;overflow:auto;box-sizing:border-box}input,textarea,button{font:inherit;width:100%;box-sizing:border-box;padding:8px;margin:4px 0}p{white-space:pre-wrap;border-bottom:1px solid #333;padding-bottom:8px}</style>
<iframe src="${t}/site" sandbox="allow-scripts"></iframe><aside><h2>Комментарии</h2><form method="post" action="${t}/comment"><input name="name" placeholder="Ваше имя" required maxlength="60"><textarea name="text" rows="4" placeholder="Что изменить?" required maxlength="1000"></textarea><button>Отправить</button></form>${review.comments.map(c => `<p><b>${esc(c.name)}</b><br>${esc(c.text)}</p>`).join('')}</aside>`)
  })
}
