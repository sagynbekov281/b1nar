import { makeBlocks, mapProps, navAdd, effective, uid, L, type BD } from './engine/registry'
import type { Project, Page } from './engine/config'

const contact: BD = ['contact', { heading: 'Связаться с нами', subtitle: 'Оставьте заявку, мы ответим.', button: 'Отправить', email: 'info@example.kg', phone: '+996 700 000 000', address: 'Бишкек' }]
const hero = (title: string, subtitle: string): BD => ['hero', { title, subtitle, button: 'Связаться', buttonLink: '/contact', image: '', layout: 'center' }]
const list = (heading: string, names: string[]): BD => ['cards', { heading, subtitle: '', linkText: '', items: L(names.map(title => ({ title, text: 'Короткое описание.', price: '', image: '', link: '' }))) }]

const PAGES: [string, string, BD[]][] = [
  ['О нас', 'about-us', [hero('О нас', 'Кто мы и что делаем.'), ['features', { heading: 'Почему мы', items: L(['Опыт', 'Честная цена', 'Поддержка'].map(title => ({ title, text: '' }))) }]]],
  ['Услуги', 'services', [list('Наши услуги', ['Услуга 1', 'Услуга 2', 'Услуга 3'])]],
  ['Цены', 'prices', [['qrmenu', { heading: 'Цены и заявка', items: 'Услуга 1|500\nУслуга 2|900\nУслуга 3|1500', button: 'Оставить заявку' }]]],
  ['Контакты', 'contacts', [contact, ['map', { heading: 'Где мы', address: 'Бишкек', height: '320' }], ['hours', {}]]],
  ['Работы', 'works', [['works', {}]]],
  ['Запись', 'booking', [['booking', {}]]],
]

export default function PageTemplates({ p, page, commit, onDone }: { p: Project; page: Page; commit: (fn: (q: Project) => Project) => void; onDone: (id: string) => void }) {
  const add = (name: string, slug: string, body: BD[]) => {
    const id = uid()
    let path = '/' + slug
    while (p.pages.some(g => g.path === path)) path += '-2'
    commit(q => {
      const linked = mapProps(q, (type, props) => (type === 'navbar' ? { ...props, links: navAdd(props.links, name, path) } : props))
      // The menu and the footer of the open page go to the new one
      const copy = (type: string): BD[] => { const raw = page.blocks.find(b => b.type === type); if (!raw) return []; const b = effective(linked, linked.pages.flatMap(g => g.blocks).find(x => x.id === raw.id) ?? raw); return [[type, b.props, b.style, raw.ref]] }
      const [blocks, seq] = makeBlocks(linked, [...copy('navbar'), ...body, ...copy('footer')])
      return { ...linked, seq, pages: [...linked.pages, { id, name, path, lang: page.lang, title: '', description: '', blocks }] }
    })
    onDone(id)
  }
  return <div className="grid gap-1 mb-3"><span className="text-xs text-zinc-500">Готовая страница</span>
    <div className="grid grid-cols-2 gap-1">{PAGES.map(([name, slug, body]) => <button key={name} className="btn" onClick={() => add(name, slug, body)}>+ {name}</button>)}</div></div>
}
