import JSZip from 'jszip'
import { generateFiles } from './engine/generator'
import { defaultMobileBlocks, mobileApps, flutterFiles } from './mobile/apps'
import adminHtml from './supabase-admin.html?raw'
import shopJs from './supabase-shop.js?raw'
import type { Project } from './engine/config'

const REQUESTS = `
-- Forms of the website
create table requests (id bigint generated always as identity primary key, data jsonb not null check (length(data::text) < 5000), created_at timestamptz not null default now());
alter table requests enable row level security;
create policy "send request" on requests for insert with check (true);
create policy "admin requests" on requests for select using (is_admin());
-- Media library of the admin panel
create policy "admin lists photos" on storage.objects for select using (bucket_id = 'photos' and public.is_admin());
create policy "admin deletes photos" on storage.objects for delete using (bucket_id = 'photos' and public.is_admin());
`

// One folder, separate parts: frontend, backend, admin, mobile, supabase
export function fullFiles(p: Project): Record<string, string> {
  const app = mobileApps[0]
  const mobile = flutterFiles(app, { name: p.name, accent: p.theme.accent, bg: p.theme.bg, grid: true, blocks: defaultMobileBlocks, phone: '', email: '', address: '', url: '', key: '' })
  const site = structuredClone(p)
  site.pages[0].blocks.splice(-1, 0, { id: 'sharedcatalog1', type: 'data', style: {}, props: { heading: 'Каталог', table: 'products' } })
  const generated = generateFiles(site)
  const out: Record<string, string> = {}
  const all: Record<string, unknown> = (generated as { files?: Record<string, unknown> }).files ?? generated
  for (const [path, text] of Object.entries(all)) {
    if (typeof text !== 'string') continue
    if (!path.startsWith('server/')) out['frontend/' + path] = text
  }
  out['frontend/index.html'] = out['frontend/index.html']!.replace('<script defer src="/api/data.js"></script>', '').replace('<script defer src="/api/widgets.js"></script>', '').replace('</body>', '<script defer src="/config.js"></script>\n<script defer src="/shop.js"></script>\n</body>')
  out['frontend/public/shop.js'] = shopJs
  out['frontend/public/config.js'] = "window.SUPABASE = { url: 'https://YOUR_PROJECT.supabase.co', key: 'YOUR_ANON_KEY' }\n"
  out['admin/index.html'] = adminHtml
  out['admin/config.js'] = out['frontend/public/config.js']!
  for (const [path, text] of Object.entries(mobile)) {
    if (path.startsWith('supabase/')) out['backend/schema.sql'] = text + REQUESTS
    else out['mobile/' + path] = text
  }
  out['README.md'] = `# ${p.name}

frontend/  сайт
admin/     карточки товаров, фото, промокоды, заявки, ошибки
mobile/    приложение Flutter
backend/   база PostgreSQL (Supabase): таблицы и правила доступа

1. supabase.com: новый проект, SQL Editor, выполните backend/schema.sql.
2. Впишите URL и anon key в frontend/public/config.js, admin/config.js и mobile/lib/config.dart.
3. Зарегистрируйтесь в приложении, затем сделайте себя админом (команда внутри schema.sql).
4. Сайт: cd frontend && npm install && npm run dev
5. Админка: cd admin && npx serve .
6. Приложение: cd mobile, дальше по mobile/README.md.
`
  return out
}

export async function downloadFull(p: Project) {
  const zip = new JSZip(), root = zip.folder('project')!
  for (const [path, text] of Object.entries(fullFiles(p))) root.file(path, text)
  const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }))
  const a = document.createElement('a'); a.href = url; a.download = 'project-full.zip'; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
