import { AudioMixer } from './audio'
import { Course, lessons } from './lessons'
import { channels, parsePreferences, preferred, switches, validatePreferences } from './preferences'
import type { GameEngine } from '../engine/game'

const el = (id: string) => document.getElementById(id)!
const control = (id: string) => el(id) as HTMLInputElement
const storage = 'feather-presentation-v1'
function stored() {
  try {
    return parsePreferences(localStorage.getItem(storage))
  } catch {
    return parsePreferences(null)
  }
}
export const preferences = stored()
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  try {
    if (localStorage.getItem(storage) === null) preferences.motion = true
  } catch {
    /* Storage is optional in restricted browsing contexts. */
  }
}
export const audio = new AudioMixer(() => preferences)

export function shell(engine: () => GameEngine | undefined) {
  const box = el('studioDialog')
  const modal = el('overlay') as HTMLDialogElement
  const course = new Course()
  const opener = document.querySelector<HTMLElement>('main')!
  document.addEventListener('visibilitychange', () => audio.visibility(document.hidden))
  let launched = false
  let menu = true
  let back: HTMLElement | undefined
  function apply() {
    document.documentElement.dataset.motion = String(preferences.motion)
    document.documentElement.dataset.presentation = String(preferences.presentation)
    engine()?.setPreferences(preferences)
    audio.sync()
    try {
      localStorage.setItem(storage, JSON.stringify(preferences))
    } catch {
      /* Storage is optional in restricted browsing contexts. */
    }
  }
  apply()
  function form() {
    for (const key of ['master', ...channels] as const) {
      control('pref-' + key).value = String(preferences[key])
      el('read-' + key).textContent = Math.round(preferences[key]) + '%'
    }
    for (const key of switches) control('pref-' + key).checked = preferences[key]
    control('pref-quality').value = preferences.quality
  }
  for (const key of ['master', ...channels, 'quality', ...switches])
    control('pref-' + key).onchange = () => {
      const input = control('pref-' + key)
      const value =
        input.type === 'checkbox'
          ? input.checked
          : input.type === 'range'
            ? input.valueAsNumber
            : input.value
      Object.assign(preferences, validatePreferences({ ...preferences, [key]: value }))
      form()
      apply()
    }
  for (const key of ['master', ...channels])
    control('pref-' + key).oninput = () => {
      const value = control('pref-' + key).valueAsNumber
      Object.assign(preferences, validatePreferences({ ...preferences, [key]: value }))
      el('read-' + key).textContent = Math.round(value) + '%'
      audio.sync()
    }
  function show(id: string) {
    if (modal.open) modal.close()
    back = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    el('studioDialogTitle').textContent =
      id === 'settingsPanel' ? 'Settings' : id === 'lessonPanel' ? 'Tutorials' : 'Credits'
    for (const panel of ['settingsPanel', 'lessonPanel', 'creditsPanel']) el(panel).hidden = panel !== id
    modal.setAttribute('aria-labelledby', 'studioDialogTitle')
    modal.dataset.panel = 'shell'
    box.hidden = false
    for (const id of ['heading', 'detail', 'action','loadingProgress']) el(id).hidden = true
    modal.showModal()
  }
  modal.addEventListener('close', () => {
    if (box.hidden) return
    box.hidden = true
    delete modal.dataset.panel
    modal.setAttribute('aria-labelledby', 'heading')
    for (const id of ['heading', 'detail']) el(id).hidden = false
    back?.focus()
  })
  el('studioDialogClose').onclick = () => modal.close()
  el('settings').onclick = () => {
    form()
    show('settingsPanel')
  }
  el('resetPrefs').onclick=()=>{el('confirmPrefs').hidden=false;el('resetYes').focus()}
  el('resetNo').onclick=()=>{el('confirmPrefs').hidden=true;el('resetPrefs').focus()}
  el('resetYes').onclick=()=>{
    Object.assign(preferences,preferred)
    form()
    apply()
    el('confirmPrefs').hidden=true
    el('resetPrefs').focus()
  }
  el('credits').onclick = () => show('creditsPanel')
  el('tutorials').onclick = () => show('lessonPanel')
  const list = el('lessonList')
  function guide(index: number) {
    if (course.current !== index) course.start(index)
    el('lessonTitle').textContent = course.lesson!.title
    el('lessonGuide').textContent = course.lesson!.guide
    el('lessonAnswer').hidden = course.lesson!.goal !== 'rules'
    el('lessonPlay').hidden = !el('lessonAnswer').hidden
    el('lessonCompletion').textContent = course.done.has(index) ? 'Completed' : ''
  }
  for (const [index, lesson] of lessons.entries()) {
    const b = document.createElement('button')
    b.textContent = lesson.title
    b.dataset.lesson = String(index)
    b.onclick = () => guide(index)
    list.append(b)
  }
  function result(good: boolean) {
    el('lessonCompletion').textContent = good
      ? 'Completed'
      : 'Try again. Wide balls add an extra delivery.'
    if (good) audio.play('menu')
  }
  el('lessonYes').onclick = () => result(false)
  el('lessonNo').onclick = () => result(course.observe(['rules']) || course.done.has(course.current))
  function launch() {
    const lesson = course.lesson
    if (!lesson || lesson.goal === 'rules') return
    course.retry()
    modal.close()
    const entry = el(lesson.mode)
    if (lesson.mode === 'quick' && !el('match').hidden) el('leave').click()
    if (lesson.mode === 'batting' && !el('practice').hidden) entry.click()
    if (lesson.mode === 'bowling' && !el('drill').hidden) entry.click()
    entry.click()
    launched = true
    el('trainingTask').textContent = lesson.guide
    el('training').hidden = false
    if (lesson.goal === 'feather') (el('powerMode') as HTMLSelectElement).value = 'on'
    if (lesson.goal === 'classic') (el('powerMode') as HTMLSelectElement).value = 'off'
  }
  el('lessonPlay').onclick = launch
  el('trainingClose').onclick = () => {
    launched = false
    el('training').hidden = true
    course.skip()
  }
  el('trainingRetry').onclick = launch
  guide(0)
  opener.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted) return
      void audio.unlock(e).then(() => {
        if ((e.target as Element).closest('button')) audio.play('menu')
      })
    },
    true
  )
  opener.addEventListener(
    'keydown',
    (e) => {
      if (e.isTrusted && !e.repeat) void audio.unlock(e)
    },
    true
  )
  return {
    ready() {
      apply()
      el('studioSplash').dataset.ready = 'true'
    },
    report() {
      const g = engine()
      const idle = ['match', 'practice', 'drill', 'studio', 'localMultiplayerPanel', 'onlineMultiplayerPanel'].every((id) => el(id).hidden)
      if (menu !== idle) {
        menu = idle
        audio.menuMusic(menu)
      }
      if (!launched || !g) return
      const p = g.practice,
        b = g.bowling,
        m = g.quick
      const actions: string[] = []
      if (p?.impact && p.swing && Math.abs(p.swing.delta) <= 6) actions.push('timed')
      if (p?.impact === 'Block') actions.push('block')
      if (b?.state === 'POWER_SELECTION') actions.push('target')
      if (b?.state === 'RUN_UP' || b?.state === 'RELEASE_WINDOW') actions.push('power')
      if (b?.grade === 'Perfect' || b?.grade === 'Good') actions.push('release')
      if (m?.batting && m.runners.completed) actions.push('run')
      if (m && !m.batting && (m.field.holder >= 0 || m.field.throws > 0 || m.field.action === 'Catch'))
        actions.push('field')
      if (m?.powers.get(m.options.team)?.uses) actions.push('feather')
      if (m && m.options.featherPower === false) actions.push('classic')
      if (course.observe(actions)) {
        result(true)
        el('trainingTask').textContent = 'Completed · ' + course.lesson?.title
      }
    }
  }
}
