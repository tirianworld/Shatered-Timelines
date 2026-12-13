import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

export interface SanctumShaderCanvasProps {
  mode: 'summoning' | 'revealed';
  litOrbCount?: number;
  totalOrbs?: number;
  corePhase?: 'idle' | 'charging' | 'burst';
  rarity?: string;
  overloadTrigger?: number;
  overloadOrbPos?: { xPct: number; yPct: number } | null;
  className?: string;
}

const VERTEX_SHADER_SRC = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision highp float;

  varying vec2 v_uv;

  uniform float u_time;
  uniform vec2 u_resolution;
  uniform float u_mode;        // 0.0 = summoning, 1.0 = revealed
  uniform float u_progress;    // 0.0..1.0 (outer perimeter orbs)
  uniform float u_coreCharge;  // 0.0..1.4 (bottom-center portal)
  uniform float u_burst;       // 0.0..1.0 (clean portal transition / reveal settle)
  uniform float u_highTier;    // 0.0 = R/SR, 1.0 = SSR/UR
  uniform float u_isUR;        // 0.0 = SSR/SR/R, 1.0 = UR
  uniform float u_overload;    // 0.0..1.0 (per-orb overload surge pulse)
  uniform vec2 u_overloadPos;  // normalized uv of active overloading orb
  uniform vec3 u_accentColor;  // rarity tint

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += amp * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  float starSparkleLayer(vec2 uv, float scale, float speed, float time) {
    vec2 gv = uv * scale;
    gv.y -= time * speed;
    vec2 id = floor(gv);
    vec2 f = fract(gv) - 0.5;
    float rnd = hash21(id);
    if (rnd < 0.85) return 0.0;
    vec2 offset = vec2(hash21(id + 13.7), hash21(id + 71.3)) - 0.5;
    vec2 q = f - offset * 0.58;
    float d = length(q);
    float twinkle = 0.45 + 0.55 * sin(time * (3.0 + rnd * 4.2) + rnd * 24.0);
    float core = smoothstep(0.085, 0.008, d);
    float starCross = (exp(-abs(q.x) * 34.0) * exp(-abs(q.y) * 9.0) +
                       exp(-abs(q.y) * 34.0) * exp(-abs(q.x) * 9.0)) * 0.65;
    return (core + starCross * smoothstep(0.24, 0.0, d)) * twinkle;
  }

  float orbitalEllipseRing(vec2 p, vec2 center, float angle, float radius, float squashY, float thickness) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 d = p - center;
    vec2 r = vec2(d.x * c - d.y * s, (d.x * s + d.y * c) * squashY);
    float dist = abs(length(r) - radius);
    return exp(-dist * thickness);
  }

  vec2 radialLightning(vec2 d, float targetAngle, float radiusMax, float time, float seed) {
    float c = cos(targetAngle);
    float s = sin(targetAngle);
    float u = d.x * c + d.y * s;
    float v = -d.x * s + d.y * c;
    if (u < 0.01 || u > radiusMax) return vec2(0.0);
    float t = u / radiusMax;
    float stepT = floor(time * 14.0);
    float jag = (noise(vec2(u * 26.0 - stepT * 1.7, seed * 11.3)) - 0.5) * 0.056 * sin(t * 3.14159);
    jag += (noise(vec2(u * 56.0 + stepT * 2.3, seed * 23.7)) - 0.5) * 0.022;
    float dist = abs(v - jag);
    float env = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.25, t);
    float core = exp(-dist * 220.0);
    float glow = exp(-dist * 34.0) * 0.92;
    return vec2(core, glow) * env;
  }

  // Glowing embers ("ascuas") crackling & drifting along/off UR lightning bolts
  vec2 lightningEmbers(vec2 d, float targetAngle, float radiusMax, float time, float seed) {
    float c = cos(targetAngle);
    float s = sin(targetAngle);
    float u = d.x * c + d.y * s;
    float v = -d.x * s + d.y * c;
    if (u < 0.005 || u > radiusMax * 1.12 || abs(v) > 0.11) return vec2(0.0);

    float t = clamp(u / radiusMax, 0.0, 1.0);
    float stepT = floor(time * 14.0);
    float jag = (noise(vec2(u * 26.0 - stepT * 1.7, seed * 11.3)) - 0.5) * 0.056 * sin(t * 3.14159);
    jag += (noise(vec2(u * 56.0 + stepT * 2.3, seed * 23.7)) - 0.5) * 0.022;

    float dv = v - jag;
    float env = smoothstep(0.0, 0.12, t) * smoothstep(1.12, 0.22, t);

    // Layer 1: tight crackling sparks shooting outward along the bolt
    vec2 g1 = vec2(u * 48.0 - time * 3.8, dv * 48.0);
    vec2 id1 = floor(g1);
    float rnd1 = hash21(id1 + seed * 19.3);
    float e1 = 0.0;
    if (rnd1 > 0.54) {
      vec2 jitter1 = (vec2(hash21(id1 + 4.1), hash21(id1 + 9.7)) - 0.5) * 0.44;
      vec2 f1 = fract(g1) - 0.5 - jitter1;
      float r1 = length(f1);
      float sz1 = mix(0.11, 0.22, hash21(id1 + 21.7));
      float flick1 = 0.45 + 0.55 * sin(time * (12.0 + rnd1 * 14.0) + rnd1 * 37.0);
      e1 = smoothstep(sz1, 0.02, r1) * flick1 * exp(-abs(dv) * 32.0);
    }

    // Layer 2: larger glowing embers drifting outward and upward off the bolt
    vec2 driftD = d - vec2(0.0, time * 0.038);
    float du = driftD.x * c + driftD.y * s;
    float dvDrift = (-driftD.x * s + driftD.y * c) - jag;
    vec2 g2 = vec2(du * 30.0 - time * 2.1, dvDrift * 30.0);
    vec2 id2 = floor(g2);
    float rnd2 = hash21(id2 + seed * 31.7 + 7.4);
    float e2 = 0.0;
    if (rnd2 > 0.62) {
      vec2 jitter2 = (vec2(hash21(id2 + 11.3), hash21(id2 + 17.9)) - 0.5) * 0.40;
      vec2 f2 = fract(g2) - 0.5 - jitter2;
      float r2 = length(f2);
      float sz2 = mix(0.14, 0.26, hash21(id2 + 43.1));
      float flick2 = 0.5 + 0.5 * sin(time * (8.0 + rnd2 * 10.0) + rnd2 * 51.0);
      e2 = smoothstep(sz2, 0.025, r2) * flick2 * exp(-abs(dv) * 18.0);
    }

    return vec2(e1, e2) * env;
  }

  vec3 ssrFrameColor(float phase) {
    float t = fract(phase);
    vec3 c0 = vec3(0.24, 0.95, 1.00); // diamond cyan (marco_ssr)
    vec3 c1 = vec3(0.68, 0.46, 1.00); // iridescent violet
    vec3 c2 = vec3(1.00, 0.40, 0.78); // rose magenta
    vec3 c3 = vec3(0.98, 0.88, 0.50); // champagne gold
    if (t < 0.25) return mix(c0, c1, t * 4.0);
    if (t < 0.50) return mix(c1, c2, (t - 0.25) * 4.0);
    if (t < 0.75) return mix(c2, c3, (t - 0.50) * 4.0);
    return mix(c3, c0, (t - 0.75) * 4.0);
  }

  vec3 urFrameColor(float phase) {
    float t = fract(phase);
    vec3 c0 = vec3(0.92, 0.07, 0.22); // ruby crimson (marco_ur)
    vec3 c1 = vec3(1.00, 0.34, 0.06); // molten fire orange
    vec3 c2 = vec3(1.00, 0.72, 0.18); // forged antique gold
    if (t < 0.333) return mix(c0, c1, t * 3.0);
    if (t < 0.666) return mix(c1, c2, (t - 0.333) * 3.0);
    return mix(c2, c0, (t - 0.666) * 3.0);
  }

  vec3 highTierEnergyColor(float phase, float isUR) {
    return mix(ssrFrameColor(phase), urFrameColor(phase), isUR);
  }

  void main() {
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 uv = v_uv;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    vec3 tealBright = vec3(0.30, 0.96, 0.88);
    vec3 aquaDeep   = vec3(0.05, 0.48, 0.54);
    vec3 whiteCore  = vec3(0.97, 1.0, 1.0);

    vec3 col = vec3(0.0);
    float alpha = 0.0;

    if (u_mode < 0.5) {
      // ==========================================================
      // MODE 0: SUMMONING SANCTUARY (OUTER ORBS -> BOTTOM PORTAL)
      // ==========================================================
      vec2 wheelCenter = (vec2(0.5019, 0.6119) - 0.5) * vec2(aspect, 1.0);
      vec2 portalCenter = (vec2(0.5013, 0.4135) - 0.5) * vec2(aspect, 1.0);

      vec2 dw = p - wheelCenter;
      float rw = length(dw);

      vec2 dp = p - portalCenter;
      float rp = length(dp);

      // 1. Atmospheric sanctuary mist (wheel center remains clean)
      float mist = fbm(p * 3.0 + vec2(u_time * 0.05, -u_time * 0.16));
      float floorFade = smoothstep(0.48, 0.06, abs(uv.y - 0.36));
      float wheelClearMask = smoothstep(0.14, 0.28, rw);
      float mistIntensity = (0.08 + 0.18 * u_progress) * floorFade * wheelClearMask;
      col += aquaDeep * mist * mistIntensity;
      alpha += mist * mistIntensity * 0.48;

      // 2. Crisp thin luminous ring strictly along the outer carved perimeter
      float outerOnly = smoothstep(0.185, 0.215, rw);
      float ringGlow = exp(-abs(rw - 0.236) * 44.0) * outerOnly * (0.08 + 0.48 * u_progress);
      vec3 tierCycle = highTierEnergyColor(atan(dw.y, dw.x) / 6.28318 + u_time * 0.24, u_isUR);
      vec3 ringTint = mix(tealBright, tierCycle, clamp((u_progress - 0.5) * 2.0, 0.0, 0.85) * max(u_coreCharge, u_highTier));
      col += ringTint * ringGlow;
      alpha += ringGlow * 0.72;

      // 2b. Astral Clock / Wheel Thermal Overheat (UR only — clean forged-ember ring, no superlight bloom)
      if (u_isUR > 0.5 && (u_progress > 0.04 || u_coreCharge > 0.02 || u_overload > 0.02)) {
        float aw = atan(dw.y, dw.x);
        float heat = clamp(u_progress * 0.66 + u_coreCharge * 0.26 + u_overload * 0.18, 0.0, 0.90);
        float thermalTurb = fbm(dw * 14.0 + vec2(u_time * 1.4, -u_time * 1.1));
        float pulseWave = 0.78 + 0.22 * sin(u_time * (6.0 + heat * 4.0) - rw * 34.0);
        float rimBand = exp(-abs(rw - 0.236) * 48.0);
        float innerRim = exp(-abs(rw - 0.204) * 68.0) * (0.25 + 0.42 * heat);
        float spokesMask = smoothstep(0.165, 0.185, rw) * smoothstep(0.252, 0.232, rw);
        float spokes = pow(max(0.0, cos((aw - 1.5708) * 11.0)), 26.0) * spokesMask * (0.22 + 0.52 * heat);
        float heatField = (rimBand * (0.55 + 0.45 * thermalTurb) + innerRim + spokes) * pulseWave * heat;
        vec3 heatOuter = urFrameColor(aw / 6.28318 + u_time * 0.26 + thermalTurb * 0.16);
        vec3 heatHot = mix(heatOuter, vec3(1.0, 0.62, 0.24), clamp(heat * 0.24 * thermalTurb, 0.0, 0.30));
        col += heatHot * heatField * 0.52;
        alpha += heatField * 0.44;
      }

      // 3. Bottom-center portal radiance + anamorphic flare + harmonic wave
      if (u_coreCharge > 0.01) {
        float charge = min(u_coreCharge, 1.0);
        float halo = exp(-rp * mix(10.5, 5.4, charge)) * 0.64;
        float coreRing = exp(-abs(rp - mix(0.04, 0.095, charge)) * 46.0) * 0.54;
        float lensFlare = exp(-abs(dp.y) * 48.0) * exp(-abs(dp.x) * 4.5) * 0.58;
        vec3 tierPortalCol = highTierEnergyColor(atan(dp.y, dp.x) / 6.28318 + u_time * 0.35, u_isUR);
        vec3 portalTint = mix(tealBright, tierPortalCol, u_highTier * clamp(0.45 + u_burst * 0.45, 0.0, 0.92));
        float chargeGlow = (halo + coreRing + lensFlare) * charge;
        col += mix(portalTint, whiteCore, exp(-rp * 16.0) * 0.55) * chargeGlow;
        alpha += chargeGlow * 0.74;
      }

      // 4. Clean double-wave portal eruption bloom into hero reveal
      if (u_burst > 0.001) {
        float bloom = exp(-rp * mix(6.5, 1.3, u_burst)) * u_burst * (0.8 + 0.35 * u_highTier);
        float shock1 = exp(-abs(rp - u_burst * 0.68) * 34.0) * (1.0 - u_burst * 0.5) * (0.78 + 0.35 * u_highTier);
        float shock2 = exp(-abs(rp - u_burst * 0.42) * 28.0) * (1.0 - u_burst * 0.4) * (0.52 + 0.32 * u_highTier);
        vec3 tierBurstCol = highTierEnergyColor(atan(dp.y, dp.x) / 6.28318 + u_time * 0.4, u_isUR);
        vec3 burstColor = mix(tealBright, tierBurstCol, 0.38 + 0.54 * u_highTier);
        col += mix(burstColor, whiteCore, 0.42) * (bloom + shock1 + shock2);
        alpha += (bloom + shock1 + shock2) * 0.85;
      }

      // 5. SSR/UR crackling arcane lightning bolts & embers (UR) erupting from the portal
      if (u_highTier > 0.5 && (u_coreCharge > 0.05 || u_burst > 0.01)) {
        float boltPower = clamp(u_coreCharge * 0.78 + u_burst * 1.15, 0.0, 1.35);
        float flick = 0.55 + 0.45 * sin(u_time * 36.0);
        vec3 bCol1 = highTierEnergyColor(0.05 + u_time * 0.38, u_isUR);
        vec3 bCol2 = highTierEnergyColor(0.32 + u_time * 0.38, u_isUR);
        vec3 bCol3 = highTierEnergyColor(0.60 + u_time * 0.38, u_isUR);
        vec3 bCol4 = highTierEnergyColor(0.84 + u_time * 0.38, u_isUR);
        vec3 boltCore = mix(vec3(0.95, 0.99, 1.0), vec3(1.0, 0.76, 0.48), u_isUR);

        float a1 = 0.42 + 0.14 * sin(u_time * 7.0);
        float a2 = 1.18 + 0.12 * cos(u_time * 8.3);
        float a3 = 1.98 - 0.14 * sin(u_time * 6.4);
        float a4 = 2.72 + 0.13 * cos(u_time * 9.1);
        float a5 = -0.58 + 0.15 * sin(u_time * 7.8);
        float a6 = -2.56 - 0.15 * cos(u_time * 8.6);

        vec2 pBolt1 = radialLightning(dp, a1, 0.36, u_time, 1.1);
        vec2 pBolt2 = radialLightning(dp, a2, 0.42, u_time, 2.4);
        vec2 pBolt3 = radialLightning(dp, a3, 0.42, u_time, 3.7);
        vec2 pBolt4 = radialLightning(dp, a4, 0.36, u_time, 4.9);
        vec2 pBolt5 = radialLightning(dp, a5, 0.28, u_time, 6.2);
        vec2 pBolt6 = radialLightning(dp, a6, 0.28, u_time, 7.5);

        vec3 boltGlowRgb =
          bCol1 * (pBolt1.y + pBolt5.y) +
          bCol2 * pBolt2.y +
          bCol3 * pBolt3.y +
          bCol4 * (pBolt4.y + pBolt6.y);
        float boltCoreSum = pBolt1.x + pBolt2.x + pBolt3.x + pBolt4.x + pBolt5.x + pBolt6.x;
        float boltGlowSum = pBolt1.y + pBolt2.y + pBolt3.y + pBolt4.y + pBolt5.y + pBolt6.y;

        float ap = atan(dp.y, dp.x);
        float rays = pow(max(0.0, sin(ap * 10.0 + u_time * 1.8)), 7.0) * exp(-rp * 3.8) * boltPower;
        vec3 rayCol = highTierEnergyColor(ap / 6.28318 + u_time * 0.22, u_isUR);
        col += ((boltGlowRgb + boltCore * boltCoreSum * 0.9) * flick * 0.95 + rayCol * rays * 0.88) * boltPower;
        alpha += ((boltCoreSum + boltGlowSum * 0.75) * flick * 0.7 + rays * 0.62) * boltPower;

        if (u_isUR > 0.5) {
          vec2 pe =
            lightningEmbers(dp, a1, 0.36, u_time, 1.1) +
            lightningEmbers(dp, a2, 0.42, u_time, 2.4) +
            lightningEmbers(dp, a3, 0.42, u_time, 3.7) +
            lightningEmbers(dp, a4, 0.36, u_time, 4.9) +
            lightningEmbers(dp, a5, 0.28, u_time, 6.2) +
            lightningEmbers(dp, a6, 0.28, u_time, 7.5);
          vec3 emberCol = vec3(1.0, 0.78, 0.24) * pe.x + vec3(1.0, 0.34, 0.06) * pe.y;
          col += emberCol * 1.15 * boltPower;
          alpha += (pe.x * 0.85 + pe.y * 0.75) * boltPower;
        }
      }

      // 5b. SSR/UR per-orb overload shockwave, electric discharge & embers (UR) radiating from current orb
      if (u_highTier > 0.5 && u_overload > 0.005) {
        vec2 orbCenter = (u_overloadPos - 0.5) * vec2(aspect, 1.0);
        vec2 do_v = p - orbCenter;
        float ro = length(do_v);
        float orbFlash = exp(-ro * 15.0) * u_overload * 0.82;
        float orbShock = exp(-abs(ro - (1.0 - u_overload) * 0.24) * 50.0) * u_overload * 0.98;
        float toPortal = atan(portalCenter.y - orbCenter.y, portalCenter.x - orbCenter.x);
        float ao = atan(do_v.y, do_v.x);

        vec3 obCol1 = highTierEnergyColor(0.04 + u_time * 0.45, u_isUR);
        vec3 obCol2 = highTierEnergyColor(0.29 + u_time * 0.45, u_isUR);
        vec3 obCol3 = highTierEnergyColor(0.56 + u_time * 0.45, u_isUR);
        vec3 obCol4 = highTierEnergyColor(0.81 + u_time * 0.45, u_isUR);
        vec3 obCoreCol = mix(vec3(0.95, 0.99, 1.0), vec3(1.0, 0.74, 0.44), u_isUR);

        float oa1 = toPortal + 0.08 * sin(u_time * 18.0);
        float or1 = length(portalCenter - orbCenter);
        vec2 ob1 = radialLightning(do_v, oa1, or1, u_time, 1.9);
        vec2 ob2 = radialLightning(do_v, toPortal + 0.72, 0.19, u_time, 2.5);
        vec2 ob3 = radialLightning(do_v, toPortal - 0.72, 0.19, u_time, 3.8);
        vec2 ob4 = radialLightning(do_v, toPortal + 1.65, 0.17, u_time, 5.1);
        vec2 ob5 = radialLightning(do_v, toPortal - 1.65, 0.17, u_time, 6.4);
        vec2 ob6 = radialLightning(do_v, toPortal + 3.14, 0.16, u_time, 7.9);

        float flickOrb = 0.65 + 0.35 * sin(u_time * 40.0);
        vec3 ovBoltGlow =
          obCol1 * (ob1.y * 1.15 + ob6.y) +
          obCol2 * ob2.y +
          obCol3 * (ob3.y + ob5.y) +
          obCol4 * ob4.y;
        float obCoreSum = ob1.x + ob2.x + ob3.x + ob4.x + ob5.x + ob6.x;
        float obGlowSum = ob1.y + ob2.y + ob3.y + ob4.y + ob5.y + ob6.y;

        vec3 ovRingCol = highTierEnergyColor(ao / 6.28318 + u_time * 0.5, u_isUR);
        vec3 ovFlashCol = mix(ovRingCol, vec3(0.95, 0.24, 0.04), u_isUR);
        col += (ovBoltGlow * 1.2 + obCoreCol * obCoreSum * 0.88) * flickOrb * u_overload
             + ovFlashCol * orbFlash * mix(1.0, 0.55, u_isUR)
             + ovRingCol * orbShock;
        alpha += orbFlash * mix(0.72, 0.48, u_isUR) + orbShock * 0.84 + (obCoreSum * 0.85 + obGlowSum * 0.75) * flickOrb * u_overload;

        if (u_isUR > 0.5) {
          vec2 oe =
            lightningEmbers(do_v, oa1, or1, u_time, 1.9) +
            lightningEmbers(do_v, toPortal + 0.72, 0.19, u_time, 2.5) +
            lightningEmbers(do_v, toPortal - 0.72, 0.19, u_time, 3.8) +
            lightningEmbers(do_v, toPortal + 1.65, 0.17, u_time, 5.1) +
            lightningEmbers(do_v, toPortal - 1.65, 0.17, u_time, 6.4) +
            lightningEmbers(do_v, toPortal + 3.14, 0.16, u_time, 7.9);
          float emberEnv = smoothstep(0.005, 0.14, u_overload) * (0.35 + 0.65 * u_overload);
          vec3 obEmberCol = vec3(1.0, 0.80, 0.26) * oe.x + vec3(1.0, 0.32, 0.06) * oe.y;
          col += obEmberCol * 1.2 * emberEnv;
          alpha += (oe.x * 0.85 + oe.y * 0.75) * emberEnv;
        }
      }

      // 6. Fine 4-point star embers (densified for SSR/UR)
      float sparks = starSparkleLayer(p + vec2(0.0, 0.15), 7.6, 0.44 + u_coreCharge * 0.3, u_time) * 0.85 +
                     starSparkleLayer(p + vec2(1.4, 0.5), 11.8, 0.68 + u_coreCharge * 0.38, u_time) * 0.65;
      float sparkAmp = (0.2 + 0.44 * u_progress + 0.34 * u_coreCharge + 0.28 * u_highTier * u_coreCharge) * smoothstep(0.11, 0.20, rw);
      vec3 sparkTierCol = highTierEnergyColor(atan(dw.y, dw.x) / 6.28318 + u_time * 0.3, u_isUR);
      col += mix(tealBright, mix(whiteCore, sparkTierCol, u_highTier * 0.72), 0.58) * sparks * sparkAmp;
      alpha += sparks * sparkAmp * 0.72;
    } else {
      // ==========================================================
      // MODE 1: AAA HERO / ITEM REVEALED STAGE
      // ==========================================================
      vec2 heroCenter = (vec2(0.50, 0.57) - 0.5) * vec2(aspect, 1.0);
      vec2 dh = p - heroCenter;
      float rh = length(dh);
      float ah = atan(dh.y, dh.x);

      // 1. Sweeping 3D-tilted holographic orbital rings around stage (FGO/AAA style)
      float orb1 = orbitalEllipseRing(p, heroCenter - vec2(0.0, 0.08), 0.16, 0.38, 3.1, 36.0);
      float orb2 = orbitalEllipseRing(p, heroCenter - vec2(0.0, 0.09), -0.14, 0.44, 3.4, 42.0);
      float orbSweep1 = 0.55 + 0.45 * sin(ah * 2.0 + u_time * 2.1);
      float orbSweep2 = 0.55 + 0.45 * cos(ah * 3.0 - u_time * 1.7);
      vec3 tierAuraSweep = highTierEnergyColor(ah / 6.28318 + u_time * 0.25, u_isUR);
      vec3 orbitalCol = mix(tealBright, mix(u_accentColor, tierAuraSweep, u_highTier), 0.45 + 0.42 * u_highTier);
      float orbBoost = 1.0 + 0.55 * u_highTier;
      col += orbitalCol * (orb1 * orbSweep1 * 0.42 + orb2 * orbSweep2 * 0.32) * orbBoost;
      alpha += (orb1 * orbSweep1 * 0.4 + orb2 * orbSweep2 * 0.3) * orbBoost;

      // 2. Soft sanctuary vertical light pillar + radiating speed-rays on impact
      float rayNoise = fbm(vec2(p.x * 3.2 + u_time * 0.04, p.y * 1.1 - u_time * 0.08));
      float pillar = exp(-abs(p.x) * mix(4.2, 2.7, u_highTier)) * smoothstep(-0.48, 0.46, p.y);
      float speedRays = pow(max(0.0, sin(ah * 14.0 + u_time * 0.9)), mix(6.0, 4.2, u_highTier))
                      * exp(-rh * mix(3.6, 2.2, u_highTier))
                      * (0.14 + 0.26 * u_highTier + (0.52 + 0.48 * u_highTier) * u_burst);
      float softVeil = pillar * (0.20 + 0.16 * u_highTier + 0.16 * rayNoise);
      col += mix(tealBright, mix(u_accentColor, tierAuraSweep, u_highTier), 0.5 + 0.32 * u_highTier) * (softVeil + speedRays);
      alpha += (softVeil + speedRays) * 0.78;

      // 3. Clean thin arcane aura ring framing the portrait
      float auraRing = exp(-abs(rh - 0.238) * mix(32.0, 24.0, u_highTier));
      float shimmer = 0.72 + 0.28 * sin(ah * 4.0 - u_time * 1.5);
      vec3 auraCol = mix(tealBright, mix(u_accentColor, tierAuraSweep, u_highTier), 0.58 + 0.32 * u_highTier);
      col += auraCol * auraRing * shimmer * (0.58 + 0.34 * u_highTier);
      alpha += auraRing * shimmer * (0.56 + 0.26 * u_highTier);

      // 4. SSR/UR crackling lightning arcs & embers (UR) radiating behind hero
      if (u_highTier > 0.5) {
        vec3 hbCol1 = highTierEnergyColor(0.05 + u_time * 0.32, u_isUR);
        vec3 hbCol2 = highTierEnergyColor(0.30 + u_time * 0.32, u_isUR);
        vec3 hbCol3 = highTierEnergyColor(0.58 + u_time * 0.32, u_isUR);
        vec3 hbCol4 = highTierEnergyColor(0.82 + u_time * 0.32, u_isUR);
        vec3 heroCoreCol = mix(vec3(0.95, 0.99, 1.0), vec3(1.0, 0.74, 0.44), u_isUR);
        float flashEnv = 0.35 + 0.95 * u_burst;

        float ha1 = 0.35 + 0.18 * sin(u_time * 6.1);
        float ha2 = 1.15 - 0.16 * cos(u_time * 7.4);
        float ha3 = 2.02 + 0.17 * sin(u_time * 5.8);
        float ha4 = 2.78 - 0.15 * cos(u_time * 8.2);
        float ha5 = -0.45 + 0.16 * cos(u_time * 6.9);
        float ha6 = -2.68 - 0.16 * sin(u_time * 7.7);

        vec2 hb1 = radialLightning(dh, ha1, 0.46, u_time, 1.3);
        vec2 hb2 = radialLightning(dh, ha2, 0.50, u_time, 2.9);
        vec2 hb3 = radialLightning(dh, ha3, 0.50, u_time, 4.1);
        vec2 hb4 = radialLightning(dh, ha4, 0.46, u_time, 5.7);
        vec2 hb5 = radialLightning(dh, ha5, 0.40, u_time, 7.2);
        vec2 hb6 = radialLightning(dh, ha6, 0.40, u_time, 8.8);
        float flickHero = 0.55 + 0.45 * sin(u_time * 32.0);
        vec3 heroBoltRgb =
          hbCol1 * (hb1.y + hb5.y) +
          hbCol2 * hb2.y +
          hbCol3 * hb3.y +
          hbCol4 * (hb4.y + hb6.y) +
          heroCoreCol * (hb1.x + hb2.x + hb3.x + hb4.x + hb5.x + hb6.x) * 0.88;
        float hbSum = hb1.x + hb2.x + hb3.x + hb4.x + hb5.x + hb6.x;
        float hgSum = hb1.y + hb2.y + hb3.y + hb4.y + hb5.y + hb6.y;
        col += heroBoltRgb * flickHero * flashEnv * 0.95;
        alpha += (hbSum * 0.8 + hgSum * 0.68) * flickHero * flashEnv * 0.72;

        if (u_isUR > 0.5) {
          vec2 he =
            lightningEmbers(dh, ha1, 0.46, u_time, 1.3) +
            lightningEmbers(dh, ha2, 0.50, u_time, 2.9) +
            lightningEmbers(dh, ha3, 0.50, u_time, 4.1) +
            lightningEmbers(dh, ha4, 0.46, u_time, 5.7) +
            lightningEmbers(dh, ha5, 0.40, u_time, 7.2) +
            lightningEmbers(dh, ha6, 0.40, u_time, 8.8);
          vec3 heroEmberCol = vec3(1.0, 0.78, 0.24) * he.x + vec3(1.0, 0.34, 0.06) * he.y;
          col += heroEmberCol * 1.05 * flashEnv;
          alpha += (he.x * 0.8 + he.y * 0.7) * flashEnv;
        }
      }

      // 5. Center radiance + crisp horizontal anamorphic lens flare
      float centerGlow = exp(-rh * 5.0) * (0.24 + 0.16 * u_highTier);
      float anamorphic = exp(-abs(dh.y) * 38.0) * exp(-abs(dh.x) * 3.6) * (0.2 + 0.22 * u_highTier + (0.65 + 0.45 * u_highTier) * u_burst);
      col += mix(mix(u_accentColor, tierAuraSweep, u_highTier), whiteCore, 0.55) * (centerGlow + anamorphic);
      alpha += (centerGlow + anamorphic) * 0.78;

      // 6. Dual entry shockwave rings
      if (u_burst > 0.001) {
        float waveR = (1.0 - u_burst) * 0.72;
        float wave = exp(-abs(rh - waveR) * 28.0) * u_burst * (0.82 + 0.35 * u_highTier);
        col += mix(tealBright, mix(u_accentColor, tierAuraSweep, u_highTier), 0.58 + 0.3 * u_highTier) * wave;
        alpha += wave * 0.78;
      }

      // 7. Sharp 4-point astral starlight motes
      float motes = starSparkleLayer(p, 6.8, 0.34, u_time) * (0.85 + 0.45 * u_highTier) +
                    starSparkleLayer(p + vec2(2.1, 0.7), 10.8, 0.54, u_time) * (0.65 + 0.45 * u_highTier);
      col += mix(tealBright, mix(mix(u_accentColor, tierAuraSweep, u_highTier), whiteCore, 0.3), 0.52 + 0.35 * u_highTier) * motes * (0.72 + 0.38 * u_highTier);
      alpha += motes * (0.62 + 0.28 * u_highTier);
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.35), clamp(alpha, 0.0, 0.88));
  }
