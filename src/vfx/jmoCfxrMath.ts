import type {
  UnityGradient,
  UnityKeyframe,
  UnityMinMaxCurve,
  UnityMinMaxGradient,
} from './jmoCfxrTypes';

export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number]; // x, y, z, w
export type Rgba = [number, number, number, number];

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Exact Unity Hermite cubic AnimationCurve evaluator */
export function evalCurve(keys: UnityKeyframe[] | undefined, t: number): number {
  if (!keys || keys.length === 0) return 1;
  if (keys.length === 1 || t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v;

  // Binary / linear scan (typically 2-5 keys)
  let i = 0;
  for (; i < keys.length - 2; i++) {
    if (t < keys[i + 1].t) break;
  }
  const k0 = keys[i];
  const k1 = keys[i + 1];
  const dt = k1.t - k0.t;
  if (dt <= 1e-6) return k0.v;

  // Unity encodes step keyframes with Infinity in/out slopes (sanitized to ±1000 in JSON)
  if (
    !Number.isFinite(k0.out) ||
    !Number.isFinite(k1.in) ||
    Math.abs(k0.out) >= 999 ||
    Math.abs(k1.in) >= 999
  ) {
    return k0.v;
  }

  const u = (t - k0.t) / dt;
  const u2 = u * u;
  const u3 = u2 * u;

  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  const m0 = k0.out * dt;
  const m1 = k1.in * dt;
  return h00 * k0.v + h10 * m0 + h01 * k1.v + h11 * m1;
}

export function evalMinMaxCurve(
  curve: UnityMinMaxCurve | null | undefined,
  t: number,
  randSeed: number,
  fallback = 0
): number {
  if (!curve) return fallback;
  const s = curve.s ?? 1;
  switch (curve.mode) {
    case 0:
      return s;
    case 3:
      return lerp(curve.min ?? s, curve.max ?? s, randSeed);
    case 1:
      return s * evalCurve(curve.c, t);
    case 2: {
      const a = evalCurve(curve.cMin, t);
      const b = evalCurve(curve.cMax, t);
      return s * lerp(a, b, randSeed);
    }
    default:
      return s;
  }
}

export function evalGradient(g: UnityGradient | undefined, t: number, out: Rgba): Rgba {
  if (!g) {
    out[0] = 1;
    out[1] = 1;
    out[2] = 1;
    out[3] = 1;
    return out;
  }
  const tc = clamp(t, 0, 1);
  const ck = g.ck;
  if (!ck || ck.length === 0) {
    out[0] = 1;
    out[1] = 1;
    out[2] = 1;
  } else if (ck.length === 1 || tc <= ck[0][0]) {
    out[0] = ck[0][1];
    out[1] = ck[0][2];
    out[2] = ck[0][3];
  } else if (tc >= ck[ck.length - 1][0]) {
    const k = ck[ck.length - 1];
    out[0] = k[1];
    out[1] = k[2];
    out[2] = k[3];
  } else {
    let i = 0;
    for (; i < ck.length - 2; i++) {
      if (tc < ck[i + 1][0]) break;
    }
    const k0 = ck[i];
    const k1 = ck[i + 1];
    if (g.mode === 1) {
      // Fixed mode
      out[0] = k1[1];
      out[1] = k1[2];
      out[2] = k1[3];
    } else {
      const span = k1[0] - k0[0];
      const f = span > 1e-6 ? (tc - k0[0]) / span : 0;
      out[0] = lerp(k0[1], k1[1], f);
      out[1] = lerp(k0[2], k1[2], f);
      out[2] = lerp(k0[3], k1[3], f);
    }
  }

  const ak = g.ak;
  if (!ak || ak.length === 0) {
    out[3] = 1;
  } else if (ak.length === 1 || tc <= ak[0][0]) {
    out[3] = ak[0][1];
  } else if (tc >= ak[ak.length - 1][0]) {
    out[3] = ak[ak.length - 1][1];
  } else {
    let i = 0;
    for (; i < ak.length - 2; i++) {
      if (tc < ak[i + 1][0]) break;
    }
    const k0 = ak[i];
    const k1 = ak[i + 1];
    if (g.mode === 1) {
      out[3] = k1[1];
    } else {
      const span = k1[0] - k0[0];
      const f = span > 1e-6 ? (tc - k0[0]) / span : 0;
      out[3] = lerp(k0[1], k1[1], f);
    }
  }
  return out;
}

const _tmpG1: Rgba = [1, 1, 1, 1];
const _tmpG2: Rgba = [1, 1, 1, 1];

export function evalMinMaxGradient(
  mm: UnityMinMaxGradient | undefined,
  t: number,
  randSeed: number,
  out: Rgba
): Rgba {
  if (!mm) {
    out[0] = 1;
    out[1] = 1;
    out[2] = 1;
    out[3] = 1;
    return out;
  }
  switch (mm.mode) {
    case 0: {
      const c = mm.c ?? [1, 1, 1, 1];
      out[0] = c[0];
      out[1] = c[1];
      out[2] = c[2];
      out[3] = c[3];
      return out;
    }
    case 2: {
      const c0 = mm.cMin ?? [1, 1, 1, 1];
      const c1 = mm.cMax ?? [1, 1, 1, 1];
      out[0] = lerp(c0[0], c1[0], randSeed);
      out[1] = lerp(c0[1], c1[1], randSeed);
      out[2] = lerp(c0[2], c1[2], randSeed);
      out[3] = lerp(c0[3], c1[3], randSeed);
      return out;
    }
    case 1:
      return evalGradient(mm.g, t, out);
    case 4:
      return evalGradient(mm.g, randSeed, out);
    case 3: {
      evalGradient(mm.gMin, t, _tmpG1);
      evalGradient(mm.gMax, t, _tmpG2);
      out[0] = lerp(_tmpG1[0], _tmpG2[0], randSeed);
      out[1] = lerp(_tmpG1[1], _tmpG2[1], randSeed);
      out[2] = lerp(_tmpG1[2], _tmpG2[2], randSeed);
      out[3] = lerp(_tmpG1[3], _tmpG2[3], randSeed);
      return out;
    }
    default:
      out[0] = 1;
      out[1] = 1;
      out[2] = 1;
      out[3] = 1;
      return out;
  }
}

/** Unity Euler (Z -> X -> Y intrinsic = Y * X * Z quaternion multiplication) */
export function quatFromUnityEuler(xRad: number, yRad: number, zRad: number): Quat {
  const cx = Math.cos(xRad * 0.5);
  const sx = Math.sin(xRad * 0.5);
  const cy = Math.cos(yRad * 0.5);
  const sy = Math.sin(yRad * 0.5);
  const cz = Math.cos(zRad * 0.5);
  const sz = Math.sin(zRad * 0.5);

  // q = qY * qX * qZ (Unity's exact Quaternion.Euler order)
  return [
    cy * sx * cz + sy * cx * sz,
    sy * cx * cz - cy * sx * sz,
    cy * cx * sz - sy * sx * cz,
    cy * cx * cz + sy * sx * sz,
  ];
}

export function quatMul(a: Quat, b: Quat): Quat {
  const ax = a[0], ay = a[1], az = a[2], aw = a[3];
  const bx = b[0], by = b[1], bz = b[2], bw = b[3];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

export function quatRotateVec3(q: Quat, v: Vec3): Vec3 {
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const vx = v[0], vy = v[1], vz = v[2];
  // t = 2 * cross(q.xyz, v)
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

export function quatNormalize(q: Quat): Quat {
  const len = Math.hypot(q[0], q[1], q[2], q[3]);
  if (len < 1e-8) return [0, 0, 0, 1];
  const inv = 1 / len;
  return [q[0] * inv, q[1] * inv, q[2] * inv, q[3] * inv];
}

/** Fast smooth 3D trigonometric hash noise for Unity NoiseModule */
export function fastNoise3(x: number, y: number, z: number): Vec3 {
  const nx = Math.sin(x * 1.7 + y * 2.3 + z * 1.1) * Math.cos(y * 1.9 - z * 1.3);
  const ny = Math.sin(y * 1.8 + z * 2.1 - x * 1.4) * Math.cos(z * 1.7 + x * 1.2);
  const nz = Math.sin(z * 1.6 - x * 2.2 + y * 1.5) * Math.cos(x * 1.8 - y * 1.6);
  return [nx, ny, nz];
}
