/**
 * Normalización de orientación horizontal de sprites de combate.
 *
 * Convención general en combate:
 *  - Los héroes están a la izquierda y deben mirar hacia la DERECHA (`'right'`), hacia el enemigo.
 *  - Los enemigos están a la derecha y deben mirar hacia la IZQUIERDA (`'left'`), hacia el héroe.
 *  - Si en un combate concreto los bandos estuvieran invertidos (p. ej. el rival en PvP del Foso),
 *    basta pasar `targetFacing: 'left'` o `'right'` y la función calcula si hace falta espejar el arte.
 *
 * Todas las entradas de estos sets se han verificado visualmente sprite por sprite y pose por pose.
 */

export type CombatFacing = 'left' | 'right';

/**
 * Sprites de héroes cuyo arte original mira hacia la IZQUIERDA (`←`).
 * Para mirar a la derecha (`→`) necesitan espejo horizontal (`scaleX(-1)`).
 * Si un combate concreto los sitúa en el lado derecho mirando a la izquierda, NO se espejan.
 */
export const HERO_SPRITES_NATURALLY_LEFT = new Set<string>([
  // Arlem (base + skins Monje y Orco: todas sus poses miran a la izquierda)
  '/assets/combat/arlem_idle.webp',
  '/assets/combat/arlem_idle_blink.webp',
  '/assets/combat/arlem_attack.webp',
  '/assets/combat/arlem_hurt.webp',
  '/assets/combat/arlem_cast_balada.webp',
  '/assets/combat/arlem_cast_estocada.webp',
  '/assets/combat/arlem_cast_inspiracion.webp',
  '/assets/combat/arlem_monje_idle.webp',
  '/assets/combat/arlem_monje_idle_blink.webp',
  '/assets/combat/arlem_monje_attack.webp',
  '/assets/combat/arlem_monje_hurt.webp',
  '/assets/combat/arlem_monje_cast_balada.webp',
  '/assets/combat/arlem_monje_cast_estocada.webp',
  '/assets/combat/arlem_monje_cast_inspiracion.webp',
  '/assets/combat/arlem_orco_idle.webp',
  '/assets/combat/arlem_orco_idle_blink.webp',
  '/assets/combat/arlem_orco_attack.webp',
  '/assets/combat/arlem_orco_hurt.webp',
  '/assets/combat/arlem_orco_cast_balada.webp',
  '/assets/combat/arlem_orco_cast_estocada.webp',
  '/assets/combat/arlem_orco_cast_inspiracion.webp',
  '/assets/combat/arlem_dragon_idle.webp',
  '/assets/combat/arlem_dragon_hurt.webp',
  // Poses individuales de otros héroes cuyo arte original mira a la izquierda
  '/assets/combat/chispo_attack.webp',
  '/assets/combat/lymeir_idle.webp',
  '/assets/combat/lymeir_idle_blink.webp',
  '/assets/combat/lymeir_attack.webp',
  '/assets/combat/midas_nina_attack.webp',
  '/assets/combat/prometeo_idle.webp',
  '/assets/combat/prometeo_idle_blink.webp',
  '/assets/combat/raxxar_hurt.webp',
  '/assets/combat/roxanne_cast.webp',
  '/assets/combat/smurph_hurt.webp',
  '/assets/combat/stariax_attack.webp',
]);

/**
 * Sprites de enemigos cuyo arte original mira hacia la DERECHA (`→`).
 * Para mirar a la izquierda (`←`, hacia el héroe) necesitan espejo horizontal (`scaleX(-1)`).
 * Si un combate concreto los situara en el lado izquierdo mirando a la derecha, NO se espejan.
 */
