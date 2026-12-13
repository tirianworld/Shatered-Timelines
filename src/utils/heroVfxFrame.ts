// Marco del héroe activo, normalizado (0..1) respecto al área de combate,
// junto con el multiplicador de escala que aplican los jefes gigantes (Midas Fase 2,
// Araña Acorazada, Ignivrax, Ten Piedad, Mímico) para que los efectos de ataque y
// habilidades del héroe se escalen igual que el propio héroe y nazcan en su cuerpo real.
export interface HeroVfxFrame {
  /** Centro horizontal normalizado del héroe en el área de combate (0..1). */
  x: number;
  /** Centro vertical normalizado del héroe en el área de combate (0..1). */
  y: number;
  /** Centro horizontal de los pies del héroe en % respecto al área de combate (0..100). */
  feetXPct: number;
  /** Posición inferior del héroe (pies) en % desde abajo del área de combate. */
  bottomPct: number;
  /** Posición izquierda del wrapper del héroe en % desde la izquierda del área de combate. */
  leftPct: number;
  /** Factor de escala del héroe por tamaño de jefe (1 normal, 0.75 Ten Piedad/Mímico, 0.5 Araña/Ignivrax, 0.30 Midas P2). */
  scaleMul: number;
  /** Caja real normalizada del <img> del sprite del héroe (0..1) para anclar cada ataque al punto exacto de su arte (mano, boca, farol, cañón…). */
  imgLeft?: number;
  imgTop?: number;
  imgWidth?: number;
  imgHeight?: number;
}

export const DEFAULT_HERO_FRAME: HeroVfxFrame = {
  x: 0.25,
  y: 0.62,
  feetXPct: 24.8,
  bottomPct: 5,
  leftPct: 6.5,
  scaleMul: 1,
  imgLeft: 0.13,
  imgTop: 0.34,
  imgWidth: 0.24,
  imgHeight: 0.54,
};

/**
 * Traduce el marco normalizado del héroe a coordenadas en píxeles del lienzo del efecto
 * y devuelve su escala efectiva respecto a un combate estándar.
 */
export const resolveHeroVfxFrame = (
  frame: HeroVfxFrame | null | undefined,
  width: number,
  height: number,
  fallbackXRatio = 0.25,
  fallbackYRatio = 0.62
) => {
  const f = frame ?? DEFAULT_HERO_FRAME;
  const isScaled = f.scaleMul < 0.99;
  return {
    heroX: isScaled ? width * f.x : width * fallbackXRatio,
    heroY: isScaled ? height * f.y : height * fallbackYRatio,
    heroScale: f.scaleMul,
    feetXPct: f.feetXPct,
    heroBottomPct: f.bottomPct,
    heroLeftPct: f.leftPct,
    isHeroScaled: isScaled,
  };
};

/**
 * Estilo CSS para auras/escudos pegados al héroe (centrados en sus pies) cuando su escala < 1.
 */
export const getHeroAuraScaleStyle = (
  frame: HeroVfxFrame | null | undefined,
  baseWidthPx: number,
  bottomOffsetPct = -1
): React.CSSProperties | undefined => {
  if (!frame || frame.scaleMul >= 0.99) return undefined;
  return {
    left: `calc(${frame.feetXPct.toFixed(2)}% - ${Math.round(baseWidthPx / 2)}px)`,
    right: 'auto',
    bottom: `${(frame.bottomPct + bottomOffsetPct * frame.scaleMul).toFixed(2)}%`,
    transform: `scale(${frame.scaleMul})`,
    transformOrigin: 'bottom center',
  };
};

/**
 * Estilo CSS para proyectiles/haces que salen de la mano del héroe hacia el enemigo.
 */
export const getHeroProjectileScaleStyle = (
  frame: HeroVfxFrame | null | undefined,
  baseStartBottomPct: number,
  baseLeftPct = 21
): React.CSSProperties | undefined => {
  if (!frame || frame.scaleMul >= 0.99) return undefined;
  const handBottomPct = frame.bottomPct + Math.max(4, (baseStartBottomPct - 5) * frame.scaleMul);
  const handLeftPct = Math.max(4, frame.feetXPct + (baseLeftPct - 24.8) * frame.scaleMul);
  return {
    left: `${handLeftPct.toFixed(2)}%`,
    bottom: `${handBottomPct.toFixed(2)}%`,
    transform: `scale(${frame.scaleMul})`,
    transformOrigin: 'left center',
  };
};

/**
 * Escala un efecto de impacto sobre el enemigo para mantener la proporción con el héroe.
 */
export const getHeroScaledImpactStyle = (
  frame: HeroVfxFrame | null | undefined,
  extraTransform = ''
): React.CSSProperties | undefined => {
  if (!frame || frame.scaleMul >= 0.99) return undefined;
  return {
    transform: `${extraTransform ? `${extraTransform} ` : ''}scale(${frame.scaleMul})`,
    transformOrigin: 'center center',
  };
};
