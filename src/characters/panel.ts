import './panel.css'
import type { GameEngine } from '../engine/game'
import { Preview } from './show'
import { species, kits, actions, contact, marker } from './rig'
const el = (id: string) => document.getElementById(id)!
const input = (id: string) => el(id) as HTMLInputElement
function list(id: string, names: readonly string[]) {
  const select = el(id) as HTMLSelectElement
  for (const name of names) select.add(new Option(name, name))
  return select
}
export function studioPanel(game: () => GameEngine | undefined) {
  const bird = list('species', species),
    clip = list('clip', actions),
    kit = list('kit', kits)
  const s = new Preview()
  const open = () => !el('studio').hidden
  function refresh() {
    s.action = actions[clip.selectedIndex]!
    s.species = species[bird.selectedIndex]!
    s.kit = kits[kit.selectedIndex]!
    s.angle = (Number(input('orbitBird').value) * Math.PI) / 180
    s.zoom = Number(input('zoomBird').value) / 100
    el('birdName').textContent = s.species
    el('freeze').textContent = s.playing ? 'Freeze' : 'Play'
    el('cue').textContent = marker(s.action) || 'Midpoint'
    game()?.showPreview(s)
  }
  function exit() {
    if (!open()) return
    el('studio').hidden = true
    game()?.showPreview()
  }
  el('birds').onclick = () => {
    if (!el('metrics').hidden) el('stats').click()
    el('studio').hidden = false
    refresh()
  }
  el('leaveStudio').onclick = exit
  bird.onchange = kit.onchange = refresh
  clip.onchange = () => {
    s.tick = 0
    s.playing = true
    kit.selectedIndex =
      clip.selectedIndex >= 8 && clip.selectedIndex <= 22
        ? 1
        : ['Wicketkeeping', 'Stumping'].includes(clip.value)
          ? 2
          : 0
    refresh()
  }
  el('freeze').onclick = () => {
    s.playing = !s.playing
    refresh()
  }
  el('cue').onclick = () => {
    s.playing = false
    s.tick = contact
    refresh()
  }
  for (const [i, id] of ['front', 'sideView', 'backView'].entries())
    el(id).onclick = () => {
      input('orbitBird').value = String(i * 90)
      refresh()
    }
  input('zoomBird').oninput = input('orbitBird').oninput = refresh
  return { open, exit }
}
