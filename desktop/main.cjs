// Desktop window for the platform: npm run desktop (the server must be running: npm run build && npm run server)
const { app, BrowserWindow, shell } = require('electron')
// Put the address of your server here before building the .exe
const url = process.env.VWB_URL || 'http://localhost:3001'
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1300, height: 850, autoHideMenuBar: true })
  win.webContents.setWindowOpenHandler(({ url: link }) => { if (/^https?:/.test(link)) shell.openExternal(link); return { action: 'deny' } })
  win.loadURL(url)
})
app.on('window-all-closed', () => app.quit())
