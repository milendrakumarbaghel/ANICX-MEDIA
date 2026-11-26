import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router'
import { mainNav, primaryHeaderAction } from '../../app/navigation'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { cn } from '../../lib/cn'
import { TextRoll } from '../effects/TextRoll'
import { ButtonLink } from '../ui/Button'
import { Logo } from '../ui/Logo'
import { MobileMenu } from './MobileMenu'

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const headerRef = useRef<HTMLElement>(null)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // While the menu is open, keep focus within the header (menu + toggle button).
  useFocusTrap(headerRef, menuOpen, closeMenu)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close the mobile menu whenever the route changes.
  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setMenuOpen(false)
  }

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-50"
    >
      {/* Backgrounds live on their own layers: a backdrop-filter on <header>
          itself would become the containing block for the fixed mobile menu.
          Solid full-width bar while the mobile menu is open. */}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 -z-10 border-b transition-colors duration-300',
          menuOpen ? 'border-line bg-paper' : 'border-transparent bg-transparent',
        )}
      />
      <div className="shell relative flex h-[4.5rem] items-center justify-between gap-6">
        {/* Once the page scrolls, the bar condenses into a floating liquid-glass capsule. */}
        <div
          aria-hidden="true"
          className={cn(
            // Denser tint than the frost default keeps nav text crisp over the dark contact panel.
            'liquid-glass liquid-glass-frost [--glass-bg:linear-gradient(140deg,rgb(255_255_255/0.9),rgb(255_255_255/0.76)_50%,rgb(255_255_255/0.86))] pointer-events-none absolute inset-x-2 inset-y-2 -z-10 rounded-full transition-[opacity,scale] duration-500 ease-out-soft sm:inset-x-4 md:inset-x-6',
            scrolled && !menuOpen ? 'scale-100 opacity-100' : 'scale-[0.97] opacity-0',
          )}
        />
        <Logo onClick={closeMenu} />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {mainNav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn('link-underline text-[0.95rem] font-medium', isActive ? 'text-ink' : 'text-ink/75 hover:text-ink')
                  }
                >
                  <TextRoll>{item.label}</TextRoll>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <ButtonLink to={primaryHeaderAction.to} compact className="hidden sm:inline-flex">
            {primaryHeaderAction.label}
          </ButtonLink>
          <button
            type="button"
            className="relative grid h-11 w-11 place-items-center rounded-full border border-line bg-paper lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true" className="relative block h-3 w-5">
              <span
                className={cn(
                  'absolute left-0 top-0 h-[1.5px] w-5 bg-ink transition-transform duration-300',
                  menuOpen && 'translate-y-[5.25px] rotate-45',
                )}
              />
              <span
                className={cn(
                  'absolute bottom-0 left-0 h-[1.5px] w-5 bg-ink transition-transform duration-300',
                  menuOpen && '-translate-y-[5.25px] -rotate-45',
                )}
              />
            </span>
          </button>
        </div>
      </div>

      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </header>
  )
}
