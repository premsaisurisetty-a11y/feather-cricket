import { Preview } from './characters/show'
import { config, species } from './characters/rig'
import { clubs, club, player } from './core/teams/clubs'
import { attributes, roles } from './core/teams/players'
import { defaults, QuickMatch } from './core/quick/game'
import { formats, type Format, notation, check } from './core/rules/competition'
import { type Level, levels } from './core/quick/ai'
import { flagship, getVenue } from './core/venues'
import { bills, celebrations, cosmetics, dress, eyes, fits, palettes, sizes, startingAppearance, styles,
  type Appearance, type Cosmetic, type Creator } from './core/career/profile'
import { achievements, achievementReward, objectiveMet, ProgressionManager, stages, startCareer } from './core/career/progression'
import { fieldSuccess, training, trainingLevels, type TrainingId, type TrainingLevel } from './core/career/training'
import type { Bowling } from './core/bowling'
import type { Practice } from './core/practice'
import type { GameEngine } from './engine/game'
import type { CompetitionMatch } from './quickPanel'
import type { SaveManager } from './persistence/saves'
import './career.css'

const node = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const options = (rows: readonly (readonly [string, string])[], selected: string) =>
  rows.map(([id, name]) => `<option value="${escape(id)}"${id === selected ? ' selected' : ''}>${escape(name)}</option>`).join('')
const pairs = (values: readonly string[]) => values.map((v) => [v, v] as const)
const measure = (value: number, n: number) => n ? (value / n).toFixed(2) : '—'
const tabs = ['Dashboard', 'Player profile', 'Training', 'Skills', 'Franchise', 'Equipment', 'Achievements', 'Statistics', 'Rewards', 'Saves'] as const
type Tab = (typeof tabs)[number]
type DrillPort<T> = { train: (callback: (data: T) => void, index: number) => void; close: () => void }
interface Ports {
  engine: () => GameEngine | undefined
  play: (match: CompetitionMatch) => void
  tournament: (team: string) => void
  batting: DrillPort<Practice> & { hand: (hand: 1 | -1) => void }
  bowling: DrillPort<Bowling>
}
function saveFile(name: string, content: string) {
  const uri = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = uri
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(uri), 1000)
}

