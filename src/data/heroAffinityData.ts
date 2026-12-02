import { safeGetJSON, safeSetJSONDeferred } from '../utils/storage';
import type { ShelfItem } from '../context/GameContext';
import { HERO_VN_CONVERSATIONS_BY_ID } from './heroVnConversationsData';

export const HERO_AFFINITY_STORAGE_KEY = 'cdd_hero_affinity_v1';
export const TAVERN_VISITORS_STORAGE_KEY = 'cdd_tavern_visitors_v1';
export const PENDING_KITCHEN_RECIPE_KEY = 'cdd_pending_kitchen_recipe_key_v1';

export interface HeroAffinityProgress {
  points: number;
  claimedLevels: number[];
  giftedCount: number;
  dailyTalkDate?: string;
  dailyTalkCount?: number;
  lastTalkIndex?: number;
}

export const MAX_DAILY_VN_TALKS = 3;

export const getTodayDateKey = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getRemainingDailyTalks = (progress: HeroAffinityProgress): number => {
  const today = getTodayDateKey();
  const used = progress.dailyTalkDate === today ? progress.dailyTalkCount ?? 0 : 0;
  return Math.max(0, MAX_DAILY_VN_TALKS - used);
};

export type HeroAffinityMap = Record<string, HeroAffinityProgress>;

export interface AffinityMilestoneReward {
  level: number;
  requiredPoints: number;
  label: string;
  gold?: number;
  summonCrystals?: number;
  astralShards?: number;
  tieflingTickets?: number;
  badgeTitle?: string;
  /** Reliquia de Vínculo UR estilo Bond CE de Fate (desbloqueada en LV.10) */
  bondRelic?: boolean;
}

export interface HeroFavoriteFood {
  recipeKey: string;
  dishName: string;
  dishIcon: string;
  ingredients: [string, string, string];
  tavernQuote: string;
  favoriteReaction: string;
  normalReaction: string;
  bondTitle: string;
}

export interface TavernVisitorState {
  heroIds: string[];
  updatedAt: number;
}

export const AFFINITY_MILESTONES: AffinityMilestoneReward[] = [
  // --- BLOQUE 1: LV.1 a LV.5 (Fragmentos Astrales + Oro + Cristales iniciales) ---
  {
    level: 1,
    requiredPoints: 500,
    label: 'Conocido de Taberna',
    astralShards: 15,
    gold: 5000,
  },
  {
    level: 2,
    requiredPoints: 1500,
    label: 'Compañero de Mesa',
    astralShards: 20,
    gold: 8000,
  },
  {
    level: 3,
    requiredPoints: 3000,
    label: 'Aliado de Confianza',
    astralShards: 25,
    gold: 12000,
  },
  {
    level: 4,
    requiredPoints: 5000,
    label: 'Escudero Fiel',
    astralShards: 30,
    gold: 15000,
  },
  {
    level: 5,
    requiredPoints: 7500,
    label: 'Hermano de Armas',
    astralShards: 40,
    summonCrystals: 3,
  },

  // --- BLOQUE 2: LV.6 a LV.10 (Estilo Fate Bond 6-10: Fragmentos + Cristales + Reliquia de Vínculo UR) ---
  {
    level: 6,
    requiredPoints: 12000,
    label: 'Pacto de Sangre',
    astralShards: 45,
    summonCrystals: 5,
  },
  {
    level: 7,
    requiredPoints: 18000,
    label: 'Guardián del Juramento',
    astralShards: 60,
    summonCrystals: 8,
  },
  {
    level: 8,
    requiredPoints: 26000,
    label: 'Alma Gemela',
    astralShards: 75,
    summonCrystals: 12,
  },
  {
    level: 9,
    requiredPoints: 36000,
    label: 'Leyenda Compartida',
    astralShards: 90,
    summonCrystals: 18,
    tieflingTickets: 1,
  },
  {
    level: 10,
    requiredPoints: 50000,
    label: 'Vínculo Eterno',
    astralShards: 120,
    summonCrystals: 30,
    badgeTitle: 'Corazón Dorado',
    bondRelic: true,
  },
];

export const MAX_AFFINITY_LEVEL = AFFINITY_MILESTONES.length;

/** Devuelve el bloque activo de 5 niveles (LV.1-5 o LV.6-10 cuando ya alcanzaste y reclamaste LV.5). */
export const getActiveAffinityTier = (progress: HeroAffinityProgress) => {
  const tier1 = AFFINITY_MILESTONES.slice(0, 5);
  const tier2 = AFFINITY_MILESTONES.slice(5, 10);
  const tier1MaxPts = tier1[tier1.length - 1].requiredPoints;
  const hasUnclaimedTier1 = tier1.some(
    (m) => progress.points >= m.requiredPoints && !progress.claimedLevels.includes(m.level)
  );
  const isTier2 = progress.points >= tier1MaxPts && !hasUnclaimedTier1;

  if (isTier2) {
    return {
      tier: 2 as const,
      milestones: tier2,
      tierStartPoints: tier1MaxPts,
      tierEndPoints: tier2[tier2.length - 1].requiredPoints,
    };
  }
  return {
    tier: 1 as const,
    milestones: tier1,
    tierStartPoints: 0,
    tierEndPoints: tier1MaxPts,
  };
};

const DEFAULT_FAVORITE_FOOD: HeroFavoriteFood = {
  recipeKey: 'ing_carne_roja__ing_harina_trigo__ing_patata_montana',
  dishName: 'Steak & Chips Clásico',
  dishIcon: '/assets/items/food_steak_chips.webp',
  ingredients: ['Ternera', 'Harina de Trigo', 'Patata'],
  tavernQuote: 'Nada como descansar un rato junto al fuego de Icespear antes de la próxima expedición.',
  favoriteReaction: '¡Justo mi plato favorito! Me has alegrado el día entero.',
  normalReaction: '¡Mmm, está delicioso! Muchas gracias por acordarte de mí.',
  bondTitle: 'Juramento de Taberna',
};

