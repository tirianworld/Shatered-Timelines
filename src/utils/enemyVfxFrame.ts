import type React from 'react';
import { useEffect, useState } from 'react';

// Marco del enemigo activo, normalizado (0..1) respecto al área de combate.
// Permite que los efectos de ataque del héroe apunten al cuerpo o a la cabeza del enemigo
// real, sea cual sea su sprite, su tamaño o su posición.
export interface EnemyVfxFrame {
  /** Centro horizontal del cuerpo. */
  x: number;
  /** Punto de impacto: mitad entre la cabeza y los pies. */
  y: number;
  headX: number;
  headY: number;
  /** Alto y ancho del sprite respecto al área de combate. */
  height: number;
  width: number;
  /** Esquina superior izquierda real del sprite respecto al área de combate. */
  left?: number;
  top?: number;
  /** Punta del arma dentro del sprite (0..1), medida sobre su canal alfa. */
  tipFx?: number;
  tipFy?: number;
  /** Segunda punta / segunda mano (p. ej. ambas garras alzadas de Ignivrax) dentro del sprite (0..1). */
  tip2Fx?: number;
  tip2Fy?: number;
  /** Posición exacta de la boca (p. ej. aliento del Gorgon o Ignivrax) respecto al área de combate. */
  mouthX?: number;
  mouthY?: number;
}

// Valores de referencia: el enemigo "estándar" (un guardia de Icespear) para el que estaban
// calibrados los efectos. Su alto real medido ronda el 46% del área de combate, así que ese
// valor deja el factor de escala en 1 para los enemigos normales.
export const DEFAULT_ENEMY_FRAME: EnemyVfxFrame = {
  x: 0.772,
  y: 0.62,
  headX: 0.768,
  headY: 0.46,
  height: 0.46,
  width: 0.2,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Traduce el marco normalizado a píxeles del lienzo del efecto y calcula el factor de escala
 * del enemigo respecto al de referencia (para agrandar o encoger los efectos con él).
 */
export const resolveEnemyVfxFrame = (
  frame: EnemyVfxFrame | null | undefined,
  width: number,
  height: number
) => {
  const f = frame ?? DEFAULT_ENEMY_FRAME;
  return {
    enemyX: width * f.x,
    enemyY: height * f.y,
    headX: width * f.headX,
    headY: height * f.headY,
    enemyScale: clamp(f.height / DEFAULT_ENEMY_FRAME.height, 0.55, 2.1),
  };
};

/**
 * Calcula el desplazamiento en porcentaje (right / bottom) respecto al enemigo estándar
 * para centrar impactos, tajos y onomatopeyas sobre el enemigo real en pantalla.
 */
export const getEnemyDomShift = (
  frame: EnemyVfxFrame | null | undefined,
  anchor: 'body' | 'head' = 'body'
) => {
  const f = frame ?? DEFAULT_ENEMY_FRAME;
  if (anchor === 'head') {
    return {
      deltaRightPct: (f.headX - DEFAULT_ENEMY_FRAME.headX) * 100,
      deltaBottomPct: (DEFAULT_ENEMY_FRAME.headY - f.headY) * 100,
    };
  }
  return {
    deltaRightPct: (f.x - DEFAULT_ENEMY_FRAME.x) * 100,
    deltaBottomPct: (DEFAULT_ENEMY_FRAME.y - f.y) * 100,
  };
};

/**
 * Devuelve { right, bottom } en porcentaje desplazados desde un valor calibrado para
 * DEFAULT_ENEMY_FRAME hacia la posición real del enemigo activo (con límites seguros).
 */
export const getEnemyDomPositionStyle = (
  frame: EnemyVfxFrame | null | undefined,
  baseRightPct: number,
  baseBottomPct: number,
  anchor: 'body' | 'head' = 'body'
): Pick<React.CSSProperties, 'right' | 'bottom'> => {
  const { deltaRightPct, deltaBottomPct } = getEnemyDomShift(frame, anchor);
  const shiftedRight = clamp(baseRightPct - deltaRightPct, -8, 86);
  const maxBottom = anchor === 'head' ? 80 : 72;
  const minBottom = anchor === 'head' ? 12 : -4;
  const shiftedBottom = clamp(baseBottomPct + deltaBottomPct, minBottom, maxBottom);
  return {
    right: `${shiftedRight.toFixed(2)}%`,
    bottom: `${shiftedBottom.toFixed(2)}%`,
  };
};

/**
 * Calcula el vector exacto en píxeles desde un punto de origen (en % izquierda/abajo)
 * hasta el centro o cabeza del enemigo activo, para trayectorias de proyectiles y haces.
 */
export const getHeroToEnemyVectorPx = (
  startLeftPct: number,
  startBottomPct: number,
  frame: EnemyVfxFrame | null | undefined,
  containerW: number,
  containerH: number,
  options?: {
    elemWidthPx?: number;
    elemHeightPx?: number;
    anchorOrigin?: 'center' | 'left-center';
    targetAnchor?: 'body' | 'head';
    arcYPx?: number;
    overshootMult?: number;
  }
) => {
  const f = frame ?? DEFAULT_ENEMY_FRAME;
  const w = containerW || 407;
  const h = containerH || 380;
  const elemW = options?.elemWidthPx ?? 0;
  const elemH = options?.elemHeightPx ?? 0;
  const anchorOrigin = options?.anchorOrigin ?? 'center';
  const targetAnchor = options?.targetAnchor ?? 'body';
  const arcYPx = options?.arcYPx ?? 0;
  const overshootMult = options?.overshootMult ?? 1;

  const startX = (startLeftPct / 100) * w + (anchorOrigin === 'left-center' ? 0 : elemW / 2);
  const startY = h - (startBottomPct / 100) * h - elemH / 2;

  const targetX = w * (targetAnchor === 'head' ? f.headX : f.x);
  const targetY = h * (targetAnchor === 'head' ? f.headY : f.y) + arcYPx;

  const rawDx = targetX - startX;
  const rawDy = targetY - startY;

  return {
    dx: rawDx,
    dy: rawDy,
    flyX: rawDx * overshootMult,
    flyY: rawDy * overshootMult,
    distancePx: Math.hypot(rawDx, rawDy),
    angleDeg: (Math.atan2(rawDy, rawDx) * 180) / Math.PI,
  };
};

/**
 * Mide de forma reactiva el ancho/alto del contenedor del overlay VFX para calcular
 * vectores en píxeles exactos hacia enemyFrame.
 */
export const useVfxContainerSize = (
  containerRef: React.RefObject<HTMLDivElement | null>,
  triggerKey?: string | number | boolean | null
) => {
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 407, h: 380 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth || 407;
      const h = el.clientHeight || 380;
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [containerRef, triggerKey]);

  return size;
};

