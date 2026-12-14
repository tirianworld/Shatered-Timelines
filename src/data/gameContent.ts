import { SummonBanner, PatrolMission, InventoryItem, EquipmentItem, GachaWeapon } from '../types/game';

/** Reliquias, armas y consumibles raros del banner de Latentes. */
export const GACHA_WEAPONS: GachaWeapon[] = [
  {
    id: 'latente_abrigo_bisonte',
    name: 'Abrigo de Piel de Bisonte',
    icon: '/assets/items/abrigo_piel_bisonte.webp',
    rarity: 'SR',
    category: 'equipment',
    equipType: 'armor',
    stats: { hp: 180, defense: 32 },
    priceGold: 520,
    description:
      'Abrigo grueso que otorga resistencia al frío extremo (-50% daño de Frío e inmunidad a Escarcha y Congelación).',
  },
  {
    id: 'latente_casco_penetrador',
    name: 'Casco del Penetrador',
    icon: '/assets/items/casco_del_penetrador.webp',
    rarity: 'SSR',
    category: 'equipment',
    equipType: 'helmet',
    stats: { hp: 220, defense: 38, speed: 35 },
    priceGold: 950,
    description:
      'Yelmo plateado de Boletaria (+35 Energía). Sus reflejos de combate otorgan un 12% de probabilidad de esquivar ataques enemigos.',
  },
  {
    id: 'latente_arco_corrupto',
    name: 'Arco Corrupto',
    icon: '/assets/items/arco_corrupto.webp',
    rarity: 'SSR',
    category: 'equipment',
    equipType: 'weapon',
    stats: { attack: 68, critRate: 0.14 },
    dndDamageType: 'piercing',
    priceGold: 980,
    description:
      'Arco que perteneció a Oolan (+68 ATQ, +14% Crítico). Afina la puntería para que tus ataques nunca fallen incluso bajo ceguera.',
  },
  {
    id: 'latente_anillo_vida',
    name: 'Anillo de Vida',
    icon: '/assets/items/anillo_de_vida.webp',
    rarity: 'SR',
    category: 'equipment',
    equipType: 'ring',
    stats: { hp: 180, defense: 12 },
    priceGold: 500,
    description:
      'Anillo comprado en Drangleic (+180 PV, +12 DEF). Su vitalidad extra desaparece temporalmente si el portador sufre silencio o antimagia.',
  },
  {
    id: 'latente_anillo_agarre',
    name: 'Anillo de Agarre',
    icon: '/assets/items/anillo_de_agarre.webp',
    rarity: 'SR',
    category: 'equipment',
    equipType: 'ring',
    stats: { attack: 26, defense: 16 },
    priceGold: 500,
    description:
      'Anillo tallado en piedra oscura (+26 ATQ, +16 DEF). Evita los efectos de desarme y bloquea reducciones de ataque infligidas por enemigos.',
  },
  {
    id: 'latente_anillo_bestia',
    name: 'Anillo de Bestia',
    icon: '/assets/items/anillo_de_bestia.webp',
    rarity: 'UR',
    category: 'equipment',
    equipType: 'ring',
    stats: { attack: 34, hp: 120 },
    priceGold: 1500,
    description:
      'Anillo de hierro mordido por bestias. Una vez por combate resucita al equipo con un 35% de PV al caer derrotado, aplicando ATK Down temporal.',
  },
  {
    id: 'latente_anillo_incrustado',
    name: 'Anillo del Incrustado',
    icon: '/assets/items/anillo_del_incrustado.webp',
    rarity: 'SR',
    category: 'equipment',
    equipType: 'ring',
    stats: { attack: 38, speed: 22 },
    priceGold: 540,
    description:
      'Reliquia (+38 ATQ, +22 Energía): Aumenta un 10% el daño recibido, pero anula por completo el daño y aturdimiento por caídas o vórtices aéreos.',
  },
  {
    id: 'latente_estofado_catarina',
    name: 'Estofado de Catarina',
    icon: '/assets/items/estofado_de_catarina.webp',
    rarity: 'SSR',
    category: 'food',
    priceGold: 850,
    effectType: 'xp',
    effectValue: 1500,
    description:
      'Estofado originario de Catarina. En combate cura el 100% de la vida máxima y purifica debuffs; fuera de combate otorga +1.500 EXP al equipo.',
  },
  {
    id: 'latente_escudo_torre',
    name: 'Escudo Colosal de la Torre',
    icon: '/assets/items/escudo_caballero_torre.webp',
    rarity: 'UR',
    category: 'equipment',
    equipType: 'armor',
    stats: { hp: 320, defense: 58 },
    priceGold: 1850,
    description:
      'Escudo alado del Caballero de la Gran Torre (+320 PV, +58 DEF). Reduce un 18% el daño recibido y otorga inmunidad al veneno.',
  },
  {
    id: 'latente_espada_torre',
    name: 'Espada Larga de la Torre',
    icon: '/assets/items/espada_caballero_torre.webp',
    rarity: 'SSR',
    category: 'equipment',
    equipType: 'weapon',
    stats: { attack: 84, critRate: 0.16 },
    dndDamageType: 'slashing',
    priceGold: 1120,
    description:
      'Espada-lanza de asedio forjada para el guardián de Latria (+84 ATQ, +16% Crítico). Sus tajos pesados duplican el daño contra escudos enemigos.',
  },
];

