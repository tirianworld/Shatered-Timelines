import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef } from 'react';
import type {
  FgoChoreographyType,
  FgoCutinStyle,
  FgoNpPalette,
  FgoStageLayout,
} from '../data/fgoNoblePhantasms';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';

const CHOREOGRAPHY_INDEX: Record<FgoChoreographyType, number> = {
  astral_cataclysm: 0,
  solar_eclipse_beam: 1,
  sacred_judgment_pillar: 2,
  abyss_blade_flurry: 3,
  astral_katana_cleave: 4,
  glacial_zero_vortex: 5,
  dragon_thunder_dive: 6,
  heavy_lead_barrage: 7,
  harmonic_crescendo: 8,
  starfall_armageddon: 9,
  tectonic_wrath: 10,
  forbidden_grimoire: 11,
};

const CUTIN_INDEX: Record<FgoCutinStyle, number> = {
  diagonal_slash: 0,
  vertical_pillar: 1,
  horizontal_scope: 2,
  dual_curtain: 3,
  abyss_iris: 4,
  beast_quake: 5,
};

const STAGE_LAYOUT_INDEX: Record<FgoStageLayout, number> = {
  left_strike: 0,
  sky_descent: 1,
  encircle: 2,
  center_stage: 3,
};

const PHASE_INDEX: Record<FgoCinematicPhase, number> = {
  none: 0,
  cutin: 1,
  truename: 2,
  smashcut: 3,
  barrage: 4,
  climax: 5,
  total: 6,
};

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [0.08, 0.72, 0.65];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// ============================================================================
// PURE PROCEDURAL GPU VOLUMETRIC REALITY MARBLE BACKDROP SHADER (ZERO STATIC STICKERS!)
// ============================================================================
const BACKDROP_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform vec3 uDeep;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform float uPhase;
uniform float uChoreo;
uniform float uHitPulse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.05;
    a *= 0.5;
  }
  return v;
}

