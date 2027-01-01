import { preferences, audio } from './presentation/shell'
import { Commentary, scoreboard } from './presentation/broadcast'
import { inningsTables, matchResultText } from './presentation/scorecard'
import { LocalMatch, type LocalOptions } from './core/local/match'
import { defaultProfiles, commands, seats, commandNames, canBind, validateProfiles, type Command, type Intent, type Seat } from './core/local/input'
import { deliveries, pitchPoint } from './core/delivery'
import { formations } from './core/quick/field'
import { timing, strokes } from './core/practice'
import { formats, type Format } from './core/rules/competition'
import { club, clubs } from './core/teams/clubs'
import { getVenue, venues, type BroadcastCamera } from './core/venues'
import { surfaces, weatherTypes, type PitchProfile, type Weather } from './core/environment'
import type { GameEngine } from './engine/game'
import type { Clip } from './presentation/replay'
import './local.css'

const escape = (s: string) => s.replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const node = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const keyName = (code: string) => code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '')
const options = (values: readonly [string, string][], selected?: string) =>
  values.map(([key, name]) => `<option value="${escape(key)}"${key === selected ? ' selected' : ''}>${escape(name)}</option>`).join('')
const values = (names: readonly string[]) => names.map((n): [string, string] => [n, n])
const asSeat = (value: string | undefined): Seat | undefined => value === '0' ? 0 : value === '1' ? 1 : undefined
type Dialog = 'pause' | 'exit' | 'restart' | undefined