export const ENEMY_SPRITES_NATURALLY_RIGHT = new Set<string>([
  // Arañas jefes (salto hacia telaraña y hurt de la Viuda Enjoyada)
  '/assets/combat/arana_acorazada_salto_telarana.webp',
  '/assets/combat/arana_joya_boss_hurt.webp',
  // Bandidos
  '/assets/combat/bandido_daga_attack.webp',
  '/assets/combat/bandido_daga_clean.webp',
  '/assets/combat/bandido_daga_hurt.webp',
  '/assets/combat/bandido_lider_attack.webp',
  '/assets/combat/bandido_lider_clean.webp',
  '/assets/combat/bandido_tirador_clean.webp',
  '/assets/combat/bandido_tirador_hurt.webp',
  // Bugbear criado (pose de ataque con la bandeja hacia la derecha)
  '/assets/combat/bugbear_criado_attack.webp',
  // Durnik (ataque y daño miran a la derecha; idle ya mira a la izquierda)
  '/assets/combat/durnik_attack.webp',
  '/assets/combat/durnik_hurt.webp',
  // Goblins
  '/assets/combat/goblin_chaman_clean.webp',
  '/assets/combat/goblin_daga_attack.webp',
  '/assets/combat/goblin_daga_clean.webp',
  '/assets/combat/goblin_garrote_clean.webp',
  '/assets/combat/goblin_honda_attack.webp',
  // Gólems (poses concretas de ataque hacia la derecha)
  '/assets/combat/golem_egipcio_coloso_attack.webp',
  '/assets/combat/golem_vikingo_jarl_attack.webp',
  // Gorgón (hurt mira a la derecha)
  '/assets/combat/gorgon_hurt.webp',
  // Guardia negro ballestero
  '/assets/combat/guarda_negro_ballesta_attack.webp',
  '/assets/combat/guarda_negro_ballesta_clean.webp',
  // Hobgoblins (todas las fases) y Hoggoblins
  '/assets/combat/hobgoblin_fase1_idle.webp',
  '/assets/combat/hobgoblin_fase1_attack.webp',
  '/assets/combat/hobgoblin_fase1_hurt.webp',
  '/assets/combat/hobgoblin_fase2_idle.webp',
  '/assets/combat/hobgoblin_fase2_attack.webp',
  '/assets/combat/hobgoblin_fase2_hurt.webp',
  '/assets/combat/hobgoblin_fase3_idle.webp',
  '/assets/combat/hobgoblin_fase3_attack.webp',
  '/assets/combat/hobgoblin_fase3_hurt.webp',
  '/assets/combat/hoggoblin_ballesta_attack.webp',
  '/assets/combat/hoggoblin_daga_attack.webp',
  '/assets/combat/hoggoblin_daga_clean.webp',
  // Kobold escudo rojo (idle mira a la derecha; attack y hurt miran a la izquierda)
  '/assets/combat/kobold_escudo_rojo_idle.webp',
  // No-muerto (ataque, daño e idle miran a la derecha)
  '/assets/combat/no_muerto_idle.webp',
  '/assets/combat/no_muerto_attack.webp',
  '/assets/combat/no_muerto_hurt.webp',
  // Orcos
  '/assets/combat/orco_caudillo_clean.webp',
  '/assets/combat/orco_caudillo_hurt.webp',
  '/assets/combat/orco_hacha_clean.webp',
  '/assets/combat/orco_hacha_hurt.webp',
  '/assets/combat/orco_lanza_clean.webp',
]);

/** Quita query strings o hash para comparar rutas de sprites de forma estable. */
const normalizeSpriteUrl = (url: string): string => {
  if (!url) return '';
  const q = url.indexOf('?');
  const h = url.indexOf('#');
  const cut = q === -1 ? h : h === -1 ? q : Math.min(q, h);
  return cut === -1 ? url : url.slice(0, cut);
};

/** Orientación natural del arte de un héroe (por defecto miran a la derecha). */
export const getHeroSpriteNaturalFacing = (url: string): CombatFacing => {
  const clean = normalizeSpriteUrl(url);
  return HERO_SPRITES_NATURALLY_LEFT.has(clean) ? 'left' : 'right';
};

/** Orientación natural del arte de un enemigo (por defecto miran a la izquierda). */
export const getEnemySpriteNaturalFacing = (url: string): CombatFacing => {
  const clean = normalizeSpriteUrl(url);
  return ENEMY_SPRITES_NATURALLY_RIGHT.has(clean) ? 'right' : 'left';
};

/**
 * Devuelve `true` si hay que espejar horizontalmente el sprite del héroe
 * para que mire hacia `targetFacing` (por defecto `'right'`, hacia el enemigo).
 */
