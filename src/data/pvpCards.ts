import { SKILL_DEFINITIONS } from '../components/CombatView';
import { getHeroById } from './heroesData';
import {
  getArlemSkillCastSprite,
  getChispoCombatSprite,
  getEdacornSkillCastSprite,
  getGiovaniCombatSprite,
  getKaironCombatSprite,
  getLymeirCombatSprite,
  getMagorditoCombatSprite,
  getMidasNinaCombatSprite,
  getMongraalCombatSprite,
  getRagnavaldrCombatSprite,
  getSmurphCombatSprite,
  getStariaxCombatSprite,
  normalizeSkinHeroId,
} from './heroSkins';
import { MONGRAAL_CARD_IMAGES } from './mongraalCardArt';
import type { PvpCardSeed } from '../types/pvp';

/**
 * Cartas del combate de historia reutilizadas en el PvP del coliseo.
 *
 * Cada héroe tiene su mismo pool de cartas que en la campaña (`getHeroCardPool` de
 * CombatView). El servidor reparte manos de 4 cartas de ese pool con sus valores de
 * misión (daño/curación en escala 0-100) y el cliente pinta el arte real de la carta
 * leyendo `SKILL_DEFINITIONS`, así que el coliseo usa exactamente las mismas cartas.
 */
const PVP_HERO_CARD_POOL: Record<string, string[]> = {
  smurph_draco: ['smurph_aterrizaje_heroico', 'smurph_bolas_fuego', 'smurph_aliento_rayo'],
  smurph: ['smurph_aterrizaje_heroico', 'smurph_bolas_fuego', 'smurph_aliento_rayo'],
  roxanne: ['roxanne_inspiracion', 'roxanne_velada', 'roxanne_estocada'],
  barled: ['barled_inspiracion', 'barled_fuego_feerico', 'barled_curacion'],
  raxxar: ['raxxar_espada', 'raxxar_escudo', 'raxxar_lanza'],
  ragnavaldr: ['ragnavaldr_doble_lanza', 'ragnavaldr_furia', 'ragnavaldr_cuchillo_hielo'],
  kairon: ['kairon_tiro_doble', 'kairon_disparo_dual', 'kairon_espadazo_largo'],
  prometeo: ['prometeo_fire_bolt', 'prometeo_espada_verde', 'prometeo_bola_fuego'],
  chispo_deez: ['chispo_martillo', 'chispo_luz_divina', 'chispo_castigo_divino'],
  chispo: ['chispo_martillo', 'chispo_luz_divina', 'chispo_castigo_divino'],
  giovani: ['giovani_plumas', 'giovani_treta', 'giovani_tomo'],
  giovani_vazquez: ['giovani_plumas', 'giovani_treta', 'giovani_tomo'],
  edacorn: ['ataque_furtivo', 'contraataque', 'sigilo'],
  pepe_loux: ['pepe_ataque', 'pepe_remo', 'pepe_escudo'],
  arlem: ['arlem_rankup', 'arlem_curacion', 'arlem_fuego'],
  arlem_diaz: ['arlem_rankup', 'arlem_curacion', 'arlem_fuego'],
  magordito: ['rayo_necrotico', 'drenar_maldiciones', 'fortalecer_marioneta'],
  midas_nina: ['midas_toque_dorado', 'midas_polvo_dorado', 'midas_espada_aurea'],
  stariax: ['stariax_dagas_dobles', 'stariax_pirueta', 'stariax_escupitajo'],
  perseo: ['perseo_proyectil_hielo', 'perseo_espada_hielo', 'perseo_bola_hielo'],
  mongraal: ['mongraal_tiro_normal', 'mongraal_cargar_y_disparar'],
  lymeir: ['lymeir_saeta_farol', 'lymeir_grimorio_tricolor', 'lymeir_luz_vigilante'],
};

const DEFAULT_POOL = ['rayo_necrotico', 'drenar_maldiciones', 'fortalecer_marioneta'];