export const HERO_FAVORITE_FOODS: Record<string, HeroFavoriteFood> = {
  magordito: {
    recipeKey: 'ing_lomo_jabali__ing_mantequilla_salada__ing_setas_cueva',
    dishName: 'Boeuf Bourguignon con Setas',
    dishIcon: '/assets/items/food_bourguignon.webp',
    ingredients: ['Chuletón de Jabalí', 'Mantequilla Salada', 'Setas'],
    tavernQuote: 'El fuego de esta taberna calma incluso el frío del vacío oscuro. ¿Traes algo contundente?',
    favoriteReaction: '¡Boeuf Bourguignon con setas! Sabes perfectamente cómo complacer a un Nigromante Colosal.',
    normalReaction: 'No está nada mal... mis fuerzas oscuras lo agradecen.',
    bondTitle: 'Pacto del Vacío',
  },
  arlem_diaz: {
    recipeKey: 'ing_ajo_silvestre__ing_mantequilla_salada__ing_pan_rustico',
    dishName: 'Pan de Ajo Tostado al Horno',
    dishIcon: '/assets/items/panes_de_ajo.webp',
    ingredients: ['Ajo', 'Mantequilla Salada', 'Pan Rústico'],
    tavernQuote: 'He afinado el laúd toda la tarde. Con un buen bocado crujiente compondré nuestra mejor balada.',
    favoriteReaction: '¡Pan de ajo recién horneado! Te juro que te dedicaré una serenata entera.',
    normalReaction: '¡Qué buen detalle! Un bardo nunca rechaza un plato caliente.',
    bondTitle: 'Musa del Trovador',
  },
  pepe_loux: {
    recipeKey: 'ing_carne_roja__ing_harina_trigo__ing_patata_montana',
    dishName: 'Steak & Chips Clásico',
    dishIcon: '/assets/items/food_steak_chips.webp',
    ingredients: ['Ternera', 'Harina de Trigo', 'Patata'],
    tavernQuote: '¡Bwahaha! Un enano no templa acero ni pelea con el estómago vacío. ¡Siéntate conmigo!',
    favoriteReaction: '¡POR LAS BARBAS DE EREBOR! ¡Steak & Chips en su punto! ¡Brindemos!',
    normalReaction: '¡Ja! Buena cocina de taberna, sí señor.',
    bondTitle: 'Hermano de la Forja',
  },
  kairon: {
    recipeKey: 'ing_arroz_grano__ing_sal_glacial__ing_salmon_helado',
    dishName: 'Sushi Nigiri de Salmón',
    dishIcon: '/assets/items/salmon_dishes/salmon_ing_arroz_grano__ing_sal_glacial__ing_salmon_helado.webp',
    ingredients: ['Arroz', 'Sal Marina', 'Salmón'],
    tavernQuote: 'Mantener el equilibrio entre combate y reposo afila tanto la hoja como la mente.',
    favoriteReaction: 'Sushi de salmón... corte limpio y sabor preciso. Te has superado.',
    normalReaction: 'Agradezco el gesto. Me vendrá bien para recuperar energías.',
    bondTitle: 'Filo del Amanecer',
  },
  el_baron: {
    recipeKey: 'ing_cangrejo_cueva__ing_mantequilla_salada__ing_queso_cabra',
    dishName: 'Cangrejo Thermidor Gratinado',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_mantequilla_salada__ing_queso_cabra.webp',
    ingredients: ['Cangrejo', 'Mantequilla Salada', 'Queso Curado'],
    tavernQuote: 'Los negocios del Mercado Negro pueden esperar una copa... si la compañía merece la pena.',
    favoriteReaction: '¡Cangrejo Thermidor! Por fin alguien con paladar refinado en este antro.',
    normalReaction: 'Aceptable. Consideraré esto un buen gesto diplomático.',
    bondTitle: 'Socio de Honor',
  },
  aeliana: {
    recipeKey: 'ing_leche_fresca__ing_mantequilla_salada__ing_queso_cabra',
    dishName: 'Fondue Suiza de Queso Fundido',
    dishIcon: '/assets/items/food_fondue.webp',
    ingredients: ['Leche Fresca', 'Mantequilla Salada', 'Queso Curado'],
    tavernQuote: 'Las estrellas también descansan bajo el techo de una taberna cálida.',
    favoriteReaction: '¡Fondue de queso fundido! Es tan reconfortante como un cielo despejado.',
    normalReaction: 'Qué delicia, muchas gracias por compartirlo conmigo.',
    bondTitle: 'Estrella Gemela',
  },
  prometeo: {
    recipeKey: 'ing_especias_dragon__ing_hortalizas_huerto__ing_larvas_araknoide',
    dishName: 'Wok Crujiente de Verduras Picantes',
    dishIcon: '/assets/items/food_larvas_crujientes.webp',
    ingredients: ['Guindilla y Pimentón', 'Verduras de Huerta', 'Larvas Crujientes'],
    tavernQuote: 'Esta chimenea tiene buena llama... aunque le falta un poco de fuego verde.',
    favoriteReaction: '¡Wok picante a fuego vivo! ¡Así me gusta, que arda en el paladar!',
    normalReaction: 'Está bueno, aunque yo le habría echado un toque de guindilla.',
    bondTitle: 'Llama Compartida',
  },
  edacorn: {
    recipeKey: 'ing_carne_roja__ing_harina_trigo__ing_queso_cabra',
    dishName: 'Lasaña Boloñesa Gratinada',
    dishIcon: '/assets/items/food_lasana.webp',
    ingredients: ['Ternera', 'Harina de Trigo', 'Queso Curado'],
    tavernQuote: 'Desde este rincón vigilo todas las puertas... incluso un pícaro de Caldo de Dragón necesita un respiro.',
    favoriteReaction: '¡Lasaña gratinada! Con esto puedo colarme en diez fortalezas seguidas.',
    normalReaction: 'Gracias, camarada. Un gran detalle.',
    bondTitle: 'Sombra de Caldo de Dragón',
  },
  roxanne: {
    recipeKey: 'ing_harina_trigo__ing_leche_fresca__ing_sal_glacial',
    dishName: 'Tortitas Clásicas (Pancakes)',
    dishIcon: '/assets/items/tortitas.webp',
    ingredients: ['Harina de Trigo', 'Leche Fresca', 'Sal Marina'],
    tavernQuote: '¿Una velada tranquila en la taberna? Si traes algo dulce, me quedo toda la noche.',
    favoriteReaction: '¡Tortitas recién hechas! Sabía que tenías un gusto exquisito.',
    normalReaction: '¡Qué encanto eres! Está riquísimo.',
    bondTitle: 'Encanto Nocturno',
  },
  ragnavaldr: {
    recipeKey: 'ing_harina_trigo__ing_patata_montana__ing_salmon_helado',
    dishName: 'Fish & Chips de Salmón',
    dishIcon: '/assets/items/salmon_dishes/salmon_ing_harina_trigo__ing_patata_montana__ing_salmon_helado.webp',
    ingredients: ['Harina de Trigo', 'Patata', 'Salmón'],
    tavernQuote: 'El viento del norte aúlla afuera, pero aquí dentro huele a festín.',
    favoriteReaction: '¡Salmón crujiente con patatas! Digno de un banquete de los clanes del hielo.',
    normalReaction: 'Buen sustento para la cacería. Te lo agradezco.',
    bondTitle: 'Sangre del Norte',
  },
  smurph_draco: {
    recipeKey: 'ing_carne_devorador__ing_harina_trigo__ing_huevos_corral',
    dishName: 'Milanesa Empanada Tradicional',
    dishIcon: '/assets/items/food_devorador_empanada.webp',
    ingredients: ['Solomillo de Caza Mayor', 'Harina de Trigo', 'Huevos de Granja'],
    tavernQuote: 'Volar todo el día sobre las montañas abre un apetito dracónico.',
    favoriteReaction: '¡Milanesa dorada y crujiente! ¡Mi aliento de rayo chisporrotea de alegría!',
    normalReaction: '¡Mmm, qué buen bocado! Gracias, amigo.',
    bondTitle: 'Ala de la Tormenta',
  },
  arthorius: {
    recipeKey: 'ing_huevos_corral__ing_pan_rustico__ing_patata_montana',
    dishName: 'Huevos Rotos con Patatas y Pan',
    dishIcon: '/assets/items/food_eggs_chips.webp',
    ingredients: ['Huevos de Granja', 'Pan Rústico', 'Patata'],
    tavernQuote: 'Un caballero siempre honra la mesa compartida con su escuadrón.',
    favoriteReaction: '¡Huevos rotos con pan rústico! Sencillo, noble y delicioso.',
    normalReaction: 'Un plato digno de la mesa real. Gracias.',
    bondTitle: 'Honor del Bastión',
  },
  chispo_deez: {
    recipeKey: 'ing_carne_ahumada__ing_harina_trigo__ing_hortalizas_huerto',
    dishName: 'Ramen Casero de Caldo Curado',
    dishIcon: '/assets/items/ramen.webp',
    ingredients: ['Carne Curada', 'Harina de Trigo', 'Verduras de Huerta'],
    tavernQuote: 'Que la luz bendiga este refugio... y el caldo que hierve en el fogón.',
    favoriteReaction: '¡Ramen caliente de caldo curado! Reconforta el cuerpo y el espíritu.',
    normalReaction: '¡Bendito sea el cocinero! Muchas gracias.',
    bondTitle: 'Luz de la Catedral',
  },
  giovani: {
    recipeKey: 'ing_cangrejo_cueva__ing_harina_trigo__ing_huevos_corral',
    dishName: 'Quiche de Cangrejo y Huevo',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_harina_trigo__ing_huevos_corral.webp',
    ingredients: ['Cangrejo', 'Harina de Trigo', 'Huevos de Granja'],
    tavernQuote: 'Desde este rincón se escuchan los mejores secretos de toda Icespear.',
    favoriteReaction: '¡Quiche de cangrejo! Nunca subestimes el poder de un buen soborno culinario.',
    normalReaction: 'Nada mal, amigo. Me guardo un par de plumas de favor para ti.',
    bondTitle: 'Cómplice en las Sombras',
  },
  raxxar: {
    recipeKey: 'ing_cangrejo_cueva__ing_carne_roja__ing_patata_montana',
    dishName: 'Mar y Montaña de Ternera y Cangrejo',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_carne_roja__ing_patata_montana.webp',
    ingredients: ['Cangrejo', 'Ternera', 'Patata'],
    tavernQuote: 'La arena espera, pero nadie entra al coliseo sin antes llenar la panza.',
    favoriteReaction: '¡Mar y Montaña! ¡Esto sí es comida de campeones de la arena!',
    normalReaction: '¡Ja! Buen combustible para el próximo combate.',
    bondTitle: 'Campeón del Pacto',
  },
  barled: {
    recipeKey: 'ing_especias_dragon__ing_sal_glacial__ing_salmon_helado',
    dishName: 'Ceviche Picante de Salmón',
    dishIcon: '/assets/items/salmon_dishes/salmon_ing_especias_dragon__ing_sal_glacial__ing_salmon_helado.webp',
    ingredients: ['Guindilla y Pimentón', 'Sal Marina', 'Salmón'],
    tavernQuote: 'Una sonrisa, una moneda al aire y un buen trago: el destino siempre nos sonríe.',
    favoriteReaction: '¡Ceviche picante de salmón! Fresco, atrevido y con chispa, justo como yo.',
    normalReaction: '¡Oh, qué amable! Me debes una historia para acompañar esto.',
    bondTitle: 'Sonrisa del Destino',
  },
  midas_nina: {
    recipeKey: 'ing_harina_trigo__ing_leche_fresca__ing_sal_glacial',
    dishName: 'Tortitas Clásicas (Pancakes)',
    dishIcon: '/assets/items/tortitas.webp',
    ingredients: ['Harina de Trigo', 'Leche Fresca', 'Sal Marina'],
    tavernQuote: '¡Prometo no convertir la mesa en oro... al menos mientras haya comida rica!',
    favoriteReaction: '¡SÍII! ¡Tortitas doradas! ¡Son mil veces mejores que el oro!',
    normalReaction: '¡Qué rico! ¡Gracias, gracias!',
    bondTitle: 'Corazón de Oro',
  },
  stariax: {
    recipeKey: 'ing_ajo_silvestre__ing_cangrejo_cueva__ing_especias_dragon',
    dishName: 'Cangrejo al Ajillo Picante',
    dishIcon: '/assets/items/crab_dishes/crab_ing_ajo_silvestre__ing_cangrejo_cueva__ing_especias_dragon.webp',
    ingredients: ['Ajo', 'Cangrejo', 'Guindilla y Pimentón'],
    tavernQuote: 'Silencio, filo rápido y algo con carácter en el plato.',
    favoriteReaction: '¡Cangrejo al ajillo picante! Tiene el golpe exacto que buscaba.',
    normalReaction: 'Interesante sabor. Te lo agradezco.',
    bondTitle: 'Filo del Abismo',
  },
  perseo: {
    recipeKey: 'ing_pan_rustico__ing_queso_cabra__ing_trucha_arroyo',
    dishName: 'Tosta de Trucha y Queso de Cabra',
    dishIcon: '/assets/items/trout_dishes/trout_ing_pan_rustico__ing_queso_cabra__ing_trucha_arroyo.webp',
    ingredients: ['Pan Rústico', 'Queso Curado', 'Trucha'],
    tavernQuote: 'A veces el hielo necesita el contraste del hogar para no volverse quebradizo.',
    favoriteReaction: '¡Tosta de trucha y queso! Me recuerda a los arroyos helados de mi tierra.',
    normalReaction: 'Muy bueno. Gracias por traerlo.',
    bondTitle: 'Escarcha Serena',
  },
  mongraal: {
    recipeKey: 'ing_cangrejo_cueva__ing_carne_devorador__ing_setas_cueva',
    dishName: 'Cazuela Mar y Bosque con Setas',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_carne_devorador__ing_setas_cueva.webp',
    ingredients: ['Cangrejo', 'Solomillo de Caza Mayor', 'Setas'],
    tavernQuote: 'He disparado cien flechas hoy. Me he ganado un buen plato caliente.',
    favoriteReaction: '¡Cazuela Mar y Bosque! ¡Me devuelve la puntería al instante!',
    normalReaction: '¡Buena pinta! Gracias por compartir.',
    bondTitle: 'Flecha del Coliseo',
  },
  lymeir: {
    recipeKey: 'ing_arroz_grano__ing_cangrejo_cueva__ing_huevos_corral',
    dishName: 'Arroz Frito de Cangrejo y Huevo',
    dishIcon: '/assets/items/crab_dishes/crab_ing_arroz_grano__ing_cangrejo_cueva__ing_huevos_corral.webp',
    ingredients: ['Arroz', 'Cangrejo', 'Huevos de Granja'],
    tavernQuote: 'Mi farol vigila los caminos, pero esta noche prefiero disfrutar de la buena compañía.',
    favoriteReaction: '¡Arroz frito de cangrejo! El aroma es tan brillante como mi grimorio.',
    normalReaction: '¡Qué detalle tan cálido! Muchas gracias.',
    bondTitle: 'Luz del Farol',
  },
  borroco: {
    recipeKey: 'ing_huevos_corral__ing_pan_rustico__ing_patata_montana',
    dishName: 'Huevos Rotos con Patatas y Pan',
    dishIcon: '/assets/items/food_eggs_chips.webp',
    ingredients: ['Huevos de Granja', 'Pan Rústico', 'Patata'],
    tavernQuote: 'Picar piedra da más hambre que pelear contra un dragón.',
    favoriteReaction: '¡Huevos rotos con patatas! ¡Esto levanta hasta una cantera!',
    normalReaction: '¡Bocado sólido! Gracias.',
    bondTitle: 'Roca Firme',
  },
  gromock: {
    recipeKey: 'ing_carne_devorador__ing_harina_trigo__ing_huevos_corral',
    dishName: 'Milanesa Empanada Tradicional',
    dishIcon: '/assets/items/food_devorador_empanada.webp',
    ingredients: ['Solomillo de Caza Mayor', 'Harina de Trigo', 'Huevos de Granja'],
    tavernQuote: '¡Gromock tiene hambre! Trae carne crujiente.',
    favoriteReaction: '¡CARNE CRUJIENTE! ¡Gromock te respeta para siempre!',
    normalReaction: '¡Munch! Bueno.',
    bondTitle: 'Colmillo Leal',
  },
  widow: {
    recipeKey: 'ing_cangrejo_cueva__ing_especias_dragon__ing_sal_glacial',
    dishName: 'Ceviche Picante de Cangrejo',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_especias_dragon__ing_sal_glacial.webp',
    ingredients: ['Cangrejo', 'Guindilla y Pimentón', 'Sal Marina'],
    tavernQuote: 'Un rincón tranquilo y algo con veneno... o al menos buen picante.',
    favoriteReaction: 'Ceviche picante de cangrejo... afilado y perfecto.',
    normalReaction: 'Gracias. Un gesto inesperado.',
    bondTitle: 'Red de Confianza',
  },
  sven: {
    recipeKey: 'ing_carne_roja__ing_harina_trigo__ing_patata_montana',
    dishName: 'Steak & Chips Clásico',
    dishIcon: '/assets/items/food_steak_chips.webp',
    ingredients: ['Ternera', 'Harina de Trigo', 'Patata'],
    tavernQuote: '¡Por el trueno! Nada supera un buen filete tras patrullar.',
    favoriteReaction: '¡Steak & Chips! ¡Un festín digno de la tormenta!',
    normalReaction: '¡Gracias, camarada!',
    bondTitle: 'Trueno Hermano',
  },
  onan: {
    recipeKey: 'ing_lomo_jabali__ing_mantequilla_salada__ing_setas_cueva',
    dishName: 'Boeuf Bourguignon con Setas',
    dishIcon: '/assets/items/food_bourguignon.webp',
    ingredients: ['Chuletón de Jabalí', 'Mantequilla Salada', 'Setas'],
    tavernQuote: 'Pocas palabras, buen guiso y una mesa firme.',
    favoriteReaction: 'Un guiso espeso con setas... exactamente lo que necesitaba.',
    normalReaction: 'Se agradece.',
    bondTitle: 'Muro de Hierro',
  },
  kurogame: {
    recipeKey: 'ing_cangrejo_cueva__ing_mantequilla_salada__ing_pan_rustico',
    dishName: 'Crab Roll en Pan Tostado',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_mantequilla_salada__ing_pan_rustico.webp',
    ingredients: ['Cangrejo', 'Mantequilla Salada', 'Pan Rústico'],
    tavernQuote: 'El frío de la tundra se olvida rápido con buena comida.',
    favoriteReaction: '¡Crab Roll recién tostado! ¡Mi rugido retumba de gusto!',
    normalReaction: '¡Buen plato! Gracias.',
    bondTitle: 'Garra Glacial',
  },
  kaladin: {
    recipeKey: 'ing_carne_ahumada__ing_harina_trigo__ing_hortalizas_huerto',
    dishName: 'Ramen Casero de Caldo Curado',
    dishIcon: '/assets/items/ramen.webp',
    ingredients: ['Carne Curada', 'Harina de Trigo', 'Verduras de Huerta'],
    tavernQuote: 'Los vientos calman cuando uno comparte techo con amigos.',
    favoriteReaction: '¡Ramen caliente! Me devuelve el aliento tras cualquier tormenta.',
    normalReaction: 'Gracias, de verdad.',
    bondTitle: 'Viento Fiel',
  },
  alma_fellas: {
    recipeKey: 'ing_cangrejo_cueva__ing_mantequilla_salada__ing_pan_rustico',
    dishName: 'Crab Roll en Pan Tostado',
    dishIcon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_mantequilla_salada__ing_pan_rustico.webp',
    ingredients: ['Cangrejo', 'Mantequilla Salada', 'Pan Rústico'],
    tavernQuote: '¿Qué se cuece hoy por la taberna? Mis plumas captan aroma de fiesta.',
    favoriteReaction: '¡Crab Roll! ¡Rápido, crujiente y perfecto para el camino!',
    normalReaction: '¡Riquísimo! Gracias.',
    bondTitle: 'Pluma Veloz',
  },
  whisky: {
    recipeKey: 'ing_leche_fresca__ing_mantequilla_salada__ing_queso_cabra',
    dishName: 'Fondue Suiza de Queso Fundido',
    dishIcon: '/assets/items/food_fondue.webp',
    ingredients: ['Leche Fresca', 'Mantequilla Salada', 'Queso Curado'],
    tavernQuote: 'El conocimiento es vasto, pero el buen queso es sabiduría pura.',
    favoriteReaction: '¡Fondue de queso! Una obra maestra digna del Códice Estelar.',
    normalReaction: 'Excelente elección. Gracias.',
    bondTitle: 'Sabio de Mesa',
  },
};