export const shouldFlipHeroSprite = (
  url: string,
  targetFacing: CombatFacing = 'right'
): boolean => {
  if (!url || url.startsWith('data:')) return false;
  return getHeroSpriteNaturalFacing(url) !== targetFacing;
};

/**
 * Devuelve `true` si hay que espejar horizontalmente el sprite del enemigo
 * para que mire hacia `targetFacing` (por defecto `'left'`, hacia el héroe).
 */
export const shouldFlipEnemySprite = (
  url: string,
  targetFacing: CombatFacing = 'left'
): boolean => {
  if (!url || url.startsWith('data:')) return false;
  return getEnemySpriteNaturalFacing(url) !== targetFacing;
};

/**
 * Mapa de variantes de parpadeo (`*_idle_blink.webp`) para todos los héroes
 * con ojos visibles en su pose idle de combate.
 */
export const HERO_IDLE_BLINK_MAP: Readonly<Record<string, string>> = {
  '/assets/combat/arlem_idle.webp': '/assets/combat/arlem_idle_blink.webp',
  '/assets/combat/arlem_monje_idle.webp': '/assets/combat/arlem_monje_idle_blink.webp',
  '/assets/combat/arlem_orco_idle.webp': '/assets/combat/arlem_orco_idle_blink.webp',
  '/assets/combat/barled_idle.webp': '/assets/combat/barled_idle_blink.webp',
  '/assets/combat/chispo_idle.webp': '/assets/combat/chispo_idle_blink.webp',
  '/assets/combat/giovani_idle.webp': '/assets/combat/giovani_idle_blink.webp',
  '/assets/combat/kairon_idle.webp': '/assets/combat/kairon_idle_blink.webp',
  '/assets/combat/lymeir_idle.webp': '/assets/combat/lymeir_idle_blink.webp',
  '/assets/combat/magordito_idle.webp': '/assets/combat/magordito_idle_blink.webp',
  '/assets/combat/midas_nina_idle.webp': '/assets/combat/midas_nina_idle_blink.webp',
  '/assets/combat/mongraal_idle.webp': '/assets/combat/mongraal_idle_blink.webp',
  '/assets/combat/perseo_idle.webp': '/assets/combat/perseo_idle_blink.webp',
  '/assets/combat/prometeo_idle.webp': '/assets/combat/prometeo_idle_blink.webp',
  '/assets/combat/ragnavaldr_idle.webp': '/assets/combat/ragnavaldr_idle_blink.webp',
  '/assets/combat/raxxar_idle.webp': '/assets/combat/raxxar_idle_blink.webp',
  '/assets/combat/roxanne_idle.webp': '/assets/combat/roxanne_idle_blink.webp',
  '/assets/combat/smurph_idle.webp': '/assets/combat/smurph_idle_blink.webp',
  '/assets/combat/stariax_idle.webp': '/assets/combat/stariax_idle_blink.webp',
};

export interface HeroIdleExpressionPatches {
  /** Micro-expresión de concentración / tensión de combate (ceño y mirada enfocados). */
  focus: string;
  /** Micro-expresión de apuro / desgaste (vida crítica o mucha presión). */
  strained: string;
  /** Micro-expresión viva de personalidad / confianza (ventaja, ulti lista, victoria). */
  expr: string;
}

/**
 * Parches faciales transparentes (mismas dimensiones que el idle base, alpha exterior = 0)
 * para transiciones suaves de micro-expresiones faciales en combate sin afectar la silueta.
 */
