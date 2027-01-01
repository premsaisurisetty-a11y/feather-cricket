import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { ease } from '../presentation/motion'

export class TrackingCamera {
  private readonly eye = new Vector3()
  private readonly focus = new Vector3()
  private field = 0.87
  private ready = false

  reset() { this.ready = false }

  set(camera: FreeCamera, x: number, y: number, z: number, focusX: number, focusY: number, focusZ: number,
      field: number, ticks: number, still: boolean) {
    const weight = !this.ready || still ? 1 : 1 - Math.exp(-Math.max(0, ticks) / 12)
    this.eye.set(this.eye.x + (x - this.eye.x) * weight, this.eye.y + (y - this.eye.y) * weight,
      this.eye.z + (z - this.eye.z) * weight)
    this.focus.set(this.focus.x + (focusX - this.focus.x) * weight, this.focus.y + (focusY - this.focus.y) * weight,
      this.focus.z + (focusZ - this.focus.z) * weight)
    this.field += (field - this.field) * weight
    this.ready = true
    camera.position.copyFrom(this.eye)
    camera.setTarget(this.focus)
    camera.fov = this.field
  }
}

export function flightBlend(age: number, loft: boolean) {
  return ease((age - 10) / (loft ? 78 : 105))
}
