// Catalog, forms and error log: everything goes to the shared Supabase (PostgreSQL) base
const api = (path, options = {}) => { const { url, key } = window.SUPABASE; return fetch(url + '/rest/v1/' + path, { ...options, headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' } }) }
async function fill(box) {
  box.dataset.done = '1'
  const r = await api('items?select=*&order=id').catch(() => null)
  if (!r || !r.ok) { box.textContent = 'Каталог пока не подключён.'; return }
  box.replaceChildren(...(await r.json()).map(item => {
    const card = document.createElement('article'), img = document.createElement('img'), text = document.createElement('p')
    img.src = item.image; img.alt = ''; img.style.cssText = 'width:100%;height:180px;object-fit:cover'
    text.textContent = item.title + ' · ' + item.price + ' сом' + (item.stock === 0 ? ' · нет в наличии' : '')
    card.append(img, text)
    return card
  }))
}
const run = () => document.querySelectorAll('[data-table]:not([data-done])').forEach(fill)
new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true })
run()
// Takes over every site form before the page's own handler
window.addEventListener('submit', async e => {
  e.preventDefault(); e.stopImmediatePropagation()
  const form = e.target, data = Object.fromEntries(new FormData(form))
  if (data._gotcha) return
  delete data._gotcha
  if (data.table === '') data.table = new URLSearchParams(location.search).get('table') || ''
  const r = await api('requests', { method: 'POST', body: JSON.stringify({ data }) }).catch(() => null)
  const note = document.createElement('p'); note.textContent = r && r.ok ? 'Спасибо! Заявка отправлена.' : 'Не отправлено, попробуйте ещё раз.'
  form.querySelector('[data-note]')?.remove(); note.dataset.note = '1'; form.append(note)
  if (r && r.ok) form.reset()
}, true)
let reported = 0
window.addEventListener('error', e => { if (reported++ < 5) api('errors', { method: 'POST', body: JSON.stringify({ source: 'сайт', message: String(e.message).slice(0, 500) }) }).catch(() => {}) })
