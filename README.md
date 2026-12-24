# VWB Studio

## Run locally

```powershell
npm install
npm start
```

This starts the Vite website and the API server. The server stores projects and chat data in `server/data` by default. If MongoDB is configured in `.env`, it stores app data in MongoDB instead.

## Windows desktop installer

Build the installer from the project folder:

```powershell
npm run desktop:dist
```

The installer is written to `release/VWB-Studio-Setup-1.0.0.exe`. It starts a local API server automatically and stores projects, accounts, and chat data under `%APPDATA%\vwb-studio`. The server uses a stable local address so your sign-in stays available when you reopen the app. This data stays on that computer and is separate from the hosted website.

## Host the website with its backend

The website needs the Node.js API server to create accounts and save projects. A static host such as GitHub Pages cannot run this backend.

For a single Node.js host, build the frontend and run the server:

```powershell
npm ci
npm run build
npm run server
```

The server serves both `dist` and the `/api` endpoints. Configure `JWT_SECRET` to a stable private value and use either a persistent `VWB_DATA_DIR` or `MONGO_URL` so data survives restarts and redeployments. The server reads `.env` when started with `npm run server`.

If the frontend must stay on a separate static host, set `VITE_API_URL` to the backend's public origin when building the frontend, for example `https://api.example.com`. Set `CORS_ORIGIN` on the backend to the exact website origin, for example `https://username.github.io`. Separate hosts must use HTTPS.