`;

const getRarityAccentVec3 = (rarity?: string): [number, number, number] => {
  switch (rarity) {
    case 'UR':
      return [1.0, 0.22, 0.16];
    case 'SSR':
      return [0.72, 0.56, 1.0];
    case 'SR':
      return [0.38, 0.72, 1.0];
    default:
      return [0.34, 0.96, 0.88];
  }
};

export const SanctumShaderCanvas: React.FC<SanctumShaderCanvasProps> = ({
  mode,
  litOrbCount = 0,
  totalOrbs = 11,
  corePhase = 'idle',
  rarity = 'R',
  overloadTrigger = 0,
  overloadOrbPos = null,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const propsRef = useRef({
    mode,
    litOrbCount,
    totalOrbs,
    corePhase,
    rarity,
    overloadTrigger,
    overloadOrbPos,
    prefersReducedMotion: Boolean(prefersReducedMotion),
  });
  propsRef.current = {
    mode,
    litOrbCount,
    totalOrbs,
    corePhase,
    rarity,
    overloadTrigger,
    overloadOrbPos,
    prefersReducedMotion: Boolean(prefersReducedMotion),
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vert = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const frag = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_position');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uMode = gl.getUniformLocation(program, 'u_mode');
    const uProgress = gl.getUniformLocation(program, 'u_progress');
    const uCoreCharge = gl.getUniformLocation(program, 'u_coreCharge');
    const uBurst = gl.getUniformLocation(program, 'u_burst');
    const uHighTier = gl.getUniformLocation(program, 'u_highTier');
    const uIsUR = gl.getUniformLocation(program, 'u_isUR');
    const uOverload = gl.getUniformLocation(program, 'u_overload');
    const uOverloadPos = gl.getUniformLocation(program, 'u_overloadPos');
    const uAccentColor = gl.getUniformLocation(program, 'u_accentColor');

    gl.useProgram(program);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    let rafId = 0;
    const startTs = performance.now();
    let prevTs = startTs;
    let smoothProgress = 0;
    let smoothCharge = 0;
    let smoothBurst = mode === 'revealed' ? 1.0 : 0.0;
    let smoothOverload = 0;
    let lastOverloadTrigger = propsRef.current.overloadTrigger;
    let lastMode = mode;

    const syncSize = () => {
      const dpr = getVfxCanvasDpr();
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round((rect.width || 407) * dpr));
      const targetH = Math.max(1, Math.round((rect.height || 792) * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    syncSize();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) / 1000));
      prevTs = now;

      const cur = propsRef.current;
      if (cur.mode !== lastMode) {
        lastMode = cur.mode;
        if (cur.mode === 'revealed') {
          smoothBurst = 1.0;
          smoothOverload = 0.0;
        } else {
          smoothBurst = 0.0;
          smoothCharge = 0.0;
          smoothProgress = 0.0;
          smoothOverload = 0.0;
        }
      }

      if (cur.overloadTrigger !== lastOverloadTrigger) {
        lastOverloadTrigger = cur.overloadTrigger;
        if (cur.overloadTrigger > 0) {
          smoothOverload = 1.0;
        }
      } else {
        smoothOverload = Math.max(0, smoothOverload - dt * 1.25);
      }

      const targetProgress = Math.max(0, Math.min(1, cur.litOrbCount / Math.max(1, cur.totalOrbs)));
      const targetCharge =
        cur.corePhase === 'burst' ? 1.35 : cur.corePhase === 'charging' ? 1.0 : 0.0;

      smoothProgress += (targetProgress - smoothProgress) * Math.min(1, dt * 10);
      smoothCharge += (targetCharge - smoothCharge) * Math.min(1, dt * 8);

      if (cur.mode === 'summoning') {
        const targetBurst = cur.corePhase === 'burst' ? 1.0 : 0.0;
        smoothBurst += (targetBurst - smoothBurst) * Math.min(1, dt * 7.5);
      } else {
        smoothBurst = Math.max(0, smoothBurst - dt * 1.5);
      }

      syncSize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const elapsed = cur.prefersReducedMotion ? 1.2 : (now - startTs) / 1000;
      const accent = getRarityAccentVec3(cur.rarity);
      const isHighTierVal = cur.rarity === 'SSR' || cur.rarity === 'UR' ? 1.0 : 0.0;
      const isURVal = cur.rarity === 'UR' ? 1.0 : 0.0;
      const ovX = cur.overloadOrbPos ? cur.overloadOrbPos.xPct / 100 : 0.5013;
      const ovY = cur.overloadOrbPos ? 1.0 - cur.overloadOrbPos.yPct / 100 : 0.4135;

      gl.useProgram(program);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uMode, cur.mode === 'revealed' ? 1.0 : 0.0);
      gl.uniform1f(uProgress, smoothProgress);
      gl.uniform1f(uCoreCharge, smoothCharge);
      gl.uniform1f(uBurst, smoothBurst);
      gl.uniform1f(uHighTier, isHighTierVal);
      gl.uniform1f(uIsUR, isURVal);
      gl.uniform1f(uOverload, smoothOverload);
      gl.uniform2f(uOverloadPos, ovX, ovY);
      gl.uniform3f(uAccentColor, accent[0], accent[1], accent[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!cur.prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, [mode, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
};
