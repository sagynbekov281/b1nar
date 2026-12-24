import type { Project } from './engine/config'

const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

// Heavy pictures, small text and colors that are hard to read
export function quality(p: Project): string[] {
  const out: string[] = []
  const { bg, text, accent } = p.theme
  if (contrast(bg, text) < 4.5) out.push('Текст плохо читается на этом фоне')
  if (contrast(accent, '#ffffff') < 3) out.push('Белый текст плохо виден на кнопках: сделайте цвет кнопок темнее')
  for (const g of p.pages) for (const b of g.blocks) {
    if (Object.values(b.props).some(v => v.includes('data:image') && v.length > 500_000)) out.push(`${g.name}: тяжёлое фото в блоке «${b.type}», уменьшите его`)
    if (b.type === 'float' && Number(b.props.size) < 14) out.push(`${g.name}: мелкий текст, на телефоне не прочитать`)
  }
  return out
}

// Main color of a logo: the most frequent saturated color
export async function logoColors(file: File): Promise<{ logo: string; accent: string; bg: string; text: string }> {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 400 / img.width), c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k))
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, c.width, c.height)
  const d = ctx.getImageData(0, 0, c.width, c.height).data, seen = new Map<string, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]
    if (a < 200 || Math.max(r, g, b) - Math.min(r, g, b) < 40) continue
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`, s = seen.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    seen.set(key, { n: s.n + 1, r: s.r + r, g: s.g + g, b: s.b + b })
  }
  const top = [...seen.values()].sort((a, b) => b.n - a.n)[0]
  let rgb = top ? [top.r / top.n, top.g / top.n, top.b / top.n] : [55, 65, 81]
  const hex = (v: number[]) => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('')
  while (contrast(hex(rgb), '#ffffff') < 4.5) rgb = rgb.map(x => x * 0.9)
  return { logo: c.toDataURL('image/png'), accent: hex(rgb), bg: hex(rgb.map(x => 255 - (255 - x) * 0.04)), text: hex(rgb.map(x => x * 0.18)) }
}
