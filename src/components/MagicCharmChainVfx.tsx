import React, { useMemo } from 'react';
import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import { DEFAULT_ENEMY_FRAME } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { DEFAULT_HERO_FRAME } from '../utils/heroVfxFrame';

interface MagicCharmChainVfxProps {
  heroFrame?: HeroVfxFrame;
  enemyFrame?: EnemyVfxFrame;
}

interface ChainLinkPoint {
  x: number;
  y: number;
  angleDeg: number;
  isMajor: boolean;
  idx: number;
}

/**
 * AAA 7DS/Cel-Shaded Enchanted Magic Chain connecting the hero to a Charmed enemy.
 * Replaces the plain pink SVG line with interlocking rose-magenta & gold arcane links
 * (dark cel-shaded ink contours, flowing rune energy core & drifting diamond sparkles).
 */
export const MagicCharmChainVfx: React.FC<MagicCharmChainVfxProps> = ({
  heroFrame,
  enemyFrame,
}) => {
  const hf = heroFrame ?? DEFAULT_HERO_FRAME;
  const ef = enemyFrame ?? DEFAULT_ENEMY_FRAME;

  // Work in a 1000x560 crisp coordinate space so link aspect ratios never stretch
  const W = 1000;
  const H = 560;

  const { pathD, links, sparkles, x0, y0, x2, y2 } = useMemo(() => {
    const sx = Math.min(460, Math.max(120, (hf.x + 0.04) * W));
    const sy = Math.min(460, Math.max(140, (hf.y - 0.01) * H));
    const ex = Math.min(890, Math.max(540, (ef.x - 0.02) * W));
    const ey = Math.min(440, Math.max(130, (ef.y - 0.02) * H));

    // Graceful catenary-like enchanted arc
    const cx = (sx + ex) * 0.5;
    const cy = Math.max(70, Math.min(sy, ey) - 108);

    const d = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

    // Sample interlocking chain links evenly along the quadratic Bezier curve
    const linkCount = 19;
    const pts: ChainLinkPoint[] = [];
    for (let i = 0; i < linkCount; i++) {
      const t = (i + 0.5) / linkCount;
      const mt = 1 - t;
      const x = mt * mt * sx + 2 * mt * t * cx + t * t * ex;
      const y = mt * mt * sy + 2 * mt * t * cy + t * t * ey;
      const dx = 2 * mt * (cx - sx) + 2 * t * (ex - cx);
      const dy = 2 * mt * (cy - sy) + 2 * t * (ey - cy);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      pts.push({
        x,
        y,
        angleDeg,
        isMajor: i % 2 === 0,
        idx: i,
      });
    }

    // Subtle floating diamond stars along the magic chain
    const sp = [0.16, 0.34, 0.52, 0.70, 0.86].map((t, i) => {
      const mt = 1 - t;
      const x = mt * mt * sx + 2 * mt * t * cx + t * t * ex;
      const y = mt * mt * sy + 2 * mt * t * cy + t * t * ey + (i % 2 === 0 ? -16 : 16);
      return { x, y, size: i % 2 === 0 ? 7.5 : 5.5, delay: `${(i * 0.32).toFixed(2)}s`, idx: i };
    });

    return { pathD: d, links: pts, sparkles: sp, x0: sx, y0: sy, x2: ex, y2: ey };
  }, [hf.x, hf.y, ef.x, ef.y]);

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none z-[15] overflow-visible"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="magicChainRoseGold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f9a8d4" />
          <stop offset="30%" stopColor="#ec4899" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="80%" stopColor="#d946ef" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>

        <linearGradient id="magicLinkFillA" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="48%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#9d174d" />
        </linearGradient>

        <linearGradient id="magicLinkFillB" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>

        <radialGradient id="magicAnchorRune" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#ec4899" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ec4899" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft colored arcane aura behind the chain (subtle, never blown out white) */}
      <path
        d={pathD}
        fill="none"
        stroke="#ec4899"
        strokeWidth={14}
        strokeOpacity={0.18}
        strokeLinecap="round"
      />

      {/* Flowing arcane energy ribbon inside the chain */}
      <path
        d={pathD}
        fill="none"
        stroke="url(#magicChainRoseGold)"
        strokeWidth={3.2}
        strokeOpacity={0.78}
        strokeDasharray="16 14"
        strokeLinecap="round"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="60"
          to="0"
          dur="1.15s"
          repeatCount="indefinite"
        />
      </path>

      {/* Interlocking cel-shaded comic magic chain links */}
      {links.map((lk) =>
        lk.isMajor ? (
          <g key={lk.idx} transform={`translate(${lk.x.toFixed(1)}, ${lk.y.toFixed(1)}) rotate(${lk.angleDeg.toFixed(1)})`}>
            {/* Outer dark ink outline */}
            <rect
              x={-15}
              y={-7.5}
              width={30}
              height={15}
              rx={7.5}
              fill="none"
              stroke="#2d0720"
              strokeWidth={6.4}
            />
            {/* Rose-magenta enchanted metal link */}
            <rect
              x={-15}
              y={-7.5}
              width={30}
              height={15}
              rx={7.5}
              fill="none"
              stroke="url(#magicLinkFillA)"
              strokeWidth={3.6}
            />
            {/* Crisp specular highlight along top edge */}
            <line
              x1={-8}
              y1={-5.8}
              x2={8}
              y2={-5.8}
              stroke="#fdf2f8"
              strokeWidth={1.2}
              strokeLinecap="round"
              strokeOpacity={0.85}
            />
          </g>
        ) : (
          <g key={lk.idx} transform={`translate(${lk.x.toFixed(1)}, ${lk.y.toFixed(1)}) rotate(${lk.angleDeg.toFixed(1)})`}>
            {/* Connecting golden-arcane inner link (perpendicular perspective) */}
            <rect
              x={-11}
              y={-3.4}
              width={22}
              height={6.8}
              rx={3.4}
              fill="url(#magicLinkFillB)"
              stroke="#2d0720"
              strokeWidth={2.0}
            />
            <line
              x1={-6}
              y1={-1.2}
              x2={6}
              y2={-1.2}
              stroke="#fef9c3"
              strokeWidth={1.1}
              strokeLinecap="round"
              strokeOpacity={0.9}
            />
          </g>
        ),
      )}

      {/* Traveling magic energy bead gliding from hero to charmed enemy */}
      <circle r={4.6} fill="#fef08a" stroke="#be185d" strokeWidth={1.8}>
        <animateMotion dur="1.35s" repeatCount="indefinite" path={pathD} />
      </circle>
      <circle r={3.4} fill="#fbcfe8" stroke="#9d174d" strokeWidth={1.4}>
        <animateMotion dur="1.35s" begin="0.67s" repeatCount="indefinite" path={pathD} />
      </circle>

      {/* Subtle anchor sigil glow at hero & enemy ends */}
      <circle cx={x0} cy={y0} r={14} fill="url(#magicAnchorRune)" />
      <circle cx={x2} cy={y2} r={16} fill="url(#magicAnchorRune)" />

      {/* Twinkling 4-point comic diamond stars along the chain */}
      {sparkles.map((sp) => (
        <g
          key={sp.idx}
          transform={`translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`}
          className="animate-pulse"
          style={{ animationDelay: sp.delay }}
        >
          <path
            d={`M 0 ${-sp.size} L ${(sp.size * 0.28).toFixed(1)} ${(-sp.size * 0.28).toFixed(1)} L ${sp.size} 0 L ${(sp.size * 0.28).toFixed(1)} ${(sp.size * 0.28).toFixed(1)} L 0 ${sp.size} L ${(-sp.size * 0.28).toFixed(1)} ${(sp.size * 0.28).toFixed(1)} L ${-sp.size} 0 L ${(-sp.size * 0.28).toFixed(1)} ${(-sp.size * 0.28).toFixed(1)} Z`}
            fill={sp.idx % 2 === 0 ? '#fef08a' : '#f9a8d4'}
            stroke="#2d0720"
            strokeWidth={1.1}
          />
        </g>
      ))}
    </svg>
  );
};
