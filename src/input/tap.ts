// Chromium may suppress the compatibility click immediately after a swipe.
// Consume touchend once, retaining native click for mouse and keyboard.
export function bindTap(button: HTMLButtonElement, action: () => void) {
  button.onclick = action
  button.addEventListener('touchend', event => {
    if (!event.cancelable || event.touches.length || button.disabled) return
    event.preventDefault()
    const point = event.changedTouches[0]
    if (point && button.contains(document.elementFromPoint(point.clientX, point.clientY))) action()
  }, { passive: false })
}
