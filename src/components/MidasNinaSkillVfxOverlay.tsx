import { getVfxCanvasDpr } from '../utils/canvasDpr';
import React, { useEffect, useRef } from 'react';
import { resolveEnemyVfxFrame, type EnemyVfxFrame } from '../utils/enemyVfxFrame';
import { getHeroAuraScaleStyle, resolveHeroVfxFrame, type HeroVfxFrame } from '../utils/heroVfxFrame';

export interface MidasNinaSkillVfxOverlayProps {
  skillType: string | null;
  tier?: 1 | 2 | 3;
  vfxKey?: number;
  enemyFrame?: EnemyVfxFrame;
  heroFrame?: HeroVfxFrame;
}

interface GoldParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  trail: boolean;
  shape: 'circle' | 'star' | 'diamond';
}

export const MidasNinaSkillVfxOverlay: React.FC<MidasNinaSkillVfxOverlayProps> = ({
  enemyFrame,
  heroFrame,
  skillType,
  tier = 1,
  vfxKey = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isActiveSkill =
    skillType === 'midas_toque_dorado' ||
    skillType === 'midas_polvo_dorado' ||
    skillType === 'midas_espada_aurea';

  useEffect(() => {
    if (!isActiveSkill || !skillType) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 407;
    const height = container.clientHeight || 380;
    const dpr = getVfxCanvasDpr();
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { heroX, heroY, heroScale } = resolveHeroVfxFrame(heroFrame, width, height, 0.245, 0.62);
    const { enemyX, enemyY } = resolveEnemyVfxFrame(enemyFrame, width, height);
    const speedScale = 0.4 + 0.6 * heroScale;
    const countMult = tier === 3 ? 1.65 : tier === 2 ? 1.3 : 1.0;

    const particles: GoldParticle[] = [];

    if (skillType === 'midas_toque_dorado') {
      const palette = ['#fef9c3', '#fde047', '#f59e0b', '#fbbf24'];
      const count = Math.round(32 * countMult);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.4 + Math.random() * (3.2 + tier * 0.7)) * speedScale;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 58 * heroScale,
          y: enemyY + (Math.random() - 0.5) * 76 * heroScale,
          vx: Math.cos(angle) * speed * 0.65,
          vy: Math.sin(angle) * speed * 0.55 - 0.6 * speedScale,
          size: (2.2 + Math.random() * 3.1) * heroScale,
          life: -Math.random() * 14,
          maxLife: 28 + Math.random() * 18,
          color: palette[i % palette.length],
          trail: true,
          shape: i % 2 === 0 ? 'diamond' : 'star',
        });
      }
    } else if (skillType === 'midas_polvo_dorado') {
      const palette = ['#fef9c3', '#fde047', '#fbbf24', '#fcd34d', '#ffffff'];
      const count = Math.round(34 * countMult);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: heroX + (Math.random() - 0.5) * (88 + tier * 12) * heroScale,
          y: heroY + 46 * heroScale + (Math.random() - 0.5) * 52 * heroScale,
          vx: (Math.random() - 0.5) * 1.35 * heroScale,
          vy: -(1.9 + Math.random() * (2.6 + tier * 0.65)) * speedScale,
          size: (2.0 + Math.random() * 3.2) * heroScale,
          life: -Math.random() * 14,
          maxLife: 30 + Math.random() * 18,
          color: palette[i % palette.length],
          trail: true,
          shape: i % 3 === 0 ? 'star' : i % 3 === 1 ? 'diamond' : 'circle',
        });
      }
    } else if (skillType === 'midas_espada_aurea') {
      const palette = ['#fef9c3', '#fde047', '#f59e0b', '#fb7185'];
      const count = Math.round(30 * countMult);
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.25 + (Math.random() - 0.5) * 1.8;
        const speed = (2.4 + Math.random() * (4.2 + tier * 0.9)) * speedScale;
        particles.push({
          x: enemyX + (Math.random() - 0.5) * 44 * heroScale,
          y: enemyY + (Math.random() - 0.5) * 54 * heroScale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5 * speedScale,
          size: (2.1 + Math.random() * 2.9) * heroScale,
          life: -4 - Math.random() * 10,
          maxLife: 22 + Math.random() * 16,
          color: palette[i % palette.length],
          trail: true,
          shape: i % 2 === 0 ? 'star' : 'diamond',
        });
      }
    }

    let frameId = 0;
    const startTime = performance.now();
    const totalDurationMs = 960;

    const drawFourPointStar = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r * 1.48 : r * 0.34;
        const a = (i * Math.PI) / 4;
        const sx = cx + Math.cos(a) * rad;
        const sy = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    };

    const drawGoldenSlash = (
      cx: number,
      cy: number,
      angleRad: number,
      length: number,
      p: number,
      thickness: number
    ) => {
      const alpha = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleRad);

      const sweepX = -length * 0.55 + p * length * 1.1;
      const grad = ctx.createLinearGradient(-length * 0.6, 0, length * 0.6, 0);
      grad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      grad.addColorStop(0.35, `rgba(251, 191, 36, ${alpha * 0.92})`);
      grad.addColorStop(0.55, `rgba(254, 249, 195, ${alpha})`);
      grad.addColorStop(0.8, `rgba(245, 158, 11, ${alpha * 0.78})`);
      grad.addColorStop(1, 'rgba(180, 83, 9, 0)');

      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 18;
      ctx.fillStyle = grad;

      // Hoja afilada de energía áurea curvada
      ctx.beginPath();
      ctx.moveTo(-length * 0.58, 0);
      ctx.quadraticCurveTo(0, -thickness, length * 0.58, 0);
      ctx.quadraticCurveTo(0, thickness * 0.32, -length * 0.58, 0);
      ctx.closePath();
      ctx.fill();

      // Destello blanco en el filo
      ctx.beginPath();
      ctx.ellipse(sweepX * 0.45, -thickness * 0.14, length * 0.18, thickness * 0.2, 0, 0, Math.PI * 2);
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

      if (skillType === 'midas_toque_dorado') {
        // Estela dorada de la palma hacia el enemigo (0 -> 0.42)
        if (progress < 0.48) {
          const p = progress / 0.48;
          const startX = heroX + 18 * heroScale;
          const startY = heroY - 12 * heroScale;
          const beamX = startX + (enemyX - startX) * Math.min(1, p * 1.15);
          const beamY = startY + (enemyY - startY) * Math.min(1, p * 1.15);
          const alpha = Math.sin(p * Math.PI);

          ctx.save();
          const lineGrad = ctx.createLinearGradient(startX, startY, beamX, beamY);
          lineGrad.addColorStop(0, 'rgba(251, 191, 36, 0.1)');
          lineGrad.addColorStop(0.65, `rgba(253, 224, 71, ${alpha * 0.85})`);
          lineGrad.addColorStop(1, `rgba(255, 251, 235, ${alpha})`);
          ctx.strokeStyle = lineGrad;
          ctx.lineWidth = Math.max(1.5, (5 + tier * 1.8) * heroScale);
          ctx.lineCap = 'round';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 16 * heroScale;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(beamX, beamY);
          ctx.stroke();
          ctx.restore();
        }

        // Onda de transmutación en oro sólido sobre el enemigo (0.18 -> 0.95)
        if (progress > 0.18 && progress < 0.96) {
          const p = (progress - 0.18) / 0.78;
          const alpha = Math.sin(p * Math.PI);

          ctx.save();
          const haloRadius = (68 + tier * 16) * heroScale;
          const halo = ctx.createRadialGradient(enemyX, enemyY, 6 * heroScale, enemyX, enemyY, haloRadius);
          halo.addColorStop(0, `rgba(254, 249, 195, ${alpha * 0.85})`);
          halo.addColorStop(0.45, `rgba(251, 191, 36, ${alpha * 0.55})`);
          halo.addColorStop(1, 'rgba(217, 119, 6, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(enemyX, enemyY, haloRadius, 0, Math.PI * 2);
          ctx.fill();

          // Sello circular de oro en el suelo del enemigo
          ctx.beginPath();
          ctx.ellipse(enemyX, enemyY + 52 * heroScale, (26 + p * (48 + tier * 10)) * heroScale, (9 + p * (14 + tier * 3)) * heroScale, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(253, 224, 71, ${alpha * 0.9})`;
          ctx.lineWidth = Math.max(1, 3.2 * heroScale);
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 16 * heroScale;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(enemyX, enemyY + 52 * heroScale, (18 + p * (36 + tier * 7)) * heroScale, (6 + p * (10 + tier * 2)) * heroScale, 0, 0, Math.PI * 2);
          ctx.setLineDash([8 * heroScale, 6 * heroScale]);
          ctx.lineDashOffset = -p * 48 * heroScale;
          ctx.strokeStyle = `rgba(254, 249, 195, ${alpha * 0.88})`;
          ctx.lineWidth = Math.max(1, 2 * heroScale);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      } else if (skillType === 'midas_polvo_dorado') {
        const rings = tier === 3 ? 3 : tier === 2 ? 2 : 1;
        for (let r = 0; r < rings; r++) {
          const start = 0.04 + r * 0.14;
          const span = 0.78;
          if (progress > start && progress < start + span) {
            const p = (progress - start) / span;
            const alpha = (1 - p) * 0.9;
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              heroX,
              heroY + (72 - p * 46) * heroScale,
              (26 + p * (52 + tier * 12)) * heroScale,
              (8 + p * (15 + tier * 3)) * heroScale,
              0,
              0,
              Math.PI * 2
            );
            ctx.strokeStyle =
              r % 2 === 0
                ? `rgba(253, 224, 71, ${alpha})`
                : `rgba(254, 249, 195, ${alpha * 0.88})`;
            ctx.lineWidth = Math.max(1, (3.0 - r * 0.35) * heroScale * (1 - p * 0.35));
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 14 * heroScale;
            ctx.stroke();
            ctx.restore();
          }
        }
      } else if (skillType === 'midas_espada_aurea') {
        // Tajos de la Espada Áurea sobre el enemigo (1 tajo T1, 2 tajos T2, 3 tajos T3)
        if (progress > 0.1 && progress < 0.72) {
          drawGoldenSlash(enemyX, enemyY, -0.58, (126 + tier * 16) * heroScale, (progress - 0.1) / 0.62, (16 + tier * 3) * heroScale);
        }
        if (tier >= 2 && progress > 0.24 && progress < 0.84) {
          drawGoldenSlash(enemyX, enemyY - 4 * heroScale, 0.56, (134 + tier * 16) * heroScale, (progress - 0.24) / 0.6, (17 + tier * 3) * heroScale);
        }
        if (tier >= 3 && progress > 0.38 && progress < 0.96) {
          drawGoldenSlash(enemyX, enemyY + 2 * heroScale, 0.04, 158 * heroScale, (progress - 0.38) / 0.58, 22 * heroScale);
        }
      }

      for (const pt of particles) {
        pt.life += 1;
        if (pt.life < 0 || pt.life > pt.maxLife) continue;
        const prevX = pt.x;
        const prevY = pt.y;
        pt.x += pt.vx + Math.sin(pt.life * 0.26) * 0.6 * heroScale;
        pt.y += pt.vy;

        const lifeFrac = pt.life / pt.maxLife;
        const pAlpha = Math.sin(lifeFrac * Math.PI);

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, pAlpha * 0.96));
        ctx.strokeStyle = pt.color;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 11;

        if (pt.trail) {
          ctx.beginPath();
          ctx.moveTo(prevX - pt.vx * 1.3, prevY - pt.vy * 1.3);
          ctx.lineTo(pt.x, pt.y);
          ctx.lineWidth = pt.size * 0.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        if (pt.shape === 'star') {
          drawFourPointStar(pt.x, pt.y, pt.size * 0.95);
        } else if (pt.shape === 'diamond') {
          const r = pt.size * 0.9;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y - r * 1.32);
          ctx.lineTo(pt.x + r * 0.78, pt.y);
          ctx.lineTo(pt.x, pt.y + r * 1.32);
          ctx.lineTo(pt.x - r * 0.78, pt.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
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

  return (
    <>
      {isActiveSkill && (
        <div
          ref={containerRef}
          key={`midas-nina-vfx-${skillType}-${tier}-${vfxKey}`}
          className="absolute inset-0 pointer-events-none z-[25] overflow-visible select-none"
        >
          <style>{`
            @keyframes midasAuraBloom {
              0% { transform: scaleX(0.55) scaleY(0.45); opacity: 0; }
              26% { transform: scaleX(1.08) scaleY(1.06); opacity: 0.94; }
              65% { transform: scaleX(1.0) scaleY(1.0); opacity: 0.85; }
              100% { transform: scaleX(1.2) scaleY(1.08); opacity: 0; }
            }
          `}</style>

          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          />

          {/* Aura áurea bajo Midas Niña */}
          <div
            className="absolute left-[4.5%] bottom-[4%] w-[190px] h-[250px] pointer-events-none z-0 flex items-end justify-center"
            style={{ mixBlendMode: 'screen', ...auraScaleStyle }}
          >
            <div
              className="w-full h-full rounded-full origin-bottom animate-[midasAuraBloom_0.94s_cubic-bezier(0.22,1,0.36,1)_forwards]"
              style={{
                background:
                  skillType === 'midas_polvo_dorado'
                    ? 'radial-gradient(ellipse at 50% 64%, rgba(254,249,195,0.58) 0%, rgba(251,191,36,0.38) 44%, rgba(245,158,11,0.14) 68%, transparent 80%)'
                    : 'radial-gradient(ellipse at 50% 64%, rgba(253,224,71,0.5) 0%, rgba(245,158,11,0.34) 44%, transparent 76%)',
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};
