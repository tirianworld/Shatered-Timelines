export interface UnityKeyframe {
  t: number;
  v: number;
  in: number;
  out: number;
}

export interface UnityMinMaxCurve {
  /** 0=Constant, 1=Curve, 2=RandomBetweenTwoCurves, 3=RandomBetweenTwoConstants */
  mode: 0 | 1 | 2 | 3;
  s?: number;
  min?: number;
  max?: number;
  c?: UnityKeyframe[];
  cMin?: UnityKeyframe[];
  cMax?: UnityKeyframe[];
}

export interface UnityGradient {
  /** 0=Blend, 1=Fixed */
  mode: number;
  /** [time, r, g, b] */
  ck: [number, number, number, number][];
  /** [time, a] */
  ak: [number, number][];
}

export interface UnityMinMaxGradient {
  /** 0=Color, 1=Gradient, 2=RandomTwoColors, 3=RandomTwoGradients, 4=RandomColor */
  mode: 0 | 1 | 2 | 3 | 4;
  c?: [number, number, number, number];
  cMin?: [number, number, number, number];
  cMax?: [number, number, number, number];
  g?: UnityGradient;
  gMin?: UnityGradient;
  gMax?: UnityGradient;
}

export interface UnityBurst {
  time: number;
  count: UnityMinMaxCurve;
  cycles: number;
  interval: number;
  prob: number;
}

export interface UnitySubEmitter {
  idx: number;
  /** 0=Birth, 1=Collision, 2=Death */
  type: number;
  prob: number;
  inherit: number;
}

export interface UnityEmitterNode {
  name: string;
  active: boolean;
  parent: number;
  empty?: boolean;
  isSub?: boolean;
  pos: [number, number, number];
  rot: [number, number, number, number];
  scale: [number, number, number];

  duration?: number;
  looping?: boolean;
  prewarm?: boolean;
  simSpeed?: number;
  localSpace?: boolean;
  startDelay?: UnityMinMaxCurve;
  maxParticles?: number;
  startLifetime?: UnityMinMaxCurve;
  startSpeed?: UnityMinMaxCurve;
  startSize3D?: boolean;
  startSize?: UnityMinMaxCurve;
  startSizeY?: UnityMinMaxCurve | null;
  startSizeZ?: UnityMinMaxCurve | null;
  startRot3D?: boolean;
  startRot?: UnityMinMaxCurve;
  startRotX?: UnityMinMaxCurve | null;
  startRotY?: UnityMinMaxCurve | null;
  flipRot?: number;
  startColor?: UnityMinMaxGradient;
  gravity?: UnityMinMaxCurve;

  emission?: {
    enabled: boolean;
    rate: UnityMinMaxCurve;
    rateDist?: UnityMinMaxCurve;
    bursts: UnityBurst[];
  };
  shape?: {
    enabled: boolean;
    type: number;
    angle: number;
    radius: number;
    radiusThickness: number;
    arc: number;
    arcMode: number;
    arcSpeed: UnityMinMaxCurve;
    box: [number, number, number];
    pos: [number, number, number];
    rot: [number, number, number];
    align: boolean;
    randDir: number;
  };
  vel?: {
    x: UnityMinMaxCurve;
    y: UnityMinMaxCurve;
    z: UnityMinMaxCurve;
    orbX: UnityMinMaxCurve;
    orbY: UnityMinMaxCurve;
    orbZ: UnityMinMaxCurve;
    orbOffX?: UnityMinMaxCurve;
    orbOffY?: UnityMinMaxCurve;
    orbOffZ?: UnityMinMaxCurve;
    radial: UnityMinMaxCurve;
    speedMod: UnityMinMaxCurve;
    inWorld: boolean;
  };
  limitVel?: {
    mag: UnityMinMaxCurve;
    dampen: number;
    drag: UnityMinMaxCurve;
  };
  force?: {
    x: UnityMinMaxCurve;
    y: UnityMinMaxCurve;
    z: UnityMinMaxCurve;
    inWorld: boolean;
  };
  colLife?: UnityMinMaxGradient;
  sizeLife?: {
    sep: boolean;
    x: UnityMinMaxCurve;
    y: UnityMinMaxCurve | null;
    z: UnityMinMaxCurve | null;
  };
  rotLife?: {
    sep: boolean;
    x: UnityMinMaxCurve | null;
    y: UnityMinMaxCurve | null;
    z: UnityMinMaxCurve;
  };
  noise?: {
    strength: UnityMinMaxCurve;
    freq: number;
    scroll: UnityMinMaxCurve;
    damping: boolean;
  };
  uvAnim?: {
    tx: number;
    ty: number;
    frame: UnityMinMaxCurve;
    start: UnityMinMaxCurve;
    cycles: number;
    mode: number;
    rowMode: number;
    rowIdx: number;
    timeMode: number;
    fps: number;
    flipU: number;
    flipV: number;
  };
  custom?: {
    v0?: UnityMinMaxCurve[];
    col0?: UnityMinMaxGradient;
    v1?: UnityMinMaxCurve[];
    col1?: UnityMinMaxGradient;
  };
  subs?: UnitySubEmitter[];
  render?: {
    enabled: boolean;
    /** 0=Billboard, 1=StretchedBillboard, 2=HorizontalBillboard, 3=VerticalBillboard, 4=Mesh, 5=None */
    mode: number;
    mat: string | null;
    mesh: string | null;
    velScale: number;
    lenScale: number;
    pivot: [number, number, number];
    flip: [number, number, number];
    sortFudge: number;
    orderInLayer: number;
    alignment: number;
  };
}

