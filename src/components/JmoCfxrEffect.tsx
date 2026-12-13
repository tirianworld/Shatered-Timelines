import React, { useEffect, useRef } from 'react';
import { JmoCfxrWebGL2Engine, preloadJmoCfxrBundle } from '../vfx/JmoCfxrWebGL2Engine';
import type { JmoSpawnOptions } from '../vfx/jmoCfxrTypes';

export interface JmoCfxrEffectProps extends Omit<JmoSpawnOptions, 'x' | 'y'> {
  /** Normalized X center inside container (default 0.5) */
  x?: number;
  /** Normalized Y center inside container (default 0.5) */
  y?: number;
  /** Increment to replay the Unity prefab */
  playKey?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Standalone React component that plays any converted Unity JMO Cartoon FX Remaster
 * prefab inside its container with 100% WebGL2 shader + HDR Kino Bloom fidelity.
 */
export const JmoCfxrEffect: React.FC<JmoCfxrEffectProps> = ({
  prefabId,
  x = 0.5,
  y = 0.5,
  z = 0,
  scale = 1,
  scaleXYZ,
  eulerDeg,
  flipX,
  speed = 1,
  tint,
  travelTo,
  stopEmissionAfterSec,
  maxLifeSec,
  delaySec,
  playKey = 0,
  className = '',
  style,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<JmoCfxrWebGL2Engine | null>(null);

  useEffect(() => {
    preloadJmoCfxrBundle();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new JmoCfxrWebGL2Engine(canvas);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !prefabId) return;
    engine.clearAll();
    engine.spawn({
      prefabId,
      x,
      y,
      z,
      scale,
      scaleXYZ,
      eulerDeg,
      flipX,
      speed,
      tint,
      travelTo,
      stopEmissionAfterSec,
      maxLifeSec,
      delaySec,
    });
  }, [
    prefabId,
    x,
    y,
    z,
    scale,
    flipX,
    speed,
    stopEmissionAfterSec,
    maxLifeSec,
    delaySec,
    playKey,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ width: '100%', height: '100%', ...style }}
    />
  );
};
