/**
 * Animate UI primitives (animate-ui.com) used on the site, gathered into one
 * lazily loaded chunk. They are built on Motion's full `motion.*` components,
 * which would otherwise add ~38 KB gzipped to every page's initial JavaScript.
 * Re-exported by src/app/motionFeatures (one lazy chunk with Motion's
 * features); use them only through src/components/effects/AnimateUi.tsx.
 */
export { ScrollProgress, ScrollProgressProvider } from '@animate-ui/react/primitives/scroll-progress'
export { Tilt, TiltContent } from '@animate-ui/react/primitives/effects/tilt'
export { ShimmeringText } from '@animate-ui/react/primitives/texts/shimmering'
