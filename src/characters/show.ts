import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { CharacterRenderer } from './renderer'
import { config, flock, marker, contact, bones, type Action, type Species, type Kit, type Config } from './rig'
export class Preview {
  species: Species = 'Pigeon'
  action: Action = 'Idle'
  kit: Kit = 'Training'
  angle = 0
  zoom = 1
  tick = 0
  playing = true
  look: Config | undefined
  diagnostic = ''
}
export class Studio {
  actor?: CharacterRenderer
  private last = 0
  private look: Config | undefined
  draw(scene: Scene, material: ShaderMaterial, camera: FreeCamera, s: Preview, clock: number) {
    if (!this.actor || this.actor.c.species !== s.species || this.actor.c.kit !== s.kit || this.look !== s.look) {
      this.actor?.dispose()
      delete this.actor
      this.actor = new CharacterRenderer(scene, material, s.look ?? config(s.species, s.kit))
      this.look = s.look
    }
    const a = this.actor
    const height = a.rig.pelvis.offset[1] + a.rig.head.offset[1] + 0.59 + flock[s.species].head * 1.25
    const focus = height * 0.52
    camera.fov = 0.76
    const d = (height * 1.68) / s.zoom
    camera.position.set(d * Math.sin(s.angle), focus + 0.19, 4 + d * Math.cos(s.angle))
    camera.setTarget(new Vector3(0, focus, 4))
    a.mesh.position.set(0, 0, 4)
    a.draw(s.action, s.tick % 180, s.playing ? Math.min(16, clock - this.last) : 14, s.tick)
    this.last = clock
    s.diagnostic = [
      flock[s.species].profile,
      bones.length + ' joints',
      'Sockets OK',
      height.toFixed(2) + ' m',
      marker(s.action) ? marker(s.action) + ' Δ ' + ((s.tick % 180) - contact) + ' ticks' : 'Loop',
      a.mesh.getTotalVertices() + ' vertices',
      a.loadMs.toFixed(2) + ' ms load'
    ].join(' · ')
  }
  dispose() {
    this.actor?.dispose()
  }
}
