import React, { useEffect, useRef } from 'react';
import {
  getEnemyDomPositionStyle,
  resolveEnemyVfxFrame,
  type EnemyVfxFrame,
} from '../utils/enemyVfxFrame';
import {
  getHeroAuraScaleStyle,
  getHeroScaledImpactStyle,
  resolveHeroVfxFrame,
  type HeroVfxFrame,
} from '../utils/heroVfxFrame';

export interface StariaxSkillVfxOverlayProps {
  skillType: string | null;
  tier?: 1 | 2 | 3;
  vfxKey?: number;
  enemyFrame?: EnemyVfxFrame;
  heroFrame?: HeroVfxFrame;
}

interface StariaxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  trail: boolean;
  shape: 'spark' | 'shard' | 'droplet';
}

export const StariaxSkillVfxOverlay: React.FC<StariaxSkillVfxOverlayProps> = ({
  enemyFrame,
  heroFrame,
  skillType,
  tier = 1,
  vfxKey = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isActiveSkill =
    skillType === 'stariax_dagas_dobles' ||
    skillType === 'stariax_pirueta' ||
    skillType === 'stariax_escupitajo';

  useEffect(() => {
    if (!isActiveSkill || !skillType) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 407;
    const height = container.clientHeight || 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { heroX, heroY, heroScale } = resolveHeroVfxFrame(heroFrame, width, height, 0.245, 0.62);
    const { enemyX, enemyY } = resolveEnemyVfxFrame(enemyFrame, width, height);
    const speedScale = 0.45 + 0.6 * heroScale;
    const countMult = tier === 3 ? 1.7 : tier === 2 ? 1.35 : 1.0;

    const particles: StariaxParticle[] = [];

    if (skillType === 'stariax_dagas_dobles') {
      const palette = ['#fecdd3', '#fb7185', '#f43f5e', '#e2e8f0'];
      const count = Math.round(30 * countMult);
      for (let i = 0; i < count; i++) {
        const angle = (Math.random() - 0.5) * Math.PI * 2;
        const speed = (2.6 + Math.random() * (4.4 + tier * 0.9)) * speedScale;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 42 * heroScale,
          y: enemyY + (Math.random() - 0.5) * 52 * heroScale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 0.04 * speedScale,
          size: (2.0 + Math.random() * 2.8) * heroScale,
          life: -3 - Math.random() * 10,
          maxLife: 20 + Math.random() * 14,
          color: palette[i % palette.length],
          trail: true,
          shape: i % 3 === 0 ? 'shard' : 'spark',
        });
      }
    } else if (skillType === 'stariax_pirueta') {
      const palette = ['#fecdd3', '#fb7185', '#f43f5e', '#f5d0fe', '#ffffff'];
      const count = Math.round(30 * countMult);
      for (let i = 0; i < count; i++) {
        const angle = (Math.random() < 0.5 ? -0.78 : 0.78) + (Math.random() - 0.5) * 0.45;
        const dir = i % 2 === 0 ? 1 : -1;
        const speed = (2.8 + Math.random() * (4.4 + tier * 0.9)) * speedScale;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 38 * heroScale,
          y: enemyY + (Math.random() - 0.5) * 46 * heroScale,
          vx: Math.cos(angle) * speed * dir,
          vy: Math.sin(angle) * speed * dir,
          gravity: 0.03 * speedScale,
          size: (2.0 + Math.random() * 2.6) * heroScale,
          life: -6 - Math.random() * 9,
          maxLife: 18 + Math.random() * 14,
          color: palette[i % palette.length],
          trail: true,
          shape: i % 3 === 0 ? 'shard' : 'spark',
        });
      }
    } else if (skillType === 'stariax_escupitajo') {
      // Saliva normal: gotas claras blanco-azuladas y espuma acuosa (sin veneno ni ácido)
      const palette = ['#ffffff', '#f0f9ff', '#e0f2fe', '#bae6fd', '#cbd5e1'];
      const count = Math.round(30 * countMult);
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
        const speed = (1.8 + Math.random() * (3.3 + tier * 0.7)) * speedScale;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 32 * heroScale,
          y: enemyY - 12 * heroScale + (Math.random() - 0.5) * 34 * heroScale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8 * speedScale,
          gravity: 0.16 * speedScale,
          size: (2.2 + Math.random() * 2.8) * heroScale,
          life: -10 - Math.random() * 12,
          maxLife: 24 + Math.random() * 15,
          color: palette[i % palette.length],
          trail: true,
          shape: 'droplet',
        });
      }
    }

    let frameId = 0;
    const startTime = performance.now();
    const totalDurationMs = 920;

    const drawDaggerSlash = (
      cx: number,
      cy: number,
      angleRad: number,
      length: number,
      p: number,
      thickness: number,
      primaryHex: string,
      coreHex: string
    ) => {
      const clamped = Math.min(1, Math.max(0, p));
      const alpha = Math.sin(clamped * Math.PI);
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleRad);

      const grad = ctx.createLinearGradient(-length * 0.55, 0, length * 0.55, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.28, primaryHex);
      grad.addColorStop(0.52, coreHex);
      grad.addColorStop(0.78, primaryHex);
      grad.addColorStop(1, 'rgba(255,255,255,0)');

      ctx.globalAlpha = alpha;
      ctx.shadowColor = primaryHex;
      ctx.shadowBlur = 16;
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(-length * 0.58, 0);
      ctx.quadraticCurveTo(0, -thickness, length * 0.58, 0);
      ctx.quadraticCurveTo(0, thickness * 0.28, -length * 0.58, 0);
      ctx.closePath();
      ctx.fill();

      const glintX = (-0.5 + clamped) * length * 0.9;
      ctx.beginPath();
      ctx.ellipse(glintX, -thickness * 0.12, length * 0.16, thickness * 0.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.92})`;
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDurationMs);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      if (skillType === 'stariax_dagas_dobles') {
        if (progress > 0.06 && progress < 0.68) {
          const p1 = (progress - 0.06) / 0.62;
          drawDaggerSlash(
            enemyX - 6 * heroScale,
            enemyY - 6 * heroScale,
            -0.72,
            (118 + tier * 16) * heroScale,
            p1,
            (13 + tier * 2.5) * heroScale,
            'rgba(244, 63, 94, 0.95)',
            'rgba(255, 241, 242, 1)'
          );
          drawDaggerSlash(
            enemyX + 6 * heroScale,
            enemyY + 4 * heroScale,
            0.72,
            (118 + tier * 16) * heroScale,
            p1,
            (13 + tier * 2.5) * heroScale,
            'rgba(226, 232, 240, 0.92)',
            'rgba(255, 255, 255, 1)'
          );
        }
        if (tier >= 2 && progress > 0.24 && progress < 0.84) {
          const p2 = (progress - 0.24) / 0.6;
          drawDaggerSlash(
            enemyX,
            enemyY - 12 * heroScale,
            -0.38,
            (132 + tier * 14) * heroScale,
            p2,
            (14 + tier * 2.5) * heroScale,
            'rgba(251, 113, 133, 0.95)',
            'rgba(255, 255, 255, 1)'
          );
          drawDaggerSlash(
            enemyX,
            enemyY + 10 * heroScale,
            0.38,
            (132 + tier * 14) * heroScale,
            p2,
            (14 + tier * 2.5) * heroScale,
            'rgba(244, 63, 94, 0.95)',
            'rgba(255, 228, 230, 1)'
          );
        }
      } else if (skillType === 'stariax_pirueta') {
        if (progress > 0.14 && progress < 0.72) {
          const p1 = (progress - 0.14) / 0.58;
          drawDaggerSlash(
            enemyX - 4 * heroScale,
            enemyY - 6 * heroScale,
            -0.78,
            (132 + tier * 18) * heroScale,
            p1,
            (14 + tier * 2.5) * heroScale,
            'rgba(244, 63, 94, 0.96)',
            'rgba(255, 255, 255, 1)'
          );
          drawDaggerSlash(
            enemyX + 4 * heroScale,
            enemyY + 6 * heroScale,
            0.78,
            (132 + tier * 18) * heroScale,
            p1,
            (14 + tier * 2.5) * heroScale,
            'rgba(232, 121, 249, 0.92)',
            'rgba(255, 255, 255, 1)'
          );
        }
        if (tier >= 2 && progress > 0.28 && progress < 0.86) {
          const p2 = (progress - 0.28) / 0.58;
          drawDaggerSlash(
            enemyX,
            enemyY - 2 * heroScale,
            -0.28,
            (144 + tier * 16) * heroScale,
            p2,
            (15 + tier * 2.5) * heroScale,
            'rgba(251, 113, 133, 0.95)',
            'rgba(255, 255, 255, 1)'
          );
          drawDaggerSlash(
            enemyX,
            enemyY + 8 * heroScale,
            0.34,
            (144 + tier * 16) * heroScale,
            p2,
            (15 + tier * 2.5) * heroScale,
            'rgba(226, 232, 240, 0.95)',
            'rgba(255, 255, 255, 1)'
          );
        }
      } else if (skillType === 'stariax_escupitajo') {
        // Proyectil de saliva normal parabólico desde el rostro de Stariax hacia el enemigo (0 -> 0.44)
        const startX = heroX + 16 * heroScale;
        const startY = heroY - 70 * heroScale;
        const apexY = Math.min(startY, enemyY) - 42 * heroScale;

        if (progress < 0.46) {
          const p = progress / 0.46;
          const inv = 1 - p;
          const midX = (startX + enemyX) * 0.5;
          const bx = inv * inv * startX + 2 * inv * p * midX + p * p * enemyX;
          const by = inv * inv * startY + 2 * inv * p * apexY + p * p * (enemyY - 16 * heroScale);

          ctx.save();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = Math.max(1.8, (3.2 + tier * 0.9) * heroScale);
          ctx.lineCap = 'round';
          ctx.shadowColor = '#bae6fd';
          ctx.shadowBlur = 10 * heroScale;
          ctx.beginPath();
          const trailT = Math.max(0, p - 0.16);
          const tinv = 1 - trailT;
          const tx = tinv * tinv * startX + 2 * tinv * trailT * midX + trailT * trailT * enemyX;
          const ty = tinv * tinv * startY + 2 * tinv * trailT * apexY + trailT * trailT * (enemyY - 16 * heroScale);
          ctx.moveTo(tx, ty);
          ctx.lineTo(bx, by);
          ctx.stroke();

          const globR = (5.5 + tier * 1.6) * heroScale;
          const globGrad = ctx.createRadialGradient(bx, by, 1, bx, by, globR * 1.5);
          globGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
          globGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.92)');
          globGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
          ctx.fillStyle = globGrad;
          ctx.beginPath();
          ctx.arc(bx, by, globR * 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Ondas de salpicadura clara + anillo de defensa reducida sobre el enemigo (0.34 -> 0.95)
        if (progress > 0.32 && progress < 0.95) {
          const p = (progress - 0.32) / 0.63;
          const alpha = Math.sin(p * Math.PI);
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(
            enemyX,
            enemyY + 46 * heroScale,
            (20 + p * (36 + tier * 7)) * heroScale,
            (7 + p * (10 + tier * 2)) * heroScale,
            0,
            0,
            Math.PI * 2
          );
          ctx.strokeStyle = `rgba(186, 230, 253, ${alpha * 0.88})`;
          ctx.lineWidth = Math.max(1.2, (2.2 + tier * 0.35) * heroScale);
          ctx.setLineDash([6 * heroScale, 5 * heroScale]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      for (const pt of particles) {
        pt.life += 1;
        if (pt.life < 0 || pt.life > pt.maxLife) continue;
        const prevX = pt.x;
        const prevY = pt.y;
        pt.vy += pt.gravity;
        pt.x += pt.vx;
        pt.y += pt.vy;

        const lifeFrac = pt.life / pt.maxLife;
        const pAlpha = Math.sin(lifeFrac * Math.PI);

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pAlpha * 0.95));
        ctx.strokeStyle = pt.color;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 8;

        if (pt.trail) {
          ctx.beginPath();
          ctx.moveTo(prevX - pt.vx * 1.2, prevY - pt.vy * 1.2);
          ctx.lineTo(pt.x, pt.y);
          ctx.lineWidth = pt.size * 0.55;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        if (pt.shape === 'shard') {
          const r = pt.size;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - r * 1.4);
          ctx.lineTo(pt.x + r * 0.72, pt.y);
          ctx.lineTo(pt.x, pt.y + r * 1.4);
          ctx.lineTo(pt.x - r * 0.72, pt.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < totalDurationMs) {
        frameId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [enemyFrame, heroFrame, isActiveSkill, skillType, tier, vfxKey]);

  const auraScaleStyle = getHeroAuraScaleStyle(heroFrame, 190, -1);
  const impactScaleStyle = getHeroScaledImpactStyle(heroFrame);
  const tierScale = tier === 3 ? 1.18 : tier === 2 ? 1.07 : 0.96;

  return (
    <>
      {isActiveSkill && (
        <div
          ref={containerRef}
          key={`stariax-vfx-${skillType}-${tier}-${vfxKey}`}
          className="absolute inset-0 pointer-events-none z-[25] overflow-visible select-none"
        >
          <style>{`
            @keyframes stariaxAuraPulse {
              0% { transform: scaleX(0.55) scaleY(0.45); opacity: 0; }
              26% { transform: scaleX(1.08) scaleY(1.06); opacity: 0.92; }
              65% { transform: scaleX(1.0) scaleY(1.0); opacity: 0.8; }
              100% { transform: scaleX(1.18) scaleY(1.06); opacity: 0; }
            }
            @keyframes stariaxSlashSpritePop {
              0% { transform: scale(0.32) rotate(-14deg); opacity: 0; }
              22% { transform: scale(1.12) rotate(3deg); opacity: 1; }
              68% { transform: scale(1.02) rotate(0deg); opacity: 0.95; }
              100% { transform: scale(1.16) rotate(4deg); opacity: 0; }
            }
            @keyframes stariaxWhirlwindSpin {
              0% { transform: scale(0.3) rotate(-60deg); opacity: 0; }
              26% { transform: scale(1.08) rotate(130deg); opacity: 1; }
              76% { transform: scale(1.02) rotate(310deg); opacity: 0.92; }
              100% { transform: scale(1.22) rotate(430deg); opacity: 0; }
            }
            @keyframes stariaxSalivaSplatter {
              0% { transform: scale(0.18) translateY(-10px); opacity: 0; }
              32% { transform: scale(0.18) translateY(-10px); opacity: 0; }
              48% { transform: scale(1.12) translateY(0px); opacity: 1; }
              74% { transform: scale(1.02) translateY(5px); opacity: 0.94; }
              100% { transform: scale(1.08) translateY(14px); opacity: 0; }
            }
          `}</style>

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />

          {/* Sprite VFX propio sobre el enemigo */}
          {skillType === 'stariax_dagas_dobles' && (
            <div
              className="absolute w-[184px] h-[152px] flex items-center justify-center pointer-events-none z-20 overflow-visible"
              style={{
                ...getEnemyDomPositionStyle(enemyFrame, 7, 22, 'body'),
                ...impactScaleStyle,
              }}
            >
              <img
                src="/assets/combat/stariax_vfx_slash.webp"
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[stariaxSlashSpritePop_0.52s_cubic-bezier(0.16,1,0.3,1)_forwards] drop-shadow-[0_0_16px_rgba(244,63,94,0.85)]"
                style={{ transform: `scale(${tierScale})` }}
              />
            </div>
          )}

          {skillType === 'stariax_pirueta' && (
            <div
              className="absolute w-[192px] h-[160px] flex items-center justify-center pointer-events-none z-20 overflow-visible"
              style={{
                ...getEnemyDomPositionStyle(enemyFrame, 7, 22, 'body'),
                ...impactScaleStyle,
              }}
            >
              <img
                src="/assets/combat/stariax_vfx_slash.webp"
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[stariaxSlashSpritePop_0.54s_cubic-bezier(0.16,1,0.3,1)_forwards] drop-shadow-[0_0_18px_rgba(244,63,94,0.88)]"
                style={{ transform: `scale(${tierScale})` }}
              />
            </div>
          )}

          {skillType === 'stariax_escupitajo' && (
            <div
              className="absolute w-[154px] h-[132px] flex items-center justify-center pointer-events-none z-20 overflow-visible"
              style={{
                ...getEnemyDomPositionStyle(enemyFrame, 8, 30, 'head'),
                ...impactScaleStyle,
              }}
            >
              <img
                src="/assets/combat/stariax_vfx_saliva.webp"
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain animate-[stariaxSalivaSplatter_0.86s_cubic-bezier(0.16,1,0.3,1)_forwards] drop-shadow-[0_0_12px_rgba(186,230,253,0.8)]"
                style={{ transform: `scale(${tierScale * 0.94})` }}
              />
            </div>
          )}

          <div
            className="absolute left-[4.5%] bottom-[4%] w-[190px] h-[250px] pointer-events-none z-0 flex items-end justify-center"
            style={{ mixBlendMode: 'screen', ...auraScaleStyle }}
          >
            <div
              className="w-full h-full rounded-full origin-bottom animate-[stariaxAuraPulse_0.9s_cubic-bezier(0.22,1,0.36,1)_forwards]"
              style={{
                background:
                  skillType === 'stariax_escupitajo'
                    ? 'radial-gradient(ellipse at 50% 64%, rgba(224,242,254,0.44) 0%, rgba(125,211,252,0.24) 44%, transparent 76%)'
                    : skillType === 'stariax_pirueta'
                    ? 'radial-gradient(ellipse at 50% 64%, rgba(232,121,249,0.5) 0%, rgba(192,132,252,0.32) 44%, transparent 76%)'
                    : 'radial-gradient(ellipse at 50% 64%, rgba(251,113,133,0.5) 0%, rgba(225,29,72,0.3) 44%, transparent 76%)',
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};
