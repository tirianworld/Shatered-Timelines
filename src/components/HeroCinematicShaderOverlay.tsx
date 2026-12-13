import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef } from 'react';
import type { FgoCinematicPhase } from './FgoNoblePhantasmOverlay';

export type HeroShaderVariant =
  | 'stariax_abyss'
  | 'midas_gold'
  | 'smurph_draco_storm'
  | 'giovani_shadow_violet'
  | 'raxxar_infernal_flames';

interface HeroCinematicShaderOverlayProps {
  variant: HeroShaderVariant;
  phase: FgoCinematicPhase;
  hitCount: number;
  className?: string;
}

const VERTEX_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const STARIAX_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform float uPhaseVal;   // 1=cutin, 2=truename, 3=smashcut, 4=barrage, 5=climax, 6=total
uniform float uBarrageMix; // smooth 0..1
uniform float uClimaxMix;  // smooth 0..1
uniform float uHitPulse;   // smooth 1->0 decay per hit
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

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.04;
    a *= 0.5;
  }
  return v;
}

float starGlint(vec2 uv, vec2 pos, float scale, float phase) {
  vec2 d = (uv - pos) * scale;
  float diag = exp(-abs(d.x) * 32.0) * exp(-abs(d.y) * 5.5)
             + exp(-abs(d.y) * 32.0) * exp(-abs(d.x) * 5.5);
  float core = exp(-dot(d, d) * 140.0);
  float tw = 0.35 + 0.65 * pow(max(0.0, sin(uTime * 4.5 + phase)), 3.0);
  return (diag * 0.65 + core) * tw;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  // Smooth hero aura focal center (center in cutin/truename -> left in barrage)
  vec2 heroCenter = mix(vec2(0.50, 0.56), vec2(0.26, 0.58), uBarrageMix);
  vec2 targetCenter = vec2(0.75, 0.50);

  vec2 ph = (uv - heroCenter) * vec2(aspect, 1.0);
  vec2 pt = (uv - targetCenter) * vec2(aspect, 1.0);
  float rh = length(ph);
  float rt = length(pt);
  float angT = atan(pt.y, pt.x);
  float angH = atan(ph.y, ph.x);

  vec3 colCrimson = vec3(0.92, 0.10, 0.32);
  vec3 colMagenta = vec3(0.88, 0.28, 0.94);
  vec3 colRose    = vec3(1.00, 0.72, 0.84);

  // 1. Rising Abyssal Crimson-Violet Flame Smoke Aura around hero (continuous, soft fade, zero hard cut)
  vec2 flameUv = vec2(ph.x * 3.8, ph.y * 2.6 - uTime * 1.45);
  float f1 = fbm(flameUv + vec2(sin(uTime * 0.9) * 0.4, 0.0));
  float f2 = fbm(flameUv * 1.8 - vec2(0.0, uTime * 2.1));
  float auraMask = exp(-rh * 2.75) * smoothstep(0.18, 0.86, f1 * 0.65 + f2 * 0.45);
  vec3 auraCol = mix(colCrimson, colMagenta, smoothstep(0.25, 0.78, f2));
  float auraAmp = 0.52 + 0.30 * (1.0 - uBarrageMix) + 0.32 * uHitPulse;

  vec3 col = auraCol * auraMask * auraAmp;
  float alpha = auraMask * 0.46;

  // 2. Crimson Blood-Moon & Sakuga Speed Rays during cutin/truename/smashcut & hits
  float rayFreq = 18.0;
  float rays = pow(abs(sin(angH * rayFreq + uTime * 1.8 + f1 * 2.2)), 11.0)
             * smoothstep(0.12, 0.68, rh) * exp(-rh * 1.1);
  float rayStrength = (0.16 + 0.24 * step(2.5, uPhaseVal) * (1.0 - uBarrageMix) + 0.45 * uHitPulse);
  col += mix(colCrimson, colMagenta, 0.5) * rays * rayStrength;
  alpha = max(alpha, rays * rayStrength * 0.55);

  // 3. Expanding Chromatic Abyssal Shockwave Ring around enemy on every hit
  float waveR = 0.04 + (1.0 - uHitPulse) * (0.46 + 0.16 * uClimaxMix);
  float warp = (noise(vec2(angT * 5.0, uTime * 4.5)) - 0.5) * 0.038;
  float ring = exp(-abs(rt - waveR + warp) * 26.0) * uHitPulse * uBarrageMix;
  vec3 ringCol = mix(colMagenta, colRose, 0.45 + 0.5 * sin(angT * 3.0 + uHitCount));
  col += ringCol * ring * 0.95;
  alpha = max(alpha, ring * 0.62);

  // 4. Crimson-Magenta Cross-Slash Distortion Glow at target
  float xBlade1 = exp(-abs(pt.x * 0.85 - pt.y) * (24.0 - 8.0 * uClimaxMix)) * exp(-rt * 2.2);
  float xBlade2 = exp(-abs(pt.x * 0.85 + pt.y) * (24.0 - 8.0 * uClimaxMix)) * exp(-rt * 2.2);
  float xPulse = (xBlade1 + xBlade2) * (0.28 + 0.72 * uClimaxMix) * uHitPulse * uBarrageMix;
  col += mix(colCrimson, colRose, 0.55) * xPulse * 0.85;
  alpha = max(alpha, xPulse * 0.58);

  // 5. Shimmering Crystalline 4-Point Star Brillos drifting in abyssal mist
  float brillos = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      fract(0.17 * fi + 0.23 + sin(uTime * 0.22 + fi) * 0.09),
      fract(0.29 * fi + 0.15 + uTime * (0.06 + 0.015 * fi))
    );
    brillos += starGlint(uv * vec2(aspect, 1.0), bp * vec2(aspect, 1.0), 3.6 + mod(fi, 2.0) * 1.4, fi * 1.9);
  }
  col += mix(colRose, colMagenta, 0.4) * brillos * (0.55 + 0.45 * uHitPulse);
  alpha = max(alpha, min(0.75, brillos * 0.48));

  // Soft edge dissipation so shader never shows hard vignette seams
  float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                 * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y);
  col *= edgeFade;
  alpha *= edgeFade;

  gl_FragColor = vec4(clamp(col, 0.0, 0.98), clamp(alpha, 0.0, 0.78));
}
`;

const MIDAS_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform float uPhaseVal;
uniform float uBarrageMix;
uniform float uClimaxMix;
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

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.03;
    a *= 0.5;
  }
  return v;
}

float starGlint(vec2 uv, vec2 pos, float scale, float phase) {
  vec2 d = (uv - pos) * scale;
  float diag = exp(-abs(d.x) * 34.0) * exp(-abs(d.y) * 5.2)
             + exp(-abs(d.y) * 34.0) * exp(-abs(d.x) * 5.2);
  float core = exp(-dot(d, d) * 130.0);
  float tw = 0.4 + 0.6 * pow(max(0.0, sin(uTime * 4.2 + phase)), 3.0);
  return (diag * 0.72 + core) * tw;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);
  float enterFade = smoothstep(0.0, 0.35, uTime);

  // Midas stands centered in the sunlit rose sanctuary
  vec2 center = vec2(0.50, 0.54);
  vec2 p = (uv - center) * vec2(aspect, 1.0);
  float r = length(p);
  float ang = atan(p.y, p.x);

  // Transmutation mix progresses smoothly from warm crimson-rose twilight toward 24k pure gold
  float goldShift = clamp(uBarrageMix * 0.65 + uClimaxMix * 0.35 + uHitCount * 0.12, 0.0, 1.0);

  vec3 colRose   = vec3(0.92, 0.24, 0.42);
  vec3 colGold   = vec3(0.98, 0.76, 0.14);
  vec3 colAmber  = vec3(0.98, 0.60, 0.10);
  vec3 colSun    = vec3(1.00, 0.96, 0.74);

  // 1. Sunlit Golden-Hour Terrace God Rays descending gently across the rose garden
  float beamCoord = (uv.x - 0.5) * 1.05 + (1.0 - uv.y) * 0.32;
  float rayN = fbm(vec2(beamCoord * 8.5, uv.y * 2.1 - uTime * 0.45));
  float godRay1 = exp(-abs(beamCoord + 0.16) * 8.5);
  float godRay2 = exp(-abs(beamCoord - 0.18) * 10.0);
  float godRayCenter = exp(-abs(uv.x - center.x) * 4.6) * smoothstep(0.06, 0.96, uv.y);
  float rayIntensity = (godRay1 * 0.42 + godRay2 * 0.36 + godRayCenter * 0.50) * (0.55 + 0.45 * rayN);
  vec3 rayTone = mix(mix(colRose, colGold, 0.55), colSun, 0.38 + 0.25 * goldShift);
  vec3 col = rayTone * rayIntensity * (0.46 + 0.24 * uHitPulse);
  float alpha = rayIntensity * 0.36;

  // 2. Flowing Botanical Rose-to-Gold Aura Mist surrounding Midas
  float flameN = fbm(vec2(p.x * 3.4, p.y * 2.4 - uTime * 1.15));
  float auraMask = exp(-r * 2.35) * smoothstep(0.12, 0.86, flameN);
  vec3 auraTone = mix(mix(colRose, colAmber, 0.52), colSun, 0.42 * goldShift + 0.30 * auraMask);
  col += auraTone * auraMask * (0.54 + 0.28 * uHitPulse);
  alpha = max(alpha, auraMask * 0.45);

  // 3. Blooming Rose-Petal Wave Mandala & Purification Shield Dome Ripples
  float petalLobe = 0.016 * sin(ang * 6.0 + uTime * 2.2) + 0.008 * cos(ang * 12.0 - uTime * 1.6);
  float domeR = mix(0.26, 0.36, clamp(uBarrageMix * 0.55 + uClimaxMix * 0.45, 0.0, 1.0));
  float domeRing = exp(-abs(r - domeR + petalLobe) * 32.0);
  vec3 domeColor = mix(colRose, colGold, clamp(0.42 + goldShift * 0.58, 0.0, 1.0));
  col += mix(domeColor, colSun, 0.52) * domeRing * (0.62 + 0.34 * uHitPulse);
  alpha = max(alpha, domeRing * 0.46);

  // 4. Expanding Golden Purification Shockwave Pulse on each ritual stage
  float waveR = 0.06 + (1.0 - uHitPulse) * (0.48 + 0.14 * uClimaxMix);
  float ring = exp(-abs(r - waveR + 0.01 * sin(ang * 5.0)) * 28.0) * uHitPulse * uBarrageMix;
  col += mix(colGold, colSun, 0.58 + 0.36 * cos(ang * 5.0 + uHitCount)) * ring * 0.92;
  alpha = max(alpha, ring * 0.56);

  // 5. Shimmering Celestial 4-Point Diamond Brillos & Floating Golden Pollen
  float brillos = 0.0;
  for (int i = 0; i < 10; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      fract(0.17 * fi + 0.11 + sin(uTime * 0.26 + fi) * 0.09),
      fract(0.29 * fi + 0.10 + uTime * (0.05 + 0.011 * fi))
    );
    brillos += starGlint(uv * vec2(aspect, 1.0), bp * vec2(aspect, 1.0), 3.3 + mod(fi, 2.0) * 1.4, fi * 2.1);
  }
  col += mix(colGold, colSun, 0.72) * brillos * (0.68 + 0.42 * uHitPulse);
  alpha = max(alpha, min(0.80, brillos * 0.52));

  float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                 * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y)
                 * enterFade;
  col *= edgeFade;
  alpha *= edgeFade;

  gl_FragColor = vec4(clamp(col, 0.0, 0.98), clamp(alpha, 0.0, 0.78));
}
`;