export const pvpCardPoolFor = (heroId: string): string[] =>
  PVP_HERO_CARD_POOL[heroId] ?? DEFAULT_POOL;

/** Arte de la carta de definitiva de cada héroe, igual que en la campaña. */
const HERO_ULTIMATE_ART: Record<string, string> = {
  arlem_diaz: '/assets/skills/arlem_ultimate.webp',
  arlem: '/assets/skills/arlem_ultimate.webp',
  smurph: '/assets/skills/smurph_ultimate.webp',
  smurph_draco: '/assets/skills/smurph_ultimate.webp',
  chispo_deez: '/assets/skills/chispo_ultimate.webp',
  chispo: '/assets/skills/chispo_ultimate.webp',
  giovani_vazquez: '/assets/skills/giovani_ultimate.webp',
  giovani: '/assets/skills/giovani_ultimate.webp',
  midas_nina: '/assets/skills/midas_nina_ultimate.webp',
  stariax: '/assets/skills/stariax_ultimate.webp',
  perseo: '/assets/skills/perseo_ultimate.webp',
  mongraal: MONGRAAL_CARD_IMAGES.ultimate,
  lymeir: '/assets/skills/lymeir_ultimate.webp',
};

export const pvpUltimateArt = (heroId: string): string =>
  HERO_ULTIMATE_ART[heroId] ?? `/assets/skills/${heroId}_ultimate.webp`;

/**
 * Todas las cartas (3 habilidades x 3 niveles) que puede robar un héroe.
 *
 * El daño de la campaña ya no es un valor fijo: es `damagePercent` sobre el ATQ del héroe,
 * así que se traduce a la escala 0-100 del coliseo dividiendo por la vida del escuadrón.
 */
export const pvpCardsForHero = (
  heroId: string,
  options?: { attack?: number; squadMaxHp?: number }
): PvpCardSeed[] => {
  const hero = getHeroById(heroId);
  const attack = Math.max(1, Math.round(options?.attack ?? hero?.stats?.attack ?? 100));
  const poolHp = Math.max(1, Math.round(options?.squadMaxHp ?? hero?.stats?.maxHp ?? 1000));
  // Pequeña variación según arquetipo ofensivo/defensivo sin romper el equilibrio PvP
  const archBonus = Math.max(0.88, Math.min(1.16, attack / Math.max(1, poolHp * 0.14)));
  const seeds: PvpCardSeed[] = [];
  pvpCardPoolFor(heroId).forEach((skillId) => {
    const def = SKILL_DEFINITIONS[skillId];
    if (!def) return;
    ([1, 2, 3] as const).forEach((tier) => {
      const info = def.tiers[tier];
      if (!info) return;
      // Estados de la carta: los mismos que aplica en la campaña.
      const rawEffects = [...(info.gachaEffectsApplied ?? []), ...(info.dndConditionsApplied ?? [])];
      const effects = rawEffects
        .filter((effect) => effect && effect.type && String(effect.type) !== 'none')
        .map((effect) => ({
          type: String(effect.type),
          duration: Math.max(1, Math.min(4, effect.duration ?? 1)),
          stacks: Math.max(1, Math.min(3, effect.stacks ?? 1)),
          target: effect.target === 'hero' ? ('hero' as const) : ('enemy' as const),
        }))
        .slice(0, 3);
      const rawPct = info.damagePercent ?? 0;
      const scaledDamage =
        rawPct > 0
          ? Math.max(8, Math.min(34, Math.round(rawPct * 0.105 * archBonus)))
          : 0;
      const rawHeal = info.heal || 0;
      const scaledHeal =
        rawHeal > 0
          ? Math.max(8, Math.min(26, Math.round(rawHeal > 30 ? rawHeal / 18 : rawHeal)))
          : 0;
      seeds.push({
        skillId,
        tier,
        name: info.title || def.name,
        damage: scaledDamage,
        heal: scaledHeal,
        effects,
      });
    });
  });
  return seeds;
};