export const getHeroFavoriteFood = (heroId: string): HeroFavoriteFood =>
  HERO_FAVORITE_FOODS[heroId] ?? DEFAULT_FAVORITE_FOOD;

const normalizeText = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/** Comprueba si un plato cocinado del inventario coincide con la comida favorita del héroe. */
export const isFavoriteDishForHero = (
  heroId: string,
  item: Pick<ShelfItem, 'id' | 'name'>
): boolean => {
  const fav = getHeroFavoriteFood(heroId);
  const itemId = (item.id || '').toLowerCase();
  const favKey = fav.recipeKey.toLowerCase();
  if (itemId.includes(favKey)) return true;
  if (normalizeText(item.name) === normalizeText(fav.dishName)) return true;
  return false;
};

/** Calcula los puntos de afinidad que otorga un plato al héroe. */
export const getDishAffinityPoints = (
  heroId: string,
  item: Pick<ShelfItem, 'id' | 'name' | 'rarity'>
): { points: number; isFavorite: boolean } => {
  const isFav = isFavoriteDishForHero(heroId, item);
  if (isFav) {
    return { points: 1200, isFavorite: true };
  }
  const baseByRarity: Record<string, number> = {
    R: 150,
    SR: 250,
    SSR: 400,
    UR: 600,
  };
  return {
    points: baseByRarity[item.rarity] ?? 200,
    isFavorite: false,
  };
};

