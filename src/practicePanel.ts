import { bindSwipe } from './input/swipe'
import { bindTap } from './input/tap'
import { Practice, strokes, timing, type Stroke } from './core/practice'
import { scripts } from './core/ball'
import type { GameEngine } from './engine/game'

const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
const select = (id: string) => document.querySelector<HTMLSelectElement>('#' + id)!
const panel = document.querySelector<HTMLElement>('#practice')!
const toggle = button('batting'),
  swing = button('swing')
const stroke = select('stroke'),
  script = select('script')
const outcome = document.querySelector('#outcome')!
const meter = document.querySelector<HTMLElement>('#meter')!
const needle = meter.querySelector('i')!
const canvas = document.querySelector('canvas')!

export function practicePanel(engine: () => GameEngine | undefined, active: () => boolean) {
  let observer: ((p: Practice) => void) | undefined
  let last: Practice | undefined
  let aim = 0,
    hand: 1 | -1 = 1
  for (const name of Object.keys(strokes)) stroke.add(new Option(name))
  for (const delivery of scripts) script.add(new Option(delivery.name))

  function direction(change = 0) {
    aim = Math.max(-60, Math.min(60, aim + change))
    const game = engine()
    if (game) { game.battingHand = hand; game.requestFrame() }
    const angle = strokes[stroke.value as Stroke][0] * hand + aim
    document.querySelector<HTMLOutputElement>('#aim')!.value = String(angle) + '°'
    document.querySelector<HTMLElement>('#bearing')!.style.transform = 'rotate(' + angle + 'deg)'
  }
  function draw(p: Practice) {
    const delta = p.tick - p.target
    // Hold the marker at the input tick throughout the follow-through.
    const marker = p.swing?.delta ?? delta
    needle.style.left = Math.max(0, Math.min(100, 72 + marker)) + '%'
    script.disabled = !p.result
    panel.classList.toggle('hit', p.marker >= 0 && p.tick - p.marker < 26)
    const grade = p.swing ? timing(p.swing.delta) : ''
    const label = [grade, p.impact, p.result].filter(Boolean).join(' · ')
    const message = label || (delta < -7 ? 'Watch the ball' : delta <= 6 ? 'Swing now' : 'Late')
    if (outcome.textContent !== message) outcome.textContent = message
    swing.disabled = !!p.swing && !p.result
    const next = p.result ? 'Next · Space' : p.swing ? 'Played' : 'Swing · Space'
    if (swing.textContent !== next) swing.textContent = next
    if (observer && p.result && last !== p) {
      last = p
      observer(p)
    }
  }
  function reset() {
    observer = undefined
    last = undefined
    const game = engine()
    game?.show()
    game?.select()
    panel.hidden = true
    document.querySelector('footer')!.hidden = false
    toggle.textContent = 'Batting practice'
  }
  function open() {
    if (!panel.hidden) return reset()
    panel.hidden = false
    panel.classList.remove('hit')
    script.disabled = false
    const game = engine()
    game?.show(new Practice(scripts[script.selectedIndex]!, game.radius), true)
    document.querySelector('footer')!.hidden = true
    toggle.textContent = 'Exit practice'
    outcome.textContent = 'Swing in green · Swipe to aim, loft or block'
    needle.style.left = '0%'
    swing.textContent = 'Bowl · Space'
    swing.disabled = false
    direction()
    canvas.focus()
  }
  toggle.onclick = open
  function play() {
    const game = engine()
    if (!game || !active() || panel.hidden) return
    const p = game.practice
    if (!p || game.waiting || p.result) {
      game.onPractice = draw
      const delivery = new Practice(scripts[script.selectedIndex]!, game.radius)
      game.show(delivery)
      draw(delivery)
    } else {
      p.play({ stroke: stroke.value as Stroke, aim, hand, power: Number(select('power').value) })
      draw(p)
    }
    canvas.focus()
  }
  bindTap(swing, play)
  script.onchange = () => {
    const game = engine()
    if (game?.waiting) game.show(new Practice(scripts[script.selectedIndex]!, game.radius), true)
  }
  stroke.onchange = () => direction()
  button('left').onclick = () => direction(-10)
  button('right').onclick = () => direction(10)
  button('hand').onclick = () => {
    hand = hand === 1 ? -1 : 1
    button('hand').textContent = hand === 1 ? 'Right hand' : 'Left hand'
    direction()
  }
  button('aid').onclick = () => {
    meter.hidden = !meter.hidden
    button('aid').textContent = meter.hidden ? 'Meter off' : 'Meter on'
  }
  bindSwipe(canvas, () => !panel.hidden && active() && !engine()?.practice?.swing, (gesture) => {
    if ('stroke' in gesture) stroke.value = gesture.stroke
    direction('aim' in gesture ? gesture.aim : 0)
  })
  window.addEventListener('keydown', (e) => {
    if (panel.hidden || !active() || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) play()
    }
    if (e.code === 'KeyA') direction(-10)
    if (e.code === 'KeyD') direction(10)
    if (e.code === 'KeyW' || e.code === 'KeyS') {
      stroke.value = e.code === 'KeyW' ? 'Lofted drive' : 'Defensive block'
      direction()
    }
  })
  return {
    reset,
    train(callback: (p: Practice) => void, index: number, handChoice: 1 | -1, shot: Stroke) {
      reset()
      observer = callback
      script.selectedIndex = index
      stroke.value = shot
      hand = handChoice
      button('hand').textContent = hand === 1 ? 'Right hand' : 'Left hand'
      aim = 0
      open()
    },
    get open() {
      return !panel.hidden
    }
  }
}
