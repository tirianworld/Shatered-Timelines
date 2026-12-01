import React, { useEffect, useRef, useState } from 'react';
import type { EnemyVfxFrame } from '../utils/enemyVfxFrame';
import type { HeroVfxFrame } from '../utils/heroVfxFrame';
import { DEFAULT_HERO_FRAME } from '../utils/heroVfxFrame';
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

/**
 * Hybrid AAA Combat VFX Overlay:
 * 1) Full-stage WebGL2 Unity JMO Cartoon FX Remaster Engine + HDR Kino Bloom (real Unity prefabs & HSV recoloring)
 * 2) Synchronized bespoke comic weapon/projectile/onomatopoeia sprite layer (Kairon's bullets, Mongraal's shells,
 *    spears, arrows, blades, firebolts, ice shards, comic popups) flying cleanly Left -> Right!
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

  // Initialize single shared WebGL2 Unity CFXR Engine on mount & prewarm prefabs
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

    // Route melee weapon trails, thrusts, animated orbs & radial impacts directly to the WebGL2 HDR GPU Shader
    // (real end-to-end progressive sweep + FBM DoubleDissolve + UV flow + chromatic fringe + Kino Bloom!),
    // while keeping flying projectiles, drops & comic onomatopoeia crisp on the DOM layer.
    for (const cue of sprites) {
      if (cue.kind === 'slash' || cue.kind === 'beam' || cue.kind === 'impact' || cue.kind === 'orb') {
        const isBeam = cue.kind === 'beam';
        const isImpact = cue.kind === 'impact';
        const isOrb = cue.kind === 'orb';
        engine.spawnWeaponTrail({
          src: cue.src,
          frames: cue.frames,
          frameFps: cue.frameFps,
          x: cue.fromX,
          y: cue.fromY,
          toX: cue.toX,
          toY: cue.toY,
          anchorLeft: isBeam,
          widthPx: cue.widthPx,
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

  // Edacorn persistent stealth aura
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isEdacornStealthed) {
      if (stealthInstanceIdRef.current < 0) {
        const hf = heroFrame ?? DEFAULT_HERO_FRAME;
        stealthInstanceIdRef.current = engine.spawn({
          prefabId: 'magic_aura_b_runic',
          x: hf.feetXPct / 100,
          y: Math.min(0.86, hf.y + 0.16 * (hf.scaleMul ?? 1)),
          scale: 0.62 * (hf.scaleMul ?? 1),
          eulerDeg: [38, 0, 0],
          hueShiftDeg: 85,
        });
      }
    } else if (stealthInstanceIdRef.current >= 0) {
      engine.stopInstance(stealthInstanceIdRef.current);
      stealthInstanceIdRef.current = -1;
    }
  }, [isEdacornStealthed, heroFrame]);

  // Perseo persistent Unity CFXR3 Ice Shield (Escudo de Hielo sin primitiva)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPerseoIceShielded) {
      if (perseoShieldInstanceIdRef.current < 0) {
        const hf = heroFrame ?? DEFAULT_HERO_FRAME;
        const hScale = hf.scaleMul ?? 1;
        perseoShieldInstanceIdRef.current = engine.spawn({
          prefabId: 'ice_shield',
          x: hf.feetXPct / 100,
          y: Math.min(0.84, hf.y + 0.13 * hScale),
          scale: 0.72 * hScale,
          eulerDeg: [24, 0, 0],
          prewarmSec: 1.4,
        });
      }
    } else if (perseoShieldInstanceIdRef.current >= 0) {
      engine.stopInstance(perseoShieldInstanceIdRef.current);
      perseoShieldInstanceIdRef.current = -1;
    }
  }, [isPerseoIceShielded, heroFrame]);

  const cw = containerRef.current?.clientWidth || 420;
  const ch = containerRef.current?.clientHeight || 380;
  const arenaScale = Math.min(1.32, Math.max(0.72, ch / 380));

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-visible z-[45]"
    >
      <style>{`
        @property --slash-head {
          syntax: '<percentage>';
          inherits: false;
          initial-value: 0%;
        }
        @property --slash-tail {
          syntax: '<percentage>';
          inherits: false;
          initial-value: -22%;
        }
        @keyframes jmoSpriteFly {
          0% {
            transform: translate(-50%, -50%) translate3d(0px, 0px, 0px) rotate(var(--rot)) scaleX(var(--fx)) scale(0.78);
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          50% {
            transform: translate(-50%, -50%) translate3d(calc(var(--dx) * 0.5), calc(var(--dy) * 0.5 + var(--arc)), 0px) rotate(calc(var(--rot) + var(--spin) * 0.5)) scaleX(var(--fx)) scale(1.06);
            opacity: 1;
          }
          92% {
            transform: translate(-50%, -50%) translate3d(var(--dx), var(--dy), 0px) rotate(calc(var(--rot) + var(--spin))) scaleX(var(--fx)) scale(1.04);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) translate3d(var(--dx), var(--dy), 0px) rotate(calc(var(--rot) + var(--spin))) scaleX(var(--fx)) scale(1.25);
            opacity: 0;
          }
        }
        @keyframes jmoSpriteBeamSweep {
          0% {
            --slash-head: 0%;
            --slash-tail: -22%;
            transform: translate(0, -50%) rotate(var(--rot)) scaleY(0.92);
            filter: brightness(1.35) var(--sp-glow);
          }
          34% {
            --slash-head: 114%;
            --slash-tail: -10%;
            transform: translate(0, -50%) rotate(var(--rot)) scaleY(1.06);
            filter: brightness(1.16) var(--sp-glow);
          }
          52% {
            --slash-head: 122%;
            --slash-tail: 12%;
            transform: translate(0, -50%) rotate(var(--rot)) scaleY(1.0);
            filter: brightness(1.04) var(--sp-glow);
          }
          100% {
            --slash-head: 134%;
            --slash-tail: 118%;
            transform: translate(0, -50%) rotate(var(--rot)) scaleY(0.88);
            filter: brightness(0.92) var(--sp-glow);
          }
        }
        @keyframes jmoSpriteSlash {
          0% {
            --slash-head: 0%;
            --slash-tail: -22%;
            transform: translate(-50%, -50%) rotate(calc(var(--rot) + var(--swing-from))) scaleX(var(--fx)) scale(0.92);
            filter: brightness(1.38) var(--sp-glow);
            animation-timing-function: cubic-bezier(0.2, 0.85, 0.3, 1);
          }
          34% {
            --slash-head: 114%;
            --slash-tail: -10%;
            transform: translate(-50%, -50%) rotate(calc(var(--rot) + var(--swing-mid))) scaleX(var(--fx)) scale(1.04);
            filter: brightness(1.18) var(--sp-glow);
            animation-timing-function: linear;
          }
          50% {
            --slash-head: 122%;
            --slash-tail: 12%;
            transform: translate(-50%, -50%) rotate(calc(var(--rot) + var(--swing-mid))) scaleX(var(--fx)) scale(1.06);
            filter: brightness(1.04) var(--sp-glow);
            animation-timing-function: cubic-bezier(0.35, 0, 0.2, 1);
          }
          100% {
            --slash-head: 134%;
            --slash-tail: 118%;
            transform: translate(-50%, -50%) rotate(calc(var(--rot) + var(--swing-to))) scaleX(var(--fx)) scale(1.09);
            filter: brightness(0.92) var(--sp-glow);
          }
        }
        @keyframes jmoSpriteImpact {
          0% {
            --slash-head: 0%;
            --slash-tail: -22%;
            transform: translate(-50%, -50%) rotate(var(--rot)) scaleX(var(--fx)) scale(0.86);
            filter: brightness(1.3) var(--sp-glow);
          }
          32% {
            --slash-head: 114%;
            --slash-tail: -10%;
            transform: translate(-50%, -50%) rotate(var(--rot)) scaleX(var(--fx)) scale(1.08);
            filter: brightness(1.12) var(--sp-glow);
          }
          54% {
            --slash-head: 122%;
            --slash-tail: 10%;
            transform: translate(-50%, -50%) rotate(var(--rot)) scaleX(var(--fx)) scale(1.04);
            filter: brightness(1.0) var(--sp-glow);
          }
          100% {
            --slash-head: 134%;
            --slash-tail: 118%;
            transform: translate(-50%, -50%) rotate(var(--rot)) scaleX(var(--fx)) scale(1.16);
            filter: brightness(0.9) var(--sp-glow);
          }
        }
        @keyframes jmoSpriteDrop {
          0% {
            transform: translate(-50%, -50%) translate3d(0px, 0px, 0px) scale(0.85);
            opacity: 0;
          }
          16% {
            opacity: 1;
          }
          48% {
            transform: translate(-50%, -50%) translate3d(var(--dx), var(--dy), 0px) scale(1.08);
            opacity: 1;
          }
          82% {
            transform: translate(-50%, -50%) translate3d(var(--dx), var(--dy), 0px) scale(1.02);
            opacity: 0.92;
          }
          100% {
            transform: translate(-50%, -50%) translate3d(var(--dx), var(--dy), 0px) scale(1.18);
            opacity: 0;
          }
        }
        @keyframes jmoSpriteOno {
          0% {
            transform: translate(-50%, -50%) rotate(var(--rot)) scale(0.34);
            opacity: 0;
          }
          22% {
            transform: translate(-50%, -50%) rotate(var(--rot)) scale(1.16);
            opacity: 1;
          }
          74% {
            transform: translate(-50%, -50%) rotate(var(--rot)) scale(1.03) translateY(-5px);
            opacity: 0.98;
          }
          100% {
            transform: translate(-50%, -50%) rotate(var(--rot)) scale(1.10) translateY(-14px);
            opacity: 0;
          }
        }
      `}</style>

      {/* Layer 1: 100%-Faithful Unity JMO Cartoon FX Remaster WebGL2 HDR + Kino Bloom Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none select-none z-[1]"
      />

      {/* Layer 2: Bespoke Comic Weapon/Projectile/Impact/Onomatopoeia Sprites (crisp over Unity smoke & trails!) */}
      <div className="absolute inset-0 pointer-events-none overflow-visible z-[2]">
        {activeSprites.map((sp) => {
          const leftPct = sp.fromX * 100;
          const topPct = sp.fromY * 100;
          const dxPx = ((sp.toX ?? sp.fromX) - sp.fromX) * cw;
          const dyPx = ((sp.toY ?? sp.fromY) - sp.fromY) * ch;
          const scaledWidthPx = Math.round(sp.widthPx * arenaScale);
          const scaledArcPx = Math.round((sp.arcPx ?? 0) * arenaScale);
          const distPx = Math.max(48, Math.hypot(dxPx, dyPx));
          const filter = sp.glowColor
            ? `drop-shadow(0 0 7px ${sp.glowColor})`
            : 'drop-shadow(0 2px 6px rgba(0,0,0,0.45))';

          if (sp.kind === 'beam') {
            const beamMask =
              'linear-gradient(90deg, transparent calc(var(--slash-tail) - 14%), #000 var(--slash-tail), #000 calc(var(--slash-head) - 14%), transparent var(--slash-head))';
            return (
              <img
                key={sp.uid}
                src={sp.src}
                alt=""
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
            isSlash || isImpact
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
