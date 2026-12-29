// Reactions, @mentions, read receipts, polls. Run after chat-patch.mjs: node react-patch.mjs
import fs from 'node:fs'
const files = {}, problems = []
const load = f => (files[f] ??= { raw: fs.readFileSync(f, 'utf8'), text: fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') })
function put(f, find, make) {
  const file = load(f)
  if (!file.text.includes(find)) return problems.push(f + ': не найдено ' + find.slice(0, 60))
  file.text = file.text.replace(find, () => make(find))
}
const S = 'server/social.js', U = 'src/Social.tsx'
if (load(S).text.includes('/react/:mid')) { console.log('Уже применено.'); process.exit(0) }

put(S, "app.get('/api/social/chats/:id', ...named, chatOf, (req, res) => res.json(req.chat.messages.slice(-100).map(m => ({ ...m, nick: name(m.from) }))))", () => `app.get('/api/social/chats/:id', ...named, chatOf, (req, res) => {
    const c = req.chat, last = c.messages.at(-1)?.at ?? 0
    c.read ??= {}
    if (req.query.hidden !== '1' && (c.read[req.uid] ?? 0) < last) { c.read[req.uid] = last; save(c); push(c.members.filter(m => m !== req.uid), { type: 'changed', chat: c.id }) }
    res.json(c.messages.slice(-100).map(m => ({ ...m, nick: name(m.from), seen: m.from === req.uid ? c.members.filter(u => u !== req.uid && (c.read[u] ?? 0) >= m.at).length : 0 })))
  })`)
put(S, "req.chat.messages.push({ id: randomUUID(), from: req.uid, at: Date.now(), text,", x => `const options = Array.isArray(req.body.poll) ? req.body.poll.map(o => String(o).trim().slice(0, 80)).filter(Boolean).slice(0, 8) : []
    if (req.body.poll && options.length < 2) return res.status(400).json({ error: 'Нужен вопрос и хотя бы два варианта' })
    ${x} ...(options.length ? { poll: { options, votes: {} } } : {}),`)
put(S, "push(req.chat.members, { type: 'message', chat: req.chat.id,", x => `const mentioned = req.chat.members.filter(u => u !== req.uid && new RegExp('@' + name(u).replace(/[.\\\\-]/g, '\\\\$&') + '(?![\\\\p{L}\\\\p{N}_])', 'iu').test(text))
    push(mentioned, { type: 'mention', chat: req.chat.id, nick: name(req.uid), text })
    ${x}`)
put(S, "  app.post('/api/social/chats/:id/leave'", x => `  const messageOf = (req, res) => { const m = req.chat.messages.find(v => v.id === req.params.mid); if (!m) res.status(404).json({ error: 'Нет сообщения' }); return m }
  const changed = (req, res) => { save(req.chat); push(req.chat.members, { type: 'changed', chat: req.chat.id }); res.json({ ok: true }) }
  app.post('/api/social/chats/:id/react/:mid', ...named, chatOf, (req, res) => {
    const m = messageOf(req, res), emoji = req.body.emoji
    if (!m) return
    if (!['👍', '✅', '❤️', '😂'].includes(emoji)) return res.status(400).json({ error: 'Нет такой реакции' })
    const list = ((m.reactions ??= {})[emoji] ??= [])
    m.reactions[emoji] = list.includes(req.uid) ? list.filter(u => u !== req.uid) : [...list, req.uid]
    changed(req, res)
  })
  app.post('/api/social/chats/:id/vote/:mid', ...named, chatOf, (req, res) => {
    const m = messageOf(req, res), option = req.body.option
    if (!m) return
    if (!m.poll || !Number.isInteger(option) || option < 0 || option >= m.poll.options.length) return res.status(400).json({ error: 'Нет такого варианта' })
    m.poll.votes[req.uid] = option
    changed(req, res)
  })
` + x)

put(U, '<ChatExtras key={chat.id} chatId={chat.id} />', () => '<ChatExtras key={chat.id} chatId={chat.id} group={chat.group} />')
put(U, 'setMessages(await api<Msg[]>(`/chats/${id}`))', () => 'setMessages(await api<Msg[]>(`/chats/${id}?hidden=${document.hidden ? 1 : 0}`))')
put(U, '  useEffect(() => { end.current?.scrollIntoView() }', x => `  useEffect(() => {
    const back = () => { if (!document.hidden) void load(active.current).catch(() => {}) }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [load])
${x}`)

if (problems.length) { console.log('Ничего не изменено:\n' + problems.join('\n')); process.exit(1) }
for (const [f, { raw, text }] of Object.entries(files)) { fs.writeFileSync(f + '.bak', raw); fs.writeFileSync(f, raw.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text) }
console.log('Готово.')
