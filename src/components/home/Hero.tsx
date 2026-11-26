import { ArrowRight, Clapperboard, Globe, Scissors } from 'lucide-react'
import { useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useIntro } from '../../animations/useIntro'
import { MagneticButton } from '../animations/MagneticButton'
import { Shimmer } from '../effects/AnimateUi'
import { ThreeStage } from '../effects/ThreeStage'
import { ButtonLink } from '../ui/Button'

// Module-level so ThreeStage gets a stable loader and never re-mounts the scene.
const loadHeroScene = () => import('../three/heroScene')

// Liquid-glass chips floating over the 3D scene, so the glass has something to bend.
const heroChips = [
  { label: '2D & 3D Animation', icon: Clapperboard, position: 'left-[3%] top-[12%] sm:left-[8%]', delay: '1.1s', drift: '0s' },
  { label: 'Business Websites', icon: Globe, position: 'right-[1%] top-[47%] sm:right-[4%]', delay: '1.25s', drift: '-2.3s' },
  { label: 'Video Editing & Reels', icon: Scissors, position: 'bottom-[9%] left-[6%] sm:left-[14%]', delay: '1.4s', drift: '-4.6s' },
]

/**
 * Small screens: the 3D still life sits above the headline.
 * Large screens: copy on the left, 3D on the right, centred in the first
 * viewport. The headline is sized to the column (not the viewport) so each
 * line stays on one row and the CTAs stay above the fold on short laptops.
 */
export function Hero() {
  const ref = useRef<HTMLElement>(null)
  useIntro(ref)

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      data-intro-root
      className="relative isolate pb-10 pt-2 sm:pb-14 lg:flex lg:min-h-[min(calc(100svh-4.5rem),52rem)] lg:items-center lg:py-10"
    >
      <div className="shell grid gap-4 lg:grid-cols-12 lg:items-center lg:gap-8">
        {/* A soft glow holds the space while the scene loads. */}
        <div className="relative -z-10 mx-auto h-[clamp(15rem,40svh,24rem)] w-full max-w-xl bg-[radial-gradient(closest-side,var(--color-mist),transparent)] lg:order-last lg:col-span-5 lg:h-[clamp(22rem,62svh,34rem)] lg:max-w-none">
          <ThreeStage load={loadHeroScene} className="absolute inset-0" rootMargin="0px" />
          {/* Decorative: the same services are listed in the copy beside it. */}
          <ul aria-hidden="true">
            {heroChips.map(({ label, icon: Icon, position, delay, drift }) => (
              <li
                key={label}
                className={`glass-chip-in absolute ${position}`}
                style={{ '--chip-delay': delay, '--float-delay': drift } as CSSProperties}
              >
                <span className="liquid-glass liquid-glass-frost glass-float inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-ink sm:px-4 sm:py-2.5 sm:text-sm">
                  <Icon size={15} strokeWidth={2.2} className="text-accent-ink" />
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-7 lg:gap-8">
          <h1
            id="hero-title"
            className="text-hero font-medium lg:text-[clamp(3.5rem,6.3vw,5.6rem)]"
            data-intro
          >
            <span className="line-mask">
              <span data-line className="block lg:whitespace-nowrap">
                Stories in Motion
              </span>
            </span>
            <span className="line-mask">
              <span data-line className="block lg:whitespace-nowrap">
                Businesses Online
              </span>
            </span>
          </h1>

          <p className="max-w-xl text-lead text-muted" data-intro>
            ANICX Media creates 2D and 3D animation, business websites and engaging video content. Based in Seoni, collaborating with clients online.
          </p>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span data-intro className="inline-flex">
                <MagneticButton>
                  <ButtonLink to="/contact?enquiry=project#enquiry">Discuss Your Project</ButtonLink>
                </MagneticButton>
              </span>
              <span data-intro className="inline-flex">
                <ButtonLink to="/portfolio" variant="secondary">
                  Explore Our Work
                </ButtonLink>
              </span>
            </div>

            <div data-intro className="pt-1">
              <Link
                to="/academy"
                className="group inline-flex items-center gap-2 text-sm font-semibold text-ink/80 transition-colors hover:text-ink"
              >
                <Shimmer text="Want to learn? Explore ANICX Academy" />
                <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
