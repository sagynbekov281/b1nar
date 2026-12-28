import { useEffect, useState } from 'react'
import { apiUrl } from './api'

const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('vwb_token') ?? ''}` })
type Toast = { nick: string; text: string }

// New chat messages while you are on another screen of the desktop app
export default function Notifier() {
  const [toast, setToast] = useState<Toast | null>(null)
  const open = () => { setToast(null); window.focus(); window.dispatchEvent(new Event('vwb-chat')) }

  useEffect(() => {
    if (!navigator.userAgent.includes('Electron')) return
    const stop = new AbortController()
    let timer = 0
    const listen = async () => {
      while (!stop.signal.aborted) {
        try {
          const me = await fetch(apiUrl('/social/me'), { headers: headers(), signal: stop.signal }).then(r => r.json())
          const r = await fetch(apiUrl('/social/events'), { headers: headers(), signal: stop.signal })
          if (r.ok && r.body && me.me) {
            const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
            let buffer = ''
            for (;;) {
              const { value, done } = await reader.read()
              if (done) break
              const parts = (buffer + value).split('\n\n'); buffer = parts.pop()!
              for (const part of parts.filter(x => x.startsWith('data: '))) {
                const e = JSON.parse(part.slice(6))
                // The open chat screen notifies by itself
                if (document.querySelector('.chat-platform')) continue
                const msg = e.type === 'message' && e.from !== me.me.id ? { nick: e.nick, text: e.text }
                  : e.type === 'request' ? { nick: e.from, text: 'Заявка в друзья' } : null
                if (!msg) continue
                setToast(msg); clearTimeout(timer); timer = window.setTimeout(() => setToast(null), 7000)
                if (window.Notification?.permission === 'granted') new Notification(msg.nick, { body: msg.text, icon: '/logo.png' }).onclick = open
              }
            }
          }
        } catch { /* offline or not signed in: try again */ }
        await new Promise(ok => setTimeout(ok, 5000))
      }
    }
    void listen()
    return () => { stop.abort(); clearTimeout(timer) }
  }, [])

  if (!toast) return null
  return <button onClick={open} className="panel border border-violet-500/50 rounded-xl shadow-2xl text-left p-3 w-72" style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 90 }}>
    <b className="block text-sm">{toast.nick}</b><span className="block text-xs text-zinc-400 truncate">{toast.text}</span>
  </button>
}