/** Pesos relativos por rareza dentro del pool de ítems de Latentes (más rara = menor probabilidad; UR ≈ 0.025%). */
export const LATENTES_WEAPON_RARITY_WEIGHTS: Record<'R' | 'SR' | 'SSR' | 'UR', number> = {
  R: 1200,
  SR: 600,
  SSR: 60,
  UR: 1,
};

export function getLatentesWeaponWeight(weapon: Pick<GachaWeapon, 'rarity'>): number {
  return LATENTES_WEAPON_RARITY_WEIGHTS[weapon.rarity] ?? 1;
}

export function getLatentesWeaponBannerShare(weapon: Pick<GachaWeapon, 'rarity'>): number {
  const totalWeight = GACHA_WEAPONS.reduce((sum, w) => sum + getLatentesWeaponWeight(w), 0);
  if (totalWeight <= 0) return 0;
  return LATENTES_WEAPON_SHARE * (getLatentesWeaponWeight(weapon) / totalWeight);
}

export function rollLatentesWeapon(): GachaWeapon {
  const totalWeight = GACHA_WEAPONS.reduce((sum, w) => sum + getLatentesWeaponWeight(w), 0);
  if (totalWeight <= 0) return GACHA_WEAPONS[0];
  let cursor = Math.random() * totalWeight;
  for (const weapon of GACHA_WEAPONS) {
    cursor -= getLatentesWeaponWeight(weapon);
    if (cursor <= 0) return weapon;
  }
  return GACHA_WEAPONS[GACHA_WEAPONS.length - 1];
}
/** Tiquet estilo 7DS Grand Cross para el banner de Tieflings. */
export const TIEFLING_TICKET_ICON = '/src/assets/images/tiefling_summon_ticket_1795453128043.jpg';

/** Héroes actualmente disponibles en el banner de Latentes. */
export const LATENTES_BANNER_HERO_IDS = new Set<string>([
  'prometeo',
  'perseo',
  'mongraal',
  'raxxar',
  'ragnavaldr',
  'kairon',
  'barled',
  'smurph_draco',
  'roxanne',
]);

/** Héroes destacados disponibles en el banner de Héroes de Ávalon (junto a todos los héroes R). */
export const AVALON_BANNER_HERO_IDS = new Set<string>([
  'pepe_loux',
  'stariax',
  'mongraal',
  'perseo',
]);

/** Héroes Tieflings disponibles en el banner especial por tiquets. */
export const TIEFLINGS_BANNER_HERO_IDS = new Set<string>([
  'mongraal',
  'kairon',
  'prometeo',
  'stariax',
  'raxxar',
]);

/** Probabilidad base de obtener un arma en tiradas estándar de Latentes (muy superior a los héroes). */
export const LATENTES_WEAPON_SHARE = 0.65;

