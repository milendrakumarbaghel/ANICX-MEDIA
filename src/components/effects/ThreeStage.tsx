import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { onIdle } from '../../lib/idle'

type Cleanup = () => void

export interface SceneModule {
  mount(container: HTMLElement, options: { reducedMotion: boolean; onReady?: () => void }): Cleanup
}

interface ThreeStageProps {
  /** Dynamic import of a scene in src/components/three. Must be a stable (module-level) function. */
  load: () => Promise<SceneModule>
  className?: string
  /** How early to start loading before the stage scrolls into view. */
  rootMargin?: string
}

/**
 * Decorative Three.js canvas that never gets in the way:
 * - prerendered HTML is an empty box, so there is no hydration cost or layout shift,
 * - three.js and the scene are fetched only once the stage nears the viewport,
 *   during browser idle time, and are skipped for Save-Data visitors,
 * - the canvas fades in after its first frame and is hidden from assistive tech.
 */
export function ThreeStage({ load, className, rootMargin = '200px' }: ThreeStageProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const container = ref.current
    if (!container) return
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (connection?.saveData) return

    let cancelled = false
    let cleanup: Cleanup | undefined
    let cancelIdle: Cleanup | undefined

    const start = () => {
      load()
        .then((scene) => {
          if (cancelled) return
          cleanup = scene.mount(container, {
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            onReady: () => {
              if (!cancelled) setReady(true)
            },
          })
        })
        .catch(() => {
          // A failed chunk load only costs the decoration.
        })
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        cancelIdle = onIdle(start)
      },
      { rootMargin },
    )
    observer.observe(container)

    return () => {
      cancelled = true
      observer.disconnect()
      cancelIdle?.()
      cleanup?.()
    }
  }, [load, rootMargin])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        'pointer-events-none transition-opacity duration-1400 ease-out-soft',
        ready ? 'opacity-100' : 'opacity-0',
        className,
      )}
    />
  )
}
