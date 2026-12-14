import React from 'react';
import '../styles/combatKeyframes.css';

interface LatriaHeartAmbientOverlayProps {
  /** Phase 2: violent frantic heartbeat + barbed-wire artery strings animating toward Puppet Ostrava */
  phaseTwoPuppet?: boolean;
  /** Epilogue after the Heart dies: stops cardiac pulse and blood dripping */
  heartDead?: boolean;
  /** Render slightly softer in story dialogue mode vs combat */
  mode?: 'combat' | 'story';
}

interface BloodDropConfig {
  id: string;
  x: number;
  startY: number;
  poolY: number;
  delaySec: number;
  durationSec: number;
  size: number;
  rippleRx: number;
  rippleRy: number;
}

const BLOOD_DROPS: BloodDropConfig[] = [
  { id: 'd1', x: 760, startY: 544, poolY: 706, delaySec: 0.0, durationSec: 3.1, size: 1.0, rippleRx: 34, rippleRy: 8.5 },
  { id: 'd2', x: 804, startY: 556, poolY: 716, delaySec: 1.05, durationSec: 2.9, size: 1.15, rippleRx: 42, rippleRy: 10.5 },
  { id: 'd3', x: 838, startY: 542, poolY: 704, delaySec: 1.95, durationSec: 3.3, size: 0.92, rippleRx: 30, rippleRy: 7.5 },
  { id: 'd4', x: 782, startY: 552, poolY: 712, delaySec: 2.55, durationSec: 2.8, size: 0.88, rippleRx: 28, rippleRy: 7.0 },
  { id: 'd5', x: 822, startY: 550, poolY: 710, delaySec: 0.55, durationSec: 3.5, size: 0.95, rippleRx: 32, rippleRy: 8.0 },
];

interface PuppetWireStrand {
  /** Starting point slightly INSIDE the sprite edge so the join hides seamlessly behind the z-10 image */
  x0: number;
  y0: number;
  /** Direction vector pointing AWAY from the sprite (normalized internally) */
  dx: number;
  dy: number;
  /** Visual stroke width in sprite SVG units */
  width: number;
  /** Deterministic phase offset for organic hand-inked waviness & barb spacing */
  seed: number;
}

interface PuppetSpriteWireSpec {
  viewBoxW: number;
  viewBoxH: number;
  strands: PuppetWireStrand[];
}

const OSTRAVA_PUPPET_WIRE_SPECS: Record<'idle' | 'attack' | 'damaged', PuppetSpriteWireSpec> = {
  // Measured directly from public/assets/enemies/ostrava_puppet_idle.webp (567x768)
  idle: {
    viewBoxW: 567,
    viewBoxH: 768,
    strands: [
      { x0: 102.5, y0: 14, dx: 0.015, dy: -1, width: 6.4, seed: 0.2 },
      { x0: 188.0, y0: 14, dx: -0.018, dy: -1, width: 5.4, seed: 1.1 },
      { x0: 221.0, y0: 14, dx: -0.012, dy: -1, width: 5.8, seed: 2.3 },
      { x0: 329.5, y0: 14, dx: 0.065, dy: -1, width: 5.8, seed: 3.4 },
      { x0: 414.5, y0: 14, dx: -0.015, dy: -1, width: 6.2, seed: 4.5 },
      { x0: 447.0, y0: 14, dx: 0.005, dy: -1, width: 6.0, seed: 5.2 },
    ],
  },
  // Measured directly from public/assets/enemies/ostrava_puppet_attack.webp (599x768)
  attack: {
    viewBoxW: 599,
    viewBoxH: 768,
    strands: [
      { x0: 79.0, y0: 14, dx: -0.30, dy: -1, width: 5.8, seed: 0.4 },
      { x0: 153.0, y0: 14, dx: -0.255, dy: -1, width: 5.2, seed: 1.5 },
      { x0: 277.5, y0: 14, dx: 0.20, dy: -1, width: 5.6, seed: 2.2 },
      { x0: 277.5, y0: 14, dx: -0.28, dy: -1, width: 5.4, seed: 2.9 },
      { x0: 311.0, y0: 14, dx: -0.13, dy: -1, width: 5.0, seed: 3.7 },
      { x0: 420.0, y0: 14, dx: 0.255, dy: -1, width: 5.8, seed: 4.3 },
      { x0: 553.5, y0: 14, dx: 0.245, dy: -1, width: 5.6, seed: 5.1 },
      // Left and right edge diagonal wires so they never terminate mid-air either
      { x0: 14.0, y0: 117.5, dx: -0.617, dy: -1, width: 5.8, seed: 6.0 },
      { x0: 584.0, y0: 152.5, dx: 0.657, dy: -1, width: 5.8, seed: 6.8 },
      { x0: 584.0, y0: 209.5, dx: 0.575, dy: -1, width: 5.6, seed: 7.5 },
    ],
  },
  // Measured directly from public/assets/enemies/ostrava_puppet_damaged.webp (551x783, rotated -5deg)
  damaged: {
    viewBoxW: 551,
    viewBoxH: 783,
    strands: [
      { x0: 45.8, y0: 46, dx: -0.075, dy: -1, width: 6.2, seed: 0.3 },
      { x0: 131.6, y0: 42, dx: -0.095, dy: -1, width: 5.4, seed: 1.4 },
      { x0: 163.2, y0: 34, dx: -0.090, dy: -1, width: 5.8, seed: 2.5 },
      { x0: 271.2, y0: 24, dx: -0.020, dy: -1, width: 5.8, seed: 3.6 },
      { x0: 357.5, y0: 22, dx: -0.095, dy: -1, width: 6.0, seed: 4.7 },
      { x0: 388.8, y0: 14, dx: -0.085, dy: -1, width: 5.8, seed: 5.6 },
    ],
  },
};

