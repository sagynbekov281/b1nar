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
