import spec from '../../inputs/molecule.json'
import links from '../../inputs/bonds.json'
import cases from '../../inputs/conformations.json'
export const ids = spec.atoms.map((a) => a.id)
export const pairs = links.pairs
export const start = cases.start
export const rad = Math.PI / 180
export type Points = Record<string, number[]>
export function coordinates(angle: number): Points {
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad)
  return Object.fromEntries(
    spec.atoms.map(({ id, xyz: [x, y, z] }) => [
      id,
      z < 0 && id !== 'C2' ? [c * x + s * y, c * y - s * x, z] : [x, y, z],
    ]),
  )
}
export const wrap = (a: number) => ((a % 360) + 360) % 360
export function project(p: Points, reverse = false) {
  // +Y is up. The back view reverses the image's horizontal basis.
  const sign = reverse ? -1 : 1
  return Object.fromEntries(
    ids
      .filter((id) => id.startsWith('H'))
      .map((id) => {
        const [x, y, z] = p[id],
          front = z * sign > 0
        const a = wrap(Math.atan2(sign * x, y) / rad)
        return [id, { a, front }]
      }),
  ) as Record<string, { a: number; front: boolean }>
}
export function torsion(p: Points) {
  const angle = (id: string) => Math.atan2(p[id][0], p[id][1]) / rad
  const a = wrap(angle('H4') - angle('H1'))
  return a > 180 ? a - 360 : a
}
export function kind(a: number) {
  const rounded = Math.round(a)
  if (Math.abs(a - rounded) > 1e-7) return '中间构象'
  return cases.eclipsed.includes(rounded)
    ? '重叠式'
    : cases.staggered.includes(rounded)
      ? '交叉式'
      : '中间构象'
}
