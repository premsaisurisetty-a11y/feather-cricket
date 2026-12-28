export const presets = {
  Pitch: { angle: 0, elevation: 0.056, radius: 15.7, target: 0, height: 0.95 },
  Wicket: { angle: 0.52, elevation: 0.19, radius: 3.4, target: -10.06, height: 0.38 },
  Aerial: { angle: 0.8, elevation: 0.96, radius: 93, target: 0, height: 0 }
}

export type View = keyof typeof presets
export type Motion = { horizontal: number, vertical: number, zoom: number }
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(n, high))

export class Orbit {
  view: View = 'Pitch'
  pose = { ...presets.Pitch }

  select(view: View) {
    this.view = view
    this.pose = { ...presets[view] }
  }

  move({horizontal, vertical, zoom}: Motion) {
    const pose = this.pose
    pose.angle = (pose.angle + horizontal) % (Math.PI * 2)
    pose.elevation = clamp(pose.elevation + vertical, 0.025, 1.54)
    const near = this.view === 'Pitch' ? 12 : this.view === 'Wicket' ? 1.7 : 20
    pose.radius = clamp(pose.radius * Math.exp(zoom), near, this.view === 'Aerial' ? 150 : 48)
    // Allow the low pitch view to orbit without crossing the stands.
    pose.elevation = Math.max(pose.elevation, Math.acos(Math.min(1, 42 / pose.radius)))
  }
}
