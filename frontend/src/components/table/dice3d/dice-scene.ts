/**
 * Cena dos dados 3D (three.js + WebGL), carregada só quando a primeira rolagem chega.
 * Os dados entram por baixo da tela, quicam, giram cada vez mais devagar e param com a
 * face sorteada (pelo servidor) virada para quem olha. Depois de parar, a cena não
 * redesenha mais (não gasta bateria enquanto o resultado fica na tela).
 */
import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import {
  bounceHeight,
  DICE3D_LABELS,
  DICE3D_STAGGER_MS,
  DICE3D_THROW_MS,
  dice3DBounds,
  dice3DLayout,
  easeOutCubic,
  underlined,
  type Dice3DKind,
  type Die3D,
} from '@/domain/dice-3d'
import { buildDie, faceUpRotation, type DieModel } from './dice-geometry'

export interface DiceScene {
  /** Joga os dados (troca os que estavam na tela). */
  roll(dice: Die3D[]): void
  /** Tira os dados da tela. */
  clear(): void
  /** A tela mudou de tamanho. */
  resize(): void
  dispose(): void
}

type Tone = 'normal' | 'dropped'
/** Cores do dado: azul com o número claro; o que não conta (vantagem), cinza. */
const TONES: Record<Tone, { body: string; ink: string; edge: number }> = {
  normal: { body: '#2563eb', ink: '#f5f8ff', edge: 0x1a3f9e },
  dropped: { body: '#4b5768', ink: '#d5dce6', edge: 0x2c3442 },
}

const FOV = 35
/** O meio dos dados fica um pouco acima do meio da tela (o cartão do resultado vai embaixo). */
const LIFT = 0.16

interface Rolling {
  group: Group
  from: Vector3
  to: Vector3
  final: Quaternion
  axis: Vector3
  spin: number
  delay: number
}

