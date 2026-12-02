import { getVfxCanvasDpr } from '../utils/canvasDpr';
import {
  clamp,
  DEG2RAD,
  evalMinMaxCurve,
  evalMinMaxGradient,
  fastNoise3,
  lerp,
  quatFromUnityEuler,
  quatMul,
  quatNormalize,
  quatRotateVec3,
  type Quat,
  type Rgba,
  type Vec3,
} from './jmoCfxrMath';
import type {
  JmoSpawnOptions,
  UnityEmitterNode,
  UnityMaterialAsset,
  UnityMeshAsset,
  UnityPrefabAsset,
} from './jmoCfxrTypes';

interface LoadedCfxrBundle {
  prefabs: Record<string, UnityPrefabAsset>;
  materials: Record<string, UnityMaterialAsset>;
  meshes: Record<string, UnityMeshAsset>;
}

let cachedBundlePromise: Promise<LoadedCfxrBundle> | null = null;
let cachedBundleSync: LoadedCfxrBundle | null = null;

export function preloadJmoCfxrBundle(): Promise<LoadedCfxrBundle> {
  if (!cachedBundlePromise) {
    cachedBundlePromise = Promise.all([
      fetch('/assets/jmo_cfxr/prefabs.json').then((r) => r.json()),
      fetch('/assets/jmo_cfxr/materials.json').then((r) => r.json()),
      fetch('/assets/jmo_cfxr/meshes.json').then((r) => r.json()),
    ]).then(([prefabs, materials, meshes]) => {
      const bundle: LoadedCfxrBundle = {
        prefabs,
        materials,
        meshes: {
          ...meshes,
          ...buildBuiltinUnityMeshes(),
        },
      };
      cachedBundleSync = bundle;
      return bundle;
    });
  }
  return cachedBundlePromise;
}

