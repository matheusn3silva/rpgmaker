/**
 * Sólidos dos dados 3D (three.js, sem tela): d4, d6, d8, d10, d12 e d20, cada face com
 * o seu número. As faces saem do próprio sólido (triângulos agrupados pela direção), e
 * cada uma ganha um quadrado na imagem dos números (o "atlas"): o número fica no centro
 * da face, em pé na direção `up` dela.
 *
 * `faceUpRotation` gira o dado para a face sorteada ficar virada para a câmera (+Z), com o
 * número em pé (+Y): é assim que o dado para mostrando o resultado do servidor.
 */
import {
  BoxGeometry,
  BufferGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  OctahedronGeometry,
  Quaternion,
  TetrahedronGeometry,
  Vector3,
} from 'three'
import { DICE3D_FACES, type Dice3DKind } from '@/domain/dice-3d'

/** Uma face do dado: a direção para fora, o "para cima" do número e o centro. */
export interface DieFace3D {
  normal: Vector3
  up: Vector3
  center: Vector3
}

export interface DieModel {
  geometry: BufferGeometry
  /** Faces na ordem dos números (`faces[i]` mostra `DICE3D_LABELS[kind][i]`). */
  faces: DieFace3D[]
  /** Grade do atlas: a face `i` fica na coluna `i % cols`, linha `floor(i / cols)`. */
  cols: number
  rows: number
  /** Tamanho do número em relação ao quadrado da face no atlas. */
  font: number
}

type Shape = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20'
const SHAPE_OF: Record<Dice3DKind, Shape> = { d4: 'd4', d6: 'd6', d8: 'd8', d10: 'd10', d10t: 'd10', d10u: 'd10', d12: 'd12', d20: 'd20' }

/** Tamanho do número em cada sólido (as faces de triângulo têm menos espaço no meio). */
const FONT: Record<Shape, number> = { d4: 0.3, d6: 0.44, d8: 0.3, d10: 0.28, d12: 0.38, d20: 0.3 }

/** Triângulos do sólido (x, y, z de 3 em 3 pontos), todos com raio parecido (≈ 1). */
function triangles(shape: Shape): number[] {
  const flat = (g: BufferGeometry) => Array.from((g.index ? g.toNonIndexed() : g).getAttribute('position').array)
  switch (shape) {
    case 'd4':
      return flat(new TetrahedronGeometry(1.25))
    case 'd6':
      return flat(new BoxGeometry(1.3, 1.3, 1.3))
    case 'd8':
      return flat(new OctahedronGeometry(1.1))
    case 'd12':
      return flat(new DodecahedronGeometry(1.05))
    case 'd20':
      return flat(new IcosahedronGeometry(1.1))
    case 'd10':
      return trapezohedron()
  }
}

/**
 * d10: trapezoedro pentagonal (10 faces em pipa). Os anéis ficam em ±a e os polos em ±h, com
 * h = a·(1 + cos 36°)/(1 − cos 36°) para as pipas serem planas.
 */
function trapezohedron(): number[] {
  const cos36 = Math.cos(Math.PI / 5)
  const a = 0.11
  const h = (a * (1 + cos36)) / (1 - cos36)
  const scale = 1.05 / h
  const top = new Vector3(0, 0, h * scale)
  const bottom = new Vector3(0, 0, -h * scale)
  const upper = Array.from({ length: 5 }, (_, k) => new Vector3(Math.cos((2 * Math.PI * k) / 5) * scale, Math.sin((2 * Math.PI * k) / 5) * scale, a * scale))
  const lower = Array.from(
    { length: 5 },
    (_, k) => new Vector3(Math.cos((2 * Math.PI * k) / 5 + Math.PI / 5) * scale, Math.sin((2 * Math.PI * k) / 5 + Math.PI / 5) * scale, -a * scale),
  )
  const out: number[] = []
  const tri = (p: Vector3, q: Vector3, r: Vector3) => out.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z)
  for (let k = 0; k < 5; k++) {
    const u0 = upper[k]!
    const u1 = upper[(k + 1) % 5]!
    const l0 = lower[k]!
    const lPrev = lower[(k + 4) % 5]!
    // Pipa de cima: polo, anel de cima, anel de baixo, anel de cima
    tri(top, u0, l0)
    tri(top, l0, u1)
    // Pipa de baixo: polo, anel de baixo, anel de cima, anel de baixo
    tri(bottom, l0, u0)
    tri(bottom, u0, lPrev)
  }
  return out
}