function buildOrganicBarbedWire(strand: PuppetWireStrand, totalLength = 2800) {
  const mag = Math.hypot(strand.dx, strand.dy) || 1;
  const ux = strand.dx / mag;
  const uy = strand.dy / mag;
  // Perpendicular unit vector for subtle hand-drawn wobble and barbs
  const px = -uy;
  const py = ux;

  const segments = 12;
  const stepLen = totalLength / segments;
  let d = `M ${strand.x0.toFixed(1)} ${strand.y0.toFixed(1)}`;
  let prevX = strand.x0;
  let prevY = strand.y0;

  for (let i = 1; i <= segments; i++) {
    const dist = i * stepLen;
    const wobble = Math.sin(strand.seed * 3.1 + i * 1.45) * 4.2;
    const ctrlWobble = Math.cos(strand.seed * 2.3 + i * 1.1) * 3.5;
    const cx = strand.x0 + ux * (dist - stepLen * 0.5) + px * ctrlWobble;
    const cy = strand.y0 + uy * (dist - stepLen * 0.5) + py * ctrlWobble;
    const nx = strand.x0 + ux * dist + px * wobble;
    const ny = strand.y0 + uy * dist + py * wobble;
    d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`;
    prevX = nx;
    prevY = ny;
  }
  void prevX;
  void prevY;

  // Barbed-wire thorn knots spaced organically along the upward extension
  const barbs: Array<{ x: number; y: number; angleDeg: number }> = [];
  const startOffset = 105 + ((strand.seed * 43) % 85);
  const spacing = 195 + ((strand.seed * 19) % 38);
  const baseAngleDeg = (Math.atan2(uy, ux) * 180) / Math.PI;
  for (let dist = startOffset; dist < totalLength - 100; dist += spacing) {
    const segApprox = dist / stepLen;
    const wobble = Math.sin(strand.seed * 3.1 + segApprox * 1.45) * 4.2;
    barbs.push({
      x: strand.x0 + ux * dist + px * wobble,
      y: strand.y0 + uy * dist + py * wobble,
      angleDeg: baseAngleDeg + Math.sin(dist * 0.05 + strand.seed) * 12,
    });
  }

  return { d, barbs };
}

/**
 * Seamlessly extends every crimson barbed-wire puppet string on Ostrava's Phase 2 sprites
 * straight up (and diagonally for attack poses) past the top/edges of the viewport so the
 * wires NEVER cut off abruptly at the top edge of the sprite container.
 */
export const OstravaPuppetStringsExtension: React.FC<{ spriteUrl: string }> = ({ spriteUrl }) => {
  const variant: 'idle' | 'attack' | 'damaged' = spriteUrl.includes('ostrava_puppet_attack')
    ? 'attack'
    : spriteUrl.includes('ostrava_puppet_damaged')
    ? 'damaged'
    : 'idle';
  const spec = OSTRAVA_PUPPET_WIRE_SPECS[variant];

  return (
    <svg
      viewBox={`0 0 ${spec.viewBoxW} ${spec.viewBoxH}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full overflow-visible z-[9]"
    >
      {spec.strands.map((strand, idx) => {
        const { d, barbs } = buildOrganicBarbedWire(strand, 2800);
        return (
          <g key={`${variant}-wire-${idx}`}>
            {/* Matching comic ink outline */}
            <path
              d={d}
              fill="none"
              stroke="#1b0406"
              strokeWidth={strand.width + 3.4}
              strokeLinecap="round"
            />
            {/* Deep crimson arterial wire body */}
            <path
              d={d}
              fill="none"
              stroke="#8c1219"
              strokeWidth={strand.width}
              strokeLinecap="round"
            />
            {/* Glossy wet-blood highlight */}
            <path
              d={d}
              fill="none"
              stroke="#dc2626"
              strokeWidth={Math.max(1.5, strand.width * 0.34)}
              strokeLinecap="round"
              opacity="0.82"
            />
            {/* Wrapped barbed-wire knots matching the sprite */}
            {barbs.map((b, bIdx) => (
              <g
                key={`${variant}-barb-${idx}-${bIdx}`}
                transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.angleDeg.toFixed(1)})`}
              >
                <path
                  d="M -7 -10 L 7 10 M -7 10 L 7 -10 M -4 -12 L 4 12"
                  fill="none"
                  stroke="#1b0406"
                  strokeWidth="4.6"
                  strokeLinecap="round"
                />
                <path
                  d="M -7 -10 L 7 10 M -7 10 L 7 -10"
                  fill="none"
                  stroke="#991b1b"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <ellipse cx="0" cy="0" rx="4.4" ry="5.6" fill="#7f1d1d" stroke="#1b0406" strokeWidth="1.8" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
};

interface BgArteryStrand {
  d: string;
  w: number;
  delay: string;
  barbs: Array<{ x: number; y: number; rot: number }>;
}

/**
 * Unbroken background barbed-wire arteries emerging from the beating Heart and stretching
 * ALL THE WAY off the top ceiling (y = -80) and right vaulted edge (x = 1680) — zero abrupt mid-air cutoffs.
 */
const HEART_CEILING_PUPPET_STRANDS: BgArteryStrand[] = [
  {
    d: 'M 836 330 Q 1030 165 1230 -80',
    w: 3.4,
    delay: '0s',
    barbs: [
      { x: 965, y: 210, rot: -42 },
      { x: 1110, y: 65, rot: -50 },
    ],
  },
  {
    d: 'M 858 358 Q 1125 205 1410 -80',
    w: 3.0,
    delay: '0.16s',
    barbs: [
      { x: 1030, y: 245, rot: -36 },
      { x: 1245, y: 85, rot: -44 },
    ],
  },
  {
    d: 'M 870 392 Q 1215 268 1680 -18',
    w: 2.8,
    delay: '0.32s',
    barbs: [
      { x: 1085, y: 295, rot: -26 },
      { x: 1365, y: 158, rot: -32 },
      { x: 1565, y: 52, rot: -34 },
    ],
  },
  {
    d: 'M 852 426 Q 1235 352 1680 155',
    w: 2.5,
    delay: '0.10s',
    barbs: [
      { x: 1095, y: 368, rot: -16 },
      { x: 1410, y: 274, rot: -22 },
    ],
  },
  {
    d: 'M 762 342 Q 565 170 355 -80',
    w: 2.6,
    delay: '0.24s',
    barbs: [
      { x: 620, y: 215, rot: 42 },
      { x: 472, y: 68, rot: 48 },
    ],
  },
];

export const LatriaHeartAmbientOverlay: React.FC<LatriaHeartAmbientOverlayProps> = ({
  phaseTwoPuppet = false,
  heartDead = false,
  mode = 'combat',
}) => {
  const beatDuration = phaseTwoPuppet ? '1.28s' : '2.35s';
  const beatAnimName = phaseTwoPuppet ? 'latriaHeartLubDubFrenzy' : 'latriaHeartLubDub';
  const dropSpeedMult = phaseTwoPuppet ? 0.72 : 1.0;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          {/* Feathered organic mask aligned exactly to the suspended Heart of Latria */}
          <radialGradient id="latriaHeartMaskGrad" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="62%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="84%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <mask id="latriaHeartMask">
            <rect width="1600" height="900" fill="#000000" />
            <ellipse cx="800" cy="368" rx="228" ry="236" fill="url(#latriaHeartMaskGrad)" />
          </mask>

          {/* Translucent crimson aura emanating from the beating Heart */}
          <radialGradient id="latriaHeartCrimsonAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={phaseTwoPuppet ? '#ff2a4b' : '#dc2626'} stopOpacity={phaseTwoPuppet ? '0.58' : '0.42'} />
            <stop offset="48%" stopColor="#991b1b" stopOpacity={phaseTwoPuppet ? '0.32' : '0.2'} />
            <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
          </radialGradient>

          {/* Translucent red droplet gradient */}
          <radialGradient id="latriaDropGrad" cx="38%" cy="34%" r="65%">
            <stop offset="0%" stopColor="#fecaca" stopOpacity="0.92" />
            <stop offset="32%" stopColor="#ef4444" stopOpacity="0.88" />
            <stop offset="78%" stopColor="#991b1b" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#450a0a" stopOpacity="0.72" />
          </radialGradient>

          {/* Crimson blood pool glow */}
          <radialGradient id="latriaPoolGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#dc2626" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#7f1d1d" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
          </radialGradient>

          {/* Phase 2 continuous crimson arterial wire gradient */}
          <linearGradient id="latriaPuppetArteryGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b91c1c" stopOpacity="0.96" />
            <stop offset="50%" stopColor="#dc2626" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {!heartDead && (
          <>
            {/* 1. Ambient crimson pulse halo around the Heart */}
            <g
              className="latria-heart-aura"
              style={{
                transformOrigin: '800px 365px',
                animation: `latriaHeartAuraPulse ${beatDuration} cubic-bezier(0.28, 0.08, 0.3, 1) infinite`,
                mixBlendMode: 'screen',
              }}
            >
              <ellipse cx="800" cy="368" rx={phaseTwoPuppet ? 330 : 275} ry={phaseTwoPuppet ? 285 : 240} fill="url(#latriaHeartCrimsonAura)" />
            </g>

            {/* 2. Phase 2: Continuous unbroken barbed-wire arteries emerging from behind/inside the Heart all the way off the ceiling & right vault */}
            {phaseTwoPuppet && (
              <g style={{ pointerEvents: 'none' }}>
                {HEART_CEILING_PUPPET_STRANDS.map((strand, idx) => (
                  <g key={`puppet-strand-${idx}`}>
                    {/* Continuous dark comic outline */}
                    <path
                      d={strand.d}
                      fill="none"
                      stroke="#220407"
                      strokeWidth={strand.w + 2.6}
                      strokeLinecap="round"
                      opacity="0.84"
                    />
                    {/* Continuous solid crimson arterial body (never segmented or broken) */}
                    <path
                      d={strand.d}
                      fill="none"
                      stroke="url(#latriaPuppetArteryGrad)"
                      strokeWidth={strand.w}
                      strokeLinecap="round"
                      opacity="0.92"
                    />
                    {/* Synchronized crimson pulse sheen gliding gently along the unbroken wire */}
                    <path
                      d={strand.d}
                      fill="none"
                      stroke="#f87171"
                      strokeWidth={Math.max(1.1, strand.w * 0.42)}
                      strokeLinecap="round"
                      className="latria-puppet-string"
                      style={{
                        animation: `latriaPuppetStringPulse ${beatDuration} ease-in-out infinite ${strand.delay}`,
                        filter: 'drop-shadow(0 0 5px rgba(239,68,68,0.75))',
                      }}
                    />
                    {/* Barbed-wire knots along each unbroken curve */}
                    {strand.barbs.map((b, bIdx) => (
                      <g
                        key={`bg-barb-${idx}-${bIdx}`}
                        transform={`translate(${b.x} ${b.y}) rotate(${b.rot})`}
                      >
                        <path
                          d="M -5 -7 L 5 7 M -5 7 L 5 -7"
                          fill="none"
                          stroke="#220407"
                          strokeWidth="3.4"
                          strokeLinecap="round"
                        />
                        <path
                          d="M -5 -7 L 5 7 M -5 7 L 5 -7"
                          fill="none"
                          stroke="#b91c1c"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </g>
                    ))}
                  </g>
                ))}
              </g>
            )}

            {/* 3. Masked pixel-aligned Heart layer expanding & contracting on every lub-dub (rendered ABOVE strand roots so wires emerge naturally from inside the Heart) */}
            <g
              className="latria-heart-beat"
              style={{
                transformOrigin: '800px 298px',
                animation: `${beatAnimName} ${beatDuration} cubic-bezier(0.28, 0.08, 0.3, 1) infinite`,
              }}
            >
              <image
                href="/assets/backgrounds/latria_heart_bossroom.webp"
                x="0"
                y="0"
                width="1600"
                height="900"
                mask="url(#latriaHeartMask)"
                preserveAspectRatio="none"
              />
              {/* Subtle specular crimson sheen synchronized with the contraction */}
              <ellipse
                cx="800"
                cy="374"
                rx="168"
                ry="184"
                fill="url(#latriaHeartCrimsonAura)"
                opacity={phaseTwoPuppet ? 0.42 : 0.24}
                style={{ mixBlendMode: 'screen' }}
              />
            </g>

            {/* 4. Swirling crimson shimmer & ripples in the blood pool directly beneath the Heart */}
            <g opacity={mode === 'story' ? 0.85 : 0.96}>
              <ellipse cx="800" cy="712" rx="205" ry="42" fill="url(#latriaPoolGlow)" />

              {/* Subtle slow-turning crimson eddies on the pool surface */}
              <g transform="translate(800 712)">
                <g
                  className="latria-pool-swirl"
                  style={{
                    animation: `latriaPoolSwirl ${phaseTwoPuppet ? '7.5s' : '11.5s'} linear infinite`,
                  }}
                >
                  <path
                    d="M -92 0 A 92 92 0 0 1 68 -62 M 96 8 A 96 96 0 0 1 -58 76 M -42 -26 A 48 48 0 0 1 48 16"
                    fill="none"
                    stroke="rgba(248, 113, 113, 0.52)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* 5. Staggered translucent crimson droplets + synchronized pool impact ripples */}
              {BLOOD_DROPS.map((drop) => {
                const dur = `${(drop.durationSec * dropSpeedMult).toFixed(2)}s`;
                const delay = `${(drop.delaySec * dropSpeedMult).toFixed(2)}s`;
                return (
                  <g key={drop.id}>
                    {/* Expanding elliptical ripple 1 on pool impact */}
                    <g transform={`translate(${drop.x} ${drop.poolY})`}>
                      <ellipse
                        cx="0"
                        cy="0"
                        rx={drop.rippleRx}
                        ry={drop.rippleRy}
                        fill="none"
                        stroke="rgba(252, 165, 165, 0.78)"
                        strokeWidth="2.1"
                        className="latria-pool-ripple"
                        style={{
                          animation: `latriaPoolRipple ${dur} ease-out infinite ${delay}`,
                        }}
                      />
                      {/* Secondary trailing concentric ripple */}
                      <ellipse
                        cx="0"
                        cy="0"
                        rx={drop.rippleRx * 0.72}
                        ry={drop.rippleRy * 0.72}
                        fill="none"
                        stroke="rgba(220, 38, 38, 0.72)"
                        strokeWidth="1.8"
                        className="latria-pool-ripple"
                        style={{
                          animation: `latriaPoolRipple ${dur} ease-out infinite calc(${delay} + 0.14s)`,
                        }}
                      />
                      {/* Micro splash crown droplets on impact */}
                      <g
                        className="latria-pool-splash"
                        style={{
                          animation: `latriaPoolSplash ${dur} ease-out infinite ${delay}`,
                        }}
                      >
                        <circle cx="-7" cy="-2" r="2.1" fill="rgba(252, 165, 165, 0.85)" />
                        <circle cx="0" cy="-6" r="2.4" fill="rgba(239, 68, 68, 0.9)" />
                        <circle cx="8" cy="-2" r="1.9" fill="rgba(252, 165, 165, 0.8)" />
                      </g>
                    </g>

                    {/* Falling translucent crimson teardrop */}
                    <g transform={`translate(${drop.x} ${drop.startY})`}>
                      <g
                        className="latria-blood-drop"
                        style={{
                          animation: `latriaBloodDropFall ${dur} cubic-bezier(0.55, 0.05, 0.75, 0.25) infinite ${delay}`,
                        }}
                      >
                        <g transform={`scale(${drop.size})`}>
                          <path
                            d="M 0 -10 C 3.4 -3.2 5.4 1.6 5.4 5.2 C 5.4 8.5 3.0 11 0 11 C -3.0 11 -5.4 8.5 -5.4 5.2 C -5.4 1.6 -3.4 -3.2 0 -10 Z"
                            fill="url(#latriaDropGrad)"
                            stroke="rgba(127, 29, 29, 0.65)"
                            strokeWidth="0.9"
                            style={{ filter: 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.7))' }}
                          />
                          {/* Specular translucent glint */}
                          <ellipse cx="-1.7" cy="3.6" rx="1.2" ry="2.5" fill="rgba(255, 241, 242, 0.72)" />
                        </g>
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>
          </>
        )}
      </svg>
    </div>
  );
};
