// Offers a new version from GitHub Releases. Works only in the installed app
const { app, dialog, BrowserWindow } = require('electron')
const { autoUpdater } = require('electron-updater')

// Needed so that Windows shows notifications of the installed app
app.setAppUserModelId('com.vwb.studio')

autoUpdater.autoDownload = false
const win = () => BrowserWindow.getAllWindows()[0]
const ask = (message, yes) => dialog.showMessageBox(win(), { type: 'info', title: 'BINAR', message, buttons: [yes, 'Позже'], defaultId: 0, cancelId: 1 }).then(r => r.response === 0)

autoUpdater.on('update-available', async info => {
  if (await ask(`Вышла новая версия ${info.version}. Обновить приложение?`, 'Обновить')) autoUpdater.downloadUpdate().catch(() => {})
})
autoUpdater.on('download-progress', p => win()?.setProgressBar(p.percent / 100))
autoUpdater.on('update-downloaded', async () => {
  win()?.setProgressBar(-1)
  if (await ask('Обновление скачано. Перезапустить и установить?', 'Перезапустить')) autoUpdater.quitAndInstall()
})
autoUpdater.on('error', e => console.error('Обновление не удалось:', e.message))

app.whenReady().then(() => {
  if (app.isPackaged) setTimeout(() => autoUpdater.checkForUpdates().catch(() => {}), 5000)
})

// Red dot on the taskbar icon while there are unread messages: the page puts the count in its title
const { nativeImage } = require('electron')
const dot = () => {
  const size = 16, pixels = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (Math.hypot(x - 7.5, y - 7.5) <= 7) pixels.set([60, 60, 230, 255], (y * size + x) * 4)
  return nativeImage.createFromBitmap(pixels, { width: size, height: size })
}
app.on('browser-window-created', (_event, window) => {
  window.webContents.on('page-title-updated', (_e, title) => {
    const count = Number(title.match(/^\((\d+)\)/)?.[1] ?? 0)
    if (process.platform === 'win32') window.setOverlayIcon(count ? dot() : null, count ? `Непрочитанных: ${count}` : '')
    else app.setBadgeCount(count)
    if (count && !window.isFocused()) window.flashFrame(true)
  })
  window.on('focus', () => window.flashFrame(false))
})