const SMURPH_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform float uPhaseVal;
uniform float uBarrageMix;
uniform float uClimaxMix;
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

float starGlint(vec2 uv, vec2 pos, float scale, float phase) {
  vec2 d = (uv - pos) * scale;
  float diag = exp(-abs(d.x) * 32.0) * exp(-abs(d.y) * 5.2)
             + exp(-abs(d.y) * 32.0) * exp(-abs(d.x) * 5.2);
  float core = exp(-dot(d, d) * 135.0);
  float tw = 0.35 + 0.65 * pow(max(0.0, sin(uTime * 4.8 + phase)), 3.0);
  return (diag * 0.68 + core) * tw;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);

  vec2 heroCenter = mix(vec2(0.50, 0.55), vec2(0.28, 0.56), uBarrageMix);
  vec2 targetCenter = vec2(0.75, 0.50);

  vec2 ph = (uv - heroCenter) * vec2(aspect, 1.0);
  vec2 pt = (uv - targetCenter) * vec2(aspect, 1.0);
  float rh = length(ph);
  float rt = length(pt);
  float angH = atan(ph.y, ph.x);
  float angT = atan(pt.y, pt.x);

  vec3 colCyan   = vec3(0.16, 0.82, 0.99);
  vec3 colOrange = vec3(0.99, 0.45, 0.08);
  vec3 colCore   = vec3(0.92, 0.98, 1.00);

  // 1. Dragonfire + Storm Plasma Aura Rising Around Smurph Draco
  vec2 flameUv = vec2(ph.x * 3.5, ph.y * 2.4 - uTime * 1.55);
  float f1 = fbm(flameUv + vec2(sin(uTime * 1.1) * 0.35, 0.0));
  float f2 = fbm(flameUv * 1.9 - vec2(0.0, uTime * 2.2));
  float auraMask = exp(-rh * 2.55) * smoothstep(0.16, 0.85, f1 * 0.6 + f2 * 0.48);
  vec3 auraCol = mix(colOrange, colCyan, smoothstep(0.32, 0.78, f2));
  float auraAmp = 0.54 + 0.28 * (1.0 - uBarrageMix) + 0.34 * uHitPulse;
  vec3 col = auraCol * auraMask * auraAmp;
  float alpha = auraMask * 0.48;

  // 2. Jagged Electric Cyan Storm Arcs & Radial Speed Rays
  float arcNoise = noise(vec2(angH * 10.0, rh * 8.0 - uTime * 7.0));
  float stormArcs = exp(-abs(arcNoise - 0.5) * 24.0) * smoothstep(0.14, 0.44, rh) * exp(-rh * 2.2);
  float rayBurst = pow(abs(sin(angH * 16.0 + uTime * 2.2 + f1 * 1.8)), 12.0) * smoothstep(0.1, 0.65, rh) * exp(-rh * 1.05);
  float skyBoost = 0.25 + 0.35 * (1.0 - uBarrageMix) + 0.55 * uHitPulse;
  col += mix(colCyan, colCore, 0.45) * (stormArcs * 0.9 + rayBurst * 0.65) * skyBoost;
  alpha = max(alpha, (stormArcs * 0.55 + rayBurst * 0.42) * skyBoost);

  // 3. Fireball Ember Stream & Lightning Torrent Impact Ring on Enemy
  float waveR = 0.04 + (1.0 - uHitPulse) * (0.48 + 0.18 * uClimaxMix);
  float jag = (noise(vec2(angT * 9.0, uTime * 8.0)) - 0.5) * 0.045;
  float ring = exp(-abs(rt - waveR + jag) * 26.0) * uHitPulse * uBarrageMix;
  vec3 ringCol = mix(colCyan, colOrange, 0.45 + 0.55 * sin(angT * 4.0 + uHitCount * 1.7));
  col += ringCol * ring * 1.02;
  alpha = max(alpha, ring * 0.64);

  // 4. Climax Thunder-Fire Ground Shockwave Flash
  float beamLine = exp(-abs(pt.y - sin(pt.x * 24.0 + uTime * 18.0) * 0.028) * 34.0)
                 * smoothstep(0.55, 0.0, pt.x) * exp(-rt * 1.35) * uHitPulse * uBarrageMix;
  col += mix(colCyan, colCore, 0.6) * beamLine * 0.95;
  alpha = max(alpha, beamLine * 0.55);

  // 5. Twinkling Electric Cyan & Dragonfire Gold Star Brillos
  float brillos = 0.0;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      fract(0.18 * fi + 0.19 + sin(uTime * 0.26 + fi) * 0.08),
      fract(0.31 * fi + 0.14 + uTime * (0.065 + 0.014 * fi))
    );
    brillos += starGlint(uv * vec2(aspect, 1.0), bp * vec2(aspect, 1.0), 3.5 + mod(fi, 2.0) * 1.4, fi * 1.8);
  }
  col += mix(colCyan, colOrange, 0.35) * brillos * (0.58 + 0.45 * uHitPulse);
  alpha = max(alpha, min(0.76, brillos * 0.5));

  float enterFade = smoothstep(0.0, 0.35, uTime);
  float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                 * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y)
                 * enterFade;
  col *= edgeFade;
  alpha *= edgeFade;

  gl_FragColor = vec4(clamp(col, 0.0, 0.98), clamp(alpha, 0.0, 0.78));
}
`;

const GIOVANI_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform float uPhaseVal;
uniform float uBarrageMix;
uniform float uClimaxMix;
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

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.04;
    a *= 0.5;
  }
  return v;
}

float starGlint(vec2 uv, vec2 pos, float scale, float phase) {
  vec2 d = (uv - pos) * scale;
  float diag = exp(-abs(d.x) * 32.0) * exp(-abs(d.y) * 5.2)
             + exp(-abs(d.y) * 32.0) * exp(-abs(d.x) * 5.2);
  float core = exp(-dot(d, d) * 135.0);
  float tw = 0.35 + 0.65 * pow(max(0.0, sin(uTime * 4.4 + phase)), 3.0);
  return (diag * 0.68 + core) * tw;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);

  vec2 heroCenter = mix(vec2(0.50, 0.55), vec2(0.28, 0.57), uBarrageMix);
  vec2 targetCenter = vec2(0.75, 0.50);

  vec2 ph = (uv - heroCenter) * vec2(aspect, 1.0);
  vec2 pt = (uv - targetCenter) * vec2(aspect, 1.0);
  float rh = length(ph);
  float rt = length(pt);
  float angH = atan(ph.y, ph.x);
  float angT = atan(pt.y, pt.x);

  vec3 colViolet  = vec3(0.62, 0.20, 0.96);
  vec3 colMagenta = vec3(0.92, 0.36, 0.98);
  vec3 colGold    = vec3(0.99, 0.82, 0.28);

  // 1. Profane Shadow-Violet Grimoire Flame Mist Around Giovanni
  vec2 flameUv = vec2(ph.x * 3.6, ph.y * 2.4 - uTime * 1.4);
  float f1 = fbm(flameUv + vec2(sin(uTime * 0.85) * 0.35, 0.0));
  float f2 = fbm(flameUv * 1.85 - vec2(0.0, uTime * 2.0));
  float auraMask = exp(-rh * 2.65) * smoothstep(0.16, 0.86, f1 * 0.62 + f2 * 0.45);
  vec3 auraCol = mix(colViolet, colMagenta, smoothstep(0.28, 0.78, f2));
  float auraAmp = 0.54 + 0.28 * (1.0 - uBarrageMix) + 0.32 * uHitPulse;
  vec3 col = auraCol * auraMask * auraAmp;
  float alpha = auraMask * 0.48;

  // 2. Rotating Occult Arcane Sigil Ring Behind Hero
  float sigilR = mix(0.25, 0.29, uHitPulse);
  float sigilTeeth = 0.014 * sin(angH * 10.0 - uTime * 2.6);
  float sigilRing = exp(-abs(rh - sigilR + sigilTeeth) * 34.0) * (0.75 + 0.35 * (1.0 - uBarrageMix));
  col += mix(colMagenta, colGold, 0.25) * sigilRing * 0.74;
  alpha = max(alpha, sigilRing * 0.48);

  // 3. Gothic Moonbeam Speed Rays
  float rays = pow(abs(sin(angH * 18.0 + uTime * 1.6 + f1 * 2.0)), 11.0)
             * smoothstep(0.12, 0.68, rh) * exp(-rh * 1.08);
  float rayBoost = 0.16 + 0.25 * (1.0 - uBarrageMix) + 0.48 * uHitPulse;
  col += mix(colViolet, colMagenta, 0.55) * rays * rayBoost;
  alpha = max(alpha, rays * rayBoost * 0.52);

  // 4. Profane Shadow Shockwave Ring & Grimoire Verdict Column on Enemy
  float waveR = 0.04 + (1.0 - uHitPulse) * (0.46 + 0.16 * uClimaxMix);
  float warp = (noise(vec2(angT * 6.0, uTime * 5.0)) - 0.5) * 0.036;
  float ring = exp(-abs(rt - waveR + warp) * 27.0) * uHitPulse * uBarrageMix;
  col += mix(colMagenta, colGold, 0.3 + 0.3 * sin(angT * 4.0 + uHitCount)) * ring * 0.96;
  alpha = max(alpha, ring * 0.62);

  float skyPillar = exp(-abs(pt.x) * (13.0 - 4.0 * uClimaxMix)) * (0.4 + 0.6 * f2) * uClimaxMix * uHitPulse;
  col += mix(colViolet, colMagenta, 0.65) * skyPillar * 0.92;
  alpha = max(alpha, skyPillar * 0.54);

  // 5. Shimmering Lavender Rune & Trickster Gold Coin Brillos
  float brillos = 0.0;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      fract(0.17 * fi + 0.22 + sin(uTime * 0.23 + fi) * 0.08),
      fract(0.28 * fi + 0.16 + uTime * (0.055 + 0.013 * fi))
    );
    brillos += starGlint(uv * vec2(aspect, 1.0), bp * vec2(aspect, 1.0), 3.4 + mod(fi, 2.0) * 1.4, fi * 2.0);
  }
  col += mix(colMagenta, colGold, 0.28) * brillos * (0.58 + 0.45 * uHitPulse);
  alpha = max(alpha, min(0.76, brillos * 0.48));

  float enterFade = smoothstep(0.0, 0.35, uTime);
  float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                 * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y)
                 * enterFade;
  col *= edgeFade;
  alpha *= edgeFade;

  gl_FragColor = vec4(clamp(col, 0.0, 0.98), clamp(alpha, 0.0, 0.78));
}
`;

