
// updater.cjs — BINAR automatic updates

const { app, dialog, BrowserWindow } = require('electron')
const { autoUpdater } = require('electron-updater')

app.setAppUserModelId('com.vwb.studio')

autoUpdater.autoDownload = false
autoUpdater.autoInstallOnAppQuit = true
autoUpdater.allowPrerelease = false

let updateAvailable = false
let downloadStarted = false

function getWindow() {
  return BrowserWindow.getAllWindows()[0] || null
}

async function ask(message, yes) {
  const options = {
    type: 'info',
    title: 'BINAR',
    message,
    buttons: [yes, 'Позже'],
    defaultId: 0,
    cancelId: 1
  }

  const window = getWindow()
  const result = window
    ? await dialog.showMessageBox(window, options)
    : await dialog.showMessageBox(options)

  return result.response === 0
}

async function checkUpdates() {
  if (!app.isPackaged || downloadStarted) return

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    console.error('BINAR update check failed:', error)
  }
}

autoUpdater.on('update-available', async info => {
  if (updateAvailable || downloadStarted) return

  updateAvailable = true

  const accepted = await ask(
    `Доступна новая версия BINAR ${info.version}.\nХотите скачать обновление?`,
    'Обновить'
  )

  if (!accepted) {
    updateAvailable = false
    return
  }

  downloadStarted = true

  try {
    await autoUpdater.downloadUpdate()
  } catch (error) {
    downloadStarted = false
    updateAvailable = false

    console.error('BINAR update download failed:', error)

    const window = getWindow()
    const options = {
      type: 'error',
      title: 'BINAR',
      message: 'Не удалось скачать обновление. Попробуйте позже.'
    }

    if (window) {
      await dialog.showMessageBox(window, options)
    } else {
      await dialog.showMessageBox(options)
    }
  }
})

autoUpdater.on('update-not-available', () => {
  console.log('BINAR is up to date.')
})

autoUpdater.on('download-progress', progress => {
  const window = getWindow()
  window?.setProgressBar(progress.percent / 100)
})

autoUpdater.on('update-downloaded', async info => {
  const window = getWindow()
  window?.setProgressBar(-1)

  const accepted = await ask(
    `BINAR ${info.version} скачан.\nПерезапустить приложение и установить обновление?`,
    'Перезапустить'
  )

  if (accepted) {
    autoUpdater.quitAndInstall(false, true)
  } else {
    downloadStarted = false
    updateAvailable = false
  }
})

autoUpdater.on('error', error => {
  console.error('BINAR updater error:', error)
})

app.whenReady().then(() => {
  if (!app.isPackaged) return

  // Первая проверка после запуска.
  setTimeout(checkUpdates, 7000)

  // Повторная проверка каждые 30 минут.
  setInterval(checkUpdates, 30 * 60 * 1000)
})
