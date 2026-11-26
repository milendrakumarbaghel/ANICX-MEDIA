import { useEffect, type RefObject } from 'react'

/**
 * Cursor-following glow on cards (the "spotlight card" pattern from Uilora and
 * similar libraries). One delegated listener per section writes the pointer
 * position into `--spot-x` / `--spot-y` on the hovered `[data-spotlight]`
 * element; the glow itself is CSS (`[data-spotlight]` in src/styles/index.css).
 * Only runs for fine pointers, since touch has no hover position.
 */
export function useSpotlight(scope: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = scope.current
    if (!root || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    let frame = 0
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('[data-spotlight]')
      if (!card || !root.contains(card)) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect()
        card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
        card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
      })
    }

    root.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener('pointermove', onMove)
    }
  }, [scope])
}
