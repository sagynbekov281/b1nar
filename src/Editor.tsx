import PageTemplates from './PageTemplates'
import ReviewLink from './ReviewLink'
import BackgroundPicker from './BackgroundPicker'
import MyTools from './MyTools'
import EditorTools from './EditorTools'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, arrayMove, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Monaco from '@monaco-editor/react'
import { components, uid, slug, makeBlocks, readItems, L, navAdd, navRemove, retarget, addDetailPage, mapProps, effective, addLanguage, type BD } from './engine/registry'
import { downloadZip, downloadJson, generateFiles, uniquePages } from './engine/generator'
import { SHELL, syncPreview, previewSite } from './engine/preview'
import { ApiError, getProject, presence, projectRev, saveProject, type Role } from './api'
import { translateLanguage } from './translate'
import { ListEditor, SubInput, StyleEditor, PhotosPanel, toAsset, type Ctx } from './inspector'
import Settings from './Settings'
import { PublishDialog, InboxDialog, VersionsDialog, ShareDialog } from './Dialogs'
import { ProjectSchema, type Block, type Project } from './engine/config'

const DEVICES = { Desktop: '100%', Tablet: '768px', Mobile: '390px' } as const
type Hist = { past: Project[]; present: Project; future: Project[] }
type Log = { t: string; lvl: 'info' | 'warn' | 'error'; msg: string }
const GROUPS = [...new Set(Object.values(components).map(c => c.group))]
const patch = (p: Project, id: string, fn: (b: Block) => Block): Project => {
  const raw = p.pages.flatMap(g => g.blocks).find(b => b.id === id)
  if (raw?.ref && p.shared[raw.ref]) { const nb = fn(effective(p, raw)); return { ...p, shared: { ...p.shared, [raw.ref]: { type: nb.type, props: nb.props, style: nb.style } } } }
  return { ...p, pages: p.pages.map(g => ({ ...g, blocks: g.blocks.map(b => (b.id === id ? fn(b) : b)) })) }
}

