import QuietSettings from './QuietSettings'
import { useState } from 'react'
import { isLight, setLight } from './theme'
import ResetPassword from './ResetPassword'

const KEYS = [['Ctrl + K', 'Поиск проекта'], ['Ctrl + Z', 'Отменить в редакторе'], ['Ctrl + Shift + Z', 'Повторить'], ['Ctrl + D', 'Копия блока'], ['Ctrl + C / Ctrl + V', 'Копировать и вставить блок'], ['Delete', 'Удалить блок'], ['Esc', 'Снять выделение']]

export default function AccountSettings({ email }: { email: string | null }) {
  const [light, set] = useState(isLight)
  const [dialog, setDialog] = useState<'' | 'keys' | 'password'>('')
  const [notify, setNotify] = useState(() => window.Notification?.permission ?? 'denied')
  const row = (title: string, hint: string, action: React.ReactNode) => <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 py-3"><div><b className="block text-sm">{title}</b><span className="text-xs text-zinc-500">{hint}</span></div>{action}</div>
  return <section className="panel border rounded-lg p-6 max-w-2xl mx-auto mt-6 w-full">
    <h2 className="font-semibold mb-2">Настройки</h2>
    {row('Тема', light ? 'Сейчас светлая' : 'Сейчас тёмная', <button className="btn" onClick={() => { setLight(!light); set(!light) }}>{light ? 'Включить тёмную' : 'Включить светлую'}</button>)}
    {row('Уведомления о сообщениях', notify === 'granted' ? 'Включены' : notify === 'denied' ? 'Запрещены в настройках браузера' : 'Выключены', <button className="btn" disabled={notify !== 'default'} onClick={() => void window.Notification.requestPermission().then(setNotify)}>Включить</button>)}
    <QuietSettings />
    {row('Горячие клавиши', 'Список сочетаний', <button className="btn" onClick={() => setDialog('keys')}>Открыть</button>)}
    {row('Пароль', email ? 'Смена по коду из письма' : 'Сначала войдите в аккаунт', <button className="btn" disabled={!email} onClick={() => setDialog('password')}>Сменить</button>)}
    {row('Заставка BINAR', 'Показать ещё раз', <button className="btn" onClick={() => { sessionStorage.removeItem('binar-intro'); window.location.reload() }}>Показать</button>)}
    {dialog && <div className="platform-dialog-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDialog('') }}>
      <div className="platform-dialog" role="dialog" aria-modal="true">
        <div className="flex justify-between mb-4"><b>{dialog === 'keys' ? 'Горячие клавиши' : 'Смена пароля'}</b><button aria-label="Закрыть" onClick={() => setDialog('')}>×</button></div>
        {dialog === 'keys' ? KEYS.map(([k, v]) => <div key={k} className="flex justify-between py-1.5 text-sm"><kbd className="text-violet-300">{k}</kbd><span>{v}</span></div>)
          : <ResetPassword initialEmail={email ?? ''} onDone={() => setDialog('')} />}
      </div>
    </div>}
  </section>
}
