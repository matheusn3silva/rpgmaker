import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { buildDie, faceUpRotation } from '@/components/table/dice3d/dice-geometry'
import { DICE3D_FACES, type Dice3DKind } from '@/domain/dice-3d'

const KINDS = Object.keys(DICE3D_FACES) as Dice3DKind[]

describe('sólidos dos dados 3D', () => {
  it.each(KINDS)('o %s tem o número certo de faces, todas viradas para fora', (kind) => {
    const model = buildDie(kind)
    expect(model.faces).toHaveLength(DICE3D_FACES[kind])
    for (const face of model.faces) {
      expect(face.normal.dot(face.center)).toBeGreaterThan(0)
      expect(Math.abs(face.up.dot(face.normal))).toBeLessThan(1e-6)
      expect(face.up.length()).toBeCloseTo(1)
    }
    expect(model.cols * model.rows).toBeGreaterThanOrEqual(model.faces.length)
  })

  it.each(KINDS)('o %s tem as coordenadas do atlas dentro da imagem', (kind) => {
    const uv = buildDie(kind).geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) {
      expect(uv.getX(i)).toBeGreaterThanOrEqual(0)
      expect(uv.getX(i)).toBeLessThanOrEqual(1)
      expect(uv.getY(i)).toBeGreaterThanOrEqual(0)
      expect(uv.getY(i)).toBeLessThanOrEqual(1)
    }
  })

  it.each(KINDS)('o %s para com cada face virada para a câmera e o número em pé', (kind) => {
    const model = buildDie(kind)
    model.faces.forEach((face, i) => {
      const q = faceUpRotation(model, i)
      const normal = face.normal.clone().applyQuaternion(q)
      const up = face.up.clone().applyQuaternion(q)
      expect(normal.distanceTo(new Vector3(0, 0, 1))).toBeLessThan(1e-6)
      expect(up.distanceTo(new Vector3(0, 1, 0))).toBeLessThan(1e-6)
    })
  })

  it('a inclinação gira só em volta da câmera', () => {
    const model = buildDie('d20')
    const normal = model.faces[7]!.normal.clone().applyQuaternion(faceUpRotation(model, 7, 0.3))
    expect(normal.distanceTo(new Vector3(0, 0, 1))).toBeLessThan(1e-6)
  })

  it('face que não existe dá erro', () => {
    expect(() => faceUpRotation(buildDie('d6'), 6)).toThrow()
  })
})
