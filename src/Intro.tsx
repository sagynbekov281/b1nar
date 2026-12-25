import { useEffect, useState } from 'react'

// BINAR opening animation: once per visit, a click skips it
export default function Intro() {
  const [show, setShow] = useState(() => sessionStorage.getItem('binar-intro') !== 'done' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [fade, setFade] = useState(false)
  const finish = () => { setFade(true); sessionStorage.setItem('binar-intro', 'done'); window.setTimeout(() => setShow(false), 500) }
  // Never leaves the screen covered, even if the video does not load
  useEffect(() => {
    if (!show) return
    const timer = window.setTimeout(finish, 6000)
    return () => clearTimeout(timer)
  }, [])
  if (!show) return null
  return <div onClick={finish} style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#0c0a17', opacity: fade ? 0 : 1, transition: 'opacity .5s' }}>
    <video src="/intro.mp4" autoPlay muted playsInline onEnded={() => window.setTimeout(finish, 300)} onError={finish} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
  </div>
}