export interface UnityPrefabAsset {
  id: string;
  src: string;
  nodes: UnityEmitterNode[];
}

export interface UnityMaterialAsset {
  name: string;
  shader: 'ubershader' | 'glow' | 'ring' | 'distortion';
  blend: 'alpha' | 'additive' | 'premultiply' | 'modulate';
  srcBlend: number;
  dstBlend: number;
  singleChannel: boolean;
  hdrMultiply: number;
  mainTex: string | null;
  mainTexST: [number, number, number, number];
  dissolve: boolean;
  dissolveTex: string | null;
  dissolveTexST: [number, number, number, number];
  dissolveSmooth: number;
  dissolveUvX: boolean;
  doubleDissolve: boolean;
  invertDissolve: boolean;
  dissolveScroll: [number, number];
  uvDistort: boolean;
  distortTex: string | null;
  distort: number;
  distortScroll: [number, number, number, number];
  uv2Distort: boolean;
  uvDistortAdd: boolean;
  fadeAlongU: boolean;
  overlayMode: 0 | 1 | 2;
  overlayTex: string | null;
  overlayBlend: number;
  overlayScroll: [number, number, number, number];
  secondColor: boolean;
  secondColorTex: string | null;
  secondColorSmooth: number;
  flipbookBlend: boolean;
  lighting: boolean;
  shadowColor: [number, number, number];
  directRamp: number;
  indirectMix: number;
  alphaClip: boolean;
  cutoff: number;
  glowPow: number;
  glowMin: number;
  glowMax: number;
  maxValue: number;
  ringTopOffset: number;
  worldSpaceRing: boolean;
}

export interface UnityMeshAsset {
  pos: number[];
  norm: number[];
  uv: number[];
  uv2?: number[];
  idx: number[];
}

export interface JmoSpawnOptions {
  prefabId: string;
  /** Screen normalized X (0..1, left to right) */
  x: number;
  /** Screen normalized Y (0..1, top to bottom) */
  y: number;
  /** Optional Z depth offset in Unity meters */
  z?: number;
  /** Uniform scale multiplier (default 1.0) */
  scale?: number;
  /** Non-uniform scale multiplier */
  scaleXYZ?: [number, number, number];
  /** Unity Euler rotation in degrees [pitchX, yawY, rollZ] */
  eulerDeg?: [number, number, number];
  /** Mirror X (flip horizontally) */
  flipX?: boolean;
  /** Playback speed multiplier (default 1.0) */
  speed?: number;
  /** Optional RGB tint multiplier [r, g, b] */
  tint?: [number, number, number];
  /** Optional HSV hue shift in degrees (-180..180) — recolors Unity prefabs while keeping pure white HDR cores! */
  hueShiftDeg?: number;
  /** Optional HSV saturation multiplier (default 1.0) */
  satMul?: number;
  /** Optional target screen normalized coords for traveling projectiles/beams */
  travelTo?: {
    x: number;
    y: number;
    durationSec: number;
    arcY?: number;
    ease?: 'linear' | 'easeOut' | 'easeIn';
    /** Optional progressive scale multiplier across flight (e.g. 0.42 -> 1.48 for growing fireball!) */
    scaleFrom?: number;
    scaleTo?: number;
  };
  /** Force stop emission after N seconds (useful for looping prefabs used in 1-shot skills!) */
  stopEmissionAfterSec?: number;
  /** Pre-simulate N seconds on spawn so looping shields/auras start full */
  prewarmSec?: number;
  /** Hard kill instance after N seconds */
  maxLifeSec?: number;
  /** Delay before starting in seconds */
  delaySec?: number;
}
