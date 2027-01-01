import { bindSwipe } from '../input/swipe'
import { replayAngle } from '../presentation/motion'
import type { GameEngine } from '../engine/game'
import type { NetworkView } from '../engine/scene'
import { onlineConditions } from '../core/online/conditions'
import { defaultSettings, type Lobby, type MatchAction, type ServerMessage, type Settings, type Snapshot, type WireCard } from '../core/online/protocol'
import { club, clubs, player } from '../core/teams/clubs'
import { lineup, matchup } from '../core/teams/lineup'
import { formats, preset, type Format } from '../core/rules/competition'
import { surfaces, weatherTypes, type PitchProfile, type Weather } from '../core/environment'
import { getVenue, venues } from '../core/venues'
import { formations } from '../core/quick/field'
import { deliveries, pitchPoint } from '../core/delivery'
import { strokes } from '../core/practice'
import { audio, preferences } from '../presentation/shell'
import { ReplayClock, stride, type Clip } from '../presentation/replay'
import { inningsTables, matchResultText } from '../presentation/scorecard'
import { Connection } from './client'
import './panel.css'

const options = (names: readonly string[]) => names.map((name, i) => '<option value="' + i + '">' + name + '</option>').join('')
const settingsOptions = (names: readonly string[]) => names.map((name) => '<option>' + name + '</option>').join('')
const teams = clubs.map((c) => '<option value="' + c.id + '">' + c.name + '</option>').join('')
const labels: Partial<Record<MatchAction['kind'], string>> = {
  start: 'Start run-up', release: 'Release ball', swing: 'Swing bat', advance: 'Continue',
  left: 'Aim left', right: 'Aim right', up: 'Aim fuller', down: 'Aim shorter',
  run: 'Call run', cancel: 'Cancel run', dive: 'Dive', catch: 'Attempt catch', throw: 'Throw ball',
  end: 'Change throw end', power: 'Activate Feather Power'
}
const keys: Record<string, MatchAction['kind']> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyR: 'run', KeyX: 'cancel', KeyV: 'dive', KeyC: 'catch', KeyT: 'throw', KeyE: 'end', KeyF: 'power'
}
const moves = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const
const button = (key: string, label: string) => '<button type="button" data-online="' + key + '">' + label + '</button>'
const control = (key: string, label: string) => '<button type="button" data-command="' + key + '">' + label + '</button>'