const RAXXAR_FRAGMENT_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uRes;
uniform float uPhaseVal;
uniform float uBarrageMix;
uniform float uClimaxMix;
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

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.06;
    a *= 0.5;
  }
  return v;
}

float starGlint(vec2 uv, vec2 pos, float scale, float phase) {
  vec2 d = (uv - pos) * scale;
  float diag = exp(-abs(d.x) * 32.0) * exp(-abs(d.y) * 5.2)
             + exp(-abs(d.y) * 32.0) * exp(-abs(d.x) * 5.2);
  float core = exp(-dot(d, d) * 140.0);
  float tw = 0.4 + 0.6 * pow(max(0.0, sin(uTime * 5.0 + phase)), 3.0);
  return (diag * 0.65 + core) * tw;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / max(1.0, uRes.y);
  float enterFade = smoothstep(0.0, 0.35, uTime);

  vec2 heroCenter = mix(vec2(0.50, 0.54), vec2(0.26, 0.54), uBarrageMix);
  vec2 targetCenter = vec2(0.73, 0.49);

  vec2 ph = (uv - heroCenter) * vec2(aspect, 1.0);
  vec2 pt = (uv - targetCenter) * vec2(aspect, 1.0);
  float rh = length(ph);
  float rt = length(pt);
  float angH = atan(ph.y, ph.x);
  float angT = atan(pt.y, pt.x);

  vec3 colCrimson = vec3(0.94, 0.07, 0.11);
  vec3 colScarlet = vec3(0.68, 0.02, 0.05);
  vec3 colEmber   = vec3(1.00, 0.30, 0.08);
  vec3 colHot     = vec3(1.00, 0.76, 0.48);

  // 1. Towering Intense Crimson Hellfire Aura around Raxxar & Volcanic Ground Updraft
  vec2 flameUv = vec2(ph.x * 3.8, ph.y * 2.3 - uTime * 1.9);
  float f1 = fbm(flameUv + vec2(sin(uTime * 1.1) * 0.3, 0.0));
  float f2 = fbm(flameUv * 1.95 - vec2(0.0, uTime * 2.6));
  float auraMask = exp(-rh * 2.55) * smoothstep(0.14, 0.86, f1 * 0.58 + f2 * 0.52);
  vec3 auraCol = mix(colScarlet, colCrimson, smoothstep(0.25, 0.80, f2));
  vec3 col = auraCol * auraMask * (0.58 + 0.25 * (1.0 - uBarrageMix) + 0.28 * uHitPulse);
  float alpha = auraMask * 0.50;

  // 2. Intense Crimson Fire Pillar & Engulfing Vortex around the Pointed Enemy
  vec2 enemyFlameUv = vec2(pt.x * 5.2 + sin(pt.y * 6.0 - uTime * 5.5) * 0.25, pt.y * 2.0 - uTime * 2.9);
  float ef1 = fbm(enemyFlameUv);
  float ef2 = fbm(enemyFlameUv * 1.85 - vec2(0.0, uTime * 3.4));
  float columnEnv = exp(-abs(pt.x) * (7.2 - 2.4 * uClimaxMix)) * smoothstep(0.02, 0.22, uv.y) * smoothstep(0.98, 0.15, uv.y);
  float swirlEnv = exp(-rt * (2.6 - 0.6 * uClimaxMix));
  float hellfire = (columnEnv * 0.72 + swirlEnv * 0.65) * smoothstep(0.18, 0.88, ef1 * 0.55 + ef2 * 0.55) * uBarrageMix;
  vec3 fireTone = mix(colCrimson, mix(colEmber, colHot, smoothstep(0.58, 0.92, ef2)), smoothstep(0.35, 0.82, ef1));
  col += fireTone * hellfire * (0.95 + 0.55 * uClimaxMix + 0.45 * uHitPulse);
  alpha = max(alpha, hellfire * 0.74);

  // 3. Crimson Finger-Pointing Judgment Ray (Origin -> Target)
  float rayMask = exp(-abs(uv.y - mix(0.42, 0.49, clamp((uv.x - 0.38) / 0.36, 0.0, 1.0))) * 46.0)
                * smoothstep(0.32, 0.44, uv.x) * smoothstep(0.84, 0.66, uv.x);
  float rayFlicker = 0.65 + 0.35 * noise(vec2(uv.x * 16.0 - uTime * 14.0, uTime * 6.0));
  col += mix(colCrimson, colHot, 0.55) * rayMask * rayFlicker * (0.45 + 0.55 * uHitPulse) * uBarrageMix;
  alpha = max(alpha, rayMask * 0.56 * uBarrageMix);

  // 4. Radial Heat-Wave Shockwave Ring Expanding From Burning Enemy on Every Hit
  float waveR = 0.05 + (1.0 - uHitPulse) * (0.48 + 0.18 * uClimaxMix);
  float warp = (noise(vec2(angT * 7.0, uTime * 6.5)) - 0.5) * 0.042;
  float ring = exp(-abs(rt - waveR + warp) * 26.0) * uHitPulse * uBarrageMix;
  col += mix(colCrimson, colHot, 0.45 + 0.35 * sin(angT * 4.0 + uHitCount)) * ring * 1.05;
  alpha = max(alpha, ring * 0.66);

  // 5. Shimmering Crimson Ash & Incandescent Ember Brillos
  float brillos = 0.0;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    vec2 bp = vec2(
      fract(0.19 * fi + 0.21 + sin(uTime * 0.28 + fi) * 0.09),
      fract(0.31 * fi + 0.12 + uTime * (0.075 + 0.014 * fi))
    );
    brillos += starGlint(uv * vec2(aspect, 1.0), bp * vec2(aspect, 1.0), 3.4 + mod(fi, 2.0) * 1.4, fi * 2.2);
  }
  col += mix(colEmber, colHot, 0.45) * brillos * (0.62 + 0.42 * uHitPulse);
  alpha = max(alpha, min(0.76, brillos * 0.52));

  float edgeFade = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x)
                 * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y)
                 * enterFade;
  col *= edgeFade;
  alpha *= edgeFade;

  gl_FragColor = vec4(clamp(col, 0.0, 0.98), clamp(alpha, 0.0, 0.78));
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