/** Arte de una carta concreta (nivel incluido), tal cual se ve en las misiones. */
export const pvpCardArt = (skillId: string, tier: 1 | 2 | 3): string | null =>
  SKILL_DEFINITIONS[skillId]?.tiers?.[tier]?.image ?? null;

export const pvpCardTitle = (skillId: string, tier: 1 | 2 | 3): string =>
  SKILL_DEFINITIONS[skillId]?.tiers?.[tier]?.title ?? SKILL_DEFINITIONS[skillId]?.name ?? '';

/**
 * Postura de casteo de cada habilidad, las mismas que usa la campaña al jugar la carta
 * (`getHeroSpriteUrl` de CombatView). Devuelve null si el héroe no tiene pose propia.
 */
const SKILL_CAST_SPRITE: Record<string, string> = {
  pepe_ataque: '/assets/combat/pepe_loux_cast_hacha.webp',
  pepe_remo: '/assets/combat/pepe_loux_cast_remo.webp',
  pepe_escudo: '/assets/combat/pepe_loux_cast_escudo.webp',
  arlem_rankup: '/assets/combat/arlem_cast_inspiracion.webp',
  arlem_curacion: '/assets/combat/arlem_cast_balada.webp',
  arlem_fuego: '/assets/combat/arlem_cast_estocada.webp',
  ataque_furtivo: '/assets/combat/edacorn_cast_furtivo.webp',
  contraataque: '/assets/combat/edacorn_cast_contraataque.webp',
  sigilo: '/assets/combat/edacorn_cast_sigilo.webp',
  rayo_necrotico: '/assets/combat/magordito_cast_rayo.webp',
  drenar_maldiciones: '/assets/combat/magordito_cast_toxic.webp',
  fortalecer_marioneta: '/assets/combat/magordito_cast_slash.webp',
  cataclismo_astral: '/assets/combat/magordito_cast_rayo.webp',
  midas_toque_dorado: '/assets/combat/midas_nina_touch.webp',
  midas_polvo_dorado: '/assets/combat/midas_nina_cast.webp',
  midas_espada_aurea: '/assets/combat/midas_nina_attack.webp',
  stariax_dagas_dobles: '/assets/combat/stariax_attack.webp',
  stariax_pirueta: '/assets/combat/stariax_cast_pirueta.webp',
  stariax_escupitajo: '/assets/combat/stariax_cast_escupitajo.webp',
  perseo_proyectil_hielo: '/assets/combat/perseo_cast.webp',
  perseo_espada_hielo: '/assets/combat/perseo_attack.webp',
  perseo_bola_hielo: '/assets/combat/perseo_cast.webp',
  mongraal_tiro_normal: '/assets/combat/mongraal_attack.webp',
  mongraal_cargar_y_disparar: '/assets/combat/mongraal_cast.webp',
  lymeir_saeta_farol: '/assets/combat/lymeir_attack.webp',
  lymeir_grimorio_tricolor: '/assets/combat/lymeir_cast.webp',
  lymeir_luz_vigilante: '/assets/combat/lymeir_cast.webp',
};

/** Pose de casteo genérica de cada héroe (una sola para todas sus cartas). */
const HERO_CAST_SPRITE: Record<string, string> = {
  arlem: '/assets/combat/arlem_cast_estocada.webp',
  arlem_diaz: '/assets/combat/arlem_cast_estocada.webp',
  barled: '/assets/combat/barled_cast.webp',
  chispo: '/assets/combat/chispo_cast.webp',
  chispo_deez: '/assets/combat/chispo_cast.webp',
  giovani: '/assets/combat/giovani_cast.webp',
  giovani_vazquez: '/assets/combat/giovani_cast.webp',
  kairon: '/assets/combat/kairon_cast.webp',
  magordito: '/assets/combat/magordito_cast_slash.webp',
  pepe_loux: '/assets/combat/pepe_loux_cast_hacha.webp',
  prometeo: '/assets/combat/prometeo_cast.webp',
  ragnavaldr: '/assets/combat/ragnavaldr_cast.webp',
  roxanne: '/assets/combat/roxanne_cast.webp',
  smurph: '/assets/combat/smurph_cast.webp',
  smurph_draco: '/assets/combat/smurph_cast.webp',
  edacorn: '/assets/combat/edacorn_cast_furtivo.webp',
  midas_nina: '/assets/combat/midas_nina_cast.webp',
  stariax: '/assets/combat/stariax_attack.webp',
  perseo: '/assets/combat/perseo_cast.webp',
  mongraal: '/assets/combat/mongraal_cast.webp',
  lymeir: '/assets/combat/lymeir_cast.webp',
};

