
import fs from 'node:fs'
import path from 'node:path'
import { randomInt, randomBytes, scryptSync } from 'node:crypto'
import { fileURLToPath } from 'node:url'

export function registerReset(app, store) {
  const codes = new Map()
  const hits = new Map()

  const mail = value => String(value || '').trim().toLowerCase()

  function limit(req, res, next) {
    const ip = req.ip || 'unknown'
    const now = Date.now()
    const entry = hits.get(ip)

    if (!entry || now - entry.at > 60_000) {
      hits.set(ip, { at: now, count: 1 })
      return next()
    }

    entry.count++

    if (entry.count > 10) {
      return res.status(429).json({
        error: 'Слишком много запросов. Попробуйте позже.'
      })
    }

    next()
  }

  async function send(to, code) {
    const apiKey = process.env.RESEND_API_KEY

    // Если почта не настроена, код будет виден в консоли сервера.
    if (!apiKey) {
      console.log(`Код восстановления для ${to}: ${code}`)
      return
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'onboarding@resend.dev',
        to,
        subject: 'BINAR — код восстановления пароля',
        text: `Ваш код восстановления: ${code}\nКод действует 15 минут.`
      })
    })

    if (!response.ok) {
      const message = await response.text()
      throw new Error(`Resend error: ${message}`)
    }
  }

  async function setPassword(email, password) {
    const salt = randomBytes(16).toString('hex')
    const hash = scryptSync(password, salt, 64).toString('hex')

    // Используем то хранилище, которое реально выбрал сервер.
    if (store.name === 'MongoDB') {
      const { default: mongoose } = await import('mongoose')
      const User = mongoose.models.User

      if (!User || mongoose.connection.readyState !== 1) {
        throw new Error('MongoDB недоступна')
      }

      const result = await User.updateOne(
        { email },
        { $set: { salt, hash } }
      )

      if (result.matchedCount === 0) {
        throw new Error('Пользователь не найден')
      }

      return
    }

    const dataDir = process.env.VWB_DATA_DIR
      ? path.resolve(process.env.VWB_DATA_DIR)
      : fileURLToPath(new URL('./data/', import.meta.url))

    const file = path.join(dataDir, 'db.json')

    if (!fs.existsSync(file)) {
      throw new Error(`Файл базы данных не найден: ${file}`)
    }

    const db = JSON.parse(fs.readFileSync(file, 'utf8'))
    const user = db.users?.find(item => item.email === email)

    if (!user) {
      throw new Error('Пользователь не найден')
    }

    user.salt = salt
    user.hash = hash

    fs.writeFileSync(file, JSON.stringify(db, null, 2))
  }

  app.post('/api/forgot', limit, async (req, res) => {
    try {
      const email = mail(req.body?.email)
      const previous = codes.get(email)

      if (
        email &&
        (!previous || Date.now() - previous.at > 60_000) &&
        await store.findUser(email)
      ) {
        const code = String(randomInt(100000, 1000000))

        codes.set(email, {
          code,
          at: Date.now(),
          tries: 0
        })

        await send(email, code)
      }

      // Не раскрываем, существует ли такой email.
      return res.json({ ok: true })
    } catch (error) {
      console.error('Forgot password error:', error)
      return res.status(500).json({
        error: 'Не удалось отправить код восстановления'
      })
    }
  })

  app.post('/api/reset', limit, async (req, res) => {
    try {
      const email = mail(req.body?.email)
      const code = String(req.body?.code || '')
      const password = req.body?.password
      const entry = codes.get(email)

      if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({
          error: 'Пароль должен содержать минимум 8 символов'
        })
      }

      if (
        !entry ||
        Date.now() - entry.at > 15 * 60_000 ||
        entry.tries >= 5 ||
        entry.code !== code
      ) {
        if (entry) entry.tries++

        return res.status(400).json({
          error: 'Неверный или устаревший код'
        })
      }

      await setPassword(email, password)
      codes.delete(email)

      return res.json({ ok: true })
    } catch (error) {
      console.error('Password reset error:', error)
      return res.status(500).json({
        error: 'Не удалось изменить пароль'
      })
    }
  })
}