export const BANNERS: SummonBanner[] = [
  {
    id: 'banner_latentes',
    name: 'Latentes',
    subtitle: 'Los que aún no han despertado',
    description: 'Mongraal, Prometeo, Perseo, Raxxar, Ragnavaldr, Kairon, Barled, Smurph Draco y Roxanne disponibles en Latentes. Las tiradas x10 incluyen reliquias únicas y Estofado de Catarina, cerrando siempre con un héroe asegurado.',
    featuredHeroIds: ['mongraal', 'kairon', 'prometeo', 'perseo', 'ragnavaldr', 'raxxar', 'barled', 'smurph_draco'],
    costSingle: 100,
    costMulti: 900,
    currencyType: 'diamonds',
    bannerImage: '/assets/aistudio/image_f5ae7a90.webp',
    dropRates: {
      UR: 0.02,
      SSR: 0.08,
      SR: 0.26,
      R: 0.64,
    },
  },
  {
    id: 'banner_avalon',
    name: 'Héroes de Ávalon',
    subtitle: 'Guardianes bajo el Árbol Áureo',
    description: 'Estandarte de Héroes de Ávalon. Invoca a Pepe Loux, Stariax, Mongraal y Perseo junto a todos los héroes de grado R, con héroe asegurado en cada tirada x10.',
    featuredHeroIds: ['mongraal', 'pepe_loux', 'stariax', 'perseo'],
    costSingle: 100,
    costMulti: 900,
    currencyType: 'diamonds',
    bannerImage: '/assets/aistudio/image_8cb9934b.webp',
    dropRates: {
      UR: 0,
      SSR: 0,
      SR: 0.45,
      R: 0.55,
    },
  },
  {
    id: 'banner_tieflings',
    name: 'Sangre Infernal: Tieflings',
    subtitle: 'Herederos de la llama y el abismo',
    description: 'Invoca exclusivamente a los campeones Tiefling (Mongraal, Kairon, Prometeo, Stariax y Raxxar) utilizando Tiquets Tiefling. Cada tirada x10 garantiza un héroe destacado.',
    featuredHeroIds: ['mongraal', 'kairon', 'prometeo', 'stariax', 'raxxar'],
    costSingle: 1,
    costMulti: 10,
    currencyType: 'tickets',
    bannerImage: '/assets/aistudio/image_96e0cc78.webp',
    dropRates: {
      UR: 0,
      SSR: 0.25,
      SR: 0.75,
      R: 0,
    },
  },
];

