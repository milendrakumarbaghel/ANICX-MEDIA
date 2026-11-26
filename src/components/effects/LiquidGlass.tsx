import { useEffect } from 'react'

/**
 * Apple-style "liquid glass". Render <LiquidGlassFilter /> once (SiteLayout),
 * then add `liquid-glass` (plus `liquid-glass-frost` or `liquid-glass-dark`)
 * to any element. Styles live in src/styles/index.css.
 *
 * The lens is a displacement map: neutral grey in the middle, red/green ramps
 * toward the edges, so the backdrop stays clear in the centre and bends at the
 * rim the way thick glass does. It's stretched to each element's box.
 *
 * Only Chromium can apply SVG filters inside `backdrop-filter`. Elsewhere the
 * url() would invalidate the whole declaration and lose the blur too, so the
 * lens is switched on with an `html.liquid-refract` class for Chromium only;
 * Safari and Firefox get the frosted glass, rim highlights and sheen.
 */

const LENS_MAP = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="r" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient>
      <linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0f0"/><stop offset="1" stop-color="#000"/></linearGradient>
      <filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <rect width="100" height="100" fill="#000"/>
    <rect width="100" height="100" fill="url(#r)"/>
    <rect width="100" height="100" fill="url(#g)" style="mix-blend-mode:screen"/>
    <rect x="9" y="9" width="82" height="82" rx="22" fill="#808080" filter="url(#b)"/>
  </svg>`,
)}`

export function LiquidGlassFilter() {
  useLiquidGlass()
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <filter id="liquid-glass-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={LENS_MAP} preserveAspectRatio="none" result="lens" />
        <feDisplacementMap in="SourceGraphic" in2="lens" scale="34" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  )
}

type NavigatorWithUAData = Navigator & { userAgentData?: { brands?: { brand: string }[] } }

function useLiquidGlass() {
  useEffect(() => {
    const brands = (navigator as NavigatorWithUAData).userAgentData?.brands ?? []
    if (brands.some(({ brand }) => brand === 'Chromium')) {
      document.documentElement.classList.add('liquid-refract')
    }

    // The highlight tracks the pointer on hover; touch keeps the resting sheen.
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let frame = 0
    const onMove = (event: PointerEvent) => {
      const glass = (event.target as Element | null)?.closest?.<HTMLElement>('.liquid-glass')
      if (!glass) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const rect = glass.getBoundingClientRect()
        glass.style.setProperty('--glass-x', `${((event.clientX - rect.left) / rect.width) * 100}%`)
        glass.style.setProperty('--glass-y', `${((event.clientY - rect.top) / rect.height) * 100}%`)
      })
    }
    document.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('pointermove', onMove)
    }
  }, [])
}