export function onlinePanel(engine: () => GameEngine | undefined) {
  const root = document.querySelector<HTMLElement>('#onlineMultiplayerPanel')!
  const menu = document.querySelector<HTMLButtonElement>('#onlineMultiplayer')!
  const canvas = document.querySelector('canvas')!
  const node = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!
  const form = () => node<HTMLFieldSetElement>('onlineSettings')
  const open = () => !root.hidden
  let lobby: Lobby | null = null
  let match = ''
  let waiting = false
  let connected = false
  let status = ''
  let notice = ''
  let epoch = -1
  let card: WireCard[] = []
  let clips: Extract<ServerMessage, { type: 'card' }>['clips'] = []
  let uniforms: NetworkView['kit'] | undefined
  let colors: [string, string] = ['#ffffff', '#101936']
  let playback: { clip: Clip; clock: ReplayClock } | undefined
  let raf = 0
  let exitOpen = false
  let report = ''
  let steering: [number, number] | undefined
  let steerAt = 0
  let effectAt = 0
  let resumeUntil = 0
  let liveMode = false

  function markup() {
    root.innerHTML = `
      <div class="onlineHeader">
        <div><h2>Online Multiplayer</h2><p id="onlineConnection" role="status"></p></div>
        <div>${button('card', 'Scorecard')}${button('exit', 'Exit online')}</div>
      </div>
      <p id="onlineNotice" role="status"></p>
      <div id="onlineLobby">
        <fieldset id="onlineSettings"><legend>Match settings</legend>
          <div class="onlineGrid">
            <label>Format<select id="onlineFormat">${settingsOptions(Object.keys(formats))}</select></label>
            <label>Stadium<select id="onlineVenue">${venues.map((v) => '<option value="' + v.id + '">' + v.name + '</option>').join('')}</select></label>
            <label>Pitch<select id="onlinePitch">${settingsOptions(Object.keys(surfaces))}</select></label>
            <label>Weather<select id="onlineWeather">${settingsOptions(weatherTypes)}</select></label>
            <label>Mode<select id="onlinePower"><option value="classic">Classic</option><option value="power">Feather Power</option></select></label>
            <label>Fielding<select id="onlineAssisted"><option value="assisted">Assisted</option><option value="manual">Manual</option></select></label>
          </div>
        </fieldset>
        <div id="onlineSearch" class="onlineRow">
          ${button('queue', 'Find public match')}${button('create', 'Create private room')}
          <label>Invitation code<input id="onlineJoin" placeholder="8-character code" maxlength="8" autocomplete="off" spellcheck="false"></label>
          ${button('join', 'Join private room')}${button('cancelQueue', 'Cancel search')}
        </div>
        <div id="onlineRoom" hidden>
          <div class="onlineRow"><strong id="onlineCode"></strong>${button('copy', 'Copy invitation code')}${button('configure', 'Apply match settings')}</div>
          <div class="onlineGrid"><div id="onlineSeat0"></div><div id="onlineSeat1"></div></div>
          <div class="onlineRow"><label>Your franchise<select id="onlineTeam">${teams}</select></label>
            ${button('ready', 'Ready')}${button('leave', 'Leave room')}
          </div>
        </div>
      </div>
      <div id="onlinePlay" hidden>
        <div class="onlineStrip"><strong id="onlineScore"></strong><p id="onlineRole"></p><p id="onlineCommentary" aria-live="polite"></p></div>
        <div id="onlineDeck">
          <p id="onlineWait" role="status"></p>
          <div id="onlineToss">${button('bat', 'Choose to bat')}${button('bowl', 'Choose to bowl')}</div>
          <label data-choice="stroke">Shot<select id="onlineStroke">${options(Object.keys(strokes))}</select></label>
          <label data-choice="delivery">Delivery<select id="onlineDelivery">${options(deliveries.map((d) => d.name))}</select></label>
          <label data-choice="formation">Field<select id="onlineFormation">${options(Object.keys(formations))}</select></label>
          <label data-choice="effort">Effort<input id="onlineEffort" type="range" min="0" max="100" step="2" value="80"></label>
          <label data-choice="select">Fielder<select id="onlineFielder"></select></label>
          <div id="onlineMove" hidden>${control('move-left', 'Move ←')}${control('move-right', 'Move →')}${control('move-up', 'Move ↑')}${control('move-down', 'Move ↓')}</div>
          <div class="onlineRow" id="onlineActions">${Object.entries(labels).map(([key, label]) => control(key, label)).join('')}</div>
          <div id="onlineTiming" hidden aria-label="Timing meter"><span></span><div><i></i></div></div>
          <small id="onlineCharge"></small><small id="onlineInput" role="status"></small>
          <p id="onlineResult"></p>${button('rematch', 'Request rematch')}${button('leaveResult', 'Return to lobby')}
          <details id="onlineKeys"><summary>Keyboard controls</summary>Space plays the current action. Arrows aim or move. R calls a run, X cancels, V dives, C catches, T throws, E changes ends, F activates Feather Power.</details>
        </div>
      </div>
      <section id="onlineCard" class="onlineSheet" aria-label="Online scorecard" hidden>
        <div class="onlineRow"><h3>Online scorecard</h3>${button('closeCard', 'Back to match')}</div>
        <div id="onlineTables"></div><div id="onlineClips"></div>
      </section>
      <div id="onlineExit" class="onlineSheet" role="alertdialog" aria-label="Confirm exit" hidden>
        <h3>Leave Online Multiplayer?</h3><p>Leaving an active match ends it for both players.</p>
        ${button('confirmExit', 'Leave online')}${button('keepPlaying', 'Stay')}
      </div>`
    apply(defaultSettings)
  }
  function apply(settings: Settings) {
    node<HTMLSelectElement>('onlineFormat').value = settings.format
    node<HTMLSelectElement>('onlineVenue').value = settings.venue
    node<HTMLSelectElement>('onlinePitch').value = settings.pitch
    node<HTMLSelectElement>('onlineWeather').value = settings.weather
    node<HTMLSelectElement>('onlinePower').value = settings.power ? 'power' : 'classic'
    node<HTMLSelectElement>('onlineAssisted').value = settings.assisted ? 'assisted' : 'manual'
  }
  function settings(): Settings {
    const value = (name: string) => node<HTMLSelectElement>('online' + name).value
    return { format: value('Format') as Format, venue: value('Venue'), pitch: value('Pitch') as PitchProfile,
      weather: value('Weather') as Weather, power: value('Power') === 'power', assisted: value('Assisted') === 'assisted' }
  }
  const actionButton = (action: string) => root.querySelector<HTMLButtonElement>('[data-online="' + action + '"]')!
  function scorecard() {
    node('onlineTables').innerHTML = inningsTables({ snapshot: { innings: card }, profile: player }) || '<p>The first innings has yet to begin.</p>'
    const list = node('onlineClips')
    list.replaceChildren()
    for (const clip of clips) {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.clip = clip.id
      b.textContent = 'Watch ' + (clip.labels.join(' · ') || 'last delivery')
      list.append(b)
    }
  }
  function renderLobby() {
    const live = !!match
    root.classList.toggle('onlineLive', live)
    node('onlineLobby').hidden = live
    node('onlinePlay').hidden = !live
    actionButton('card').hidden = !live
    node('onlineNotice').textContent = notice
    node('onlineRoom').hidden = !lobby
    node('onlineSearch').hidden = !!lobby
    const host = lobby?.host === lobby?.seat
    form().disabled = !connected || waiting || (!!lobby && (!host || lobby.mode !== 'private'))
    for (const name of ['create', 'join', 'queue']) actionButton(name).disabled = !connected || waiting
    actionButton('cancelQueue').hidden = !waiting
    actionButton('copy').hidden = !lobby?.code || !navigator.clipboard
    actionButton('configure').hidden = !lobby || !host || lobby.mode !== 'private'
    if (lobby) {
      node('onlineCode').textContent = lobby.code ? 'Invitation code ' + lobby.code : 'Public match found'
      for (const i of [0, 1] as const) {
        const member = lobby.members[i]
        const c = member ? club(member.team) : null
        node('onlineSeat' + i).innerHTML = '<strong>Player ' + (i + 1) + (lobby.host === i ? ' · Host' : '') +
          (lobby.seat === i ? ' · You' : '') + '</strong><div class="onlineTeam">' +
          (c ? c.crest + '<span>' + c.name + '<br>' + (!member?.connected ? 'Disconnected' :
            member.ready ? 'Ready' : 'Connected') + '</span>' : 'Waiting for opponent') + '</div>'
      }
      const select = node<HTMLSelectElement>('onlineTeam')
      select.value = lobby.members[lobby.seat]?.team ?? ''
      select.disabled = !connected
      actionButton('ready').disabled = !connected || !lobby.members.every((m) => m?.connected)
      actionButton('ready').textContent = lobby.members[lobby.seat]?.ready ? 'Cancel ready' : 'Ready'
    }
  }
  let actionStamp = ''
  function write(el: HTMLElement, text: string) {
    if (el.textContent !== text) el.textContent = text
  }
  function live(state: Snapshot) {
    if (root.dataset.phase !== state.phase) root.dataset.phase = state.phase
    root.dataset.tick = String(state.tick)
    const seat = lobby?.seat ?? 0
    const me = lobby?.members[seat]
    const batting = lobby?.members[state.batting]
    const score = state.innings
      ? (batting ? club(batting.team).name + ' · ' : '') + state.runs + '/' + state.wickets +
        ' · ' + state.overs + ' / ' + state.limit + ' ov' + (state.target === null ? '' : ' · Target ' + state.target)
      : 'Waiting for the toss'
    write(node('onlineScore'), score)
    write(node('onlineRole'), (me ? club(me.team).name + ' · ' : '') +
      (state.phase === 'Toss' ? (seat === state.toss ? 'You have the toss' : 'Opponent has the toss') :
        state.innings ? ('Innings ' + state.innings + ' · ' + (seat === state.batting ? 'Batting' : 'Bowling and fielding') + ' · ' + state.phase) : state.phase))
    const canPlay = connected && !state.paused && !exitOpen
    const available = canPlay ? state.available : []
    const rematch = actionButton('rematch')
    const availableChoices = new Set(available)
    const stamp = available.join('/') + '/' + state.reversed
    if (stamp !== actionStamp) {
      actionStamp = stamp
      for (const b of root.querySelectorAll<HTMLButtonElement>('#onlineActions button'))
        b.hidden = !availableChoices.has(b.dataset.command as MatchAction['kind'])
      for (const group of root.querySelectorAll<HTMLElement>('[data-choice]'))
        group.hidden = !availableChoices.has(group.dataset.choice as MatchAction['kind'])
      node('onlineToss').hidden = !availableChoices.has('toss')
      actionButton('bowl').hidden = state.reversed
      node('onlineMove').hidden = !availableChoices.has('steer')
      if (state.phase !== 'Toss' && root.contains(document.activeElement) &&
        (document.activeElement as HTMLElement).closest('[hidden]')) canvas.focus()
    }
    const timing = node('onlineTiming')
    timing.hidden = !state.timing || !canPlay
    if (state.timing) timing.dataset.delta = String(Math.round(connection.timing(performance.now()) ?? 0))
    write(node('onlineWait'), !connected ? 'Reconnecting to the match…' :
      state.paused ? 'Opponent disconnected · match paused' :
        (!available.length && !state.result ? 'Waiting for opponent' : ''))
    write(node('onlineResult'), state.result ? matchResultText({ snapshot: { result: state.result } }) : '')
    rematch.hidden = !state.result || !lobby?.members.every((m) => m?.connected)
    rematch.disabled = !canPlay || !!lobby?.members[seat]?.rematch
    write(rematch, lobby?.members[seat]?.rematch ? 'Rematch requested' : 'Request rematch')
    actionButton('leaveResult').hidden = !state.result
    const m = state.power[seat]
    write(node('onlineCharge'), lobby?.settings.power && m
      ? 'Power ' + Math.round(m.charge) + '% · ' + (m.active ? 'Active' : m.cooldown ? 'Cooldown ' + m.cooldown : m.uses + ' used')
      : state.own.aim ? 'Target ' + state.own.aim.x.toFixed(2) + ', ' + state.own.aim.z.toFixed(2) :
        availableChoices.has('stroke') ? 'Shot angle ' + state.own.angle + '°' :
        state.own.end ? 'Throw end ' + state.own.end : '')
    if (state.epoch !== epoch) {
      steering = undefined
      epoch = state.epoch
      node<HTMLSelectElement>('onlineStroke').value = String(state.own.shot)
      node<HTMLSelectElement>('onlineDelivery').value = String(state.own.delivery)
      node<HTMLSelectElement>('onlineFormation').value = String(Object.keys(formations).indexOf(state.own.formation))
      node<HTMLInputElement>('onlineEffort').value = String(Math.round(state.own.effort * 100))
      node<HTMLSelectElement>('onlineFielder').replaceChildren(...state.players.slice(0, 11)
        .map((id, i) => new Option(player(id).name, String(i))))
    }
  }
  const poseBuffer = new Float32Array(stride)
  function pose(now: number): NetworkView | undefined {
    const view = connection.frames.pose(now, preferences.motion, poseBuffer)
    if (!uniforms || !view || !lobby) return
    const { state } = view
    const replay = playback
    const replayPosition = replay ? (replay.clock.step(now), replay.clock.position) : 0
    const clip: Clip = replay?.clip ?? { id: state.delivery, frames: view.pose, players: state.players, kinds: [] }
    const field = state.phase === 'Fielding' || ['Review', 'Break', 'Result'].includes(state.phase)
    return { clip, position: replayPosition,
      angle: replay ? replayAngle(replay.clip.kinds, preferences.motion) : field ? (preferences.motion ? 'Wide' : 'Follow') : 'Stance',
      kit: uniforms, side: lobby.members[state.batting]?.team ?? '', runs: state.runs,
      aim: replay ? null : state.own.aim, selected: replay || !field ? '' : state.own.selected, tick: state.tick, colors }
  }
  function onMessage(m: ServerMessage) {
    if (!open()) return
    if (m.type === 'error') notice = m.message
    else if (m.type === 'queue') {
      waiting = m.waiting
      notice = waiting ? 'Searching for compatible players…' : ''
    } else if (m.type === 'lobby') {
      const changed = JSON.stringify(lobby?.settings) !== JSON.stringify(m.lobby?.settings)
      lobby = m.lobby
      resumeUntil = lobby?.graceMs == null ? 0 : performance.now() + lobby.graceMs
      if (lobby && changed) apply(lobby.settings)
      if (lobby && !lobby.match && !waiting) notice = ''
      if (!lobby) resetMatch()
    } else if (m.type === 'start' && m.match !== match && lobby?.match === m.match) {
      resetMatch()
      match = m.match
      const ids = lobby.members.map((m) => m?.team)
      if (ids[0] && ids[1]) {
        const selections = [lineup(club(ids[0])), lineup(club(ids[1]))]
        const fixture = matchup(selections[0]!, selections[1]!, preset(lobby.settings.format))
        uniforms = { selections, profile: player, kits: fixture.kits }
        colors = [fixture.kits[ids[0]]!.shirt, fixture.kits[ids[1]]!.shirt]
      }
      engine()?.selectVenue(getVenue(lobby.settings.venue), preferences.quality, onlineConditions(lobby.settings))
      const view = engine()
      if (view) {
        view.networkDiagnostics = () => ({
          'RTT ms': connection.rtt?.toFixed(1) ?? '—',
          'snapshot Hz': (1000 / connection.frames.spacing).toFixed(1),
          'ack ms': connection.feedback?.toFixed(1) ?? '—'
        })
        view.showNetwork(pose)
      }
    } else if (m.type === 'snapshot') {
      if (match === m.state.match) live(m.state)
      return
    } else if (m.type === 'card' && m.match === match) {
      card = m.innings
      clips = m.clips
      if (!node('onlineCard').hidden) scorecard()
      return
    } else if (m.type === 'event' && m.match === match) {
      node('onlineCommentary').textContent = m.text
      if (m.wicket || m.boundary) {
        effectAt = performance.now()
        audio.play(m.wicket ? 'stumps' : m.boundary === 6 ? 'six' : 'four')
      }
      return
    } else if (m.type === 'ack') {
      if (!m.accepted) {
        notice = m.reason ?? 'Action rejected'
        node('onlineNotice').textContent = notice
      } else if (notice) {
        notice = ''
        node('onlineNotice').textContent = notice
      }
      return
    } else if (m.type === 'clip' && m.match === match) {
      const state = connection.frames.latest
      if (!state || !['Review', 'Break', 'Result'].includes(state.phase)) return
      playback = { clip: { id: m.clip.id, players: m.clip.players, kinds: m.clip.labels,
        frames: Float32Array.from(m.clip.frames) }, clock: new ReplayClock(m.clip.frames.length / stride) }
      node('onlineCard').hidden = true
      report = 'Replay · Space returns to live play'
      return
    } else if (m.type === 'pong') return
    renderLobby()
    if (connection.frames.latest && match) live(connection.frames.latest)
  }
  const connection = new Connection(onMessage, (s) => {
    status = s
    connected = connection.connected
    steering = undefined
    if (connection.frames.latest) live(connection.frames.latest)
    if (open()) renderLobby()
  })
  function resetMatch() {
    if (match) {
      const view = engine()
      if (view) {
        view.networkDiagnostics = undefined
        view.showNetwork()
      }
      engine()?.selectVenue(getVenue(defaultSettings.venue), preferences.quality)
    }
    match = ''
    playback = undefined
    report = ''
    card = []
    clips = []
    uniforms = undefined
    epoch = -1
    actionStamp = ''
    steering = undefined
    node('onlineCard').hidden = true
    node('onlineCommentary').textContent = ''
  }
  function frame(now: number) {
    if (!open()) return
    const ping = connection.rtt
    const wait = resumeUntil > now ? ' · ' + Math.ceil((resumeUntil - now) / 1000) + 's to reconnect' : ''
    const line = (report || status + (ping === undefined ? '' : ' · ' + Math.round(ping) + ' ms ping')) + wait
    if (node('onlineConnection').textContent !== line) node('onlineConnection').textContent = line
    if (steering && now - steerAt >= 80) {
      steerAt = now
      connection.command({ kind: 'steer', x: steering[0], z: steering[1] })
    }
    const pending = connection.pendingTiming
    write(node('onlineInput'), pending === 'release' ? 'Release input sent' : pending === 'swing' ? 'Swing input sent' : '')
    const timing = connection.timing(now)
    if (timing !== null && !node('onlineTiming').hidden) {
      const t = node('onlineTiming')
      t.querySelector('i')!.style.left = Math.min(100, Math.max(0, 50 - timing * 1.5)) + '%'
      const text = connection.frames.latest?.timing?.kind === 'release' ? 'Release at the green mark' : 'Swing at the green mark'
      if (t.querySelector('span')!.textContent !== text) t.querySelector('span')!.textContent = text
      t.dataset.delta = String(Math.round(timing))
    }
    const effect = effectAt > 0 && now - effectAt < 650
    if (liveMode !== effect) {
      liveMode = effect
      root.classList.toggle('onlineHit', effect)
    }
    if (playback && playback.clock.position >= playback.clock.length - 1) {
      playback = undefined
      report = ''
    }
    raf = requestAnimationFrame(frame)
  }
  function reset() {
    if (!open()) return
    resetMatch()
    connection.close()
    window.cancelAnimationFrame(raf)
    root.hidden = true
    root.replaceChildren()
    lobby = null
    notice = status = ''
    waiting = connected = exitOpen = false
    menu.focus()
  }
  function exit(value: boolean) {
    exitOpen = value
    node('onlineExit').hidden = !value
    if (value) actionButton('confirmExit').focus()
    else actionButton('exit').focus()
    steering = undefined
    if (connection.frames.latest) live(connection.frames.latest)
  }
  menu.onclick = () => {
    if (!engine() || open()) return
    root.hidden = false
    markup()
    renderLobby()
    connection.open()
    raf = requestAnimationFrame(frame)
    actionButton('exit').focus()
  }
  root.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!b || (exitOpen && !node('onlineExit').contains(b))) return
    const name = b.dataset.online
    const command = b.dataset.command
    if (b.dataset.clip) {
      connection.send({ type: 'replay', match, clip: b.dataset.clip })
      return
    }
    if (command && !command.startsWith('move-')) connection.command({ kind: command } as MatchAction)
    switch (name) {
      case 'queue': case 'create': case 'configure':
        connection.send({ type: name, settings: settings() })
        break
      case 'join': {
        const code = node<HTMLInputElement>('onlineJoin').value.trim().toUpperCase()
        if (/^[A-Z2-9]{8}$/.test(code)) connection.send({ type: 'join', code })
        else {
          notice = 'Enter the eight-character invitation code'
          renderLobby()
          node('onlineJoin').focus()
        }
        break
      }
      case 'cancelQueue': case 'rematch':
        connection.send({ type: name })
        break
      case 'ready':
        if (lobby) connection.send({ type: 'ready', value: !lobby.members[lobby.seat]?.ready })
        break
      case 'leave': case 'leaveResult':
        connection.send({ type: 'leave' })
        break
      case 'bat': case 'bowl':
        connection.command({ kind: 'toss', choice: name })
        break
      case 'copy':
        if (lobby?.code) void navigator.clipboard?.writeText(lobby.code).then(() => {
          notice = 'Invitation code copied'
          if (open()) renderLobby()
        }, () => {
          notice = 'Copy the invitation code shown above'
          if (open()) renderLobby()
        })
        break
      case 'card':
        scorecard()
        node('onlineCard').hidden = false
        actionButton('closeCard').focus()
        break
      case 'closeCard':
        node('onlineCard').hidden = true
        actionButton('card').focus()
        break
      case 'exit': exit(true); break
      case 'keepPlaying': exit(false); break
      case 'confirmExit': reset(); break
    }
  }
  root.onchange = (event) => {
    const input = event.target as HTMLInputElement | HTMLSelectElement
    if (input.id === 'onlineTeam') connection.send({ type: 'team', team: input.value })
    else if (input.id === 'onlineStroke') connection.command({ kind: 'stroke', value: Number(input.value) })
    else if (input.id === 'onlineDelivery') connection.command({ kind: 'delivery', value: Number(input.value) })
    else if (input.id === 'onlineFormation') connection.command({ kind: 'formation', value: Number(input.value) })
    else if (input.id === 'onlineEffort') connection.command({ kind: 'effort', value: Number(input.value) / 100 })
    else if (input.id === 'onlineFielder') connection.command({ kind: 'select', value: Number(input.value) })
  }
  function stopSteering() {
    if (!steering) return
    steering = undefined
    connection.command({ kind: 'steer', x: 0, z: 0 })
  }
  function startSteering(value: readonly [number, number]) {
    steering = [...value]
    steerAt = performance.now()
    connection.command({ kind: 'steer', x: value[0], z: value[1] })
  }
  root.onpointerdown = (event) => {
    const b = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    const part = b?.dataset.command?.split('-')
    if (!b || !part || part[0] !== 'move' || exitOpen) return
    const key = part[1]!
    b.setPointerCapture(event.pointerId)
    startSteering(key === 'left' ? [1, 0] : key === 'right' ? [-1, 0] : key === 'up' ? [0, -1] : [0, 1])
  }
  root.onpointerup = root.onpointercancel = root.onlostpointercapture = stopSteering
  window.addEventListener('blur', stopSteering)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSteering() })
  canvas.addEventListener('pointerdown', (e) => {
    if (!open() || exitOpen || !connection.frames.latest?.own.aim) return
    const box = canvas.getBoundingClientRect()
    const aim = pitchPoint((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height, box.width / box.height)
    if (aim) connection.command({ kind: 'target', ...aim })
  })
  const canSwipe = () => open() && !exitOpen && !playback && node('onlineCard').hidden &&
    !!connection.frames.latest?.available.includes('stroke')
  bindSwipe(canvas, canSwipe, (gesture) => {
    const state = connection.frames.latest
    if ('aim' in gesture) {
      const kind = gesture.aim < 0 ? 'left' : 'right'
      if (state?.available.includes(kind)) connection.command({ kind })
    }
    else if ('stroke' in gesture) connection.command({ kind: 'stroke', value: Object.keys(strokes).indexOf(gesture.stroke) })
  })
  window.addEventListener('keydown', (e) => {
    if (!open() || e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!node('onlineCard').hidden) node('onlineCard').hidden = true
      else exit(!exitOpen)
      return
    }
    if (!exitOpen && e.code === 'Enter' && e.target === node('onlineJoin')) {
      e.preventDefault()
      actionButton('join').click()
      return
    }
    if (exitOpen || !node('onlineCard').hidden ||
      (e.target instanceof HTMLElement && e.target.matches('input,select,button,summary'))) return
    if (e.code === 'Space' && playback) {
      e.preventDefault()
      playback = undefined
      report = ''
      return
    }
    const s = connection.frames.latest
    const move = moves[e.code as keyof typeof moves]
    const action = e.code === 'Space' ? s?.available.find((k) => ['start', 'release', 'swing', 'advance'].includes(k)) : keys[e.code]
    if (move && s?.available.includes('steer')) {
      if (!e.repeat) startSteering(move)
      e.preventDefault()
    } else if (action) {
      if (!e.repeat) connection.command({ kind: action } as MatchAction)
      e.preventDefault()
    }
  })
  window.addEventListener('keyup', (e) => { if (Object.hasOwn(moves, e.code)) stopSteering() })
  return { reset, open }
}
