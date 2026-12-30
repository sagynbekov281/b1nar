import { useState } from 'react'
import { chatApi } from './chatApi'
import { previewSite } from './engine/preview'
import { ProjectSchema } from './engine/config'

type Found = { id: string; nick: string; at: number; text: string }
type Message = { id: string; nick: string; text: string; pinned?: boolean; reply?: { nick: string; text: string }; reactions?: Record<string, string[]>; seen?: number; file?: { name: string; data: string }; poll?: { options: string[]; votes: Record<string, number> } }
const fail = (e: unknown) => window.alert((e as Error).message)

// Under each message: the quote and the actions
export function MessageActions({ chatId, group, message, onReply }: { chatId: string; group: boolean; message: Message; onReply: () => void }) {
  const [chats, setChats] = useState<{ id: string; name: string }[] | null>(null), [site, setSite] = useState('')
  const forward = (to: string) => chatApi(`/chats/${to}`, { text: `↪ Переслано от ${message.nick}:\n${message.text}`, file: message.file }).then(() => setChats(null)).catch(fail)
  const show = async () => { try { setSite(previewSite(ProjectSchema.parse(JSON.parse(await (await fetch(message.file!.data)).text())))) } catch { window.alert('Не удалось открыть проект') } }
  const toTask = () => chatApi(`/chats/${chatId}/board`, { title: (message.text || 'Файл из чата').slice(0, 300) }).then(() => window.alert('Задача добавлена в «Сделать»')).catch(fail)
  return <>
    {message.file?.name.endsWith('.vwb.json') && message.file.data.startsWith('data:') && <button className="block text-left border border-violet-500/40 rounded-xl px-4 py-3 my-1 bg-violet-600/10" onClick={() => void show()}><b className="block text-sm">🖼 {message.file.name.replace('.vwb.json', '')}</b><span className="text-xs text-zinc-400">Нажмите, чтобы посмотреть макет</span></button>}
    {site && <div className="bg-zinc-950 flex flex-col" style={{ position: 'fixed', inset: 0, zIndex: 80 }}><button className="btn self-center m-2" onClick={() => setSite('')}>Закрыть макет</button><iframe title="Макет" sandbox="allow-scripts" srcDoc={site} className="flex-1 w-full bg-white" /></div>}
    {chats && <div className="platform-dialog-backdrop" onClick={() => setChats(null)}><div className="platform-dialog grid gap-2 text-sm text-zinc-100" style={{ maxHeight: '80vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}><b>Куда переслать?</b>{chats.map(c => <button key={c.id} className="btn text-left" onClick={() => void forward(c.id)}>{c.name}</button>)}{!chats.length && <p className="text-zinc-500">Других чатов нет.</p>}</div></div>}
    {message.reply && <div className="border-l-2 border-violet-500 pl-2 my-1 text-xs text-zinc-400 truncate"><b>{message.reply.nick}</b> {message.reply.text}</div>}
    {message.poll && <div className="grid gap-1 my-1 max-w-sm">{message.poll.options.map((option, i) => {
      const votes = Object.values(message.poll!.votes), count = votes.filter(v => v === i).length
      return <button key={i} className="relative overflow-hidden text-left border border-zinc-700 rounded-lg px-3 py-1.5 text-sm" onClick={() => chatApi(`/chats/${chatId}/vote/${message.id}`, { option: i }).catch(fail)}>
        <span className="absolute inset-y-0 left-0 bg-violet-600/30" style={{ width: votes.length ? `${(count / votes.length) * 100}%` : 0 }} /><span className="relative flex justify-between gap-3"><span>{option}</span><b>{count}</b></span></button> })}</div>}
    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
      {['👍', '✅', '❤️', '😂'].map(emoji => { const count = message.reactions?.[emoji]?.length ?? 0; return <button key={emoji} aria-label={'Реакция ' + emoji} className={count ? 'px-1.5 rounded-full bg-violet-600/30 text-zinc-100' : 'opacity-40 hover:opacity-100'} onClick={() => chatApi(`/chats/${chatId}/react/${message.id}`, { emoji }).catch(fail)}>{emoji}{count || ''}</button> })}
      {!!message.seen && <span className="text-sky-400">✓✓ Прочитано{group ? `: ${message.seen}` : ''}</span>}
      {message.pinned && <span className="text-amber-300">📌 закреплено</span>}
      <button className="hover:text-violet-300" onClick={onReply}>Ответить</button>
      <button className="hover:text-violet-300" onClick={() => chatApi(`/chats/${chatId}/pin/${message.id}`, {}).catch(fail)}>{message.pinned ? 'Открепить' : 'Закрепить'}</button>
      {group && <button className="hover:text-violet-300" onClick={() => void toTask()}>В задачи</button>}
      <button className="hover:text-violet-300" onClick={() => void chatApi<{ chats: { id: string; name: string }[] }>('/me').then(d => setChats(d.chats.filter(c => c.id !== chatId))).catch(fail)}>Переслать</button>
    </div>
  </>
}

// Header buttons: search in the chat and pinned messages
export default function ChatExtras({ chatId, group }: { chatId: string; group: boolean }) {
  const [poll, setPoll] = useState(false), [question, setQuestion] = useState(''), [options, setOptions] = useState('')
  const createPoll = () => chatApi(`/chats/${chatId}`, { text: question.trim(), poll: options.split('\n') }).then(() => { setPoll(false); setQuestion(''); setOptions('') }).catch(fail)
  const [mode, setMode] = useState<'' | 'search' | 'pins'>(''), [query, setQuery] = useState(''), [list, setList] = useState<Found[]>([])
  const load = (q: string) => chatApi<Found[]>(`/chats/${chatId}/search?q=${encodeURIComponent(q)}`).then(setList).catch(fail)
  const openPins = () => { setMode('pins'); setList([]); void chatApi<Found[]>(`/chats/${chatId}/search?pinned=1`).then(setList).catch(fail) }
  return <>
    <button className="chat-text-action" onClick={() => { setMode('search'); setQuery(''); setList([]) }}>🔍 Поиск</button>
    <button className="chat-text-action" onClick={openPins}>📌 Закреплённые</button>
    {group && <button className="chat-text-action" onClick={() => setPoll(true)}>📊 Опрос</button>}
    {poll && <div className="platform-dialog-backdrop font-normal" onClick={() => setPoll(false)}><div className="platform-dialog grid gap-2 text-sm text-zinc-100" onClick={e => e.stopPropagation()}>
      <b>Новый опрос</b><input className="input" autoFocus placeholder="Вопрос: какой дизайн берём?" value={question} onChange={e => setQuestion(e.target.value)} />
      <textarea className="input h-28" placeholder={'Варианты, каждый с новой строки\nТёмный\nСветлый'} value={options} onChange={e => setOptions(e.target.value)} />
      <button className="btn-primary" onClick={() => void createPoll()}>Создать</button></div></div>}
    {mode && <div className="platform-dialog-backdrop font-normal" onClick={() => setMode('')}>
      <div className="platform-dialog grid gap-2 text-sm text-zinc-100" style={{ maxHeight: '80vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between"><b>{mode === 'search' ? 'Поиск по переписке' : 'Закреплённые сообщения'}</b><button onClick={() => setMode('')}>×</button></div>
        {mode === 'search' && <input className="input" autoFocus placeholder="Что искать? (от 2 букв)" value={query} onChange={e => { setQuery(e.target.value); if (e.target.value.trim().length > 1) void load(e.target.value.trim()); else setList([]) }} />}
        {list.map(m => <div key={m.id} className="border border-zinc-800 rounded-lg p-2"><div className="text-xs text-zinc-500">{m.nick} · {new Date(m.at).toLocaleString('ru')}</div><div className="whitespace-pre-wrap break-words select-text">{m.text}</div></div>)}
        {!list.length && <p className="text-zinc-500">{mode === 'pins' ? 'Пока ничего не закреплено.' : 'Ничего не найдено.'}</p>}
      </div>
    </div>}
  </>
}
