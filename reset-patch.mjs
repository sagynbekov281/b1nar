// Connects server/reset.js to the server. Run inside the vwb folder: node reset-patch.mjs
import fs from 'node:fs'
const file = 'server/index.js', s = fs.readFileSync(file, 'utf8')
if (s.includes('registerReset')) { console.log('Уже подключено.'); process.exit(0) }
const found = s.match(/^.*await registerSocial\(app, auth\).*$/m)
if (!found) { console.log('Не найдена строка registerSocial, ничего не изменено.'); process.exit(1) }
fs.writeFileSync(file + '.bak', s)
fs.writeFileSync(file, "import { registerReset } from './reset.js'\n" + s.replace(found[0], () => found[0] + '\nregisterReset(app, store)'))
console.log('Готово: восстановление пароля подключено.')
