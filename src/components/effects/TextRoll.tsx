import type { CSSProperties } from 'react'
import { cn } from '../../lib/cn'

/**
 * Letter-by-letter "roll" on hover (the Skiper UI text-roll pattern), done in CSS.
 *
 * Each letter slides up and a copy (drawn by `::after` from `data-char`) rolls
 * in beneath it, staggered left to right. It plays when any ancestor link or
 * button is hovered or focused. Screen readers get the plain text once.
 * Styles: `.text-roll*` in src/styles/index.css.
 */
export function TextRoll({ children, className }: { children: string; className?: string }) {
  const chars = Array.from(children)
  return (
    <span className={cn('text-roll', className)}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="text-roll-track">
        {chars.map((char, index) => {
          const glyph = char === ' ' ? ' ' : char
          return (
            <span key={index} className="text-roll-char" data-char={glyph} style={{ '--i': index } as CSSProperties}>
              {glyph}
            </span>
          )
        })}
      </span>
    </span>
  )
}