function Row({ b, active, onSel, onDel, onDup }: { b: Block; active: boolean; onSel: () => void; onDel: () => void; onDup: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: b.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-sm ${active ? 'bg-violet-600/30' : 'bg-zinc-900'}`}>
      <span {...attributes} {...listeners} className="cursor-grab text-zinc-500" aria-label="Перетащить">⠿</span>
      <button className="flex-1 text-left truncate" onClick={onSel}>{components[b.type]?.label ?? b.type}</button>
      <button className="text-zinc-500 hover:text-violet-300" onClick={onDup} aria-label="Копия">⧉</button>
      <button className="text-zinc-500 hover:text-red-400" onClick={onDel} aria-label="Удалить">✕</button>
    </div>
  )
}

export default function EditorPage({ initial, rev: initialRev, role, onExit }: { initial: Project; rev: number; role: Role; onExit: () => void }) {
  const [h, setH] = useState<Hist>({ past: [], present: initial, future: [] })
  const [sel, setSel] = useState<string | undefined>()
  const [pageId, setPageId] = useState(initial.pages[0].id)
  const [device, setDevice] = useState<keyof typeof DEVICES>('Desktop')
  const [zoom, setZoom] = useState(1)
  const [panel, setPanel] = useState<'' | 'code' | 'console' | 'photos'>('')
  const [file, setFile] = useState('src/App.tsx')
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>('saved')
  const [logs, setLogs] = useState<Log[]>([])
  const [ready, setReady] = useState(false)
  const [toast, setToast] = useState<{ msg: string; page?: string } | null>(null)
  const [drag, setDrag] = useState<{ type: string; x: number; y: number } | null>(null)
  const [drop, setDrop] = useState<{ i: number; y: number; left: number; width: number } | null>(null)
  const [target, setTarget] = useState<{ id: string; path: string } | null>(null)
  const [settings, setSettings] = useState(false)
  const [filter, setFilter] = useState('')
  const [ltab, setLtab] = useState<'pages' | 'blocks' | 'layers'>('blocks')
  const revRef = useRef(initialRev)
  const skipSave = useRef<Project | null>(null)
  const [conflict, setConflict] = useState<{ rev: number } | null>(null)
  const [others, setOthers] = useState<string[]>([])
  const [langNote, setLangNote] = useState('')
  const frame = useRef<HTMLIFrameElement>(null)
  const dragRef = useRef<{ type: string; sx: number; sy: number; moved: boolean } | null>(null)
  const clip = useRef<BD | null>(null)
  const pendingSel = useRef<string | undefined>()
  const p = h.present
  const page = p.pages.find(g => g.id === pageId) ?? p.pages[0]
  const rawBlock = page.blocks.find(b => b.id === sel)
  const block = rawBlock ? effective(p, rawBlock) : undefined
  const pagesUsing = block?.ref ? p.pages.filter(g => g.blocks.some(b => b.ref === block.ref)).length : 0
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const [rtab, setRtab] = useState<'content' | 'style'>('content')
  const [dlg, setDlg] = useState<'' | 'publish' | 'inbox' | 'history' | 'share'>('')

  const commit = useCallback((fn: (q: Project) => Project) => setH(s => ({ past: [...s.past, s.present], present: fn(s.present), future: [] })), [])
  const undo = () => setH(s => s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s)
  const redo = () => setH(s => s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)
  const log = useCallback((msg: string, lvl: Log['lvl'] = 'info') => setLogs(l => [...l.slice(-199), { t: new Date().toLocaleTimeString(), lvl, msg }]), [])
  const setBlocks = (fn: (b: Block[]) => Block[]) => commit(q => ({ ...q, pages: q.pages.map(g => g.id === page.id ? { ...g, blocks: fn(g.blocks) } : g) }))
  const setProp = (k: string, v: string) => commit(q => patch(q, sel!, b => ({ ...b, props: { ...b.props, [k]: v } })))
  const setStyle = (k: string, v: string) => commit(q => patch(q, sel!, b => ({ ...b, style: { ...b.style, [k]: v } })))
  const addAsset = async (f: File) => { const a = await toAsset(f); if (a.data.length > 1_400_000) { log(`${f.name} is too large`, 'error'); throw new Error('too large') } commit(q => ({ ...q, assets: [...q.assets, a] })); log(`Uploaded ${a.name}`); return a.id }
  const applyPath = (id: string, path: string, v: string) => commit(q => patch(q, id, b => {
    if (path.startsWith('style.')) return { ...b, style: { ...b.style, [path.slice(6)]: v } }
    const m = path.match(/^(\w+)\.(\d+)\.(\w+)$/)
    if (m) return { ...b, props: { ...b.props, [m[1]]: L(readItems(b.type, m[1], b.props[m[1]]).map((x, i) => (i === +m[2] ? { ...x, [m[3]]: v } : x))) } }
    return { ...b, props: { ...b.props, [path]: v } }
  }))
  const ctx: Ctx = { p, addAsset, browse: path => { if (block) setTarget({ id: block.id, path }); setPanel('photos') } }

  // Blocks: ids are generated inside the update so several inserts in one tick never collide
  const place = (spec: BD, where: number | 'after' | 'end', pid = page.id) => commit(q => {
    const [[nb], seq] = makeBlocks(q, [spec]); pendingSel.current = nb.id
    return { ...q, seq, pages: q.pages.map(g => { if (g.id !== pid) return g; const bs = g.blocks, i = where === 'end' ? bs.length : where === 'after' ? bs.findIndex(b => b.id === selRef.current) + 1 || bs.length : where; return { ...g, blocks: [...bs.slice(0, i), nb, ...bs.slice(i)] } }) }
  })
  const dupBlock = (id: string) => { const b = page.blocks.find(x => x.id === id); if (b) { const eb = effective(p, b); place([eb.type, eb.props, eb.style, b.ref], page.blocks.indexOf(b) + 1) } }
  const delBlock = (id: string) => { setBlocks(bs => bs.filter(b => b.id !== id)); setSel(undefined) }
  const moveBlock = (id: string, d: number) => setBlocks(bs => { const i = bs.findIndex(b => b.id === id), j = i + d; return j < 0 || j >= bs.length ? bs : arrayMove(bs, i, j) })
  const sendTo = (b: Block, to: string, move: boolean) => {
    if (to === page.id) return
    place([b.type, b.props, b.style, b.ref], 'end', to)
    if (move) { setBlocks(bs => bs.filter(x => x.id !== b.id)); setSel(undefined) }
    log(`${move ? 'Moved' : 'Copied'} ${components[b.type]?.label} to "${p.pages.find(g => g.id === to)?.name}"`)
  }
  const dropImage = async (id: string, path: string, f: File) => { try { applyPath(id, path, 'asset:' + await addAsset(f)) } catch { /* logged */ } }
  const dropNew = async (i: number, files: File[]) => { let k = 0; for (const f of files) { try { const aid = await addAsset(f); place(['image', { image: 'asset:' + aid }], i + k++) } catch { /* logged */ } } }

  // Pages
  const addPage = () => {
    const id = uid(), n = p.pages.length + 1, name = `Page ${n}`, path = `/page-${n}`
    setPageId(id); setSel(undefined)
    commit(q => {
      const q2 = mapProps(q, (t, pr) => (t === 'navbar' ? { ...pr, links: navAdd(pr.links, name, path) } : pr))
      const spec = (t: string): BD[] => { const raw = page.blocks.find(b => b.type === t) ?? q2.pages.flatMap(g => g.blocks).find(b => b.type === t); if (!raw) return []; const b = effective(q2, raw); return [[t, b.props, b.style, raw.ref]] }
      const [blocks, seq] = makeBlocks(q2, [...spec('navbar'), ['hero', { title: name }], ...spec('footer')])
      return { ...q2, seq, pages: [...q2.pages, { id, name, path, lang: '', title: '', description: '', blocks }] }
    })
    log(`Page "${name}" added and linked in the menu`)
  }
  const dupPage = () => {
    const id = uid(); let path = '/' + slug(page.name) + '-copy'; while (p.pages.some(g => g.path === path)) path += '-2'
    commit(q => { let cur = q; const blocks: Block[] = []; for (const b of page.blocks) { const [[nb], seq] = makeBlocks(cur, [[b.type, b.props, b.style, b.ref]]); cur = { ...cur, seq }; blocks.push({ ...nb, id: nb.id }); cur = { ...cur, pages: [...cur.pages, { id: '_tmp' + blocks.length, name: '', path: '', lang: '', title: '', description: '', blocks: [nb] }] } } return { ...q, seq: cur.seq, pages: [...q.pages, { id, name: page.name + ' copy', path, lang: page.lang, title: page.title, description: page.description, blocks }] } })
    setPageId(id); setSel(undefined); log(`Duplicated page as ${path}`)
  }
  const delPage = () => {
    if (p.pages.length < 2) return
    const gone = page; setPageId(p.pages.find(g => g.id !== gone.id)!.id); setSel(undefined)
    commit(q => mapProps(retarget({ ...q, pages: q.pages.filter(g => g.id !== gone.id) }, gone.path, ''), (t, pr) => (t === 'navbar' ? { ...pr, links: navRemove(pr.links, '') } : pr)))
    log(`Page "${gone.name}" deleted; links to it were removed`, 'warn')
  }
  const setPage = (k: 'name' | 'title' | 'description', v: string) => commit(q => ({ ...q, pages: q.pages.map(g => g.id === page.id ? { ...g, [k]: v } : g) }))
  const movePage = (d: number) => commit(q => { const i = q.pages.findIndex(g => g.id === page.id), j = i + d; return j < 1 || j >= q.pages.length || i < 1 ? q : { ...q, pages: arrayMove(q.pages, i, j) } })
  const repath = (raw: string) => {
    const to = '/' + raw.replace(/^\/+/, '').replace(/[^\w/-]/g, ''), from = page.path
    if (to === from) return
    if (p.pages.some(g => g.path === to)) { log(`Path ${to} is already used by another page`, 'error'); return }
    commit(q => { const r = retarget(q, from, to); return { ...r, pages: r.pages.map(g => g.id === page.id ? { ...g, path: to } : g) } })
    log(`Path changed to ${to}; links updated`)
  }
  const makeDetail = (k: string, i: number) => {
    if (!block) return
    const list = readItems(block.type, k, block.props[k]), it = list[i]
    const [q2, path, id] = addDetailPage(p, page, it)
    commit(() => patch(q2, block.id, b => ({ ...b, props: { ...b.props, [k]: L(list.map((x, j) => (j === i ? { ...x, link: path } : x))) } })))
    setToast({ msg: `Page "${it.title || 'Details'}" created at ${path}`, page: id }); log(`Created page ${path} from card "${it.title}"`)
  }

  const share = (b: Block) => commit(q => {
    const key = `${b.type}-${uid()}`, def = { type: b.type, props: b.props, style: b.style }, same = JSON.stringify(def)
    return { ...q, shared: { ...q.shared, [key]: def }, pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(x => (x.id === b.id || (!x.ref && x.type === b.type && JSON.stringify({ type: x.type, props: x.props, style: x.style }) === same) ? { ...x, ref: key } : x)) })) }
  })
  const unlink = (b: Block) => commit(q => {
    const shared = { ...q.shared }; if (b.ref && q.pages.flatMap(g => g.blocks).filter(x => x.ref === b.ref).length <= 1) delete shared[b.ref]
    return { ...q, shared, pages: q.pages.map(g => ({ ...g, blocks: g.blocks.map(x => (x.id === b.id ? { id: x.id, type: b.type, props: b.props, style: b.style } : x)) })) }
  })
  const statusRef = useRef(status); statusRef.current = status
  const conflictRef = useRef(conflict); conflictRef.current = conflict
  useEffect(() => {
    if (skipSave.current === p) { skipSave.current = null; setStatus('saved'); return }
    setStatus('saving')
    const t = setTimeout(() => saveProject(p, revRef.current).then(r => { revRef.current = r.rev; setStatus('saved') }).catch(e => {
      setStatus('error')
      if (e instanceof ApiError && e.status === 409) setConflict({ rev: Number(e.body.rev) })
      else log('Save failed: ' + (e as Error).message, 'error')
    }), 600)
    return () => clearTimeout(t)
  }, [p, log])
  // Teammates: pick up their saves every few seconds and show who else is here
  const applyRemote = useCallback((data: unknown, rev: number) => {
    const r = ProjectSchema.safeParse(data)
    if (!r.success) { log('Could not read the latest version', 'error'); return }
    const next = { ...r.data, id: initial.id }
    skipSave.current = next; revRef.current = rev; setConflict(null)
    commit(() => next); log('Loaded the latest version saved by a teammate')
  }, [commit, log, initial.id])
  useEffect(() => {
    const tick = async () => {
      try {
        const { rev } = await projectRev(initial.id)
        if (rev > revRef.current && statusRef.current === 'saved' && !conflictRef.current) { const full = await getProject(initial.id); applyRemote(full.data, full.rev) }
        setOthers((await presence(initial.id)).others)
      } catch { /* offline or the server is stopped */ }
    }
    tick(); const t = setInterval(tick, 4000); return () => clearInterval(t)
  }, [initial.id, applyRemote])
  const loadTheirs = async () => { try { const full = await getProject(initial.id); applyRemote(full.data, full.rev) } catch (e) { log('Could not load: ' + (e as Error).message, 'error') } }
  const keepMine = () => { const rev = conflict!.rev; setConflict(null); setStatus('saving'); saveProject(p, rev).then(r => { revRef.current = r.rev; setStatus('saved') }).catch(e => { setStatus('error'); log('Save failed: ' + (e as Error).message, 'error') }) }
  const addLang = (code: string) => { commit(q => addLanguage(q, code)); log(`Language ${code.toUpperCase()}: all pages copied to /${code}`) }
  const translateLang = async (code: string) => {
    setLangNote('Translating…')
    try { const r = await translateLanguage(p, code); commit(() => r.project); setLangNote(`Translated ${r.count} texts.`); log(`Translated ${r.count} texts to ${code.toUpperCase()}`) }
    catch (e) { setLangNote((e as Error).message); log('Translation failed: ' + (e as Error).message, 'error') }
  }
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 6000); return () => clearTimeout(t) }, [toast])
  useEffect(() => { if (pendingSel.current) { setSel(pendingSel.current); pendingSel.current = undefined } }, [p])
  useEffect(() => { if (ready && frame.current?.contentDocument) syncPreview(frame.current.contentDocument, p, { page: page.id, sel }) }, [p, page.id, sel, ready])

  const selRef = useRef(sel); selRef.current = sel
  const stateRef = useRef({ p }); stateRef.current = { p }
  const act = useRef({ dupBlock, delBlock, moveBlock, dropImage, dropNew, place }); act.current = { dupBlock, delBlock, moveBlock, dropImage, dropNew, place }
  useEffect(() => {
    const f = (ev: MessageEvent) => {
      const d = ev.data
      if (!d || ev.source !== frame.current?.contentWindow) return
      if ('sel' in d) setSel(d.sel ?? undefined)
      else if (d.rz) { commit(x => patch(x, d.rz, b => ({ ...b, style: { ...b.style, h: String(d.h) } }))); log(`Resized section to ${d.h}px`) }
      else if (d.mv) commit(x => ({ ...x, pages: x.pages.map(g => { const from = g.blocks.findIndex(b => b.id === d.mv); if (from < 0) return g; return { ...g, blocks: arrayMove(g.blocks, from, d.i > from ? d.i - 1 : d.i) } }) }))
      else if (d.float) commit(q => patch(q, d.float.id, b => ({ ...b, props: { ...b.props, x: d.float.x, y: d.float.y } })))
      else if (d.text) {
        const { id, old, val } = d.text
        commit(q => patch(q, id, b => {
          let done = false
          const props = Object.fromEntries(Object.entries(b.props).map(([k, v]) => {
            if (done) return [k, v]
            if (v.trim() === old) { done = true; return [k, val] }
            if (v.startsWith('[')) {
              const list = readItems(b.type, k, v).map(it => Object.fromEntries(Object.entries(it).map(([n, x]) => { if (!done && x.trim() === old) { done = true; return [n, val] } return [n, x] })))
              if (done) return [k, L(list)]
            }
            return [k, v]
          }))
          return { ...b, props }
        }))
      }
      else if (d.el) { const { id, n, x, y, w, h: hh } = d.el; commit(q => patch(q, id, b => ({ ...b, props: { ...b.props, items: L(readItems(b.type, 'items', b.props.items).map((it, i) => i === n ? { ...it, x: String(Math.max(0, Math.round(x))), y: String(Math.max(0, Math.round(y))), ...(w != null ? { w: String(Math.max(2, Math.round(w))), h: String(Math.max(8, Math.round(hh))) } : {}) } : it)) } }))) }
      else if (d.act) { setSel(d.id); if (d.act === 'del') act.current.delBlock(d.id); else if (d.act === 'dup') act.current.dupBlock(d.id); else act.current.moveBlock(d.id, d.act === 'up' ? -1 : 1) }
      else if (d.dropImg) act.current.dropImage(d.dropImg.id, d.dropImg.f, d.dropImg.file)
      else if (d.dropNew) act.current.dropNew(d.dropNew.i, d.dropNew.files)
      else if (d.goto) { const t = stateRef.current.p.pages.find(g => g.path === d.goto); if (t) { setPageId(t.id); setSel(undefined) } else log(`No page with path ${d.goto}`, 'warn') }
      else if (d.err) log('Preview error: ' + d.err, 'error')
    }
    window.addEventListener('message', f); return () => window.removeEventListener('message', f)
  }, [commit, log])
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.closest('.monaco-editor')) return
      const mod = ev.ctrlKey || ev.metaKey, key = ev.key.toLowerCase()
      if (mod && key === 'z') { ev.preventDefault(); ev.shiftKey ? redo() : undo() }
      else if (mod && key === 'd' && sel) { ev.preventDefault(); dupBlock(sel) }
      else if (mod && key === 'c' && block) { clip.current = [block.type, block.props, block.style, block.ref]; log('Section copied') }
      else if (mod && key === 'v' && clip.current) { ev.preventDefault(); place(clip.current, 'after') }
      else if (sel && ev.altKey && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) { ev.preventDefault(); moveBlock(sel, ev.key === 'ArrowUp' ? -1 : 1) }
      else if (sel && (ev.key === 'Delete' || ev.key === 'Backspace')) delBlock(sel)
      else if (ev.key === 'Escape') setSel(undefined)
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })

  // Drag a component from the palette and drop it anywhere on the canvas
  const hit = (x: number, y: number) => {
    const fr = frame.current, w = fr?.contentWindow as (Window & { __idx?: (y: number) => number; __lineY?: (i: number) => number }) | null | undefined
    if (!fr || !w?.__idx || !w.__lineY) return null
    const r = fr.getBoundingClientRect()
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null
    const i = w.__idx((y - r.top) / zoom)
    return { i, y: w.__lineY(i) * zoom + r.top, left: r.left, width: r.width }
  }
  const palDown = (type: string) => (ev: React.PointerEvent) => { (ev.currentTarget as Element).setPointerCapture(ev.pointerId); dragRef.current = { type, sx: ev.clientX, sy: ev.clientY, moved: false } }
  const palMove = (ev: React.PointerEvent) => { const d = dragRef.current; if (!d) return; if (!d.moved && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) < 6) return; d.moved = true; setDrag({ type: d.type, x: ev.clientX, y: ev.clientY }); setDrop(hit(ev.clientX, ev.clientY)) }
  const palUp = (ev: React.PointerEvent) => {
    const d = dragRef.current; dragRef.current = null; setDrag(null); setDrop(null)
    if (!d) return
    if (!d.moved) return place([d.type], 'after')
    const t = hit(ev.clientX, ev.clientY); if (t) place([d.type], t.i)
  }

  const files = useMemo(() => generateFiles(p), [p])
  const edited = Object.keys(p.overrides)
  const onDrag = (ev: DragEndEvent) => { if (ev.over && ev.active.id !== ev.over.id) setBlocks(bs => arrayMove(bs, bs.findIndex(b => b.id === ev.active.id), bs.findIndex(b => b.id === ev.over!.id))) }
  const upload = async (list: FileList | null) => { for (const f of Array.from(list ?? [])) { try { await addAsset(f) } catch { log(`${f.name} is not a supported image`, 'error') } } }
  const applyPhoto = (v: string) => {
    const t = target ?? (block ? (() => { const f = components[block.type].fields.find(x => x.t === 'image'); return f ? { id: block.id, path: f.k } : null })() : null)
    if (!t) { log('Select a section with an image field, or press “Browse photos” next to an image first', 'warn'); return }
    applyPath(t.id, t.path, v); log('Photo applied')
  }
  const exportZip = () => {
    p.pages.filter(g => !g.blocks.length).forEach(g => log(`Page "${g.name}" is empty`, 'warn'))
    const paths = new Set(p.pages.map(g => g.path)), bad = new Set<string>()
    const scan = (v: string) => { if (v.startsWith('/') && !v.startsWith('//') && !paths.has(v)) bad.add(v) }
    for (const b of p.pages.flatMap(g => g.blocks)) for (const v of Object.values(b.props)) { scan(v); if (v.startsWith('[')) { try { for (const it of JSON.parse(v)) Object.values(it as Record<string, string>).forEach(x => typeof x === 'string' && scan(x)) } catch { /* not a list */ } } }
    bad.forEach(x => log(`A link points to ${x}, but no page has that path (it will show 404)`, 'warn'))
    if (uniquePages(p).length < p.pages.length) log('Some pages share a path; only the first is exported', 'warn')
    downloadZip(p).then(() => log(`Exported ${Object.keys(files).length} files + ${p.assets.length} images`)).catch(e => log('Export failed: ' + (e as Error).message, 'error'))
  }
  const [hint, setHint] = useState(() => localStorage.getItem('binar-hint') !== 'off')
  const [previewHtml, setPreviewHtml] = useState(''), [previewPhone, setPreviewPhone] = useState(false)
  const preview = () => setPreviewHtml(previewSite(p, { origin: location.origin }))
  const tab = (k: typeof panel, label: string) => <button className={`px-3 py-1 text-xs rounded ${panel === k ? 'bg-violet-600/30' : 'hover:bg-zinc-800'}`} onClick={() => setPanel(panel === k ? '' : k)}>{label}</button>
  const isHome = p.pages[0].id === page.id
  const dw = DEVICES[device]
  const targetLabel = target ? `${components[p.pages.flatMap(g => g.blocks).find(b => b.id === target.id)?.type ?? '']?.label ?? 'section'} › ${target.path}` : ''

  return (
    <div className="editor-shell h-screen grid grid-rows-[auto_1fr_auto]">
      <header className="editor-toolbar panel border-b flex items-center gap-2 px-3 py-2 flex-wrap">
        <button className="btn" onClick={onExit} title="Вернуться к проектам">← Проекты</button>
        <input className="input w-40" value={p.name} onChange={e => commit(q => ({ ...q, name: e.target.value }))} />
        <button className="btn" onClick={undo} disabled={!h.past.length}>Отменить</button>
        <button className="btn" onClick={redo} disabled={!h.future.length}>Повторить</button>
        <div className="flex gap-1 mx-auto items-center">{(Object.keys(DEVICES) as (keyof typeof DEVICES)[]).map(d => <button key={d} className={d === device ? 'btn-primary' : 'btn'} onClick={() => setDevice(d)}>{{ Desktop: 'Компьютер', Tablet: 'Планшет', Mobile: 'Телефон' }[d]}</button>)}
          <select className="input w-20" value={zoom} onChange={e => setZoom(Number(e.target.value))} aria-label="Масштаб"><option value={1}>100%</option><option value={0.75}>75%</option><option value={0.5}>50%</option></select></div>
        <button className="btn" onClick={() => setSettings(true)}>Настройки</button>
        <button className="btn" onClick={preview}>Просмотр</button>
        <details className="relative"><summary className="btn list-none cursor-pointer" aria-label="Ещё">⋯ Ещё</summary><div className="panel border rounded-lg p-2 absolute right-0 z-50 grid gap-1 w-64 max-h-[75vh] overflow-auto"><button className="btn" onClick={() => window.dispatchEvent(new Event('vwb-chat'))}>Чаты</button><EditorTools p={p} page={page} commit={commit} onAdd={t => place([t], 'after')} /><button className="btn" onClick={() => setDlg('inbox')}>Заявки</button><BackgroundPicker p={p} change={commit} /><ReviewLink p={p} /><MyTools p={p} page={page} commit={commit} /><button className="btn" onClick={() => downloadJson(p)} title="Сохранить проект в файл">Файл проекта</button><button className="btn" onClick={() => setDlg('share')}>Доступ</button><button className="btn" onClick={() => setDlg('history')}>История</button></div></details>
        {role === 'owner' && <button className="btn-primary" onClick={() => setDlg('publish')}>Опубликовать</button>}
        {others.map(o => <span key={o} title={o + ' is editing'} className="h-7 w-7 rounded-full bg-violet-600 text-xs flex items-center justify-center">{o[0].toUpperCase()}</span>)}
        <span className="text-xs text-zinc-500 w-28 text-right">{status === 'saved' ? 'Сохранено' : status === 'saving' ? 'Сохраняем…' : 'Не сохранено: проверьте сервер'}</span>
        <button className="btn" onClick={exportZip}>Скачать ZIP</button>
      </header>
      <div className="editor-columns grid min-h-0">
        <aside className="editor-panel panel border-r p-3 overflow-auto grid content-start gap-4">
          <div className="grid grid-cols-3 gap-1">{([['pages', 'Страницы'], ['blocks', 'Добавить'], ['layers', 'Структура']] as const).map(([k, l]) => <button key={k} className={`${ltab === k ? 'btn-primary' : 'btn'} !px-1 !text-xs`} onClick={() => setLtab(k)}>{l}</button>)}</div>
          <div hidden={ltab !== 'pages'}><PageTemplates p={p} page={page} commit={commit} onDone={id => { setPageId(id); setSel(undefined) }} /><div className="flex items-center justify-between mb-2"><h2 className="text-xs text-zinc-500">Страницы</h2><button className="text-xs text-violet-300" onClick={addPage}>+ Добавить</button></div>
            <div className="grid gap-1">{p.pages.map(g => <button key={g.id} className={`text-left text-sm px-2 py-1.5 rounded-md truncate ${g.id === page.id ? 'bg-violet-600/30' : 'bg-zinc-900'}`} onClick={() => { setPageId(g.id); setSel(undefined) }}>{g.name} <span className="text-zinc-500">{g.path}</span></button>)}</div></div>
          <div hidden={ltab !== 'blocks'}><h2 className="text-xs text-zinc-500 mb-1">Блоки</h2><input className="input mb-2" placeholder="Поиск…" value={filter} onChange={e => setFilter(e.target.value)} /><p className="text-[11px] text-zinc-600 mb-2">Перетащите на страницу или нажмите, чтобы добавить после выбранного блока.</p>
            {GROUPS.map(gr => { const list = Object.entries(components).filter(([, c]) => c.group === gr && (c.label + c.hint).toLowerCase().includes(filter.toLowerCase())); return list.length ? <div key={gr} className="mb-2"><div className="text-[11px] text-zinc-600 mb-1">{gr}</div><div className="grid grid-cols-2 gap-1">{list.map(([t, c]) => <button key={t} title={c.hint} className="btn text-left touch-none cursor-grab" onPointerDown={palDown(t)} onPointerMove={palMove} onPointerUp={palUp}>{c.label}</button>)}</div></div> : null })}</div>
          <div hidden={ltab !== 'layers'}><h2 className="text-xs text-zinc-500 mb-2">Перетащите ⠿, чтобы поменять порядок</h2>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDrag}>
              <SortableContext items={page.blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
                <div className="grid gap-1">{page.blocks.map(b => <Row key={b.id} b={b} active={b.id === sel} onSel={() => setSel(b.id)} onDup={() => dupBlock(b.id)} onDel={() => delBlock(b.id)} />)}</div>
              </SortableContext>
            </DndContext></div>
        </aside>
        <main className="editor-canvas bg-[#09090c] overflow-auto p-4 flex justify-center relative">
          <div style={{ width: dw === '100%' ? '100%' : `${parseInt(dw) * zoom}px`, height: '100%', position: 'relative' }}>
            <iframe ref={frame} title="canvas" srcDoc={SHELL} onLoad={() => setReady(true)} style={{ position: 'absolute', top: 0, left: 0, width: dw === '100%' ? `${100 / zoom}%` : dw, height: `${100 / zoom}%`, transform: `scale(${zoom})`, transformOrigin: 'top left', backgroundColor: p.theme.bg }} className="rounded-lg border border-zinc-800" />
          </div>
          {hint && <div className="absolute bottom-3 inset-x-3 z-10 panel border border-violet-500/40 rounded-xl px-4 py-3 text-sm flex flex-wrap items-center gap-x-5 gap-y-1 shadow-xl">
            <span><b className="text-violet-300">1.</b> Нажмите на блок, чтобы изменить его справа</span><span><b className="text-violet-300">2.</b> Новые блоки добавляются слева</span><span><b className="text-violet-300">3.</b> «Просмотр» покажет сайт, «Опубликовать» выложит его</span>
            <button className="btn-primary ml-auto" onClick={() => { setHint(false); localStorage.setItem('binar-hint', 'off') }}>Понятно</button></div>}
          {conflict && <div className="absolute top-2 inset-x-4 z-10 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-100 text-sm px-4 py-2 flex items-center gap-3 flex-wrap">Кто-то другой изменил этот проект.<button className="btn" onClick={loadTheirs}>Загрузить их версию (свою вернёт «Отменить»)</button><button className="btn" onClick={keepMine}>Оставить мои</button></div>}
          {toast && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 panel border rounded-lg px-4 py-2 text-sm shadow-xl flex items-center gap-3">{toast.msg}{toast.page && <button className="btn-primary" onClick={() => { setPageId(toast.page!); setSel(undefined); setToast(null) }}>Открыть</button>}</div>}
        </main>
        <aside className="editor-panel panel border-l p-3 overflow-auto grid content-start gap-3">
          {block ? <>
            <div className="flex items-center justify-between"><h2 className="text-sm font-medium">{components[block.type]?.label}</h2><button className="text-xs text-red-400" onClick={() => delBlock(block.id)}>Удалить</button></div>
            <div className="grid grid-cols-3 gap-1"><button className="btn" onClick={() => moveBlock(block.id, -1)}>↑ Выше</button><button className="btn" onClick={() => moveBlock(block.id, 1)}>↓ Ниже</button><button className="btn" onClick={() => dupBlock(block.id)}>⧉ Копия</button></div>
            {block.ref ? <div className="rounded-md bg-violet-600/15 border border-violet-500/40 p-2 text-xs grid gap-1"><span>Общий блок: изменения видны на страницах: {pagesUsing}.</span><button className="btn w-fit" onClick={() => unlink(block)}>Отвязать (менять только здесь)</button></div>
              : ['navbar', 'footer', 'banner'].includes(block.type) && p.pages.length > 1 ? <button className="btn w-fit text-xs" onClick={() => share(block)} title="Identical sections on other pages are linked too">Общий для всех страниц</button> : null}
            <div className="flex gap-1">{(['content', 'style'] as const).map(t => <button key={t} className={`flex-1 ${rtab === t ? 'btn-primary' : 'btn'}`} onClick={() => setRtab(t)}>{t === 'content' ? 'Содержимое' : 'Оформление'}</button>)}</div>
            {rtab === 'content' ? <div className="grid gap-3">
              {components[block.type]?.fields.map(f => f.t === 'list'
                ? <div key={f.k} className="grid gap-1"><span className="text-xs text-zinc-400">{f.l}</span><ListEditor f={f} block={block} ctx={ctx} setProp={setProp} onDetail={makeDetail} /></div>
                : <label key={f.k} className="grid gap-1 text-xs text-zinc-400">{f.l}<SubInput s={f} value={block.props[f.k] ?? ''} ctx={ctx} path={f.k} onChange={v => setProp(f.k, v)} /></label>)}
              <div className="grid gap-1 border-t border-zinc-800 pt-3"><h2 className="text-xs text-zinc-500">Копировать или перенести</h2>
                <div className="flex gap-1">{p.pages.filter(g => g.id !== page.id).length ? <select className="input" id="sendto" defaultValue={p.pages.find(g => g.id !== page.id)?.id}>{p.pages.filter(g => g.id !== page.id).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select> : <span className="text-xs text-zinc-500">Сначала добавьте страницу.</span>}
                  <button className="btn" onClick={() => sendTo(block, (document.getElementById('sendto') as HTMLSelectElement).value, false)}>Копировать</button><button className="btn" onClick={() => sendTo(block, (document.getElementById('sendto') as HTMLSelectElement).value, true)}>Перенести</button></div></div>
            </div> : <StyleEditor style={block.style} set={setStyle} ctx={ctx} sel={block.id} />}
          </> : <div className="grid gap-2"><h2 className="text-xs text-zinc-500">Страница</h2>
            <label className="grid gap-1 text-xs text-zinc-400">Название в меню<input className="input" value={page.name} onChange={e => setPage('name', e.target.value)} /></label>
            <label className="grid gap-1 text-xs text-zinc-400">Адрес{isHome ? ' (главная)' : ''}<input key={page.id + page.path} className="input" disabled={isHome} defaultValue={page.path} onBlur={e => repath(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} /></label>
            <label className="grid gap-1 text-xs text-zinc-400">Заголовок для поиска<input className="input" value={page.title} placeholder={page.name} onChange={e => setPage('title', e.target.value)} /></label>
            <label className="grid gap-1 text-xs text-zinc-400">Описание для поиска<textarea className="input h-16" value={page.description} onChange={e => setPage('description', e.target.value)} /></label>
            <div className="flex gap-1"><button className="btn flex-1" onClick={dupPage}>Копия</button><button className="btn" disabled={isHome} onClick={() => movePage(-1)}>↑</button><button className="btn" disabled={isHome} onClick={() => movePage(1)}>↓</button><button className="btn flex-1" disabled={p.pages.length < 2} onClick={delPage}>Удалить</button></div>
            <p className="text-xs text-zinc-500">Нажмите на блок, чтобы изменить. Двойной клик по фото заменяет его, по тексту редактирует. Ctrl+C / Ctrl+V копирует блоки.</p></div>}
        </aside>
      </div>
      <section className="editor-dock panel border-t">
        <div className="flex gap-1 px-2 py-1">{tab('photos', `Фото (${p.assets.length})`)}{tab('code', `Код${edited.length ? ' ✎' : ''}`)}{tab('console', `Консоль${logs.some(l => l.lvl === 'error') ? ' ●' : ''}`)}</div>
        {panel === 'photos' && <PhotosPanel p={p} target={targetLabel} onApply={applyPhoto} onUpload={upload} onDelete={id => commit(q => ({ ...q, assets: q.assets.filter(x => x.id !== id) }))} />}
        {panel === 'code' && (
          <div className="h-72 grid grid-cols-[230px_1fr] border-t border-zinc-800">
            <ul className="border-r border-zinc-800 overflow-auto text-xs p-2 grid content-start gap-1">{Object.keys(files).sort().map(f => <li key={f}><button className={`w-full text-left px-2 py-1 rounded truncate ${f === file ? 'bg-violet-600/30' : ''}`} onClick={() => setFile(f)}>{edited.includes(f) ? '✎ ' : ''}{f}</button></li>)}</ul>
            <div className="grid grid-rows-[auto_1fr] min-h-0">
              {edited.includes(file) ? <div className="bg-amber-500/10 text-amber-300 text-xs px-3 py-1.5 flex items-center justify-between">Edited by hand: visual changes to this file are not applied. Use Site settings › Scripts and CSS for changes that never conflict.<button className="btn" onClick={() => { commit(q => { const o = { ...q.overrides }; delete o[file]; return { ...q, overrides: o } }); log(`Reset ${file} to generated code`) }}>Вернуть как было</button></div> : <div />}
              <Monaco theme="vs-dark" path={file} language={file.endsWith('.json') ? 'json' : file.endsWith('.css') ? 'css' : file.endsWith('.html') ? 'html' : file.endsWith('.md') ? 'markdown' : 'typescript'} value={files[file] ?? ''} onChange={v => { if (v !== undefined && v !== files[file]) commit(q => ({ ...q, overrides: { ...q.overrides, [file]: v } })) }} options={{ minimap: { enabled: false }, fontSize: 13 }} />
            </div>
          </div>)}
        {panel === 'console' && <div className="h-48 overflow-auto border-t border-zinc-800 p-2 font-mono text-xs grid content-start gap-0.5">{logs.length === 0 && <span className="text-zinc-500">No messages yet. Saves, exports and preview errors appear here.</span>}{logs.map((l, i) => <div key={i} className={l.lvl === 'error' ? 'text-red-400' : l.lvl === 'warn' ? 'text-amber-300' : 'text-zinc-400'}>{l.t} {l.msg}</div>)}</div>}
      </section>
      {previewHtml && <div className="fixed inset-0 z-[60] bg-zinc-950 flex flex-col">
        <div className="flex justify-center gap-2 p-2"><button className={previewPhone ? 'btn' : 'btn-primary'} onClick={() => setPreviewPhone(false)}>Компьютер</button><button className={previewPhone ? 'btn-primary' : 'btn'} onClick={() => setPreviewPhone(true)}>Телефон</button><button className="btn" onClick={() => setPreviewHtml('')}>Закрыть просмотр</button></div>
        <iframe title="Просмотр сайта" srcDoc={previewHtml} sandbox="allow-scripts" className="flex-1 mx-auto bg-white" style={{ width: previewPhone ? 390 : '100%', maxWidth: '100%' }} />
      </div>}
      {dlg === 'publish' && <PublishDialog p={p} onClose={() => setDlg('')} log={log} />}
      {dlg === 'share' && <ShareDialog p={p} role={role} onClose={() => setDlg('')} />}
      {dlg === 'inbox' && <InboxDialog p={p} onClose={() => setDlg('')} />}
      {dlg === 'history' && <VersionsDialog p={p} onClose={() => setDlg('')} onRestore={v => { commit(() => v); setSel(undefined); log('Version restored') }} />}
      {settings && <Settings p={p} commit={commit} ctx={{ p, addAsset }} onClose={() => setSettings(false)} onAddLanguage={addLang} onTranslate={translateLang} langNote={langNote} />}
      {drag && <div className="fixed z-50 pointer-events-none px-3 py-1.5 rounded-md bg-violet-600 text-sm shadow-lg" style={{ left: drag.x + 12, top: drag.y + 12 }}>{components[drag.type].label}</div>}
      {drop && <div className="fixed z-40 h-1 rounded bg-violet-500 pointer-events-none" style={{ left: drop.left, width: drop.width, top: drop.y - 2 }} />}
    </div>
  )
}
