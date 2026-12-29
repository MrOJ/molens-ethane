import css from './style.css?inline'
import { coordinates, project, torsion, kind, ids, start, wrap, rad } from './geometry'
import { createScene } from './scene'
document.head.appendChild(document.createElement('style')).textContent = css
const el = (id: string) => document.getElementById(id)!
const text = (id: string, t: string) => (el(id).textContent = t)
const pressed = (id: string, flag: boolean) => el(id).setAttribute('aria-pressed', String(flag))
const icons: Record<string, string> = {
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17v.1',
  full: 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
  ball: 'M8 9l6-3M8 15l6 3M10 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M20 5a3 3 0 1 1-6 0a3 3 0 1 1 6 0M20 19a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  fill: 'M15 11a6 6 0 1 1-12 0a6 6 0 1 1 12 0M12 16a5 5 0 1 0 3-6M13 6a4 4 0 1 1 6 5',
  cube: 'M12 2L3 7V17L12 22L21 17V7ZM3 7L12 12L21 7M12 12V22',
  axis: 'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 1V6M12 18V23M1 12H6M18 12H23M12 12h.1',
  side: 'M12 3V21M4 6H8M4 6V18H8M16 6H20V18H16',
  spin: 'M5 7C-2 11 4 17 13 16L10 13M13 16L10 19M19 17C26 13 20 7 11 8L14 5M11 8L14 11',
  tag: 'M4 8H21M3 16H20M10 3L7 21M18 3L15 21',
  reset: 'M4 10a8.5 8.5 0 1 1 1 7M4 4V10H10',
  close: 'M6 6L18 18M18 6L6 18',
  swap: 'M3 8H20L16 4M21 16H4L8 20',
  minus: 'M5 12H19',
  plus: 'M5 12H19M12 5V19',
  play: 'M7 4L20 12L7 20Z',
  pause: 'M7 5H10V19H7ZM14 5H17V19H14Z',
}
const icon = (name: string) =>
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="' +
  (['play', 'pause'].includes(name) ? 'currentColor' : 'none') +
  '" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  icons[name] +
  '"/></svg>'
document.querySelectorAll<HTMLElement>('[data-icon]').forEach((b) => {
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon!))
  b.title = b.getAttribute('aria-label') || b.title
})
function initial() {
  return {
    angle: start,
    reverse: false,
    playing: false,
    spin: false,
    speed: 1,
    selected: '',
    fill: false,
    numbers: false,
    view: 'free',
  }
}
const state = initial()
const slider = el('rot') as HTMLInputElement
let exercise = -1,
  travel = 0,
  done = false
const seen = new Set<string>()
const tasks = [
  '分别选中一个碳原子和一个氢原子。',
  '调整旋转角度，使前后两组氢原子重叠。',
  '让前后两组三根键均匀错开。',
  '点击自动演示，连续转满一圈。',
]
function lesson() {
  if (exercise < 0) return
  if (state.selected) seen.add(state.selected[0])
  done =
    done ||
    [seen.size === 2, kind(state.angle) === '重叠式', kind(state.angle) === '交叉式', travel >= 360][
      exercise
    ]
  text('progress', '实验 ' + (exercise + 1) + ' / 4　' + (done ? '✓ 已完成' : ''))
  text(
    'instruction',
    tasks[exercise] + (exercise === 3 ? ' ' + Math.min(360, Math.floor(travel)) + '°' : ''),
  )
  ;(el('next') as HTMLButtonElement).disabled = !done
  text('next', exercise === 3 ? '结束' : '下一步')
}
function showLab(n: number) {
  exercise = n
  done = false
  travel = 0
  seen.clear()
  el('lesson').hidden = n < 0
  document.body.classList.toggle('lab', n >= 0)
  pressed('guide', n >= 0)
  if (n >= 0) {
    state.playing = false
    state.selected = ''
    if (n === 1) state.angle = 60
    if (n === 2) state.angle = 0
  }
  refresh()
}
const diagram = el('diagram')
diagram.innerHTML =
  '<circle r="133" fill="none" stroke="#263a51" stroke-dasharray="2 7"/><circle r="52" fill="#0e192b" stroke="#8796ac" stroke-width="2" id="ring"/><g id="rays"></g><g id="heads"></g>'
