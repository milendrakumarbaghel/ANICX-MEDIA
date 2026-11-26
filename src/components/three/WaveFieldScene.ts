import { BufferAttribute, BufferGeometry, Color, PerspectiveCamera, Points, Scene, ShaderMaterial } from 'three'
import { damp, mountScene, type MountOptions, type SceneFactory } from './runtime'

/**
 * Field of gold dots rolling like a slow sea, for dark panels (the closing
 * contact call to action). Every dot is moved on the GPU in the vertex shader,
 * so the CPU cost per frame is a couple of uniform updates.
 */

const COLS = 150
const ROWS = 64
const GAP = 0.3

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float wave =
      sin(p.x * 0.26 + uTime * 0.55) * 0.55 +
      cos(p.z * 0.34 + uTime * 0.42) * 0.42 +
      sin((p.x + p.z) * 0.11 + uTime * 0.27) * 0.6;
    p.y += wave;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (9.0 / -mv.z);

    float depthFade = smoothstep(30.0, 7.0, -mv.z);
    float crest = smoothstep(-1.3, 1.4, wave);
    vAlpha = depthFade * (0.25 + 0.75 * crest);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.12, d) * vAlpha * uOpacity;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`

const createWaveField: SceneFactory = ({ renderer }) => {
  const scene = new Scene()
  const camera = new PerspectiveCamera(48, 1, 0.1, 60)
  camera.position.set(0, 3.6, 11)
  camera.lookAt(0, 0, -3)

  const positions = new Float32Array(COLS * ROWS * 3)
  let i = 0
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      positions[i++] = (col - COLS / 2) * GAP
      positions[i++] = 0
      positions[i++] = -row * GAP + 6
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uSize: { value: 3.2 },
      uColor: { value: new Color('#c9a35c') },
      uOpacity: { value: 0.85 },
    },
  })

  const field = new Points(geometry, material)
  scene.add(field)

  return {
    scene,
    camera,
    resize(width, height) {
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      material.uniforms.uPixelRatio.value = renderer.getPixelRatio()
    },
    update({ time, delta, pointer }) {
      material.uniforms.uTime.value = time
      const ease = damp(2, delta || 1)
      camera.position.x += (pointer.x * 1.4 - camera.position.x) * ease
      camera.position.y += (3.6 + pointer.y * 0.6 - camera.position.y) * ease
      camera.lookAt(0, 0, -3)
    },
  }
}

export function mount(container: HTMLElement, options: MountOptions) {
  return mountScene(container, createWaveField, { ...options, maxPixelRatio: 1.5 })
}
