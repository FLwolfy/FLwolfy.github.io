export function initDebugGrid() {
  const button = document.querySelector<HTMLButtonElement>('[data-debug-grid-toggle]')
  const overlay = document.querySelector<HTMLElement>('[data-debug-grid-overlay]')
  const info = document.querySelector<HTMLOutputElement>('[data-debug-grid-info]')
  if (!button || !overlay || !info) return

  const update = () => {
    if (overlay.hidden) return
    const styles = getComputedStyle(overlay)
    const token = (name: string) => styles.getPropertyValue(`--grid-${name}`).trim()
    info.value = `Grid: ${token('tier')} | ${token('columns')} cols | ${token('column')} col | ${token('gutter')} gutter`
  }

  button.addEventListener('click', () => {
    const enabled = overlay.hidden
    overlay.hidden = !enabled
    info.hidden = !enabled
    button.textContent = enabled ? 'Debug On' : 'Debug Grid'
    button.setAttribute('aria-pressed', String(enabled))
    update()
  })
  window.addEventListener('resize', update, { passive: true })
}