/** Calcula el nivel de afinidad actual (0..5) y progreso hacia el siguiente nivel. */
export const getAffinityLevelInfo = (points: number) => {
  const safePts = Math.max(0, Math.floor(points || 0));
  let level = 0;
  for (const m of AFFINITY_MILESTONES) {
    if (safePts >= m.requiredPoints) {
      level = m.level;
    } else {
      break;
    }
  }
  const isMax = level >= MAX_AFFINITY_LEVEL;
  const prevThreshold = level > 0 ? AFFINITY_MILESTONES[level - 1].requiredPoints : 0;
  const nextMilestone = isMax ? AFFINITY_MILESTONES[MAX_AFFINITY_LEVEL - 1] : AFFINITY_MILESTONES[level];
  const nextThreshold = nextMilestone.requiredPoints;
  const span = Math.max(1, nextThreshold - prevThreshold);
  const currentInLevel = isMax ? span : Math.max(0, safePts - prevThreshold);
  const pct = isMax ? 100 : Math.min(100, Math.round((currentInLevel / span) * 100));

  return {
    level,
    maxLevel: MAX_AFFINITY_LEVEL,
    points: safePts,
    prevThreshold,
    nextThreshold,
    pct,
    isMax,
  };
};

export const loadAllHeroAffinity = (): HeroAffinityMap =>
  safeGetJSON<HeroAffinityMap>(HERO_AFFINITY_STORAGE_KEY, {});