vec3 richTone(vec3 c) {
  float mx = max(max(c.r, c.g), c.b);
  if (mx > 0.90) {
    float ex = (mx - 0.90) * 2.2;
    c *= (0.90 + 0.07 * (ex / (1.0 + ex))) / mx;
  }
  return clamp(c, 0.0, 0.97);
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float r = length(p);
  float ang = atan(p.y, p.x);

  float activeAmp = (uPhase >= 3.5 && uPhase <= 5.5) ? 1.0 : (uPhase >= 1.5 && uPhase <= 2.5 ? 0.85 : 0.65);

  // Domain-warped volumetric fluid FBM sky in hero's jewel palette
  vec2 flow = vec2(uTime * 0.22, -uTime * 0.16);
  if (uChoreo > 9.5 && uChoreo < 10.5) {
    flow = vec2(0.0, -uTime * 0.55); // rising volcanic heat
  } else if (uChoreo > 4.5 && uChoreo < 5.5) {
    flow = vec2(cos(uTime * 0.8), sin(uTime * 0.8)) * 0.35; // swirling blizzard
  } else if (uChoreo > 10.5) {
    // Necromantic swirling soul abyss
    float sw = 2.4 * exp(-r * 1.4);
    float c = cos(sw + uTime * 0.65), s = sin(sw + uTime * 0.65);
    p = mat2(c, -s, s, c) * p;
  }

  vec2 q = vec2(fbm(p * 2.5 + flow), fbm(p * 2.5 - flow * 1.15 + vec2(3.1, 1.7)));
  float neb = fbm(p * 3.2 + q * 1.85);

  vec3 col = mix(uDeep * 0.26, uPrimary * 0.62, smoothstep(0.18, 0.86, neb));
  col = mix(col, uSecondary * 0.58, smoothstep(0.52, 0.96, neb * q.x) * 0.72);

  // Anime sakuga speed-rays radiating from center
  float rays = pow(abs(sin(ang * 16.0 + uTime * 1.4 + neb * 2.6)), 10.0) * smoothstep(0.06, 0.62, r);
  col += mix(uPrimary, uSecondary, 0.45) * rays * 0.36 * activeAmp;

  // Domain-specific volumetric architectural motifs
  if (uChoreo < 1.5) {
    // Solar Eclipse / Astral Black Hole Ring
    float ring = exp(-abs(r - 0.30) * 26.0);
    float corona = exp(-abs(r - 0.30) * 7.0) * (0.5 + 0.5 * fbm(vec2(ang * 4.0, uTime * 2.2)));
    col += mix(uPrimary, uSecondary, 0.5 + 0.5 * sin(ang * 3.0 + uTime * 3.0)) * (ring * 0.82 + corona * 0.38);
  } else if (uChoreo < 2.5) {
    // Sacred Cathedral Vertical Light Shafts
    float s1 = exp(-abs(p.x) * 8.0);
    float s2 = exp(-abs(abs(p.x) - 0.20) * 14.0);
    float shimmer = 0.65 + 0.35 * sin(uv.y * 14.0 - uTime * 7.0);
    col += (uPrimary * s1 * 0.62 + uSecondary * s2 * 0.44) * shimmer;
  } else if (uChoreo > 4.5 && uChoreo < 5.5) {
    // Polar Glacial Frost Lattice + Blizzard Swirl
    float frost = pow(abs(cos(ang * 6.0 - r * 10.0 + uTime * 2.4)), 7.0) * exp(-r * 1.8);
    col += uSecondary * frost * 0.68;
  } else if (uChoreo > 5.5 && uChoreo < 6.5) {
    // Thunder Cloud Storm Flash
    float flash = pow(max(0.0, sin(uTime * 13.0 + neb * 8.0)), 14.0);
    col += mix(uPrimary, uSecondary, 0.5) * flash * 0.55;
  } else if (uChoreo > 6.5 && uChoreo < 7.5) {
    // Tactical Ballistic Perspective Grid + Scanline
    vec2 g = abs(fract(p * 8.0 + vec2(0.0, uTime * 0.5)) - 0.5);
    float grid = smoothstep(0.47, 0.50, max(g.x, g.y)) * 0.36;
    col += uPrimary * grid;
  } else if (uChoreo > 7.5 && uChoreo < 8.5) {
    // Concert Stage Sweeping Volumetric Spotlights + Harmonic Waves
    float beamL = exp(-abs(p.x + 0.22 - p.y * 0.55) * 12.0);
    float beamR = exp(-abs(p.x - 0.22 + p.y * 0.55) * 12.0);
    float wave = exp(-abs(p.y - 0.14 * sin(p.x * 8.0 + uTime * 4.2)) * 22.0);
    col += uPrimary * beamL * 0.42 + uSecondary * beamR * 0.42 + mix(uPrimary, uSecondary, 0.5) * wave * 0.55;
  } else if (uChoreo > 8.5 && uChoreo < 9.5) {
    // Starry Zodiac Cosmos Nebula
    vec2 sp = floor(uv * vec2(34.0, 62.0));
    float st = step(0.962, hash(sp)) * (0.4 + 0.6 * sin(uTime * 5.0 + hash(sp) * 40.0));
    col += uSecondary * st * 0.78;
  } else if (uChoreo > 9.5 && uChoreo < 10.5) {
    // Rising Volcanic Magma Fissures
    float fissure = pow(1.0 - abs(sin(p.x * 10.0 + neb * 4.2)), 10.0) * smoothstep(0.6, -0.5, p.y);
    col += mix(uPrimary, uSecondary, 0.45) * fissure * 0.76;
  } else if (uChoreo > 10.5) {
    // Necromantic Swirling Soul Vortex Rings
    float vortex = exp(-abs(r - 0.26 - 0.03 * sin(ang * 5.0 + uTime * 3.5)) * 26.0);
    float outer = exp(-abs(r - 0.44 + 0.03 * cos(ang * 4.0 - uTime * 2.5)) * 24.0);
    col += uPrimary * vortex * 0.72 + uSecondary * outer * 0.56;
  }

  // Hit-synced colored atmospheric throb
  col += uPrimary * uHitPulse * 0.28 * exp(-r * 1.35);

  float vig = smoothstep(0.95, 0.14, r);
  col *= (0.30 + 0.70 * vig);
  col = richTone(col);

  gl_FragColor = vec4(col, 0.92);
}
`;

// ============================================================================
// PURE PROCEDURAL GPU VOLUMETRIC POST-FX SHADER (SHOCKWAVES, BEAMS, ENERGY AURA)
// Runs alongside the 60fps FgoAaaVfxCanvas particle/projectile physics engine!
// ============================================================================
const FOREGROUND_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform vec3 uDeep;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform float uPhase;
uniform float uChoreo;
uniform float uCutinStyle;
uniform float uStageLayout;
uniform float uHitPulse;
uniform float uHitCount;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 pCenter = (uv - 0.5) * vec2(aspect, 1.0);

  // PHASE 1: CUT-IN — Hero-colored kinetic energy edge streaks
  if (uPhase > 0.5 && uPhase < 1.5) {
    vec3 col = vec3(0.0);
    float alpha = 0.0;
    if (uCutinStyle < 0.5) {
      vec2 sp = rot(0.12) * pCenter;
      float streak = exp(-abs(sp.y) * 20.0) * (0.4 + 0.6 * sin(sp.x * 18.0 - uTime * 18.0));
      col = mix(uPrimary, uSecondary, 0.5) * streak * 0.78;
      alpha = clamp(streak * 0.48, 0.0, 0.52);
    } else if (uCutinStyle < 1.5) {
      float edge = exp(-abs(abs(pCenter.x) - 0.16) * 26.0);
      col = mix(uPrimary, uSecondary, 0.5) * edge * 0.8;
      alpha = clamp(edge * 0.5, 0.0, 0.54);
    } else if (uCutinStyle < 2.5) {
      vec2 sp = pCenter - vec2(0.16, 0.0);
      float ret = exp(-abs(length(sp) - 0.14) * 44.0);
      float ch = (exp(-abs(sp.x) * 80.0) + exp(-abs(sp.y) * 80.0)) * step(length(sp), 0.18);
      col = uPrimary * ret * 0.82 + uSecondary * ch * 0.7;
      alpha = clamp((ret + ch) * 0.5, 0.0, 0.56);
    } else if (uCutinStyle < 3.5) {
      float wave = exp(-abs(pCenter.y - 0.09 * sin(pCenter.x * 12.0 + uTime * 6.5)) * 28.0);
      col = mix(uPrimary, uSecondary, 0.5 + 0.5 * sin(pCenter.x * 6.0)) * wave * 0.78;
      alpha = clamp(wave * 0.48, 0.0, 0.52);
    } else if (uCutinStyle < 4.5) {
      float ring = exp(-abs(length(pCenter) - 0.23) * 34.0);
      col = mix(uPrimary, uSecondary, 0.5) * ring * 0.84;
      alpha = clamp(ring * 0.54, 0.0, 0.58);
    } else {
      vec2 sp = rot(-0.14) * pCenter;
      float streak = exp(-abs(sp.y) * 16.0) * (0.5 + 0.5 * cos(sp.x * 12.0 + uTime * 15.0));
      col = mix(uPrimary, uSecondary, 0.45) * streak * 0.78;
      alpha = clamp(streak * 0.48, 0.0, 0.52);
    }
    gl_FragColor = vec4(clamp(col, 0.0, 0.95), alpha);
    return;
  }

  // Only emit volumetric barrage post-FX in BARRAGE (4) & CLIMAX (5)
  if (uPhase < 3.5 || uPhase > 5.5) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 impactCenter = vec2(0.56, 0.52);
  if (uStageLayout > 0.5 && uStageLayout < 1.5) {
    impactCenter = vec2(0.50, 0.37);
  } else if (uStageLayout > 1.5 && uStageLayout < 2.5) {
    impactCenter = vec2(0.52, 0.51);
  } else if (uStageLayout > 2.5) {
    impactCenter = vec2(0.50, 0.63);
  }

  vec2 p = (uv - impactCenter) * vec2(aspect, 1.0);
  float r = length(p);
  float ang = atan(p.y, p.x);
  float isClimax = step(4.5, uPhase);
  float hp = uHitPulse;

  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // 1. Expanding volumetric plasma shockwave ring on every hit
  float waveR = 0.06 + (1.0 - hp) * (0.44 + isClimax * 0.18);
  float turb = (noise(vec2(ang * 4.5, uTime * 4.0)) - 0.5) * 0.045;
  float ring = exp(-abs(r - waveR + turb) * 28.0) * hp;
  col += mix(uPrimary, uSecondary, 0.5 + 0.5 * sin(ang * 3.0 + uTime * 5.0)) * ring * 0.92;
  alpha = max(alpha, ring * 0.64);

  // 2. Soft volumetric colored impact halo around target (keeps target readable & saturated!)
  float nGlow = 0.72 + 0.28 * noise(p * 6.0 - vec2(0.0, uTime * 4.5));
  float halo = exp(-r * 4.8) * (0.34 + 0.36 * hp + 0.22 * isClimax) * nGlow;
  col += mix(uDeep, uPrimary, 0.65) * halo * 0.85;
  alpha = max(alpha, halo * 0.52);

  // 3. Sakuga anime impact speed-lines framing the edges on every hit
  float edgeMask = smoothstep(0.24, 0.62, r);
  float spd = pow(abs(sin(ang * 24.0 + uHitCount * 2.3 + uTime * 3.2)), 14.0) * edgeMask * (0.32 + 0.68 * hp);
  col += mix(uPrimary, uSecondary, 0.4) * spd * 0.72;
  alpha = max(alpha, spd * 0.48);

  // 4. Volumetric energy beam / vortex / pillar accent matched to choreography
  if (uChoreo > 0.5 && uChoreo < 2.5) {
    // Volumetric solar/divine descending plasma shaft
    float shaftN = noise(vec2(p.x * 10.0, p.y * 4.0 - uTime * 9.0));
    float shaft = exp(-abs(p.x) * (10.0 - 3.0 * hp)) * (0.45 + 0.55 * shaftN) * (0.38 + 0.42 * hp);
    col += mix(uPrimary, uSecondary, shaftN) * shaft * 0.72;
    alpha = max(alpha, shaft * 0.46);
  } else if (uChoreo > 10.5) {
    // Swirling necromantic / cursed plasma vortex veil
    float spiral = pow(abs(sin(ang * 3.0 + r * 14.0 - uTime * 7.5)), 5.0) * exp(-r * 2.8);
    col += mix(uPrimary, uSecondary, 0.5 + 0.5 * sin(r * 10.0 - uTime * 4.0)) * spiral * 0.78;
    alpha = max(alpha, spiral * 0.52);
  }

  // Soft saturation-preserving cap — zero white blowout
  float mx = max(max(col.r, col.g), col.b);
  if (mx > 0.94) {
    col *= 0.94 / mx;
  }

  gl_FragColor = vec4(clamp(col, 0.0, 0.96), clamp(alpha, 0.0, 0.76));
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(
  gl: WebGLRenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

interface FgoVfxShaderCanvasProps {
  layer: 'backdrop' | 'foreground';
  heroId: string;
  phase: FgoCinematicPhase;
  choreography: FgoChoreographyType;
  cutinStyle: FgoCutinStyle;
  stageLayout: FgoStageLayout;
  palette: FgoNpPalette;
  hitCount: number;
  className?: string;
}

export const FgoVfxShaderCanvas: React.FC<FgoVfxShaderCanvasProps> = ({
  layer,
  heroId,
  phase,
  choreography,
  cutinStyle,
  stageLayout,
  palette,
  hitCount,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    heroId,
    phase,
    choreography,
    cutinStyle,
    stageLayout,
    palette,
    hitCount,
    lastHitTimeMs: performance.now(),
    prevHitCount: hitCount,
  });

  if (stateRef.current.prevHitCount !== hitCount) {
    stateRef.current.prevHitCount = hitCount;
    stateRef.current.lastHitTimeMs = performance.now();
  }
  stateRef.current.heroId = heroId;
  stateRef.current.phase = phase;
  stateRef.current.choreography = choreography;
  stateRef.current.cutinStyle = cutinStyle;
  stateRef.current.stageLayout = stageLayout;
  stateRef.current.palette = palette;
  stateRef.current.hitCount = hitCount;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const program = createProgram(
      gl,
      VERTEX_SHADER_SRC,
      layer === 'backdrop' ? BACKDROP_FRAGMENT_SRC : FOREGROUND_FRAGMENT_SRC
    );
    if (!program) return;

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosLoc = gl.getAttribLocation(program, 'aPos');
    const uTimeLoc = gl.getUniformLocation(program, 'uTime');
    const uResLoc = gl.getUniformLocation(program, 'uRes');
    const uDeepLoc = gl.getUniformLocation(program, 'uDeep');
    const uPrimaryLoc = gl.getUniformLocation(program, 'uPrimary');
    const uSecondaryLoc = gl.getUniformLocation(program, 'uSecondary');
    const uAccentLoc = gl.getUniformLocation(program, 'uAccent');
    const uPhaseLoc = gl.getUniformLocation(program, 'uPhase');
    const uChoreoLoc = gl.getUniformLocation(program, 'uChoreo');
    const uCutinStyleLoc = gl.getUniformLocation(program, 'uCutinStyle');
    const uStageLayoutLoc = gl.getUniformLocation(program, 'uStageLayout');
    const uHitPulseLoc = gl.getUniformLocation(program, 'uHitPulse');
    const uHitCountLoc = gl.getUniformLocation(program, 'uHitCount');

    const startTimeMs = performance.now();
    let rafId = 0;
    let isDisposed = false;

    const renderFrame = (nowMs: number) => {
      if (isDisposed) return;

      const dpr = getVfxCanvasDpr();
      const displayW = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const displayH = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }

      gl.viewport(0, 0, displayW, displayH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

      const st = stateRef.current;
      const tSec = (nowMs - startTimeMs) * 0.001;
      const sinceHitSec = Math.max(0, (nowMs - st.lastHitTimeMs) * 0.001);
      const hitPulse = Math.exp(-sinceHitSec * 5.0);

      const deepRgb = hexToRgbNorm(st.palette.deep);
      const primaryRgb = hexToRgbNorm(st.palette.primary);
      const secondaryRgb = hexToRgbNorm(st.palette.secondary);
      const accentRgb = hexToRgbNorm(st.palette.accent);

      if (uTimeLoc) gl.uniform1f(uTimeLoc, tSec);
      if (uResLoc) gl.uniform2f(uResLoc, displayW, displayH);
      if (uDeepLoc) gl.uniform3f(uDeepLoc, deepRgb[0], deepRgb[1], deepRgb[2]);
      if (uPrimaryLoc) gl.uniform3f(uPrimaryLoc, primaryRgb[0], primaryRgb[1], primaryRgb[2]);
      if (uSecondaryLoc) gl.uniform3f(uSecondaryLoc, secondaryRgb[0], secondaryRgb[1], secondaryRgb[2]);
      if (uAccentLoc) gl.uniform3f(uAccentLoc, accentRgb[0], accentRgb[1], accentRgb[2]);
      if (uPhaseLoc) gl.uniform1f(uPhaseLoc, PHASE_INDEX[st.phase] ?? 0);
      if (uChoreoLoc) gl.uniform1f(uChoreoLoc, CHOREOGRAPHY_INDEX[st.choreography] ?? 0);
      if (uCutinStyleLoc) gl.uniform1f(uCutinStyleLoc, CUTIN_INDEX[st.cutinStyle] ?? 0);
      if (uStageLayoutLoc) gl.uniform1f(uStageLayoutLoc, STAGE_LAYOUT_INDEX[st.stageLayout] ?? 0);
      if (uHitPulseLoc) gl.uniform1f(uHitPulseLoc, hitPulse);
      if (uHitCountLoc) gl.uniform1f(uHitCountLoc, st.hitCount);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      if (quadBuffer) gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
    };
  }, [layer]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
};
