import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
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
  const [texts, setTexts] = useState<{ about: string; hours: string }>(() => { try { return { about: '', hours: '', ...JSON.parse(localStorage.getItem('binar-mobile-texts') || '{}') } } catch { return { about: '', hours: '' } } })
  const setText = (next: Partial<{ about: string; hours: string }>) => setTexts(old => { const value = { ...old, ...next }; localStorage.setItem('binar-mobile-texts', JSON.stringify(value)); return value })
  const [stage, setStage] = useState<'wizard' | 'editor'>('wizard')
  const [step, setStep] = useState(0)
  const [restored, setRestored] = useState(false)
  const [editing, setEditing] = useState(false), [checking, setChecking] = useState(false)
  // The draft survives closing the page
  useEffect(() => {
    try {
      const d = initialName ? null : JSON.parse(localStorage.getItem('binar-mobile') || 'null')
      if (d) { setApp(d.app); setBlocks(d.blocks); setStyle(designStyles.find(s => s.id === d.style) ?? designStyles[1]); setName(d.name); setGrid(d.grid); setPhone(d.phone); setEmail(d.email); setAddress(d.address); setUrl(d.url); setKey(d.key); setStage('editor') }
    } catch { /* broken draft: start again */ }
    setRestored(true)
  }, [])
  useEffect(() => {
    if (!restored || stage !== 'editor') return
    try { localStorage.setItem('binar-mobile', JSON.stringify({ app, blocks, style: style.id, name, grid, phone, email, address, url, key })) } catch { /* storage is full */ }
  }, [restored, stage, app, blocks, style, name, grid, phone, email, address, url, key])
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
      case 'about':
        return <div className="flutter-preview-promo" style={{ borderColor: t.accent + '55' }}><b>О нас</b><span>{texts.about || 'Расскажите о себе'}</span></div>
      case 'hours':
        return <div className="flutter-preview-promo" style={{ borderColor: t.accent + '55' }}><b>Часы работы</b><span>{texts.hours || 'Ежедневно 09:00–20:00'}</span></div>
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
    for (const [path, text] of Object.entries(flutterFiles(app, { name: title, accent: t.accent, bg: t.bg, grid, blocks, phone: phone.trim(), email: email.trim(), address: address.trim(), url: url.trim(), key: key.trim(), about: texts.about.trim(), hours: texts.hours.trim() }))) zip.file(path, text)
    const href = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }))
    const link = document.createElement('a'); link.href = href; link.download = `${app.id}-flutter.zip`; link.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }
  const device = <div className="flutter-device" style={{ background: t.bg, color: t.text, fontFamily: t.font }}>
    <div className="flutter-device-title"><span>{title}</span><small>{screens.find(item => item.id === previewScreen)?.name}</small></div>
    {renderScreen()}
    <div className="flutter-device-nav" style={{ borderColor: t.accent + '55' }}>{screens.map(item => <button type="button" key={item.id} className={previewScreen === item.id ? 'flutter-device-nav-active' : ''} style={previewScreen === item.id ? { color: t.accent } : undefined} onClick={() => setPreviewScreen(item.id)}><span>{item.icon}</span><small>{item.id === 'cart' ? app.cart : item.name}</small></button>)}</div>
  </div>
  const styles = <div className="grid grid-cols-2 gap-2">{designStyles.map(s => <button key={s.id} onClick={() => setStyle(s)} className={`flutter-builder-style ${s.id === style.id ? 'flutter-builder-style-active' : ''}`} style={{ background: s.theme.bg, color: s.theme.text }}><span style={{ background: s.theme.accent }} />{s.name}</button>)}</div>
  const view = <div className="flex gap-2"><button className={chip(grid)} onClick={() => setGrid(true)}>Сетка</button><button className={chip(!grid)} onClick={() => setGrid(false)}>Список</button></div>
  const toggleBlock = (type: MobileBlock['type']) => blocks.some(block => block.type === type) ? setBlocks(blocks.filter(block => block.type !== type)) : addBlock(type)
  const palette = <div className="grid grid-cols-2 gap-2">{mobileBlockOptions.map(option => <button key={option.id} className={chip(blocks.some(block => block.type === option.id))} onClick={() => toggleBlock(option.id)}>{option.name}</button>)}</div>
  const contacts = <>
    <label className="grid gap-1">Телефон<input className="input" type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label>
    <label className="grid gap-1">Email<input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
    <label className="grid gap-1">Адрес<input className="input" value={address} onChange={e => setAddress(e.target.value)} /></label>
  </>
  const base = <>
    <label className="grid gap-1">Supabase URL (можно позже)<input className="input" value={url} onChange={e => setUrl(e.target.value)} /></label>
    <label className="grid gap-1">Supabase anon key<input className="input" value={key} onChange={e => setKey(e.target.value)} /></label>
  </>
  const steps = ['Бизнес', 'Дизайн', 'Функции']
  const problems = [
    !name.trim() && 'Не задано своё название приложения',
    !phone.trim() && !email.trim() && 'Нет телефона и email для вкладки «Контакты»',
    !address.trim() && 'Не указан адрес',
    !blocks.some(b => b.type === 'catalog') && 'На главной нет блока «Каталог»',
    app.items.some(i => !i[0].trim()) && 'Есть товар без названия',
    app.items.some(i => !i[1]) && 'Есть товар с нулевой ценой',
    app.items.some(i => !i[2].trim()) && 'Есть товар без категории',
    new Set(app.items.map(i => i[0].trim().toLowerCase())).size < app.items.length && 'Есть товары с одинаковым названием',
    (!url.trim() || !key.trim()) && 'Supabase не заполнен: впишите URL и anon key (можно позже в lib/config.dart)',
    url.trim() && !/^https:\/\/.+/.test(url.trim()) && 'Адрес Supabase должен начинаться с https://',
  ].filter((x): x is string => !!x)
  const phoneArea = <div className="grid justify-items-center gap-3">
    <div className="flex gap-2"><button className={chip(!editing)} onClick={() => setEditing(false)}>Как в приложении</button><button className={chip(editing)} onClick={() => { setEditing(true); setPreviewScreen('home') }}>Расставить блоки</button></div>
    <div className={editing ? '' : 'phone-clean'}>{device}</div>
  </div>

  if (stage === 'wizard') return (
    <div className="workspace-wizard grid lg:grid-cols-[360px_1fr] min-h-screen lg:h-screen">
      <aside className="wizard-side panel border-r flex flex-col min-h-0">
        <div className="wizard-heading"><button className="wizard-back" onClick={onClose} aria-label="Вернуться к проектам">←</button><span><b>Новый проект</b><small>Создание приложения</small></span></div>
        <div className="wizard-steps">{steps.map((s, i) => <button key={s} className={`wizard-step ${i === step ? 'wizard-step-active' : ''} ${i < step ? 'wizard-step-done' : ''}`} onClick={() => setStep(i)}><span>{i < step ? '✓' : i + 1}</span><span>{s}</span></button>)}</div>
        <div className="flex-1 overflow-auto px-5 pb-5 grid content-start gap-5 text-sm">
          {step === 0 && <>
            <label className="grid gap-1">Название приложения<input className="input" placeholder={app.name} value={name} onChange={e => setName(e.target.value)} /></label>
            {contacts}
            <div className="grid gap-2">Чем занимаетесь?<div className="flex flex-wrap gap-2">{['Все', ...new Set(mobileApps.map(a => a.group))].map(g => <button key={g} className={chip(g === group)} onClick={() => setGroup(g)}>{g}</button>)}</div>
              <div className="grid grid-cols-2 gap-2">{mobileApps.filter(a => group === 'Все' || a.group === group).map(a => <button key={a.id} className={chip(a.id === app.id)} onClick={() => { setApp(a); setCategory('Все') }}>{a.name}</button>)}</div></div>
          </>}
          {step === 1 && <><div className="grid gap-2">Стиль{styles}</div><div className="grid gap-2">Вид каталога{view}</div></>}
          {step === 2 && <><div className="grid gap-2">Блоки главного экрана{palette}</div>{base}</>}
        </div>
        <div className="p-5 flex gap-2">
          <button className="btn" onClick={() => step ? setStep(step - 1) : onClose()}>{step ? 'Назад' : 'Отмена'}</button>
          {step < 2 && <button className="btn" onClick={() => setStep(step + 1)}>Дальше</button>}
          <button className="btn-primary ml-auto" onClick={() => setStage('editor')}>Создать приложение</button>
        </div>
      </aside>
      <main className="wizard-preview-shell flex flex-col gap-3 p-4 min-h-[70vh]">
        <div className="wizard-preview-bar"><span><i /> Предпросмотр приложения</span></div>
        <div className="flex-1 grid place-items-center overflow-auto">{phoneArea}</div>
      </main>
    </div>
  )

  return (
    <div className="editor-shell h-screen grid grid-rows-[auto_1fr]">
      <header className="editor-toolbar panel border-b flex items-center gap-2 px-3 py-2 flex-wrap">
        <button className="btn" onClick={onClose}>← Проекты</button>
        <input className="input !w-56" placeholder={app.name} value={name} onChange={e => setName(e.target.value)} />
        <span className="text-xs text-zinc-500">Черновик сохраняется в этом браузере</span>
        <button className="btn ml-auto" onClick={() => { if (window.confirm('Начать новое приложение? Текущий черновик заменится.')) { localStorage.removeItem('binar-mobile'); setName(''); setStep(0); setStage('wizard') } }}>Новое приложение</button>
        <button className="btn" onClick={() => setChecking(true)}>Проверка{problems.length ? ` (${problems.length})` : ' ✓'}</button>
        <button className="btn-primary" onClick={() => void download()}>Скачать проект Flutter</button>
      </header>
      {checking && <div className="platform-dialog-backdrop" onClick={() => setChecking(false)}><div className="platform-dialog grid gap-2 text-sm" onClick={e => e.stopPropagation()}>
        <b>Проверка приложения</b>{problems.length ? problems.map(p => <p key={p} className="text-amber-300">• {p}</p>) : <p className="text-green-400">Замечаний нет, можно скачивать.</p>}
        <button className="btn" onClick={() => setChecking(false)}>Закрыть</button></div></div>}
      <div className="editor-columns grid min-h-0">
        <aside className="editor-panel panel border-r p-3 overflow-auto grid content-start gap-4 text-sm">
          <div className="grid gap-1"><h2 className="text-xs text-zinc-500">Экраны</h2>{screens.map(item => <button type="button" key={item.id} className={`flutter-screen-item ${previewScreen === item.id ? 'flutter-screen-item-active' : ''}`} onClick={() => setPreviewScreen(item.id)}><span>{item.icon}</span>{item.id === 'cart' ? app.cart : item.name}</button>)}</div>
          <div className="grid gap-2"><h2 className="text-xs text-zinc-500">Блоки главной</h2>{palette}<p className="text-xs text-zinc-500">Порядок меняется перетаскиванием в телефоне.</p></div>
        </aside>
        <main className="editor-canvas overflow-auto p-4 grid place-items-center">{phoneArea}</main>
        <aside className="editor-panel panel border-l p-3 overflow-auto grid content-start gap-4 text-sm">
          {previewScreen === 'home' && <div className="grid gap-2">
            <label className="grid gap-1">О нас<textarea className="input h-20" value={texts.about} onChange={e => setText({ about: e.target.value })} placeholder="Для блока «О нас»" /></label>
            <label className="grid gap-1">Часы работы<input className="input" value={texts.hours} onChange={e => setText({ hours: e.target.value })} placeholder="Пн–Сб 09:00–19:00" /></label>
          </div>}
          {previewScreen === 'contacts' && contacts}
          {(previewScreen === 'home' || previewScreen === 'catalog') && <div className="grid gap-2"><h2 className="text-xs text-zinc-500">Товары</h2>
            {app.items.map(([itemName, price, itemCategory], index) => <div key={`${app.id}-${index}`} className="border border-zinc-800 rounded-lg p-2 grid grid-cols-[1fr_80px] gap-1">
              <input className="input col-span-2" aria-label="Название товара" value={itemName} onChange={e => updateItem(index, 0, e.target.value)} />
              <input className="input" aria-label="Категория товара" value={itemCategory} onChange={e => updateItem(index, 2, e.target.value)} />
              <input className="input" aria-label="Цена товара" type="number" min="0" value={price} onChange={e => updateItem(index, 1, Math.max(0, Number(e.target.value) || 0))} />
              <div className="col-span-2 flex gap-1"><button className="btn" onClick={() => reorderItems(index, index - 1)}>↑</button><button className="btn" onClick={() => reorderItems(index, index + 1)}>↓</button><button className="btn ml-auto" disabled={app.items.length === 1} onClick={() => setApp({ ...app, items: app.items.filter((_, i) => i !== index) })}>Удалить</button></div>
            </div>)}
            <button className="btn" onClick={addItem}>＋ Добавить товар</button></div>}
          <div className="grid gap-2"><h2 className="text-xs text-zinc-500">Вид каталога</h2>{view}</div>
          <div className="grid gap-2"><h2 className="text-xs text-zinc-500">Стиль</h2>{styles}</div>
          {previewScreen === 'profile' && base}
        </aside>
      </div>
    </div>
  )
}