export const saveAllHeroAffinity = (map: HeroAffinityMap) => {
  safeSetJSONDeferred(HERO_AFFINITY_STORAGE_KEY, map);
};

export const getHeroAffinityProgress = (
  map: HeroAffinityMap,
  heroId: string
): HeroAffinityProgress => {
  const entry = map[heroId];
  return {
    points: Math.max(0, Math.floor(entry?.points ?? 0)),
    claimedLevels: Array.isArray(entry?.claimedLevels) ? entry.claimedLevels : [],
    giftedCount: Math.max(0, Math.floor(entry?.giftedCount ?? 0)),
    dailyTalkDate: entry?.dailyTalkDate,
    dailyTalkCount: Math.max(0, Math.floor(entry?.dailyTalkCount ?? 0)),
    lastTalkIndex: entry?.lastTalkIndex,
  };
};

export const getClaimableAffinityCount = (
  progress: HeroAffinityProgress
): number => {
  const { level } = getAffinityLevelInfo(progress.points);
  let count = 0;
  for (let lv = 1; lv <= level; lv += 1) {
    if (!progress.claimedLevels.includes(lv)) count += 1;
  }
  return count;
};

/** Ordena los hasta 3 héroes visitantes para que Magordito, Arlem y Pepe Loux ocupen su asiento exclusivo si están presentes. */
export const arrangeTavernSeats = (heroIds: string[]): (string | null)[] => {
  const unique = Array.from(new Set(heroIds)).slice(0, 3);
  const seats: (string | null)[] = [null, null, null];
  const remaining: string[] = [];

  // Seat 0 = mesa izquierda (Magordito), Seat 1 = barra centro (Arlem Díaz), Seat 2 = taburete derecho (Pepe Loux)
  const preferredSeat: Record<string, number> = {
    magordito: 0,
    arlem_diaz: 1,
    pepe_loux: 2,
  };

  for (const id of unique) {
    const pref = preferredSeat[id];
    if (pref !== undefined && seats[pref] === null) {
      seats[pref] = id;
    } else {
      remaining.push(id);
    }
  }

  for (const id of remaining) {
    const emptyIdx = seats.findIndex((s) => s === null);
    if (emptyIdx !== -1) seats[emptyIdx] = id;
  }

  return seats;
};

const TAVERN_ROTATION_MS = 30 * 60 * 1000; // 30 minutos

