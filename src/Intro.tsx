import { useEffect, useState } from 'react'

const SPEED = 0.7
const SIZE = 'min(460px, 70vw)'
// The edges of the video fade out, so its background never shows as a rectangle
const FADE = 'radial-gradient(ellipse farthest-side at center, #000 62%, transparent 98%)'

export default function Intro() {
  const [show, setShow] = useState(() => sessionStorage.getItem('binar-intro') !== 'done')
  const [fade, setFade] = useState(false)
  const finish = () => {
    setFade(true)
    sessionStorage.setItem('binar-intro', 'done')
    window.setTimeout(() => setShow(false), 600)
  }
  useEffect(() => {
    if (!show) return
    const timer = window.setTimeout(finish, 9000)
    return () => clearTimeout(timer)
  }, [])
  if (!show) return null
  return (
    <div onClick={finish} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center', background: '#0d0a19', opacity: fade ? 0 : 1, transition: 'opacity .6s' }}>
      <video
        src="/intro.mp4" autoPlay muted playsInline
        onLoadedMetadata={e => { e.currentTarget.playbackRate = SPEED }}
        onEnded={() => window.setTimeout(finish, 700)}
        onError={finish}
        style={{ width: SIZE, aspectRatio: '16 / 9', maskImage: FADE, WebkitMaskImage: FADE }}
      />
    </div>
  )
}
