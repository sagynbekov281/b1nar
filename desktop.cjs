const { app, BrowserWindow, dialog, shell } = require('electron')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

let win
let server

if (app.requestSingleInstanceLock()) {
  app.setName('vwb-studio')
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(openApp).catch(error => {
    dialog.showErrorBox('VWB Studio не запустился', error.message)
    app.quit()
  })
} else {
  app.quit()
}

async function openApp() {
  let url = process.env.VWB_URL
  if (!url) {
    const dataDir = path.join(app.getPath('userData'), 'data')
    fs.mkdirSync(dataDir, { recursive: true })
    process.env.NODE_ENV = 'production'
    process.env.STORAGE = 'file'
    process.env.VWB_DATA_DIR = dataDir
    process.env.VWB_HOST = '127.0.0.1'
    process.env.PORT = process.env.VWB_PORT || '38171'
    process.env.JWT_SECRET = getSecret(path.join(app.getPath('userData'), 'jwt-secret'))

    const { server: localServer } = await import('./server/index.js')
    server = localServer
    if (!server.listening) await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Локальный сервер не получил сетевой адрес.')
    url = `http://127.0.0.1:${address.port}`
  }

  win = new BrowserWindow({ width: 1300, height: 850, minWidth: 860, minHeight: 600, autoHideMenuBar: true, show: false })
  win.webContents.setWindowOpenHandler(({ url: link }) => {
    if (/^https?:/.test(link)) shell.openExternal(link)
    return { action: 'deny' }
  })
  win.once('ready-to-show', () => win.show())
  await win.loadURL(url)
}

function getSecret(file) {
  try { return fs.readFileSync(file, 'utf8') }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    const secret = crypto.randomBytes(48).toString('hex')
    fs.writeFileSync(file, secret, { flag: 'wx' })
    return secret
  }
}

app.on('before-quit', () => {
  if (server?.listening) server.close()
})
app.on('window-all-closed', () => app.quit())
