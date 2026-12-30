// BINAR for Windows: a window to the shared server
const { app, BrowserWindow, shell } = require('electron')

// Put the address of your server here, without a slash at the end
const SERVER_URL = 'https://ВАШ-АДРЕС.onrender.com'

const offline = `<!doctype html><meta charset="utf-8">
<body style="margin:0;height:100vh;display:grid;place-items:center;text-align:center;background:#0d0a19;color:#f4f2fa;font-family:system-ui">
<div><h2>Нет связи с сервером</h2><p>Проверьте интернет.</p>
<a href="${SERVER_URL}" style="color:#b39dff">Повторить</a></div></body>`

function createWindow() {
  const window = new BrowserWindow({ width: 1366, height: 850, minWidth: 900, minHeight: 600, backgroundColor: '#0d0a19', autoHideMenuBar: true, title: 'BINAR' })
  // Links to other sites open in the usual browser
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(SERVER_URL + '/') && url !== SERVER_URL) {
      event.preventDefault()
      if (/^https?:/.test(url)) shell.openExternal(url)
    }
  })
  window.webContents.on('did-fail-load', (_event, code, _text, _url, isMainFrame) => {
    if (isMainFrame && code !== -3) window.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(offline))
  })
  window.loadURL(SERVER_URL)
}

// Only one copy of the app at a time
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows()
    if (window) { if (window.isMinimized()) window.restore(); window.focus() }
  })
  require('./updater.cjs')
  app.whenReady().then(createWindow)
  app.on('window-all-closed', () => app.quit())
}