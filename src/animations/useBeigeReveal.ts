import type { RefObject } from 'react'
import { siteConfig } from '../data/siteConfig'
import { MEDIA, gsap, useGSAP } from './gsapConfig'

/**
 * Smoothly transitions a beige section's background from white (`paper`)
 * to warm beige (`mist`) as it enters the viewport.
 */
export function useBeigeReveal(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const root = scope.current
      if (!root) return
      const mm = gsap.matchMedia()
      mm.add(MEDIA.motionOk, () => {
        const { paper, mist } = siteConfig.brand.colors
        gsap.fromTo(
          root,
          { backgroundColor: paper },
          {
            backgroundColor: mist,
            ease: 'none',
            scrollTrigger: {
              trigger: root,
              start: 'top 95%',
              end: 'top 60%',
              scrub: 0.6,
            },
          },
        )
      })
    },
    { scope },
  )
}
