import { bindSwipe } from './input/swipe'
import { inningsTables, matchResultText as result } from './presentation/scorecard'
import { Commentary, abbreviation, award, scoreboard } from './presentation/broadcast'
import { preferences, audio } from './presentation/shell'
import type { Clip } from './presentation/replay'
import { venuePanel } from './venuePanel'
import { flagship, cameraNames, type BroadcastCamera, type Venue } from './core/venues'
import { axes } from './core/environment'
import { franchises } from './franchises'
import { club } from './core/teams/clubs'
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
const safeName = (name: string) => name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
function scorecard(g: QuickMatch, title: string) {
  label('cardTitle', title)
  el('cards').innerHTML = inningsTables(g)
  el('again').hidden = !g.snapshot.result
  el('matchCard').hidden = false
  el('matchHUD').hidden = true
  el('matchCard').scrollTop = 0
}
export interface CompetitionMatch {
  title: string
  game: QuickMatch
  venue: Venue
  finish?: (game: QuickMatch) => string
  rematch?: () => void
  observe?: (game: QuickMatch) => string | undefined
  return: (completed: boolean) => void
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
  options('matchCamera', [
    ...cameraNames,
    'Behind wicket',
    'Ball follow',
    'Player',
    'Celebration',
    'Trophy'
  ])
  select('matchCamera').onchange = () =>
    engine()?.selectMatchCamera(select('matchCamera').value as BroadcastCamera)
  let seed = defaults.seed
  let g: QuickMatch
  let competition: CompetitionMatch | undefined
  let completion: string | undefined
  let powerReason = ''
  let captions = new Commentary()
  let fromCard = false
  let lastCrests = ''
  let commentaryText = ''
  const chooseReplay = (clip: Clip, card = false) => {
    const game = engine()
    if (!game?.playReplay(clip)) return
    fromCard = card
    el('matchHUD').hidden = true
    el('matchCard').hidden = true
    el('replayHUD').hidden = false
    label(
      'replayTitle',
      clip.kinds.length ? 'Replay · ' + clip.kinds.join(' / ') : 'Replay · Last delivery'
    )
    select('replaySpeed').value = '1'
    select('replayAngle').value = game.playback?.angle ?? 'Follow'
    label('replayPause', 'Pause replay')
    button('replaySkip').focus()
  }
  button('replaySkip').onclick = () => engine()?.stopReplay()
  button('replayPause').onclick = () => {
    const clock = engine()?.playback?.clock
    if (!clock) return
    clock.paused = !clock.paused
    label('replayPause', clock.paused ? 'Resume replay' : 'Pause replay')
  }
  select('replaySpeed').onchange = () => {
    const clock = engine()?.playback?.clock
    if (clock) clock.speed = Number(select('replaySpeed').value)
  }
  select('replayAngle').onchange = () => {
    const playback = engine()?.playback
    if (playback) playback.angle = select('replayAngle').value
  }
  button('lastReplay').onclick = () => {
    const clip = engine()?.recorder?.latest
    if (clip) chooseReplay(clip)
  }
  const open = () => !root.hidden
  const live = () => open() && active() && !el('matchHUD').hidden
  const challengeDone = () => (!!g.options.challenge && g.phase === 'Break') || (!!competition?.observe && completion !== undefined)
  function draw() {
    if (!live()) return
    const { phase, card: s, field: f, batting: bat, bowl: b, shot: p, last: d, runners: r } = g
    if (root.dataset.phase !== phase) powerReason = ''
    root.dataset.phase = phase
    const enabled = preferences.presentation
    const data = scoreboard(g)
    const crests = data.batting + '/' + data.fielding
    if (crests !== lastCrests) {
      lastCrests = crests
      for (const [target, id] of [
        ['batCrest', data.batting],
        ['bowlCrest', data.fielding]
      ] as const) {
        el(target).innerHTML = club(id).crest
        el(target).setAttribute('aria-label', club(id).name)
        el(target).setAttribute('role', 'img')
      }
    }
    el('batCrest').hidden = el('bowlCrest').hidden = !enabled
    el('broadcastFigures').hidden = !enabled
    el('players').hidden = enabled
    const partner = s.partnerships.at(-1)
    el('matchPartnership').hidden = !enabled || !partner
    if (partner) label('matchPartnership', `Partnership ${partner.runs} from ${partner.balls} ball${partner.balls === 1 ? '' : 's'}`)
    const moment =
      phase === 'Result' ? result(g) :
        phase === 'Break' ? 'Innings break' :
          phase === 'Review' && d?.wicket ? 'Wicket · ' + d.wicket.kind :
            phase === 'Review' && d?.boundary ? d.boundary === 6 ? 'Six' : 'Four' : ''
    el('matchMoment').hidden = !enabled || !moment
    label('matchMoment', moment)
    label(
      'broadcastFigures',
      `${abbreviation(data.batting)} · ${data.batter} ${data.battingLine}  /  ${data.bowler} ${data.bowlingLine}`
    )
    el('commentaryLine').hidden = !enabled || !preferences.captions || !commentaryText
    label('commentaryLine', commentaryText)
    el('lastReplay').hidden =
      !enabled ||
      g.moving ||
      !engine()?.recorder?.latest ||
      !['Review', 'Break', 'Result'].includes(phase)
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
      `${g.profile(s.striker).name}* & ${g.profile(s.nonStriker).name}  v  ${g.profile(g.context.bowler).name} · ${last}`
    )
    label(
      'chase',
      (s.target
        ? `Target ${s.target} · ${data.needed} needed off ${data.left} · Required ${s.requiredRate?.toFixed(2)}`
        : '') + (s.freeHit ? '  FREE HIT' : '')
    )
    if (g.options.challenge) label('chase', `${s.balls} / ${s.rules.overs * 6} legal balls`)
    el('attack').hidden = !bat || !(prep || run || play)
    el('defend').hidden = bat || !prep
    el('runningKeys').hidden = !bat || !field
    el('fieldKeys').hidden = bat || !(field || play)
    el('go').hidden = field || (play && !bat)
    button('go').disabled = (run && (bat || b.state !== 'RELEASE_WINDOW')) || (play && !!p?.swing)
    label(
      'go',
      competition?.observe && completion ? 'View scorecard' : prep
        ? 'Start ball'
        : run
          ? bat
            ? 'Run-up'
            : 'Release'
          : play
            ? 'Swing'
            : phase === 'Break'
              ? challengeDone() ? 'View scorecard' : 'Next innings'
              : phase === 'Result'
                ? 'View scorecard'
                : 'Next ball'
    )
    label('angle', (strokes[g.plan.stroke][0] * g.plan.hand + g.plan.aim) + '°')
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
    const feedback = bat ?
      (p?.swing ? [timing(p.swing.delta), p.impact || (phase === 'Batting' ? '' : 'Miss')].filter(Boolean).join(' · ') : 'Left alone') :
      b.grade
    const info = competition?.observe && completion ? completion : prep
      ? bat
        ? 'Swipe or A/D to aim · Space to start'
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
            : `${g.profile(f.selected.id).name} · ${f.action} · ${f.selected.action} · Arrows move`
          : phase === 'Result'
            ? result(g)
            : phase === 'Break'
              ? challengeDone() ? completion ?? 'Challenge complete' : 'Innings break · Target ' + (s.score + 1)
              : `${feedback} · ${f.action === 'In play' ? 'Ball dead' : f.action} · ${last}`
    const event = d?.wicket ? s.fielding : d?.boundary ? s.batting : undefined
    label('playInfo', event && phase === 'Review' ? info + ' · ' + club(event).celebration : info)
  }
  function refresh() {
    engine()?.showQuick(g)
    draw()
  }
  function exit(returnToHub = false) {
    if (!open()) return
    engine()?.stopReplay()
    if (!el('matchCard').hidden) engine()?.resume('card')
    const fixture = competition
    const completed = completion !== undefined || g?.phase === 'Result'
    competition = undefined
    completion = undefined
    root.hidden = true
    const game = engine()
    if (game) {
      delete game.onQuick
      delete game.onDelivery
      delete game.onReplayProgress
      delete game.onReplayEnd
    }
    engine()?.showQuick()
    engine()?.selectVenue(flagship, 'Standard')
    stadium.hide()
    canvas.focus()
    if (returnToHub) fixture?.return(completed)
  }
  function setup() {
    exit()
    if (!el('metrics').hidden) button('stats').click()
    root.hidden = false
    el('placements').hidden = true
    menu.setup()
    if (!preferences.assisted) {
      select('running').selectedIndex = 1
      select('fielding').selectedIndex = 1
    }
    el('coin').hidden = el('matchHUD').hidden = el('matchCard').hidden = true
    wire()
  }
  function wire() {
    const game = engine()!
    game.onQuick = draw
    game.onReplayProgress = (percent) => {
      ;(el('replayProgress') as HTMLProgressElement).value = percent
    }
    game.onReplayEnd = () => {
      el('replayHUD').hidden = true
      el('matchCard').hidden = !fromCard
      el('matchHUD').hidden = fromCard
      if (!fromCard) draw()
      ;(fromCard ? el('highlights').querySelector('button') : button('lastReplay'))?.focus()
    }
    game.onDelivery = ({ entry, evidence }) => {
      const { facts, decision } = entry
      const s = g.card
      const batter = s.battingCard.find((p) => p.player === facts.striker)
      const mark =
        batter &&
        decision.bat > 0 &&
        [50, 100].find((n) => batter.runs >= n && batter.runs - decision.bat < n)
      const matchResult = g.snapshot.result
      if (competition?.observe && completion === undefined) completion = competition.observe(g)
      if (competition?.finish && completion === undefined && (matchResult || challengeDone()))
        completion = competition.finish(g)
      commentaryText = captions.delivery(facts, decision, evidence, {
        finalOver: s.rules.overs * 6 - s.balls < 6,
        ...(s.requiredRate == null ? {} : { rate: s.requiredRate }),
        ...(mark ? { milestone: g.profile(facts.striker).name + ' reaches ' + mark + '.' } : {}),
        ...(matchResult
          ? {
              result:
                matchResult.winner === g.options.team
                  ? 'Victory. ' + result(g)
                  : matchResult.winner
                    ? 'Defeat. ' + result(g)
                    : result(g)
            }
          : {})
      })
      if (preferences.presentation && (decision.boundary || decision.wicket || matchResult))
        audio.play('commentary')
      if (decision.boundary) audio.play(decision.boundary === 6 ? 'six' : 'four')
      else if (decision.wicket) audio.play(g.batting ? 'disappointment' : 'applause')
      if (matchResult?.winner) audio.play(matchResult.winner === g.options.team ? 'victory' : 'defeat')
    }
  }
  button('quick').onclick = button('again').onclick = setup
  button('leave').onclick = () => exit(true)
  button('competitionDone').onclick = () => exit(true)
  bindTap(button('toss'), () => {
    powerReason = ''
    commentaryText = ''
    captions = new Commentary()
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
    introduce(venue, matchStadium.atmosphere)
  })
  function startCompetition(fixture: CompetitionMatch) {
    exit()
    competition = fixture
    completion = undefined
    g = fixture.game
    venue = fixture.venue
    const conditions = g.conditions ?? venue.conditions
    powerReason = commentaryText = ''
    captions = new Commentary('', g.profile)
    root.hidden = false
    for (const id of ['placements', 'matchHUD', 'matchCard', 'replayHUD', 'squad', 'catalog'])
      el(id).hidden = true
    if (!el('metrics').hidden) button('stats').click()
    select('matchCamera').value = 'Pitch'
    engine()?.selectVenue(venue, preferences.quality, conditions)
    wire()
    introduce(venue, conditions)
    if (g.options.challenge || g.options.trainingSide) button('acceptToss').focus()
    else button(g.winner === g.options.team ? 'batFirst' : 'acceptToss').focus()
  }
  function introduce(venue: Venue, atmosphere: Venue['conditions']) {
    if (preferences.presentation && !preferences.motion) engine()?.selectMatchCamera('Aerial')
    label('fixtureType', competition?.title ?? 'THE TOSS')
    el('intro').innerHTML = g.selections
      .map((l) => {
        const c = club(l.id)
        return `<div>${c.crest}<b>${c.name}</b><br>${c.audio.anthem.text}<br>Captain · ${safeName(g.profile(l.captain).name)}</div>`
      })
      .join('')
    const won = g.winner === g.options.team
    el('matchSetup').hidden = true
    el('coin').hidden = false
    label('matchVenue', venue.name)
    label(
      'cardVenue',
      venue.name + ' · ' + atmosphere.pitch + ' · ' + atmosphere.weather
    )
    root.dataset.stadium = venue.id
    label('coinResult', won ? 'You won the toss' : club(g.winner).name + ' chose to ' + g.opponentChoice)
    const training = !!(g.options.challenge || g.options.trainingSide)
    el('acceptToss').hidden = won && !training
    el('batFirst').hidden = el('bowlFirst').hidden = !won || training
    label('acceptToss', training ? 'Start challenge' : 'Continue')
    if (training) label('coinResult', g.options.trainingSide === 'bowl' ? 'Set your field and bowl first' : 'Bat first and set your score')
  }
  for (const id of ['batFirst', 'bowlFirst', 'acceptToss'])
    button(id).onclick = () => {
      g.toss(id === 'batFirst' ? 'bat' : 'bowl')
      engine()?.selectMatchCamera('Pitch')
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
    scorecard(g, completion ?? result(g))
    label('scorecardLabel', (competition?.title ?? 'Quick Match') + ' · Scorecard')
    el('competitionDone').hidden = !competition || !(g.snapshot.result || challengeDone())
    const rematch = competition?.rematch
    el('again').hidden = competition ? !rematch || !(g.snapshot.result || challengeDone()) : !g.snapshot.result
    label('again', challengeDone() ? 'Retry' : 'Rematch')
    button('again').onclick = rematch ?? setup
    const prize = award(g.snapshot)
    el('matchAward').hidden = !g.snapshot.result || !prize
    if (prize)
      label(
        'matchAward',
        `Player of the Match · ${g.profile(prize.player).name} · ${prize.runs} runs · ${prize.wickets} wickets`
      )
    button('ceremony').hidden = !g.snapshot.result?.winner || !preferences.presentation
    const list = el('highlights')
    list.replaceChildren()
    if (preferences.presentation)
      for (const clip of engine()?.recorder?.archive ?? []) {
        const control = document.createElement('button')
        control.textContent = clip.kinds.join(' / ')
        control.onclick = () => chooseReplay(clip, true)
        list.append(control)
      }
  }
  button('ceremony').onclick = () => {
    el('matchCard').hidden = true
    el('matchHUD').hidden = false
    audio.play('trophy')
    select('matchCamera').value = 'Trophy'
    engine()?.selectMatchCamera('Trophy')
    engine()?.resume('card')
    refresh()
  }
  function go() {
    if (challengeDone()) card()
    else if (g.phase === 'Prepare') g.begin()
    else if (g.phase === 'Run-up' && !g.batting) g.release()
    else if (g.phase === 'Batting') g.swing()
    else if (g.phase === 'Result' || challengeDone()) card()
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
  bindSwipe(canvas, () => live() && g.batting && ['Prepare', 'Run-up', 'Batting'].includes(g.phase) &&
    !g.shot?.swing, (gesture) => {
    if ('aim' in gesture) aim(gesture.aim)
    else g.plan.stroke = gesture.stroke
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
    if (g.batting && (e.code === 'KeyW' || e.code === 'KeyS') && !g.shot?.swing) {
      g.plan.stroke = e.code === 'KeyW' ? 'Lofted drive' : 'Defensive block'
      refresh()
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
  return { exit, open, startCompetition }
}
