import { BenchmarkRun } from './presentation/benchmark'
import { audio, shell } from './presentation/shell'
import './presentation/interface.css'
import type { studioPanel } from './characters/panel'
import type { quickPanel } from './quickPanel'
import type { localPanel } from './localPanel'
import type { onlinePanel } from './online/panel'
import type { tournamentPanel } from './tournamentPanel'
import type { careerPanel } from './careerPanel'
import type { SaveManager } from './persistence/saves'
import { bowlingPanel } from './bowlingPanel'
import { bindTap } from './input/tap'
import { practicePanel } from './practicePanel'
import { AssetManager } from './engine/assets'
import type { GameEngine } from './engine/game'
import { presets, type View } from './camera/orbit'

const canvas = document.querySelector('canvas')!
const dialog = document.querySelector<HTMLDialogElement>('#overlay')!
const action = document.querySelector<HTMLButtonElement>('#action')!
const stats = document.querySelector<HTMLButtonElement>('#stats')!
const metrics = document.querySelector<HTMLElement>('#metrics')!
const views = document.querySelectorAll<HTMLButtonElement>('[data-view]')
const assets = new AssetManager()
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
let saves: SaveManager | undefined
async function getSaves() {
  const { SaveManager } = await import('./persistence/saves')
  return saves ??= new SaveManager()
}
let quick: ReturnType<typeof quickPanel> | undefined
let quickLoading: Promise<ReturnType<typeof quickPanel>> | undefined
let tournament: ReturnType<typeof tournamentPanel> | undefined
let studio: ReturnType<typeof studioPanel> | undefined
let career: ReturnType<typeof careerPanel> | undefined
let local: ReturnType<typeof localPanel> | undefined
let online: ReturnType<typeof onlinePanel> | undefined
let trainingHand: 1 | -1 = 1

function matchRenderer() {
  return import('./engine/scene').then(m => m.prepareMatchRenderer())
}
function studioRenderer() {
  return import('./engine/scene').then(m => m.prepareStudioRenderer())
}
function getQuick() {
  if (quick) return Promise.resolve(quick)
  quickLoading ??= Promise.all([import('./quickPanel'), matchRenderer()])
    .then(([m]) => quick = m.quickPanel(() => game, () => mode === 'active'))
    .finally(() => { quickLoading = undefined })
  return quickLoading
}

function lazyButton(id: string, initialize: () => Promise<unknown>) {
  const button = document.querySelector<HTMLButtonElement>('#' + id)!
  const launch = async () => {
    if (mode !== 'active' || button.getAttribute('aria-busy') === 'true') return
    button.setAttribute('aria-busy', 'true')
    try {
      await initialize()
      if (mode === 'active' && button.onclick !== launch) button.click()
    } catch {
      fail('This game mode could not load. Retry or refresh the page and try again.')
    } finally {
      button.removeAttribute('aria-busy')
    }
  }
  button.onclick = launch
}

lazyButton('quick', getQuick)
lazyButton('birds', async () => {
  const [m] = await Promise.all([import('./characters/panel'), studioRenderer()])
  studio = m.studioPanel(() => game)
})
async function getTournament() {
  if (tournament) return tournament
  const [m, match, store] = await Promise.all([import('./tournamentPanel'), getQuick(), getSaves()])
  return tournament ??= m.tournamentPanel(match.startCompetition, store)
}
lazyButton('tournaments', getTournament)
lazyButton('career', async () => {
  const [m, match, store] = await Promise.all([import('./careerPanel'), getQuick(), getSaves(), studioRenderer()])
  career = m.careerPanel(store, {
    engine: () => game,
    play: match.startCompetition,
    tournament: (team) => { void getTournament().then(hub => hub.openHub(team)).catch(() => fail('The tournament hub could not load.')) },
    batting: {
      train: (award, index) => panel.train(award, index, trainingHand, 'Straight drive'),
      hand: (hand) => { trainingHand = hand },
      close: panel.reset
    },
    bowling: { train: bowling.train, close: bowling.exit }
  })
})
lazyButton('localMultiplayer', async () => {
  const [m] = await Promise.all([import('./localPanel'), matchRenderer()])
  local = m.localPanel(() => game)
})
lazyButton('onlineMultiplayer', async () => {
  const [m] = await Promise.all([import('./online/panel'), matchRenderer()])
  online = m.onlinePanel(() => game)
})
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
  tournament?.reset()
  studio?.exit()
  quick?.exit()
  bowling.exit()
  panel.reset()
  mode = 'loading'
  overlay('Loading stadium…', 'Feather Cricket')
  const preload = new AbortController()
  try {
    // The first critical data request can run while the renderer module downloads.
    const [{ GameEngine }] = await Promise.all([
      import('./engine/game'),
      game ? undefined : assets.acquire('feather-arena', preload.signal)
    ])
    if (!game)
      game = new GameEngine(canvas, () => {
        game?.dispose()
        game = undefined
        fail('The graphics connection was lost. Reload the ground to continue.')
      }, assets)
    const name = await game.boot()
    document.querySelector('#name')!.textContent = name
    select('Pitch')
    mode = 'active'
    game.showDiagnostics(!metrics.hidden)
    game.onSound = (cue) => audio.play(cue)
    presentation.ready()
    dialog.close()
    game.startupMs ??= performance.now()
    canvas.focus()
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return
    fail(error instanceof Error ? error.message : 'Unable to load the ground.')
  } finally {
    preload.abort()
  }
}