export function careerPanel(saves: SaveManager, ports: Ports) {
  const root = node('careerHub')
  const drill = node('careerExercise')
  const opener = node<HTMLButtonElement>('career')
  let view: Tab = 'Dashboard'
  let status = ''
  let editing = false
  let loaded = false
  let draft: Creator = {
    name: '', team: clubs[0]!.id, appearance: { ...startingAppearance }, number: 99,
    bat: 'Right', style: 'Medium pace', role: 'Opening batter'
  }
  let preview: Preview | undefined
  let level: Level = 'Normal'
  let format: Format = 'Super Over'
  let opponent = clubs[1]!.id
  let venue = flagship.id
  let power = false
  let activity: TrainingId = 'timing'
  let difficulty: TrainingLevel = 'Guided'
  const profile = () => saves.data.career
  const notify = (message: string) => {
    status = message
    const notice = root.querySelector('#careerStatus')
    if (notice) notice.textContent = message
  }
  function persist() {
    const saving = saves.persist()
    const statusLine = root.querySelector('#storageStatus')
    if (statusLine) statusLine.textContent = saves.status
    void saving.then(() => {
      const notice = root.querySelector('#storageStatus')
      if (notice) notice.textContent = saves.status
    }).catch((error: unknown) => notify(error instanceof Error ? error.message : 'Invalid career state'))
  }
  function stopPreview() {
    if (!preview) return
    ports.engine()?.showPreview()
    preview = undefined
    delete root.dataset.preview
    ports.engine()?.select()
  }
  function showPreview(appearance: Appearance, body: Partial<ReturnType<typeof config>> = {}) {
    const engine = ports.engine()
    if (!engine) return
    const actor = preview ?? new Preview()
    actor.species = appearance.species
    actor.kit = 'Batting'
    actor.angle ||= 0.25
    actor.zoom = 0.85
    actor.action = 'Idle'
    const number = Number.isInteger(draft.number) && draft.number >= 1 && draft.number <= 99 ? draft.number : 99
    actor.look = { ...config(appearance.species, 'Batting', club(draft.team).kits.Home.shirt, number),
      ...appearance, ...body }
    preview = actor
    root.dataset.preview = 'true'
    engine.showPreview(actor)
  }
  function hide() {
    stopPreview()
    root.hidden = true
  }
  async function open(tab: Tab = 'Dashboard') {
    root.hidden = false
    root.innerHTML = '<p role="status">Opening career…</p>'
    await saves.ready()
    loaded = true
    view = tab
    editing = false
    if (profile()) draft = fromProfile()
    render(true)
  }
  function fromProfile(): Creator {
    const p = profile()!
    return {
      name: p.entry.player.name, team: p.entry.player.team, appearance: structuredClone(p.appearance),
      number: p.entry.player.number, bat: p.entry.player.bat, style: p.entry.player.style as Creator['style'], role: p.entry.player.role
    }
  }
  function appearanceForm() {
    const { appearance: a } = draft
    const colors = (values: readonly string[], names: readonly string[]) => values.map((v, i) => [v, names[i]!] as const)
    return `<div class="careerFields">
      <label>Bird species<select name="species">${options(pairs(species), a.species)}</select></label>
      <label>Feather color<select name="feather">${options(colors(palettes, ['Slate', 'Pearl', 'Copper', 'Ink', 'Rose', 'Jade', 'Sand']), a.feather)}</select></label>
      <label>Feather pattern<select name="pattern">${options([['stripe','Striped'],['plain','Plain']], a.pattern)}</select></label>
      <label>Eye color<select name="eyes">${options(colors(eyes, ['Umber', 'Amber', 'Jade', 'Violet']), a.eyes)}</select></label>
      <label>Beak color<select name="beak">${options(colors(bills, ['Ochre', 'Honey', 'Chestnut', 'Coral']), a.beak)}</select></label>
      <label>Body proportions<select name="scale">${options(sizes.map((s, i) => [String(s), ['Compact', 'Standard', 'Tall'][i]!] as const), String(a.scale))}</select></label>
      <label>Celebration<select name="celebration">${options(pairs(celebrations), a.celebration)}</select></label></div>`
  }
  function creator() {
    return `<p>Live 3D preview · interim art</p><form id="careerCreator">
      ${editing ? '' : `<div class="careerFields">
        <label>Player name<input name="name" maxlength="24" required value="${escape(draft.name)}"></label>
        <label>Starting franchise<select name="team">${options(clubs.map((c) => [c.id, c.name]), draft.team)}</select></label>
        <label>Jersey number<input name="number" type="number" min="1" max="99" required value="${draft.number}"></label>
        <label>Batting hand<select name="bat">${options(pairs(['Right', 'Left']), draft.bat)}</select></label>
        <label>Bowling style<select name="style">${options(pairs(styles), draft.style)}</select></label>
        <label>Preferred role<select name="role">${options(pairs(roles), draft.role)}</select></label></div>`}
      ${appearanceForm()}<div class="careerActions"><button class="careerPrimary" type="submit">${editing ? 'Save appearance' : 'Create career'}</button>
      <button type="button" data-career-action="orbit">Rotate preview</button>
      ${editing ? '<button type="button" data-career-action="cancel">Cancel</button>' : ''}</div></form>`
  }
  function body() {
    const p = profile()!
    const rival = p.entry.player.team
    const stats = p.stats
    switch (view) {
      case 'Dashboard': {
        const next = stages[p.stage + 1]
        return `<h3>${escape(p.entry.player.name)} · ${stages[p.stage]!.name}</h3><p>${club(rival).name} · ${p.entry.player.role}</p>
          <p>${p.xp} XP · ${p.tokens} Plumes</p>
          ${next ? `<label>XP toward ${next.name}<progress value="${Math.min(next.xp, p.xp)}" max="${next.xp}"></progress></label>
            <p>${objectiveMet(p, p.stage + 1) ? 'Objective complete' : next.objective} · ${next.xp} XP required</p>` : '<p>Feather Legend complete</p>'}
          <button data-career-tab="Training">Go to training</button> <button data-career-tab="Franchise">Play career cricket</button>
          <details><summary>Career stages and objectives</summary><ol>${stages.map((s, i) =>
            `<li>${s.name} · ${s.xp} XP · ${s.objective} · ${i <= p.stage ? 'Complete' : 'Upcoming'}${s.reward ? ' · ' + cosmetics[s.reward].name : ''}</li>`).join('')}</ol></details>`
      }
      case 'Player profile': return `<h3>${escape(p.entry.player.name)} · #${p.entry.player.number}</h3>
        <p>${p.appearance.species} · ${p.entry.player.bat}-hand batting · ${p.entry.player.style}</p>
        <button data-career-action="customize">Customize appearance</button>`
      case 'Training': return `<h3>Training center</h3><div class="careerFields">
        <label>Activity<select id="careerActivity">${options(Object.entries(training).map(([id, t]) => [id, t.name]), activity)}</select></label>
        <label>Difficulty<select id="careerTrainingLevel">${options(pairs(trainingLevels), difficulty)}</select></label>
        </div><p>${training[activity].objective}</p><p>First pass at each difficulty earns 16 XP and 10 Plumes.</p>
        <button class="careerPrimary" data-career-action="train">Start training</button>
        <details><summary>Training history (${p.training.length})</summary><ol>${p.training.slice(-30).reverse().map((r) =>
          `<li>${training[r.activity].name} · ${r.level} · ${r.success ? 'Passed' : 'Try again'}</li>`).join('')}</ol></details>`
      case 'Skills': return `<h3>Player ratings</h3><p>Measured training and match actions develop the existing 1–100 ratings.</p>
        <ul class="careerGrid">${attributes.map((key) =>
          `<li><label>${key} <meter min="1" max="100" value="${p.entry.player.ratings[key]}"></meter> ${p.entry.player.ratings[key]}</label></li>`).join('')}</ul>`
      case 'Franchise': {
        const c = club(rival)
        const choices = clubs.filter((c) => c.id !== rival)
        if (opponent === rival) opponent = choices[0]!.id
        const current = p.inventory.includes('summit-pass') ? [['feather-arena', 'Feather Arena'], ['skycrest', 'Skycrest Arena']] as const :
          [['feather-arena', 'Feather Arena']] as const
        return `<div class="careerTeam">${c.crest}<div><h3>${c.name}</h3><p>${p.entry.captain ? 'Captain' : p.stats.matches ? 'Starting XI' : 'Trial selection'} · ${stats.matches} appearances</p></div></div>
          <p>${escape(p.entry.player.name)} takes the roster slot held by ${player(p.entry.replaces).name}. The original franchise roster remains available in other modes.</p>
          <details><summary>Inspect starting XI</summary><ol>${c.xi.map((id) =>
            `<li>${id === p.entry.replaces ? escape(p.entry.player.name) + ' · Career player' : player(id).name + ' · ' + player(id).role}</li>`).join('')}</ol></details>
          <div class="careerFields">
          <label>Opponent<select id="careerOpponent">${options(choices.map((t) => [t.id, t.name]), opponent)}</select></label>
          <label>Difficulty<select id="careerLevel">${options(pairs(levels), level)}</select></label>
          <label>Format<select id="careerFormat">${options(pairs(Object.keys(formats)), format)}</select></label>
          <label>Career venue<select id="careerVenue">${options(current, venue)}</select></label>
          <label>Playing rules<select id="careerPower">${options([['off', 'Classic'], ['on', 'Feather Power']], power ? 'on' : 'off')}</select></label></div>
          <div class="careerActions"><button data-career-action="practice">Play practice match</button>
          <button class="careerPrimary" data-career-action="match">Play franchise match</button><button data-career-action="tournament">Open career tournaments</button></div>`
      }
      case 'Equipment': return `<h3>Equipment and collection</h3><p>${p.tokens} Plumes · Cosmetic rewards · Interim art</p>
        <div class="careerGrid">${Object.entries(cosmetics).map(([id, c]) => {
          const item = id as Cosmetic
          const owned = p.inventory.includes(item)
          const compatible = fits(p.appearance.species, item)
          return `<article><strong>${c.name}</strong><small>${c.slot ?? 'Collection'}</small>
            ${owned ? c.slot ? `<button data-equip="${id}">${p.equipped[c.slot] === item ? 'Unequip' : 'Equip'} ${c.name}</button>` :
              '<span>Owned</span>' : `<button data-buy="${id}" ${p.tokens < c.cost || !compatible ? 'disabled' : ''}>
              ${compatible ? 'Unlock ' + c.name + ' · ' + c.cost : 'Incompatible with this species'}</button>`}</article>`
        }).join('')}</div><button data-career-action="equipmentPreview">Preview equipped kit</button>`
      case 'Achievements': return `<h3>Achievements · ${Object.keys(p.earned).length} of 10</h3><ul class="careerGrid">${Object.entries(achievements)
        .map(([id, a]) => `<li><strong>${a.name}</strong><p>${a.objective}</p><small>${p.earned[id as keyof typeof achievements] !== undefined ?
          'Unlocked · ' + new Date(p.earned[id as keyof typeof achievements]!).toLocaleDateString() : 'Locked · ' + achievementReward + ' Plumes'}</small></li>`).join('')}</ul>`
      case 'Statistics': return `<h3>Career statistics</h3><dl class="careerStats">${Object.entries({
        'Matches': stats.matches, 'Innings': stats.innings, 'Runs': stats.runs, 'Balls faced': stats.balls,
        'Average': measure(stats.runs, stats.outs), 'Strike rate': measure(stats.runs * 100, stats.balls),
        'Fours': stats.fours, 'Sixes': stats.sixes, 'Wickets': stats.wickets, 'Overs': notation(stats.bowlingBalls),
        'Bowling average': measure(stats.conceded, stats.wickets), 'Economy': measure(stats.conceded * 6, stats.bowlingBalls),
        'Catches': stats.catches, 'Run-outs': stats.runOuts, 'Wins': stats.wins, 'Titles': stats.titles
      }).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <h3>Personal records</h3><ul>${Object.entries(p.records).map(([key, record]) =>
        `<li>${key.split('/').join(' · ')} · Best innings ${record.bestInnings} · Best bowling ${record.bestBowling} wickets</li>`).join('')}</ul>`
      case 'Rewards': return `<h3>Reward history · ${p.tokens} Plumes</h3><ol>${Object.values(p.ledger).slice(-40).reverse().map((r) =>
        `<li>${escape(r.label)} · ${r.xp} XP · ${r.tokens} Plumes</li>`).join('')}</ol>`
      case 'Saves': return savesView()
    }
  }
  function savesView() {
    return `<h3>Save management</h3><p>Career, competitions and challenge records save on this device. Settings use the existing Settings menu.</p>
      <div class="careerActions"><button data-career-action="save">Save now</button><button data-career-action="export">Export backup</button>
      ${saves.recoveryExport() ? '<button data-career-action="recover">Export prior stored copy</button>' : ''}
      <label>Import a backup<input type="file" id="careerImport" accept="application/json,.json"></label></div>
      <p>Import replaces the current profile and seasons only after validation.</p>`
  }
  function render(focus = false) {
    if (!loaded) return
    const showCreator = (!profile() && view !== 'Saves') || editing
    if (!showCreator) stopPreview()
    root.innerHTML = `<header class="careerHeader"><h2 id="careerTitle" tabindex="-1">${showCreator ? 'Create your cricketer' : 'Career'}</h2>
      <button data-career-action="exit">Back to stadium</button></header>
      <p id="careerStatus" role="status">${escape(status)}</p><p id="storageStatus">${escape(saves.status)}</p>
      ${profile() && !editing ? `<nav aria-label="Career screens">${tabs.map((tab) => `<button data-career-tab="${tab}" aria-pressed="${view === tab}">${tab}</button>`).join('')}</nav>` :
        '<button data-career-tab="Saves">Save management</button>'}
      ${showCreator ? creator() : profile() ? body() : savesView()}`
    if (showCreator) showPreview(draft.appearance)
    if (focus) { root.scrollTop = 0; node('careerTitle').focus() }
  }
  function readAppearance(form: FormData): Appearance {
    return {
      species: form.get('species') as Appearance['species'], feather: String(form.get('feather')),
      pattern: form.get('pattern') as Appearance['pattern'], eyes: String(form.get('eyes')),
      beak: String(form.get('beak')), scale: Number(form.get('scale')),
      celebration: form.get('celebration') as Appearance['celebration']
    }
  }
  function readCreator(element: HTMLFormElement) {
    const form = new FormData(element)
    draft.appearance = readAppearance(form)
    if (!editing) {
      draft.name = String(form.get('name'))
      draft.team = String(form.get('team'))
      draft.number = Number(form.get('number')) || 99
      draft.bat = form.get('bat') as Creator['bat']
      draft.style = form.get('style') as Creator['style']
      draft.role = form.get('role') as Creator['role']
    }
  }
  function create(event: SubmitEvent) {
    if (!(event.target instanceof HTMLFormElement) || event.target.id !== 'careerCreator') return
    event.preventDefault()
    try {
      readCreator(event.target)
      if (editing) {
        const p = profile()!
        check(Object.values(p.equipped).every((item) => fits(draft.appearance.species, item)),
          'Unequip incompatible items before changing species')
        p.appearance = structuredClone(draft.appearance)
        p.entry.player.species = p.appearance.species
        status = 'Appearance updated'
        view = 'Player profile'
      } else {
        saves.data.career = startCareer('career-' + crypto.randomUUID(), draft)
        status = 'Rookie signed to ' + club(draft.team).name
        view = 'Dashboard'
      }
      editing = false
      persist()
      render(true)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Career could not be created')
    }
  }
  function closeDrill() {
    ports.batting.close()
    ports.bowling.close()
    drill.hidden = true
  }
  function train() {
    const current = profile()!
    const id = activity
    const mode = training[id].mode
    const scope = difficulty
    const award = (input: Practice | Bowling | QuickMatch) => {
      const stage = current.stage
      const receipt = new ProgressionManager(current).train('attempt-' + crypto.randomUUID(), id, scope, input)!
      if (!receipt) return status
      status = receipt.success ? `${training[id].name} passed · +${receipt.xp} XP · +${receipt.tokens} Plumes` :
        `${training[id].name} · Objective missed. Retry to improve.`
      if (current.stage > stage) status += ' · ' + stages[current.stage]!.name
      node('careerExerciseResult').textContent = status
      persist()
      return status
    }
    hide()
    status = ''
    if (mode === 'batting' || mode === 'bowling') {
      drill.hidden = false
      node('careerExerciseTitle').textContent = training[id].name
      node('careerExerciseResult').textContent = training[id].objective
      if (mode === 'batting') {
        ports.batting.hand(current.entry.player.bat === 'Left' ? -1 : 1)
        ports.batting.train(award, scope === 'Guided' ? 0 : scope === 'Standard' ? 1 : 2)
      } else ports.bowling.train(award, id === 'swing' ? 2 : id === 'spin' ? 4 : 0)
      return
    }
    const team = current.entry.player.team
    const opposing = clubs.find((c) => c.id !== team)!.id
    const game = new QuickMatch({
      ...defaults, team, opponent: opposing, format: 'Quick Cricket', trainingSide: mode === 'field' || id === 'awareness' ? 'bowl' : 'bat',
      autoRun: false, autoField: false, level: scope === 'Guided' ? 'Easy' : scope === 'Standard' ? 'Normal' : 'Hard'
    })
    ports.play({
      title: `${training[id].name} · ${training[id].objective}`, game, venue: flagship,
      observe: (match) => {
        if (fieldSuccess(id, scope, match) || (id !== 'awareness' && match.phase === 'Break') || match.phase === 'Result')
          return award(match)
      },
      rematch: train,
      return: () => { void open('Training') }
    })
  }
  function match(kind: 'practice' | 'franchise') {
    const current = profile()!
    hide()
    const ground = getVenue(venue)
    const seed = 51 + current.stats.matches * 1000
    const game = new QuickMatch({
      ...defaults, seed, format, team: current.entry.player.team, opponent, level, featherPower: power,
      matchId: current.entry.player.id + '/match/' + crypto.randomUUID(),
      career: structuredClone(current.entry), careerLook: dress(current.appearance, current.equipped),
      environment: { ...ground.conditions, seed }
    }, ground.boundary)
    ports.play({
      title: kind === 'practice' ? 'Career practice match' : 'Franchise career match', game, venue: ground,
      finish: (finished) => {
        const stage = current.stage
        const receipt = new ProgressionManager(current).match(finished, kind)
        status = receipt ? `${receipt.label} · +${receipt.xp} XP · +${receipt.tokens} Plumes` : 'Match complete'
        if (current.stage > stage) status += ' · ' + stages[current.stage]!.name
        persist()
        const matchResult = finished.snapshot.result!
        return (matchResult.winner ? club(matchResult.winner).name + ' won' : 'Match tied') + ' · ' + status
      },
      return: () => { void open('Franchise') }
    })
  }
  root.onsubmit = create
  root.oninput = ({ target }) => {
    if (target instanceof HTMLInputElement && target.form?.id === 'careerCreator') {
      readCreator(target.form)
      if (target.name === 'number') showPreview(draft.appearance)
    }
  }
  root.onchange = async ({ target }) => {
    if (!(target instanceof HTMLSelectElement || target instanceof HTMLInputElement)) return
    if (target.form?.id === 'careerCreator') {
      readCreator(target.form)
      showPreview(draft.appearance)
      return
    }
    const value = target.value
    switch (target.id) {
      case 'careerActivity': activity = value as TrainingId; render(); node(target.id).focus(); break
      case 'careerTrainingLevel': difficulty = value as TrainingLevel; break
      case 'careerOpponent': opponent = value; break
      case 'careerLevel': level = value as Level; break
      case 'careerFormat': format = value as Format; break
      case 'careerVenue': venue = value; break
      case 'careerPower': power = value === 'on'; break
      case 'careerImport': {
        const file = (target as HTMLInputElement).files?.[0]
        if (!file) break
        try {
          await saves.import(JSON.parse(await file.text()))
          status = 'Backup validated and loaded'
          render(true)
        } catch (error) {
          notify(error instanceof Error ? error.message : 'Backup could not be loaded')
        }
        break
      }
    }
  }
  root.onclick = ({ target }) => {
    if (!(target instanceof Element)) return
    const button = target.closest('button')
    if (!button || button.disabled) return
    const { careerAction: action, careerTab: tab, buy, equip } = button.dataset
    try {
      if (tab) {
        view = tab as Tab
        editing = false
        status = ''
        render(true)
        return
      }
      const p = profile()
      if (p && (buy || equip)) {
        const manager = new ProgressionManager(p)
        if (buy) {
          const receipt = manager.buy(buy as Cosmetic)
          status = receipt.label + ' unlocked'
        } else {
          manager.equip(equip as Cosmetic)
          status = cosmetics[equip as Cosmetic].name + ' updated'
        }
        persist()
        render()
        root.querySelector<HTMLButtonElement>(`[data-equip="${buy ?? equip}"]`)?.focus()
      }
      switch (action) {
        case 'exit': hide(); opener.focus(); break
        case 'orbit':
          if (preview) {
            preview.angle += Math.PI / 3
            ports.engine()?.showPreview(preview)
          }
          break
        case 'customize': editing = true; draft = fromProfile(); render(true); break
        case 'cancel': editing = false; draft = fromProfile(); render(true); break
        case 'equipmentPreview':
          draft = fromProfile()
          if (preview) stopPreview()
          else if (p) showPreview(p.appearance, dress(p.appearance, p.equipped))
          break
        case 'train': train(); break
        case 'practice': match('practice'); break
        case 'match': match('franchise'); break
        case 'tournament': if (p) { hide(); ports.tournament(p.entry.player.team) } break
        case 'save': persist(); break
        case 'export': saveFile('feather-cricket-backup.json', saves.export()); break
        case 'recover': {
          const original = saves.recoveryExport()
          if (original) saveFile('feather-cricket-recovery.json', original)
          break
        }
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Career action failed')
    }
  }
  opener.onclick = () => { status = ''; void open() }
  node('careerDrillBack').onclick = () => { closeDrill(); void open('Training') }
  node('careerDrillRetry').onclick = () => { closeDrill(); train() }
  return {
    open: () => !root.hidden,
    reset() { hide(); if (!drill.hidden) closeDrill() }
  }
}
