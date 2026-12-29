import { describe, it, expect } from 'vitest'
import { coordinates, kind, project, torsion, ids, pairs, wrap } from '../src/geometry'
describe('ethane', () => {
  it('has two CH3 groups with a single axis', () => {
    expect(ids.length).toBe(8)
    expect(new Set(ids).size).toBe(8)
    expect(pairs.length).toBe(7)
    for (const id of ids)
      expect(pairs.filter((pair) => pair.includes(id))).toHaveLength(id[0] === 'C' ? 4 : 1)
  })
  it('preserves rigid groups at every integer angle', () => {
    const dist = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]))
    const p = coordinates(0)
    for (let i = 0; i <= 360; i++) {
      const q = coordinates(i)
      for (const a of ids)
        for (const b of ids)
          if (p[a][2] * p[b][2] > 0 || a[0] === 'C' || b[0] === 'C')
            expect(dist(q[a], q[b])).toBeCloseTo(dist(p[a], p[b]), 9)
    }
  })
  it('distinguishes the signed reading from the control', () => {
    for (let i = 0; i <= 360; i++) expect(torsion(coordinates(i))).toBeCloseTo(i <= 180 ? i : i - 360, 9)
    expect(wrap(-5)).toBe(355)
  })
  it('uses the same identity from both ends', () => {
    const p = coordinates(61),
      a = project(p),
      b = project(p, true)
    for (const id of Object.keys(a)) {
      expect(a[id].front).not.toBe(b[id].front)
      expect(Math.cos(((a[id].a + b[id].a) * Math.PI) / 180)).toBeCloseTo(1, 9)
    }
  })
  it('does not mark approximate values as exact', () => {
    for (let i = 0; i <= 360; i++)
      expect(kind(i)).toBe(i % 120 === 0 ? '重叠式' : i % 60 === 0 ? '交叉式' : '中间构象')
    expect(kind(59.99)).toBe('中间构象')
  })
})
