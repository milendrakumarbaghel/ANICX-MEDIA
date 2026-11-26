import {
  CanvasTexture,
  CapsuleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { clamp01, damp, easeOutBack, mountScene, type MountOptions, type SceneFactory } from './runtime'

/**
 * Homepage hero: a small "studio still life" in the brand palette.
 *
 * A pearl sphere with an orbiting gold ring, a gold "play" prism, an ink
 * rounded cube and a few satellites float in place. The rig leans toward the
 * pointer, the pieces drift apart as the hero scrolls away, and each one pops
 * in with a small overshoot on load. Lit by a procedural room environment, so
 * no texture or model files are downloaded.
 */

const PALETTE = {
  gold: '#c9a35c',
  pearl: '#f1e9dc',
  ink: '#1b1b1b',
}

interface Floater {
  object: Object3D
  base: Vector3
  /** Float amplitude (world units) and speed. */
  amp: number
  speed: number
  phase: number
  /** Radians per second around each axis. */
  spin: Vector3
  /** How far it moves out from the centre as the hero scrolls away. */
  spread: number
  /** Seconds before it pops in. */
  delay: number
}

interface FloatOptions {
  amp?: number
  speed?: number
  spread?: number
  spin?: [number, number, number]
}

function softShadowTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(22,22,22,0.55)')
  gradient.addColorStop(0.45, 'rgba(22,22,22,0.18)')
  gradient.addColorStop(1, 'rgba(22,22,22,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

const createHeroScene: SceneFactory = ({ renderer, reducedMotion }) => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.1, 50)
  camera.position.set(0, 0, 10)

  // Reflections come from a procedural room: cheap, and no network request.
  const pmrem = new PMREMGenerator(renderer)
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.035)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.9
  pmrem.dispose()

  const key = new DirectionalLight('#ffffff', 1.6)
  key.position.set(3, 5, 6)
  const rim = new DirectionalLight('#ffe2a8', 0.9)
  rim.position.set(-5, -1, -4)
  scene.add(key, rim)

  const gold = new MeshPhysicalMaterial({
    color: PALETTE.gold,
    metalness: 1,
    roughness: 0.26,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
  })
  const pearl = new MeshPhysicalMaterial({
    color: PALETTE.pearl,
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    sheen: 0.5,
    sheenColor: '#ffffff',
  })
  const ink = new MeshPhysicalMaterial({
    color: PALETTE.ink,
    roughness: 0.32,
    metalness: 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.22,
  })

  const rig = new Group()
  scene.add(rig)

  const floaters: Floater[] = []
  const float = <T extends Object3D>(object: T, position: [number, number, number], options: FloatOptions = {}): T => {
    rig.add(object)
    floaters.push({
      object,
      base: new Vector3(...position),
      amp: options.amp ?? 0.12,
      speed: options.speed ?? 0.8,
      phase: floaters.length * 1.7,
      spin: new Vector3(...(options.spin ?? [0.1, 0.2, 0])),
      spread: options.spread ?? 0.6,
      delay: 0.15 + floaters.length * 0.09,
    })
    return object
  }
  const mesh = (geometry: BufferGeometry, material: Material, rotation: [number, number, number] = [0, 0, 0]) => {
    const m = new Mesh(geometry, material)
    m.rotation.set(...rotation)
    return m
  }

  // Hero piece: pearl planet with a tilted gold orbit and a satellite riding it.
  float(mesh(new SphereGeometry(1.05, 64, 48), pearl), [0, 0, 0], { amp: 0.06, spread: 0, spin: [0, 0.12, 0] })

  const orbit = new Group()
  orbit.rotation.set(1.18, 0.32, 0)
  const satellite = mesh(new SphereGeometry(0.14, 32, 24), gold)
  orbit.add(mesh(new TorusGeometry(1.72, 0.04, 24, 200), gold), satellite)
  float(orbit, [0, 0, 0], { amp: 0.06, spread: 0, spin: [0, 0, 0] })

  // "Play" prism: a three-sided cylinder baked to face the camera, tip pointing right.
  const prismGeometry = new CylinderGeometry(0.46, 0.46, 0.24, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2)
  const prism = float(mesh(prismGeometry, gold), [2.05, 1.25, 0.1], { amp: 0.16, spin: [0, 0, 0] })

  float(mesh(new RoundedBoxGeometry(0.78, 0.78, 0.78, 5, 0.16), ink, [0.5, 0.6, 0.1]), [-2.05, 1.05, -0.4], {
    spin: [0.18, 0.26, 0],
  })
  float(mesh(new CapsuleGeometry(0.2, 0.72, 10, 28), pearl, [0, 0, 0.95]), [1.85, -1.2, 0.55], { spin: [0, 0.3, 0.12] })
  float(mesh(new TorusGeometry(0.3, 0.11, 24, 64), ink, [0.9, 0.3, 0]), [-1.7, -1.25, 0.6], { spin: [0.35, 0.2, 0] })
  float(mesh(new SphereGeometry(0.09, 24, 16), gold), [-0.75, 1.75, 0.9], { amp: 0.2, speed: 1.2, spread: 1 })
  float(mesh(new SphereGeometry(0.12, 24, 16), ink), [0.9, -1.85, -0.5], { amp: 0.18, speed: 1, spread: 1 })
  float(mesh(new SphereGeometry(0.075, 24, 16), gold), [2.75, -0.05, -1], { amp: 0.22, speed: 1.3, spread: 1 })

  const shadowMaterial = new MeshBasicMaterial({ map: softShadowTexture(), transparent: true, depthWrite: false, opacity: 0.5 })
  const shadow = new Mesh(new PlaneGeometry(1, 1), shadowMaterial)
  shadow.position.set(0, -2.05, -0.6)
  shadow.scale.set(5.2, 0.7, 1)
  scene.add(shadow)

  // Bounding box of the composition (with float and pop overshoot), in world units.
  const COMPOSITION = { width: 6.6, height: 4.6 }
  const viewHeight = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)

  return {
    scene,
    camera,
    resize(width, height) {
      camera.aspect = width / height
      // Zoom so the whole composition fits the frame, whatever its shape.
      camera.zoom = Math.min(viewHeight / COMPOSITION.height, (viewHeight * camera.aspect) / COMPOSITION.width)
      camera.updateProjectionMatrix()
    },
    update({ time, delta, pointer, scroll }) {
      const ease = reducedMotion ? 1 : damp(3.5, delta)

      rig.rotation.y += (pointer.x * 0.32 + scroll * 0.5 - rig.rotation.y) * ease
      rig.rotation.x += (-pointer.y * 0.16 + scroll * 0.15 - rig.rotation.x) * ease
      rig.position.y = scroll * 1.1

      for (const item of floaters) {
        const pop = reducedMotion ? 1 : easeOutBack(clamp01((time - item.delay) / 1.1))
        item.object.scale.setScalar(Math.max(pop, 0.0001))
        const spread = 1 + scroll * item.spread
        item.object.position.set(
          item.base.x * spread,
          item.base.y * spread + Math.sin(time * item.speed + item.phase) * item.amp,
          item.base.z,
        )
        item.object.rotation.x += item.spin.x * delta
        item.object.rotation.y += item.spin.y * delta
        item.object.rotation.z += item.spin.z * delta
      }

      // A gentle rock keeps the prism lively without turning the play shape away.
      prism.rotation.y = Math.sin(time * 0.7) * 0.35

      const angle = time * 0.55
      satellite.position.set(Math.cos(angle) * 1.72, Math.sin(angle) * 1.72, 0)

      shadowMaterial.opacity = 0.5 * (1 - clamp01(scroll * 1.6))
    },
    dispose() {
      envTarget.dispose()
    },
  }
}

export function mount(container: HTMLElement, options: MountOptions) {
  return mountScene(container, createHeroScene, options)
}