const PHASE_NUM: Record<FgoCinematicPhase, number> = {
  none: 0,
  cutin: 1,
  truename: 2,
  smashcut: 3,
  barrage: 4,
  climax: 5,
  total: 6,
};

export const HeroCinematicShaderOverlay: React.FC<HeroCinematicShaderOverlayProps> = ({
  variant,
  phase,
  hitCount,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    phase,
    hitCount,
    prevHitCount: hitCount,
    lastHitMs: performance.now() - 1000,
  });

  if (stateRef.current.prevHitCount !== hitCount) {
    stateRef.current.prevHitCount = hitCount;
    if (hitCount > 0) {
      stateRef.current.lastHitMs = performance.now();
    }
  }
  stateRef.current.phase = phase;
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

    const fragSrc =
      variant === 'stariax_abyss'
        ? STARIAX_FRAGMENT_SRC
        : variant === 'midas_gold'
          ? MIDAS_FRAGMENT_SRC
          : variant === 'smurph_draco_storm'
            ? SMURPH_FRAGMENT_SRC
            : variant === 'raxxar_infernal_flames'
              ? RAXXAR_FRAGMENT_SRC
              : GIOVANI_FRAGMENT_SRC;
    const program = createProgram(gl, VERTEX_SRC, fragSrc);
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
    const uPhaseValLoc = gl.getUniformLocation(program, 'uPhaseVal');
    const uBarrageMixLoc = gl.getUniformLocation(program, 'uBarrageMix');
    const uClimaxMixLoc = gl.getUniformLocation(program, 'uClimaxMix');
    const uHitPulseLoc = gl.getUniformLocation(program, 'uHitPulse');
    const uHitCountLoc = gl.getUniformLocation(program, 'uHitCount');

    const startMs = performance.now();
    let lastMs = startMs;
    let smoothBarrage = 0;
    let smoothClimax = 0;
    let smoothPhaseVal = 1;
    let rafId = 0;
    let disposed = false;

    const frame = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const dpr = getVfxCanvasDpr();
      const dw = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const dh = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== dw || canvas.height !== dh) {
        canvas.width = dw;
        canvas.height = dh;
      }

      const st = stateRef.current;
      const targetPhaseVal = PHASE_NUM[st.phase] ?? 1;
      const targetBarrage =
        st.phase === 'barrage' || st.phase === 'climax' || st.phase === 'total' ? 1 : 0;
      const targetClimax = st.phase === 'climax' || st.phase === 'total' ? 1 : 0;

      const lerpRate = 1 - Math.exp(-8.5 * dt);
      smoothPhaseVal += (targetPhaseVal - smoothPhaseVal) * lerpRate;
      smoothBarrage += (targetBarrage - smoothBarrage) * lerpRate;
      smoothClimax += (targetClimax - smoothClimax) * lerpRate;

      const sinceHit = Math.max(0, (nowMs - st.lastHitMs) / 1000);
      const hitPulse = Math.exp(-sinceHit * 4.2);

      gl.viewport(0, 0, dw, dh);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

      if (uTimeLoc) gl.uniform1f(uTimeLoc, (nowMs - startMs) * 0.001);
      if (uResLoc) gl.uniform2f(uResLoc, dw, dh);
      if (uPhaseValLoc) gl.uniform1f(uPhaseValLoc, smoothPhaseVal);
      if (uBarrageMixLoc) gl.uniform1f(uBarrageMixLoc, smoothBarrage);
      if (uClimaxMixLoc) gl.uniform1f(uClimaxMixLoc, smoothClimax);
      if (uHitPulseLoc) gl.uniform1f(uHitPulseLoc, hitPulse);
      if (uHitCountLoc) gl.uniform1f(uHitCountLoc, st.hitCount);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (quadBuffer) gl.deleteBuffer(quadBuffer);
      gl.deleteProgram(program);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    />
  );
};
