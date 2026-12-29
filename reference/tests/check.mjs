import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = (name) => JSON.parse(readFileSync('../inputs/' + name + '.json', 'utf8'))
const { atoms } = read('molecule'),
  { pairs, lengths } = read('bonds')
const { relativeTolerance } = read('conformations')
const deg = 180 / Math.PI
const az = (x, y) => 90 - Math.atan2(y, x) * deg
const diff = (a, b) => Math.abs(((a - b + 1080 + 180) % 360) - 180)
assert.equal(atoms.length, 8)
assert.equal(pairs.length, 7)
const initial = Object.fromEntries(atoms.map(({ id, xyz }) => [id, xyz]))
function measure(xyz) {
  let drift = 0
  for (const [a, b] of pairs) {
    const length = Math.hypot(...xyz[a].map((v, i) => v - xyz[b][i]))
    drift = Math.max(drift, Math.abs(length / lengths[a[0] + b[0]] - 1))
  }
  return drift
}
assert(measure(initial) <= relativeTolerance)
console.log('Input verified: 8 atoms, 7 bonds')
export function audit(samples) {
  let maxRelativeError = 0,
    maxAngleErrorDeg = 0,
    closure = 0,
    checks = 0
  const csv = ['angle,id,x,y,z']
  assert.equal(samples.length, 37)
  for (const [i, { angle, xyz, front, back, phase, torsion }] of samples.entries()) {
    assert.equal(angle, i * 10)
    assert.equal(phase, angle % 120 === 0 ? '重叠式' : angle % 60 === 0 ? '交叉式' : '中间构象')
    assert.equal(torsion, angle > 180 ? angle - 360 : angle)
    maxRelativeError = Math.max(maxRelativeError, measure(xyz))
    for (const {
      id,
      xyz: [x, y, z],
    } of atoms) {
      const [u, v, w] = xyz[id]
      csv.push([angle, id, u, v, w].join(','))
      assert.equal(w, z)
      if (angle === 360) closure = Math.max(closure, Math.hypot(u - x, v - y, w - z))
      if (z > 0 || id[0] === 'C') assert.deepEqual(xyz[id], initial[id])
      if (id[0] === 'C') continue
      const expected = az(x, y) + (z < 0 ? angle : 0)
      maxAngleErrorDeg = Math.max(maxAngleErrorDeg, diff(az(u, v), expected))
      for (const [map, sign] of [
        [front, 1],
        [back, -1],
      ]) {
        const [sx, sy] = map[id]
        assert(Math.abs(Math.hypot(sx, sy) - (sign * z > 0 ? 79 : 118)) < 0.001)
        maxAngleErrorDeg = Math.max(maxAngleErrorDeg, diff(az(sx, -sy), sign * expected))
        checks++
      }
    }
  }
  assert(maxRelativeError <= relativeTolerance && maxAngleErrorDeg <= 0.1 && closure <= 1e-6)
  const result = {
    positions: samples.length,
    projectedMarkers: checks,
    maxRelativeError,
    maxAngleErrorDeg,
    closure,
  }
  console.log('Geometry PASS', JSON.stringify(result))
  writeFileSync('../evidence/coordinates.csv', csv.join('\n') + '\n')
  writeFileSync('../evidence/geometry-report.json', JSON.stringify(result, null, 2) + '\n')
}