function buildBuiltinUnityMeshes(): Record<string, UnityMeshAsset> {
  // Unity Quad (-0.5..0.5 XY)
  const quad: UnityMeshAsset = {
    pos: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
    norm: [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1],
    uv: [0, 0, 1, 0, 1, 1, 0, 1],
    idx: [0, 1, 2, 0, 2, 3],
  };

  // Unity Plane (10x10 XZ -> normalized 1x1 XZ for particles)
  const plane: UnityMeshAsset = {
    pos: [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5],
    norm: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    uv: [0, 0, 1, 0, 1, 1, 0, 1],
    idx: [0, 2, 1, 0, 3, 2],
  };

  // Unity UV Sphere (radius 0.5, 16x12)
  const sPos: number[] = [];
  const sNorm: number[] = [];
  const sUv: number[] = [];
  const sIdx: number[] = [];
  const segU = 16;
  const segV = 12;
  for (let iy = 0; iy <= segV; iy++) {
    const v = iy / segV;
    const phi = v * Math.PI;
    for (let ix = 0; ix <= segU; ix++) {
      const u = ix / segU;
      const theta = u * Math.PI * 2;
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);
      sPos.push(nx * 0.5, ny * 0.5, nz * 0.5);
      sNorm.push(nx, ny, nz);
      sUv.push(u, 1 - v);
    }
  }
  for (let iy = 0; iy < segV; iy++) {
    for (let ix = 0; ix < segU; ix++) {
      const a = iy * (segU + 1) + ix;
      const b = a + segU + 1;
      sIdx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const sphere: UnityMeshAsset = { pos: sPos, norm: sNorm, uv: sUv, idx: sIdx };

  // Unity Cube (1x1x1)
  const cPos = [
    -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
    0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5,
    -0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
    -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5,
    0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5,
    -0.5, -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, -0.5,
  ];
  const cNorm = [
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
    0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
    0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
    0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
    1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
    -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
  ];
  const cUv: number[] = [];
  const cIdx: number[] = [];
  for (let f = 0; f < 6; f++) {
    cUv.push(0, 0, 1, 0, 1, 1, 0, 1);
    const b = f * 4;
    cIdx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const cube: UnityMeshAsset = { pos: cPos, norm: cNorm, uv: cUv, idx: cIdx };

  return {
    builtin_quad: quad,
    builtin_plane: plane,
    builtin_sphere: sphere,
    builtin_cube: cube,
    builtin_cylinder: sphere,
  };
}

// ============================================================================
// GLSL 300 ES SHADERS — DIRECT 1:1 PORT OF CFXR.cginc & CFXR_PASSES.cginc
// ============================================================================

const PARTICLE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 aUvRand;
layout(location = 4) in vec4 aCustom1;
layout(location = 5) in vec4 aSecondColor;

uniform vec4 uCamParams; // x = fovScale / aspect, y = fovScale, z = camDist, w = nearFarScale

out vec4 vColor;
out vec4 vUvRand;
out vec4 vCustom1;
out vec4 vSecondColor;
out vec3 vNormal;

void main() {
  // Unity left-handed (+X right, +Y up, +Z into screen), camera at (0, 0, -camDist) looking +Z
  float vz = max(0.25, aPos.z + uCamParams.z);
  float clipX = aPos.x * uCamParams.x;
  float clipY = aPos.y * uCamParams.y;
  float nearZ = 0.25;
  float farZ = 120.0;
  float clipZ = (vz * (farZ + nearZ) - 2.0 * farZ * nearZ) / (farZ - nearZ);
  gl_Position = vec4(clipX, clipY, clipZ, vz);

  vColor = aColor;
  vUvRand = aUvRand;
  vCustom1 = aCustom1;
  vSecondColor = aSecondColor;
  vNormal = aNormal;
}
`;

const PARTICLE_FS = `#version 300 es
precision highp float;

in vec4 vColor;
in vec4 vUvRand;
in vec4 vCustom1;
in vec4 vSecondColor;
in vec3 vNormal;

uniform sampler2D uMainTex;
uniform sampler2D uDissolveTex;
uniform sampler2D uDistortTex;
uniform sampler2D uOverlayTex;
uniform sampler2D uSecondColorTex;

uniform float uTime;
uniform int uShaderKind;       // 0=ubershader, 1=glow, 2=ring, 3=distortion
uniform int uBlendMode;        // 0=alpha, 1=additive, 2=premultiply, 3=modulate
uniform int uSingleChannel;
uniform float uHdrMultiply;
uniform vec4 uMainTexST;

uniform int uDissolve;
uniform float uDissolveSmooth;
uniform int uDissolveUvX;
uniform int uDoubleDissolve;
uniform int uInvertDissolve;
uniform vec4 uDissolveTexST;
uniform vec2 uDissolveScroll;

uniform int uUvDistort;
uniform int uUv2Distort;
uniform int uUvDistortAdd;
uniform int uFadeAlongU;
uniform float uDistort;
uniform vec4 uDistortScroll;

uniform int uOverlayMode;      // 0=off, 1=1x, 2=2x
uniform int uOverlayBlend;     // 0=rgba, 1=rgb, 2=a
uniform vec4 uOverlayScroll;

uniform int uSecondColor;
uniform float uSecondColorSmooth;
uniform int uFlipbookBlend;

uniform int uLighting;
uniform vec3 uShadowColor;
uniform float uDirectRamp;
uniform float uIndirectMix;

uniform int uAlphaClip;
uniform float uCutoff;

uniform float uGlowPow;
uniform float uGlowMin;
uniform float uGlowMax;
uniform float uMaxValue;
uniform float uRingTopOffset;

out vec4 fragColor;

float linearToGammaApprox(float val) {
  return max(1.055 * pow(max(val, 0.0001), 0.416666667) - 0.055, 0.0);
}

float hdrBoostGain(float mult) {
  if (mult <= 0.0) return 1.0;
  float g = linearToGammaApprox(mult);
  return 1.0 + clamp((g - 1.0) * 0.32, 0.0, 0.85);
}

void main() {
  if (uShaderKind == 3) {
    // Screen distortion particles are subtle refraction ripples — skip opaque color draw
    discard;
  }

  vec3 particleColor = vec3(1.0);
  float particleAlpha = 1.0;
  float dissolveVal = 0.0;
  float dissolveTime = 0.0;
  float doubleDissolveWidth = 0.0;

  if (uShaderKind == 1) {
    // ================================================================
    // CFXR PROCEDURAL GLOW (CFXR_PASSES.cginc L693-736)
    // Exact Unity formula (supports both standard & inverted shockwave glow!)
    // ================================================================
    vec2 uvm = vUvRand.xy - 0.5;
    float glow = clamp(1.0 - dot(uvm, uvm) * 4.0, 0.0, 1.0);
    glow = pow(max(glow, 0.0001), uGlowPow);
    glow = clamp(mix(uGlowMin, uGlowMax, glow), 0.0, uMaxValue) * clamp(glow * 30.0, 0.0, 1.0);
    vec4 mainTex = vec4(1.0, 1.0, 1.0, glow);

    if (uHdrMultiply > 0.0) {
      mainTex.rgb *= hdrBoostGain(uHdrMultiply);
    }
    particleColor = mainTex.rgb * vColor.rgb;
    particleAlpha = mainTex.a * vColor.a;

    if (uDissolve > 0) {
      dissolveVal = texture(uDissolveTex, vUvRand.xy).r;
      dissolveVal = uInvertDissolve <= 0 ? (1.0 - dissolveVal) : dissolveVal;
      dissolveTime = vCustom1.x;
    }
  } else if (uShaderKind == 2) {
    // ================================================================
    // CFXR PROCEDURAL RING (CFXR_PASSES.cginc L1095-1153)
    // vSecondColor carries ringData: x=b, y=t, z=smooth, w=rot
    // vUvRand.zw carries uvCartesian
    // ================================================================
    float b = vSecondColor.x;
    float t = vSecondColor.y;
    float sm = max(vSecondColor.z, 0.002);
    float gradient = dot(vUvRand.zw, vUvRand.zw);
    float ring = clamp(smoothstep(b, b + sm, gradient) - smoothstep(t - sm, t, gradient), 0.0, 1.0);

    vec2 ringUv = 1.0 - (vUvRand.xy * uMainTexST.xy + uMainTexST.zw);
    vec4 mainTex = texture(uMainTex, ringUv);
    if (uSingleChannel > 0) {
      mainTex = vec4(1.0, 1.0, 1.0, mainTex.r);
    }
    mainTex *= ring;
    particleColor = mainTex.rgb * vColor.rgb;
    particleAlpha = mainTex.a * vColor.a;

    if (uHdrMultiply > 0.0) {
      particleColor *= hdrBoostGain(uHdrMultiply);
    }
    if (uDissolve > 0) {
      dissolveVal = texture(uDissolveTex, ringUv).r;
      dissolveVal = uInvertDissolve <= 0 ? (1.0 - dissolveVal) : dissolveVal;
      dissolveTime = vCustom1.x;
    }
  } else {
    // ================================================================
    // CFXR UBERSHADER (CFXR_PASSES.cginc L326-540)
    // ================================================================
    vec2 mainUv = vUvRand.xy;
    if (uUvDistort > 0) {
      vec2 distSrc = uUv2Distort > 0 ? vCustom1.xy : vUvRand.xy;
      vec2 dUv = distSrc * uDistortScroll.zw + vUvRand.zw + fract(uDistortScroll.xy * uTime);
      vec2 uvDist = texture(uDistortTex, dUv).rg;
      uvDist = uUvDistortAdd > 0
        ? (vUvRand.xy + (uvDist * 2.0 - 1.0) * uDistort)
        : mix(vUvRand.xy, uvDist, uDistort);
      if (uFadeAlongU > 0) {
        uvDist = mix(vUvRand.xy, uvDist, vUvRand.y * 0.5);
      }
      mainUv = uvDist;
    }

    vec4 mainTex = texture(uMainTex, mainUv);
    if (uSingleChannel > 0) {
      mainTex = vec4(1.0, 1.0, 1.0, mainTex.r);
    }

    if (uFlipbookBlend > 0) {
      vec4 mainTex2 = texture(uMainTex, vUvRand.zw);
      if (uSingleChannel > 0) {
        mainTex2 = vec4(1.0, 1.0, 1.0, mainTex2.r);
      }
      mainTex = mix(mainTex, mainTex2, vCustom1.y);
    }

    if (uOverlayMode > 0) {
      vec2 tOff = fract(uTime * uOverlayScroll.xy);
      vec2 ovUv = (vUvRand.xy + vUvRand.zw) * uOverlayScroll.zz + tOff;
      vec4 overlay = vec4(texture(uOverlayTex, ovUv).r);
      if (uOverlayMode == 2) {
        vec2 ovUv2 = (vUvRand.xy + vUvRand.wz) * uOverlayScroll.ww + tOff;
        float ov2 = texture(uOverlayTex, ovUv2).r;
        mainTex.a *= (overlay.r + ov2) * 0.5;
      }
      if (uOverlayBlend == 2) mainTex.a *= overlay.r;
      else if (uOverlayBlend == 1) mainTex.rgb *= overlay.rgb;
      else mainTex *= overlay;
    }

    particleColor = mainTex.rgb * vColor.rgb;
    particleAlpha = mainTex.a * vColor.a;

    if (uSecondColor > 0) {
      float scMap = texture(uSecondColorTex, vUvRand.xy).r;
      float scTime = mix(-uSecondColorSmooth, 1.0 + uSecondColorSmooth, vSecondColor.a);
      scMap = smoothstep(scMap - uSecondColorSmooth, scMap + uSecondColorSmooth, scTime);
      particleColor += vSecondColor.rgb * scMap;
    }

    if (uHdrMultiply > 0.0) {
      particleColor *= hdrBoostGain(uHdrMultiply);
    }

    if (uLighting > 0) {
      vec3 n = normalize(vNormal);
      vec3 lightDir = normalize(vec3(0.45, 0.78, -0.45));
      float ndl = dot(n, lightDir);
      float ramp = max(uDirectRamp, 0.01);
      ndl = smoothstep(0.5 - ramp * 0.5, 0.5 + ramp * 0.5, ndl * 0.5 + 0.5);
      particleColor *= mix(uShadowColor, vec3(1.0), clamp(ndl, 0.0, 1.0));
      particleColor += vec3(0.18, 0.19, 0.22) * uIndirectMix * mainTex.rgb * vColor.rgb;
    }

    if (uDissolve > 0) {
      vec2 dUvs = uDissolveUvX > 0
        ? (vUvRand.xy * uDissolveTexST.xy + uDissolveTexST.zw + fract(uTime * uDissolveScroll))
        : vUvRand.xy;
      dissolveVal = texture(uDissolveTex, dUvs).r;
      if (uDissolveUvX > 0) {
        dissolveVal = vUvRand.x + (dissolveVal * 2.0 - 1.0) * vCustom1.z;
      }
      dissolveVal = uInvertDissolve <= 0 ? (1.0 - dissolveVal) : dissolveVal;
      dissolveTime = vCustom1.x;
      if (uDoubleDissolve > 0) {
        doubleDissolveWidth = vCustom1.y;
      }
    }
  }

  // ================================================================
  // CFXR.cginc Dissolve & Blending
  // ================================================================
  if (uDissolve > 0) {
    float ds = max(uDissolveSmooth, 0.001);
    float tm = mix(-ds, 1.0 + ds, dissolveTime);
    particleAlpha *= smoothstep(dissolveVal - ds, dissolveVal + ds, tm);
    if (doubleDissolveWidth > 0.0) {
      float sub = smoothstep(dissolveVal - ds, dissolveVal + ds, tm - doubleDissolveWidth);
      particleAlpha = clamp(particleAlpha - sub, 0.0, 1.0);
    }
  }

  if (uAlphaClip > 0 && particleAlpha < uCutoff) {
    discard;
  }

  particleAlpha = clamp(particleAlpha, 0.0, 1.0);
  if (particleAlpha <= 0.001) {
    discard;
  }

  if (uBlendMode == 1) {
    // Additive premultiplied onto transparent HDR buffer (zero alpha pollution!)
    fragColor = vec4(particleColor * particleAlpha, 0.0);
  } else {
    // Alpha blend / premultiplied
    fragColor = vec4(particleColor * particleAlpha, particleAlpha);
  }
}
`;

// Fullscreen Post-Process Shaders (HDR Kino Bloom + Composite)
const QUAD_VS = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const BLOOM_EXTRACT_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSceneTex;
out vec4 fragColor;
void main() {
  vec4 c = texture(uSceneTex, vUv);
  vec3 rgb = clamp(c.rgb, vec3(0.0), vec3(6.0));
  float br = max(rgb.r, max(rgb.g, rgb.b));
  float threshold = 0.96;
  float knee = 0.35;
  float soft = br - threshold + knee;
  soft = clamp(soft, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 0.0001);
  float contrib = max(soft, br - threshold) / max(br, 0.0001);
  fragColor = vec4(rgb * clamp(contrib, 0.0, 1.6), 0.0);
}
`;

const BLOOM_BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
out vec4 fragColor;
void main() {
  vec3 acc = texture(uTex, vUv).rgb * 0.227027;
  acc += texture(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
  acc += texture(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
  acc += texture(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
  acc += texture(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
  fragColor = vec4(acc, 0.0);
}
`;

const COMPOSITE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
out vec4 fragColor;
void main() {
  vec4 s = texture(uSceneTex, vUv);
  vec3 b = texture(uBloomTex, vUv).rgb;
  // Crisp Unity-faithful colors with restrained Kino Bloom & smooth highlight rolloff (zero whiteout blobs!)
  vec3 hdr = s.rgb + b * 0.28;
  vec3 excess = max(vec3(0.0), hdr - vec3(0.8));
  vec3 mapped = min(hdr, vec3(0.8)) + excess / (vec3(1.0) + excess * 1.65);
  fragColor = vec4(clamp(mapped, 0.0, 1.0), clamp(s.a, 0.0, 1.0));
}
`;

// ============================================================================
// AAA GPU WEAPON TRAIL SHADER (End-to-End Progressive Sweep + FBM DoubleDissolve
// + Flowing Energy UV Distortion + Chromatic Fringe + HDR Kino Bloom!)
// ============================================================================

const WEAPON_TRAIL_VS = `#version 300 es
precision highp float;

const vec2 QUAD_UV[6] = vec2[6](
  vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(1.0, 1.0),
  vec2(0.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0)
);

uniform vec2 uViewportCss;
uniform vec2 uCenterCss;
uniform vec2 uSizeCss;
uniform float uRotRad;
uniform float uFlipX;
uniform float uFlipY;
uniform float uAnchorLeft;
uniform float uStretchX;
uniform float uStretchY;

out vec2 vUv;

void main() {
  vec2 uv = QUAD_UV[gl_VertexID];
  vUv = uv;
  float lx = (uv.x - mix(0.5, 0.0, uAnchorLeft)) * uSizeCss.x * uStretchX * uFlipX;
  float ly = (uv.y - 0.5) * uSizeCss.y * uStretchY * uFlipY;

  float c = cos(uRotRad);
  float s = sin(uRotRad);
  vec2 rot = vec2(lx * c - ly * s, lx * s + ly * c);
  vec2 px = uCenterCss + rot;

  vec2 ndc = vec2(
    (px.x / max(1.0, uViewportCss.x)) * 2.0 - 1.0,
    1.0 - (px.y / max(1.0, uViewportCss.y)) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const WEAPON_TRAIL_FS = `#version 300 es
precision highp float;

in vec2 vUv;

uniform sampler2D uTex;
uniform sampler2D uTexNext;
uniform float uFrameBlend;    // 0..1 crossfade between uTex and uTexNext for multi-frame animated orbs!
uniform float uProgress;      // 0..1 normalized lifetime
uniform float uTime;          // continuous shader clock (sec)
uniform float uSeed;          // per-instance noise phase
uniform int uSweepMode;       // 0=arc-ccw, 1=arc-cw, 2=linear, 3=radial, 4=orb (animated charge -> flight -> burst)
uniform vec2 uPivot;          // normalized arc/radial center (0..1, 0=top-left)
uniform float uArcStartRad;   // CW angle from 12 o'clock where tip A starts
uniform float uArcSpanRad;    // total angular span (rad) from tip A -> tip B
uniform float uDirRad;        // linear sweep angle (rad, PI/2 = left->right)
uniform float uIsFullCircle;  // 1.0 for 360-deg circular swirls
uniform float uChargeFrac;    // fraction of lifetime spent charging up before launch (mode 4)
uniform vec3 uGlowColor;      // elemental HDR accent color (linear/sRGB)

out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.06 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

vec4 sampleSprite(vec2 uv) {
  vec4 a = texture(uTex, uv);
  if (uFrameBlend <= 0.001) return a;
  vec4 b = texture(uTexNext, uv);
  return mix(a, b, uFrameBlend);
}

void main() {
  if (uSweepMode == 4) {
    // =========================================================================
    // LIVING GPU ELEMENTAL ORB SHADER (Multi-Frame Animated Flipbook + Progressive
    // Ignition Charge -> Swirling Turbulent Flight -> Explosive Ember Dissolve + Bloom!)
    // =========================================================================
    vec2 rel = vUv - vec2(0.5);
    float r = length(rel) * 2.0; // 0 at solar core -> 1 at outer flame tips
    float ang = atan(rel.y, rel.x);
    vec2 radDir = normalize(rel + vec2(1e-4));
    vec2 tanDir = vec2(-radDir.y, radDir.x);

    // Multi-octave polar fire turbulence streaming outward & swirling around the core
    vec2 polarA = vec2(cos(ang) * 2.4 + uTime * 2.1 + uSeed, sin(ang) * 2.4 - uTime * 1.9);
    float nFlame1 = fbm(polarA * 1.6 + radDir * (r * 3.8 - uTime * 7.5));
    float nFlame2 = fbm(polarA * 3.1 - tanDir * (uTime * 5.0) + vec2(r * 5.2 - uTime * 10.5));

    // Phase A: Progressive charge-up ignition (0 -> uChargeFrac, never pops in!)
    float cf = max(0.08, uChargeFrac);
    float chargeT = clamp(uProgress / cf, 0.0, 1.0);
    float chargeRadius = mix(0.06, 1.24, pow(max(chargeT, 0.0001), 0.72));

    // Phase C: Explosive outward hollowing dissolve on impact (0.86 -> 1.0)
    float burstT = clamp((uProgress - 0.86) / 0.14, 0.0, 1.0);
    float burstHole = mix(-0.18, 1.26, pow(max(burstT, 0.0001), 0.95));

    // Turbulent living flame UV ripple (stronger near outer flame tongues & during burst)
    float outerWeight = smoothstep(0.18, 0.95, r);
    vec2 fireRipple = radDir * (nFlame1 - 0.5) * (0.022 + 0.042 * outerWeight + 0.03 * burstT)
                    + tanDir * (nFlame2 - 0.5) * (0.018 + 0.032 * outerWeight);
    vec2 sUv = clamp(vUv + fireRipple, vec2(0.002), vec2(0.998));

    // Subtle fiery chromatic shimmer on fast swirling flame tips
    float chroma = (0.0055 + 0.006 * burstT) * outerWeight;
    vec4 tG = sampleSprite(sUv);
    float tR = sampleSprite(clamp(sUv + radDir * chroma, vec2(0.002), vec2(0.998))).r;
    float tB = sampleSprite(clamp(sUv - radDir * chroma, vec2(0.002), vec2(0.998))).b;
    vec3 col = vec3(tR, tG.g, tB);
    float alpha = tG.a;
    if (alpha < 0.015) discard;

    // Noisy organic charge reveal (core ignites first, flame tongues unfurl outward!)
    float rNoisy = r + (nFlame1 * 0.65 + nFlame2 * 0.35 - 0.5) * 0.28;
    float chargeMask = 1.0 - smoothstep(chargeRadius - 0.20, chargeRadius + 0.06, rNoisy);
    // Noisy organic burst dissolve (hollows into glowing fiery sparks on impact!)
    float burstMask = smoothstep(burstHole - 0.18, burstHole + 0.08, rNoisy);
    float lifeFade = smoothstep(0.0, 0.05, uProgress) * (1.0 - smoothstep(0.94, 1.0, uProgress));
    float mask = clamp(chargeMask * burstMask * lifeFade, 0.0, 1.0);
    if (mask < 0.005) discard;

    // Living solar heat waves radiating outward + glowing ignition rim + burst flash (HDR Bloom!)
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    float heatPulse = 0.5 + 0.5 * sin(r * 16.0 - uTime * 24.0 + nFlame1 * 5.5);
    float solarCore = exp(-r * r * 3.8) * (0.55 + 0.45 * sin(uTime * 22.0));
    float chargeDist = (rNoisy - (chargeRadius - 0.06)) / 0.10;
    float chargeRim = exp(-(chargeDist * chargeDist))
                    * smoothstep(0.0, 0.08, chargeT) * (1.0 - smoothstep(0.75, 1.0, chargeT));
    float burstRim = smoothstep(burstHole - 0.20, burstHole, rNoisy)
                   * (1.0 - smoothstep(burstHole, burstHole + 0.20, rNoisy))
                   * smoothstep(0.84, 0.92, uProgress);

    float corePreserve = smoothstep(0.10, 0.48, lum);
    vec3 hdrCol = col * (1.06 + 0.32 * corePreserve);
    hdrCol += mix(uGlowColor, vec3(1.0, 0.96, 0.78), 0.65) * heatPulse * corePreserve * 0.52;
    hdrCol += vec3(1.0, 0.92, 0.68) * solarCore * 0.85;
    hdrCol += mix(uGlowColor, vec3(1.0), 0.72) * chargeRim * 1.45;
    hdrCol += mix(uGlowColor, vec3(1.0, 0.95, 0.8), 0.55) * burstRim * 1.6;

    float finalAlpha = clamp(alpha * mask, 0.0, 1.0);
    fragColor = vec4(hdrCol * finalAlpha, finalAlpha);
    return;
  }

  float p = 0.0;
  float q = 0.0;
  vec2 tang = vec2(1.0, 0.0);

  if (uSweepMode == 0 || uSweepMode == 1) {
    vec2 rel = vUv - uPivot;
    float cwAng = mod(atan(rel.x, -rel.y) + 6.2831853, 6.2831853);
    float dAng = (uSweepMode == 0)
      ? mod(uArcStartRad - cwAng + 6.2831853, 6.2831853)
      : mod(cwAng - uArcStartRad + 6.2831853, 6.2831853);
    p = dAng / max(0.35, uArcSpanRad);
    q = length(rel) * 2.4;
    tang = (uSweepMode == 0)
      ? normalize(vec2(rel.y, -rel.x) + vec2(1e-4))
      : normalize(vec2(-rel.y, rel.x) + vec2(1e-4));
  } else if (uSweepMode == 2) {
    vec2 dir = vec2(sin(uDirRad), -cos(uDirRad));
    float extent = max(0.001, abs(dir.x) + abs(dir.y));
    p = clamp(dot(vUv - vec2(0.5), dir) / extent + 0.5, 0.0, 1.0);
    vec2 perpDir = vec2(-dir.y, dir.x);
    q = dot(vUv - vec2(0.5), perpDir) * 2.2 + 0.5;
    tang = dir;
  } else {
    vec2 rel = vUv - uPivot;
    p = clamp(length(rel * 2.0), 0.0, 1.0);
    q = atan(rel.y, rel.x) * 0.6366;
    tang = normalize(rel + vec2(1e-4));
  }

  // End-to-end progressive sweep: head traces tip A -> tip B (0..0.48),
  // tail chases tip A -> tip B with organic FBM DoubleDissolve (0.26..1.00)
  float hPhase = clamp(uProgress / 0.48, 0.0, 1.0);
  float head = mix(-0.04, 1.18, pow(max(hPhase, 0.0001), 0.80));

  float tPhase = clamp((uProgress - 0.26) / 0.74, 0.0, 1.0);
  float tail = mix(-0.14, 1.24, pow(max(tPhase, 0.0001), 1.06));

  vec2 perp = vec2(-tang.y, tang.x);
  float nFlow1 = fbm(vec2(p * 6.5 - uTime * 9.5 + uSeed, q * 4.5));
  float nFlow2 = fbm(vec2(p * 11.5 - uTime * 14.5 + uSeed * 1.7, q * 7.5 + uTime * 2.8));
  float dissolveAmt = smoothstep(0.24, 0.94, uProgress);

  // Live heat/energy UV distortion flowing along the blade direction
  vec2 uvRipple = tang * (nFlow1 - 0.5) * (0.016 + 0.022 * dissolveAmt)
                + perp * (nFlow2 - 0.5) * (0.012 + 0.022 * dissolveAmt);
  vec2 sampleUv = clamp(vUv + uvRipple, vec2(0.002), vec2(0.998));

  // Multi-frame animated flipbook sampling + subtle anime chromatic split along blade tangent!
  float chroma = 0.006 * (1.0 - dissolveAmt * 0.45);
  vec4 texG = sampleSprite(sampleUv);
  vec4 texR4 = sampleSprite(clamp(sampleUv + tang * chroma, vec2(0.002), vec2(0.998)));
  vec4 texB4 = sampleSprite(clamp(sampleUv - tang * chroma, vec2(0.002), vec2(0.998)));

  // Volumetric trailing energy under-layer (gives layered 3D motion depth — never a flat texture!)
  vec2 trailUv = clamp(sampleUv - tang * (0.022 + 0.012 * nFlow1) + perp * (nFlow2 - 0.5) * 0.016, vec2(0.002), vec2(0.998));
  vec4 trailTex = sampleSprite(trailUv);
  float trailMask = trailTex.a * (1.0 - texG.a * 0.72) * 0.68;

  vec3 baseCol = vec3(texR4.r, texG.g, texB4.b);
  float baseAlpha = max(texG.a, trailMask);
  if (baseAlpha < 0.015) discard;

  // Suppress any residual pale-white anti-aliased edge fringe on low-alpha pixels
  float maxCh = max(max(baseCol.r, baseCol.g), baseCol.b);
  float minCh = min(min(baseCol.r, baseCol.g), baseCol.b);
  float satCol = maxCh > 0.001 ? (maxCh - minCh) / maxCh : 0.0;
  float edgeFringe = smoothstep(0.55, 0.06, texG.a) * smoothstep(0.24, 0.04, satCol) * smoothstep(0.65, 0.92, maxCh);
  baseCol = mix(baseCol, uGlowColor * 0.85, edgeFringe * 0.85);
  float fgAlpha = texG.a * (1.0 - edgeFringe * 0.55);

  // Organic FBM DoubleDissolve edges (ragged flame/energy wisps, never a flat straight wipe!)
  float edgeNoise = (nFlow1 * 0.65 + nFlow2 * 0.35 - 0.5);
  float pLead = p + edgeNoise * 0.14;
  float pTail = p + edgeNoise * 0.24;

  float leadMask = 1.0 - smoothstep(head - 0.12, head + 0.03, pLead);
  float tailMask = smoothstep(tail - 0.16, tail + 0.05, pTail);
  float seamFade = uIsFullCircle > 0.5
    ? smoothstep(0.0, 0.07, p) * (1.0 - smoothstep(0.93, 1.0, p))
    : step(p, 1.06);
  float sweepMask = clamp(leadMask * tailMask * seamFade, 0.0, 1.0);
  if (sweepMask < 0.005) discard;

  // Sculpted 3D volumetric bevel normal & live sweeping specular highlight (breaks flat-card feel!)
  float eps = 0.011;
  vec4 sTp = sampleSprite(clamp(sampleUv + tang * eps, vec2(0.002), vec2(0.998)));
  vec4 sTm = sampleSprite(clamp(sampleUv - tang * eps, vec2(0.002), vec2(0.998)));
  vec4 sNp = sampleSprite(clamp(sampleUv + perp * eps, vec2(0.002), vec2(0.998)));
  vec4 sNm = sampleSprite(clamp(sampleUv - perp * eps, vec2(0.002), vec2(0.998)));
  float hTp = dot(sTp.rgb, vec3(0.3, 0.59, 0.11)) * sTp.a;
  float hTm = dot(sTm.rgb, vec3(0.3, 0.59, 0.11)) * sTm.a;
  float hNp = dot(sNp.rgb, vec3(0.3, 0.59, 0.11)) * sNp.a;
  float hNm = dot(sNm.rgb, vec3(0.3, 0.59, 0.11)) * sNm.a;
  vec3 surfNorm = normalize(vec3((hTm - hTp) * 2.8, (hNm - hNp) * 2.8, 0.58));
  float lightSweep = head - 0.16;
  vec3 lightDir = normalize(vec3(cos(uTime * 5.0 + p * 3.14), sin(uTime * 4.2 + q * 2.0), 0.78));
  float ndotl = clamp(dot(surfNorm, lightDir), 0.0, 1.0);
  float specBase = max(ndotl, 0.0001);
  float lightDist = (p - lightSweep) / 0.28;
  float spec3D = (specBase * specBase * specBase * specBase) * (0.55 + 0.45 * exp(-(lightDist * lightDist)));
  float fresnelBase = clamp(1.0 - clamp(surfNorm.z, 0.0, 1.0), 0.0, 1.0);
  float fresnelRim = (fresnelBase * fresnelBase) * fgAlpha;

  // Live flowing energy veins inside the bright core of the weapon trail
  float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
  float veinWave = 0.5 + 0.5 * sin(p * 22.0 - uTime * 32.0 + nFlow1 * 6.5);
  float veinBoost = (veinWave * veinWave * veinWave) * smoothstep(0.20, 0.80, lum);

  // White-hot HDR cutting front riding right on the sweeping blade tip!
  float headActive = smoothstep(0.0, 0.07, uProgress) * (1.0 - smoothstep(0.42, 0.64, uProgress));
  float leadDist = (pLead - (head - 0.05)) / 0.085;
  float leadRidge = exp(-(leadDist * leadDist)) * headActive;

  // Glowing elemental burn-off rim right along the dissolving tail!
  float tailActive = smoothstep(0.24, 0.42, uProgress);
  float tailRidge = smoothstep(tail - 0.20, tail - 0.02, pTail)
                  * (1.0 - smoothstep(tail - 0.02, tail + 0.16, pTail))
                  * tailActive;

  // Per-pixel local chromatic glow: each section of the melee trail emits HDR light in its OWN true color
  // (removes general white wash so multi-colored blades/flames/sparks each glow vividly in their local hue!)
  vec3 chromaHue = max(baseCol - vec3(minCh * 0.68), vec3(0.0001));
  float chromaPeak = max(max(chromaHue.r, chromaHue.g), chromaHue.b);
  vec3 vividLocal = pow(clamp(chromaHue / max(chromaPeak, 0.0001), vec3(0.0001), vec3(1.0)), vec3(1.35));
  // Fallback to uGlowColor only on truly neutral/grey pixels; colored sections keep 100% of their own hue!
  vec3 localGlow = mix(uGlowColor * 0.78, vividLocal, smoothstep(0.06, 0.24, satCol));

  // Preserve punchy dark ink outlines while pushing each section's OWN color into HDR Kino Bloom (zero white glare!)
  float coreFactor = smoothstep(0.10, 0.46, lum);
  vec3 fgCol = baseCol * (0.94 + 0.28 * ndotl + 0.16 * coreFactor);
  fgCol += localGlow * spec3D * coreFactor * 0.62;
  fgCol += localGlow * fresnelRim * coreFactor * 0.58;
  fgCol += localGlow * veinBoost * 0.68;
  fgCol += localGlow * leadRidge * 1.18;
  fgCol += localGlow * tailRidge * 1.05;

  // Volumetric trailing energy under-layer also glows per-section in its own sampled local color
  float uMax = max(max(trailTex.r, trailTex.g), trailTex.b);
  float uMin = min(min(trailTex.r, trailTex.g), trailTex.b);
  float uSat = uMax > 0.001 ? (uMax - uMin) / uMax : 0.0;
  vec3 uChroma = max(trailTex.rgb - vec3(uMin * 0.65), vec3(0.0001));
  float uPeak = max(max(uChroma.r, uChroma.g), uChroma.b);
  vec3 uVivid = pow(clamp(uChroma / max(uPeak, 0.0001), vec3(0.0001), vec3(1.0)), vec3(1.30));
  vec3 underLocal = mix(uGlowColor * 0.78, uVivid, smoothstep(0.06, 0.24, uSat));
  vec3 underCol = mix(trailTex.rgb, underLocal, 0.74) * (1.05 + 0.42 * nFlow2);

  float outAlpha = clamp(max(fgAlpha, trailMask) * sweepMask, 0.0, 1.0);
  vec3 hdrCol = clamp(mix(underCol, fgCol, clamp(fgAlpha / max(0.001, max(fgAlpha, trailMask)), 0.0, 1.0)), vec3(0.0), vec3(2.8));
  fragColor = vec4(hdrCol * outAlpha, outAlpha);
}
`;

export interface WeaponTrailSpawnOptions {
  src: string;
  /** Optional multi-frame flipbook URLs (animated in GPU shader with smooth crossfade!) */
  frames?: string[];
  /** Flipbook frame rate (default 14 fps) */
  frameFps?: number;
  /** Normalized anchor X (0..1) */
  x: number;
  /** Normalized anchor Y (0..1) */
  y: number;
  /** Optional target X/Y for beam-anchored thrusts (roxanne_estocada, smurph_aliento_rayo) */
  toX?: number;
  toY?: number;
  anchorLeft?: boolean;
  /** Calibrated base width in reference px (at 380px arena height) */
  widthPx: number;
  delaySec?: number;
  durationSec: number;
  rotateDeg?: number;
  flipX?: boolean;
  flipY?: boolean;
  /** Extra continuous spin over lifetime (e.g. 210 deg for 360 pirueta swirl) */
  spinDeg?: number;
  glowColorHex?: string;
  sweepMode: 'arc-ccw' | 'arc-cw' | 'linear' | 'radial' | 'orb';
  /** Start angle CW from 12 o'clock (deg) for arc-ccw / arc-cw */
  sweepStartDeg?: number;
  /** Total angular span (deg) of the arc from start tip -> far cutting tip (default 290, 360 for full swirls) */
  sweepSpanDeg?: number;
  sweepCxPct?: number;
  sweepCyPct?: number;
  sweepDirDeg?: number;
  /** Optional charge-up fraction (0..0.6) at start position before flying to (toX, toY) (used by 'orb' mode!) */
  chargeFrac?: number;
  /** Optional parabolic flight lift in Unity world units (matches addCfxrProj arcY 1:1!) */
  arcWorldY?: number;
}

interface SpriteTexMeta {
  tex: WebGLTexture;
  w: number;
  h: number;
  ready: boolean;
}

interface WeaponTrailInstance {
  opts: WeaponTrailSpawnOptions;
  elapsed: number;
  delay: number;
  duration: number;
  seed: number;
  glowRgb: [number, number, number];
}

// ============================================================================
// RUNTIME PARTICLE & EMITTER INSTANCE STRUCTURES
// ============================================================================

interface SimParticle {
  alive: boolean;
  age: number;
  lifetime: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  startR: number;
  startG: number;
  startB: number;
  startA: number;
  rand1: number;
  rand2: number;
  rand3: number;
  rand4: number;
  uvRandX: number;
  uvRandY: number;
  flipU: number;
  flipV: number;
  rowIdx: number;
  spinSign: number;
  subAcc?: number;
}

interface EmitterRuntime {
  nodeIdx: number;
  node: UnityEmitterNode;
  time: number;
  delay: number;
  emitAcc: number;
  distAcc: number;
  lastEmitPos: Vec3 | null;
  burstFired: number[];
  arcAngle: number;
  particles: SimParticle[];
  worldPos: Vec3;
  worldRot: Quat;
  worldScale: Vec3;
  stopped: boolean;
}

interface PrefabInstance {
  id: number;
  prefab: UnityPrefabAsset;
  opts: JmoSpawnOptions;
  elapsed: number;
  delay: number;
  started: boolean;
  worldPos: Vec3;
  worldRot: Quat;
  worldScale: Vec3;
  baseScale: Vec3;
  startWorldPos: Vec3;
  endWorldPos: Vec3 | null;
  emitters: EmitterRuntime[];
}

const VERTEX_FLOATS = 22; // pos(3) norm(3) color(4) uvRand(4) custom1(4) secondColor(4)
const MAX_BATCH_VERTS = 24000;
const MAX_BATCH_INDICES = 48000;

export class JmoCfxrWebGL2Engine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private bundle: LoadedCfxrBundle | null = null;

  // WebGL Programs
  private particleProg: WebGLProgram | null = null;
  private trailProg: WebGLProgram | null = null;
  private extractProg: WebGLProgram | null = null;
  private blurProg: WebGLProgram | null = null;
  private compositeProg: WebGLProgram | null = null;

  // Uniform locations cache
  private pLocs: Record<string, WebGLUniformLocation | null> = {};
  private tLocs: Record<string, WebGLUniformLocation | null> = {};

  // Dynamic batch VAO/VBO/IBO
  private batchVao: WebGLVertexArrayObject | null = null;
  private batchVbo: WebGLBuffer | null = null;
  private batchIbo: WebGLBuffer | null = null;
  private quadVao: WebGLVertexArrayObject | null = null;
  private vData = new Float32Array(MAX_BATCH_VERTS * VERTEX_FLOATS);
  private iData = new Uint16Array(MAX_BATCH_INDICES);

  // Offscreen HDR + Bloom FBOs
  private sceneFbo: WebGLFramebuffer | null = null;
  private sceneTex: WebGLTexture | null = null;
  private bloomFboA: WebGLFramebuffer | null = null;
  private bloomTexA: WebGLTexture | null = null;
  private bloomFboB: WebGLFramebuffer | null = null;
  private bloomTexB: WebGLTexture | null = null;
  private fboW = 0;
  private fboH = 0;
  private useFloatFbo = false;

  // Textures cache
  private textures = new Map<string, WebGLTexture>();
  private spriteTextures = new Map<string, SpriteTexMeta>();
  private whiteTex: WebGLTexture | null = null;

  // Active prefab instances & GPU weapon trails
  private instances: PrefabInstance[] = [];
  private weaponTrails: WeaponTrailInstance[] = [];
  private nextInstanceId = 1;
  private pendingSpawns: JmoSpawnOptions[] = [];

  // Camera parameters (Unity meters)
  private readonly fovDeg = 38;
  private readonly camDist = 11.5;
  private worldHalfH = 11.5 * Math.tan((38 * DEG2RAD) / 2);

  // Loop
  private rafId = 0;
  private lastTs = 0;
  private totalTime = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initGL();
    if (cachedBundleSync) {
      this.bundle = cachedBundleSync;
    } else {
      preloadJmoCfxrBundle().then((b) => {
        if (this.disposed) return;
        this.bundle = b;
        if (this.pendingSpawns.length > 0) {
          const queued = this.pendingSpawns.splice(0);
          queued.forEach((opt) => this.spawn(opt));
        }
      });
    }
    this.startLoop();
  }

  private compileShader(type: number, src: string): WebGLShader | null {
    const gl = this.gl!;
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('[JmoCfxrEngine] Shader compile error:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  private createProgram(vsSrc: string, fsSrc: string): WebGLProgram | null {
    const gl = this.gl!;
    const vs = this.compileShader(gl.VERTEX_SHADER, vsSrc);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    if (!p) return null;
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('[JmoCfxrEngine] Program link error:', gl.getProgramInfoLog(p));
      gl.deleteProgram(p);
      return null;
    }
    return p;
  }

  private initGL() {
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      console.warn('[JmoCfxrEngine] WebGL2 not available');
      return;
    }
    this.gl = gl;
    this.useFloatFbo = Boolean(gl.getExtension('EXT_color_buffer_float'));

    this.particleProg = this.createProgram(PARTICLE_VS, PARTICLE_FS);
    this.trailProg = this.createProgram(WEAPON_TRAIL_VS, WEAPON_TRAIL_FS);
    this.extractProg = this.createProgram(QUAD_VS, BLOOM_EXTRACT_FS);
    this.blurProg = this.createProgram(QUAD_VS, BLOOM_BLUR_FS);
    this.compositeProg = this.createProgram(QUAD_VS, COMPOSITE_FS);

    if (this.trailProg) {
      const trailUniforms = [
        'uViewportCss', 'uCenterCss', 'uSizeCss', 'uRotRad', 'uFlipX', 'uFlipY', 'uAnchorLeft',
        'uStretchX', 'uStretchY', 'uTex', 'uTexNext', 'uFrameBlend', 'uProgress', 'uTime', 'uSeed', 'uSweepMode',
        'uPivot', 'uArcStartRad', 'uArcSpanRad', 'uDirRad', 'uIsFullCircle', 'uChargeFrac', 'uGlowColor',
      ];
      for (const name of trailUniforms) {
        this.tLocs[name] = gl.getUniformLocation(this.trailProg, name);
      }
    }

    if (this.particleProg) {
      const uniformNames = [
        'uCamParams', 'uMainTex', 'uDissolveTex', 'uDistortTex', 'uOverlayTex', 'uSecondColorTex',
        'uTime', 'uShaderKind', 'uBlendMode', 'uSingleChannel', 'uHdrMultiply', 'uMainTexST',
        'uDissolve', 'uDissolveSmooth', 'uDissolveUvX', 'uDoubleDissolve', 'uInvertDissolve',
        'uDissolveTexST', 'uDissolveScroll', 'uUvDistort', 'uUv2Distort', 'uUvDistortAdd',
        'uFadeAlongU', 'uDistort', 'uDistortScroll', 'uOverlayMode', 'uOverlayBlend',
        'uOverlayScroll', 'uSecondColor', 'uSecondColorSmooth', 'uFlipbookBlend',
        'uLighting', 'uShadowColor', 'uDirectRamp', 'uIndirectMix', 'uAlphaClip', 'uCutoff',
        'uGlowPow', 'uGlowMin', 'uGlowMax', 'uMaxValue', 'uRingTopOffset',
      ];
      for (const name of uniformNames) {
        this.pLocs[name] = gl.getUniformLocation(this.particleProg, name);
      }
    }

    // Batch VAO
    this.batchVao = gl.createVertexArray();
    this.batchVbo = gl.createBuffer();
    this.batchIbo = gl.createBuffer();
    gl.bindVertexArray(this.batchVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.batchVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.vData.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.batchIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.iData.byteLength, gl.DYNAMIC_DRAW);

    const stride = VERTEX_FLOATS * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 24);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 40);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, stride, 56);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, stride, 72);
    gl.bindVertexArray(null);

    this.quadVao = gl.createVertexArray();

    // 1x1 white fallback texture
    this.whiteTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.whiteTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  private ensureFbos(w: number, h: number) {
    const gl = this.gl;
    if (!gl || (this.fboW === w && this.fboH === h && this.sceneFbo)) return;
    this.fboW = w;
    this.fboH = h;

    const delFbo = (f: WebGLFramebuffer | null, t: WebGLTexture | null) => {
      if (f) gl.deleteFramebuffer(f);
      if (t) gl.deleteTexture(t);
    };
    delFbo(this.sceneFbo, this.sceneTex);
    delFbo(this.bloomFboA, this.bloomTexA);
    delFbo(this.bloomFboB, this.bloomTexB);

    const makeTarget = (tw: number, th: number, hdr: boolean) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (hdr && this.useFloatFbo) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, tw, th, 0, gl.RGBA, gl.HALF_FLOAT, null);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { fbo, tex };
    };

    const s = makeTarget(w, h, true);
    this.sceneFbo = s.fbo;
    this.sceneTex = s.tex;
    const bw = Math.max(2, w >> 1);
    const bh = Math.max(2, h >> 1);
    const ba = makeTarget(bw, bh, true);
    this.bloomFboA = ba.fbo;
    this.bloomTexA = ba.tex;
    const bb = makeTarget(bw, bh, true);
    this.bloomFboB = bb.fbo;
    this.bloomTexB = bb.tex;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private getTexture(url: string | null | undefined): WebGLTexture {
    const gl = this.gl!;
    if (!url) return this.whiteTex!;
    const existing = this.textures.get(url);
    if (existing) return existing;

    // Create placeholder 1x1 transparent texture immediately, upload async when decoded
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    this.textures.set(url, tex);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed || !this.gl) return;
      this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
      this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, true);
      this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, img);
      this.gl.generateMipmap(this.gl.TEXTURE_2D);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR_MIPMAP_LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
    };
    img.src = url;
    return tex;
  }

  public prewarmPrefabs(prefabIds: string[]) {
    if (!this.bundle) {
      preloadJmoCfxrBundle().then(() => this.prewarmPrefabs(prefabIds));
      return;
    }
    for (const id of prefabIds) {
      const pf = this.bundle.prefabs[id];
      if (!pf) continue;
      for (const n of pf.nodes) {
        const mId = n.render?.mat;
        if (!mId) continue;
        const m = this.bundle.materials[mId];
        if (!m) continue;
        if (m.mainTex) this.getTexture(m.mainTex);
        if (m.dissolveTex) this.getTexture(m.dissolveTex);
        if (m.distortTex) this.getTexture(m.distortTex);
        if (m.overlayTex) this.getTexture(m.overlayTex);
        if (m.secondColorTex) this.getTexture(m.secondColorTex);
      }
    }
  }

  private screenToWorld(nx: number, ny: number, z = 0): Vec3 {
    const w = this.canvas.clientWidth || 420;
    const h = this.canvas.clientHeight || 380;
    const aspect = w / Math.max(1, h);
    const depthRatio = (this.camDist + z) / this.camDist;
    const halfH = this.worldHalfH * depthRatio;
    return [(nx * 2 - 1) * halfH * aspect, (1 - ny * 2) * halfH, z];
  }

  public spawn(opts: JmoSpawnOptions): number {
    if (!this.bundle) {
      this.pendingSpawns.push(opts);
      return -1;
    }
    const prefab = this.bundle.prefabs[opts.prefabId];
    if (!prefab) {
      return -1;
    }

    // Preload textures immediately
    this.prewarmPrefabs([opts.prefabId]);

    const startWorld = this.screenToWorld(opts.x, opts.y, opts.z ?? 0);
    const endWorld = opts.travelTo
      ? this.screenToWorld(opts.travelTo.x, opts.travelTo.y, opts.z ?? 0)
      : null;

    const e = opts.eulerDeg ?? [0, 0, 0];
    const worldRot = quatFromUnityEuler(e[0] * DEG2RAD, e[1] * DEG2RAD, e[2] * DEG2RAD);
    const baseS = opts.scale ?? 1.0;
    const sx = (opts.scaleXYZ ? opts.scaleXYZ[0] : 1) * baseS * (opts.flipX ? -1 : 1);
    const sy = (opts.scaleXYZ ? opts.scaleXYZ[1] : 1) * baseS;
    const sz = (opts.scaleXYZ ? opts.scaleXYZ[2] : 1) * baseS;

    const emitters: EmitterRuntime[] = prefab.nodes.map((node, idx) => ({
      nodeIdx: idx,
      node,
      time: 0,
      delay: node.startDelay ? evalMinMaxCurve(node.startDelay, 0, Math.random(), 0) : 0,
      emitAcc: 0,
      distAcc: 0,
      lastEmitPos: [...startWorld] as Vec3,
      burstFired: (node.emission?.bursts ?? []).map(() => 0),
      arcAngle: 0,
      particles: [],
      worldPos: [...startWorld] as Vec3,
      worldRot: [...worldRot] as Quat,
      worldScale: [sx, sy, sz] as Vec3,
      stopped: false,
    }));

    const initScaleMul = opts.travelTo?.scaleFrom ?? 1;
    const id = this.nextInstanceId++;
    const inst: PrefabInstance = {
      id,
      prefab,
      opts,
      elapsed: 0,
      delay: opts.delaySec ?? 0,
      started: (opts.delaySec ?? 0) <= 0,
      worldPos: [...startWorld] as Vec3,
      worldRot,
      worldScale: [sx * initScaleMul, sy * initScaleMul, sz * initScaleMul],
      baseScale: [sx, sy, sz],
      startWorldPos: startWorld,
      endWorldPos: endWorld,
      emitters,
    };

    // Update transforms once before any prewarm
    this.updateInstanceTransforms(inst);
    if (inst.started) {
      this.prewarmInstance(inst);
    }

    this.instances.push(inst);
    return id;
  }

  public stopInstance(id: number) {
    const inst = this.instances.find((x) => x.id === id);
    if (!inst) return;
    for (const em of inst.emitters) {
      em.stopped = true;
    }
  }

  private getSpriteTexture(url: string): SpriteTexMeta | null {
    const gl = this.gl;
    if (!gl) return null;
    const existing = this.spriteTextures.get(url);
    if (existing) return existing;

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const meta: SpriteTexMeta = { tex, w: 512, h: 512, ready: false };
    this.spriteTextures.set(url, meta);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed || !this.gl) return;
      meta.w = Math.max(1, img.naturalWidth || img.width || 512);
      meta.h = Math.max(1, img.naturalHeight || img.height || 512);
      meta.ready = true;
      this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
      this.gl.pixelStorei(this.gl.UNPACK_FLIP_Y_WEBGL, false);
      this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, img);
      this.gl.generateMipmap(this.gl.TEXTURE_2D);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR_MIPMAP_LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
    };
    img.src = url;
    return meta;
  }

  public prewarmSpriteTextures(urls: string[]) {
    for (const u of urls) {
      this.getSpriteTexture(u);
    }
  }

  public spawnWeaponTrail(opts: WeaponTrailSpawnOptions) {
    this.getSpriteTexture(opts.src);
    if (opts.frames) {
      for (const f of opts.frames) this.getSpriteTexture(f);
    }
    const parseHex = (hex?: string): [number, number, number] => {
      if (!hex) return [1.0, 0.88, 0.6];
      const clean = hex.replace('#', '');
      if (clean.length === 6) {
        const n = parseInt(clean, 16);
        if (!Number.isNaN(n)) {
          return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
        }
      }
      return [1.0, 0.88, 0.6];
    };
    this.weaponTrails.push({
      opts,
      elapsed: 0,
      delay: Math.max(0, opts.delaySec ?? 0),
      duration: Math.max(0.18, opts.durationSec),
      seed: Math.random() * 100.0,
      glowRgb: parseHex(opts.glowColorHex),
    });
  }

  public clearAll() {
    this.instances = [];
    this.weaponTrails = [];
    this.pendingSpawns = [];
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.instances = [];
    this.weaponTrails = [];
    if (this.gl) {
      this.textures.forEach((t) => this.gl?.deleteTexture(t));
      this.textures.clear();
      this.spriteTextures.forEach((m) => this.gl?.deleteTexture(m.tex));
      this.spriteTextures.clear();
    }
  }

  private prewarmInstance(inst: PrefabInstance) {
    const forcedSec = inst.opts.prewarmSec ?? 0;
    if (forcedSec > 0) {
      const stepDt = 1 / 30;
      const steps = Math.min(90, Math.ceil(forcedSec / stepDt));
      for (let s = 0; s < steps; s++) {
        for (const em of inst.emitters) {
          if (!em.node.empty && em.node.active) {
            this.stepEmitter(inst, em, stepDt);
          }
        }
      }
      return;
    }
    for (const em of inst.emitters) {
      if (em.node.empty || !em.node.active || em.node.isSub) continue;
      if (em.node.prewarm && em.node.looping) {
        const steps = 16;
        const stepDt = (em.node.duration ?? 1.0) / steps;
        for (let s = 0; s < steps; s++) {
          this.stepEmitter(inst, em, stepDt);
        }
      }
    }
  }

  private updateInstanceTransforms(inst: PrefabInstance) {
    for (let i = 0; i < inst.emitters.length; i++) {
      const em = inst.emitters[i];
      const n = em.node;
      const pPos = n.parent >= 0 ? inst.emitters[n.parent].worldPos : inst.worldPos;
      const pRot = n.parent >= 0 ? inst.emitters[n.parent].worldRot : inst.worldRot;
      const pScale = n.parent >= 0 ? inst.emitters[n.parent].worldScale : inst.worldScale;

      const scaledLocal: Vec3 = [n.pos[0] * pScale[0], n.pos[1] * pScale[1], n.pos[2] * pScale[2]];
      const rotLocal = quatRotateVec3(pRot, scaledLocal);
      em.worldPos = [pPos[0] + rotLocal[0], pPos[1] + rotLocal[1], pPos[2] + rotLocal[2]];
      em.worldRot = quatNormalize(quatMul(pRot, n.rot));
      em.worldScale = [pScale[0] * n.scale[0], pScale[1] * n.scale[1], pScale[2] * n.scale[2]];
    }
  }

  private emitParticle(
    inst: PrefabInstance,
    em: EmitterRuntime,
    overridePos?: Vec3
  ) {
    const n = em.node;
    const maxP = Math.min(n.maxParticles ?? 200, 350);
    if (em.particles.length >= maxP) return;

    const dur = Math.max(0.01, n.duration ?? 1.0);
    const normT = clamp((em.time % dur) / dur, 0, 1);

    const rLife = Math.random();
    const rSpeed = Math.random();
    const rSize = Math.random();
    const rRot = Math.random();
    const rCol = Math.random();

    const lifetime = Math.max(0.03, evalMinMaxCurve(n.startLifetime, normT, rLife, 0.5));
    const speed = evalMinMaxCurve(n.startSpeed, normT, rSpeed, 0);

    const sizeX = evalMinMaxCurve(n.startSize, normT, rSize, 1);
    const sizeY = n.startSize3D ? evalMinMaxCurve(n.startSizeY, normT, rSize, sizeX) : sizeX;
    const sizeZ = n.startSize3D ? evalMinMaxCurve(n.startSizeZ, normT, rSize, sizeX) : sizeX;

    let rotX = 0;
    let rotY = 0;
    let rotZ = evalMinMaxCurve(n.startRot, normT, rRot, 0);
    if (n.startRot3D) {
      rotX = evalMinMaxCurve(n.startRotX, normT, Math.random(), 0);
      rotY = evalMinMaxCurve(n.startRotY, normT, Math.random(), 0);
    }
    const spinSign = Math.random() < (n.flipRot ?? 0) ? -1 : 1;
    if (spinSign < 0 && !n.startRot3D) {
      rotZ = -rotZ;
    }

    const col: Rgba = [1, 1, 1, 1];
    evalMinMaxGradient(n.startColor, normT, rCol, col);

    // Shape position & direction in emitter local space
    let lx = 0, ly = 0, lz = 0;
    let dx = 0, dy = 0, dz = 1;

    const sh = n.shape;
    if (sh && sh.enabled) {
      const r = sh.radius ?? 1;
      const thick = clamp(sh.radiusThickness ?? 1, 0, 1);
      const radSample = lerp(r * (1 - thick), r, Math.random());
      const arcRad = (sh.arc ?? 360) * DEG2RAD;

      let theta = Math.random() * arcRad;
      if (sh.arcMode === 1 || sh.arcMode === 2) {
        // Loop / PingPong arc emission (used by CFXR4 Sword Trail sparks!)
        theta = ((em.arcAngle % arcRad) + arcRad) % arcRad;
      }

      switch (sh.type) {
        case 0: // Sphere
        case 1: {
          const u = Math.random() * 2 - 1;
          const phi = Math.random() * Math.PI * 2;
          const sq = Math.sqrt(Math.max(0, 1 - u * u));
          dx = sq * Math.cos(phi);
          dy = u;
          dz = sq * Math.sin(phi);
          const rr = lerp(r * (1 - thick), r, Math.cbrt(Math.random()));
          lx = dx * rr;
          ly = dy * rr;
          lz = dz * rr;
          break;
        }
        case 2: // Hemisphere
        case 3: {
          const u = Math.random();
          const phi = Math.random() * Math.PI * 2;
          const sq = Math.sqrt(Math.max(0, 1 - u * u));
          dx = sq * Math.cos(phi);
          dy = sq * Math.sin(phi);
          dz = u;
          const rr = lerp(r * (1 - thick), r, Math.cbrt(Math.random()));
          lx = dx * rr;
          ly = dy * rr;
          lz = dz * rr;
          break;
        }
        case 4: // Cone
        case 8: {
          const baseR = lerp(r * (1 - thick), r, Math.sqrt(Math.random()));
          lx = Math.cos(theta) * baseR;
          ly = Math.sin(theta) * baseR;
          lz = 0;
          const coneAng = clamp(sh.angle ?? 25, 0, 89) * DEG2RAD;
          const tanA = Math.tan(coneAng) * (r > 1e-4 ? baseR / r : Math.random());
          dx = Math.cos(theta) * tanA;
          dy = Math.sin(theta) * tanA;
          dz = 1;
          const dl = Math.hypot(dx, dy, dz) || 1;
          dx /= dl;
          dy /= dl;
          dz /= dl;
          break;
        }
        case 5: // Box
        case 15:
        case 16: {
          lx = (Math.random() - 0.5) * sh.box[0];
          ly = (Math.random() - 0.5) * sh.box[1];
          lz = (Math.random() - 0.5) * sh.box[2];
          dx = 0;
          dy = 0;
          dz = 1;
          break;
        }
        case 10: { // Circle (XY plane)
          lx = Math.cos(theta) * radSample;
          ly = Math.sin(theta) * radSample;
          lz = 0;
          dx = Math.cos(theta);
          dy = Math.sin(theta);
          dz = 0;
          break;
        }
        case 12: { // Edge (X axis)
          lx = (Math.random() * 2 - 1) * r;
          ly = 0;
          lz = 0;
          dx = 0;
          dy = 1;
          dz = 0;
          break;
        }
        case 17: { // Donut
          const phi = Math.random() * Math.PI * 2;
          const minor = r * 0.25 * Math.random();
          lx = (r + minor * Math.cos(phi)) * Math.cos(theta);
          ly = (r + minor * Math.cos(phi)) * Math.sin(theta);
          lz = minor * Math.sin(phi);
          dx = Math.cos(theta);
          dy = Math.sin(theta);
          dz = 0;
          break;
        }
        default: {
          lx = Math.cos(theta) * radSample * 0.5;
          ly = Math.sin(theta) * radSample * 0.5;
          dx = 0;
          dy = 0;
          dz = 1;
        }
      }

      // Apply Shape local scale, rotation, position
      lx *= sh.box[0];
      ly *= sh.box[1];
      lz *= sh.box[2];
      if (sh.rot[0] !== 0 || sh.rot[1] !== 0 || sh.rot[2] !== 0) {
        const sq = quatFromUnityEuler(sh.rot[0] * DEG2RAD, sh.rot[1] * DEG2RAD, sh.rot[2] * DEG2RAD);
        const rp = quatRotateVec3(sq, [lx, ly, lz]);
        const rd = quatRotateVec3(sq, [dx, dy, dz]);
        lx = rp[0]; ly = rp[1]; lz = rp[2];
        dx = rd[0]; dy = rd[1]; dz = rd[2];
      }
      lx += sh.pos[0];
      ly += sh.pos[1];
      lz += sh.pos[2];

      if ((sh.randDir ?? 0) > 0) {
        const ru = Math.random() * 2 - 1;
        const rphi = Math.random() * Math.PI * 2;
        const rsq = Math.sqrt(Math.max(0, 1 - ru * ru));
        dx = lerp(dx, rsq * Math.cos(rphi), sh.randDir);
        dy = lerp(dy, ru, sh.randDir);
        dz = lerp(dz, rsq * Math.sin(rphi), sh.randDir);
        const dl = Math.hypot(dx, dy, dz) || 1;
        dx /= dl; dy /= dl; dz /= dl;
      }
    }

    let px: number, py: number, pz: number;
    let vx: number, vy: number, vz: number;

    if (n.localSpace) {
      if (overridePos) {
        const invRot: Quat = [-em.worldRot[0], -em.worldRot[1], -em.worldRot[2], em.worldRot[3]];
        const rel = quatRotateVec3(invRot, [
          overridePos[0] - em.worldPos[0],
          overridePos[1] - em.worldPos[1],
          overridePos[2] - em.worldPos[2],
        ]);
        px = rel[0] / (Math.abs(em.worldScale[0]) > 1e-4 ? em.worldScale[0] : 1) + lx;
        py = rel[1] / (Math.abs(em.worldScale[1]) > 1e-4 ? em.worldScale[1] : 1) + ly;
        pz = rel[2] / (Math.abs(em.worldScale[2]) > 1e-4 ? em.worldScale[2] : 1) + lz;
      } else {
        px = lx;
        py = ly;
        pz = lz;
      }
      vx = dx * speed;
      vy = dy * speed;
      vz = dz * speed;
    } else {
      const sp: Vec3 = [lx * em.worldScale[0], ly * em.worldScale[1], lz * em.worldScale[2]];
      const wp = quatRotateVec3(em.worldRot, sp);
      const origin = overridePos ?? em.worldPos;
      px = origin[0] + wp[0];
      py = origin[1] + wp[1];
      pz = origin[2] + wp[2];

      const sv: Vec3 = [dx * speed * Math.abs(em.worldScale[0]), dy * speed * Math.abs(em.worldScale[1]), dz * speed * Math.abs(em.worldScale[2])];
      const wv = quatRotateVec3(em.worldRot, sv);
      vx = wv[0];
      vy = wv[1];
      vz = wv[2];
    }

    const rowIdx = n.uvAnim
      ? n.uvAnim.rowMode === 1
        ? Math.floor(Math.random() * Math.max(1, n.uvAnim.ty))
        : n.uvAnim.rowIdx
      : 0;

    const flipU = Math.random() < (n.uvAnim?.flipU ?? n.render?.flip[0] ?? 0) ? 1 : 0;
    const flipV = Math.random() < (n.uvAnim?.flipV ?? n.render?.flip[1] ?? 0) ? 1 : 0;

    em.particles.push({
      alive: true,
      age: 0,
      lifetime,
      x: px,
      y: py,
      z: pz,
      vx,
      vy,
      vz,
      sizeX,
      sizeY,
      sizeZ,
      rotX,
      rotY,
      rotZ,
      startR: col[0],
      startG: col[1],
      startB: col[2],
      startA: col[3],
      rand1: Math.random(),
      rand2: Math.random(),
      rand3: Math.random(),
      rand4: Math.random(),
      uvRandX: Math.random(),
      uvRandY: Math.random(),
      flipU,
      flipV,
      rowIdx,
      spinSign,
    });

    // Sub-emitters on Birth (type == 0)
    if (n.subs && n.subs.length > 0) {
      for (const se of n.subs) {
        if (se.type === 0 && Math.random() <= se.prob) {
          const target = inst.emitters[se.idx];
          if (target && !target.node.empty) {
            this.emitParticle(inst, target, [px, py, pz]);
          }
        }
      }
    }
  }

  private stepEmitter(inst: PrefabInstance, em: EmitterRuntime, dt: number) {
    const n = em.node;
    if (n.empty || !n.active) return;

    const sDt = dt * (n.simSpeed ?? 1) * (inst.opts.speed ?? 1);
    const prevTime = em.time;
    em.time += sDt;

    const dur = Math.max(0.01, n.duration ?? 1.0);

    // Advance shape arc angle (for Sword Trail sparks!)
    if (n.shape?.enabled && n.shape.arcSpeed) {
      const aSpd = evalMinMaxCurve(n.shape.arcSpeed, clamp((em.time % dur) / dur, 0, 1), 0.5, 1);
      em.arcAngle += aSpd * (n.shape.arc * DEG2RAD) * sDt;
    }

    // Emit new particles if past startDelay & not stopped & not sub-only
    const afterDelay = em.time - em.delay;
    const prevAfterDelay = prevTime - em.delay;
    const stopAfter = inst.opts.stopEmissionAfterSec;
    const canEmitTime =
      !em.stopped &&
      !n.isSub &&
      afterDelay >= 0 &&
      (n.looping || afterDelay <= dur) &&
      (stopAfter === undefined || inst.elapsed <= stopAfter);

    if (canEmitTime && n.emission?.enabled) {
      const cycleT = n.looping ? afterDelay % dur : clamp(afterDelay, 0, dur);
      const normT = clamp(cycleT / dur, 0, 1);

      // Rate over time
      const rate = evalMinMaxCurve(n.emission.rate, normT, 0.5, 0);
      if (rate > 0) {
        em.emitAcc += rate * sDt;
        const count = Math.min(30, Math.floor(em.emitAcc));
        em.emitAcc -= count;
        for (let k = 0; k < count; k++) {
          this.emitParticle(inst, em);
        }
      }

      // Rate over distance (fireball / iceball / laser trails!)
      const rateDist = evalMinMaxCurve(n.emission.rateDist, normT, 0.5, 0);
      if (rateDist > 0) {
        if (em.lastEmitPos) {
          const dist = Math.hypot(
            em.worldPos[0] - em.lastEmitPos[0],
            em.worldPos[1] - em.lastEmitPos[1],
            em.worldPos[2] - em.lastEmitPos[2]
          );
          // Normalize traveled distance by emitter scale so scaled arena projectiles
          // emit the exact same lush Unity rateOverDistance trail density as scale=1.0!
          const emScale = Math.max(0.32, (Math.abs(em.worldScale[0]) + Math.abs(em.worldScale[1])) * 0.5);
          em.distAcc += (dist / emScale) * rateDist;
          const cnt = Math.min(28, Math.floor(em.distAcc));
          em.distAcc -= cnt;
          for (let k = 0; k < cnt; k++) {
            const frac = (k + 1) / (cnt + 1);
            const ip: Vec3 = [
              lerp(em.lastEmitPos[0], em.worldPos[0], frac),
              lerp(em.lastEmitPos[1], em.worldPos[1], frac),
              lerp(em.lastEmitPos[2], em.worldPos[2], frac),
            ];
            this.emitParticle(inst, em, ip);
          }
        }
        em.lastEmitPos = [...em.worldPos] as Vec3;
      }

      // Bursts
      const bursts = n.emission.bursts;
      for (let bi = 0; bi < bursts.length; bi++) {
        const b = bursts[bi];
        const maxCycles = b.cycles <= 0 ? 9999 : b.cycles;
        const interval = Math.max(0.01, b.interval || 0.01);
        while (em.burstFired[bi] < maxCycles) {
          const fireAt = b.time + em.burstFired[bi] * interval;
          if (!n.looping && fireAt > dur + 0.001) break;
          const targetT = n.looping ? afterDelay : afterDelay;
          if (targetT >= fireAt && (prevAfterDelay < fireAt || em.burstFired[bi] === 0)) {
            em.burstFired[bi]++;
            if (Math.random() <= b.prob) {
              const cnt = Math.min(
                120,
                Math.max(0, Math.round(evalMinMaxCurve(b.count, normT, Math.random(), 1)))
              );
              for (let k = 0; k < cnt; k++) {
                this.emitParticle(inst, em);
              }
            }
          } else {
            break;
          }
        }
      }
    }

    // Update existing particles
    const scaleMag = Math.abs(em.worldScale[0] + em.worldScale[1]) * 0.5;
    for (let i = em.particles.length - 1; i >= 0; i--) {
      const p = em.particles[i];
      p.age += sDt;
      if (p.age >= p.lifetime) {
        // Sub-emitters on Death (type == 2)
        if (n.subs && n.subs.length > 0) {
          for (const se of n.subs) {
            if (se.type === 2 && Math.random() <= se.prob) {
              const target = inst.emitters[se.idx];
              if (target && !target.node.empty) {
                this.emitParticle(inst, target, [p.x, p.y, p.z]);
              }
            }
          }
        }
        em.particles.splice(i, 1);
        continue;
      }

      const t = clamp(p.age / p.lifetime, 0, 1);

      // Gravity
      const grav = evalMinMaxCurve(n.gravity, t, p.rand1, 0);
      if (grav !== 0) {
        p.vy -= 9.81 * grav * (n.localSpace ? 1 : scaleMag) * sDt;
      }

      // Force over lifetime
      if (n.force) {
        const fx = evalMinMaxCurve(n.force.x, t, p.rand1, 0);
        const fy = evalMinMaxCurve(n.force.y, t, p.rand2, 0);
        const fz = evalMinMaxCurve(n.force.z, t, p.rand3, 0);
        if (n.force.inWorld || n.localSpace) {
          p.vx += fx * sDt;
          p.vy += fy * sDt;
          p.vz += fz * sDt;
        } else {
          const wf = quatRotateVec3(em.worldRot, [fx * scaleMag, fy * scaleMag, fz * scaleMag]);
          p.vx += wf[0] * sDt;
          p.vy += wf[1] * sDt;
          p.vz += wf[2] * sDt;
        }
      }

      // Velocity over lifetime
      let addVx = 0, addVy = 0, addVz = 0;
      let speedMod = 1;
      if (n.vel) {
        addVx = evalMinMaxCurve(n.vel.x, t, p.rand1, 0);
        addVy = evalMinMaxCurve(n.vel.y, t, p.rand2, 0);
        addVz = evalMinMaxCurve(n.vel.z, t, p.rand3, 0);
        speedMod = evalMinMaxCurve(n.vel.speedMod, t, p.rand4, 1);

        // Orbital velocity around emitter origin + orbitalOffset (exact Unity VelocityOverLifetime)
        const orbX = evalMinMaxCurve(n.vel.orbX, t, p.rand1, 0);
        const orbY = evalMinMaxCurve(n.vel.orbY, t, p.rand2, 0);
        const orbZ = evalMinMaxCurve(n.vel.orbZ, t, p.rand3, 0);
        if (orbX !== 0 || orbY !== 0 || orbZ !== 0) {
          const offX = n.vel.orbOffX ? evalMinMaxCurve(n.vel.orbOffX, t, p.rand1, 0) : 0;
          const offY = n.vel.orbOffY ? evalMinMaxCurve(n.vel.orbOffY, t, p.rand2, 0) : 0;
          const offZ = n.vel.orbOffZ ? evalMinMaxCurve(n.vel.orbOffZ, t, p.rand3, 0) : 0;
          let rLx: number, rLy: number, rLz: number;
          if (n.localSpace) {
            rLx = p.x - offX;
            rLy = p.y - offY;
            rLz = p.z - offZ;
          } else {
            const invRot: Quat = [-em.worldRot[0], -em.worldRot[1], -em.worldRot[2], em.worldRot[3]];
            const relW: Vec3 = [
              (p.x - em.worldPos[0]) / Math.max(0.0001, scaleMag),
              (p.y - em.worldPos[1]) / Math.max(0.0001, scaleMag),
              (p.z - em.worldPos[2]) / Math.max(0.0001, scaleMag),
            ];
            const relL = quatRotateVec3(invRot, relW);
            rLx = relL[0] - offX;
            rLy = relL[1] - offY;
            rLz = relL[2] - offZ;
          }
          // ω × r
          addVx += orbY * rLz - orbZ * rLy;
          addVy += orbZ * rLx - orbX * rLz;
          addVz += orbX * rLy - orbY * rLx;
        }
        const radial = evalMinMaxCurve(n.vel.radial, t, p.rand1, 0);
        if (radial !== 0) {
          const rx = n.localSpace ? p.x : p.x - em.worldPos[0];
          const ry = n.localSpace ? p.y : p.y - em.worldPos[1];
          const rz = n.localSpace ? p.z : p.z - em.worldPos[2];
          const rl = Math.hypot(rx, ry, rz) || 1;
          addVx += (rx / rl) * radial;
          addVy += (ry / rl) * radial;
          addVz += (rz / rl) * radial;
        }
        if (!n.vel.inWorld && !n.localSpace) {
          const wv = quatRotateVec3(em.worldRot, [addVx * scaleMag, addVy * scaleMag, addVz * scaleMag]);
          addVx = wv[0]; addVy = wv[1]; addVz = wv[2];
        }
      }

      // Limit velocity over lifetime
      if (n.limitVel) {
        const drag = evalMinMaxCurve(n.limitVel.drag, t, p.rand2, 0);
        if (drag > 0) {
          const factor = Math.max(0, 1 - drag * sDt);
          p.vx *= factor;
          p.vy *= factor;
          p.vz *= factor;
        }
        const maxSpd = evalMinMaxCurve(n.limitVel.mag, t, p.rand1, 1) * (n.localSpace ? 1 : scaleMag);
        const curSpd = Math.hypot(p.vx, p.vy, p.vz);
        if (curSpd > maxSpd && curSpd > 1e-5) {
          const targetSpd = lerp(curSpd, maxSpd, clamp(n.limitVel.dampen * sDt * 12, 0, 1));
          const ratio = targetSpd / curSpd;
          p.vx *= ratio;
          p.vy *= ratio;
          p.vz *= ratio;
        }
      }

      // Noise module
      if (n.noise) {
        const str = evalMinMaxCurve(n.noise.strength, t, p.rand3, 0) * (n.localSpace ? 1 : scaleMag);
        if (str !== 0) {
          const scroll = evalMinMaxCurve(n.noise.scroll, t, p.rand4, 0) * this.totalTime;
          const nv = fastNoise3(p.x * n.noise.freq + scroll, p.y * n.noise.freq + scroll, p.z * n.noise.freq);
          const damping = n.noise.damping ? 0.55 : 1.0;
          addVx += nv[0] * str * damping;
          addVy += nv[1] * str * damping;
          addVz += nv[2] * str * damping;
        }
      }

      p.x += (p.vx * speedMod + addVx) * sDt;
      p.y += (p.vy * speedMod + addVy) * sDt;
      p.z += (p.vz * speedMod + addVz) * sDt;

      // Continuous Birth sub-emitter trailing (e.g. CFXR3 Ice Shield Orbital -> Ice trail stars!)
      if (n.subs && n.subs.length > 0) {
        for (const se of n.subs) {
          if (se.type !== 0) continue;
          const target = inst.emitters[se.idx];
          if (!target || target.node.empty || !target.node.emission?.enabled) continue;
          const subDur = Math.max(0.01, target.node.duration ?? 1.0);
          if (!target.node.looping && p.age > subDur) continue;
          const subRate = evalMinMaxCurve(target.node.emission.rate, clamp(p.age / subDur, 0, 1), p.rand2, 0);
          if (subRate > 0) {
            p.subAcc = (p.subAcc ?? 0) + subRate * sDt;
            const emitCnt = Math.min(8, Math.floor(p.subAcc));
            p.subAcc -= emitCnt;
            if (emitCnt > 0) {
              let wp: Vec3;
              if (n.localSpace) {
                const sp: Vec3 = [p.x * em.worldScale[0], p.y * em.worldScale[1], p.z * em.worldScale[2]];
                const rp = quatRotateVec3(em.worldRot, sp);
                wp = [em.worldPos[0] + rp[0], em.worldPos[1] + rp[1], em.worldPos[2] + rp[2]];
              } else {
                wp = [p.x, p.y, p.z];
              }
              for (let k = 0; k < emitCnt; k++) {
                if (Math.random() <= se.prob) {
                  this.emitParticle(inst, target, wp);
                }
              }
            }
          }
        }
      }

      // Rotation over lifetime (Unity stores angular velocity in radians/sec)
      if (n.rotLife) {
        if (n.rotLife.sep) {
          p.rotX += evalMinMaxCurve(n.rotLife.x, t, p.rand1, 0) * sDt;
          p.rotY += evalMinMaxCurve(n.rotLife.y, t, p.rand2, 0) * sDt;
          p.rotZ += evalMinMaxCurve(n.rotLife.z, t, p.rand3, 0) * p.spinSign * sDt;
        } else {
          p.rotZ += evalMinMaxCurve(n.rotLife.z, t, p.rand3, 0) * p.spinSign * sDt;
        }
      }
    }
  }

  private stepAll(dt: number) {
    for (let ii = this.instances.length - 1; ii >= 0; ii--) {
      const inst = this.instances[ii];
      inst.elapsed += dt;

      if (!inst.started) {
        if (inst.elapsed >= inst.delay) {
          inst.started = true;
          inst.elapsed = 0;
          this.updateInstanceTransforms(inst);
          this.prewarmInstance(inst);
        } else {
          continue;
        }
      }

      // Optional projectile travel from hero -> enemy
      if (inst.opts.travelTo && inst.endWorldPos) {
        const dur = Math.max(0.05, inst.opts.travelTo.durationSec);
        let prog = clamp(inst.elapsed / dur, 0, 1);
        if (inst.opts.travelTo.ease === 'easeOut') prog = 1 - (1 - prog) * (1 - prog);
        else if (inst.opts.travelTo.ease === 'easeIn') prog = prog * prog;
        const arc = Math.sin(prog * Math.PI) * (inst.opts.travelTo.arcY ?? 0);
        inst.worldPos = [
          lerp(inst.startWorldPos[0], inst.endWorldPos[0], prog),
          lerp(inst.startWorldPos[1], inst.endWorldPos[1], prog) + arc,
          lerp(inst.startWorldPos[2], inst.endWorldPos[2], prog),
        ];
        if (inst.opts.travelTo.scaleFrom !== undefined || inst.opts.travelTo.scaleTo !== undefined) {
          const sFrom = inst.opts.travelTo.scaleFrom ?? 1;
          const sTo = inst.opts.travelTo.scaleTo ?? 1;
          const sMul = lerp(sFrom, sTo, Math.pow(prog, 0.92));
          inst.worldScale = [
            inst.baseScale[0] * sMul,
            inst.baseScale[1] * sMul,
            inst.baseScale[2] * sMul,
          ];
        }
        if (prog >= 1) {
          for (const em of inst.emitters) em.stopped = true;
        }
      }

      this.updateInstanceTransforms(inst);

      let anyAlive = false;
      for (const em of inst.emitters) {
        this.stepEmitter(inst, em, dt);
        if (em.particles.length > 0) {
          anyAlive = true;
        } else if (
          !em.node.empty &&
          em.node.active &&
          !em.node.isSub &&
          !em.stopped &&
          (em.node.looping || em.time < (em.node.duration ?? 1) + em.delay) &&
          (inst.opts.stopEmissionAfterSec === undefined || inst.elapsed <= inst.opts.stopEmissionAfterSec)
        ) {
          anyAlive = true;
        }
      }

      if (!anyAlive || (inst.opts.maxLifeSec !== undefined && inst.elapsed > inst.opts.maxLifeSec)) {
        this.instances.splice(ii, 1);
      }
    }
  }

  private stepWeaponTrails(dt: number) {
    for (let i = this.weaponTrails.length - 1; i >= 0; i--) {
      const wt = this.weaponTrails[i];
      if (wt.delay > 0) {
        wt.delay -= dt;
        continue;
      }
      wt.elapsed += dt;
      if (wt.elapsed >= wt.duration) {
        this.weaponTrails.splice(i, 1);
      }
    }
  }

  private renderWeaponTrails(cssW: number, cssH: number) {
    const gl = this.gl;
    if (!gl || !this.trailProg || this.weaponTrails.length === 0) return;

    const arenaScale = Math.min(1.32, Math.max(0.72, cssH / 380));
    gl.useProgram(this.trailProg);
    gl.bindVertexArray(this.quadVao);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(this.tLocs.uViewportCss, cssW, cssH);
    gl.uniform1f(this.tLocs.uTime, this.totalTime);

    for (const wt of this.weaponTrails) {
      if (wt.delay > 0) continue;
      const o = wt.opts;
      const frameList = o.frames && o.frames.length > 0 ? o.frames : [o.src];
      const fps = o.frameFps ?? 14;
      const rawIdx = wt.elapsed * fps;
      const f0 = Math.floor(rawIdx) % frameList.length;
      const f1 = (f0 + 1) % frameList.length;
      const rawFrac = rawIdx - Math.floor(rawIdx);
      // Smooth hold-then-morph crossfade so comic ink frames stay razor crisp while dancing!
      const frameBlend =
        frameList.length > 1
          ? clamp((rawFrac - 0.18) / 0.64, 0, 1)
          : 0;

      const meta = this.getSpriteTexture(frameList[f0]);
      if (!meta || !meta.ready) continue;
      const metaNext = frameList.length > 1 ? this.getSpriteTexture(frameList[f1]) : null;
      const useNext = metaNext && metaNext.ready ? metaNext.tex : meta.tex;

      const prog = clamp(wt.elapsed / wt.duration, 0, 1);
      const isOrb = o.sweepMode === 'orb';
      const chargeFrac = isOrb ? clamp(o.chargeFrac ?? 0.3, 0.08, 0.6) : 0;

      let nx = o.x;
      let ny = o.y;
      if (isOrb && o.toX !== undefined && o.toY !== undefined) {
        const flyEnd = 0.90;
        const flyProg = clamp((prog - chargeFrac) / Math.max(0.05, flyEnd - chargeFrac), 0, 1);
        nx = lerp(o.x, o.toX, flyProg);
        ny = lerp(o.y, o.toY, flyProg);
        if (o.arcWorldY) {
          // Exact 1:1 match with Unity CFXR projectile arcY in screen normalized coordinates!
          const arcScreenY = (Math.sin(flyProg * Math.PI) * o.arcWorldY) / (2 * this.worldHalfH);
          ny -= arcScreenY;
        }
      }

      const cx = nx * cssW;
      const cy = ny * cssH;
      const aspectRatio = meta.h / Math.max(1, meta.w);

      let drawW = o.widthPx * arenaScale;
      if (o.anchorLeft && o.toX !== undefined && o.toY !== undefined) {
        drawW = Math.max(48, Math.hypot((o.toX - o.x) * cssW, (o.toY - o.y) * cssH));
      }
      const drawH = drawW * aspectRatio;

      // Kinetic swing & elastic impact stretch (feels alive, never a static flat sprite!)
      const easeOut = 1 - Math.pow(1 - prog, 2.4);
      const peak = Math.sin(Math.min(1, prog * 1.65) * Math.PI);
      let stretchX = o.anchorLeft ? 1.0 + 0.04 * peak : 0.90 + 0.16 * easeOut + 0.05 * peak;
      let stretchY = o.anchorLeft ? 0.92 + 0.14 * peak : 0.92 + 0.12 * easeOut + 0.04 * peak;

      let swingOffsetDeg = 0;
      if (isOrb) {
        const growT = clamp(prog / 0.88, 0, 1);
        const burstT = clamp((prog - 0.86) / 0.14, 0, 1);
        const flying = prog >= chargeFrac && prog < 0.88 ? 1 : 0;
        // Starts compact (0.16x) in hand and grows continuously larger all the way to impact (1.44x) -> explosive burst swell!
        const growScale =
          lerp(0.16, 1.44, Math.pow(growT, 0.92)) + Math.sin(prog * 30) * 0.025 * (1 - burstT);
        const burstScale = 1 + 0.34 * burstT;
        stretchX = growScale * (flying ? 1.1 : 1.0) * burstScale;
        stretchY = growScale * (flying ? 0.94 : 1.0) * burstScale;
        // Accelerating continuous vortex spin matching flame spiral!
        swingOffsetDeg = (o.spinDeg ?? -680) * (prog * prog * 0.55 + prog * 0.45);
      } else if (o.spinDeg) {
        swingOffsetDeg = o.spinDeg * easeOut;
      } else if (o.sweepMode === 'arc-ccw') {
        swingOffsetDeg = lerp(14, -12, easeOut);
      } else if (o.sweepMode === 'arc-cw') {
        swingOffsetDeg = lerp(-14, 12, easeOut);
      } else if (o.sweepMode === 'linear' && !o.anchorLeft) {
        swingOffsetDeg = lerp(-5, 5, easeOut);
      }

      const flipSign = o.flipX ? -1 : 1;
      const rotRad = ((o.rotateDeg ?? 0) + swingOffsetDeg * flipSign) * DEG2RAD;

      const sweepModeInt =
        o.sweepMode === 'arc-ccw'
          ? 0
          : o.sweepMode === 'arc-cw'
          ? 1
          : o.sweepMode === 'linear'
          ? 2
          : o.sweepMode === 'radial'
          ? 3
          : 4;

      const spanDeg = o.sweepSpanDeg ?? 295;
      const isFullCircle = spanDeg >= 350 ? 1.0 : 0.0;

      gl.uniform2f(this.tLocs.uCenterCss, cx, cy);
      gl.uniform2f(this.tLocs.uSizeCss, drawW, drawH);
      gl.uniform1f(this.tLocs.uRotRad, rotRad);
      gl.uniform1f(this.tLocs.uFlipX, flipSign);
      gl.uniform1f(this.tLocs.uFlipY, o.flipY ? -1 : 1);
      gl.uniform1f(this.tLocs.uAnchorLeft, o.anchorLeft ? 1.0 : 0.0);
      gl.uniform1f(this.tLocs.uStretchX, stretchX);
      gl.uniform1f(this.tLocs.uStretchY, stretchY);

      gl.uniform1f(this.tLocs.uProgress, prog);
      gl.uniform1f(this.tLocs.uSeed, wt.seed);
      gl.uniform1i(this.tLocs.uSweepMode, sweepModeInt);
      gl.uniform2f(this.tLocs.uPivot, (o.sweepCxPct ?? 50) / 100, (o.sweepCyPct ?? 50) / 100);
      gl.uniform1f(this.tLocs.uArcStartRad, (o.sweepStartDeg ?? 38) * DEG2RAD);
      gl.uniform1f(this.tLocs.uArcSpanRad, spanDeg * DEG2RAD);
      gl.uniform1f(this.tLocs.uDirRad, (o.sweepDirDeg ?? 90) * DEG2RAD);
      gl.uniform1f(this.tLocs.uIsFullCircle, isFullCircle);
      gl.uniform1f(this.tLocs.uChargeFrac, chargeFrac);
      gl.uniform3f(this.tLocs.uGlowColor, wt.glowRgb[0], wt.glowRgb[1], wt.glowRgb[2]);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, meta.tex);
      gl.uniform1i(this.tLocs.uTex, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, useNext);
      gl.uniform1i(this.tLocs.uTexNext, 1);
      gl.uniform1f(this.tLocs.uFrameBlend, metaNext && metaNext.ready ? frameBlend : 0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  private renderFrame() {
    const gl = this.gl;
    if (!gl || !this.particleProg) return;

    const dpr = getVfxCanvasDpr();
    const cssW = this.canvas.clientWidth || 420;
    const cssH = this.canvas.clientHeight || 380;
    const w = Math.max(2, Math.round(cssW * dpr));
    const h = Math.max(2, Math.round(cssH * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }

    if (this.instances.length === 0 && this.weaponTrails.length === 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }

    this.ensureFbos(w, h);

    // 1. Render all active CFXR emitters into HDR sceneFbo
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    if (this.bundle && this.instances.length > 0) {
    gl.useProgram(this.particleProg);
    const aspect = w / Math.max(1, h);
    const fovScale = 1 / Math.tan((this.fovDeg * DEG2RAD) / 2);
    gl.uniform4f(this.pLocs.uCamParams, fovScale / aspect, fovScale, this.camDist, 1);
    gl.uniform1f(this.pLocs.uTime, this.totalTime);

    // Collect drawable emitters sorted by orderInLayer / sortFudge (so background glow draws before foreground sparks!)
    const drawList: { inst: PrefabInstance; em: EmitterRuntime; mat: UnityMaterialAsset; sortKey: number }[] = [];
    for (const inst of this.instances) {
      if (!inst.started) continue;
      for (const em of inst.emitters) {
        if (em.particles.length === 0) continue;
        const r = em.node.render;
        if (!r || !r.enabled || r.mode === 5 || !r.mat) continue;
        const mat = this.bundle.materials[r.mat];
        if (!mat || mat.shader === 'distortion') continue;
        const sortKey = (r.orderInLayer ?? 0) * 100 - (r.sortFudge ?? 0) + (mat.blend === 'additive' ? 10 : 0);
        drawList.push({ inst, em, mat, sortKey });
      }
    }
    drawList.sort((a, b) => a.sortKey - b.sortKey);

    gl.bindVertexArray(this.batchVao);

    const colTmp: Rgba = [1, 1, 1, 1];
    const secTmp: Rgba = [0, 0, 0, 0];

    for (const item of drawList) {
      const { inst, em, mat } = item;
      const n = em.node;
      const r = n.render!;
      const tint = inst.opts.tint;
      const hueShiftDeg = inst.opts.hueShiftDeg ?? 0;
      const satMul = inst.opts.satMul ?? 1;
      const hasHsvShift = Math.abs(hueShiftDeg) > 0.5 || Math.abs(satMul - 1) > 0.01;
      // Precompute YIQ-like fast hue rotation matrix preserving luminance & white cores
      const hueRad = hueShiftDeg * DEG2RAD;
      const cosH = Math.cos(hueRad);
      const sinH = Math.sin(hueRad);

      let vCount = 0;
      let iCount = 0;

      const mesh = r.mode === 4 && r.mesh ? this.bundle.meshes[r.mesh] : null;
      const absScaleX = Math.abs(em.worldScale[0]);
      const absScaleY = Math.abs(em.worldScale[1]);
      const absScaleZ = Math.abs(em.worldScale[2]);

      for (let pi = 0; pi < em.particles.length; pi++) {
        const p = em.particles[pi];
        const t = clamp(p.age / p.lifetime, 0, 1);

        // Color * ColorOverLifetime * optional tint
        let cr = p.startR, cg = p.startG, cb = p.startB, ca = p.startA;
        if (n.colLife) {
          evalMinMaxGradient(n.colLife, t, p.rand1, colTmp);
          cr *= colTmp[0];
          cg *= colTmp[1];
          cb *= colTmp[2];
          ca *= colTmp[3];
        }
        if (hasHsvShift) {
          // True HSV hue-shift & saturation preserving pure white-hot HDR cores!
          const maxC = Math.max(cr, cg, cb);
          const minC = Math.min(cr, cg, cb);
          const delta = maxC - minC;
          if (delta > 1e-4 && maxC > 1e-4) {
            let h = 0;
            if (maxC === cr) h = ((cg - cb) / delta) % 6;
            else if (maxC === cg) h = (cb - cr) / delta + 2;
            else h = (cr - cg) / delta + 4;
            h = (h * 60 + hueShiftDeg) % 360;
            if (h < 0) h += 360;
            const s = clamp((delta / maxC) * satMul, 0, 1);
            const v = maxC;
            const c = v * s;
            const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
            const m = v - c;
            if (h < 60) { cr = c + m; cg = x + m; cb = m; }
            else if (h < 120) { cr = x + m; cg = c + m; cb = m; }
            else if (h < 180) { cr = m; cg = c + m; cb = x + m; }
            else if (h < 240) { cr = m; cg = x + m; cb = c + m; }
            else if (h < 300) { cr = x + m; cg = m; cb = c + m; }
            else { cr = c + m; cg = m; cb = x + m; }
          }
          void cosH;
          void sinH;
        }
        if (tint) {
          cr *= tint[0];
          cg *= tint[1];
          cb *= tint[2];
        }
        if (ca <= 0.002) continue;

        // Size * SizeOverLifetime
        let sx = p.sizeX;
        let sy = p.sizeY;
        let sz = p.sizeZ;
        if (n.sizeLife) {
          const mx = evalMinMaxCurve(n.sizeLife.x, t, p.rand2, 1);
          if (n.sizeLife.sep) {
            sx *= mx;
            sy *= evalMinMaxCurve(n.sizeLife.y, t, p.rand2, 1);
            sz *= evalMinMaxCurve(n.sizeLife.z, t, p.rand2, 1);
          } else {
            sx *= mx;
            sy *= mx;
            sz *= mx;
          }
        }
        sx *= absScaleX;
        sy *= absScaleY;
        sz *= absScaleZ;
        if (sx <= 0.0005 && sy <= 0.0005) continue;

        // World position (resolve Local vs World space)
        let wx: number, wy: number, wz: number;
        if (n.localSpace) {
          const sp: Vec3 = [p.x * em.worldScale[0], p.y * em.worldScale[1], p.z * em.worldScale[2]];
          const wp = quatRotateVec3(em.worldRot, sp);
          wx = em.worldPos[0] + wp[0];
          wy = em.worldPos[1] + wp[1];
          wz = em.worldPos[2] + wp[2];
        } else {
          wx = p.x;
          wy = p.y;
          wz = p.z;
        }

        // Texture sheet UV bounds + flipbook blend
        let u0 = 0, v0 = 0, u1 = 1, v1 = 1;
        let u20 = p.uvRandX, v20 = p.uvRandY, u21 = p.uvRandX, v21 = p.uvRandY;
        let fbBlend = 0;
        if (n.uvAnim && (n.uvAnim.tx > 1 || n.uvAnim.ty > 1)) {
          const tx = Math.max(1, n.uvAnim.tx);
          const ty = Math.max(1, n.uvAnim.ty);
          const total = n.uvAnim.mode === 1 ? tx : tx * ty;
          const startF = evalMinMaxCurve(n.uvAnim.start, t, p.rand3, 0);
          let fNorm = 0;
          if (n.uvAnim.timeMode === 2) {
            fNorm = ((p.age * n.uvAnim.fps) / total + startF) % 1;
          } else {
            const rawF = evalMinMaxCurve(n.uvAnim.frame, t, p.rand3, 0);
            fNorm = (rawF * (n.uvAnim.cycles || 1) + startF) % 1;
          }
          if (fNorm < 0) fNorm += 1;
          const fFloat = clamp(fNorm, 0, 0.9999) * total;
          const fIdx = Math.floor(fFloat);
          fbBlend = fFloat - fIdx;
          const fIdx2 = (fIdx + 1) % total;

          const getCell = (fi: number) => {
            const colI = n.uvAnim!.mode === 1 ? fi % tx : fi % tx;
            const rowI = n.uvAnim!.mode === 1 ? p.rowIdx % ty : Math.floor(fi / tx) % ty;
            let cu0 = colI / tx;
            let cu1 = (colI + 1) / tx;
            // Unity row 0 is top of sheet -> v near 1.0 (with UNPACK_FLIP_Y_WEBGL = true)
            let cv1 = 1 - rowI / ty;
            let cv0 = 1 - (rowI + 1) / ty;
            if (p.flipU) { const tmp = cu0; cu0 = cu1; cu1 = tmp; }
            if (p.flipV) { const tmp = cv0; cv0 = cv1; cv1 = tmp; }
            return [cu0, cv0, cu1, cv1];
          };
          [u0, v0, u1, v1] = getCell(fIdx);
          if (mat.flipbookBlend) {
            [u20, v20, u21, v21] = getCell(fIdx2);
          }
        } else {
          if (p.flipU) { u0 = 1; u1 = 0; }
          if (p.flipV) { v0 = 1; v1 = 0; }
        }

        // Custom1 & SecondColor (drives CFXR Dissolve, DoubleDissolve, SecondColorLerp, ProceduralRing!)
        let c1x = 0, c1y = mat.flipbookBlend ? fbBlend : 0, c1z = 0, c1w = 0;
        if (n.custom?.v0) {
          const v0Arr = n.custom.v0;
          if (v0Arr[0]) c1x = evalMinMaxCurve(v0Arr[0], t, p.rand1, 0);
          if (v0Arr[1] && !mat.flipbookBlend) c1y = evalMinMaxCurve(v0Arr[1], t, p.rand2, 0);
          if (v0Arr[2]) c1z = evalMinMaxCurve(v0Arr[2], t, p.rand3, 0);
          if (v0Arr[3]) c1w = evalMinMaxCurve(v0Arr[3], t, p.rand4, 0);
        } else if (mat.dissolve) {
          // Safe fallback if material enables dissolve without explicit custom stream
          c1x = t;
        }

        let scR = 0, scG = 0, scB = 0, scA = 0;
        let ringFrac = 0;
        if (mat.shader === 'ring') {
          // Procedural Ring shader reads ringData in vSecondColor: x=b, y=t, z=smooth, w=rot
          const rw = n.custom?.v1?.[0]
            ? evalMinMaxCurve(n.custom.v1[0], t, p.rand1, sx * 0.25) * absScaleX
            : sx * 0.25;
          const rSmooth = n.custom?.v1?.[1]
            ? evalMinMaxCurve(n.custom.v1[1], t, p.rand2, sx * 0.08) * absScaleX
            : sx * 0.08;
          const rRot = n.custom?.v1?.[2] ? evalMinMaxCurve(n.custom.v1[2], t, p.rand3, 0) : 0;
          const clampedW = Math.min(sx, Math.max(0.01, rw));
          ringFrac = clampedW / Math.max(0.01, sx);
          scR = Math.pow(1 - ringFrac, 2);
          scG = 1 - mat.ringTopOffset;
          scB = rSmooth / Math.max(0.01, sx);
          scA = rRot;
        } else if (n.custom?.col1) {
          evalMinMaxGradient(n.custom.col1, t, p.rand2, secTmp);
          scR = secTmp[0]; scG = secTmp[1]; scB = secTmp[2]; scA = secTmp[3];
        } else if (n.custom?.col0) {
          evalMinMaxGradient(n.custom.col0, t, p.rand2, secTmp);
          scR = secTmp[0]; scG = secTmp[1]; scB = secTmp[2]; scA = secTmp[3];
        }

        const pivX = r.pivot[0];
        const pivY = r.pivot[1];
        const pivZ = r.pivot[2];

        if (r.mode === 4 && mesh) {
          // ================================================================
          // 3D MESH PARTICLE (Sword Slashes, Electric Arcs, Rings, Stars!)
          // ================================================================
          const mvCount = mesh.pos.length / 3;
          const miCount = mesh.idx.length;
          if (vCount + mvCount > MAX_BATCH_VERTS || iCount + miCount > MAX_BATCH_INDICES) break;

          const pQuat = quatFromUnityEuler(p.rotX, p.rotY, p.rotZ);
          const isViewMesh = r.alignment === 0 && !mat.worldSpaceRing;
          const finalRot = isViewMesh
            ? pQuat
            : quatNormalize(quatMul(em.worldRot, pQuat));

          const flipSignX = em.worldScale[0] < 0 && !isViewMesh ? -1 : 1;
          const baseV = vCount;

          for (let vi = 0; vi < mvCount; vi++) {
            let px = mesh.pos[vi * 3];
            let py = mesh.pos[vi * 3 + 1];
            let pz = mesh.pos[vi * 3 + 2];
            const rawU = mesh.uv[vi * 2];
            const rawV = mesh.uv[vi * 2 + 1];

            let mu = lerp(u0, u1, rawU);
            let mv = lerp(v0, v1, rawV);
            let mu2 = mat.flipbookBlend ? lerp(u20, u21, rawU) : p.uvRandX;
            let mv2 = mat.flipbookBlend ? lerp(v20, v21, rawV) : p.uvRandY;

            if (mat.shader === 'ring') {
              // Exact Unity CFXR_PASSES.cginc L1027-1057 procedural ring inward vertex push
              const cartX = mesh.uv2 ? mesh.uv2[vi * 2] : px;
              const cartY = mesh.uv2 ? mesh.uv2[vi * 2 + 1] : py;
              if (mat.worldSpaceRing) {
                px -= mesh.norm[vi * 3] * rawV * ringFrac;
                py -= mesh.norm[vi * 3 + 1] * rawV * ringFrac;
                pz -= mesh.norm[vi * 3 + 2] * rawV * ringFrac;
              } else {
                px -= cartX * rawV * ringFrac;
                py -= cartY * rawV * ringFrac;
              }
              mu = rawU + scA;
              mv = rawV;
              mu2 = cartX - cartX * rawV * ringFrac;
              mv2 = cartY - cartY * rawV * ringFrac;
            }

            const mx = (px + pivX) * sx * flipSignX;
            const my = (py + pivY) * sy;
            const mz = (pz + pivZ) * sz;
            const rp = quatRotateVec3(finalRot, [mx, my, mz]);

            const nx = mesh.norm[vi * 3] * flipSignX;
            const ny = mesh.norm[vi * 3 + 1];
            const nz = mesh.norm[vi * 3 + 2];
            const rn = quatRotateVec3(finalRot, [nx, ny, nz]);

            const off = vCount * VERTEX_FLOATS;
            this.vData[off] = wx + rp[0];
            this.vData[off + 1] = wy + rp[1];
            this.vData[off + 2] = wz + rp[2];
            this.vData[off + 3] = rn[0];
            this.vData[off + 4] = rn[1];
            this.vData[off + 5] = rn[2];
            this.vData[off + 6] = cr;
            this.vData[off + 7] = cg;
            this.vData[off + 8] = cb;
            this.vData[off + 9] = ca;
            this.vData[off + 10] = mu;
            this.vData[off + 11] = mv;
            this.vData[off + 12] = mu2;
            this.vData[off + 13] = mv2;
            this.vData[off + 14] = c1x;
            this.vData[off + 15] = c1y;
            this.vData[off + 16] = c1z;
            this.vData[off + 17] = c1w;
            this.vData[off + 18] = scR;
            this.vData[off + 19] = scG;
            this.vData[off + 20] = scB;
            this.vData[off + 21] = scA;
            vCount++;
          }
          for (let ii = 0; ii < miCount; ii++) {
            this.iData[iCount++] = baseV + mesh.idx[ii];
          }
        } else {
          // ================================================================
          // BILLBOARD / STRETCHED / HORIZONTAL / VERTICAL QUAD PARTICLE
          // ================================================================
          if (vCount + 4 > MAX_BATCH_VERTS || iCount + 6 > MAX_BATCH_INDICES) break;

          let rightX = 1, rightY = 0, rightZ = 0;
          let upX = 0, upY = 1, upZ = 0;
          let halfW = sx * 0.5;
          let halfH = sy * 0.5;

          if (r.mode === 1) {
            // Unity Stretched Billboard: stretches HORIZONTALLY along U (+X = velocity direction)!
            let tvx = p.vx, tvy = p.vy, tvz = p.vz;
            if (n.localSpace) {
              const wv = quatRotateVec3(em.worldRot, [tvx, tvy, tvz]);
              tvx = wv[0]; tvy = wv[1]; tvz = wv[2];
            }
            const spd2d = Math.hypot(tvx, tvy);
            const spd3d = Math.hypot(tvx, tvy, tvz);
            const dirSign = r.lenScale < 0 ? -1 : 1;
            let ux = 0;
            let uy = 1;
            if (spd2d > 1e-4) {
              ux = tvx / spd2d;
              uy = tvy / spd2d;
            } else {
              // Zero-velocity stretched billboard (e.g. Magic Aura vertical rays): align to emitter local +Z
              const fwd = quatRotateVec3(em.worldRot, [0, 0, 1]);
              const fl = Math.hypot(fwd[0], fwd[1]);
              if (fl > 1e-4) {
                ux = fwd[0] / fl;
                uy = fwd[1] / fl;
              }
            }
            ux *= dirSign;
            uy *= dirSign;
            const stretchLen = sx * Math.max(0.15, Math.abs(r.lenScale)) + spd3d * Math.abs(r.velScale);
            rightX = ux;
            rightY = uy;
            rightZ = 0;
            upX = -uy;
            upY = ux;
            upZ = 0;
            halfH = sx * 0.5;
            halfW = Math.max(halfH, stretchLen * 0.5);
          } else if (r.mode === 2) {
            // Horizontal Billboard (lies flat on XZ ground plane!)
            const c = Math.cos(p.rotZ);
            const s = Math.sin(p.rotZ);
            rightX = c; rightY = 0; rightZ = s;
            upX = -s; upY = 0; upZ = c;
          } else if (r.alignment === 2) {
            // Unity RenderAlignment.Local (e.g. Runic Ground Circles, Ground Shockwaves rotated -90° on X!)
            const pQuat = quatFromUnityEuler(p.rotX, p.rotY, p.rotZ);
            const finalRot = quatNormalize(quatMul(em.worldRot, pQuat));
            const rVec = quatRotateVec3(finalRot, [1, 0, 0]);
            const uVec = quatRotateVec3(finalRot, [0, 1, 0]);
            rightX = rVec[0]; rightY = rVec[1]; rightZ = rVec[2];
            upX = uVec[0]; upY = uVec[1]; upZ = uVec[2];
          } else {
            // Standard Camera-Facing Billboard (mode 0 & 3)
            // Unity rotates billboard counter-clockwise on screen for -rotZ
            const c = Math.cos(-p.rotZ);
            const s = Math.sin(-p.rotZ);
            rightX = c; rightY = s; rightZ = 0;
            upX = -s; upY = c; upZ = 0;
          }

          // Pivot offset
          const cx = wx + rightX * (pivX * halfW * 2) + upX * (pivY * halfH * 2);
          const cy = wy + rightY * (pivX * halfW * 2) + upY * (pivY * halfH * 2);
          const cz = wz + rightZ * (pivX * halfW * 2) + upZ * (pivY * halfH * 2);

          const corners: [number, number, number, number, number, number][] = [
            [-1, -1, u0, v0, mat.flipbookBlend ? u20 : p.uvRandX, mat.flipbookBlend ? v20 : p.uvRandY],
            [1, -1, u1, v0, mat.flipbookBlend ? u21 : p.uvRandX, mat.flipbookBlend ? v20 : p.uvRandY],
            [1, 1, u1, v1, mat.flipbookBlend ? u21 : p.uvRandX, mat.flipbookBlend ? v21 : p.uvRandY],
            [-1, 1, u0, v1, mat.flipbookBlend ? u20 : p.uvRandX, mat.flipbookBlend ? v21 : p.uvRandY],
          ];

          const baseV = vCount;
          for (let ci = 0; ci < 4; ci++) {
            const [ox, oy, cu, cv, cu2, cv2] = corners[ci];
            const off = vCount * VERTEX_FLOATS;
            this.vData[off] = cx + rightX * (ox * halfW) + upX * (oy * halfH);
            this.vData[off + 1] = cy + rightY * (ox * halfW) + upY * (oy * halfH);
            this.vData[off + 2] = cz + rightZ * (ox * halfW) + upZ * (oy * halfH);
            // Smooth spherical billboard normal for Lit cartoon smoke!
            this.vData[off + 3] = ox * 0.55;
            this.vData[off + 4] = oy * 0.55;
            this.vData[off + 5] = -0.62;
            this.vData[off + 6] = cr;
            this.vData[off + 7] = cg;
            this.vData[off + 8] = cb;
            this.vData[off + 9] = ca;
            this.vData[off + 10] = cu;
            this.vData[off + 11] = cv;
            this.vData[off + 12] = mat.shader === 'ring' ? ox : cu2;
            this.vData[off + 13] = mat.shader === 'ring' ? oy : cv2;
            this.vData[off + 14] = c1x;
            this.vData[off + 15] = c1y;
            this.vData[off + 16] = c1z;
            this.vData[off + 17] = c1w;
            this.vData[off + 18] = scR;
            this.vData[off + 19] = scG;
            this.vData[off + 20] = scB;
            this.vData[off + 21] = scA;
            vCount++;
          }
          this.iData[iCount++] = baseV;
          this.iData[iCount++] = baseV + 1;
          this.iData[iCount++] = baseV + 2;
          this.iData[iCount++] = baseV;
          this.iData[iCount++] = baseV + 2;
          this.iData[iCount++] = baseV + 3;
        }
      }

      if (iCount === 0) continue;

      // Bind material uniforms & textures
      const shaderKind = mat.shader === 'glow' ? 1 : mat.shader === 'ring' ? 2 : mat.shader === 'distortion' ? 3 : 0;
      const blendMode = mat.blend === 'additive' ? 1 : mat.blend === 'premultiply' ? 2 : mat.blend === 'modulate' ? 3 : 0;

      if (blendMode === 1) {
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      } else {
        gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.uniform1i(this.pLocs.uShaderKind, shaderKind);
      gl.uniform1i(this.pLocs.uBlendMode, blendMode);
      gl.uniform1i(this.pLocs.uSingleChannel, mat.singleChannel ? 1 : 0);
      gl.uniform1f(this.pLocs.uHdrMultiply, mat.hdrMultiply);
      gl.uniform4fv(this.pLocs.uMainTexST, mat.mainTexST);

      gl.uniform1i(this.pLocs.uDissolve, mat.dissolve ? 1 : 0);
      gl.uniform1f(this.pLocs.uDissolveSmooth, mat.dissolveSmooth);
      gl.uniform1i(this.pLocs.uDissolveUvX, mat.dissolveUvX ? 1 : 0);
      gl.uniform1i(this.pLocs.uDoubleDissolve, mat.doubleDissolve ? 1 : 0);
      gl.uniform1i(this.pLocs.uInvertDissolve, mat.invertDissolve ? 1 : 0);
      gl.uniform4fv(this.pLocs.uDissolveTexST, mat.dissolveTexST);
      gl.uniform2fv(this.pLocs.uDissolveScroll, mat.dissolveScroll);

      gl.uniform1i(this.pLocs.uUvDistort, mat.uvDistort ? 1 : 0);
      gl.uniform1i(this.pLocs.uUv2Distort, mat.uv2Distort ? 1 : 0);
      gl.uniform1i(this.pLocs.uUvDistortAdd, mat.uvDistortAdd ? 1 : 0);
      gl.uniform1i(this.pLocs.uFadeAlongU, mat.fadeAlongU ? 1 : 0);
      gl.uniform1f(this.pLocs.uDistort, mat.distort);
      gl.uniform4fv(this.pLocs.uDistortScroll, mat.distortScroll);

      gl.uniform1i(this.pLocs.uOverlayMode, mat.overlayMode);
      gl.uniform1i(this.pLocs.uOverlayBlend, mat.overlayBlend);
      gl.uniform4fv(this.pLocs.uOverlayScroll, mat.overlayScroll);

      gl.uniform1i(this.pLocs.uSecondColor, mat.secondColor ? 1 : 0);
      gl.uniform1f(this.pLocs.uSecondColorSmooth, mat.secondColorSmooth);
      gl.uniform1i(this.pLocs.uFlipbookBlend, mat.flipbookBlend ? 1 : 0);

      gl.uniform1i(this.pLocs.uLighting, mat.lighting ? 1 : 0);
      gl.uniform3fv(this.pLocs.uShadowColor, mat.shadowColor);
      gl.uniform1f(this.pLocs.uDirectRamp, mat.directRamp);
      gl.uniform1f(this.pLocs.uIndirectMix, mat.indirectMix);

      gl.uniform1i(this.pLocs.uAlphaClip, mat.alphaClip ? 1 : 0);
      gl.uniform1f(this.pLocs.uCutoff, mat.cutoff);

      gl.uniform1f(this.pLocs.uGlowPow, mat.glowPow);
      gl.uniform1f(this.pLocs.uGlowMin, mat.glowMin);
      gl.uniform1f(this.pLocs.uGlowMax, mat.glowMax);
      gl.uniform1f(this.pLocs.uMaxValue, mat.maxValue);
      gl.uniform1f(this.pLocs.uRingTopOffset, mat.ringTopOffset);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(mat.mainTex));
      gl.uniform1i(this.pLocs.uMainTex, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(mat.dissolveTex));
      gl.uniform1i(this.pLocs.uDissolveTex, 1);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(mat.distortTex));
      gl.uniform1i(this.pLocs.uDistortTex, 2);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(mat.overlayTex));
      gl.uniform1i(this.pLocs.uOverlayTex, 3);

      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(mat.secondColorTex));
      gl.uniform1i(this.pLocs.uSecondColorTex, 4);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.batchVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.vData.subarray(0, vCount * VERTEX_FLOATS));
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.batchIbo);
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, this.iData.subarray(0, iCount));

      gl.drawElements(gl.TRIANGLES, iCount, gl.UNSIGNED_SHORT, 0);
    }
    }

    // 1b. Render GPU-shaded progressive weapon trail sprites into the same HDR sceneFbo
    //     so their incandescent leading edge, flowing energy veins & dissolve embers get real Kino Bloom!
    this.renderWeaponTrails(cssW, cssH);

    // 2. HDR Kino Bloom Post-Process Pass
    const bw = Math.max(2, w >> 1);
    const bh = Math.max(2, h >> 1);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.quadVao);

    // 2a. Bright Extract -> bloomFboA
    if (this.extractProg && this.blurProg && this.compositeProg) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomFboA);
      gl.viewport(0, 0, bw, bh);
      gl.useProgram(this.extractProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.uniform1i(gl.getUniformLocation(this.extractProg, 'uSceneTex'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2b. Horizontal Blur -> bloomFboB
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomFboB);
      gl.useProgram(this.blurProg);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomTexA);
      gl.uniform1i(gl.getUniformLocation(this.blurProg, 'uTex'), 0);
      gl.uniform2f(gl.getUniformLocation(this.blurProg, 'uDir'), 1.8 / bw, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2c. Vertical Blur -> bloomFboA
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomFboA);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomTexB);
      gl.uniform2f(gl.getUniformLocation(this.blurProg, 'uDir'), 0, 1.8 / bh);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2d. Composite Scene + HDR Bloom to screen canvas
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(this.compositeProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg, 'uSceneTex'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomTexA);
      gl.uniform1i(gl.getUniformLocation(this.compositeProg, 'uBloomTex'), 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    gl.bindVertexArray(null);
  }

  private startLoop() {
    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = this.lastTs > 0 ? Math.min(0.05, (now - this.lastTs) / 1000) : 1 / 60;
      this.lastTs = now;
      this.totalTime += dt;

      if (this.bundle && this.instances.length > 0) {
        this.stepAll(dt);
      }
      if (this.weaponTrails.length > 0) {
        this.stepWeaponTrails(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
