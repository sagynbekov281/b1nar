import type { Project } from './config'

const g = (css: string) => css
const A = 'var(--accent)', B = 'var(--bg)'
const mix = (p: number) => `color-mix(in srgb, ${A} ${p}%, transparent)`
export const backgrounds: [string, string][] = [
  ['Свечение сверху', `radial-gradient(ellipse at 50% 0%, ${mix(35)}, transparent 60%)`],
  ['Свечение снизу', `radial-gradient(ellipse at 50% 100%, ${mix(35)}, transparent 60%)`],
  ['Два пятна', `radial-gradient(circle at 10% 20%, ${mix(30)}, transparent 40%), radial-gradient(circle at 90% 80%, ${mix(30)}, transparent 40%)`],
  ['Угол слева', `linear-gradient(135deg, ${mix(30)}, transparent 55%)`],
  ['Угол справа', `linear-gradient(225deg, ${mix(30)}, transparent 55%)`],
  ['Мягкий переход', `linear-gradient(180deg, ${mix(20)}, transparent)`],
  ['Полоса', `linear-gradient(115deg, transparent 35%, ${mix(22)} 50%, transparent 65%)`],
  ['Аврора', `radial-gradient(ellipse at 20% 0%, #22d3ee44, transparent 50%), radial-gradient(ellipse at 80% 10%, #a855f744, transparent 50%)`],
  ['Закат', `linear-gradient(180deg, #f9731633, #db277722 40%, transparent)`],
  ['Океан', `linear-gradient(160deg, #0ea5e933, transparent 45%, #14b8a633)`],
  ['Лес', `linear-gradient(160deg, #16a34a33, transparent 50%, #65a30d22)`],
  ['Неон', `radial-gradient(circle at 0% 100%, #ec489955, transparent 45%), radial-gradient(circle at 100% 0%, #06b6d455, transparent 45%)`],
  ['Точки', `radial-gradient(${mix(35)} 1px, transparent 1.5px) 0 0 / 22px 22px`],
  ['Крупные точки', `radial-gradient(${mix(30)} 3px, transparent 4px) 0 0 / 48px 48px`],
  ['Сетка', `linear-gradient(${mix(14)} 1px, transparent 1px) 0 0 / 40px 40px, linear-gradient(90deg, ${mix(14)} 1px, transparent 1px) 0 0 / 40px 40px`],
  ['Линии', `repeating-linear-gradient(45deg, ${mix(10)} 0 2px, transparent 2px 18px)`],
  ['Полоски', `repeating-linear-gradient(90deg, ${mix(8)} 0 40px, transparent 40px 80px)`],
  ['Клетка', `repeating-conic-gradient(${mix(8)} 0 25%, transparent 0 50%) 0 0 / 48px 48px`],
  ['Круги', `repeating-radial-gradient(circle at 50% 0%, transparent 0 60px, ${mix(10)} 60px 62px)`],
  ['Лучи', `repeating-conic-gradient(from 0deg at 50% 0%, ${mix(12)} 0 6deg, transparent 6deg 18deg)`],
]
const MARK = '/*bg*/'
export const currentBackground = (p: Project) => p.site.css.split(MARK)[1] ?? ''
// value: a CSS background layer, a picture address, or '' to remove
export function setBackground(p: Project, value: string): Project {
  const rest = p.site.css.split(MARK).filter((_, i) => i !== 1).join('').trim()
  const layer = /^(https?:|data:image)/.test(value) ? `linear-gradient(color-mix(in srgb, ${B} 70%, transparent), color-mix(in srgb, ${B} 70%, transparent)), url("${value.replace(/["\\\n]/g, '')}") center / cover` : g(value)
  const css = value ? `${rest}\n${MARK}body{background:${layer}, ${B} !important;background-attachment:fixed !important}${MARK}` : rest
  return { ...p, site: { ...p.site, css } }
}