export const PATROLS: PatrolMission[] = [
  {
    id: 'patrol_1',
    name: 'Murallas de Icespear',
    region: 'Frontera Norte',
    durationSeconds: 30, // 30s for quick action, or scaling
    description: 'Vigilar los torreones de hielo frente a merodeadores orcos y lobos hambrientos.',
    bgImage: '/assets/backgrounds/fondo_icespear.webp',
    recommendedPower: 400,
    rewards: {
      gold: 250,
      xp: 150,
      crystals: 15,
      materials: ['Hierro Gélido', 'Ración de Viaje'],
    },
  },
  {
    id: 'patrol_2',
    name: 'Cuevas de Icespear',
    region: 'Grutas Profundas',
    durationSeconds: 60,
    description: 'Adentrarse en las grutas subterráneas en busca de vetas de amatista y minerales preciosos.',
    bgImage: '/assets/backgrounds/cuevas_de_icespear.webp',
    recommendedPower: 700,
    rewards: {
      gold: 500,
      xp: 320,
      crystals: 30,
      materials: ['Cristal de Amatista', 'Lingote de Plata'],
    },
  },
  {
    id: 'patrol_3',
    name: 'Mazmorra de la Taberna',
    region: 'Sótanos Clandestinos',
    durationSeconds: 120,
    description: 'Investigar los misteriosos ruidos y túneles ocultos bajo la bodega de la taberna.',
    bgImage: '/assets/backgrounds/mazmorra_taverna_icespear.webp',
    recommendedPower: 1100,
    rewards: {
      gold: 900,
      xp: 600,
      crystals: 50,
      materials: ['Llave Misteriosa', 'Esencia de Sombra'],
    },
  },
  {
    id: 'patrol_4',
    name: 'Santuario de Cryovain',
    region: 'Cumbre Helada',
    durationSeconds: 180,
    description: 'Expedición de élite al altar del dragón de hielo para recuperar reliquias astrales.',
    bgImage: '/assets/backgrounds/icespear_combate_guardias.webp',
    recommendedPower: 1600,
    rewards: {
      gold: 1600,
      xp: 1200,
      crystals: 100,
      materials: ['Escama de Cryovain', 'Núcleo Astral'],
    },
  },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'xp_potion_1',
    name: 'Poción de EXP Menor',
    type: 'consumable',
    rarity: 'R',
    count: 10,
    icon: '/assets/items/pocion_exp_1.webp',
    description: 'Otorga 250 puntos de experiencia a un héroe seleccionado.',
    usable: true,
    effect: { xpAmount: 250 },
  },
  {
    id: 'xp_potion_2',
    name: 'Poción de EXP',
    type: 'consumable',
    rarity: 'R',
    count: 10,
    icon: '/assets/items/pocion_exp_2.webp',
    description: 'Otorga 600 puntos de experiencia a un héroe seleccionado.',
    usable: true,
    effect: { xpAmount: 600 },
  },
  {
    id: 'xp_potion_3',
    name: 'Poción de EXP Mayor',
    type: 'consumable',
    rarity: 'R',
    count: 10,
    icon: '/assets/items/pocion_exp_3.webp',
    description: 'Otorga 1.200 puntos de experiencia a un héroe seleccionado.',
    usable: true,
    effect: { xpAmount: 1200 },
  },
  {
    id: 'xp_potion_4',
    name: 'Elixir de EXP',
    type: 'consumable',
    rarity: 'SSR',
    count: 5,
    icon: '/assets/items/pocion_exp_4.webp',
    description: 'Otorga 3.000 puntos de experiencia a un héroe seleccionado.',
    usable: true,
    effect: { xpAmount: 3000 },
  },
  {
    id: 'xp_potion_5',
    name: 'Elixir de EXP Supremo',
    type: 'consumable',
    rarity: 'SSR',
    count: 5,
    icon: '/assets/items/pocion_exp_5.webp',
    description: 'Otorga 8.000 puntos de experiencia a un héroe seleccionado.',
    usable: true,
    effect: { xpAmount: 8000 },
  },
  {
    id: 'lingote_hierro',
    name: 'Lingote de Hierro Gélido',
    type: 'material',
    rarity: 'R',
    count: 25,
    icon: '/assets/items/LINGOTE ACERO.webp',
    description: 'Material indispensable para forjar y reforzar armas en la herrería.',
  },
  // Materiales de mejora del Despertar (mismos objetos que el panel Despertar de Unity).
  {
    id: 'pergamino_natural',
    name: 'Pergamino Natural',
    type: 'material',
    rarity: 'SR',
    count: 12,
    icon: '/assets/heropage/mat_pergamino_natural.webp',
    description: 'Pergamino de magia primitiva usado para despertar las estrellas de un héroe Natural.',
  },
  {
    id: 'pergamino_arcano',
    name: 'Pergamino Arcano',
    type: 'material',
    rarity: 'SR',
    count: 12,
    icon: '/assets/heropage/mat_pergamino_arcano.webp',
    description: 'Pergamino de runas estelares usado para despertar las estrellas de un héroe Arcano.',
  },
  {
    id: 'pergamino_divino',
    name: 'Pergamino Divino',
    type: 'material',
    rarity: 'SR',
    count: 8,
    icon: '/assets/heropage/mat_pergamino_divino.webp',
    description: 'Pergamino bendecido por la fe, usado para despertar las estrellas de un héroe Divino.',
  },
  {
    id: 'pergamino_oscuro',
    name: 'Pergamino Oscuro',
    type: 'material',
    rarity: 'SR',
    count: 12,
    icon: '/assets/heropage/mat_pergamino_oscuro.webp',
    description: 'Pergamino de magia antinatural, usado para despertar las estrellas de un héroe Profano.',
  },
  {
    id: 'grimorio_culto',
    name: 'Grimorio del Culto a los Dragones',
    type: 'material',
    rarity: 'SR',
    count: 4,
    icon: '/assets/heropage/mat_grimorio_culto.webp',
    description: 'Escritos prohibidos del Culto a los Dragones, necesarios para el Despertar.',
  },
  {
    id: 'grimorio_luz_solar',
    name: 'Grimorio de la Luz Solar',
    type: 'material',
    rarity: 'SR',
    count: 4,
    icon: '/assets/heropage/mat_grimorio_luz_solar.webp',
    description: 'Grimorio de la Iglesia de la Luz Solar, necesario para el Despertar.',
  },
  {
    id: 'grimorio_luna_oscura',
    name: 'Grimorio de la Luna Oscura',
    type: 'material',
    rarity: 'SR',
    count: 4,
    icon: '/assets/heropage/mat_grimorio_luna_oscura.webp',
    description: 'Grimorio de los ritos de la Luna Oscura, necesario para el Despertar.',
  },
  {
    id: 'grimorio_piedad',
    name: 'Grimorio de la Piedad',
    type: 'material',
    rarity: 'SR',
    count: 4,
    icon: '/assets/heropage/mat_grimorio_piedad.webp',
    description: 'Grimorio de la orden de la Piedad, necesario para el Despertar.',
  },
  {
    id: 'grimorio_tres_sables',
    name: 'Grimorio de los Tres Sables',
    type: 'material',
    rarity: 'SR',
    count: 4,
    icon: '/assets/heropage/mat_grimorio_tres_sables.webp',
    description: 'Escritos sagrados de la iglesia de los Tres Sables, necesarios para el Despertar.',
  },
  {
    id: 'sello_caldo_dragon',
    name: 'Sello Caldo de Dragón',
    type: 'material',
    rarity: 'SSR',
    count: 20,
    icon: '/assets/heropage/mat_sello_caldo_dragon.webp',
    description: 'Sello de la legendaria Orden de Aventureros; acredita tu valía para ascender.',
  },
  {
    id: 'emblema_mercado_negro',
    name: 'Insignia Mercado Negro',
    type: 'material',
    rarity: 'SSR',
    count: 20,
    icon: '/assets/heropage/mat_emblema_mercado_negro.webp',
    description: 'Insignia de aliado al Mercado Negro, aceptada como pago en los Despertares.',
  },
  {
    id: 'amatista_astral',
    name: 'Cristal de Amatista Astral',
    type: 'material',
    rarity: 'SSR',
    count: 6,
    icon: '/assets/items/amatista_app.webp',
    description: 'Gema imbuida con resonancia cósmica, usada para ascender equipo legendario.',
  },
];