export function createDiceScene(canvas: HTMLCanvasElement): DiceScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace
  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200)
  scene.add(new AmbientLight(0xffffff, 1.4))
  const key = new DirectionalLight(0xffffff, 2.4)
  key.position.set(3, 5, 10)
  const fill = new DirectionalLight(0xffffff, 0.7)
  fill.position.set(-5, -3, 6)
  scene.add(key, fill)

  const models = new Map<Dice3DKind, DieModel>()
  const edges = new Map<Dice3DKind, EdgesGeometry>()
  const materials = new Map<string, { mesh: MeshStandardMaterial; line: LineBasicMaterial }>()
  let rolling: Rolling[] = []
  let started = 0
  let frame = 0
  let count = 0

  const modelOf = (kind: Dice3DKind) => {
    let model = models.get(kind)
    if (!model) models.set(kind, (model = buildDie(kind)))
    return model
  }

  function materialOf(kind: Dice3DKind, tone: Tone) {
    const id = `${kind}:${tone}`
    let material = materials.get(id)
    if (!material) {
      const texture = atlas(kind, modelOf(kind), tone)
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy()
      material = {
        mesh: new MeshStandardMaterial({ map: texture, roughness: 0.42, metalness: 0.08, flatShading: true }),
        line: new LineBasicMaterial({ color: TONES[tone].edge }),
      }
      materials.set(id, material)
    }
    return material
  }

  function size() {
    const parent = canvas.parentElement
    return { width: parent?.clientWidth || canvas.clientWidth || 1, height: parent?.clientHeight || canvas.clientHeight || 1 }
  }

  /** Câmera de cima, longe o bastante para os dados parados caberem com folga. */
  function frameCamera() {
    const { width, height } = size()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    const tan = Math.tan(((FOV / 2) * Math.PI) / 180)
    const bounds = dice3DBounds(Math.max(count, 1))
    const distance = Math.max(15, bounds.height / 0.5 / (2 * tan), bounds.width / 0.82 / (2 * tan * camera.aspect))
    const lift = distance * tan * LIFT
    camera.position.set(0, -lift, distance)
    camera.lookAt(0, -lift, 0)
    camera.updateProjectionMatrix()
  }

  function render() {
    renderer.render(scene, camera)
  }

  function step(now: number) {
    let busy = false
    for (const die of rolling) {
      const t = Math.min(Math.max((now - started - die.delay) / DICE3D_THROW_MS, 0), 1)
      const e = easeOutCubic(t)
      die.group.position.set(
        die.from.x + (die.to.x - die.from.x) * e,
        die.from.y + (die.to.y - die.from.y) * e,
        bounceHeight(t) * 1.4,
      )
      const spin = new Quaternion().setFromAxisAngle(die.axis, die.spin * (1 - e))
      die.group.quaternion.copy(die.final).multiply(spin)
      if (t < 1) busy = true
    }
    render()
    frame = busy ? requestAnimationFrame(step) : 0
  }

  function removeDice() {
    for (const die of rolling) scene.remove(die.group)
    rolling = []
  }

  return {
    roll(dice) {
      cancelAnimationFrame(frame)
      removeDice()
      count = dice.length
      frameCamera()
      if (!dice.length) return render()
      const spots = dice3DLayout(dice.length)
      const tan = Math.tan(((FOV / 2) * Math.PI) / 180)
      const below = camera.position.y - camera.position.z * tan - 2
      const side = Math.random() < 0.5 ? -1 : 1
      rolling = dice.map((d, i) => {
        const model = modelOf(d.kind)
        const material = materialOf(d.kind, d.dropped ? 'dropped' : 'normal')
        const group = new Group()
        group.add(new Mesh(model.geometry, material.mesh))
        let edge = edges.get(d.kind)
        if (!edge) edges.set(d.kind, (edge = new EdgesGeometry(model.geometry, 12)))
        group.add(new LineSegments(edge, material.line))
        scene.add(group)
        const to = new Vector3(spots[i]!.x, spots[i]!.y, 0)
        const from = new Vector3(to.x * 0.4 + side * (2 + Math.random() * 3), below - Math.random() * 2, 0)
        return {
          group,
          from,
          to,
          final: faceUpRotation(model, d.face, (Math.random() - 0.5) * 0.6),
          axis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
          spin: Math.PI * (4 + Math.random() * 3),
          delay: i * DICE3D_STAGGER_MS,
        }
      })
      started = performance.now()
      frame = requestAnimationFrame(step)
    },
    clear() {
      cancelAnimationFrame(frame)
      frame = 0
      removeDice()
      render()
    },
    resize() {
      frameCamera()
      if (!frame) render()
    },
    dispose() {
      cancelAnimationFrame(frame)
      removeDice()
      for (const m of models.values()) m.geometry.dispose()
      for (const e of edges.values()) e.dispose()
      for (const m of materials.values()) {
        m.mesh.map?.dispose()
        m.mesh.dispose()
        m.line.dispose()
      }
      renderer.dispose()
    },
  }
}

/** Imagem com os números do dado (um quadrado por face, na ordem de `DICE3D_LABELS`). */
function atlas(kind: Dice3DKind, model: DieModel, tone: Tone): CanvasTexture {
  const cell = 128
  const canvas = document.createElement('canvas')
  canvas.width = model.cols * cell
  canvas.height = model.rows * cell
  const ctx = canvas.getContext('2d')!
  const { body, ink } = TONES[tone]
  ctx.fillStyle = body
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  DICE3D_LABELS[kind].forEach((label, i) => {
    const x = (i % model.cols) * cell + cell / 2
    const y = Math.floor(i / model.cols) * cell + cell / 2
    const font = Math.round(model.font * cell * (label.length >= 2 ? 0.8 : 1))
    ctx.font = `700 ${font}px "Source Sans 3", ui-sans-serif, system-ui, sans-serif`
    ctx.fillText(label, x, y + font * 0.04)
    if (underlined(kind, label)) {
      const w = ctx.measureText(label).width
      ctx.fillRect(x - w / 2, y + font * 0.42, w, Math.max(2, font * 0.08))
    }
  })
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
