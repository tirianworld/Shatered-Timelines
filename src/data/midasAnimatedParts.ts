export interface MidasAnimatedPartSpec {
  url: string;
  zClass: string;
  animClass: string;
  transformOrigin: string;
}

export interface MidasAnimatedSpriteConfig {
  bodyUrl: string;
  parts: MidasAnimatedPartSpec[];
}

// Disabled sliced midas_parts layers: the cutout polygons tore Midas's face, torso, arms, and wings
// apart during CSS animations. All 3 phases now render their intact full-body combat sprites directly.
export const MIDAS_ANIMATED_PARTS: Record<string, MidasAnimatedSpriteConfig> = {};
