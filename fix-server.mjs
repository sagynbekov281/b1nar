import fs from 'node:fs'

const file = 'server/index.js'
const source = fs.readFileSync(file, 'utf8')
fs.writeFileSync(file + '.broken', source)

const seen = new Set()
const lines = source.split(/\r?\n/).filter(line => {
  const found = line.match(/^\s*import\s*\{\s*(register\w+)\s*\}\s*from/) || line.match(/^\s*(?:await\s+)?(register\w+)\(app\b/)
  if (!found) return true
  const key = (line.trim().startsWith('import') ? 'import ' : 'call ') + found[1]
  if (seen.has(key)) { console.log('Удалён повтор: ' + line.trim()); return false }
  seen.add(key)
  return true
})
fs.writeFileSync(file, lines.join('\n'))

console.log('\nОставшиеся строки с registerReset:')
lines.forEach((line, i) => { if (line.includes('registerReset')) console.log(i + 1 + ': ' + line.trim()) })