function pause() {
  if (mode === 'active') {
    mode = 'paused'
    game?.suspend('manual')
    overlay(
      'Paused',
      studio?.open()
        ? 'Use Orbit and Zoom to inspect the rig.'
        : quick?.open()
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

const benchStart = document.querySelector<HTMLButtonElement>('#benchStart')!
const benchStop = document.querySelector<HTMLButtonElement>('#benchStop')!
const benchExport = document.querySelector<HTMLButtonElement>('#benchExport')!
const benchStatus = document.querySelector<HTMLOutputElement>('#benchStatus')!
const benchResult = document.querySelector<HTMLDetailsElement>('#benchResult')!
let result: ReturnType<GameEngine['exportBenchmark']> | undefined
let recordedRun: BenchmarkRun | undefined

benchStart.onclick = () => {
  if (game) game.benchmark = new BenchmarkRun(performance.now())
  report()
}
benchStop.onclick = () => {
  game?.benchmark?.stop(performance.now())
  report()
}
benchExport.onclick = () => {
  if (!result) return
  const file = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = 'feather-performance.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
document.querySelector('#quick')!.addEventListener('click', () => game?.markMatchIntent(), true)

function report() {
  if (metrics.hidden || !game) return
  metrics.querySelector('pre')!.textContent = Object.entries({'audio ms':audio.scheduleMs.toFixed(3),...game.diagnostics()})
    .map(([key, value]) => key.padEnd(Math.max(13, key.length + 1)) + value)
    .join('\n')
  const run = game.benchmark
  benchStart.disabled = !!run?.running
  benchStop.disabled = !run?.running
  benchExport.disabled = !run || run.running
  const label = run?.running ? 'Recording active play' : run ? 'Recording ready' : ''
  if (benchStatus.value !== label) benchStatus.value = label
  benchResult.hidden = benchExport.disabled
  if (!run || run.running || run === recordedRun) return
  recordedRun = run
  result = game.exportBenchmark()
  const sample = result.sampling!
  const format = (value: number | null) => value === null ? '—' : value.toFixed(2)
  const { p50, p95, p99 } = sample.frameMs
  const graph = sample.recentFrameMs.map(ms => '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(ms / 8))]).join('')
  benchResult.querySelector('.benchmark-summary')!.textContent = [
    `Time          ${(sample.durationMs / 1000).toFixed(1)} s`,
    `Active FPS    ${format(sample.activeFps)}`,
    `p50/95/99 ms  ${[p50, p95, p99].map(format).join(' / ')}`,
    `Frame graph   ${graph || '—'}`,
    `Graphics      ${result.preset}`,
    `Framebuffer   ${result.framebuffer.width} × ${result.framebuffer.height}`,
    `Startup ms    ${format(result.startupMs)}`,
    `Match load ms ${format(result.matchEntryMs)}`,
    `CPU tick ms   ${format(sample.simulationMsPerTick)}`,
    `CPU render ms ${format(sample.renderMsPerFrame)}`,
    `Frames >50 ms ${sample.longFrames.over50Ms}`,
    ...Object.entries(result.resources).map(([key, value]) => key.padEnd(14) + value),
    ...Object.entries(result.network ?? {}).map(([key, value]) => key.padEnd(14) + value)
  ].join('\n')
}

function diagnostics() {
  metrics.hidden = !metrics.hidden
  stats.setAttribute('aria-expanded', String(!metrics.hidden))
  game?.showDiagnostics(!metrics.hidden)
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
  if (online?.open() && event.code === 'KeyI') { diagnostics(); return }
  if (online?.open() || local?.open() || career?.open() || tournament?.open() || document.querySelector('#overlay[data-panel=shell][open]')) return
  if (game?.playback) {
    if (event.key === 'Escape') game.stopReplay()
    return
  }
  if (!studio?.open() && !quick?.open() && !bowling.open() && !panel.open && view) select(view)
  if (!studio?.open() && !quick?.open() && !bowling.open() && !panel.open && event.code === 'KeyR')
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
