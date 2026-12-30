import { venuePanel } from './venuePanel'
import { flagship, cameraNames, type Camera } from './core/venues'
import { axes } from './core/environment'
import { franchises } from './franchises'
import { club, player } from './core/teams/clubs'
import './quick.css'
import { QuickMatch, defaults } from './core/quick/game'
import { levels } from './core/quick/ai'
import { formations, type Formation } from './core/quick/field'
import { formats, type Format } from './core/rules/competition'
import { strokes, type Stroke, timing } from './core/practice'
import { clamp, pitchPoint, deliveries } from './core/delivery'
import type { GameEngine } from './engine/game'
import { bindTap } from './input/tap'

const el = (id: string) => document.getElementById(id)!
const select = (id: string) => el(id) as HTMLSelectElement
const button = (id: string) => el(id) as HTMLButtonElement
function options(id: string, list: readonly string[], value?: string) {
  for (const name of list) select(id).add(new Option(name, name))
  if (value) select(id).value = value
}
function label(id: string, value: string) {
  if (el(id).textContent !== value) el(id).textContent = value
}
function result(g: QuickMatch) {
  const r = g.snapshot.result
  return !r
    ? 'Match in progress'
    : r.winner
      ? club(r.winner).name +
        ' won by ' +
        r.margin +
        ' ' +
        (r.margin === 1 ? r.kind.slice(0, -1) : r.kind)
      : 'Match tied'
}
function scorecard(g: QuickMatch) {
  label('cardTitle', result(g))
  el('cards').innerHTML = g.snapshot.innings
    .map(
      (s) => `
 <h3>${club(s.batting).name} · ${s.score}/${s.wickets} (${s.overs})</h3>
 Run rate ${s.runRate.toFixed(2)} · ${Object.entries(s.extras)
   .map(([k, v]) => k + ' ' + v)
   .join(' · ')}
 <details open><summary>Batting</summary><table><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr>
 ${s.battingCard
   .filter((b) => b.entered)
   .map(
     (b) =>
       `<tr><td>${player(b.player).name} · ${b.out?.kind ?? 'not out'}</td><td>${b.runs}</td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td></tr>`
   )
   .join('')}</table></details>
 <details><summary>${club(s.fielding).name} bowling</summary><table><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th></tr>
 ${s.bowlingCard.map((b) => `<tr><td>${player(b.player).name}</td><td>${b.overs}</td><td>${b.maidens}</td><td>${b.runs}</td><td>${b.wickets}</td></tr>`).join('')}</table></details>`
    )
    .join('')
  el('again').hidden = !g.snapshot.result
  el('matchCard').hidden = false
  el('matchHUD').hidden = true
  el('matchCard').scrollTop = 0
}
export function quickPanel(engine: () => GameEngine | undefined, active: () => boolean) {
  const root = el('match'),
    canvas = document.querySelector('canvas')!
  const pace = el('pace') as HTMLInputElement
  const mark = root.querySelector<HTMLElement>('#window i')!

  options('format', Object.keys(formats), defaults.format)
  options('difficulty', levels, defaults.level)
  options('shot', Object.keys(strokes))
  options('formation', Object.keys(formations))
  options(
    'ballType',
    deliveries.map((d) => d.name)
  )
  const menu = franchises()
  const stadium = venuePanel(engine)
  let venue = flagship
  options('matchCamera', cameraNames)
  select('matchCamera').onchange = () =>
    engine()?.selectMatchCamera(select('matchCamera').value as Camera)
  let seed = defaults.seed
  let g: QuickMatch
  let powerReason = ''
  const open = () => !root.hidden
  const live = () => open() && active() && !el('matchHUD').hidden
  function draw() {
    if (!live()) return
    const { phase, card: s, field: f, batting: bat, bowl: b, shot: p, last: d, runners: r } = g
    if (root.dataset.phase !== phase) powerReason = ''
    root.dataset.phase = phase
    const meter = g.powers.get(g.options.team)!
    el('featherHUD').hidden = !meter.enabled
    if (meter.enabled) {
      const current = el('featherMeter') as HTMLMeterElement
      if (current.value !== meter.percent) current.value = meter.percent
      label('featherIcon', meter.ability.icon)
      label('featherName', meter.ability.name)
      label('featherPercent', meter.percent + '%')
      const reason = g.moving ? meter.reason(g.powerAction()) : meter.reason()
      el('featherHUD').dataset.state = meter.active
        ? 'active'
        : meter.cooldown
          ? 'cooldown'
          : meter.percent === 100
            ? 'charged'
            : 'charging'
      label('featherReason', meter.active ? 'Active' : reason || 'Ready · F or tap')
      label('featherNotice', powerReason || meter.feedback)
      const rival = g.powers.get(g.opponent)!
      label('rivalPower', rival.active ? 'Rival · ' + rival.ability.activation : '')
    }
    const prep = phase === 'Prepare',
      run = phase === 'Run-up',
      play = phase === 'Batting',
      field = phase === 'Fielding'
    const last = d
      ? `Last +${d.runs} ${d.wicket?.kind ?? (d.extras.wide ? 'Wide' : d.extras.noBall ? 'No ball' : '')}`
      : ''
    label(
      'total',
      `${club(s.batting).name}  ${s.score}/${s.wickets}  ·  ${s.overs} / ${s.rules.overs} ov`
    )
    label(
      'innings',
      `Innings ${g.snapshot.innings.length} · ${club(s.fielding).name} bowling · ${g.options.level}`
    )
    label(
      'players',
      `${player(s.striker).name}* & ${player(s.nonStriker).name}  v  ${player(g.context.bowler).name} · ${last}`
    )
    label(
      'chase',
      (s.target ? `Target ${s.target} · Required ${s.requiredRate?.toFixed(2)}` : '') +
        (s.freeHit ? '  FREE HIT' : '')
    )
    el('attack').hidden = !bat || !(prep || run || play)
    el('defend').hidden = bat || !prep
    el('runningKeys').hidden = !bat || !field
    el('fieldKeys').hidden = bat || !(field || play)
    el('go').hidden = field || (play && !bat)
    button('go').disabled = (run && (bat || b.state !== 'RELEASE_WINDOW')) || (play && !!p?.swing)
    label(
      'go',
      prep
        ? 'Start ball'
        : run
          ? bat
            ? 'Run-up'
            : 'Release'
          : play
            ? 'Swing'
            : phase === 'Break'
              ? 'Next innings'
              : phase === 'Result'
                ? 'View scorecard'
                : 'Next ball'
    )
    label('angle', g.plan.aim + '°')
    select('shot').value = g.plan.stroke
    if (prep && !bat) {
      select('formation').value = g.formation
      select('ballType').selectedIndex = b.index
      pace.value = String(Math.round(b.power * 100))
      label('effortValue', pace.value + '%')
    }
    el('window').hidden = !((play && bat) || (run && !bat && b.state === 'RELEASE_WINDOW'))
    const pct = play ? 50 + (p!.tick - p!.target) * 1.5 : b.age / 1.08
    mark.style.left = clamp(pct, 0, 99) + '%'
    label('end', f.selectedEnd === 'striker' ? 'Striker' : f.selectedEnd ? 'Bowler' : 'Auto end')
    label('catch', f.catchTicks ? 'Ready' : 'Catch · C')
    label('throw', f.throwQueued ? 'Queued' : 'Throw · T')
    const feedback = bat ? (p?.swing ? timing(p.swing.delta) : 'Left alone') : b.grade
    const info = prep
      ? bat
        ? 'Choose stroke · A/D aim · Space to start'
        : 'Tap pitch or use arrows to aim · ' + b.aim.x.toFixed(1) + ' / ' + b.aim.z.toFixed(1) + ' m'
      : run || play
        ? bat
          ? p?.swing
            ? feedback
            : 'Swing in green · Space'
          : run
            ? 'Release in green · Space'
            : 'AI batting · Set catch or throw'
        : field
          ? bat
            ? `${feedback} · ${r.completed} runs · ${r.back ? 'Returning' : r.active ? 'Running' : f.action} · ${r.calls} queued`
            : `${player(f.selected.id).name} · ${f.action} · ${f.selected.action} · Arrows move`
          : phase === 'Result'
            ? result(g)
            : phase === 'Break'
              ? 'Innings break · Target ' + (s.score + 1)
              : `${feedback} · ${f.action === 'In play' ? 'Ball dead' : f.action} · ${last}`
    const event = d?.wicket ? s.fielding : d?.boundary ? s.batting : undefined
    label('playInfo', event && phase === 'Review' ? info + ' · ' + club(event).celebration : info)
  }
  function refresh() {
    engine()?.showQuick(g)
    draw()
  }
  function exit() {
    if (!open()) return
    if (!el('matchCard').hidden) engine()?.resume('card')
    root.hidden = true
    engine()?.showQuick()
    engine()?.selectVenue(flagship, 'Standard')
    stadium.hide()
    canvas.focus()
  }
  function setup() {
    exit()
    if (!el('metrics').hidden) button('stats').click()
    root.hidden = false
    el('placements').hidden = true
    menu.setup()
    el('coin').hidden = el('matchHUD').hidden = el('matchCard').hidden = true
    engine()!.onQuick = draw
  }
  button('quick').onclick = button('again').onclick = setup
  button('leave').onclick = exit
  button('toss').onclick = () => {
    powerReason = ''
    const matchStadium = stadium.apply(seed)
    venue = matchStadium.venue
    select('matchCamera').value = 'Pitch'
    g = new QuickMatch(
      {
        ...menu.selected(),
        format: select('format').value as Format,
        level: levels[select('difficulty').selectedIndex]!,
        autoRun: !select('running').selectedIndex,
        featherPower: select('powerMode').value === 'on',
        autoField: !select('fielding').selectedIndex,
        environment: matchStadium.atmosphere,
        seed
      },
      venue.boundary
    )
    seed += 1000
    el('intro').innerHTML = g.selections
      .map((l) => {
        const c = club(l.id)
        return `<div>${c.crest}<b>${c.name}</b><br>${c.audio.anthem.text}<br>Captain · ${player(l.captain).name}</div>`
      })
      .join('')
    const won = g.winner === g.options.team
    el('matchSetup').hidden = true
    el('coin').hidden = false
    label('matchVenue', venue.name)
    label(
      'cardVenue',
      venue.name + ' · ' + matchStadium.atmosphere.pitch + ' · ' + matchStadium.atmosphere.weather
    )
    root.dataset.stadium = venue.id
    label('coinResult', won ? 'You won the toss' : club(g.winner).name + ' chose to ' + g.opponentChoice)
    el('acceptToss').hidden = won
    el('batFirst').hidden = el('bowlFirst').hidden = !won
  }
  for (const id of ['batFirst', 'bowlFirst', 'acceptToss'])
    button(id).onclick = () => {
      g.toss(id === 'batFirst' ? 'bat' : 'bowl')
      el('coin').hidden = true
      el('matchHUD').hidden = false
      refresh()
    }
  button('backCard').onclick = () => {
    el('matchCard').hidden = true
    el('matchHUD').hidden = false
    engine()?.resume('card')
    refresh()
  }
  const map = root.querySelector<SVGSVGElement>('#fieldMap')!
  const chosen = () => select('fielder').selectedIndex + 2
  function drawMap(valid = true) {
    const { x, z } = axes(g.rope)
    el('mapRope').setAttribute('rx', String(x))
    el('mapRope').setAttribute('ry', String(z))
    map.setAttribute('viewBox', `-${x + 3} -${z + 3} ${2 * (x + 3)} ${2 * (z + 3)}`)
    label(
      'placementHint',
      valid
        ? 'Tap to place or use arrows · Outside ' + g.field.outside + '/' + g.card.outsideLimit
        : 'Blocked position or outside limit reached'
    )
    map.querySelector('g')!.innerHTML = g.field.players
      .map(
        (p, i) =>
          `<circle cx="${-p.x}" cy="${p.z}" r="2.5" fill="${i === chosen() ? '#cbff39' : i < 2 ? '#a8dfff' : '#102647'}"/>`
      )
      .join('')
  }
  button('setField').onclick = () => {
    el('placements').hidden = false
    el('matchHUD').hidden = true
    select('fielder').replaceChildren()
    options(
      'fielder',
      g.field.players.slice(2).map((p) => p.id)
    )
    drawMap()
  }
  select('fielder').onchange = () => drawMap()
  map.onpointerdown = (e) => {
    const pos = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM()!.inverse())
    drawMap(g.place(chosen(), -pos.x, pos.y))
  }
  button('doneField').onclick = () => {
    el('placements').hidden = true
    el('matchHUD').hidden = false
    refresh()
    canvas.focus()
  }
  function card() {
    engine()?.suspend('card')
    scorecard(g)
  }
  function go() {
    if (g.phase === 'Prepare') g.begin()
    else if (g.phase === 'Run-up' && !g.batting) g.release()
    else if (g.phase === 'Batting') g.swing()
    else if (g.phase === 'Result') card()
    else g.next()
  }
  const aim = (n: number) => (g.plan.aim = clamp(g.plan.aim + n, -60, 60))
  const actions: Record<string, () => void> = {
    go,
    feather: () => {
      powerReason = g.activatePower()
    },
    card,
    minusAim: () => aim(-10),
    plusAim: () => aim(10),
    run: () => g.call(),
    cancelRun: () => g.call(true),
    batDive: () => g.runners.dive(),
    catch: () => (g.field.catchTicks = 160),
    fieldDive: () => (g.field.diveTicks = 60),
    throw: () => (g.field.throwQueued = true),
    end: () =>
      (g.field.selectedEnd =
        g.field.selectedEnd === 'striker' ? 'nonStriker' : g.field.selectedEnd ? undefined : 'striker')
  }
  for (const [id, action] of Object.entries(actions))
    bindTap(button(id), () => {
      if (!live()) return
      action()
      refresh()
      canvas.focus()
    })
  select('shot').onchange = () => {
    g.plan.stroke = select('shot').value as Stroke
    canvas.focus()
  }
  select('formation').onchange = () => {
    g.arrange(select('formation').value as Formation)
    refresh()
    canvas.focus()
  }
  select('ballType').onchange = () => {
    g.bowl.select(select('ballType').selectedIndex)
    refresh()
    canvas.focus()
  }
  pace.oninput = () => {
    g.bowl.power = Number(pace.value) / 100
    refresh()
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!live() || g.batting || g.phase !== 'Prepare') return
    const rect = canvas.getBoundingClientRect()
    const point = pitchPoint(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
      rect.width / rect.height
    )
    g.bowl.move(point.x, point.z)
    refresh()
  })
  const pad = button('movePad')
  function drag(e: PointerEvent) {
    if (!pad.hasPointerCapture(e.pointerId) || !live()) return
    const rect = pad.getBoundingClientRect()
    g.field.steer = {
      x: rect.left + rect.width / 2 - e.clientX,
      z: e.clientY - rect.top - rect.height / 2
    }
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    drag(e)
  }
  pad.onpointermove = drag
  const stop = () => {
    if (g?.field) g.field.steer = undefined
  }
  pad.onlostpointercapture = stop
  window.addEventListener('blur', stop)
  window.addEventListener('keyup', (e) => {
    if (e.key.startsWith('Arrow')) stop()
  })
  window.addEventListener('keydown', (e) => {
    if (!open() || !active() || e.altKey || e.ctrlKey || e.metaKey) return
    const x = Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight')
    const z = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!el('placements').hidden && (x || z) && e.target !== select('fielder')) {
      const p = g.field.players[chosen()]!
      drawMap(g.place(chosen(), p.x + x, p.z + z))
      e.preventDefault()
      return
    }
    if (!live() || e.target instanceof HTMLSelectElement || (e.target === pace && (x || z))) return
    if (!g.batting && (x || z)) {
      if (g.phase === 'Prepare') g.bowl.move(g.bowl.aim.x + x * 0.1, g.bowl.aim.z + z * 0.25)
      else g.field.steer = { x, z }
      refresh()
      e.preventDefault()
      return
    }
    const keys: Record<string, string> = {
      Space: 'go',
      KeyF: 'feather',
      KeyA: 'minusAim',
      KeyD: 'plusAim',
      KeyR: 'run',
      KeyX: 'cancelRun',
      KeyV: g.batting ? 'batDive' : 'fieldDive',
      KeyC: 'catch',
      KeyT: 'throw',
      KeyE: 'end'
    }
    const id = keys[e.code]
    if (id && !el(id).closest('[hidden]')) {
      e.preventDefault()
      if (!e.repeat) button(id).click()
    }
  })
  return { exit, open }
}
