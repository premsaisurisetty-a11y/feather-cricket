import { ProgressionManager } from './core/career/progression'
import { dress } from './core/career/profile'
import type { SaveManager, SavedGame } from './persistence/saves'
import { QuickMatch, defaults } from './core/quick/game'
import { levels, type Level } from './core/quick/ai'
import { check, formats, notation, preset, type Format } from './core/rules/competition'
import { club, clubs, player } from './core/teams/clubs'
import { lineup, roster } from './core/teams/lineup'
import { getVenue, venues } from './core/venues'
import { ballLimits, challenges, ChallengeScores, scoring, sixChallenge, type ChallengeId, type ChallengeSettings } from './core/tournaments/challenge'
import { competitionNames, tournamentPreset, type Fixture, type TournamentKind } from './core/tournaments/config'
import { TournamentManager, type FixtureRecord } from './core/tournaments/manager'
import { audio, preferences } from './presentation/shell'
import type { CompetitionMatch } from './quickPanel'
import './tournaments.css'

type Mode = TournamentKind | 'super' | 'six'
const names = { ...competitionNames, super: 'Super Over', six: 'Six Challenge' }
const marks: Record<Mode, string> = {
  league: 'M13 10h22v9c0 8-4 13-11 15-7-2-11-7-11-15ZM17 39h14M24 34v5M13 14H6v5c0 4 4 7 9 7m20-12h7v5c0 4-4 7-9 7',
  cup: 'M40 24a16 16 0 1 1-32 0 16 16 0 0 1 32 0ZM8 24h32M24 8c-10 9-10 23 0 32m0-32c10 9 10 23 0 32M12 15c7 5 17 5 24 0m-24 18c7-5 17-5 24 0',
  super: 'M13 9v24m10-24v24m10-24v24M11 9h24M7 39h34m3-22-6 7h6l-5 6',
  six: 'M8 35c11 0 10-16 22-19M8 29c8 0 8-13 19-16m13 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM11 39h25'
}
const mark = (mode: Mode) => `<svg class="competitionMark" data-mark="${mode}" viewBox="0 0 48 48" aria-hidden="true"><path d="${marks[mode]}"/></svg>`
const descriptions: Record<Mode, string> = {
  league: 'Twelve franchises play a round robin. The top four reach the semifinals.',
  cup: 'Twelve franchises compete in four seeded groups. Two from each group reach the quarterfinals.',
  super: 'Six legal balls and two wickets per side. Set the tie policy before the toss.',
  six: 'Set your best score against a delivery or weather challenge at any stadium.'
}
const options = (list: readonly (readonly [string, string])[], value: string) =>
  list.map(([key, text]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${text}</option>`).join('')
const pairs = (items: readonly string[]) => items.map((item) => [item, item] as const)
const table = (heads: string[], rows: string) =>
  `<div class="competitionTable" tabindex="0" role="region" aria-label="${heads[0]} table"><table><thead><tr>${heads.map((h) =>
    `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`
const cells = (columns: (string | number)[]) => columns.map((value) => `<td>${value}</td>`).join('')
const number = (value: number | null) => value === null ? '—' : value.toFixed(2)
const fixtureDescriptor = (fixture: Fixture, manager: TournamentManager) => {
  if (fixture.stage === 'group')
    return manager.rules.kind === 'league' ? `League round ${fixture.round}` : `Group ${String.fromCharCode(65 + fixture.group!)} · Round ${fixture.round}`
  const count = manager.rules.groups * manager.rules.qualify / 2 ** (fixture.round - 1)
  return count === 2 ? 'Championship final' : count === 4 ? 'Semifinal' : 'Quarterfinal'
}
const namePair = (fixture: Fixture) => `${club(fixture.home).name} vs ${club(fixture.away).name}`

export function tournamentPanel(play: (match: CompetitionMatch) => void, saves: SaveManager) {
  const root = document.querySelector<HTMLElement>('#tournamentHub')!
  const opener = document.querySelector<HTMLButtonElement>('#tournaments')!
  const scores = new ChallengeScores()
  const seasons = new Map<TournamentKind, TournamentManager>()
  let loaded: SavedGame | undefined
  let mode: Mode | undefined
  let manager: TournamentManager | undefined
  let view: 'fixtures' | 'standings' | 'bracket' | 'stats' = 'fixtures'
  let team: string = clubs[0]!.id
  let opponent: string = clubs[1]!.id
  let level: Level = 'Normal'
  let format: Format = 'Quick Cricket'
  let venue = venues[0]!.id
  let featherPower = false
  let repeat = false
  let seed = 51
  let challenge: ChallengeId = 'spin'
  let ballLimit: ChallengeSettings['balls'] = 6
  let status = ''
  let selectedResult: string | undefined
  const presented = new WeakSet<TournamentManager>()
  let worker: Worker | undefined
  let working = false
  let delegated = false
  let inMatch = false

  const open = () => !root.hidden
  async function restore() {
    await saves.ready()
    if (loaded === saves.data) return
    loaded = saves.data
    seasons.clear()
    for (const [kind, state] of Object.entries(loaded.seasons))
      seasons.set(kind as TournamentKind, TournamentManager.restore(state))
    scores.restore(loaded.challenges)
  }
  function saveSeason(season: TournamentManager) {
    saves.data.seasons[season.rules.kind] = season.export()
    void saves.persist().then(() => {
      const label = root.querySelector('#tournamentSave')
      if (label) label.textContent = saves.status
    })
  }
  const profileName = (id: string) => {
    const profile = saves.data.career
    return profile?.entry.player.id === id ? profile.entry.player.name : player(id).name
  }
  const franchiseOf = (id: string) => {
    const profile = saves.data.career
    return profile?.entry.player.id === id ? profile.entry.player.team : player(id).team
  }
  function safeName(id: string) {
    return profileName(id).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  }
  function display(focus?: string) {
    root.hidden = false
    render(focus)
  }
  function close() {
    stopSimulation()
    root.hidden = true
    opener.focus()
  }
  function stopSimulation() {
    worker?.terminate()
    worker = undefined
    if (working && manager?.active) manager.cancel(manager.active)
    working = false
  }
  function settings(): ChallengeSettings {
    return { id: challenge, balls: ballLimit, team, opponent, level, venue, featherPower }
  }
  function finishMatch() {
    inMatch = false
    display('#tournamentTitle')
  }
  function solo(rematch = false, order?: string[], bowler?: string) {
    const ground = getVenue(venue)
    const definitions = settings()
    const playerXI = lineup(club(team))
    if (order) playerXI.order = order
    const show = (retry: boolean) => {
      const match = mode === 'six'
        ? sixChallenge(definitions, seed)
        : new QuickMatch({
          ...defaults, team, opponent, level, seed, format: 'Super Over', featherPower,
          selection: playerXI, ...(bowler ? { preferredBowler: bowler } : {}),
          environment: { ...ground.conditions, seed }
        }, ground.boundary, preset('Super Over', { superOvers: repeat ? 'repeat' : 0 }))
      if (!retry) status = ''
      root.hidden = true
      inMatch = true
      play({
        game: match, title: mode === 'six' ? challenges[challenge].title : 'Super Over', venue: ground,
        ...(mode === 'six' ? { finish: (game: QuickMatch) => {
          const result = scores.record(definitions, game)
          saves.data.challenges = scores.export()
          void saves.persist()
          status = `Challenge complete · ${result.score} runs from ${result.balls} legal balls · Session best ${result.best}`
          return status
        } } : {}),
        rematch: () => show(true),
        return: finishMatch
      })
    }
    show(rematch)
  }
  function startTournament() {
    check(mode === 'league' || mode === 'cup', 'Choose a tournament')
    manager = new TournamentManager({
      ...tournamentPreset(mode), format, level, featherPower
    }, seed, team)
    seasons.set(mode, manager)
    saveSeason(manager)
    status = ''
    selectedResult = undefined
    view = 'fixtures'
    render('#tournamentTitle')
  }
  function playNext() {
    const season = manager!
    const fixture = season.next!
    const career = saves.data.career
    const enrolled = career?.entry.player.team === season.franchise ? career : undefined
    const game = season.activate(fixture.id, enrolled ? structuredClone(enrolled.entry) : undefined,
      enrolled ? dress(enrolled.appearance, enrolled.equipped) : undefined)
    saveSeason(season)
    const title = `${names[season.rules.kind]} · ${fixtureDescriptor(fixture, season)}`
    root.hidden = true
    inMatch = true
    play({
      title, game, venue: getVenue(fixture.venue),
      finish: (finished) => {
        const result = season.commit(finished)
        if (enrolled) {
          const rewards = new ProgressionManager(enrolled)
          rewards.match(finished, season.rules.kind)
          rewards.title(season)
        }
        saveSeason(season)
        selectedResult = fixture.id
        status = result.winner ? club(result.winner).name + ' won the fixture' : 'Fixture tied'
        return result.winner
          ? `${club(result.winner).name} won by ${result.margin} ${result.margin === 1 ? result.kind.slice(0, -1) : result.kind}`
          : 'Match tied'
      },
      return: (completed) => {
        if (!completed && season.active) {
          season.cancel(fixture.id)
          saveSeason(season)
        }
        finishMatch()
      }
    })
  }
  function simulate(batch: boolean) {
    const season = manager!
    if (working || !season.next) return
    const next = () => {
      const fixture = season.next
      if (!fixture || (!delegated && [fixture.home, fixture.away].includes(season.franchise))) {
        stopSimulation()
        status = season.champion ? 'Tournament complete' : 'Your franchise is up next'
        render('#tournamentStatus')
        return
      }
      season.beginSimulation(fixture.id, delegated)
      status = `Simulating ${namePair(fixture)}`
      const notice = root.querySelector<HTMLElement>('#tournamentStatus')!
      notice.textContent = status
      worker!.postMessage({ rules: season.rules, fixture })
    }
    const fail = (message: string) => {
      stopSimulation()
      status = message
      render('#tournamentStatus')
    }
    try {
      worker = new Worker(new URL('./core/tournaments/sim.worker.ts', import.meta.url), { type: 'module' })
      working = true
      render('[data-action="stop"]')
      worker.onerror = (event) => fail(event.message || 'Fixture worker could not start')
      worker.onmessage = ({ data }: MessageEvent<{ record?: FixtureRecord; error?: string }>) => {
        if (!working) return
        try {
          if (!data.record) throw Error(data.error || 'Fixture simulation failed')
          season.commitSimulation(data.record)
          const career = saves.data.career
          if (career) new ProgressionManager(career).title(season)
          saveSeason(season)
          selectedResult = data.record.id
          if (batch) next()
          else {
            stopSimulation()
            status = 'Fixture complete'
            render('#tournamentStatus')
          }
        } catch (error) {
          fail(error instanceof Error ? error.message : 'Fixture simulation failed')
        }
      }
      next()
    } catch (error) {
      fail(error instanceof Error ? error.message : 'Fixture simulation failed')
    }
  }

  function setupFields() {
    const franchiseOptions = clubs.map((c) => [c.id, c.name] as const)
    const soloMode = mode === 'six' || mode === 'super'
    const batters = lineup(club(team)).order.map((id) => [id, player(id).name] as const)
    const bowlers = roster(lineup(club(team))).bowlers.map((id) => [id, player(id).name] as const)
    return `
      <div class="competitionDetails">${club(team).crest}<div><strong>${club(team).name}</strong><p>${club(team).strength}</p></div></div>
      <div class="competitionSetup">
        <label>Your franchise<select id="competitionTeam">${options(franchiseOptions, team)}</select></label>
        ${soloMode ? `<label>Opponent<select id="competitionOpponent">${options(franchiseOptions.filter(([id]) => id !== team), opponent)}</select></label>` : ''}
        <label>Difficulty<select id="competitionLevel">${options(pairs(levels), level)}</select></label>
        <label>Playing rules<select id="competitionPower">${options([['classic', 'Classic'], ['power', 'Feather Power (proposed)']], featherPower ? 'power' : 'classic')}</select></label>
        ${soloMode ? `<label>Stadium<select id="competitionVenue">${options(venues.map((v) => [v.id, v.name]), venue)}</select></label>` :
          `<label>Match length<select id="competitionFormat">${options(Object.entries(formats).map(([key, n]) => [key, `${key} · ${n} ov`]), format)}</select></label>`}
        <label>Seed<input id="competitionSeed" type="number" min="0" max="4294967295" step="1" value="${seed}"></label>
        ${mode === 'super' ? `
          <label>Tie policy<select id="competitionTie">${options([['tie', 'Accept a tie'], ['repeat', 'Repeat Super Overs until a winner']], repeat ? 'repeat' : 'tie')}</select></label>
          <label>Opening batter<select id="competitionBatter">${options(batters, batters[0]![0])}</select></label>
          <label>Partner<select id="competitionPartner">${options(batters, batters[1]![0])}</select></label>
          <label>Preferred bowler<select id="competitionBowler">${options(bowlers, bowlers[0]![0])}</select></label>` : ''}
        ${mode === 'six' ? `
          <label>Challenge<select id="competitionChallenge">${options(Object.entries(challenges).map(([id, c]) => [id, c.title]), challenge)}</select></label>
          <label>Legal deliveries<select id="competitionBalls">${options(pairs(Object.keys(ballLimits)), String(ballLimit))}</select></label>` : ''}
      </div>
      ${mode === 'six' ? `<p>${challenges[challenge].description} ${scoring} The innings also ends if your team is all out.</p>
        <p>Session best · ${scores.best(settings()) ?? '—'}</p><p>${saves.status}</p>` : ''}
      ${!soloMode || featherPower || repeat ? '<p>Competition rules are proposed. Final A3 and A5 approvals are pending.</p>' : ''}
      <button class="competitionPrimary" data-action="start">${mode === 'six' && status.startsWith('Challenge complete') ? 'Retry' : `Start ${names[mode!]}`}</button>`
  }
  function trophy(season: TournamentManager) {
    if (!season.champion) return ''
    const champion = club(season.champion)
    const leaders = season.stats
    const bowler = [...leaders].sort((a, b) => b.wickets - a.wickets || a.conceded - b.conceded)[0]
    return `<section class="competitionTrophy" aria-label="Tournament trophy">
      <svg viewBox="0 0 80 80" role="img" aria-label="Golden Feather trophy"><path d="M20 10h40v15c0 13-6 21-16 24v12h12v9H24v-9h12V49c-10-3-16-11-16-24z" fill="#ffd269"/><path d="M20 16H8v10c0 8 5 13 16 13m36-23h12v10c0 8-5 13-16 13" fill="none" stroke="#ffd269" stroke-width="5"/><path d="M31 41c3-11 8-18 18-22-1 10-6 17-14 17" fill="none" stroke="#805626" stroke-width="3"/></svg>
      <div>${champion.crest}<h3>${champion.name} · Champions</h3>
      <p>${season.fixtures.length} fixtures completed. ${leaders[0] ? `Leading scorer ${safeName(leaders[0].id)} (${leaders[0].runs} runs).` : ''}
        ${bowler ? `Leading bowler ${safeName(bowler.id)} (${bowler.wickets} wickets).` : ''}</p></div></section>`
  }
  function resultDetails(season: TournamentManager) {
    if (!selectedResult) return ''
    const summary = season.summary(selectedResult)
    const fixture = season.fixtures.find((f) => f.id === selectedResult)
    if (!summary || !fixture) return ''
    const breakdown = (innings: typeof summary.regulation) => innings.map((s) =>
      `${club(s.team).name} ${s.runs} (${notation(s.balls)} ov)`).join(' · ')
    return `<section id="tournamentResult" tabindex="-1"><h3>${namePair(fixture)}</h3>
      <p>${summary.result.kind === 'abandoned' ? 'Abandoned' : summary.result.winner ?
        `${club(summary.result.winner).name} won by ${summary.result.margin} ${summary.result.margin === 1 ? summary.result.kind.slice(0, -1) : summary.result.kind}` : 'Match tied'}</p>
      <p>${breakdown(summary.regulation)}</p>${summary.tiebreaks.map((r) =>
        `<p>Tie-break ${r.round} · ${breakdown(r.innings)}</p>`).join('')}</section>`
  }
  function competitionBody(season: TournamentManager) {
    const fixtures = season.fixtures
    const next = season.next
    const yours = next && [next.home, next.away].includes(season.franchise)
    const rules = season.rules
    const participant = saves.data.career?.entry.player
    const roundMatches = (items: typeof fixtures) => items.map((f) =>
      `<li class="${f.id === next?.id ? 'currentFixture' : ''}">
        <span>${fixtureDescriptor(f, season)} · ${getVenue(f.venue).name}</span>
        <strong>${namePair(f)}</strong>
        ${f.result ? `<button data-result="${f.id}">${f.result.kind === 'abandoned' ? 'Abandoned' :
          f.result.winner ? club(f.result.winner).name + ' won' : 'Tied'} · Result</button>` :
          f.id === next?.id ? '<span>Next fixture</span>' : '<span>Scheduled</span>'}</li>`).join('')
    const standings = () => season.tables.map((rows, group) => `<section>
      <h3>${rules.kind === 'cup' ? `Group ${String.fromCharCode(65 + group)}` : 'League table'}</h3>
      ${table(['Franchise', 'P', 'W', 'L', 'T', 'NR', 'Pts', 'For', 'Against', 'Faced', 'Bowled', 'NRR'],
        rows.map((r, i) => `<tr data-qualifies="${i < rules.qualify}">${cells([
          `${i + 1}. ${club(r.id).name}`, r.played, r.won, r.lost, r.tied, r.abandoned, r.points,
          r.scored, r.conceded, notation(r.faced), notation(r.bowled), number(r.nrr)
        ])}</tr>`).join(''))}</section>`).join('')
    const leaders = () => table(['Player', 'M', 'R', 'BF', 'Avg', 'SR', '4s', '6s', 'W', 'O', 'Econ', 'Bowl avg', 'C', 'RO'],
      season.stats.map((p) => `<tr>${cells([
        `${safeName(p.id)} · ${club(franchiseOf(p.id)).name}`, p.matches, p.runs, p.balls,
        number(p.average), number(p.strikeRate), p.fours, p.sixes, p.wickets, notation(p.bowlingBalls),
        number(p.economy), number(p.bowlingAverage), p.catches, p.runOuts
      ])}</tr>`).join(''))
    return `<p class="seasonDetails">${club(season.franchise).name} · ${rules.format} · ${rules.level} ·
      ${rules.featherPower ? 'Feather Power' : 'Classic'} · Seed ${season.seed}</p>
      <p id="tournamentSave">${saves.status}</p>
      ${participant?.team === season.franchise ? `<p>Career player · ${safeName(participant.id)}</p>` : ''}
      <details><summary>Proposed competition rules</summary>
        <p>Points · Win ${rules.points.win}, loss ${rules.points.loss}, tie ${rules.points.tie}, abandoned ${rules.points.abandoned}.
        Group ties stand. Knockout ties repeat Super Overs until there is a winner. A3 and A5 are pending.</p>
        <p>Tables rank by points, then net run rate, then seeded order. The shaded places qualify once group play is complete.</p>
      </details>
      ${trophy(season)}
      ${next ? `<section class="tournamentNext"><h3>Next fixture</h3><strong>${namePair(next)}</strong>
        <span>${fixtureDescriptor(next, season)} · ${getVenue(next.venue).name}</span>
        <div class="competitionActions">
          ${yours ? `<button class="competitionPrimary" data-action="play" ${working ? 'disabled' : ''}>Play fixture</button>` : ''}
          <button data-action="simulate" ${working || (yours && !delegated) ? 'disabled' : ''}>Simulate fixture</button>
          <button data-action="batch" ${working || (yours && !delegated) ? 'disabled' : ''}>Simulate to ${delegated ? 'tournament finish' : 'my next fixture'}</button>
          ${working ? '<button data-action="stop">Stop simulation</button>' : ''}
          <label class="delegate"><input type="checkbox" id="tournamentDelegate" ${delegated ? 'checked' : ''} ${working ? 'disabled' : ''}> Delegate my fixtures to AI</label>
        </div></section>` : ''}
      <nav class="competitionTabs" aria-label="Tournament views">${(['fixtures', 'standings', 'bracket', 'stats'] as const).map((tab) =>
        `<button data-viewname="${tab}" aria-pressed="${view === tab}">${tab === 'stats' ? 'Player statistics' : tab[0]!.toUpperCase() + tab.slice(1)}</button>`).join('')}</nav>
      ${resultDetails(season)}
      ${view === 'standings' ? standings() : view === 'stats' ? season.stats.length ? leaders() : '<p>Player statistics appear after the first completed fixture.</p>' :
        view === 'bracket' ? `<h3>Knockout bracket</h3>${fixtures.some((f) => f.stage === 'knockout')
          ? `<ol class="fixtureList">${roundMatches(fixtures.filter((f) => f.stage === 'knockout'))}</ol>`
          : '<p>Knockout places are decided once every group fixture is complete.</p>'}` :
        `<h3>Fixture schedule</h3><p>${fixtures.filter((f) => f.result).length} of ${fixtures.length} scheduled fixtures complete</p>
          <ol class="fixtureList">${roundMatches(fixtures)}</ol>`}
      <details><summary>Restart competition</summary><p>Reset this season to its original seed and settings.</p>
        <button data-action="restart" ${working ? 'disabled' : ''}>Confirm restart</button></details>
      <details><summary>Change season setup</summary><p>Starting a new season replaces this saved season.</p>
        <button data-action="replaceSeason" ${working ? 'disabled' : ''}>Choose new season settings</button></details>`
  }
  function render(focus?: string) {
    const scroll = root.scrollTop
    root.innerHTML = `<header class="competitionHeader"><h2 id="tournamentTitle" tabindex="-1">${mode ? mark(mode) + names[mode] : 'Tournament Hub'}</h2>
      <div>${mode ? '<button data-action="hub">All competitions</button>' : ''}<button data-action="exit">Back to stadium</button></div></header>
      <p id="tournamentStatus" role="status" tabindex="-1">${status}</p>
      ${mode ? manager ? competitionBody(manager) : `<p>${descriptions[mode]}</p>${setupFields()}` :
        `<nav class="competitionChoices" aria-label="Competitions">${Object.entries(names).map(([id, name]) =>
          `<button data-mode="${id}">${mark(id as Mode)}<strong>${name}</strong><span>${descriptions[id as Mode]}</span></button>`).join('')}</nav>`}`
    root.scrollTop = scroll
    if (manager?.champion && !presented.has(manager)) {
      presented.add(manager)
      if (preferences.presentation) audio.play('trophy')
    }
    if (focus) root.querySelector<HTMLElement>(focus)?.focus()
  }
  function choose(next: Mode | undefined) {
    stopSimulation()
    mode = next
    manager = mode === 'cup' || mode === 'league' ? seasons.get(mode) : undefined
    selectedResult = undefined
    view = 'fixtures'
    delegated = false
    status = ''
    root.scrollTop = 0
    render('#tournamentTitle')
  }
  opener.onclick = () => { void openHub() }
  async function openHub(careerTeam?: string) {
    root.hidden = false
    root.innerHTML = '<p role="status">Opening Tournament Hub…</p>'
    await restore()
    if (careerTeam) team = careerTeam
    choose(undefined)
    display('#tournamentTitle')
  }
  root.onchange = ({ target }) => {
    if (!(target instanceof HTMLSelectElement || target instanceof HTMLInputElement)) return
    const value = target.value
    switch (target.id) {
      case 'competitionTeam':
        team = value
        if (opponent === team) opponent = clubs.find((c) => c.id !== team)!.id
        break
      case 'competitionOpponent': opponent = value; break
      case 'competitionLevel': level = value as Level; break
      case 'competitionFormat': format = value as Format; break
      case 'competitionVenue': venue = value; break
      case 'competitionPower': featherPower = value === 'power'; break
      case 'competitionTie': repeat = value === 'repeat'; return
      case 'competitionSeed': {
        const input = target as HTMLInputElement
        if (input.checkValidity() && Number.isSafeInteger(input.valueAsNumber)) seed = input.valueAsNumber
        else input.value = String(seed)
        return
      }
      case 'competitionChallenge': challenge = value as ChallengeId; break
      case 'competitionBalls': ballLimit = Number(value) as ChallengeSettings['balls']; break
      case 'tournamentDelegate': delegated = (target as HTMLInputElement).checked; break
      default: return
    }
    status = ''
    // Keep selected Super Over players when changing venue, difficulty or rules.
    if (mode === 'super' && target.id !== 'competitionTeam') return
    render('#' + target.id)
  }
  root.onclick = ({ target }) => {
    if (!(target instanceof Element)) return
    const button = target.closest('button')
    if (!button || button.disabled) return
    const { action, mode: choice, result, viewname } = button.dataset
    if (choice) choose(choice as Mode)
    if (result) {
      selectedResult = result
      render('#tournamentResult')
    }
    if (viewname) {
      view = viewname as typeof view
      selectedResult = undefined
      render(`[data-viewname="${view}"]`)
    }
    try {
      switch (action) {
        case 'exit': close(); break
        case 'hub': choose(undefined); break
        case 'play': playNext(); break
        case 'simulate': simulate(false); break
        case 'batch': simulate(true); break
        case 'stop': stopSimulation(); status = 'Simulation stopped'; render('[data-action="batch"]'); break
        case 'replaceSeason': {
          team = saves.data.career?.entry.player.team ?? manager!.franchise
          manager = undefined
          selectedResult = undefined
          status = 'Choose your new season. The previous season is kept until you start.'
          render('#tournamentTitle')
          break
        }
        case 'restart': {
          const season = manager!
          manager = new TournamentManager(season.rules, season.seed, season.franchise)
          seasons.set(season.rules.kind, manager)
          saveSeason(manager)
          selectedResult = undefined
          view = 'fixtures'
          status = 'Competition restarted'
          render('#tournamentTitle')
          break
        }
        case 'start': {
          if (mode === 'super') {
            const read = (id: string) => root.querySelector<HTMLSelectElement>('#' + id)!.value
            const openers = [read('competitionBatter'), read('competitionPartner')]
            check(openers[0] !== openers[1], 'Select two different opening batters')
            const order = [...openers, ...club(team).xi.filter((id) => !openers.includes(id))]
            solo(false, order, read('competitionBowler'))
          } else if (mode === 'six') solo()
          else startTournament()
          break
        }
      }
    } catch (error) {
      status = error instanceof Error ? error.message : 'Competition action failed'
      const notice = root.querySelector<HTMLElement>('#tournamentStatus')!
      notice.textContent = status
      notice.focus()
    }
  }
  return {
    open,
    openHub,
    reset() {
      stopSimulation()
      if (inMatch && manager?.active) manager.cancel(manager.active)
      inMatch = false
      root.hidden = true
    }
  }
}
