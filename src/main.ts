import { audio, shell } from './presentation/shell'
import './presentation/interface.css'
import { studioPanel } from './characters/panel'
import { quickPanel } from './quickPanel'
import type { localPanel } from './localPanel'
import type { onlinePanel } from './online/panel'
import { tournamentPanel } from './tournamentPanel'
import type { careerPanel } from './careerPanel'
import { SaveManager } from './persistence/saves'
import { bowlingPanel } from './bowlingPanel'
import { bindTap } from './input/tap'
import { practicePanel } from './practicePanel'
import { GameEngine } from './engine/game'
import { presets, type View } from './camera/orbit'

const canvas = document.querySelector('canvas')!
const dialog = document.querySelector<HTMLDialogElement>('#overlay')!
const action = document.querySelector<HTMLButtonElement>('#action')!
const stats = document.querySelector<HTMLButtonElement>('#stats')!
const metrics = document.querySelector<HTMLElement>('#metrics')!
const views = document.querySelectorAll<HTMLButtonElement>('[data-view]')
let game: GameEngine | undefined
let mode: 'loading' | 'active' | 'paused' | 'failed' = 'loading'

const panel = practicePanel(
  () => game,
  () => mode === 'active'
)
const bowling = bowlingPanel(
  () => game,
  () => mode === 'active'
)
const quick = quickPanel(
  () => game,
  () => mode === 'active'
)
const saves = new SaveManager()
const tournament = tournamentPanel(quick.startCompetition, saves)
let trainingHand: 1 | -1 = 1
const careerButton = document.querySelector<HTMLButtonElement>('#career')!
let career: ReturnType<typeof careerPanel> | undefined
careerButton.onclick = async () => {
  const { careerPanel } = await import('./careerPanel')
  if (career) return
  career = careerPanel(saves, {
    engine: () => game,
    play: quick.startCompetition,
    tournament: (team) => { void tournament.openHub(team) },
    batting: {
      train: (award, index) => panel.train(award, index, trainingHand, 'Straight drive'),
      hand: (hand) => { trainingHand = hand },
      close: panel.reset
    },
    bowling: { train: bowling.train, close: bowling.exit }
  })
  careerButton.click()
}
const localButton = document.querySelector<HTMLButtonElement>('#localMultiplayer')!
let local: ReturnType<typeof localPanel> | undefined
localButton.onclick = async () => {
  const { localPanel } = await import('./localPanel')
  if (local) return
  local = localPanel(() => game)
  localButton.click()
}
const onlineButton = document.querySelector<HTMLButtonElement>('#onlineMultiplayer')!
let online: ReturnType<typeof onlinePanel> | undefined
onlineButton.onclick = async () => {
  const { onlinePanel } = await import('./online/panel')
  if (online || mode !== 'active') return
  online = onlinePanel(() => game)
  onlineButton.click()
}
const studio = studioPanel(() => game)
const presentation = shell(() => game)
function overlay(title: string, detail: string, label = '') {
  document.querySelector('#heading')!.textContent = title
  document.querySelector('#detail')!.textContent = detail
  document.getElementById('loadingProgress')!.hidden=title!=='Loading stadium…'
  action.hidden = !label
  action.textContent = label
  dialog.showModal()
  if (label) action.focus()
}

function fail(message: string) {
  mode = 'failed'
  overlay('Stadium unavailable', message, 'Retry')
}

function select(view: View) {
  game?.select(view)
  views.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view)))
}

async function load() {
  online?.reset()
  local?.reset()
  career?.reset()
  tournament.reset()
  studio.exit()
  quick.exit()
  bowling.exit()
  panel.reset()
  mode = 'loading'
  overlay('Loading stadium…', 'Feather Cricket')
  try {
    if (!game)
      game = new GameEngine(canvas, () => {
        game?.dispose()
        game = undefined
        fail('The graphics connection was lost. Reload the ground to continue.')
      })
    const name = await game.boot()
    document.querySelector('#name')!.textContent = name
    select('Pitch')
    mode = 'active'
    game.onSound = (cue) => audio.play(cue)
    presentation.ready()
    dialog.close()
    canvas.focus()
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return
    fail(error instanceof Error ? error.message : 'Unable to load the ground.')
  }
}

function pause() {
  if (mode === 'active') {
    mode = 'paused'
    game?.suspend('manual')
    overlay(
      'Paused',
      studio.open()
        ? 'Use Orbit and Zoom to inspect the rig.'
        : quick.open()
          ? 'Space to play. Arrows aim or move. R calls a run, X cancels, V dives. C catches, T throws, E changes ends.'
          : bowling.open()
            ? 'Choose a delivery, aim and set power. Use Space or the release button when the marker reaches green.'
            : panel.open
              ? 'Space bowls or swings. A and D aim. W lofts, S blocks. Swipe to aim or tap the controls.'
              : 'Drag to orbit the camera. Scroll or pinch to zoom. Use 1–3 to switch views and R to reset.',
      'Resume'
    )
  } else if (mode === 'paused') {
    game?.resume('manual')
    mode = 'active'
    dialog.close()
    canvas.focus()
  }
}

function report() {
  if (metrics.hidden || !game) return
  metrics.querySelector('pre')!.textContent = Object.entries({'audio ms':audio.scheduleMs.toFixed(3),...game.diagnostics()})
    .map(([key, value]) => key.padEnd(13) + value)
    .join('\n')
}

function diagnostics() {
  metrics.hidden = !metrics.hidden
  stats.setAttribute('aria-expanded', String(!metrics.hidden))
  report()
}

views.forEach((button) => {
  button.onclick = () => select(button.dataset.view as View)
})
document.querySelector<HTMLButtonElement>('#pause')!.onclick = pause
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => game?.select()
bindTap(document.querySelector<HTMLButtonElement>('#in')!, () => game?.zoom(-0.15))
bindTap(document.querySelector<HTMLButtonElement>('#out')!, () => game?.zoom(0.15))
document.querySelector<HTMLButtonElement>('#reload')!.onclick = load
stats.onclick = diagnostics
action.onclick = () => (mode === 'failed' ? void load() : pause())
dialog.oncancel = (event) => {
  event.preventDefault()
  if (dialog.dataset.panel === 'shell') dialog.close()
  else if (mode === 'paused') pause()
}

window.addEventListener('keydown', (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || mode !== 'active') return
  const view = (Object.keys(presets) as View[])[Number(event.key) - 1]
  if (online?.open() || local?.open() || career?.open() || tournament.open() || document.querySelector('#overlay[data-panel=shell][open]')) return
  if (game?.playback) {
    if (event.key === 'Escape') game.stopReplay()
    return
  }
  if (!studio.open() && !quick.open() && !bowling.open() && !panel.open && view) select(view)
  if (!studio.open() && !quick.open() && !bowling.open() && !panel.open && event.code === 'KeyR')
    game?.select()
  if (event.code === 'KeyI') diagnostics()
  if (event.key === 'Escape') {
    event.preventDefault()
    pause()
  }
})

const timer = window.setInterval(() => {
  report()
  presentation.report()
}, 170)
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return
  clearInterval(timer)
  game?.dispose()
})
void load()
