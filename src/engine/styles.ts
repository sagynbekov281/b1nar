import { fonts } from './registry'
import type { Project } from './config'

const f = (label: string) => fonts.find(x => x.label === label)!.value
const make = (id: string, name: string, bg: string, text: string, accent: string, head: string, font: string, radius: string, density: string) =>
  ({ id, name, theme: { bg, text, accent, head: f(head), font: f(font), radius, density } })

export const designStyles = [
  make('night', 'Ночь', '#0c0a14', '#f3f0ff', '#8b5cf6', 'Space Grotesk', 'Inter', 'soft', 'normal'),
  make('snow', 'Светлый', '#ffffff', '#111827', '#2563eb', 'Inter', 'Inter', 'soft', 'normal'),
  make('editorial', 'Журнал', '#faf7f2', '#221c16', '#9a3412', 'Playfair Display', 'Lora', 'sharp', 'airy'),
  make('mountain', 'Горы', '#10201c', '#eaf3ee', '#2f9e72', 'Montserrat', 'DM Sans', 'soft', 'airy'),
  make('candy', 'Яркий', '#fff1f6', '#3b0a22', '#db2777', 'Poppins', 'Poppins', 'round', 'normal'),
  make('sea', 'Море', '#eef9fc', '#073042', '#0e7490', 'Raleway', 'DM Sans', 'round', 'airy'),
  make('gold', 'Премиум', '#121110', '#f4efe4', '#a8842c', 'DM Serif Display', 'DM Sans', 'sharp', 'airy'),
  make('strict', 'Деловой', '#f4f5f7', '#1f2937', '#334155', 'DM Sans', 'Inter', 'sharp', 'compact'),
  make('rose', 'Роза', '#fff5f5', '#3f1d1d', '#e11d48', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('mint', 'Мята', '#f0fdf8', '#063b2c', '#059669', 'Poppins', 'DM Sans', 'round', 'airy'),
  make('lavender', 'Лаванда', '#f6f3ff', '#2a1a55', '#7c3aed', 'Playfair Display', 'Lora', 'sharp', 'compact'),
  make('sun', 'Солнце', '#fffbea', '#3a2a05', '#b45309', 'Space Grotesk', 'Inter', 'soft', 'normal'),
  make('peach', 'Персик', '#fff4ec', '#43200f', '#ea580c', 'Montserrat', 'Inter', 'round', 'airy'),
  make('sky', 'Небо', '#f0f7ff', '#0b2545', '#0284c7', 'Poppins', 'DM Sans', 'sharp', 'compact'),
  make('graphite', 'Графит', '#1c1d21', '#ececf0', '#38bdf8', 'Playfair Display', 'Lora', 'soft', 'normal'),
  make('wine', 'Вино', '#1f0d13', '#f8e9ee', '#e0527a', 'Space Grotesk', 'Inter', 'round', 'airy'),
  make('ocean', 'Океан', '#061a2b', '#e6f4ff', '#22b8cf', 'Montserrat', 'Inter', 'sharp', 'compact'),
  make('forest', 'Лес', '#0f1a10', '#ecf5e9', '#74b816', 'Poppins', 'DM Sans', 'soft', 'normal'),
  make('coffee', 'Кофе', '#211914', '#f3e9df', '#c98a52', 'Playfair Display', 'Lora', 'round', 'airy'),
  make('neon', 'Неон', '#0a0a12', '#f5f5ff', '#e64980', 'Space Grotesk', 'Inter', 'sharp', 'compact'),
  make('sand', 'Песок', '#f3ede2', '#2e2619', '#8a6a2f', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('ink', 'Чернила', '#111a3a', '#eef1ff', '#7c8cff', 'Poppins', 'DM Sans', 'round', 'airy'),
  make('mono', 'Чёрно-белый', '#ffffff', '#000000', '#000000', 'Playfair Display', 'Lora', 'sharp', 'compact'),
  make('amber', 'Янтарь', '#17120a', '#fbf1dc', '#d99a1e', 'Space Grotesk', 'Inter', 'soft', 'normal'),
  make('berry', 'Ягода', '#fdf2f8', '#4a044e', '#a21caf', 'Poppins', 'Inter', 'round', 'airy'),
  make('steel', 'Сталь', '#0f172a', '#e2e8f0', '#f59e0b', 'Space Grotesk', 'Inter', 'sharp', 'compact'),
  make('olive', 'Олива', '#f7f7ec', '#2c2f14', '#657a1f', 'DM Serif Display', 'DM Sans', 'soft', 'airy'),
  make('brick', 'Кирпич', '#fbf5f2', '#33170f', '#c2410c', 'Montserrat', 'DM Sans', 'sharp', 'normal'),
  make('aqua', 'Аква', '#ecfeff', '#083344', '#0891b2', 'Raleway', 'Inter', 'round', 'normal'),
  make('plum', 'Слива', '#1e1033', '#f3e8ff', '#c084fc', 'Playfair Display', 'Lora', 'soft', 'airy'),
  make('paper', 'Бумага', '#fcfcf9', '#222222', '#b91c1c', 'Lora', 'Lora', 'sharp', 'airy'),
  make('lime', 'Лайм', '#101410', '#f1ffe8', '#4d7c0f', 'Space Grotesk', 'DM Sans', 'round', 'compact'),
  make('cherry', 'Вишня', '#2a0a10', '#ffeef0', '#e11d48', 'Playfair Display', 'Inter', 'soft', 'normal'),
  make('cloud', 'Облако', '#eef2ff', '#1e1b4b', '#4f46e5', 'Poppins', 'DM Sans', 'round', 'airy'),
  make('tulip', 'Тюльпан', '#fff7f7', '#3b0d16', '#be123c', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('tea', 'Зелёный чай', '#f4f9f1', '#1f2e14', '#3f6212', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('night2', 'Полночь', '#070b18', '#e5e9ff', '#6366f1', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('clay', 'Глина', '#f7efe9', '#3a2418', '#9a3412', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('ice', 'Лёд', '#f5fbff', '#0c2a3e', '#0369a1', 'Montserrat', 'Inter', 'soft', 'normal'),
  make('choco', 'Шоколад', '#1c1210', '#f6e7df', '#c2703d', 'Montserrat', 'Inter', 'soft', 'normal'),
]

export const applyStyle = (p: Project, id: string): Project => {
  const s = designStyles.find(x => x.id === id)
  return s ? { ...p, theme: { ...p.theme, ...s.theme } } : p
}
