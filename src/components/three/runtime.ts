import { ACESFilmicToneMapping, Material, Mesh, SRGBColorSpace, Texture, WebGLRenderer, type Camera, type Object3D, type Scene } from 'three'

/**
 * Tiny runtime shared by every Three.js scene on the site.
 *
 * Scenes stay imperative and framework-free: a factory builds the scene and
 * returns `update`/`resize`. This module owns the renderer, the render loop and
 * all the "be a good citizen" rules:
 * - renders only while the canvas is on screen and the tab is visible,
 * - caps the pixel ratio so high-DPI phones don't melt,
 * - draws a single still frame (no loop, no pointer) for reduced motion,
 * - disposes every GPU resource on unmount.
 *
 * Keep this folder free of imports from the rest of src/: it is code-split into
 * its own chunk (see vite.config.ts) and loaded only when a scene is needed.
 */

export interface FrameState {
  /** Seconds since the scene started. */
  time: number
  /** Seconds since the previous frame (clamped). */
  delta: number
  /** Pointer position across the viewport, -1…1 on both axes (y up). */
  pointer: { x: number; y: number }
  /** 0 while the stage's top is in view, rising to 1 as it scrolls out the top. */
  scroll: number
}

export interface SceneInstance {
  scene: Scene
  camera: Camera
  resize(width: number, height: number): void
  update(frame: FrameState): void
  dispose?(): void
}

export interface SceneSetup {
  renderer: WebGLRenderer
  reducedMotion: boolean
}

export type SceneFactory = (setup: SceneSetup) => SceneInstance

export interface MountOptions {
  reducedMotion: boolean
  /** Called once the first frame is on screen, so the stage can fade in. */
  onReady?: () => void
  maxPixelRatio?: number
}

/** A frame far enough into the timeline that intros have finished. */
const STILL_TIME = 6

export function mountScene(container: HTMLElement, factory: SceneFactory, options: MountOptions): () => void {
  const { reducedMotion, onReady, maxPixelRatio = 1.75 } = options

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  } catch {
    // No WebGL: the page is fully usable without the decoration.
    return () => {}
  }

  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio))
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%;'
  canvas.setAttribute('aria-hidden', 'true')
  container.appendChild(canvas)

  const instance = factory({ renderer, reducedMotion })

  const pointer = { x: 0, y: 0 }
  const frame: FrameState = { time: reducedMotion ? STILL_TIME : 0, delta: 0, pointer, scroll: 0 }

  let width = 0
  let height = 0
  let inView = false
  let pageVisible = document.visibilityState === 'visible'
  let raf = 0
  let last = 0
  let readyFired = false

  const readScroll = () => {
    const rect = container.getBoundingClientRect()
    frame.scroll = rect.height > 0 ? Math.min(Math.max(-rect.top / rect.height, 0), 1) : 0
  }

  const render = () => {
    instance.update(frame)
    renderer.render(instance.scene, instance.camera)
    if (!readyFired) {
      readyFired = true
      requestAnimationFrame(() => onReady?.())
    }
  }

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const delta = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60
    last = now
    frame.delta = delta
    frame.time += delta
    readScroll()
    render()
  }

  const start = () => {
    if (reducedMotion || raf || !inView || !pageVisible || !width) return
    last = 0
    raf = requestAnimationFrame(tick)
  }

  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }

  const resize = () => {
    const rect = container.getBoundingClientRect()
    width = Math.max(1, Math.round(rect.width))
    height = Math.max(1, Math.round(rect.height))
    renderer.setSize(width, height, false)
    instance.resize(width, height)
    // A paused or still scene still has to redraw at the new size.
    if (!raf) {
      readScroll()
      render()
    }
    start()
  }

  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container)

  const intersection = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    if (inView) start()
    else stop()
  })
  intersection.observe(container)

  const onVisibility = () => {
    pageVisible = document.visibilityState === 'visible'
    if (pageVisible) start()
    else stop()
  }
  document.addEventListener('visibilitychange', onVisibility)

  // Pointer parallax only for real mice/trackpads: touch has no hover position.
  const finePointer = !reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    pointer.y = -((event.clientY / window.innerHeight) * 2 - 1)
  }
  if (finePointer) window.addEventListener('pointermove', onPointerMove, { passive: true })

  return () => {
    stop()
    resizeObserver.disconnect()
    intersection.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pointermove', onPointerMove)
    instance.dispose?.()
    disposeObject(instance.scene)
    renderer.dispose()
    canvas.remove()
  }
}

/** Frees geometries, materials and textures held by an object tree. */
export function disposeObject(root: Object3D) {
  root.traverse((object) => {
    if (!(object instanceof Mesh) && !('isPoints' in object)) return
    const mesh = object as Mesh
    mesh.geometry?.dispose()
    const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) value.dispose()
      }
      material.dispose()
    }
  })
}

/** Frame-rate independent smoothing factor for lerping toward a target. */
export function damp(speed: number, delta: number) {
  return 1 - Math.exp(-speed * delta)
}

export const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

/** Overshooting ease used for the "pop in" of each object. */
export function easeOutBack(t: number) {
  const c1 = 1.5
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}
