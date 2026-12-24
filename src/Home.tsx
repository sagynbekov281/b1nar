import { useState } from 'react'

export default function Home() {
  const [show, setShow] = useState(() => sessionStorage.getItem('vwb-home') !== 'off')
  const go = (value: boolean) => { setShow(value); sessionStorage.setItem('vwb-home', value ? 'on' : 'off') }
  if (!show) return <button className="btn fixed bottom-4 left-4 z-30" onClick={() => go(true)}>Главная</button>
  const card = 'panel border border-zinc-800 rounded-2xl p-10 text-left hover:border-violet-500 grid gap-2'
  return <div className="fixed inset-0 z-[45] bg-zinc-950 grid place-items-center p-6 overflow-auto">
    <div className="w-full max-w-2xl grid gap-6">
      <h1 className="text-2xl font-semibold text-center">Конструктор сайтов</h1>
      <div className="grid sm:grid-cols-2 gap-4">
        <button className={card} onClick={() => window.dispatchEvent(new Event('vwb-chat'))}><span className="text-4xl">💬</span><b className="text-xl">Чаты</b><span className="text-sm text-zinc-500">Друзья, группы, файлы и музыка</span></button>
        <button className={card} onClick={() => go(false)}><span className="text-4xl">🗂️</span><b className="text-xl">Проекты</b><span className="text-sm text-zinc-500">Сайты и мобильные приложения</span></button>
      </div>
    </div>
  </div>
}