export const HERO_IDLE_EXPRESSION_MAP: Readonly<Record<string, HeroIdleExpressionPatches>> = {
  '/assets/combat/arlem_idle.webp': {
    focus: '/assets/combat/arlem_idle_focus.webp',
    strained: '/assets/combat/arlem_idle_strained.webp',
    expr: '/assets/combat/arlem_idle_expr.webp',
  },
  '/assets/combat/arlem_monje_idle.webp': {
    focus: '/assets/combat/arlem_monje_idle_focus.webp',
    strained: '/assets/combat/arlem_monje_idle_strained.webp',
    expr: '/assets/combat/arlem_monje_idle_expr.webp',
  },
  '/assets/combat/arlem_orco_idle.webp': {
    focus: '/assets/combat/arlem_orco_idle_focus.webp',
    strained: '/assets/combat/arlem_orco_idle_strained.webp',
    expr: '/assets/combat/arlem_orco_idle_expr.webp',
  },
  '/assets/combat/barled_idle.webp': {
    focus: '/assets/combat/barled_idle_focus.webp',
    strained: '/assets/combat/barled_idle_strained.webp',
    expr: '/assets/combat/barled_idle_expr.webp',
  },
  '/assets/combat/chispo_idle.webp': {
    focus: '/assets/combat/chispo_idle_focus.webp',
    strained: '/assets/combat/chispo_idle_strained.webp',
    expr: '/assets/combat/chispo_idle_expr.webp',
  },
  '/assets/combat/giovani_idle.webp': {
    focus: '/assets/combat/giovani_idle_focus.webp',
    strained: '/assets/combat/giovani_idle_strained.webp',
    expr: '/assets/combat/giovani_idle_expr.webp',
  },
  '/assets/combat/kairon_idle.webp': {
    focus: '/assets/combat/kairon_idle_focus.webp',
    strained: '/assets/combat/kairon_idle_strained.webp',
    expr: '/assets/combat/kairon_idle_expr.webp',
  },
  '/assets/combat/lymeir_idle.webp': {
    focus: '/assets/combat/lymeir_idle_focus.webp',
    strained: '/assets/combat/lymeir_idle_strained.webp',
    expr: '/assets/combat/lymeir_idle_expr.webp',
  },
  '/assets/combat/magordito_idle.webp': {
    focus: '/assets/combat/magordito_idle_focus.webp',
    strained: '/assets/combat/magordito_idle_strained.webp',
    expr: '/assets/combat/magordito_idle_expr.webp',
  },
  '/assets/combat/midas_nina_idle.webp': {
    focus: '/assets/combat/midas_nina_idle_focus.webp',
    strained: '/assets/combat/midas_nina_idle_strained.webp',
    expr: '/assets/combat/midas_nina_idle_expr.webp',
  },
  '/assets/combat/mongraal_idle.webp': {
    focus: '/assets/combat/mongraal_idle_focus.webp',
    strained: '/assets/combat/mongraal_idle_strained.webp',
    expr: '/assets/combat/mongraal_idle_expr.webp',
  },
  '/assets/combat/perseo_idle.webp': {
    focus: '/assets/combat/perseo_idle_focus.webp',
    strained: '/assets/combat/perseo_idle_strained.webp',
    expr: '/assets/combat/perseo_idle_expr.webp',
  },
  '/assets/combat/prometeo_idle.webp': {
    focus: '/assets/combat/prometeo_idle_focus.webp',
    strained: '/assets/combat/prometeo_idle_strained.webp',
    expr: '/assets/combat/prometeo_idle_expr.webp',
  },
  '/assets/combat/ragnavaldr_idle.webp': {
    focus: '/assets/combat/ragnavaldr_idle_focus.webp',
    strained: '/assets/combat/ragnavaldr_idle_strained.webp',
    expr: '/assets/combat/ragnavaldr_idle_expr.webp',
  },
  '/assets/combat/raxxar_idle.webp': {
    focus: '/assets/combat/raxxar_idle_focus.webp',
    strained: '/assets/combat/raxxar_idle_strained.webp',
    expr: '/assets/combat/raxxar_idle_expr.webp',
  },
  '/assets/combat/roxanne_idle.webp': {
    focus: '/assets/combat/roxanne_idle_focus.webp',
    strained: '/assets/combat/roxanne_idle_strained.webp',
    expr: '/assets/combat/roxanne_idle_expr.webp',
  },
  '/assets/combat/smurph_idle.webp': {
    focus: '/assets/combat/smurph_idle_focus.webp',
    strained: '/assets/combat/smurph_idle_strained.webp',
    expr: '/assets/combat/smurph_idle_expr.webp',
  },
  '/assets/combat/stariax_idle.webp': {
    focus: '/assets/combat/stariax_idle_focus.webp',
    strained: '/assets/combat/stariax_idle_strained.webp',
    expr: '/assets/combat/stariax_idle_expr.webp',
  },
};