export const pvpSkillCastSprite = (heroId: string, skillId: string, skinId?: string | null): string | null => {
  const canonicalId = normalizeSkinHeroId(heroId);
  if (canonicalId === 'arlem_diaz') {
    return getArlemSkillCastSprite(skillId, skinId);
  }
  if (canonicalId === 'edacorn') {
    return getEdacornSkillCastSprite(skillId, skinId);
  }
  if (canonicalId === 'kairon') {
    if (skillId === 'kairon_tiro_doble') return getKaironCombatSprite('attack', skinId);
    if (skillId === 'kairon_disparo_dual') return getKaironCombatSprite('attack_dual', skinId);
    return getKaironCombatSprite('cast', skinId);
  }
  if (canonicalId === 'mongraal') {
    if (skillId === 'mongraal_tiro_normal') return getMongraalCombatSprite('attack', skinId);
    return getMongraalCombatSprite('cast', skinId);
  }
  if (canonicalId === 'ragnavaldr') {
    if (skillId === 'rag_s1') return getRagnavaldrCombatSprite('attack', skinId);
    if (skillId === 'rag_s2') return getRagnavaldrCombatSprite('furia', skinId);
    return getRagnavaldrCombatSprite('cast', skinId);
  }
  if (canonicalId === 'midas_nina') {
    if (skillId === 'midas_toque_dorado') return getMidasNinaCombatSprite('touch', skinId);
    if (skillId === 'midas_polvo_dorado') return getMidasNinaCombatSprite('cast', skinId);
    return getMidasNinaCombatSprite('attack', skinId);
  }
  if (canonicalId === 'smurph_draco') {
    if (skillId === 'smurph_bolas_fuego') return getSmurphCombatSprite('cast', skinId);
    if (skillId === 'smurph_aliento_rayo') return getSmurphCombatSprite('lightning', skinId);
    if (skillId === 'smurph_aterrizaje_heroico') return getSmurphCombatSprite('landing', skinId);
    return getSmurphCombatSprite('attack', skinId);
  }
  if (canonicalId === 'magordito') {
    if (skillId === 'rayo_necrotico' || skillId === 'cataclismo_astral') {
      return getMagorditoCombatSprite('cast_rayo', skinId);
    }
    if (skillId === 'drenar_maldiciones') {
      return getMagorditoCombatSprite('cast_toxic', skinId);
    }
    return getMagorditoCombatSprite('cast_slash', skinId);
  }
  if (canonicalId === 'chispo_deez') {
    if (skillId === 'chispo_martillo') return getChispoCombatSprite('attack', skinId);
    return getChispoCombatSprite('cast', skinId);
  }
  if (canonicalId === 'giovani') {
    if (skillId === 'giovani_tomo') return getGiovaniCombatSprite('cast', skinId);
    return getGiovaniCombatSprite('attack', skinId);
  }
  if (canonicalId === 'stariax') {
    if (skillId === 'stariax_pirueta') return getStariaxCombatSprite('cast_pirueta', skinId);
    if (skillId === 'stariax_escupitajo') return getStariaxCombatSprite('cast_escupitajo', skinId);
    return getStariaxCombatSprite('attack', skinId);
  }
  if (canonicalId === 'lymeir') {
    if (skillId === 'lymeir_saeta_farol') return getLymeirCombatSprite('attack', skinId);
    return getLymeirCombatSprite('cast', skinId);
  }
  return SKILL_CAST_SPRITE[skillId] ?? HERO_CAST_SPRITE[heroId] ?? null;
};
