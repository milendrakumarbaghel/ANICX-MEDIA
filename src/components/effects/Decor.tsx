import { cn } from '../../lib/cn'

/**
 * A short gold light that travels around its parent's border (the Forge UI
 * "border beam" pattern). Pure CSS: an animated conic gradient masked down to
 * a 1.5px ring. The parent needs `position: relative` and a border radius.
 * Hidden for reduced motion. Styles: `.border-beam` in src/styles/index.css.
 */
export function BorderBeam({ className, duration = 7 }: { className?: string; duration?: number }) {
  return <span aria-hidden="true" className={cn('border-beam', className)} style={{ animationDuration: `${duration}s` }} />
}

/**
 * Receding 3D floor grid (the Vengeance UI perspective-grid pattern) that
 * slowly drifts toward the viewer. Pure CSS with a composited transform; the
 * parent needs `position: relative` and `isolation: isolate`.
 * Styles: `.perspective-grid` in src/styles/index.css.
 */
export function PerspectiveGrid({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('perspective-grid', className)}>
      <div className="perspective-grid-plane" />
    </div>
  )
}
