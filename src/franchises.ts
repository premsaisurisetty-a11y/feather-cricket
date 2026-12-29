import { powerFor } from './core/power/abilities'
import { clubs, club, player, type Strip } from './core/teams/clubs'
import { averages, attributes } from './core/teams/players'
import { lineup, matchup } from './core/teams/lineup'
import { preset, type Format } from './core/rules/competition'
const el = (id: string) => document.getElementById(id)!
const select = (id: string) => el(id) as HTMLSelectElement
const btn = (id: string) => el(id) as HTMLButtonElement
const badge = (color: string) => `<i style="background:${color}"></i>`
export function franchises() {
  const side = select('side'),
    rival = select('rival'),
    kit = select('teamKit')
  for (const c of clubs) {
    side.add(new Option(c.name, c.id))
    rival.add(new Option(c.name, c.id))
  }
  rival.selectedIndex = 1
  let current = lineup(club(side.value))
  const rules = () => preset(select('format').value as Format)
  function preview() {
    const c = club(current.id),
      op = club(rival.value)
    const game = matchup(current, lineup(op), rules())
    const first = game.kits[c.id]!,
      second = game.kits[op.id]!
    const power = powerFor(c.id)
    el('teamSummary').innerHTML =
      `${c.crest}<div><b>${c.style}</b><br>+ ${c.strength} · − ${c.weakness}<br>${badge(first.shirt)} ${current.kit} v ${badge(second.shirt)} ${game.opponentKit} · ${op.name}<br><b title="${power.description}">${power.icon} ${power.name}</b></div>${op.crest}`
  }
  function choose() {
    if (side.value === rival.value)
      rival.value = current.id === side.value ? clubs.find((c) => c.id !== side.value)!.id : current.id
    for (const option of rival.options) option.disabled = option.value === side.value
    if (current.id !== side.value) el('squadNote').textContent = ''
    if (current.id !== side.value) current = lineup(club(side.value), kit.value as Strip)
    current.kit = kit.value as Strip
    preview()
  }
  side.onchange = rival.onchange = kit.onchange = choose
  select('format').onchange = () => {
    try {
      preview()
    } catch {
      current = lineup(club(side.value), kit.value as Strip)
      preview()
      el('squadNote').textContent = 'Default XI restored for this format.'
    }
  }
  function screen(id: string) {
    for (const panel of ['matchSetup', 'catalog', 'squad']) el(panel).hidden = id !== panel
    el(id).scrollTop = 0
  }
  function browse() {
    screen('catalog')
    el('clubCards').replaceChildren()
    for (const c of clubs) {
      const card = document.createElement('button')
      card.dataset.club = c.id
      card.setAttribute('aria-pressed', String(current.id === c.id))
      card.innerHTML = `${c.crest}<span>${c.name}<em>${c.strength} · ${powerFor(c.id).name}</em></span>`
      card.onclick = () => {
        side.value = c.id
        choose()
        screen('matchSetup')
      }
      el('clubCards').append(card)
    }
  }
  btn('browse').onclick = browse
  btn('closeCatalog').onclick = () => screen('matchSetup')
  btn('cancelXI').onclick = () => screen('matchSetup')
  function inspect(opponent = false) {
    screen('squad')
    btn('resetXI').hidden = opponent
    const c = club(opponent ? rival.value : side.value)
    const draft = opponent ? lineup(c) : structuredClone(current)
    el('clubStory').innerHTML =
      `${c.crest}<b>${c.name}</b><br>${c.intro}<br>+ ${c.strength} · − ${c.weakness}<br>“${c.audio.chant.text}”`
    btn('confirmXI').hidden = opponent
    el('lineupError').textContent = ''
    function draw() {
      const xi = draft.order.map(player)
      const summary = averages(xi)
      el('ratings').textContent =
        `Bat ${summary.Bat}   ·   Bowl ${summary.Bowl}   ·   Field ${summary.Field}`
      el('roster').replaceChildren()
      for (const [k, id] of [
        ...draft.order,
        ...c.squad.filter((p) => !draft.order.includes(p.id)).map((p) => p.id)
      ].entries()) {
        const p = player(id)
        const row = document.createElement('details')
        row.innerHTML = `<summary>${k < 11 ? k + 1 : 'RES'} · #${p.number} <b>${p.name}</b> ${id === draft.captain ? '©' : id === draft.deputy ? 'VC' : ''} ${id === draft.keeper ? 'WK' : ''} · ${p.role}</summary>
 <p>${p.bat} bat · ${p.arm} arm · ${p.style}<br>Experience ${p.experience} · Form ${p.form} · Confidence ${p.confidence}</p><div class="skills">${attributes.map((a) => `<span>${a} <b>${p.ratings[a]}</b></span>`).join('')}</div>`
        if (!opponent && k >= 11) {
          const swap = document.createElement('select')
          swap.ariaLabel = 'Replace starter with ' + p.name
          swap.add(new Option('Replace a starter…', ''))
          xi.forEach((q) => swap.add(new Option(q.name, q.id)))
          swap.onchange = () => {
            if (!swap.value) return
            draft.order[draft.order.indexOf(swap.value)] = id
            for (const key of ['captain', 'deputy', 'keeper'] as const)
              if (draft[key] === swap.value) draft[key] = id
            draw()
          }
          row.append(swap)
        }
        el('roster').append(row)
      }
      for (const key of ['captain', 'deputy', 'keeper'] as const) {
        const field = select(key)
        field.replaceChildren()
        for (const p of xi)
          if (key !== 'keeper' || p.role === 'Wicketkeeper') field.add(new Option(p.name, p.id))
        field.value = draft[key]
        field.disabled = opponent
        field.onchange = () => {
          draft[key] = field.value
          draw()
        }
      }
      try {
        matchup(draft, opponent ? current : lineup(club(rival.value)), rules())
        el('lineupError').textContent = ''
        btn('confirmXI').disabled = false
      } catch (e) {
        el('lineupError').textContent = (e as Error).message
        btn('confirmXI').disabled = true
      }
    }
    draw()
    btn('confirmXI').onclick = () => {
      current = draft
      preview()
      screen('matchSetup')
      el('squadNote').textContent = 'XI confirmed · ' + player(current.captain).name + ' leads'
    }
  }
  btn('rosterOpen').onclick = () => inspect()
  btn('opponentOpen').onclick = () => inspect(true)
  btn('resetXI').onclick = () => {
    current = lineup(club(side.value), kit.value as Strip)
    inspect()
  }
  btn('resetXI').hidden = false
  choose()
  return {
    setup() {
      screen('matchSetup')
      choose()
    },
    selected() {
      const opponent = rival.value
      matchup(current, lineup(club(opponent)), rules())
      return { team: current.id, opponent, selection: current }
    }
  }
}
