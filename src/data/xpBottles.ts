/**
 * Botellas de experiencia que reparten las misiones de la Granja de XP.
 *
 * No son objetos decorativos: se guardan en la estantería con `effectType: 'xp'`
 * y al usarlas reparten su experiencia entre todo el equipo. Cuanto más avanza
 * la historia, mejor es la botella que cae.
 */
export interface XpBottle {
  id: string;
  name: string;
  icon: string;
  xp: number;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  priceGold: number;
  description: string;
}

export const XP_BOTTLES: XpBottle[] = [
  {
    id: 'botella_xp_1',
    name: 'Botella de Experiencia I',
    icon: '/assets/items/botella_experiencia_lvl_1.webp',
    xp: 250,
    rarity: 'R',
    priceGold: 300,
    description: 'Botella pequeña de cristal con un destello verdoso. Otorga 250 puntos de experiencia a todo el equipo.',
  },
  {
    id: 'botella_xp_2',
    name: 'Botella de Experiencia II',
    icon: '/assets/items/botella_experiencia_lvl_2.webp',
    xp: 600,
    rarity: 'R',
    priceGold: 700,
    description: 'El líquido brilla más que la primera vez. Otorga 600 puntos de experiencia a todo el equipo.',
  },
  {
    id: 'botella_xp_3',
    name: 'Botella de Experiencia III',
    icon: '/assets/items/botella_experiencia_lvl_3.webp',
    xp: 1200,
    rarity: 'SR',
    priceGold: 1500,
    description: 'Botella de sabiduría pura que pesa en la mano. Otorga 1.200 puntos de experiencia a todo el equipo.',
  },
  {
    id: 'botella_xp_4',
    name: 'Botella de Experiencia IV',
    icon: '/assets/items/botella_experiencia_lvl_4.webp',
    xp: 3000,
    rarity: 'SSR',
    priceGold: 3800,
    description: 'El cristal está caliente y la luz no deja de moverse. Otorga 3.000 puntos de experiencia a todo el equipo.',
  },
  {
    id: 'botella_xp_5',
    name: 'Botella de Experiencia V',
    icon: '/assets/items/botella_experiencia_lvl_5.webp',
    xp: 8000,
    rarity: 'SSR',
    priceGold: 9000,
    description: 'Una botella que zumba como un enjambre de abejas de luz. Otorga 8.000 puntos de experiencia a todo el equipo.',
  },
];

/** Escalón base según el capítulo de la historia: del I al V sin saltos. */
export const xpBottleTierForChapter = (chapter: number): number =>
  Math.min(XP_BOTTLES.length - 1, Math.max(0, Math.round(chapter) - 1));

/**
 * Botella de una oleada concreta: el capítulo de la historia fija el mínimo y
 * cada oleada ganada sube un escalón, hasta la botella V.
 */
export const xpBottleForWave = (chapter: number, wave: number): XpBottle => {
  const tier = Math.min(
    XP_BOTTLES.length - 1,
    xpBottleTierForChapter(chapter) + Math.max(0, Math.round(wave) - 1)
  );
  return XP_BOTTLES[tier];
};
