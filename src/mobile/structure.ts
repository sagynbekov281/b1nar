// Splits the Flutter project into folders and moves the settings into .env
const SCREENS: Record<string, string> = { Shell: 'app', App: 'app', Catalog: 'screens/home_screen', ProductCatalog: 'screens/catalog_screen', Details: 'screens/details_screen', ContactsPage: 'screens/contacts_screen', CartPage: 'screens/cart_screen', Profile: 'screens/profile_screen' }
const snake = (s: string) => s.replace(/^_/, '').replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()

export function structureFlutter(files: Record<string, string>): Record<string, string> {
  const out = { ...files }
  const main = files['lib/main.dart'], config = files['lib/config.dart']
  if (!main || !config) return out

  const value = (name: string) => config.match(new RegExp(`const ${name} = '((?:[^'\\\\]|\\\\.)*)';`))?.[1].replace(/\\(.)/g, '$1') ?? ''
  const url = value('supabaseUrl'), key = value('supabaseKey')
  out['lib/config.dart'] = config
    .replace(/const supabaseUrl = .*;/, "const supabaseUrl = String.fromEnvironment('SUPABASE_URL', defaultValue: 'https://YOUR_PROJECT.supabase.co');")
    .replace(/const supabaseKey = .*;/, "const supabaseKey = String.fromEnvironment('SUPABASE_ANON_KEY', defaultValue: 'YOUR_ANON_KEY');")
  out['.env'] = `SUPABASE_URL=${url}\nSUPABASE_ANON_KEY=${key}\n`
  out['.env.example'] = 'SUPABASE_URL=https://YOUR_PROJECT.supabase.co\nSUPABASE_ANON_KEY=YOUR_ANON_KEY\n'
  out['.gitignore'] = '.env\nbuild/\n.dart_tool/\n'

  const start = main.search(/^typedef |^class /m), main0 = main.search(/^Future<void> main\(\)/m)
  if (main0 < 0) return out
  // Top-level pieces: every class starts a new one; a State class stays with its widget
  const groups = new Map<string, string[]>()
  const add = (file: string, code: string) => groups.set(file, [...(groups.get(file) ?? []), code.trim()])
  let entry = ''
  for (const piece of main.slice(start).split(/^(?=class |Future<void> main\(\)|void toast|Widget photo)/m)) {
    if (piece.startsWith('Future<void> main()')) { entry = piece.trim(); continue }
    const name = piece.match(/^class _?(\w+?)(?:State)?\b/)?.[1]
    if (!name) add('core', piece)
    else add(SCREENS[name] ?? 'widgets/' + snake(name), piece)
  }
  const paths = [...groups.keys()]
  for (const [file, code] of groups) out[`lib/${file}.dart`] = `import '${file.includes('/') ? '../' : ''}binar.dart';\n\n${code.join('\n\n')}\n`
  out['lib/binar.dart'] = ["export 'package:flutter/material.dart';", "export 'package:image_picker/image_picker.dart';", "export 'package:supabase_flutter/supabase_flutter.dart';", "export 'config.dart';", ...paths.map(p => `export '${p}.dart';`)].join('\n') + '\n'
  out['lib/main.dart'] = `import 'binar.dart';\n\n${entry}\n`
  if (out['README.md']) out['README.md'] += `
## Настройки через .env
Впишите SUPABASE_URL и SUPABASE_ANON_KEY в файл .env и запускайте так:

    flutter run --dart-define-from-file=.env
    flutter build apk --dart-define-from-file=.env

Ключ service_role в .env приложения не вписывайте: он окажется внутри APK.
Папки: lib/screens — экраны, lib/core.dart — общий код, lib/app.dart — тема и нижнее меню.
`
  return out
}
