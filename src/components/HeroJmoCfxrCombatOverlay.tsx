import React, { useEffect, useRef, useState } from 'react';
import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { JmoCfxrWebGL2Engine, preloadJmoCfxrBundle } from '../vfx/JmoCfxrWebGL2Engine';
import {
  ALL_WEAPON_TRAIL_SPRITES,
  buildHeroJmoSkillBundle,
  buildPerseoDetonationSpawns,
  type HeroSpriteCue,
} from '../vfx/heroJmoSkillRecipes';

export interface HeroJmoCfxrCombatOverlayProps {
  skillType: string | null;
  tier?: 1 | 2 | 3;
  vfxKey?: number;
  heroFrame?: HeroVfxFrame;
  enemyFrame?: EnemyVfxFrame;
  isEdacornStealthed?: boolean;
  isPerseoIceShielded?: boolean;
  perseoDetonationKey?: number;
}

interface ActiveSpriteItem extends HeroSpriteCue {
  uid: number;
}

const AnimatedSpriteImg: React.FC<{
  src: string;
  frames?: readonly string[];
  frameFps?: number;
  loop?: boolean;
  style?: React.CSSProperties;
}> = ({ src, frames, frameFps = 18, loop = false, style }) => {
  const frameList = frames && frames.length > 0 ? frames : [src];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
    if (frameList.length <= 1) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsedSec = Math.max(0, (now - t0) / 1000);
      const raw = Math.floor(elapsedSec * frameFps);
      const next = loop ? raw % frameList.length : Math.min(frameList.length - 1, raw);
      setIdx(next);
      if (loop || raw < frameList.length - 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frameList, frameFps, loop]);

  return <img src={frameList[idx] ?? src} alt="" style={style} />;
};

/**
 * Hybrid AAA Combat VFX Overlay:
 * 1) Full-stage WebGL2 Unity JMO Cartoon FX Remaster Engine + HDR Kino Bloom
 * 2) Synchronized multi-frame anime/cartoon VFX packs & comic onomatopoeia sprites
 */
