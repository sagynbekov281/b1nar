// In the desktop app the system alert/confirm windows leave inputs unable to take text (an Electron bug on Windows)
const toast = (message: unknown) => {
  const box = document.createElement('div')
  box.textContent = String(message)
  box.setAttribute('role', 'alert')
  box.style.cssText = 'position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:200;max-width:min(480px,90vw);padding:12px 18px;border-radius:12px;background:#2a2241;color:#f4f2fa;border:1px solid #8b6ce8;box-shadow:0 12px 40px #0008;font:14px system-ui;cursor:pointer'
  box.onclick = () => box.remove()
  document.body.append(box)
  setTimeout(() => box.remove(), 5000)
}

if (navigator.userAgent.includes('Electron')) {
  window.alert = toast
  const ask = window.confirm.bind(window)
  window.confirm = message => {
    const answer = ask(message)
    // updater.cjs sees this title and gives the focus back to the window
    const title = document.title
    document.title = '__refocus'
    setTimeout(() => { document.title = title }, 100)
    return answer
  }
}
