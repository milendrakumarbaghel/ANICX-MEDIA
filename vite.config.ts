import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Netlify exposes the site's primary URL as `URL` and Vercel as
// `VERCEL_PROJECT_PRODUCTION_URL` (no scheme). Use them as the canonical site URL
// unless VITE_SITE_URL is set explicitly (e.g. a custom domain).
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
process.env.VITE_SITE_URL ||= process.env.URL || (vercelUrl ? `https://${vercelUrl}` : '')

// Shared UI code is bundled into one "app" chunk. Anything that pulls in the
// form libraries stays separate so pages without forms never download them.
// Every component that imports a form must be listed here too: if the "app"
// chunk imports a form chunk that imports "app" back, the circular import
// crashes the app on boot and nothing becomes interactive.
const SHARED_APP = /[\\/]src[\\/](components|animations|lib|data|hooks)[\\/]/
const FORM_MODULES =
  /[\\/]src[\\/](components[\\/]forms|lib[\\/]forms|components[\\/]academy[\\/]EnquirySection|components[\\/]home[\\/]AcademySection|components[\\/]services[\\/]ServiceDetailLayout)/
// Three.js scenes (components/three) and other heavy enhancements
// (components/lazy, e.g. Animate UI) are only ever dynamically imported. They
// must stay out of "app", or their libraries would load up front on every page.
const LAZY_MODULES = /[\\/]src[\\/]components[\\/](three|lazy)[\\/]/
const isSharedAppModule = (id: string) => SHARED_APP.test(id) && !FORM_MODULES.test(id) && !LAZY_MODULES.test(id)

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // `motion/react` is a barrel over framer-motion that evaluates
      // `const motion = fm.motion`. Once any lazy chunk (Animate UI) uses the
      // full `motion` component, that line drags it and every Motion feature
      // (~35 KB gzipped) into the initial bundle next to the app's `m` imports.
      // Resolving straight to framer-motion (the same code) keeps it tree-shaken.
      { find: /^motion\/react$/, replacement: 'framer-motion' },
    ],
  },
  ssr: {
    // Bundle every dependency into the prerender bundle so Node never has to
    // resolve browser-oriented ESM packages (gsap, lenis, motion) on its own.
    noExternal: true,
  },
  build: isSsrBuild
    ? {
        outDir: 'dist-ssr',
        copyPublicDir: false,
        emptyOutDir: true,
      }
    : {
        outDir: 'dist',
        manifest: true,
        emptyOutDir: true,
        rolldownOptions: {
          output: {
            codeSplitting: {
              groups: [
                // Form libraries load only on pages that contain a form.
                { name: 'forms', test: /node_modules[\\/](react-hook-form|zod)[\\/]/, includeDependenciesRecursively: false },
                // Fewer, larger chunks: one request for icons and one for shared
                // UI code instead of ~20 tiny ones competing with the hero image.
                { name: 'icons', test: /node_modules[\\/]lucide-react[\\/]/, includeDependenciesRecursively: false },
                // Used by both "app" (workflow) and form modules (submit state). Left
                // ungrouped it lands in a page chunk and closes an import cycle
                // (app → HomePage → form → app) that crashes the app on boot.
                { name: 'orbs', test: /node_modules[\\/]@yogesharc[\\/]thinking-orbs[\\/]/, includeDependenciesRecursively: false },
                { name: 'app', test: isSharedAppModule, includeDependenciesRecursively: false },
              ],
            },
          },
        },
      },
}))
