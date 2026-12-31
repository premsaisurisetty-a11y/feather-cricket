import type { Conditions } from '../environment'
import { getVenue } from '../venues'
import type { Settings } from './protocol'

export function onlineConditions(settings: Settings, seed = 0): Conditions {
  const { conditions } = getVenue(settings.venue)
  return {
    ...conditions, pitch: settings.pitch, weather: settings.weather, seed,
    wind: settings.weather === 'Windy' && !conditions.wind.speed
      ? { speed: 6, gust: 2, direction: 90 } : conditions.wind
  }
}
