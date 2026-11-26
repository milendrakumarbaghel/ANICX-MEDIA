import { useSyncExternalStore, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { onIdle } from '../../lib/idle'
import { AnimateUiScope } from './AnimateUiScope'

/**
 * Brand-tuned wrappers around Animate UI primitives (animate-ui.com).
 *
 * The primitives load lazily together with Motion's feature bundle
 * (src/app/motionFeatures, re-exporting src/components/lazy/animateUi).
 * Prerendered HTML and the first client render show a plain equivalent; once
 * the browser is idle after hydration the chunk loads and each wrapper upgrades
 * in place. Every primitive respects prefers-reduced-motion.
 */

type AnimateUiModule = typeof import('../../app/motionFeatures')

let loaded: AnimateUiModule | null = null
let requested = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!requested) {
    requested = true
    onIdle(() => {
      import('../../app/motionFeatures')
        .then((module) => {
          loaded = module
          listeners.forEach((notify) => notify())
        })
        .catch(() => {
          // Plain fallbacks stay in place; nothing is lost but the flourish.
        })
    })
  }
  return () => {
    listeners.delete(listener)
  }
}

/** The Animate UI module once loaded; always null during prerender and hydration. */
function useAnimateUi(): AnimateUiModule | null {
  return useSyncExternalStore(
    subscribe,
    () => loaded,
    () => null,
  )
}

interface TiltCardProps {
  children: ReactNode
  /** Classes for the outer element (layout, grid placement). */
  className?: string
  /** Classes for the tilting card surface. */
  contentClassName?: string
  maxTilt?: number
  /** Marks the outer element `data-stagger` for useStaggerReveal. */
  stagger?: boolean
  /** Adds the cursor glow (useSpotlight on the section drives it). */
  spotlight?: boolean
}

/**
 * Card that leans toward the pointer in 3D. The outer element never changes,
 * so GSAP reveal animations attached to it survive the upgrade.
 */
export function TiltCard({ children, className, contentClassName, maxTilt = 5, stagger, spotlight }: TiltCardProps) {
  const ui = useAnimateUi()
  const surface = cn('h-full', contentClassName)
  const spot = spotlight || undefined

  return (
    <div className={className} data-stagger={stagger || undefined}>
      {ui ? (
        <AnimateUiScope>
          <ui.Tilt maxTilt={maxTilt} perspective={1100} className="h-full">
            <ui.TiltContent className={surface} data-spotlight={spot}>
              {children}
            </ui.TiltContent>
          </ui.Tilt>
        </AnimateUiScope>
      ) : (
        <div className={surface} data-spotlight={spot}>
          {children}
        </div>
      )}
    </div>
  )
}

/** Thin gold reading-progress bar pinned to the top of the viewport. */
export function ScrollProgressBar() {
  const ui = useAnimateUi()
  if (!ui) return null
  return (
    <AnimateUiScope>
      <ui.ScrollProgressProvider global transition={{ stiffness: 260, damping: 40, restDelta: 0.001 }}>
        <ui.ScrollProgress
          mode="scaleX"
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-accent"
        />
      </ui.ScrollProgressProvider>
    </AnimateUiScope>
  )
}

/** Text with a soft gold shimmer sweeping through it. */
export function Shimmer({ text, className }: { text: string; className?: string }) {
  const ui = useAnimateUi()
  if (!ui) return <span className={className}>{text}</span>
  return (
    <AnimateUiScope>
      <ui.ShimmeringText
        text={text}
        duration={1.4}
        // Concrete colours: Motion interpolates resolved values, not `currentColor`.
        color="var(--color-ink)"
        shimmeringColor="var(--color-accent)"
        className={className}
      />
    </AnimateUiScope>
  )
}