/** Devuelve hasta 3 héroes desbloqueados sentados actualmente en la taberna. */
export const loadOrPickTavernVisitors = (unlockedHeroIds: string[]): string[] => {
  if (unlockedHeroIds.length === 0) return [];
  const allowed = new Set(unlockedHeroIds);
  const saved = safeGetJSON<TavernVisitorState | null>(TAVERN_VISITORS_STORAGE_KEY, null);
  const now = Date.now();

  if (
    saved &&
    Array.isArray(saved.heroIds) &&
    saved.heroIds.length > 0 &&
    now - (saved.updatedAt || 0) < TAVERN_ROTATION_MS
  ) {
    const valid = saved.heroIds.filter((id) => allowed.has(id)).slice(0, 3);
    if (valid.length === Math.min(3, unlockedHeroIds.length)) {
      return valid;
    }
  }

  // Por defecto al entrar por primera vez, priorizamos el trío clásico si está desbloqueado, completando con otros héroes
  const classic = ['magordito', 'arlem_diaz', 'pepe_loux'].filter((id) => allowed.has(id));
  const pool = unlockedHeroIds.filter((id) => !classic.includes(id));
  const picked = [...classic];
  while (picked.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  const finalIds = picked.slice(0, 3);
  safeSetJSONDeferred(TAVERN_VISITORS_STORAGE_KEY, { heroIds: finalIds, updatedAt: now });
  return finalIds;
};

/** Rota manualmente los hasta 3 héroes sentados en la taberna priorizando otros héroes desbloqueados. */
export const rotateTavernVisitors = (
  unlockedHeroIds: string[],
  currentIds: string[]
): string[] => {
  if (unlockedHeroIds.length === 0) return [];
  const targetCount = Math.min(3, unlockedHeroIds.length);
  const currentSet = new Set(currentIds);
  const others = unlockedHeroIds.filter((id) => !currentSet.has(id));
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const picked = shuffle(others).slice(0, targetCount);
  if (picked.length < targetCount) {
    const fallback = shuffle(unlockedHeroIds.filter((id) => !picked.includes(id)));
    picked.push(...fallback.slice(0, targetCount - picked.length));
  }

  safeSetJSONDeferred(TAVERN_VISITORS_STORAGE_KEY, {
    heroIds: picked,
    updatedAt: Date.now(),
  });
  return picked;
};

/* ============================================================================
 * DIÁLOGOS ESTILO FATE/GRAND ORDER (My Room / Vínculo Nv. 1-5 / Interacciones)
 * ============================================================================ */

export type HeroDialogueCategory = 'conversacion' | 'vinculo' | 'especial';

export interface HeroDialogueLine {
  id: string;
  title: string;
  category: HeroDialogueCategory;
  text: string;
  unlocked: boolean;
  unlockHint?: string;
  requiredBondLevel?: number;
  requiredAllyId?: string;
  requiredAllyName?: string;
}

interface HeroBespokeDialogues {
  conv1: string;
  conv2: string;
  conv3: string;
  likes: string;
  dislikes: string;
  allyId: string;
  allyName: string;
  allyLine: string;
  bond1: string;
  bond2: string;
  bond3: string;
  bond4: string;
  bond5: string;
  birthday: string;
}

const BESPOKE_HERO_DIALOGUES: Record<string, Partial<HeroBespokeDialogues>> = {
  magordito: {
    conv1: "¿'Magordito'? Un viejo apodo irónico para despistar a los incautos antes de que prueben mis artes oscuras.",
    conv2: 'La nigromancia exige una voluntad inquebrantable. Dominar la energía del vacío no es un juego de niños.',
    conv3: 'Si los bandidos o los orcos causan problemas en las afueras, avísame. Mis rayos necróticos tienen hambre.',
    dislikes: 'Los fanfarrones que subestiman el poder de la muerte... y la sopa fría.',
    allyId: 'arlem_diaz',
    allyName: 'Arlem Díaz',
    allyLine: '¿Arlem? Ese bardo toca demasiado alto cuando intento meditar... pero reconozco que sus baladas nos han salvado el pellejo más de una vez.',
    bond1: 'No te acerques demasiado a mi aura oscura... bueno, contigo parece que el vacío no ruge tan fuerte.',
    bond2: 'Empiezo a entender por qué tantos guerreros deciden seguir tus órdenes. Tienes agallas.',
    bond3: 'Si alguna vez caes en combate, no dejaré que la muerte te reclame. Ese es mi privilegio como nigromante.',
    bond4: 'He caminado solo entre sombras durante años, pero sentarme a tu mesa en Icespear... ya no me resulta extraño.',
    bond5: 'Mi poder, mi pacto y el Fragmento del Dios Oscuro te pertenecen hasta el fin de los tiempos. Brinda conmigo, compañero eterno.',
  },
  arlem_diaz: {
    conv1: 'Una buena balada junto al fuego cura más rápido que cualquier pócima de alquimista.',
    conv2: 'He afinado el laúd toda la tarde. Cuando quieras volver al combate, mi Inspiración está lista.',
    conv3: 'Mi familia nunca apostó por mí... mejor así. Ahora escribo mi propia leyenda junto a Caldo de Dragón.',
    dislikes: 'Las puertas cerradas, los sermones interminables y las cuerdas desafinadas.',
    allyId: 'pepe_loux',
    allyName: 'Pepe Loux',
    allyLine: '¡Pepe Loux! Si quieres ver a un enano feliz, ponle una jarra helada delante y pídele que cante el coro conmigo.',
    bond1: '¿Te quedas a escuchar un acorde más? Prometo no tocar ninguna canción triste esta noche.',
    bond2: 'Sabes, antes tocaba solo para olvidar mis problemas. Ahora toco porque merece la pena recordar cada batalla contigo.',
    bond3: 'He compuesto una estrofa dedicada a tu estrategia. Todavía le falta el estribillo, pero ya suena épica.',
    bond4: 'Gracias por no juzgarme por mi pasado. En este escuadrón por fin siento que tengo un hogar de verdad.',
    bond5: 'Cuando terminen todas estas guerras, escribiré la gran epopeya de nuestro viaje... y tú serás el primer verso de cada canción.',
  },
  pepe_loux: {
    conv1: '¡Bwahaha! Esta cerveza de Icespear está tan fría que templa el acero mejor que el agua de Erebor.',
    conv2: 'Mi hacha está afilada y el crisol de oro fundido listo para la próxima batalla. ¡Salud!',
    conv3: 'La Casa Loux siempre cumple su palabra: si decimos que resistiremos la línea, ni un dragón nos mueve.',
    dislikes: 'El acero mal forjado, las jarras vacías y los cobardes que huyen del frente.',
    allyId: 'magordito',
    allyName: 'Magordito',
    allyLine: 'Ese grandullón de Magordito parece gruñón, ¡pero bebe como un enano y aguanta golpes como una montaña!',
    bond1: '¡Ja! Me caes bien. Si algún día necesitas reparar tu armadura, la forja de la Casa Loux está abierta.',
    bond2: 'Pocos líderes se sientan a brindar con sus tropas después del combate. Eso dice mucho de ti.',
    bond3: 'Te he reservado el mejor taburete de la barra. Aquí nadie toca tu jarra mientras yo vigile.',
    bond4: 'En mi clan solo compartimos el oro de Erebor con la familia... y ya te considero uno de los míos.',
    bond5: '¡Por las barbas de mis ancestros! Mi escudo, mi hacha y el honor de la Casa Loux estarán a tu lado hasta el último aliento.',
  },
  perseo: {
    conv1: 'El hielo no es crueldad; es calma absoluta en medio del caos.',
    conv2: 'Observa el filo de escarcha: un movimiento innecesario y se quiebra; un corte preciso y decide la batalla.',
    conv3: 'Los Portadores de Marcas cargamos un peso antiguo, pero contigo el camino parece más claro.',
    dislikes: 'El ruido sin sentido y el fuego descontrolado que arruina la concentración.',
    allyId: 'prometeo',
    allyName: 'Prometeo',
    allyLine: 'Prometeo... fuego verde contra mi hielo glacial. Discutimos cada cinco minutos, pero cuando atacamos juntos nadie resiste.',
    bond1: 'No te preocupes por el frío que desprendo. Aprenderé a contenerlo cuando estés cerca.',
    bond2: 'Has demostrado paciencia incluso cuando las cosas se tuercen. Es una virtud rara.',
    bond3: 'A veces pienso que el calor de esta taberna me recuerda a un hogar que creía haber olvidado.',
    bond4: 'Si alguna tormenta amenaza con congelar tu voluntad, dejaré que mi hielo cargue con el golpe por ti.',
    bond5: 'Incluso el glaciar más antiguo se rinde ante una luz constante. Mi lealtad es tuya, sin condiciones ni grietas.',
  },
  prometeo: {
    conv1: '¡Fuego verde! Quema más rápido, brilla más fuerte y deja a los enemigos sin saber qué les golpeó.',
    conv2: 'Si el plan falla, siempre queda la opción B: una Bola de Fuego bien colocada.',
    conv3: 'Esta chimenea no está mal, pero dame cinco segundos y te la dejo al rojo blanco.',
    dislikes: 'La humedad, los aguafiestas y quedarme sin blanco al que lanzar chispas.',
    allyId: 'perseo',
    allyName: 'Perseo',
    allyLine: '¡Ja! ¿Perseo? Todo hielo y seriedad. Pero oye, cuando me cubre la espalda con escarcha es un crack.',
    bond1: 'Oye, tienes buena chispa. Me gusta cómo diriges las peleas.',
    bond2: 'Contigo no hay aburrimiento: cada misión arde como una buena fogata.',
    bond3: 'Te confieso algo: a veces temía quemar a los que me importaban... pero tú nunca retrocedes.',
    bond4: 'Mientras tú marques el objetivo, yo encenderé el cielo entero para despejarte el paso.',
    bond5: '¡Somos fuego imparable! Prometo mantener viva esta llama a tu lado pase lo que pase.',
  },
  edacorn: {
    conv1: 'Un buen pícaro no necesita hacer ruido para decidir una batalla.',
    conv2: 'En Caldo de Dragón siempre reviso las trampas y las cerraduras antes de que los demás entren.',
    conv3: 'Si ves una sombra moverse junto al enemigo, tranquilo: soy yo cubriéndote el flanco.',
    dislikes: 'Las alarmas ruidosas, las trampas mal hechas y las traiciones.',
    allyId: 'arlem_diaz',
    allyName: 'Arlem Díaz',
    allyLine: 'Arlem arma demasiado jaleo con su laúd... perfecto para distraer a los guardias mientras yo hago mi trabajo.',
    bond1: 'Tienes buen ojo para el sigilo. Será un placer trabajar contigo en Caldo de Dragón.',
    bond2: 'He visto a muchos líderes caer en trampas obvias, pero tú siempre lees la jugada a tiempo.',
    bond3: 'No tienes que vigilar tu espalda: de las sombras me encargo yo.',
    bond4: 'A tu lado siento que Caldo de Dragón es mucho más que un escuadrón; es mi verdadera familia.',
    bond5: 'Donde haya una cerradura imposible o un enemigo intocable, mi filo abrirá el camino para ti.',
  },
  kairon: {
    conv1: 'Dos disparos certeros, un corte astral limpio. Sin desperdicio.',
    conv2: 'En Edo aprendí que el verdadero guerrero escucha el silencio antes de desenfundar.',
    conv3: 'Mantén tus armas limpias y tus aliados cerca; esa es la única regla que nunca falla.',
    dislikes: 'La imprudencia y las peleas sin honor.',
    allyId: 'el_baron',
    allyName: 'El Barón',
    allyLine: 'El Barón juega con tratos oscuros... no comparto sus métodos, pero reconozco que conoce cada sombra de este mundo.',
    bond1: 'Tienes buen ojo táctico. Me alegra cruzar espadas en tu bando.',
    bond2: 'Cada combate contigo perfecciona mi técnica un poco más.',
    bond3: 'Pocos logran seguir el ritmo de mi Acero Astral. Tú lo haces sin pestañear.',
    bond4: 'Cuando termine esta era de caos, me gustaría caminar contigo bajo los cerezos en paz.',
    bond5: 'Mi hoja y mi honor responden únicamente a tu llamada. Donde tú vayas, iré yo.',
  },
};

const ALLY_FALLBACK_PAIRS: Record<string, { id: string; name: string }> = {
  el_baron: { id: 'kairon', name: 'Kairon' },
  roxanne: { id: 'barled', name: 'Barled' },
  barled: { id: 'roxanne', name: 'Roxanne' },
  ragnavaldr: { id: 'edacorn', name: 'Edacorn' },
  smurph_draco: { id: 'chispo_deez', name: 'Chispo Deez' },
  chispo_deez: { id: 'smurph_draco', name: 'Smurph Draco' },
  giovani: { id: 'stariax', name: 'Stariax' },
  stariax: { id: 'giovani', name: 'Giovani Vázquez' },
  midas_nina: { id: 'raxxar', name: 'Raxxar' },
  raxxar: { id: 'midas_nina', name: 'Midas Niña' },
  mongraal: { id: 'lymeir', name: 'Lymeir' },
  lymeir: { id: 'mongraal', name: 'Mongraal' },
};

/** Construye la lista completa de diálogos estilo Fate/Grand Order para cualquier héroe. */
export const getHeroDialogues = (
  hero: {
    id: string;
    name: string;
    title: string;
    heroClass: string;
    alliance: string;
    quote: string;
  },
  ownedHeroIds: Set<string>,
  affinityLevel: number
): HeroDialogueLine[] => {
  const fav = getHeroFavoriteFood(hero.id);
  const custom = BESPOKE_HERO_DIALOGUES[hero.id] ?? {};
  const allyFallback = ALLY_FALLBACK_PAIRS[hero.id] ?? {
    id: 'arlem_diaz',
    name: 'Arlem Díaz',
  };
  const allyId = custom.allyId ?? allyFallback.id;
  const allyName = custom.allyName ?? allyFallback.name;
  const hasAlly = allyId === hero.id ? true : ownedHeroIds.has(allyId);

  const lines: HeroDialogueLine[] = [
    // --- CONVERSACIÓN (My Room) ---
    {
      id: 'conv_1',
      title: 'Conversación 1',
      category: 'conversacion',
      text: custom.conv1 ?? fav.tavernQuote,
      unlocked: true,
    },
    {
      id: 'conv_2',
      title: 'Conversación 2',
      category: 'conversacion',
      text:
        custom.conv2 ??
        `Como ${hero.heroClass} de ${hero.alliance}, nunca descuido mi preparación. Cuando des la señal, entraré en acción.`,
      unlocked: true,
    },
    {
      id: 'conv_3',
      title: 'Conversación 3',
      category: 'conversacion',
      text:
        custom.conv3 ??
        'Esta taberna tiene algo especial: por muy dura que haya sido la batalla, aquí siempre recuperamos el ánimo.',
      unlocked: true,
    },
    {
      id: 'likes',
      title: 'Lo que le gusta',
      category: 'conversacion',
      text:
        custom.likes ??
        `¿Qué me gusta? Sin dudarlo, un buen plato de ${fav.dishName} recién hecho después de una victoria.`,
      unlocked: true,
    },
    {
      id: 'dislikes',
      title: 'Lo que detesta',
      category: 'conversacion',
      text:
        custom.dislikes ??
        'Las traiciones, las emboscadas cobardes y quedarme sin nada bueno que comer tras una misión larga.',
      unlocked: true,
    },
    {
      id: 'ally_interaction',
      title: `Sobre ${allyName}`,
      category: 'conversacion',
      text:
        custom.allyLine ??
        `¿${allyName}? Es un compañero formidable. Cuando luchamos codo con codo en el mismo escuadrón, nadie nos detiene.`,
      unlocked: hasAlly,
      unlockHint: hasAlly ? undefined : `Requiere tener a ${allyName}`,
      requiredAllyId: allyId,
      requiredAllyName: allyName,
    },

    // --- VÍNCULO (Bond Lv. 1 -> Lv. 5) ---
    {
      id: 'bond_1',
      title: 'Vínculo Nv. 1',
      category: 'vinculo',
      text:
        custom.bond1 ??
        'Todavía nos estamos conociendo, pero ya veo que sabes cuidar de tu escuadrón.',
      unlocked: affinityLevel >= 1,
      unlockHint: 'Afinidad Nv. 1',
      requiredBondLevel: 1,
    },
    {
      id: 'bond_2',
      title: 'Vínculo Nv. 2',
      category: 'vinculo',
      text:
        custom.bond2 ??
        'Me alegra compartir mesa contigo en Icespear. Contigo las misiones difíciles parecen mucho más llevaderas.',
      unlocked: affinityLevel >= 2,
      unlockHint: 'Afinidad Nv. 2',
      requiredBondLevel: 2,
    },
    {
      id: 'bond_3',
      title: 'Vínculo Nv. 3',
      category: 'vinculo',
      text:
        custom.bond3 ??
        'Puedes contar conmigo incluso cuando el panorama parezca imposible. No pienso dar un paso atrás.',
      unlocked: affinityLevel >= 3,
      unlockHint: 'Afinidad Nv. 3',
      requiredBondLevel: 3,
    },
    {
      id: 'bond_4',
      title: 'Vínculo Nv. 4',
      category: 'vinculo',
      text:
        custom.bond4 ??
        'He recorrido muchos caminos antes de llegar aquí, pero ninguno me ha hecho sentir tan vivo como luchar a tu lado.',
      unlocked: affinityLevel >= 4,
      unlockHint: 'Afinidad Nv. 4',
      requiredBondLevel: 4,
    },
    {
      id: 'bond_5',
      title: 'Vínculo Nv. 5',
      category: 'vinculo',
      text:
        custom.bond5 ??
        `Mi título de «${fav.bondTitle}» es prueba de nuestra promesa: pase lo que pase, mi fuerza y mi lealtad serán tuyas para siempre.`,
      unlocked: affinityLevel >= 5,
      unlockHint: 'Afinidad Nv. 5',
      requiredBondLevel: 5,
    },

    // --- ESPECIALES ---
    {
      id: 'summon',
      title: 'Invocación',
      category: 'especial',
      text: hero.quote || `Soy ${hero.name}, ${hero.title}. Desde hoy lucho a tu lado.`,
      unlocked: true,
    },
    {
      id: 'birthday',
      title: 'Brindis Especial',
      category: 'especial',
      text:
        custom.birthday ??
        `¡Alza la jarra! Hoy celebramos nuestras victorias juntos. Si traes ${fav.dishName}, el banquete será legendario.`,
      unlocked: affinityLevel >= 2,
      unlockHint: 'Afinidad Nv. 2',
      requiredBondLevel: 2,
    },
  ];

  return lines;
};

/* ============================================================================
 * CONVERSACIONES ESTILO NOVELA VISUAL (Opciones que suben Afinidad / Bond)
 * ============================================================================ */

export type VnChoiceQuality = 'best' | 'good' | 'awkward';

export interface HeroVnChoice {
  id: string;
  label: string;
  quality: VnChoiceQuality;
  bondGain: number;
  reply: string;
}

export interface HeroVnConversation {
  id: string;
  topic: string;
  prompt: string;
  choices: [HeroVnChoice, HeroVnChoice, HeroVnChoice];
}

/** Devuelve las 3 conversaciones de Novela Visual 100% personalizadas del héroe (sin plantillas modulares). */
export const getHeroVnConversations = (hero: {
  id: string;
  name: string;
  title: string;
  heroClass: string;
  alliance: string;
}): HeroVnConversation[] => HERO_VN_CONVERSATIONS_BY_ID[hero.id] ?? [];


