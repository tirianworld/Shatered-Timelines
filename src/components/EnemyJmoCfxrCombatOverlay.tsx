import React, { useEffect, useRef, useState } from 'react';
import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { JmoCfxrWebGL2Engine } from '../vfx/JmoCfxrWebGL2Engine';
import { buildEnemyJmoSkillBundle, type EnemyJmoProfileInput } from '../vfx/enemyJmoSkillRecipes';
import type { HeroSpriteCue } from '../vfx/heroJmoSkillRecipes';

interface EnemyJmoCfxrCombatOverlayProps {
  profile: EnemyJmoProfileInput | null;
  vfxKey: number;
  enemyFrame?: EnemyVfxFrame;
  heroFrame?: HeroVfxFrame;
}

interface ActiveSprite extends HeroSpriteCue {
  uid: number;
}

export const EnemyJmoCfxrCombatOverlay: React.FC<EnemyJmoCfxrCombatOverlayProps> = ({
  profile,
  vfxKey,
  enemyFrame,
  heroFrame,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<JmoCfxrWebGL2Engine | null>(null);
  const lastKeyRef = useRef<number>(-1);
  const uidRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const [activeSprites, setActiveSprites] = useState<ActiveSprite[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new JmoCfxrWebGL2Engine(canvas);
    engineRef.current = engine;

    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
      timersRef.current = [];
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!profile || vfxKey <= 0 || vfxKey === lastKeyRef.current) return;
    lastKeyRef.current = vfxKey;

    const engine = engineRef.current;
    if (!engine) return;

    const bundle = buildEnemyJmoSkillBundle(profile, enemyFrame, heroFrame);

    for (const spawn of bundle.cfxr) {
      engine.spawn(spawn);
    }

    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    setActiveSprites([]);

    for (const cue of bundle.sprites) {
      const uid = uidRef.current++;
      const startTimer = window.setTimeout(() => {
        setActiveSprites((prev) => [...prev, { ...cue, uid }]);
        const endTimer = window.setTimeout(() => {
          setActiveSprites((prev) => prev.filter((s) => s.uid !== uid));
        }, cue.durationMs + 60);
        timersRef.current.push(endTimer);
      }, cue.delayMs);
      timersRef.current.push(startTimer);
    }
  }, [profile, vfxKey, enemyFrame, heroFrame]);

  const cw = containerRef.current?.clientWidth || 420;
  const ch = containerRef.current?.clientHeight || 380;
  const arenaScale = Math.min(1.32, Math.max(0.72, ch / 380));

  const heroHpx = (heroFrame?.imgHeight ?? 0.44) * ch;
  const heroWpx = (heroFrame?.imgWidth ?? 0.20) * cw;
  const heroSilhouettePx = Math.max(heroHpx * 0.92, heroWpx * 1.25);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible z-[45]"
    >
      {/* Layer 1: Unity JMO Cartoon FX Remaster WebGL2 Canvas with subtle cel-shaded ink contour */}
      <canvas
        ref={canvasRef}
        style={{
          filter:
            'drop-shadow(0 0 1.1px rgba(8, 18, 36, 0.85)) drop-shadow(0 1.2px 0 rgba(8, 18, 36, 0.65)) contrast(1.12) saturate(1.18)',
        }}
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-[1]"
      />

      {/* Layer 2: Pre-baked self-colored enemy trails, projectiles & comic onomatopoeias */}
      <div className="absolute inset-0 pointer-events-none overflow-visible z-[2]">
        {activeSprites.map((sp) => {
          const leftPct = sp.fromX * 100;
          const topPct = sp.fromY * 100;
          const dxPx = ((sp.toX ?? sp.fromX) - sp.fromX) * cw;
          const dyPx = ((sp.toY ?? sp.fromY) - sp.fromY) * ch;
          const scaledWidthPx =
            sp.enemySizeRatio !== undefined
              ? Math.round(Math.min(cw * 0.56, Math.max(82, heroSilhouettePx * sp.enemySizeRatio)))
              : Math.round(sp.widthPx * arenaScale);
          const scaledArcPx = Math.round((sp.arcPx ?? 0) * arenaScale);

          const isSlash = sp.kind === 'slash';
          const filter =
            isSlash
              ? 'none'
              : sp.glowColor
              ? `drop-shadow(0 0 5px ${sp.glowColor})`
              : 'drop-shadow(0 2px 5px rgba(0,0,0,0.42))';

          const sweepMode = sp.sweepMode ?? 'arc-cw';
          const swingFrom = sweepMode === 'arc-ccw' ? '10deg' : '-10deg';
          const swingMid = sweepMode === 'arc-ccw' ? '-2deg' : '2deg';
          const swingTo = sweepMode === 'arc-ccw' ? '-10deg' : '10deg';

          const animName =
            sp.kind === 'projectile'
              ? 'jmoSpriteFly'
              : sp.kind === 'ono'
              ? 'jmoSpriteOno'
              : 'jmoSpriteSlash';

          const animTiming = isSlash ? 'linear' : 'cubic-bezier(0.2, 0.9, 0.3, 1)';

          const spriteStyle: React.CSSProperties & Record<string, string | number | undefined> = {
            position: 'absolute',
            left: `${leftPct.toFixed(2)}%`,
            top: `${topPct.toFixed(2)}%`,
            width: `${scaledWidthPx}px`,
            height: 'auto',
            zIndex: sp.kind === 'ono' ? 8 : isSlash ? 4 : 2,
            '--dx': `${dxPx.toFixed(1)}px`,
            '--dy': `${dyPx.toFixed(1)}px`,
            '--arc': `${scaledArcPx}px`,
            '--rot': `${(sp.rotateDeg ?? 0).toFixed(1)}deg`,
            '--spin': `${sp.spinDeg ?? 0}deg`,
            '--fx': sp.flipX ? '-1' : '1',
            '--fy': sp.flipY ? '-1' : '1',
            '--swing-from': swingFrom,
            '--swing-mid': swingMid,
            '--swing-to': swingTo,
            animation: `${animName} ${sp.durationMs}ms ${animTiming} forwards`,
            mixBlendMode: sp.blend === 'screen' ? 'screen' : 'normal',
            filter,
          };

          return (
            <img
              key={sp.uid}
              src={sp.src}
              alt=""
              style={spriteStyle}
            />
          );
        })}
      </div>
    </div>
  );
};
