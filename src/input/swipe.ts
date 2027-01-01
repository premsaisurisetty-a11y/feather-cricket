export type Swipe = { aim: number } | { stroke: 'Lofted drive' | 'Defensive block' }

export function swipe(dx: number, dy: number, elapsed: number): Swipe | undefined {
  if (elapsed > 650) return
  if (Math.abs(dx) >= 30 && Math.abs(dx) >= 1.35 * Math.abs(dy))
    return { aim: Math.sign(dx) * Math.min(30, 10 * Math.round(Math.abs(dx) / 42)) }
  if (Math.abs(dy) >= 38 && Math.abs(dy) >= 1.35 * Math.abs(dx))
    return { stroke: dy < 0 ? 'Lofted drive' : 'Defensive block' }
}

export function bindSwipe(canvas: HTMLCanvasElement, active: () => boolean, apply: (gesture: Swipe) => void) {
  let start: PointerEvent | undefined
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary) {
      start = undefined
      return
    }
    if (!active() || event.button !== 0) return
    start = event
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerId !== start?.pointerId) return
    const gesture = swipe(event.clientX - start.clientX, event.clientY - start.clientY, event.timeStamp - start.timeStamp)
    start = undefined
    if (active() && gesture) apply(gesture)
  })
  const cancel = () => { start = undefined }
  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('lostpointercapture', cancel)
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', cancel)
}