const key = (v: Vector3) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`

/** Monta o dado: faces agrupadas, viradas para fora, com o pedaço do atlas de cada uma. */
export function buildDie(kind: Dice3DKind): DieModel {
  const shape = SHAPE_OF[kind]
  const raw = triangles(shape)
  const tris: [Vector3, Vector3, Vector3][] = []
  for (let i = 0; i < raw.length; i += 9) {
    let a = new Vector3(raw[i], raw[i + 1], raw[i + 2])
    const b = new Vector3(raw[i + 3], raw[i + 4], raw[i + 5])
    let c = new Vector3(raw[i + 6], raw[i + 7], raw[i + 8])
    const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a))
    // Sólido centrado na origem: a face tem que olhar para fora
    if (normal.dot(new Vector3().add(a).add(b).add(c)) < 0) [a, c] = [c, a]
    tris.push([a, b, c])
  }

  // Triângulos com a mesma direção formam uma face (o pentágono do d12 são 3 triângulos)
  const faceGroups: { normal: Vector3; tris: [Vector3, Vector3, Vector3][] }[] = []
  for (const t of tris) {
    const normal = new Vector3().subVectors(t[1], t[0]).cross(new Vector3().subVectors(t[2], t[0])).normalize()
    const group = faceGroups.find((g) => g.normal.dot(normal) > 0.9999)
    if (group) group.tris.push(t)
    else faceGroups.push({ normal, tris: [t] })
  }
  if (faceGroups.length !== DICE3D_FACES[kind]) throw new Error(`O ${kind} saiu com ${faceGroups.length} faces`)

  const count = faceGroups.length
  const cols = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)

  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const faces: DieFace3D[] = []

  faceGroups.forEach((group, index) => {
    const unique = new Map<string, Vector3>()
    for (const t of group.tris) for (const v of t) unique.set(key(v), v)
    const points = [...unique.values()]
    const center = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length)
    const up = faceUp(shape, points, center, group.normal)
    const right = new Vector3().crossVectors(up, group.normal).normalize()
    const radius = Math.max(...points.map((p) => p.distanceTo(center)))
    faces.push({ normal: group.normal.clone(), up, center })

    // Quadrado da face no atlas (o canvas vira a textura com o y para cima)
    const col = index % cols
    const row = Math.floor(index / cols)
    const cu = (col + 0.5) / cols
    const cv = 1 - (row + 0.5) / rows
    for (const t of group.tris) {
      for (const v of t) {
        const d = new Vector3().subVectors(v, center)
        positions.push(v.x, v.y, v.z)
        normals.push(group.normal.x, group.normal.y, group.normal.z)
        uvs.push(cu + (d.dot(right) / radius) * (0.5 / cols) * 0.96, cv + (d.dot(up) / radius) * (0.5 / rows) * 0.96)
      }
    }
  })

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  return { geometry, faces, cols, rows, font: FONT[shape] }
}

/**
 * Para onde o número fica em pé: no d6, para o meio de uma aresta; nas pipas do d10, para o
 * polo (o canto mais longe do centro); nos triângulos e pentágonos, para um dos cantos.
 */
function faceUp(shape: Shape, points: Vector3[], center: Vector3, normal: Vector3): Vector3 {
  let target: Vector3
  if (shape === 'd6') {
    // Meio da aresta mais "para cima" (y; nas faces de cima e de baixo, z)
    const sorted = [...points].sort((p, q) => q.y - p.y || q.z - p.z)
    target = new Vector3().addVectors(sorted[0]!, sorted[1]!).multiplyScalar(0.5)
  } else {
    target = points.reduce((far, p) => (p.distanceTo(center) > far.distanceTo(center) + 1e-6 ? p : far), points[0]!)
  }
  const up = new Vector3().subVectors(target, center)
  // Só a parte no plano da face
  up.sub(normal.clone().multiplyScalar(up.dot(normal)))
  return up.normalize()
}

/**
 * Rotação que deixa a face `face` virada para a câmera (+Z), com o número em pé (+Y);
 * `tilt` gira em volta da câmera (o número fica levemente inclinado, como na mesa).
 */
export function faceUpRotation(model: DieModel, face: number, tilt = 0): Quaternion {
  const f = model.faces[face]
  if (!f) throw new Error(`Face ${face} não existe`)
  const right = new Vector3().crossVectors(f.up, f.normal).normalize()
  const basis = new Matrix4().makeBasis(right, f.up, f.normal)
  const toCamera = new Quaternion().setFromRotationMatrix(basis.transpose())
  return new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), tilt).multiply(toCamera)
}
