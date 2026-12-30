import { preferences } from './presentation/shell'
import {
  axes,
  qualities,
  surfaces,
  validateConditions,
  weatherTypes,
  type Conditions,
  type PitchProfile,
  type Quality,
  type Weather
} from './core/environment'
import { flagship, venues } from './core/venues'
import type { GameEngine } from './engine/game'
import { bindTap } from './input/tap'

const node = (id: string) => document.getElementById(id)!
const select = (id: string) => node(id) as HTMLSelectElement
const range = (id: string) => node(id) as HTMLInputElement

export function venuePanel(engine: () => GameEngine | undefined) {
  let selected = flagship
  let preview = selected
  let quality: Quality | undefined
  let conditions = selected.conditions
  const panel = node('venuePicker')
  const cards = node('venueList')
  const label = node('venueOpen') as HTMLButtonElement
  for (const kind of Object.keys(surfaces)) select('pitchProfile').add(new Option(kind))
  for (const kind of weatherTypes) select('venueWeather').add(new Option(kind))
  for (const kind of qualities) select('venueQuality').add(new Option(kind))
  function write(v: Conditions, q: Quality) {
    select('pitchProfile').value = v.pitch
    select('venueWeather').value = v.weather
    select('venueQuality').value = q
    range('windSpeed').value = String(v.wind.speed)
    range('windDirection').value = String(v.wind.direction)
    range('windGust').value = String(v.wind.gust)
  }
  function read(seed = 0) {
    const config: Conditions = {
      ...preview.conditions,
      seed,
      pitch: select('pitchProfile').value as PitchProfile,
      weather: select('venueWeather').value as Weather,
      wind: {
        speed: range('windSpeed').valueAsNumber,
        direction: range('windDirection').valueAsNumber,
        gust: range('windGust').valueAsNumber
      }
    }
    validateConditions(config)
    return config
  }
  function refresh() {
    const current = read()
    const nextQuality = select('venueQuality').value as Quality
    const size = axes(preview.boundary)
    const pitch = surfaces[current.pitch]
    node('venueTitle').textContent = preview.name
    node('venueDescription').textContent = preview.description
    node('venueInfo').textContent =
      `Rope ${size.x * 2} × ${size.z * 2} m · ${preview.time} · Bounce ${pitch.bounce.toFixed(2)} · Outfield ${current.rolling.toFixed(1)} m/s²`
    node('windLabel').textContent =
      `${current.wind.speed} m/s · ${current.wind.direction}° · gust ${current.wind.gust} m/s`
    for (const b of cards.querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.venue === preview.id))
    engine()?.selectVenue(preview, nextQuality, current)
    engine()?.selectMatchCamera('Aerial')
  }
  for (const venue of venues) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = venue.name
    button.dataset.venue = venue.id
    button.style.setProperty('--venue-accent', venue.colors.trim)
    bindTap(button, () => {
      preview = venue
      write(venue.conditions, select('venueQuality').value as Quality)
      refresh()
    })
    cards.append(button)
  }
  select('venueWeather').onchange = () => {
    if (select('venueWeather').value === 'Windy' && !range('windSpeed').valueAsNumber) {
      range('windSpeed').value = '6'
      range('windGust').value = '2'
    }
    refresh()
  }
  for (const id of ['pitchProfile', 'venueQuality', 'windSpeed', 'windDirection', 'windGust'])
    node(id).onchange = refresh
  function close(commit: boolean) {
    if (commit) {
      selected = preview
      conditions = read()
      quality = select('venueQuality').value as Quality
    }
    panel.hidden = true
    node('matchSetup').hidden = false
    label.textContent = selected.name
    label.setAttribute('aria-label', 'Select stadium · ' + selected.name)
    engine()?.selectVenue(selected, quality ?? preferences.quality, conditions)
    label.focus()
  }
  bindTap(label, () => {
    preview = selected
    write(conditions, quality ?? preferences.quality)
    node('matchSetup').hidden = true
    panel.hidden = false
    refresh()
    cards.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus()
  })
  bindTap(node('useVenue') as HTMLButtonElement, () => close(true))
  bindTap(node('cancelVenue') as HTMLButtonElement, () => close(false))
  return {
    hide() {
      panel.hidden = true
    },
    apply(seed: number) {
      const atmosphere = { ...conditions, seed }
      engine()?.selectVenue(selected, quality ?? preferences.quality, atmosphere)
      return { venue: selected, atmosphere }
    }
  }
}