const hydrogens = ids.filter((id) => id[0] === 'H')
el('rays').innerHTML = hydrogens
  .map((id) => '<line id="ray' + id + '" stroke-linecap="round" stroke-width="3.5"/>')
  .join('')
el('heads').innerHTML =
  hydrogens
    .map(
      (id) =>
        '<g class="node" tabindex="0" role="button" aria-label="' +
        id +
        '" id="dot' +
        id +
        '"><circle r="16"/><text text-anchor="middle" y="1" dominant-baseline="middle"></text></g>',
    )
    .join('') + '<g id="core"><circle r="6" fill="#62e3ec"/></g>'
function pick(id: string) {
  state.selected = id === state.selected ? '' : id
  refresh()
}
for (const id of hydrogens) {
  const b = el('dot' + id)
  b.onclick = () => pick(id)
  b.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      pick(id)
    }
  }
}
function viewButtons() {
  for (const id of ['free', 'side', 'axial']) pressed(id, id === state.view)
  pressed('spin', state.spin)
}
el('model').addEventListener('webglcontextcreationerror', () => {
  el('fallback').hidden = false
})
const engine = createScene(el('model') as HTMLCanvasElement, pick, () => {
  state.view = ''
  state.spin = false
  viewButtons()
})
const clean = (n: number) => Number(n.toFixed(5))
const near = () => (state.reverse ? 'C2' : 'C1')
const far = () => (state.reverse ? 'C1' : 'C2')
function renderData() {
  const { angle, reverse, selected, fill, numbers } = state
  const p = coordinates(angle),
    map = project(p, reverse)
  engine.populate(p, fill, selected, numbers)
  for (const id of hydrogens) {
    const { a, front } = map[id]
    const x = Math.sin(a * rad),
      y = -Math.cos(a * rad)
    const r = front ? 79 : 118,
      node = el('dot' + id),
      line = el('ray' + id)
    const active = selected === id
    const color = front ? '#5ce0e6' : '#ffb274'
    node.setAttribute('transform', 'translate(' + x * r + ' ' + y * r + ')')
    node.setAttribute('color', color)
    node.classList.toggle('marked', active)
    node.setAttribute('aria-pressed', String(active))
    node.querySelector('text')!.textContent = numbers || active ? id : 'H'
    line.setAttribute('stroke', color)
    line.setAttribute('x1', String(x * (front ? 0 : 52)))
    line.setAttribute('y1', String(y * (front ? 0 : 52)))
    line.setAttribute('x2', String(x * r))
    line.setAttribute('y2', String(y * r))
  }
  el('ring').setAttribute('stroke', selected === far() ? '#fff' : '#8699b1')
  el('core').firstElementChild!.setAttribute('r', selected === near() ? '12' : '6')
  const rounded = Math.round(angle)
  slider.value = String(rounded)
  slider.style.setProperty('--progress', angle / 3.6 + '%')
  text('angle', rounded + '°')
  text('torsion', clean(torsion(p)) + '°')
  const phase = kind(angle)
  text('phase', phase)
  text(
    'explain',
    phase === '交叉式'
      ? '前后两组 C–H 键相互错开，沿碳碳键看，相邻投影相隔 60°。'
      : phase === '重叠式'
        ? '前后两组 C–H 键方向重合。内外两个 H 标记可分别点选。'
        : '两组 C–H 键正在错开。试着转到 60° 的整数倍，观察排列变化。',
  )
  pressed('eclipse', phase === '重叠式')
  pressed('stagger', phase === '交叉式')
  lesson()
}
function refresh() {
  renderData()
  viewButtons()
  pressed('numbers', state.numbers)
  pressed('ball', !state.fill)
  pressed('fill', state.fill)
  el('play').innerHTML =
    icon(state.playing ? 'pause' : 'play') + (state.playing ? '暂停演示' : '自动演示')
  text('speed', state.speed + '×')
  text('near', '前端 ' + near())
  text('far', '后端 ' + far())
  text('direction', near() + ' → ' + far())
  pressed('near', state.selected === near())
  pressed('far', state.selected === far())
  const id = state.selected
  el('selected').hidden = !id
  text(
    'atomInfo',
    id +
      ' · ' +
      (id[0] === 'C' ? '碳　连接 3 H + 1 C' : '氢　连接 ' + (Number(id[1]) < 4 ? 'C1' : 'C2')),
  )
}
function view(name: string) {
  state.view = name
  state.spin = false
  engine.view(name, state.reverse)
  viewButtons()
}
function setAngle(a: number) {
  if (exercise === 3 && !done) travel = 0
  state.playing = false
  state.angle = Math.max(0, Math.min(360, a))
  refresh()
}
function reset() {
  Object.assign(state, initial())
  view('free')
  showLab(-1)
}
function action(id: string, fn: () => void) {
  el(id).onclick = fn
}
for (const id of ['free', 'side', 'axial']) action(id, () => view(id))
action('ball', () => {
  state.fill = false
  refresh()
})
action('fill', () => {
  state.fill = true
  refresh()
})
action('reset', reset)
action('swap', () => {
  state.reverse = !state.reverse
  if (state.view === 'axial') view('axial')
  refresh()
})
action('near', () => pick(near()))
action('far', () => pick(far()))
action('ring', () => pick(far()))
action('core', () => pick(near()))
action('clear', () => pick(''))
action('numbers', () => {
  state.numbers = !state.numbers
  refresh()
})
action('spin', () => {
  state.view = ''
  state.spin = !state.spin
  viewButtons()
})
action('play', () => {
  state.playing = !state.playing
  refresh()
})
action('speed', () => {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 0.5 : 1
  refresh()
})
action('minus', () => setAngle(state.angle - 1))
action('plus', () => setAngle(state.angle + 1))
action('eclipse', () => setAngle(0))
action('stagger', () => setAngle(60))
slider.oninput = () => setAngle(slider.valueAsNumber)
slider.onpointerup = () => {
  const snap = Math.round(state.angle / 60) * 60
  if (Math.abs(snap - state.angle) <= 2) setAngle(snap)
}
for (let n = 0; n <= 360; n += 5) {
  const tick = document.createElement('i')
  tick.style.left = n / 3.6 + '%'
  tick.style.height = (n % 60 === 0 ? 12 : n % 15 === 0 ? 8 : 4) + 'px'
  el('ticks').append(tick)
  if (n % 60 === 0) {
    const b = document.createElement('button')
    b.textContent = n + '°'
    b.style.left = n / 3.6 + '%'
    b.onclick = () => setAngle(n)
    el('marks').append(b)
  }
}
action('guide', () => showLab(exercise < 0 ? 0 : -1))
action('exitLab', () => showLab(-1))
action('next', () => {
  if (done) showLab(exercise === 3 ? -1 : exercise + 1)
})
const manual = el('manual') as HTMLDialogElement
action('help', () => {
  state.playing = false
  refresh()
  manual.showModal()
})
action('closeHelp', () => manual.close())
action('full', async () => {
  if (document.fullscreenElement) {
    await document.exitFullscreen()
    return
  }
  try {
    await document.documentElement.requestFullscreen()
  } catch {
    document.body.classList.toggle('focus')
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.body.classList.remove('focus')
})
reset()
let last = performance.now(),
  carry = 0
function animate(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (state.playing) {
    carry += dt * 45 * state.speed
    const inc = Math.floor(carry)
    carry -= inc
    if (inc) {
      state.angle = wrap(state.angle + inc)
      if (exercise === 3) {
        travel += inc
        if (travel >= 360) {
          state.angle = wrap(state.angle - (travel - 360))
          state.playing = false
          refresh()
        }
      }
      renderData()
    }
  } else carry = 0
  engine.draw(now, dt, state.spin)
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
Object.assign(window, { molensReport: () => ({ ...state, ...engine.info(), exercise, done, travel }) })
