import JSZip from 'jszip'

// Sorts an exported site into frontend/, backend/ and admin/
const BACK_DEPS = ['express', 'better-sqlite3', 'pg', 'stripe', 'nodemailer']
const DROP = /^(Dockerfile|\.dockerignore|docker-compose\.yml|render\.yaml|server\/.*\.test\.js)$/

function pageName(path: string) {
  const name = path.split(/[^a-zA-Z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('')
  return (/^\d/.test(name) ? 'P' + name : name || 'Home') + 'Page'
}

export async function restructure(source: JSZip, pages: { path: string }[]) {
  const out = new JSZip()
  const files = Object.values(source.files).filter(f => !f.dir)
  const hasServer = files.some(f => f.name.startsWith('server/'))
  // Page.tsx, Page2.tsx… get the names of their addresses
  const names = new Map<string, string>()
  pages.forEach((g, i) => {
    let name = g.path === '/' ? 'HomePage' : pageName(g.path)
    while ([...names.values()].includes(name)) name += '2'
    names.set(i ? `Page${i + 1}` : 'Page', name)
  })
  const rename = (text: string) => text.replace(/\bPage(\d*)\b(?=['"]?[\s,;)/>}.=]|['"])/g, m => names.get(m) ?? m)
  let rootPackage = ''

  for (const file of files) {
    let path = file.name
    if (DROP.test(path)) continue
    if (path.startsWith('server/')) path = path.endsWith('.html') ? 'admin/' + path.slice(7) : 'backend/' + path.slice(7)
    else if (path === '.env.example') path = hasServer ? 'backend/.env.example' : 'frontend/.env.example'
    else path = 'frontend/' + path
    if (!/\.(tsx?|jsx?|mjs|json|html|css|md|txt|svg|example)$/.test(path)) { out.file(path, await file.async('uint8array')); continue }
    let text = await file.async('string')
    if (file.name === 'package.json') rootPackage = text
    if (/^src\/.*\.tsx?$/.test(file.name)) {
      text = rename(text)
      path = path.replace(/pages\/(Page\d*)\.tsx$/, (_, n) => `pages/${names.get(n) ?? n}.tsx`)
    }
    if (path === 'backend/app.js' || path === 'backend/extras.js' || path === 'backend/auth.js') text = text.replace(/path\.join\(here, '([\w-]+\.html)'\)/g, "path.join(here, '..', 'admin', '$1')")
    if (path === 'backend/index.js') text = text.replace('createApp()', "createApp({ dist: '../frontend/dist' })")
    if (path === 'frontend/vite.config.ts' && hasServer) {
      text = "import { loadEnv } from 'vite'\nconst backend = loadEnv('development', '.', '').BACKEND_URL || 'http://localhost:3000'\n" + (text.includes("'http://localhost:3000' }")
        ? text.replace("'/api': 'http://localhost:3000'", "'/api': backend")
        : text.replace('plugins: [react()],', "plugins: [react()],\n  server: { proxy: { '/api': backend } },"))
    }
    out.file(path, text)
  }

  if (hasServer) {
    const pkg = JSON.parse(rootPackage || '{}')
    const all = { ...pkg.devDependencies, ...pkg.dependencies, ...pkg.optionalDependencies } as Record<string, string>
    const deps = Object.fromEntries(BACK_DEPS.filter(d => all[d]).map(d => [d, all[d]]))
    out.file('backend/package.json', JSON.stringify({ name: 'backend', private: true, type: 'module', scripts: { start: 'node index.js', dev: 'node --watch index.js' }, dependencies: { express: '^4.19.2', ...deps } }, null, 2))
    const example = await out.file('backend/.env.example')?.async('string')
    if (example) out.file('backend/.env', example)
    out.file('backend/.gitignore', 'node_modules\n.env\ndata\n*.db\nstats.json\n')
    out.file('frontend/.env', '# Address of the backend while you develop\nBACKEND_URL=http://localhost:3000\n')
    out.file('frontend/.env.example', 'BACKEND_URL=http://localhost:3000\n')
  }
  out.file('package.json', JSON.stringify({ name: 'project', private: true, scripts: {
    setup: `cd frontend && npm install${hasServer ? ' && cd ../backend && npm install' : ''}`,
    build: 'cd frontend && npm run build',
    ...(hasServer ? { start: 'cd backend && npm start', backend: 'cd backend && npm run dev' } : {}),
    dev: 'cd frontend && npm run dev',
  } }, null, 2))
  out.file('README.md', `# Проект

frontend/   сайт: страницы в src/pages, части страниц в src/components
${hasServer ? 'backend/    сервер и база, настройки в backend/.env\nadmin/      страницы админки: /admin, /manage, /account, /kitchen\n' : ''}
## Запуск
1. npm run setup
${hasServer ? '2. Впишите значения в backend/.env (как минимум ADMIN_PASSWORD).\n3. npm run build\n4. npm start  — сайт и админка на http://localhost:3000\n\nДля разработки: npm run backend и во втором окне npm run dev.' : '2. npm run dev'}

Файлы .env не загружайте в GitHub.
`)
  return out
}
