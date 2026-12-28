export const isLight = () => { try { return localStorage.getItem('vwb-light') === 'true' } catch { return false } }
export function setLight(light: boolean) {
  document.documentElement.classList.toggle('light', light)
  try { localStorage.setItem('vwb-light', String(light)) } catch { /* storage is off */ }
}
