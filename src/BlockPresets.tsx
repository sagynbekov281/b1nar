// One click looks for the selected block
const PRESETS: [string, Record<string, string>][] = [
  ['Акцент', { bg: 'var(--accent)', fg: '#ffffff', bgimg: '' }],
  ['Тёмный', { bg: '#0f0f14', fg: '#f5f5f7', bgimg: '' }],
  ['Светлый', { bg: '#ffffff', fg: '#17171c', bgimg: '' }],
  ['Мягкий', { bg: '#f4f1fb', fg: '#241b3d', bgimg: '' }],
  ['По центру', { align: 'center' }],
  ['Слева', { align: 'left' }],
  ['Больше воздуха', { py: '96' }],
  ['Компактно', { py: '16' }],
  ['Карточка', { radius: '24', shadow: 'lg', mt: '24', mb: '24', w: '1100' }],
  ['Появление', { anim: 'slide-up' }],
  ['Как было', { bg: '', fg: '', bgimg: '', align: '', py: '', radius: '', shadow: '', mt: '', mb: '', w: '', anim: '' }],
]

export default function BlockPresets({ apply }: { apply: (style: Record<string, string>) => void }) {
  return <div className="grid gap-1"><span className="text-xs text-zinc-500">Быстрое оформление</span>
    <div className="flex flex-wrap gap-1">{PRESETS.map(([name, style]) => <button key={name} className="btn !text-xs !px-2" onClick={() => apply(style)}>{name}</button>)}</div></div>
}
