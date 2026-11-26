// Full Motion feature set (animations, exit, gestures and layout animations).
// Loaded asynchronously by <LazyMotion> in App.tsx to keep it off the critical path.
export { domMax as default } from 'motion/react'

// Animate UI primitives ride in this same lazy chunk (see components/effects/AnimateUi).
// They are built on the same Motion feature code; a second lazy entry would make
// the bundler hoist that shared code into the initial bundle.
export * from '../components/lazy/animateUi'
