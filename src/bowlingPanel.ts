import { Bowling, centreTick, type Stage } from './core/bowling'
import { deliveries, pitchPoint, type Target } from './core/delivery'
import type { GameEngine } from './engine/game'
import { bindTap } from './input/tap'

const el = (id: string) => document.getElementById(id)!
const button = (id: string) => el(id) as HTMLButtonElement
const canvas = document.querySelector('canvas')!
const menu = el('variation') as HTMLSelectElement
const slider = el('strength') as HTMLInputElement
const action = button('execute')
const coords = (p: Target) => p.x.toFixed(2) + ' / ' + p.z.toFixed(2) + ' m'
const text = (id: string, value: string) => {
  if (el(id).textContent !== value) el(id).textContent = value
}
const labels: Record<Stage, string> = {
  IDLE: 'Start',
  DELIVERY_SELECTION: 'Aim',
  TARGET_SELECTION: 'Lock target',
  POWER_SELECTION: 'Run up',
  RUN_UP: 'Get ready',
  RELEASE_WINDOW: 'Release',
  BALL_RELEASED: 'Released',
  BALL_IN_FLIGHT: 'In flight',
  DELIVERY_RESOLUTION: 'Checking',
  FEEDBACK: 'Result',
  READY_FOR_NEXT_DELIVERY: 'Next ball'
}