export const INITIAL_EQUIPMENT: EquipmentItem[] = [
  {
    id: 'espada_hielo_1',
    name: 'Espada de Acero de Icespear',
    type: 'weapon',
    rarity: 'SR',
    level: 1,
    stats: { attack: 45, critRate: 0.05 },
    icon: '/assets/items/ESPADA LOUX.webp',
    description: 'Forjada en los hornos de Icespear con temple de nieve.',
  },
  {
    id: 'armadura_centinela_1',
    name: 'Coraza del Centinela',
    type: 'armor',
    rarity: 'SR',
    level: 1,
    stats: { hp: 200, defense: 35 },
    icon: '/assets/items/ARMADURA LOUX.webp',
    description: 'Placas de metal pulido capaces de resistir el embate de las bestias.',
  },
  {
    id: 'anillo_astral_1',
    name: 'Sello de la Casa Loux',
    type: 'ring',
    rarity: 'SSR',
    level: 1,
    stats: { attack: 30, defense: 20, hp: 120 },
    icon: '/assets/items/ANILLO ORO.webp',
    description: 'Grabado con el blasón de la dinastía Loux.',
  },
];

export const SHOP_ITEMS = [
  {
    id: 'shop_crystals_single',
    name: 'Cristales de Invocación x100',
    type: 'currency',
    amount: 100,
    costGold: 1000,
    icon: '/assets/items/amatista_app.webp',
    description: 'Permite realizar 1 tirada en cualquier estandarte.',
  },
  {
    id: 'shop_crystals_bundle',
    name: 'Lote de Invocación x900',
    type: 'currency',
    amount: 900,
    costGold: 8500,
    icon: '/assets/items/amatista_app.webp',
    description: 'Suficiente para una tirada múltiple de 10 héroes.',
  },
  {
    id: 'shop_potions_pack',
    name: 'Pack de Pociones de EXP x5',
    type: 'consumable',
    amount: 5,
    costGold: 600,
    icon: '/assets/items/pocion_exp_3.webp',
    description: 'Para subir de nivel rápidamente a tus héroes.',
  },
  {
    id: 'shop_lingotes_pack',
    name: 'Lote de Lingotes x10',
    type: 'material',
    amount: 10,
    costGold: 1200,
    icon: '/assets/items/LINGOTE ACERO.webp',
    description: 'Materiales esenciales de forja para la herrería.',
  },
  {
    id: 'shop_beer',
    name: 'Cerveza de Raíz Enana',
    type: 'consumable',
    amount: 3,
    costGold: 450,
    icon: '/assets/items/Bebida.webp',
    description: 'Bebida espumosa favorita de los aventureros en la taberna.',
  },
];