export function localPanel(engine: () => GameEngine | undefined) {
  const root = node('localMultiplayerPanel')
  const opener = node<HTMLButtonElement>('localMultiplayer')
  const canvas = document.querySelector('canvas')!
  const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
  const initialVenue = venues[0]!
  let settings: LocalOptions = {
    teams: [clubs[0]!.id, clubs[1]!.id], names: ['Player 1', 'Player 2'], profiles: defaultProfiles(),
    mode: touch ? 'pass' : 'keyboard', format: 'Super Over', venue: initialVenue.id,
    conditions: structuredClone(initialVenue.conditions), seed: crypto.getRandomValues(new Uint32Array(1))[0]!, featherPower: false, assisted: true
  }
  let session: LocalMatch | undefined
  let dialog: Dialog
  let cardOpen = false
  let replayOpen = false
  let recorder: Clip[] = []
  let mapping: { seat: Seat; command: Command } | undefined
  let setupStatus = ''
  let caption = ''
  let commentary = new Commentary()
  let renderStamp = ''
  let lastHud = ''
  let gesture: { pointer: number; seat: Seat } | undefined
  const open = () => !root.hidden
  const name = (seat: Seat) => settings.names[seat]
  const ownership = (seat: Seat) => `${name(seat)} · ${club(settings.teams[seat]).name}`
  const playerLabel = (seat: Seat) => `Player ${seat + 1}`
  const setting = (key: string) => root.querySelector<HTMLInputElement | HTMLSelectElement>('#' + key)!
  const resetInteraction = () => {
    gesture = undefined
    session?.clearInput()
  }
  function stop() {
    const g = engine()
    const attached = session?.game === g?.quick
    if (g && attached) {
      delete g.onReplayEnd
      delete g.onReplayProgress
      delete g.beforeQuickTick
      delete g.onQuick
      delete g.onDelivery
      g.stopReplay()
      g.resume('local-card')
      g.showQuick()
      g.selectMatchCamera('Pitch')
      g.selectVenue(initialVenue, preferences.quality)
      g.select()
    }
    session?.dispose()
    session = undefined
    dialog = undefined
    cardOpen = replayOpen = false
    recorder = []
    mapping = undefined
    renderStamp = lastHud = ''
    gesture = undefined
  }
  function close() {
    stop()
    root.hidden = true
    root.replaceChildren()
    opener.focus()
  }
  function setup(focus = true) {
    stop()
    root.className = 'localSetup'
    root.hidden = false
    const teamOptions = clubs.map((c): [string, string] => [c.id, c.name])
    root.innerHTML = `<header class="localHeader"><h2 id="localTitle" tabindex="-1">Local Multiplayer</h2>
      <button type="button" data-local="close">Back to stadium</button></header>
      <form id="localSetup">
      <div class="localDuo">${seats.map((seat) => `<fieldset>
        <legend>${playerLabel(seat)}</legend>
        <label>Name<input id="localName${seat}" value="${escape(name(seat))}" maxlength="24" required></label>
        <label>Franchise<select id="localTeam${seat}">${options(teamOptions, settings.teams[seat])}</select></label>
        <div class="localCrest" id="localCrest${seat}">${club(settings.teams[seat]).crest}</div>
        <p id="localProfile${seat}">${playerLabel(seat)} profile · ${keyName(settings.profiles[seat].play)} to play</p>
        <button type="button" data-profile="${seat}">Configure ${playerLabel(seat)} controls</button>
      </fieldset>`).join('')}</div>
      <div class="localSetupGrid">
        <label>Control mode<select id="localMode">${options([['keyboard', 'Shared keyboard'], ['pass', 'Pass and play']], settings.mode)}</select></label>
        <label>Format<select id="localFormat">${options(values(Object.keys(formats)), settings.format)}</select></label>
        <label>Stadium<select id="localVenue">${options(venues.map((v) => [v.id, v.name]), settings.venue)}</select></label>
        <label>Pitch<select id="localPitch">${options(values(Object.keys(surfaces)), settings.conditions.pitch)}</select></label>
        <label>Weather<select id="localWeather">${options(values(weatherTypes), settings.conditions.weather)}</select></label>
        <label>Match rules<select id="localPowerMode">${options([['classic', 'Classic'], ['power', 'Feather Power']], settings.featherPower ? 'power' : 'classic')}</select></label>
        <label class="localCheck"><input id="localAssist" type="checkbox" ${settings.assisted ? 'checked' : ''}> Assist unselected fielders</label>
      </div>
      <p id="localSetupStatus" role="status">${escape(setupStatus)}</p>
      <div class="localActions"><button class="localPrimary" type="submit">Confirm teams and toss</button>
      <button type="button" data-local="swap">Swap team ownership</button></div>
      </form><section id="localProfiles" class="localSheet" aria-label="Remap controls" hidden></section>`
    if (focus) node('localTitle').focus()
  }
  function readSetup() {
    if (!root.querySelector('#localSetup')) return
    for (const seat of seats) {
      settings.names[seat] = setting('localName' + seat).value.trim()
      settings.teams[seat] = setting('localTeam' + seat).value
    }
    settings.mode = setting('localMode').value as LocalOptions['mode']
    settings.format = setting('localFormat').value as Format
    const venue = getVenue(setting('localVenue').value)
    settings.venue = venue.id
    const weather = setting('localWeather').value as Weather
    settings.conditions = {
      ...venue.conditions, pitch: setting('localPitch').value as PitchProfile, weather,
      wind: weather === 'Windy' && !venue.conditions.wind.speed ? { speed: 6, gust: 2, direction: 90 } : venue.conditions.wind
    }
    settings.featherPower = setting('localPowerMode').value === 'power'
    settings.assisted = (setting('localAssist') as HTMLInputElement).checked
  }
  function remap(seat: Seat) {
    const sheet = node('localProfiles')
    sheet.hidden = false
    node('localSetup').inert = true
    sheet.dataset.seat = String(seat)
    sheet.innerHTML = `<h3>${playerLabel(seat)} controls</h3><p id="localMapStatus" role="status">Choose an action, then press an unused key.</p>
      <div class="localBindings">${commands.map((command) => `<button type="button" data-bind="${command}">
        ${commandNames[command]} · <kbd>${keyName(settings.profiles[seat][command])}</kbd></button>`).join('')}</div>
      <div class="localActions"><button type="button" data-local="profileDone">Done</button>
      <button type="button" data-local="defaults">Reset both profiles</button></div>`
    sheet.querySelector('button')?.focus()
  }
  const playerButton = (seat: Seat, command: Command, text: string) =>
    `<button type="button" data-seat="${seat}" data-command="${command}">${text}</button>`
  const selector = (seat: Seat, type: string, label: string, items: string[]) =>
    `<label>${label}<select aria-label="${playerLabel(seat)} ${label.toLowerCase()}" data-seat="${seat}" data-intent="${type}">
      ${items.map((text, i) => `<option value="${i}">${escape(text)}</option>`).join('')}</select></label>`

  function liveMarkup() {
    const s = session!
    root.className = 'localMatch'
    root.innerHTML = `<div id="localLive">
      <header class="localScoreHeader">
        <div class="localTeams">${seats.map((seat) => `<div>${club(settings.teams[seat]).crest}
          <span><b>${escape(ownership(seat))}</b><small id="localRole${seat}"></small></span></div>`).join('')}</div>
        <div class="localScore"><strong id="localScore"></strong><span id="localChase"></span><span id="localCaptions"></span></div>
        <div class="localActions localToolbar"><button data-local="pause">Pause</button><button data-local="scorecard">Scorecard</button>
          <label>Camera<select id="localCamera">${options(values(['Pitch', 'Batter', 'Field']))}</select></label></div>
      </header>
      <section id="localToss" class="localSheet"><h2>${s.agreedOpening === undefined ? 'The toss' : 'Reverse batting order'}</h2>
        <p>${escape(ownership(s.tossOwner))} ${s.agreedOpening === undefined ? 'won the toss' : 'will bat first'}</p>
        <button data-local="bat" data-seat="${s.tossOwner}" class="localPrimary">${s.agreedOpening === undefined ? 'Bat first' : 'Confirm reversed order'}</button>
        ${s.agreedOpening === undefined ? `<button data-local="bowl" data-seat="${s.tossOwner}">Bowl first</button>` : ''}
        <button data-local="exit">Exit match</button>
      </section>
      <div id="localDeck" hidden>
        <div id="localFeedback" role="status"></div>
        <div id="localMeters"><div class="localTiming" id="localRelease" hidden><span>Release timing</span><div><i></i></div></div>
        <div class="localTiming" id="localSwing" hidden><span>Swing timing</span><div><i></i></div></div></div>
        <div class="localDuo" id="localControllers">${seats.map((seat) => `<section class="localController" id="localSeat${seat}" aria-label="${playerLabel(seat)} controls">
          <div class="localControlLine"><b>${escape(name(seat))}</b><span id="localFeedback${seat}"></span>
          ${playerButton(seat, 'play', 'Play')}${playerButton(seat, 'power', 'Feather Power')}<meter id="localCharge${seat}" min="0" max="100" value="0" aria-label="${playerLabel(seat)} Feather Power"></meter></div>
          <div data-group="bat">
            ${selector(seat, 'stroke', 'Shot', Object.keys(strokes))}
            ${playerButton(seat, 'left', 'Aim left')}${playerButton(seat, 'right', 'Aim right')}
            <label>Bat effort<input aria-label="${playerLabel(seat)} bat effort" data-seat="${seat}" data-intent="effort" type="range" min="50" max="118" value="100"></label>
          </div>
          <div data-group="bowl">
            ${selector(seat, 'delivery', 'Delivery', deliveries.map((d) => d.name))}
            ${selector(seat, 'formation', 'Formation', Object.keys(formations))}
            ${playerButton(seat, 'left', 'Line left')}${playerButton(seat, 'right', 'Line right')}
            ${playerButton(seat, 'up', 'Fuller')}${playerButton(seat, 'down', 'Shorter')}
            <label>Bowl effort<input aria-label="${playerLabel(seat)} bowl effort" data-seat="${seat}" data-intent="effort" type="range" min="0" max="100" value="75"></label>
          </div>
          <div data-group="run">${playerButton(seat, 'run', 'Run')}${playerButton(seat, 'cancel', 'Cancel run')}${playerButton(seat, 'dive', 'Dive to crease')}</div>
          <div data-group="field"><button type="button" data-steer="${seat}">Drag to move</button>
            ${playerButton(seat, 'fielder', 'Next fielder')}${playerButton(seat, 'catch', 'Catch')}
            ${playerButton(seat, 'dive', 'Dive stop')}${playerButton(seat, 'throw', 'Throw')}${playerButton(seat, 'end', 'Auto target')}</div>
        </section>`).join('')}</div>
        <button data-local="pass" id="localPass" hidden>Pass control</button>
      </div>
    </div>
    <section id="localCard" class="localSheet localCard" aria-label="Local match scorecard" hidden></section>
    <section id="localReplay" class="localSheet localReplay" aria-label="Local replay" hidden>
      <h3>Match highlight</h3><progress id="localReplayProgress" max="100"></progress>
      <button data-local="stopReplay">Skip replay</button></section>
    <div id="localCurtain" hidden></div>`
  }
  const write = (id: string, text: string) => {
    const target = node(id)
    if (target.textContent !== text) target.textContent = text
  }
  function curtain() {
    const s = session!
    const overlay = node('localCurtain')
    const owner = s.handoff
    const stamp = dialog ?? (owner === undefined ? '' : `seat/${owner}/${s.game.phase}`)
    if (stamp === renderStamp) return
    renderStamp = stamp
    overlay.hidden = !stamp
    node('localLive').inert = !!stamp
    node('localCard').inert = !!stamp
    if (!stamp) {
      if (!cardOpen && !replayOpen && s.game.phase !== 'Toss') canvas.focus()
      else if (s.game.phase === 'Toss') node('localToss').querySelector('button')?.focus()
      return
    }
    gesture = undefined
    overlay.innerHTML = `<section role="dialog" aria-modal="true" aria-labelledby="localCurtainTitle" class="localSheet">
      ${dialog === 'pause' ? `<h2 id="localCurtainTitle">Match paused</h2><p>Both profiles and held gestures were cleared.</p>
        <button class="localPrimary" data-local="resume">Resume match</button><button data-local="resetInput">Reset controls</button>
        <button data-local="restart">Restart match</button><button data-local="exit">Exit match</button>` :
      dialog === 'exit' || dialog === 'restart' ? `<h2 id="localCurtainTitle">${dialog === 'exit' ? 'Leave this match?' : 'Restart this match?'}</h2>
        <p>This match is played locally and its current score will be discarded.</p>
        <button class="localPrimary" data-local="cancelDialog">Keep playing</button>
        <button data-local="${dialog === 'exit' ? 'confirmExit' : 'confirmRestart'}">${dialog === 'exit' ? 'Confirm exit' : 'Confirm restart'}</button>` :
      `<h2 id="localCurtainTitle">Pass to ${escape(ownership(owner!))}</h2><p>${s.roleText}</p>
        <button class="localPrimary" data-local="ready" data-seat="${owner}">Ready · ${playerLabel(owner!)}</button>`}
      </section>`
    overlay.querySelector('button')?.focus()
  }
  function refresh() {
    const s = session
    if (!s) return
    s.sync()
    const g = s.game
    const phase = g.phase
    root.dataset.phase = phase
    root.dataset.owner = s.controller === undefined ? '' : String(s.controller)
    root.dataset.handoff = s.handoff === undefined ? '' : String(s.handoff)
    node('localToss').hidden = phase !== 'Toss'
    node('localDeck').hidden = phase === 'Toss'
    node('localLive').hidden = cardOpen || replayOpen
    node('localCard').hidden = !cardOpen || replayOpen
    node('localReplay').hidden = !replayOpen
    root.querySelector<HTMLButtonElement>('[data-local=scorecard]')!.disabled = phase === 'Toss'
    curtain()
    if (phase === 'Toss' || cardOpen || replayOpen) return
    const data = scoreboard(g)
    const { card, bowl, shot, field, last } = g
    write('localScore', phase === 'Result' ? matchResultText(g) :
      `${club(data.batting).name} ${data.score}/${data.wickets} · ${data.overs} / ${card.rules.overs} overs`)
    write('localChase', card.target ? `Target ${card.target} · ${data.needed} from ${data.left}` : `Innings ${g.snapshot.innings.length}`)
    write('localCaptions', preferences.presentation && preferences.captions ? caption : '')
    const grade = shot?.swing ? timing(shot.swing.delta) : ''
    const feedback = phase === 'Prepare' ? `Line ${bowl.aim.x.toFixed(1)} m · Length ${bowl.aim.z.toFixed(1)} m · Stamina ${Math.round(bowl.energy)}` :
      phase === 'Run-up' ? 'Release in the green band' : phase === 'Batting' ? (grade || 'Swing in the green band') :
      phase === 'Fielding' ? `${g.profile(field.selected.id).name} · ${field.action} · ${g.runners.completed} completed · ${g.runners.calls} queued` :
      phase === 'Break' ? 'Innings break · Roles switch next' : phase === 'Result' ? matchResultText(g) :
      `Last ball · ${last?.runs ?? 0} runs ${last?.wicket?.kind ?? ''} ${grade}`.trim()
    const key = [phase, g.context.deliveryId, s.handoff, s.controller, s.paused].join('/')
    if (key !== lastHud) {
      if (gesture) {
        gesture = undefined
        s.steer(s.fielding)
      }
      lastHud = key
    }
    write('localFeedback', feedback)
    const release = phase === 'Run-up' && bowl.state === 'RELEASE_WINDOW'
    const swing = phase === 'Batting' && !!shot
    for (const [id, visible, position] of [
      ['localRelease', release, bowl.age / 1.08], ['localSwing', swing, shot ? 50 + (shot.tick - shot.target) * 1.5 : 0]
    ] as const) {
      const meter = node(id)
      meter.hidden = !visible
      meter.querySelector('i')!.style.left = Math.max(0, Math.min(99, position)) + '%'
    }
    for (const seat of seats) {
      const ownsBat = seat === s.batting
      const assigned = s.options.mode === 'keyboard' || s.controller === seat
      const section = node('localSeat' + seat)
      section.hidden = !assigned
      write('localRole' + seat, (ownsBat ? 'Batting and running' : 'Bowling and fielding') + (assigned ? ' · In control' : ''))
      for (const group of section.querySelectorAll<HTMLElement>('[data-group]')) {
        const k = group.dataset.group
        group.hidden = k === 'bat' ? !ownsBat || !['Prepare', 'Run-up', 'Batting'].includes(phase) :
          k === 'bowl' ? ownsBat || phase !== 'Prepare' :
          k === 'run' ? !ownsBat || phase !== 'Fielding' : ownsBat || !['Batting', 'Fielding'].includes(phase)
      }
      const menu = section.querySelector<HTMLSelectElement>('[data-intent=stroke]')!
      const delivery = section.querySelector<HTMLSelectElement>('[data-intent=delivery]')!
      const formation = section.querySelector<HTMLSelectElement>('[data-intent=formation]')!
      if (document.activeElement !== menu) menu.selectedIndex = Object.keys(strokes).indexOf(s.battingPlans[seat].stroke)
      if (document.activeElement !== delivery) delivery.selectedIndex = bowl.index
      if (document.activeElement !== formation) formation.selectedIndex = Object.keys(formations).indexOf(g.formation)
      const batEffort = menu.parentElement!.parentElement!.querySelector<HTMLInputElement>('input')!
      const bowlEffort = delivery.parentElement!.parentElement!.querySelector<HTMLInputElement>('input')!
      if (document.activeElement !== batEffort) batEffort.value = String(Math.round(s.battingPlans[seat].power * 100))
      if (document.activeElement !== bowlEffort) bowlEffort.value = String(Math.round(bowl.power * 100))
      const play = section.querySelector<HTMLButtonElement>('[data-command=play]')!
      const title = phase === 'Prepare' ? 'Start run-up' : phase === 'Run-up' ? 'Release' :
        phase === 'Batting' ? 'Swing' : phase === 'Break' ? 'Next innings' : 'Next ball'
      play.textContent = title
      play.disabled = !s.allowed(seat, { type: 'play' })
      play.hidden = (phase === 'Fielding' || phase === 'Result') ||
        (['Prepare', 'Run-up'].includes(phase) && ownsBat) || (phase === 'Batting' && !ownsBat) ||
        (['Review', 'Break'].includes(phase) && seat !== s.advanceOwner)
      const end = section.querySelector<HTMLButtonElement>('[data-command=end]')!
      end.textContent = field.selectedEnd === 'striker' ? 'Aim at striker' :
        field.selectedEnd === 'nonStriker' ? 'Aim at bowler' : 'Auto throw target'
      const meter = node<HTMLMeterElement>('localCharge' + seat)
      const power = g.powers.get(settings.teams[seat])!
      meter.hidden = !power.enabled
      meter.value = power.percent
      const powerButton = section.querySelector<HTMLButtonElement>('[data-command=power]')!
      powerButton.hidden = !power.enabled
      powerButton.disabled = !s.allowed(seat, { type: 'power' })
      powerButton.textContent = power.ability.name + ' · ' + power.percent + '%'
      const note = power.enabled ? s.notices[seat] || (power.cooldown ? 'Cooldown · ' + power.cooldown : power.feedback) : ''
      write('localFeedback' + seat, note)
    }
    node('localPass').hidden = s.options.mode !== 'pass' || phase !== 'Fielding'
    const scoreButton = root.querySelector<HTMLButtonElement>('[data-local=scorecard]')!
    scoreButton.textContent = phase === 'Result' ? 'Final scorecard' : 'Scorecard'
  }
  function attach() {
    const s = session!
    const g = engine()!
    g.beforeQuickTick = () => {
      const { handoff, controller } = s
      const phase = s.game.phase
      const ready = s.beforeTick()
      if (handoff !== s.handoff || phase !== s.game.phase || controller !== s.controller) g.requestFrame()
      return ready
    }
    g.onQuick = refresh
    g.onDelivery = ({ entry, evidence }) => {
      caption = commentary.delivery(entry.facts, entry.decision, evidence, {
        finalOver: s.game.card.rules.overs * 6 - s.game.card.balls <= 6,
        ...(s.game.snapshot.result ? { result: matchResultText(s.game) } : {})
      })
      const { boundary, wicket } = entry.decision
      if (boundary) audio.play(boundary === 6 ? 'six' : 'four')
      else if (wicket) audio.play(wicket.kind === 'caught' ? 'catch' : 'applause')
      if (s.game.snapshot.result?.winner) audio.play('victory')
      s.notices[0] = s.notices[1] = ''
    }
    g.onReplayProgress = (percent) => { node<HTMLProgressElement>('localReplayProgress').value = percent }
    g.onReplayEnd = () => { replayOpen = false; refresh(); node('localCard').querySelector('button')?.focus() }
    g.showQuick(s.game)
    g.selectMatchCamera(preferences.motion ? 'Batter' : 'Pitch')
    node<HTMLSelectElement>('localCamera').value = preferences.motion ? 'Batter' : 'Pitch'
  }
  function start(reverse = false) {
    const opening = session?.game.snapshot.innings[0]?.batting
    const reversed: Seat | undefined = reverse && opening ? (opening === settings.teams[0] ? 1 : 0) : undefined
    if (session) settings.seed = (settings.seed + 1000) >>> 0
    const next = new LocalMatch(settings, reversed)
    stop()
    session = next
    settings = structuredClone(next.options)
    caption = ''
    commentary = new Commentary()
    liveMarkup()
    root.classList.toggle('localPassing', next.options.mode === 'pass')
    engine()?.selectVenue(next.venue, preferences.quality, next.game.conditions)
    refresh()
    if (next.handoff === undefined) node('localToss').querySelector('button')?.focus()
  }
  function showCard() {
    const s = session!
    if (s.game.phase === 'Toss' || s.handoff !== undefined || dialog) return
    resetInteraction()
    cardOpen = true
    const g = engine()
    g?.suspend('local-card')
    recorder = preferences.presentation ? [...g?.recorder?.archive ?? []] : []
    if (preferences.presentation && g?.recorder?.latest && !recorder.includes(g.recorder.latest))
      recorder.push(g.recorder.latest)
    const result = s.game.snapshot.result
    node('localCard').innerHTML = `<h2>${escape(matchResultText(s.game))}</h2>
      <p>${escape(ownership(0))} · ${escape(ownership(1))}</p>
      <div class="localActions"><button data-local="backCard">Back to match</button>
        ${result ? '<button class="localPrimary" data-local="rematch">Rematch</button><button data-local="reverse">Reverse batting order</button><button data-local="setup">Match setup</button>' : ''}
        <button data-local="exit">Exit match</button></div>
      <section aria-label="Match highlights">${recorder.map((clip, i) =>
        `<button data-replay="${i}">${clip.kinds.join(' / ') || 'Last delivery'}</button>`).join(' ')}</section>
      ${inningsTables(s.game)}`
    refresh()
    node('localCard').querySelector('button')?.focus()
  }
  function pause(value: boolean) {
    session?.setPaused(value)
    resetInteraction()
    dialog = value ? 'pause' : undefined
    refresh()
    if (!value && !cardOpen && !session?.holding && session?.game.phase !== 'Toss') canvas.focus()
  }
  function submit(seat: Seat, intent: Intent) {
    if (session?.router.submit(seat, intent)) {
      engine()?.requestFrame()
      return true
    }
    return false
  }
  root.onsubmit = (event) => {
    event.preventDefault()
    try {
      readSetup()
      validateProfiles(settings.profiles)
      start()
    } catch (error) {
      setupStatus = error instanceof Error ? error.message : 'Match setup failed'
      if (root.querySelector('#localSetupStatus')) write('localSetupStatus', setupStatus)
    }
  }
  root.onchange = ({ target }) => {
    if (!(target instanceof HTMLSelectElement || target instanceof HTMLInputElement)) return
    if (!session && target.id.startsWith('localTeam')) {
      const seat = target.id.endsWith('0') ? 0 : 1
      settings.teams[seat] = target.value
      node('localCrest' + seat).innerHTML = club(target.value).crest
    } else if (!session && target.id === 'localVenue') {
      const venue = getVenue(target.value)
      setting('localPitch').value = venue.conditions.pitch
      setting('localWeather').value = venue.conditions.weather
    } else if (target.id === 'localCamera') engine()?.selectMatchCamera(target.value as BroadcastCamera)
    else if (target instanceof HTMLSelectElement && session) {
      const seat = asSeat(target.dataset.seat)
      const type = target.dataset.intent
      if (seat !== undefined && (type === 'stroke' || type === 'delivery' || type === 'formation'))
        submit(seat, { type, value: target.selectedIndex })
    }
  }
  root.oninput = ({ target }) => {
    if (target instanceof HTMLInputElement && target.dataset.intent === 'effort') {
      const seat = asSeat(target.dataset.seat)
      if (seat !== undefined) submit(seat, { type: 'effort', value: target.valueAsNumber / 100 })
    }
  }
  root.onclick = (event) => {
    const target = event.target instanceof Element ? event.target.closest('button') : null
    if (!target || target.disabled) return
    const { local: action, bind, profile, command, replay } = target.dataset
    const seat = asSeat(target.dataset.seat)
    if (command && seat !== undefined && event.detail === 0) {
      if (submit(seat, { type: command as Command })) canvas.focus()
      return
    }
    const editing = asSeat(profile)
    if (editing !== undefined && !session) {
      readSetup()
      remap(editing)
    } else if (bind) {
      const owner = asSeat(node('localProfiles').dataset.seat)
      if (owner !== undefined) {
        mapping = { seat: owner, command: bind as Command }
        write('localMapStatus', 'Press a key for ' + commandNames[mapping.command] + '. Escape cancels.')
      }
    } else if (replay !== undefined && recorder[Number(replay)]) {
      const clip = recorder[Number(replay)]!
      if (engine()?.playReplay(clip)) {
        replayOpen = true
        refresh()
        node('localReplay').querySelector('button')?.focus()
      }
    }
    switch (action) {
      case 'close': close(); return
      case 'swap': readSetup(); settings.teams.reverse(); setup(); return
      case 'profileDone':
        mapping = undefined
        node('localProfiles').hidden = true
        node('localSetup').inert = false
        for (const n of seats) write('localProfile' + n, playerLabel(n) + ' profile · ' + keyName(settings.profiles[n].play) + ' to play')
        root.querySelector<HTMLButtonElement>('[data-profile="' + node('localProfiles').dataset.seat + '"]')?.focus()
        return
      case 'defaults': {
        const n = asSeat(node('localProfiles').dataset.seat)!
        mapping = undefined
        settings.profiles = defaultProfiles()
        remap(n)
        return
      }
    }
    const s = session
    if (!s) return
    switch (action) {
      case 'ready':
        if (seat !== undefined && s.acknowledge(seat)) { refresh(); engine()?.requestFrame() }
        break
      case 'bat':
      case 'bowl':
        if (seat !== undefined && s.choose(seat, action)) {
          attach()
          refresh()
          if (!s.holding) canvas.focus()
        }
        break
      case 'pass': s.pass(); refresh(); break
      case 'pause': pause(true); break
      case 'resume': pause(false); break
      case 'resetInput':
        resetInteraction()
        node('localCurtainTitle').textContent = 'Match paused · Controls reset'
        break
      case 'exit': s.setPaused(true); dialog = 'exit'; refresh(); break
      case 'restart': s.setPaused(true); dialog = 'restart'; refresh(); break
      case 'confirmExit': close(); break
      case 'cancelDialog': pause(false); break
      case 'confirmRestart':
      case 'rematch': start(); break
      case 'reverse': start(true); break
      case 'setup': setup(); break
      case 'scorecard': showCard(); break
      case 'backCard':
        cardOpen = false
        engine()?.resume('local-card')
        refresh()
        canvas.focus()
        break
      case 'stopReplay': engine()?.stopReplay(); break
    }
  }
  root.onpointerdown = (event) => {
    if (!session || event.button !== 0 || !(event.target instanceof Element)) return
    const button = event.target.closest('button')
    if (!button || button.disabled) return
    const { seat, command, steer } = button.dataset
    const owner = asSeat(steer ?? seat)
    if (owner === undefined) return
    if (steer !== undefined && session.allowed(owner, { type: 'steer', x: 0, z: 0 })) {
      gesture = { pointer: event.pointerId, seat: owner }
      button.setPointerCapture(event.pointerId)
      return
    }
    if (command && session.router.touchStart(event.pointerId, owner, { type: command as Command }))
      button.setPointerCapture(event.pointerId)
  }
  root.onpointermove = (event) => {
    if (gesture?.pointer !== event.pointerId || !(event.target instanceof HTMLElement)) return
    const box = event.target.getBoundingClientRect()
    session?.steer(gesture.seat, {
      x: (box.left + box.width / 2 - event.clientX) / 26,
      z: (event.clientY - box.top - box.height / 2) / 26
    })
  }
  function endPointer(event: PointerEvent, commit: boolean) {
    if (gesture?.pointer === event.pointerId) {
      session?.steer(gesture.seat)
      gesture = undefined
    }
    const target = event.target instanceof Element ? event.target.closest('button') : null
    const inside = commit && !!target && target.contains(document.elementFromPoint(event.clientX, event.clientY))
    if (session?.router.touchEnd(event.pointerId, inside)) {
      engine()?.requestFrame()
      canvas.focus()
    }
  }
  root.onpointerup = (event) => endPointer(event, true)
  root.onpointercancel = root.onlostpointercapture = (event) => endPointer(event, false)
  canvas.addEventListener('pointerdown', (event) => {
    const s = session
    if (!s || cardOpen || replayOpen || !open() || s.game.phase !== 'Prepare') return
    const rect = canvas.getBoundingClientRect()
    const point = pitchPoint((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height, rect.width / rect.height)
    submit(s.fielding, { type: 'target', ...point })
  })
  window.addEventListener('keydown', (event) => {
    if (!open() || event.ctrlKey || event.metaKey || event.altKey) return
    if (mapping) {
      event.preventDefault()
      if (event.repeat) return
      const { seat, command } = mapping
      if (event.code === 'Escape') {
        mapping = undefined
        write('localMapStatus', 'Remap cancelled')
        return
      }
      if (!canBind(event.code)) {
        write('localMapStatus', 'Choose a supported gameplay key')
        return
      }
      const profile = settings.profiles[seat]
      const old = profile[command]
      profile[command] = event.code
      try {
        validateProfiles(settings.profiles)
        mapping = undefined
        remap(seat)
        write('localMapStatus', commandNames[command] + ' changed to ' + keyName(event.code))
        node('localProfiles').querySelector<HTMLButtonElement>(`[data-bind="${command}"]`)?.focus()
      } catch (error) {
        profile[command] = old
        write('localMapStatus', error instanceof Error ? error.message : 'Conflicting binding')
      }
      return
    }
    const s = session
    if (!s) {
      if (event.code === 'Escape' && !node('localProfiles').hidden) root.querySelector<HTMLButtonElement>('[data-local=profileDone]')?.click()
      return
    }
    const key = s.router.binding(event.code)
    const native = event.target instanceof HTMLElement && (event.target.matches('button,select,input,textarea') ||
      event.target.isContentEditable)
    if ((event.code === 'Escape' || (!native && key?.[1] === 'pause')) && !event.repeat) {
      event.preventDefault()
      if (replayOpen) engine()?.stopReplay()
      else if (dialog) pause(false)
      else pause(true)
      return
    }
    if (!key || cardOpen || replayOpen || native) return
    event.preventDefault()
    if (s.router.press(event.code, event.repeat)) engine()?.requestFrame()
  }, { capture: true })
  window.addEventListener('keyup', (event) => session?.router.release(event.code))
  window.addEventListener('blur', () => {
    resetInteraction()
    session?.router.blur()
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetInteraction() })
  root.addEventListener('focusin', (event) => {
    if (event.target instanceof HTMLElement && event.target.matches('input,select,textarea')) resetInteraction()
  })
  opener.onclick = () => { setupStatus = ''; setup() }
  return { open, reset: () => { if (open()) close() } }
}
