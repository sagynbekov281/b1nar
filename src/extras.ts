import QRCode from 'qrcode'
import type { Project } from './engine/config'

export type Info = { phone: string; email: string; address: string; whatsapp: boolean }

// Puts the questionnaire answers everywhere they are used
export function applyInfo(p: Project, brand: string, info: Info): Project {
  const q = structuredClone(p)
  const fill = (type: string, props: Record<string, string>) => {
    if (brand && type === 'navbar') props.brand = brand
    if (brand && type === 'footer') props.text = `© 2026 ${brand}`
    if (type === 'contact') for (const k of ['phone', 'email', 'address'] as const) if (info[k]) props[k] = info[k]
  }
  Object.values(q.shared).forEach(s => fill(s.type, s.props))
  q.pages.forEach((g, i) => {
    g.blocks.forEach(b => fill(b.type, b.props))
    if (info.whatsapp && info.phone.replace(/\D/g, '').length >= 9) g.blocks.push({ id: `whatsapp${i + 1}`, type: 'whatsapp', style: {}, props: { phone: info.phone, text: 'Здравствуйте!', label: 'WhatsApp' } })
  })
  return q
}

const download = (href: string, name: string) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click() }

export async function downloadQr(url: string, name: string) {
  download(await QRCode.toDataURL(url, { width: 1024, margin: 2 }), `${name}-qr.png`)
}

export function downloadBackup(projects: Project[]) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(projects)], { type: 'application/json' }))
  download(url, `vwb-backup-${new Date().toISOString().slice(0, 10)}.json`)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
