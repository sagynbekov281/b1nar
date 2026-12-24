type State = Record<string, number>
const moves: [string, string, State][] = [
  ['fade', 'Проявление', {}], ['slide-up', 'Снизу', { y: 32 }], ['down', 'Сверху', { y: -32 }], ['left', 'Слева', { x: -48 }], ['right', 'Справа', { x: 48 }],
  ['zoom', 'Приближение', { scale: -0.08 }], ['shrink', 'Отдаление', { scale: 0.08 }], ['turnl', 'Поворот влево', { rotate: -4 }], ['turnr', 'Поворот вправо', { rotate: 4 }],
  ['flipx', 'Переворот вниз', { rotateX: 25 }], ['flipy', 'Переворот вбок', { rotateY: 25 }], ['skew', 'Наклон', { skewX: 6 }],
  ['diagl', 'По диагонали слева', { x: -32, y: 32 }], ['diagr', 'По диагонали справа', { x: 32, y: 32 }],
  ['rise', 'Всплытие', { y: 48, scale: -0.06 }], ['swing', 'Качание', { x: 24, rotate: 5 }], ['door', 'Дверь', { x: -24, rotateY: 30 }],
]
const levels: [string, string, number][] = [['', '', 1], ['-soft', ', мягко', 0.5], ['-bold', ', сильно', 2]]
export const animations = moves.flatMap(([id, name, s]) => levels.map(([sfx, tail, k]) => ({
  id: id + sfx, name: name + tail,
  from: Object.fromEntries(Object.entries(s).map(([key, v]) => [key, key === 'scale' ? 1 + v * k : v * k])) as State,
})))
const transform = (s: State) => `perspective(900px) translate(${s.x ?? 0}px,${s.y ?? 0}px) scale(${s.scale ?? 1}) rotate(${s.rotate ?? 0}deg) rotateX(${s.rotateX ?? 0}deg) rotateY(${s.rotateY ?? 0}deg) skewX(${s.skewX ?? 0}deg)`
export const animCss = animations.map(a => `.pv-${a.id}{animation:k-${a.id} var(--d) both}@keyframes k-${a.id}{from{opacity:0;transform:${transform(a.from)}}}`).join('')
export const motionProps: Record<string, string> = Object.fromEntries(animations.map(a => {
  const to = Object.fromEntries(Object.keys(a.from).map(k => [k, k === 'scale' ? 1 : 0]))
  return [a.id, `initial={${JSON.stringify({ opacity: 0, ...a.from })}} whileInView={${JSON.stringify({ opacity: 1, ...to })}}`]
}))
