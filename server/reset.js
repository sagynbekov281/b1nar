// Password reset by a 6-digit code sent to the email
import fs from 'node:fs'
import path from 'node:path'
import { randomInt, randomBytes, scryptSync } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export function registerReset(app, store) {
  const codes = new Map()
  const hits = new Map()
  const limit = (req, res, next) => { const now = Date.now(), list = (hits.get(req.ip) || []).filter(t => now - t < 60_000); if (list.length >= 6) return res.status(429).json({ error: 'Слишком часто, подождите минуту' }); hits.set(req.ip, [...list, now]); next() }
  const mail = v => String(v || '').trim().toLowerCase()

  async function send(to, code) {
    const key = process.env.RESEND_API_KEY
    if (!key) return console.log(`Код восстановления для ${to}: ${code} (чтобы отправлять письма, задайте RESEND_API_KEY)`)
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.MAIL_FROM || 'onboarding@resend.dev', to, subject: 'BINAR: код восстановления', text: `Ваш код: ${code}\nОн действует 15 минут. Если вы его не запрашивали, просто не отвечайте.` }) })
    if (!r.ok) console.error('Письмо не отправлено:', r.status, await r.text())
  }

  async function setPassword(email, password) {
    const salt = randomBytes(16).toString('hex'), hash = scryptSync(password, salt, 64).toString('hex')
    if (process.env.STORAGE !== 'file') {
      const { default: mongoose } = await import('mongoose')
      if (mongoose.connection.readyState === 1) return void await mongoose.models.User.updateOne({ email }, { salt, hash })
    }
    const dir = process.env.VWB_DATA_DIR ? path.resolve(process.env.VWB_DATA_DIR) : fileURLToPath(new URL('./data/', import.meta.url))
    const file = path.join(dir, 'db.json'), db = JSON.parse(fs.readFileSync(file, 'utf8'))
    Object.assign(db.users.find(u => u.email === email), { salt, hash })
    fs.writeFileSync(file, JSON.stringify(db))
  }

  app.post('/api/forgot', limit, async (req, res) => {
    const email = mail(req.body?.email), last = codes.get(email)
    // Same answer whether or not the account exists
    if ((!last || Date.now() - last.at > 60_000) && await store.findUser(email)) {
      const code = String(randomInt(100000, 1000000))
      codes.set(email, { code, at: Date.now(), tries: 0 })
      await send(email, code).catch(e => console.error('Письмо не отправлено:', e.message))
    }
    res.json({ ok: true })
  })
  app.post('/api/reset', limit, async (req, res) => {
    const email = mail(req.body?.email), entry = codes.get(email), password = req.body?.password
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Пароль от 8 символов' })
    if (!entry || Date.now() - entry.at > 15 * 60_000 || ++entry.tries > 5 || entry.code !== String(req.body?.code)) return res.status(400).json({ error: 'Неверный или устаревший код' })
    codes.delete(email)
    await setPassword(email, password)
    res.json({ ok: true })
  })
}
