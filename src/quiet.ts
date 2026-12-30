export type Quiet = { busy: boolean; night: boolean; from: string; to: string }
export const readQuiet = (): Quiet => { try { return { busy: false, night: false, from: '23:00', to: '08:00', ...JSON.parse(localStorage.getItem('binar-quiet') || '{}') } } catch { return { busy: false, night: false, from: '23:00', to: '08:00' } } }
// True while notifications must stay silent; hours may cross midnight
export function quiet(now = new Date()) {
  const q = readQuiet(), time = now.toTimeString().slice(0, 5)
  return q.busy || (q.night && (q.from <= q.to ? time >= q.from && time < q.to : time >= q.from || time < q.to))
}
