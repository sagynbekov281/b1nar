// Downloaded projects get separate folders and .env. Run inside the vwb folder: node structure-patch.mjs
import fs from 'node:fs'
function edit(file, mark, changes) {
  const raw = fs.readFileSync(file, 'utf8')
  if (raw.includes(mark)) return console.log(file + ': уже применено')
  let text = raw.replace(/\r\n/g, '\n')
  for (const [find, make] of changes) {
    if (!text.includes(find)) return console.log(file + ': не найдено «' + find + '», файл не изменён')
    text = text.replace(find, () => make(find))
  }
  fs.writeFileSync(file + '.bak', raw)
  fs.writeFileSync(file, raw.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text)
  console.log(file + ': готово')
}
edit('src/engine/generator.ts', 'restructure(', [
  ["return z.generateAsync({ type: 'blob' })", () => "return restructure(z, uniquePages(p)).then(o => o.generateAsync({ type: 'blob' }))"],
  ['import ', x => "import { restructure } from './structure'\n" + x],
])
edit('src/mobile/apps.ts', 'structureFlutter', [
  ['export function flutterFiles(', () => 'export const flutterFiles = (...args: Parameters<typeof rawFlutterFiles>) => structureFlutter(rawFlutterFiles(...args))\nfunction rawFlutterFiles('],
  ['import mainDart', x => "import { structureFlutter } from './structure'\n" + x],
])