export const HeroJmoCfxrCombatOverlay: React.FC<HeroJmoCfxrCombatOverlayProps> = ({
  skillType,
  tier = 1,
  vfxKey = 0,
  heroFrame,
  enemyFrame,
  isEdacornStealthed = false,
  isPerseoIceShielded = false,
  perseoDetonationKey = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<JmoCfxrWebGL2Engine | null>(null);
  const lastTriggerRef = useRef<string>('');
  const lastDetonationRef = useRef<number>(perseoDetonationKey);
  const stealthInstanceIdRef = useRef<number>(-1);
  const perseoShieldInstanceIdRef = useRef<number>(-1);
  const spriteUidRef = useRef<number>(1);
  const timersRef = useRef<number[]>([]);
  const [activeSprites, setActiveSprites] = useState<ActiveSpriteItem[]>([]);

  // Initialize single shared WebGL2 Unity CFXR Engine on mount & prewarm prefabs + pack textures
  useEffect(() => {
    preloadJmoCfxrBundle().then((bundle) => {
      const eng = engineRef.current;
      if (eng && bundle) {
        eng.prewarmPrefabs(Object.keys(bundle.prefabs));
      }
    });
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new JmoCfxrWebGL2Engine(canvas);
    engine.prewarmSpriteTextures(ALL_WEAPON_TRAIL_SPRITES);
    engineRef.current = engine;
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Trigger Unity JMO/CFXR prefabs + synchronized bespoke hero attack sprites
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !skillType || skillType === 'none') {
      lastTriggerRef.current = '';
      return;
    }

    const triggerSig = `${skillType}:${tier}:${vfxKey}`;
    if (lastTriggerRef.current === triggerSig) return;
    lastTriggerRef.current = triggerSig;

    const { cfxr, sprites } = buildHeroJmoSkillBundle({
      skillType,
      tier,
      heroFrame,
      enemyFrame,
    });

    for (const s of cfxr) {
      engine.spawn(s);
    }

    const stageW = containerRef.current?.clientWidth || 420;
    const stageH = containerRef.current?.clientHeight || 380;
    const efH = (enemyFrame?.height ?? 0.46) * stageH;
    const efW = (enemyFrame?.width ?? 0.2) * stageW;
    const enemySilhouettePx = Math.max(efH * 0.98, efW * 1.32);

    // Route melee weapon trails, thrusts, animated orbs & radial impacts directly to the WebGL2 HDR GPU Shader
    // (real end-to-end progressive sweep + FBM DoubleDissolve + UV flow + chromatic fringe + Kino Bloom!),
    // while keeping flying projectiles, drops & comic onomatopoeia crisp on the DOM layer.
    for (const cue of sprites) {
      if (cue.kind === 'slash' || cue.kind === 'beam' || cue.kind === 'impact' || cue.kind === 'orb') {
        const isBeam = cue.kind === 'beam';
        const isImpact = cue.kind === 'impact';
        const isOrb = cue.kind === 'orb';
        const resolvedWidthPx =
          cue.enemySizeRatio !== undefined
            ? Math.round(
                Math.max(
                  cue.widthPx,
                  Math.min(stageW * 0.72, Math.max(150, enemySilhouettePx * cue.enemySizeRatio))
                )
              )
            : cue.widthPx;
        engine.spawnWeaponTrail({
          src: cue.src,
          frames: cue.frames,
          frameFps: cue.frameFps,
          x: cue.fromX,
          y: cue.fromY,
          toX: cue.toX,
          toY: cue.toY,
          anchorLeft: isBeam,
          widthPx: resolvedWidthPx,
          delaySec: cue.delayMs / 1000,
          durationSec: Math.max(0.46, cue.durationMs / 1000),
          rotateDeg: cue.rotateDeg ?? 0,
          flipX: cue.flipX,
          flipY: cue.flipY,
          spinDeg: cue.spinDeg,
          glowColorHex: cue.glowColor,
          sweepMode: isOrb
            ? 'orb'
            : isBeam
            ? 'linear'
            : cue.sweepMode ?? (isImpact ? 'radial' : 'arc-ccw'),
          sweepStartDeg: cue.sweepStartDeg,
          sweepSpanDeg: cue.sweepSpanDeg,
          sweepCxPct: cue.sweepCxPct,
          sweepCyPct: cue.sweepCyPct,
          sweepDirDeg: isBeam ? 90 : cue.sweepDirDeg,
          chargeFrac: cue.chargeFrac,
          arcWorldY: cue.arcWorldY,
        });
        continue;
      }

      const uid = spriteUidRef.current++;
      const startTimer = window.setTimeout(() => {
        setActiveSprites((prev) => [...prev, { ...cue, uid }]);
        const endTimer = window.setTimeout(() => {
          setActiveSprites((prev) => prev.filter((item) => item.uid !== uid));
        }, cue.durationMs + 60);
        timersRef.current.push(endTimer);
      }, cue.delayMs);
      timersRef.current.push(startTimer);
    }
  }, [skillType, tier, vfxKey, heroFrame, enemyFrame]);

  // Perseo delayed ice orb detonation
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || perseoDetonationKey <= 0 || perseoDetonationKey === lastDetonationRef.current) {
      return;
    }
    lastDetonationRef.current = perseoDetonationKey;
    const spawns = buildPerseoDetonationSpawns(enemyFrame);
    for (const s of spawns) {
      engine.spawn(s);
    }
  }, [perseoDetonationKey, enemyFrame]);

  // Persistent flat ring auras disabled to keep hero sprites clean
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (stealthInstanceIdRef.current >= 0) {
      engine.stopInstance(stealthInstanceIdRef.current);
      stealthInstanceIdRef.current = -1;
    }
    if (perseoShieldInstanceIdRef.current >= 0) {
      engine.stopInstance(perseoShieldInstanceIdRef.current);
      perseoShieldInstanceIdRef.current = -1;
    }
  }, [isEdacornStealthed, isPerseoIceShielded]);

  const cw = containerRef.current?.clientWidth || 420;
  const ch = containerRef.current?.clientHeight || 380;
  const arenaScale = Math.min(1.36, Math.max(0.90, ch / 340));

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible z-[45]"
    >

      {/* Layer 1: Unity JMO Cartoon FX Remaster WebGL2 Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          filter: 'saturate(1.04)',
        }}
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-[1]"
      />

      {/* Layer 2: Bespoke Comic Weapon/Projectile/Impact/Onomatopoeia Sprites (crisp over Unity smoke & trails!) */}
      <div className="absolute inset-0 pointer-events-none overflow-visible z-[2]">
        {activeSprites.map((sp) => {
          const leftPct = sp.fromX * 100;
          const topPct = sp.fromY * 100;
          const dxPx = ((sp.toX ?? sp.fromX) - sp.fromX) * cw;
          const dyPx = ((sp.toY ?? sp.fromY) - sp.fromY) * ch;
          const efH = (enemyFrame?.height ?? 0.46) * ch;
          const efW = (enemyFrame?.width ?? 0.2) * cw;
          const enemySilhouettePx = Math.max(efH * 0.94, efW * 1.28);
          const scaledWidthPx =
            sp.enemySizeRatio !== undefined
              ? Math.round(Math.min(cw * 0.72, Math.max(120, enemySilhouettePx * sp.enemySizeRatio)))
              : Math.round(sp.widthPx * arenaScale);
          const scaledArcPx = Math.round((sp.arcPx ?? 0) * arenaScale);
          const distPx = Math.max(48, Math.hypot(dxPx, dyPx));
          const filterParts: string[] = [];
          if (sp.hueRotateDeg) {
            filterParts.push(`hue-rotate(${sp.hueRotateDeg}deg)`);
          }
          if (sp.kind !== 'slash' && sp.kind !== 'ono' && sp.glowColor) {
            filterParts.push(`drop-shadow(0 0 2px ${sp.glowColor})`);
          }
          const filter = filterParts.length > 0 ? filterParts.join(' ') : 'none';

          if (sp.kind === 'beam') {
            const beamMask =
              'linear-gradient(90deg, transparent calc(var(--slash-tail) - 14%), #000 var(--slash-tail), #000 calc(var(--slash-head) - 14%), transparent var(--slash-head))';
            return (
              <AnimatedSpriteImg
                key={sp.uid}
                src={sp.src}
                frames={sp.frames}
                frameFps={sp.frameFps}
                loop={sp.loopFrames ?? false}
                style={
                  {
                    position: 'absolute',
                    left: `${leftPct.toFixed(2)}%`,
                    top: `${topPct.toFixed(2)}%`,
                    width: `${Math.round(distPx)}px`,
                    height: 'auto',
                    transformOrigin: 'left center',
                    '--rot': `${(sp.rotateDeg ?? 0).toFixed(1)}deg`,
                    '--sp-glow': filter,
                    maskImage: beamMask,
                    WebkitMaskImage: beamMask,
                    animation: `jmoSpriteBeamSweep ${sp.durationMs}ms linear forwards`,
                    mixBlendMode: sp.blend === 'screen' ? 'screen' : 'normal',
                  } as React.CSSProperties
                }
              />
            );
          }

          const isSlash = sp.kind === 'slash';
          const isImpact = sp.kind === 'impact';
          const sweepMode = sp.sweepMode ?? (isImpact ? 'radial' : 'arc-ccw');
          const sweepCx = sp.sweepCxPct ?? 50;
          const sweepCy = sp.sweepCyPct ?? 50;
          const sweepStart = sp.sweepStartDeg ?? 38;
          const sweepDir = sp.sweepDirDeg ?? 135;

          const progressiveMask =
            isImpact
              ? sweepMode === 'arc-ccw'
                ? `conic-gradient(from ${sweepStart}deg at ${sweepCx}% ${sweepCy}%, transparent max(0%, calc(100% - var(--slash-head))), #000 max(8%, calc(116% - var(--slash-head))), #000 min(94%, calc(100% - var(--slash-tail))), transparent min(100%, calc(116% - var(--slash-tail))))`
                : sweepMode === 'arc-cw'
                ? `conic-gradient(from ${sweepStart}deg at ${sweepCx}% ${sweepCy}%, transparent max(0%, calc(var(--slash-tail) - 16%)), #000 max(8%, var(--slash-tail)), #000 min(92%, calc(var(--slash-head) - 16%)), transparent min(100%, var(--slash-head)))`
                : sweepMode === 'linear'
                ? `linear-gradient(${sweepDir}deg, transparent calc(var(--slash-tail) - 16%), #000 var(--slash-tail), #000 calc(var(--slash-head) - 16%), transparent var(--slash-head))`
                : `radial-gradient(circle at ${sweepCx}% ${sweepCy}%, transparent calc(var(--slash-tail) - 16%), #000 var(--slash-tail), #000 calc(var(--slash-head) - 16%), transparent var(--slash-head))`
              : undefined;

          const swingFrom =
            sweepMode === 'arc-ccw' ? '10deg' : sweepMode === 'arc-cw' ? '-10deg' : '-4deg';
          const swingMid =
            sweepMode === 'arc-ccw' ? '-2deg' : sweepMode === 'arc-cw' ? '2deg' : '0deg';
          const swingTo =
            sweepMode === 'arc-ccw' ? '-10deg' : sweepMode === 'arc-cw' ? '10deg' : '4deg';

          const animName =
            sp.kind === 'projectile'
              ? 'jmoSpriteFly'
              : sp.kind === 'drop'
              ? 'jmoSpriteDrop'
              : sp.kind === 'ono'
              ? 'jmoSpriteOno'
              : isSlash
              ? 'jmoSpriteSlash'
              : 'jmoSpriteImpact';

          const animTiming =
            isSlash || isImpact ? 'linear' : 'cubic-bezier(0.2, 0.9, 0.3, 1)';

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
            '--sp-glow': filter,
            '--swing-from': swingFrom,
            '--swing-mid': swingMid,
            '--swing-to': swingTo,
            animation: `${animName} ${sp.durationMs}ms ${animTiming} forwards`,
            mixBlendMode: sp.blend === 'screen' ? 'screen' : 'normal',
          };
          if (progressiveMask) {
            spriteStyle.maskImage = progressiveMask;
            spriteStyle.WebkitMaskImage = progressiveMask;
          } else {
            spriteStyle.filter = filter;
          }

          return (
            <AnimatedSpriteImg
              key={sp.uid}
              src={sp.src}
              frames={sp.frames}
              frameFps={sp.frameFps}
              loop={sp.loopFrames ?? sp.kind === 'projectile'}
              style={spriteStyle}
            />
          );
        })}
      </div>
    </div>
  );
};
