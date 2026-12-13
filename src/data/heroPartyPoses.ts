import { getHeroSkinDefinition, normalizeSkinHeroId } from './heroSkins';

/**
 * Poses verticales de cuerpo completo para el menú de formación y asignación de héroes.
 * Incluye poses exclusivas recién generadas para el elenco principal y poses verticales
 * limpias de cuerpo completo para el resto del plantel jugable.
 */
export const HERO_PARTY_POSE_ART: Record<string, string> = {
  edacorn: '/assets/party_poses/edacorn_party.webp',
  arlem_diaz: '/assets/party_poses/arlem_diaz_party.webp',
  magordito: '/assets/party_poses/magordito_party.webp',
  pepe_loux: '/assets/party_poses/pepe_loux_party.webp',
  mongraal: '/assets/party_poses/mongraal_party.webp',
  lymeir: '/assets/party_poses/lymeir_party.webp',
  barled: '/assets/party_poses/barled_party.webp',
  roxanne: '/assets/party_poses/roxanne_party.webp',
  chispo_deez: '/assets/party_poses/chispo_deez_party.webp',
  raxxar: '/assets/party_poses/raxxar_party.webp',
  smurph_draco: '/assets/party_poses/smurph_draco_party.webp',
  kairon: '/assets/party_poses/kairon_party.webp',
  ragnavaldr: '/assets/party_poses/ragnavaldr_party.webp',
  prometeo: '/assets/party_poses/prometeo_party.webp',
  giovani: '/assets/party_poses/giovani_party.webp',
  midas_nina: '/assets/party_poses/midas_nina_party.webp',
  stariax: '/assets/party_poses/stariax_party.webp',
  perseo: '/assets/party_poses/perseo_party.webp',
  el_baron: '/assets/party_poses/el_baron_party.webp',
  wrathion: '/assets/party_poses/wrathion_party.webp',
};

export const getHeroPartyPose = (
  heroId: string,
  fallbackPortrait: string,
  equippedSkins?: Record<string, string>
): string => {
  const norm = normalizeSkinHeroId(heroId);
  const skinId = equippedSkins?.[norm];
  if (skinId && skinId !== 'clasico') {
    const skin = getHeroSkinDefinition(norm, skinId);
    if (skin && skin.id !== 'clasico') {
      return skin.art || skin.combat?.idle || fallbackPortrait;
    }
  }
  return HERO_PARTY_POSE_ART[norm] ?? fallbackPortrait;
};
