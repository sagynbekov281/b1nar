<<<<<<< HEAD

=======
  # VWB Studio

## Windows desktop installer

Build the Windows installer from the project folder:

```powershell
npm install
npm run desktop:dist
```

The installer is written to `release/VWB-Studio-Setup-1.0.0.exe`. Install it on a Windows PC and launch **VWB Studio** from the Start menu or desktop shortcut. The desktop app starts its own local server; MongoDB and a separate server process are not required.

Projects, accounts, and chat data created in the desktop app stay on that computer under `%APPDATA%\vwb-studio`. They are separate from data in a web-hosted version of the platform.

For local development, run `npm run desktop` after `npm install`. This builds the web UI and opens it in an Electron window using the local server.
>>>>>>> 606f15c (add flut)
