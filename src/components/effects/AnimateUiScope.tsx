import { LazyMotion } from 'motion/react'
import type { ReactNode } from 'react'

const loadFeatures = () => import('../../app/motionFeatures').then((module) => module.default)

/**
 * The app runs Motion in `<LazyMotion strict>`, which throws in development when
 * a full `motion.*` component renders. Animate UI primitives are built on
 * `motion.*`, so they render inside this non-strict scope. Keep it as tight
 * around those primitives as possible so the strict guard still covers the
 * rest of the app.
 */
export function AnimateUiScope({ children }: { children: ReactNode }) {
  return <LazyMotion features={loadFeatures}>{children}</LazyMotion>
}
