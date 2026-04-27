export type PosePoint = {
  x: number
  y: number
  z?: number
  visibility?: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function vectorBetween(a: PosePoint, b: PosePoint) {
  return {
    x: b.x - a.x,
    y: b.y - a.y,
    z: (b.z ?? 0) - (a.z ?? 0),
  }
}

function magnitude(v: { x: number; y: number; z: number }) {
  return Math.hypot(v.x, v.y, v.z)
}

export function angleAtPoint(a: PosePoint, b: PosePoint, c: PosePoint) {
  const ab = vectorBetween(b, a)
  const cb = vectorBetween(b, c)
  const dot = ab.x * cb.x + ab.y * cb.y + ab.z * cb.z
  const denom = magnitude(ab) * magnitude(cb)

  if (!denom) return 180

  const cosine = clamp(dot / denom, -1, 1)
  return (Math.acos(cosine) * 180) / Math.PI
}

export function midpoint(a: PosePoint, b: PosePoint): PosePoint {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: ((a.z ?? 0) + (b.z ?? 0)) / 2,
    visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1),
  }
}

export function torsoLeanAngleDegrees(shoulderMid: PosePoint, hipMid: PosePoint) {
  const dx = hipMid.x - shoulderMid.x
  const dy = hipMid.y - shoulderMid.y
  return Math.abs((Math.atan2(dx, -dy) * 180) / Math.PI)
}

export function average(values: number[]) {
  if (!values.length) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export function round(value: number, digits = 1) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}
