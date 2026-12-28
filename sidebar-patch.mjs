// Side panel: only icons, opens on hover. Run inside the vwb folder: node sidebar-patch.mjs
import fs from 'node:fs'
const file = 'src/index.css'
if (fs.readFileSync(file, 'utf8').includes('/* binar-rail */')) { console.log('Уже применено.'); process.exit(0) }
fs.appendFileSync(file, `
/* binar-rail */
@media (min-width: 761px) {
  .workspace-shell { grid-template-columns: 68px minmax(0, 1fr); }
  .workspace-sidebar { width: 68px; z-index: 40; overflow: hidden; transition: width .18s ease, box-shadow .18s ease; }
  .workspace-sidebar:hover, .workspace-sidebar:focus-within { width: 250px; box-shadow: 18px 0 40px #0007; }
  .workspace-brand { padding-inline: 0; }
  .workspace-brand > img { flex: 0 0 auto; }
  .workspace-nav-item, .workspace-recent-item, .workspace-account { overflow: hidden; white-space: nowrap; }
  .workspace-nav-item > svg { flex: 0 0 auto; }
  .workspace-account > span:first-child { flex: 0 0 auto; }
  .workspace-sidebar .workspace-brand > span, .workspace-sidebar .workspace-nav-label, .workspace-sidebar nav > p,
  .workspace-sidebar .workspace-recent-item > span:last-child, .workspace-sidebar .workspace-account > span:not(:first-child) { opacity: 0; white-space: nowrap; transition: opacity .12s; }
  .workspace-sidebar:hover span, .workspace-sidebar:hover p, .workspace-sidebar:hover .workspace-nav-label,
  .workspace-sidebar:focus-within span, .workspace-sidebar:focus-within p, .workspace-sidebar:focus-within .workspace-nav-label { opacity: 1 !important; }
  .workspace-recent-item, .workspace-account { padding-inline: 8px; }
}
`)
console.log('Готово: боковая панель обновлена.')