export function bowlingPanel(engine: () => GameEngine | undefined, active: () => boolean) {
  const p = new Bowling()
  let observer: ((ball: Bowling) => void) | undefined
  let last: Bowling['history'][number] | undefined
  const open = () => !el('drill').hidden
  for (const d of deliveries) menu.add(new Option(d.name))
  function draw() {
    const state = p.state
    el('drill').dataset.state = state
    menu.selectedIndex = p.index
    menu.disabled = !p.aiming
    slider.disabled = state !== 'POWER_SELECTION'
    slider.value = String(Math.round(100 * p.power))
    const display = el('effort').querySelector('span')!
    if (display.textContent !== slider.value + '%') display.textContent = slider.value + '%'
    const timing = state === 'RUN_UP' || state === 'RELEASE_WINDOW'
    el('effort').hidden = timing
    el('release').hidden = !timing
    el('release').querySelector('i')!.style.left =
      (state === 'RUN_UP' ? 0 : (50 * p.age) / centreTick) + '%'
    action.disabled = p.moving && state !== 'RELEASE_WINDOW'
    text('execute', labels[state])
    const ready = state === 'READY_FOR_NEXT_DELIVERY' || state === 'FEEDBACK'
    const result = p.history[0]
    const message =
      ready && result
        ? [
            result.grade,
            p.wicket ? 'Wicket contact' : 'Past stumps',
            result.error.toFixed(2) + ' m off target'
          ].join(' · ')
        : p.ball
          ? p.grade + ' · ' + (p.wicket ? 'Wicket contact' : p.landing ? 'Bounced' : 'In flight')
          : p.aiming
            ? 'Tap the pitch or use arrows to aim'
            : state === 'POWER_SELECTION'
              ? 'Set power · higher effort costs accuracy'
              : state === 'RUN_UP'
                ? 'Run-up · wait for the marker'
                : 'Release in the green'
    text('message', message)
    const marks = el('marks')
    const html =
      'Target X / Z ' + coords(p.aim) + (p.landing ? ' · <b>Actual ' + coords(p.landing) + '</b>' : '')
    if (marks.innerHTML !== html) marks.innerHTML = html
    text('velocity', p.speed ? p.speed.toFixed(1) + ' km/h' : '— km/h')
    const percent = Math.round((p.energy * 100) / p.bowler.stamina)
    text('energy', percent + '%')
    ;(el('reserve') as HTMLMeterElement).value = percent
    text(
      'summary',
      p.count +
        (p.count === 1 ? ' ball · ' : ' balls · ') +
        p.perfect +
        ' perfect\n' +
        p.wickets +
        (p.wickets === 1 ? ' wicket contact' : ' wicket contacts') +
        '\nMean ' +
        (p.totalSpeed / (p.count || 1)).toFixed(1) +
        ' km/h\nMean error ' +
        (p.totalError / (p.count || 1)).toFixed(2) +
        ' m'
    )
    const history = p.history
      .map(
        (r) =>
          '<li>' +
          r.name +
          ' · ' +
          r.grade +
          ' · ' +
          r.speed.toFixed(1) +
          ' km/h · ' +
          r.error.toFixed(2) +
          ' m' +
          (r.wicket ? ' · Stumps' : '') +
          '</li>'
      )
      .join('')
    if (el('history').innerHTML !== history) el('history').innerHTML = history
    text('guide', p.assistance ? 'Guide on' : 'Guide off')
    button('guide').disabled = !p.aiming && state !== 'POWER_SELECTION'
    if (observer && ready && result && result !== last) {
      last = result
      observer(p)
    }
  }
  function refresh() {
    engine()?.showBowling(p)
    draw()
  }
  function exit() {
    observer = undefined
    last = undefined
    if (!open()) return
    p.exit()
    el('drill').hidden = true
    document.querySelector('footer')!.hidden = false
    engine()?.showBowling()
    text('bowling', 'Bowling practice')
    canvas.focus()
  }
  function reset() {
    p.reset()
    el('scorecard').querySelector('details')!.open = false
    refresh()
    canvas.focus()
  }
  function start() {
    if (open()) return exit()
    const game = engine()
    if (!game) return
    game.onBowling = draw
    el('drill').hidden = false
    document.querySelector('footer')!.hidden = true
    text('bowling', 'Exit bowling')
    reset()
  }
  bindTap(button('bowling'), start)
  function confirm() {
    if (!open() || !active()) return
    p.confirm()
    refresh()
    canvas.focus()
  }
  bindTap(action, confirm)
  bindTap(button('restart'), reset)
  bindTap(button('guide'), () => {
    p.assistance = !p.assistance
    refresh()
  })
  menu.onchange = () => {
    p.select(menu.selectedIndex)
    refresh()
    canvas.focus()
  }
  slider.oninput = () => {
    p.setPower(slider.valueAsNumber)
    refresh()
  }
  function point(e: PointerEvent) {
    if (!open() || !active() || !p.aiming || !e.isPrimary) return
    const r = canvas.getBoundingClientRect()
    const aim = pitchPoint(
      (e.clientX - r.left) / r.width,
      (e.clientY - r.top) / r.height,
      r.width / r.height
    )
    p.move(aim.x, aim.z)
    refresh()
  }
  canvas.addEventListener('pointerdown', point)
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons === 1) point(e)
  })
  window.addEventListener('keydown', (e) => {
    if (!open() || !active() || e.ctrlKey || e.metaKey || e.altKey) return
    const key = e.code
    if (key === 'Space') {
      e.preventDefault()
      if (!e.repeat) confirm()
      return
    }
    if (e.target === menu && key.startsWith('Arrow')) return
    const index = [
      'Digit1',
      'Digit2',
      'Digit3',
      'Digit4',
      'Digit5',
      'Digit6',
      'Digit7',
      'Digit8',
      'Digit9',
      'Digit0',
      'Minus',
      'Equal'
    ].indexOf(key)
    const dx = Number(['KeyA', 'ArrowLeft'].includes(key)) - Number(['KeyD', 'ArrowRight'].includes(key))
    const dz = Number(['KeyS', 'ArrowDown'].includes(key)) - Number(['KeyW', 'ArrowUp'].includes(key))
    if (index >= 0) p.select(index)
    else if (dx || dz) {
      if (p.aiming) p.move(p.aim.x + dx * 0.1, p.aim.z + dz * 0.25)
      else p.setPower(p.power * 100 - 5 * (dx + dz))
    } else return
    e.preventDefault()
    refresh()
  })
  return {
    exit, open,
    train(callback: (p: Bowling) => void, index: number) {
      exit()
      observer = callback
      start()
      p.select(index)
      refresh()
    }
  }
}
