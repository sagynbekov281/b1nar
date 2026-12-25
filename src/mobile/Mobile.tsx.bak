import { useState, type CSSProperties, type ReactNode } from 'react'
import JSZip from 'jszip'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, pointerWithin, type CollisionDetection, type DragEndEvent, useSensor, useSensors } from '@dnd-kit/core'
import { rectSortingStrategy, SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { designStyles } from '../engine/styles'
import { defaultMobileBlocks, mobileApps, mobileBlockOptions, flutterFiles, itemImage, type MobileApp, type MobileBlock } from './apps'

type ScreenId = 'home' | 'catalog' | 'cart' | 'contacts' | 'profile'
type PreviewCartItem = { id: string; name: string; price: number; category: string; count: number }
const screens: { id: ScreenId; name: string; icon: string }[] = [
  { id: 'home', name: 'Главная', icon: '⌂' },
  { id: 'catalog', name: 'Каталог', icon: '▦' },
  { id: 'cart', name: 'Корзина', icon: '▣' },
  { id: 'contacts', name: 'Контакты', icon: '⌖' },
  { id: 'profile', name: 'Профиль', icon: '◉' },
]

function SortableBlock({ id, label, borderColor, index, count, onMove, onRemove, children }: {
  id: string; label: string; borderColor: string; index: number; count: number
  onMove: (from: number, to: number) => void; onRemove: () => void; children: ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition, borderColor, opacity: isDragging ? 0.45 : undefined }
  return <section ref={setNodeRef} style={style} className="flutter-device-block">
    <div className="flutter-device-block-tools">
      <button type="button" className="flutter-device-block-handle" aria-label={`Перетащить блок ${label}`} {...attributes} {...listeners}>⠿ {label}</button>
      <div>
        <button aria-label={`Поднять блок ${label}`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>↑</button>
        <button aria-label={`Опустить блок ${label}`} disabled={index === count - 1} onClick={() => onMove(index, index + 1)}>↓</button>
        <button aria-label={`Удалить блок ${label}`} onClick={onRemove}>×</button>
      </div>
    </div>
    {children}
  </section>
}

function SortableProduct({ id, name, price, category, image, accent, onAdd }: {
  id: string; name: string; price: number; category: string; image: string; accent: string; onAdd: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition, borderColor: accent + '55', opacity: isDragging ? 0.45 : undefined }
  return <div ref={setNodeRef} style={style} className="flutter-preview-product">
    <button type="button" className="flutter-preview-product-grip" aria-label={`Перетащить товар ${name}`} {...attributes} {...listeners}>⠿</button>
    <img draggable={false} src={image} alt="" />
    <div><b>{name}</b><small>{category}</small><strong style={{ color: accent }}>{price} сом</strong><button type="button" className="flutter-preview-add-cart" onClick={onAdd}>+ В корзину</button></div>
  </div>
}

export default function Mobile({ onClose, initialName }: { onClose: () => void; initialName: string }) {
  const [app, setApp] = useState(mobileApps[0])
  const [blocks, setBlocks] = useState(defaultMobileBlocks)
  const [group, setGroup] = useState('Все')
  const [style, setStyle] = useState(designStyles[1])
  const [name, setName] = useState(initialName)
  const [grid, setGrid] = useState(true)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [previewScreen, setPreviewScreen] = useState<ScreenId>('home')
  const [previewCart, setPreviewCart] = useState<PreviewCartItem[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('Все')
  const [url, setUrl] = useState(''), [key, setKey] = useState('')
  const title = name.trim() || app.name
  const t = style.theme
  const chip = (on: boolean) => on ? 'btn-primary' : 'btn'
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const blockIds = blocks.map(block => `block:${block.id}`)
  const collisionDetection: CollisionDetection = args => {
    const prefix = `${String(args.active.id).split(':')[0]}:`
    const filtered = { ...args, droppableContainers: args.droppableContainers.filter(container => String(container.id).startsWith(prefix)) }
    const collisions = pointerWithin(filtered)
    return collisions.length ? collisions : closestCenter(filtered)
  }
  const reorderItems = (from: number, to: number) => {
    if (from === to || to < 0 || to >= app.items.length) return
    setApp({ ...app, items: arrayMove(app.items, from, to) })
  }
  const reorderBlocks = (from: number, to: number) => {
    if (from === to || to < 0 || to >= blocks.length) return
    setBlocks(arrayMove(blocks, from, to))
  }
  const visibleItems = app.items.map((item, index) => ({ item, index })).filter(({ item }) =>
    (category === 'Все' || item[2] === category) && item[0].toLowerCase().includes(search.trim().toLowerCase()))
  const addToCart = (item: MobileApp['items'][number]) => setPreviewCart(current => {
    const id = `${item[0]}|${item[1]}|${item[2]}`
    const found = current.find(line => line.id === id)
    return found
      ? current.map(line => line.id === id ? { ...line, count: line.count + 1 } : line)
      : [...current, { id, name: item[0], price: item[1], category: item[2], count: 1 }]
  })
  const changeCartCount = (id: string, delta: number) => setPreviewCart(current =>
    current.flatMap(line => line.id !== id ? [line] : line.count + delta <= 0 ? [] : [{ ...line, count: line.count + delta }])
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const source = String(active.id), target = String(over.id)
    if (source.startsWith('block:') && target.startsWith('block:')) {
      const from = blocks.findIndex(block => `block:${block.id}` === source)
      const to = blocks.findIndex(block => `block:${block.id}` === target)
      if (from >= 0 && to >= 0) setBlocks(current => arrayMove(current, from, to))
    } else if (source.startsWith('product:') && target.startsWith('product:')) {
      const from = Number(source.slice('product:'.length)), to = Number(target.slice('product:'.length))
      if (Number.isInteger(from) && Number.isInteger(to)) setApp(current => ({ ...current, items: arrayMove(current.items, from, to) }))
    }
  }
  const addBlock = (type: MobileBlock['type']) => {
    if (blocks.some(block => block.type === type)) return
    setBlocks([...blocks, { id: type, type }])
  }
  const updateItem = (index: number, field: 0 | 1 | 2, value: string | number) => {
    const items: MobileApp['items'] = app.items.map((item, i) => {
      if (i !== index) return item
      const updated: MobileApp['items'][number] = [...item]
      if (field === 0) updated[0] = String(value)
      else if (field === 1) updated[1] = Number(value)
      else updated[2] = String(value)
      return updated
    })
    setApp({ ...app, items })
  }
  const addItem = () => {
    const item: MobileApp['items'][number] = ['Новый товар', 0, 'Новые']
    setApp({ ...app, items: [...app.items, item] })
  }
  const renderBlock = (block: MobileBlock) => {
    switch (block.type) {
      case 'hero':
        return <div className="flutter-preview-hero" style={{ background: `linear-gradient(135deg,${t.accent},${t.accent}88)` }}><small>ДОБРО ПОЖАЛОВАТЬ</small><b>{title}</b><p>Выберите то, что вам нужно</p><button type="button" onClick={() => setPreviewScreen('catalog')}>{app.action} →</button></div>
      case 'search':
        return <div className="flutter-preview-search"><span>⌕</span><input aria-label="Поиск товаров" placeholder="Поиск в приложении…" value={search} onChange={event => setSearch(event.target.value)} /></div>
      case 'categories':
        return <div className="flutter-preview-categories">{['Все', ...new Set(app.items.map(item => item[2]))].map(value => <button type="button" key={value} className={category === value ? 'flutter-preview-category-active' : ''} onClick={() => setCategory(value)}>{value}</button>)}</div>
      case 'catalog':
        return <SortableContext items={visibleItems.map(({ index }) => `product:${index}`)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}><div className={`flutter-preview-products ${grid ? 'flutter-preview-products-grid' : ''}`}>{visibleItems.map(({ item: [itemName, price, itemCategory], index }) => <SortableProduct key={`${app.id}-${index}`} id={`product:${index}`} name={itemName} price={price} category={itemCategory} image={itemImage(app, index)} accent={t.accent} onAdd={() => addToCart([itemName, price, itemCategory])} />)}</div>{visibleItems.length === 0 && <p className="flutter-device-empty">Ничего не найдено</p>}</SortableContext>
      case 'promo':
        return <div className="flutter-preview-promo" style={{ borderColor: t.accent + '66' }}><small>СПЕЦИАЛЬНО ДЛЯ ВАС</small><b>Выгодное предложение</b><span>Сделайте первый заказ сегодня</span></div>
      case 'contacts':
        return <div className="flutter-preview-contacts" style={{ borderColor: t.accent + '55' }}><b>Связаться с нами</b><span>{phone.trim() || app.note}</span><button type="button" onClick={() => setPreviewScreen('contacts')}>Контакты →</button></div>
    }
  }
  const renderScreen = () => {
    if (previewScreen === 'home') {
      return <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragEnd={onDragEnd}>
        <div className="flutter-device-content">
          <SortableContext items={blockIds} strategy={verticalListSortingStrategy}>
            {blocks.map((block, index) => {
              const option = mobileBlockOptions.find(item => item.id === block.type)!
              return <SortableBlock key={block.id} id={`block:${block.id}`} label={option.name} borderColor={t.accent + '66'} index={index} count={blocks.length} onMove={reorderBlocks} onRemove={() => setBlocks(current => current.filter(item => item.id !== block.id))}>{renderBlock(block)}</SortableBlock>
            })}
          </SortableContext>
          {blocks.length === 0 && <p className="flutter-device-empty">Добавьте блок слева, чтобы собрать экран приложения.</p>}
        </div>
      </DndContext>
    }
    if (previewScreen === 'catalog') return <div className="flutter-device-content">
      <div className="flutter-preview-screen-heading"><b>Каталог товаров</b><span>{visibleItems.length} товаров</span></div>
      <div className="flutter-preview-search"><span>⌕</span><input aria-label="Поиск в каталоге" placeholder="Поиск товаров…" value={search} onChange={event => setSearch(event.target.value)} /></div>
      <div className="flutter-preview-categories">{['Все', ...new Set(app.items.map(item => item[2]))].map(value => <button type="button" key={value} className={category === value ? 'flutter-preview-category-active' : ''} onClick={() => setCategory(value)}>{value}</button>)}</div>
      <div className={`flutter-preview-products ${grid ? 'flutter-preview-products-grid' : ''}`}>{visibleItems.map(({ item: [itemName, price, itemCategory], index }) => <article className="flutter-preview-product" key={`${app.id}-catalog-${index}`}><img src={itemImage(app, index)} alt="" /><div><b>{itemName}</b><small>{itemCategory}</small><strong style={{ color: t.accent }}>{price} сом</strong><button type="button" className="flutter-preview-add-cart" onClick={() => addToCart([itemName, price, itemCategory])}>+ В корзину</button></div></article>)}</div>
    </div>
    if (previewScreen === 'cart') return <div className="flutter-device-content">
      <div className="flutter-preview-screen-heading"><b>{app.cart}</b><span>{previewCart.reduce((sum, line) => sum + line.count, 0)} поз.</span></div>
      {previewCart.length === 0 ? <div className="flutter-preview-empty"><span>▣</span><b>Корзина пока пуста</b><small>Добавьте товары из каталога</small><button type="button" onClick={() => setPreviewScreen('catalog')}>Перейти в каталог</button></div> : <>
        <div className="flutter-preview-cart-lines">{previewCart.map(line => <div className="flutter-preview-cart-line" key={line.id}><div><b>{line.name}</b><small>{line.price} сом · {line.category}</small></div><div className="flutter-preview-quantity"><button type="button" aria-label={`Уменьшить ${line.name}`} onClick={() => changeCartCount(line.id, -1)}>−</button><span>{line.count}</span><button type="button" aria-label={`Увеличить ${line.name}`} onClick={() => changeCartCount(line.id, 1)}>+</button></div></div>)}</div>
        <div className="flutter-preview-total"><span>Итого</span><b>{previewCart.reduce((sum, line) => sum + line.count * line.price, 0)} сом</b></div>
        <button className="flutter-preview-checkout" type="button">Оформить заказ</button>
      </>}
    </div>
    if (previewScreen === 'contacts') return <div className="flutter-device-content">
      <div className="flutter-preview-screen-heading"><b>Контакты</b><span>Мы на связи</span></div>
      <div className="flutter-preview-contact-list">
        <div><span>☎</span><section><small>Телефон</small><b>{phone.trim() || 'Добавьте номер телефона'}</b></section></div>
        <div><span>✉</span><section><small>Email</small><b>{email.trim() || 'Добавьте email'}</b></section></div>
        <div><span>⌖</span><section><small>Адрес</small><b>{address.trim() || app.note}</b></section></div>
      </div>
      <button className="flutter-preview-checkout" type="button" onClick={() => setPreviewScreen('home')}>Вернуться на главную</button>
    </div>
    return <div className="flutter-device-content">
      <div className="flutter-preview-screen-heading"><b>Личный кабинет</b><span>Ваш аккаунт</span></div>
      <div className="flutter-preview-profile"><div className="flutter-preview-avatar">◉</div><b>Войдите или создайте аккаунт</b><small>История заказов и ваши данные будут здесь</small><input aria-label="Email для входа" placeholder="Email" /><input aria-label="Пароль для входа" placeholder="Пароль" type="password" /><button type="button">Войти</button><button className="flutter-preview-register" type="button">Создать аккаунт</button></div>
    </div>
  }
  const download = async () => {
    const zip = new JSZip()
    for (const [path, text] of Object.entries(flutterFiles(app, { name: title, accent: t.accent, bg: t.bg, grid, blocks, phone: phone.trim(), email: email.trim(), address: address.trim(), url: url.trim(), key: key.trim() }))) zip.file(path, text)
    const href = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }))
    const link = document.createElement('a'); link.href = href; link.download = `${app.id}-flutter.zip`; link.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }
  return (
    <div className="flutter-builder">
      <div className="flutter-builder-controls">
        <div className="flutter-builder-heading"><div><span className="workspace-eyebrow">НОВЫЙ ПРОЕКТ</span><h1>Мобильное приложение</h1></div><button className="btn" onClick={onClose}>← Назад</button></div>
        <div className="flutter-builder-categories">{['Все', ...new Set(mobileApps.map(a => a.group))].map(g => <button key={g} className={chip(g === group)} onClick={() => setGroup(g)}>{g}</button>)}</div>
        <div className="flutter-builder-template-grid">{mobileApps.filter(a => group === 'Все' || a.group === group).map(a => <button key={a.id} className={`flutter-builder-template ${a.id === app.id ? 'flutter-builder-template-active' : ''}`} onClick={() => setApp(a)}>{a.name}</button>)}</div>
        <section className="flutter-builder-section"><div className="flutter-builder-section-heading"><h2>Экраны приложения</h2><small>Нажмите экран, чтобы открыть его в телефоне</small></div><div className="flutter-screen-list">{screens.map(item => <button type="button" key={item.id} className={`flutter-screen-item ${previewScreen === item.id ? 'flutter-screen-item-active' : ''}`} onClick={() => setPreviewScreen(item.id)}><span>{item.icon}</span>{item.id === 'cart' ? app.cart : item.name}<small>{item.id === 'cart' && previewCart.length ? previewCart.reduce((sum, line) => sum + line.count, 0) : ''}</small></button>)}</div></section>
        {previewScreen === 'home' && <section className="flutter-builder-section"><div className="flutter-builder-section-heading"><h2>Блоки главной</h2><small>Меняйте порядок перетаскиванием или стрелками в предпросмотре</small></div><div className="flutter-builder-block-palette">{mobileBlockOptions.map(option => { const added = blocks.some(block => block.type === option.id); return <button key={option.id} className="flutter-builder-block-add" disabled={added} onClick={() => addBlock(option.id)}>{added ? '✓' : '＋'} {option.name}</button> })}</div></section>}
        {previewScreen === 'catalog' && <section className="flutter-builder-section"><div className="flutter-builder-section-heading"><h2>Настройка каталога</h2><small>Вид каталога и карточки настраиваются отдельно</small></div><div className="flutter-builder-options"><button className={chip(grid)} onClick={() => setGrid(true)}>▦ Сетка</button><button className={chip(!grid)} onClick={() => setGrid(false)}>☰ Список</button></div></section>}
        {previewScreen === 'contacts' && <section className="flutter-builder-section"><h2>Контактные данные</h2><label>Телефон<input className="input" type="tel" value={phone} onChange={event => setPhone(event.target.value)} /></label><label>Email<input className="input" type="email" value={email} onChange={event => setEmail(event.target.value)} /></label><label>Адрес<input className="input" value={address} onChange={event => setAddress(event.target.value)} /></label></section>}
        {previewScreen === 'cart' && <section className="flutter-builder-section"><h2>Корзина и оформление заказа</h2><small>Добавьте товары из каталога телефона, измените количество или удалите их. В Flutter-приложении заказ отправляется в Supabase.</small></section>}
        {previewScreen === 'profile' && <section className="flutter-builder-section"><h2>Профиль пользователя</h2><small>В экспортированном приложении работают регистрация, вход, восстановление пароля и история заказов.</small></section>}
        <section className="flutter-builder-section"><h2>Стиль приложения</h2><div className="flutter-builder-style-grid">{designStyles.map(s => <button key={s.id} onClick={() => setStyle(s)} className={`flutter-builder-style ${s.id === style.id ? 'flutter-builder-style-active' : ''}`} style={{ background: s.theme.bg, color: s.theme.text }}><span style={{ background: s.theme.accent }} />{s.name}</button>)}</div></section>
        {(previewScreen === 'home' || previewScreen === 'catalog') && <section className="flutter-builder-section"><div className="flutter-builder-section-heading"><h2>Товары каталога</h2><small>Изменения сразу видны на главной и в каталоге</small></div><div className="flutter-item-editor-list">{app.items.map(([itemName, price, itemCategory], index) => <div className="flutter-item-editor-row" key={`${app.id}-${index}`}><div className="flutter-item-reorder"><button className="flutter-item-move" disabled={index === 0} aria-label={`Поднять товар ${itemName}`} onClick={() => reorderItems(index, index - 1)}>↑</button><button className="flutter-item-move" disabled={index === app.items.length - 1} aria-label={`Опустить товар ${itemName}`} onClick={() => reorderItems(index, index + 1)}>↓</button></div><input className="input" aria-label={`Название товара ${index + 1}`} value={itemName} onChange={event => updateItem(index, 0, event.target.value)} /><input className="input" aria-label={`Цена товара ${index + 1}`} type="number" min="0" step="1" value={price} onChange={event => updateItem(index, 1, Math.max(0, Number(event.target.value) || 0))} /><input className="input" aria-label={`Категория товара ${index + 1}`} value={itemCategory} onChange={event => updateItem(index, 2, event.target.value)} /><button className="flutter-item-remove" aria-label={`Удалить товар ${itemName}`} disabled={app.items.length === 1} onClick={() => setApp(current => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))}>×</button></div>)}</div><button className="btn flutter-item-add" onClick={addItem}>＋ Добавить товар</button></section>}
        <label>Название приложения<input className="input" placeholder={app.name} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="grid gap-1">Supabase URL (можно вписать позже)<input className="input" value={url} onChange={e => setUrl(e.target.value)} /></label>
        <label className="grid gap-1">Supabase anon key (не service_role)<input className="input" value={key} onChange={e => setKey(e.target.value)} /></label>
        <button className="btn-primary flutter-builder-download" onClick={download}>Скачать проект Flutter <span>→</span></button>
      </div>
      <div className="flutter-builder-preview">
        <div className="flutter-device" style={{ background: t.bg, color: t.text, fontFamily: t.font }}>
          <div className="flutter-device-title"><span>{title}</span><small>{screens.find(item => item.id === previewScreen)?.name}</small></div>
          {renderScreen()}
          <div className="flutter-device-nav" style={{ borderColor: t.accent + '55' }}>{screens.map(item => <button type="button" key={item.id} aria-label={`Открыть экран ${item.id === 'cart' ? app.cart : item.name}`} className={previewScreen === item.id ? 'flutter-device-nav-active' : ''} style={previewScreen === item.id ? { color: t.accent } : undefined} onClick={() => setPreviewScreen(item.id)}><span>{item.icon}</span><small>{item.id === 'cart' ? app.cart : item.name}</small></button>)}</div>
        </div>
      </div>
    </div>
  )
}
