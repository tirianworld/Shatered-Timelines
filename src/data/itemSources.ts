import { TIEFLING_TICKET_ICON } from './gameContent';
import { POTION_MATERIAL_NAMES } from './potionsData';
import { COOKING_INGREDIENTS } from './cookingData';

export type ShopCategoryTarget = 'oro' | 'mejora' | 'fabricacion' | 'comida';

export type ItemSourceAction =
  | { type: 'shop'; category: ShopCategoryTarget }
  | { type: 'quest_tome'; tomeId: string }
  | { type: 'tab'; tab: string }
  | { type: 'modal'; modal: 'daily_rewards' | 'mailbox' | 'new_player_event' };

export interface ItemSourceEntry {
  id: string;
  title: string;
  subtitle: string;
  action: ItemSourceAction;
  ctaLabel?: string;
}

export type ItemSourceCategoryHint =
  | 'currency'
  | 'ticket'
  | 'materials'
  | 'food'
  | 'tools'
  | 'cards'
  | 'equipment'
  | 'potion_material'
  | 'cooking_ingredient'
  | 'cooked_dish'
  | 'xp';

export interface ItemSourceQuery {
  id?: string;
  name?: string;
  icon?: string;
  emoji?: string;
  subtitle?: string;
  description?: string;
  categoryHint?: ItemSourceCategoryHint;
  ownedCountOverride?: number;
  onNavigate?: () => void;
}

export interface ResolvedItemSource {
  key: string;
  name: string;
  subtitle: string;
  description: string;
  icon?: string;
  emoji?: string;
  isTieflingTicket?: boolean;
  currencyKind?: 'gold' | 'summon_crystals' | 'astral_shards' | 'tiefling_tickets';
  sources: ItemSourceEntry[];
  footerTip: string;
}

interface MaterialCatalogEntry {
  name: string;
  subtitle: string;
  description: string;
  shopCategory?: ShopCategoryTarget;
  sources: ItemSourceEntry[];
  footerTip: string;
}

const SRC = {
  shopOro: (subtitle = 'Ofertas y rotación general de la tienda'): ItemSourceEntry => ({
    id: 'shop_oro',
    title: 'Tienda · Sección Oro',
    subtitle,
    action: { type: 'shop', category: 'oro' },
  }),
  shopMejora: (subtitle = 'Gemas, tiquets y artículos de mejora'): ItemSourceEntry => ({
    id: 'shop_mejora',
    title: 'Tienda · Sección Mejora',
    subtitle,
    action: { type: 'shop', category: 'mejora' },
  }),
  shopForja: (subtitle = 'Lingotes, mangos y kits de fabricación'): ItemSourceEntry => ({
    id: 'shop_fabricacion',
    title: 'Tienda · Sección Forja',
    subtitle,
    action: { type: 'shop', category: 'fabricacion' },
  }),
  shopComida: (subtitle = 'Platos y provisiones de la taberna'): ItemSourceEntry => ({
    id: 'shop_comida',
    title: 'Tienda · Sección Comida',
    subtitle,
    action: { type: 'shop', category: 'comida' },
  }),
  bastion: (subtitle = 'Mazmorra de Oro y pruebas repetibles'): ItemSourceEntry => ({
    id: 'quest_bastion',
    title: 'Bastión de Entrenamiento',
    subtitle,
    action: { type: 'quest_tome', tomeId: 'training_bastion' },
  }),
  storyIcespear: (subtitle = 'Recompensas de capítulos y combates'): ItemSourceEntry => ({
    id: 'quest_icespear',
    title: 'Historia · Tomo I (Icespear)',
    subtitle,
    action: { type: 'quest_tome', tomeId: 'omega_icespear' },
  }),
  storyBoletaria: (subtitle = 'Crónica avanzada y botín de élite'): ItemSourceEntry => ({
    id: 'quest_boletaria',
    title: 'Historia · Tomo II (Boletaria)',
    subtitle,
    action: { type: 'quest_tome', tomeId: 'tome_2_boletaria' },
  }),
  worldMap: (subtitle = 'Eventos repetibles del Mapa del Mundo'): ItemSourceEntry => ({
    id: 'tab_world',
    title: 'Mapa del Mundo',
    subtitle,
    action: { type: 'tab', tab: 'world' },
  }),
  patrol: (subtitle = 'Envía héroes para recolectar recompensas'): ItemSourceEntry => ({
    id: 'tab_patrol',
    title: 'Patrullas de la Orden',
    subtitle,
    action: { type: 'tab', tab: 'patrol' },
  }),
  forge: (subtitle = 'Taller de Goryn · Forja e hitos de creación'): ItemSourceEntry => ({
    id: 'tab_forge',
    title: 'Forja de Icespear',
    subtitle,
    action: { type: 'tab', tab: 'forge' },
  }),
  potions: (subtitle = 'Destila pociones, aceites y encantamientos'): ItemSourceEntry => ({
    id: 'tab_potions',
    title: 'Botica de Icespear',
    subtitle,
    action: { type: 'tab', tab: 'potions' },
  }),
  cooking: (subtitle = 'Despensa y fogón de Paco en la taberna'): ItemSourceEntry => ({
    id: 'tab_cooking',
    title: 'Fogón de Icespear',
    subtitle,
    action: { type: 'tab', tab: 'cooking' },
  }),
  draw: (subtitle = 'Invocación de héroes y armas en estandartes'): ItemSourceEntry => ({
    id: 'tab_draw',
    title: 'Portal de Invocación',
    subtitle,
    action: { type: 'tab', tab: 'draw' },
  }),
  auction: (subtitle = 'Pujas por equipo y reliquias raras'): ItemSourceEntry => ({
    id: 'tab_auction',
    title: 'Casa de Subastas',
    subtitle,
    action: { type: 'tab', tab: 'auction' },
  }),
  dailyRewards: (subtitle = 'Calendario diario de recompensas del Bastión'): ItemSourceEntry => ({
    id: 'modal_daily',
    title: 'Recompensas Diarias',
    subtitle,
    action: { type: 'modal', modal: 'daily_rewards' },
  }),
  mailbox: (subtitle = 'Tributos del gremio y regalos oficiales'): ItemSourceEntry => ({
    id: 'modal_mailbox',
    title: 'Buzón del Bastión',
    subtitle,
    action: { type: 'modal', modal: 'mailbox' },
  }),
  welcomeEvent: (subtitle = 'Recompensas progresivas de bienvenida'): ItemSourceEntry => ({
    id: 'modal_welcome',
    title: 'Evento de Bienvenida',
    subtitle,
    action: { type: 'modal', modal: 'new_player_event' },
  }),
};

/** Metadatos legibles y rutas exactas para iconos de materiales de Forja y Botica. */
export const MATERIAL_ICON_CATALOG: Record<string, MaterialCatalogEntry> = {
  '/assets/items/lingote_app.webp': {
    name: 'Lingote de Hierro',
    subtitle: 'Metal de forja',
    description: 'Lingote macizo de hierro fundido para armas y armaduras básicas.',
    sources: [
      SRC.shopForja('Disponible siempre · 200 oro'),
      SRC.patrol('Botín habitual en patrullas del Bastión'),
      SRC.storyIcespear('Recompensa en misiones de las minas'),
    ],
    footerTip: 'Consejo · Siempre en stock en la pestaña Forja de la Tienda.',
  },
  '/assets/items/lingote_cobre_app.webp': {
    name: 'Lingote de Cobre',
    subtitle: 'Metal de forja',
    description: 'Lingote de cobre rojizo ideal para joyería, armaduras ligeras y alquimia.',
    sources: [
      SRC.shopForja('Disponible siempre · 350 oro'),
      SRC.patrol('Recolección pasiva en patrullas'),
      SRC.storyIcespear('Combates de capítulos iniciales'),
    ],
    footerTip: 'Consejo · Muy usado en anillos y recetas de la Botica.',
  },
  '/assets/items/lingote_plata_app.webp': {
    name: 'Lingote de Plata',
    subtitle: 'Metal de forja',
    description: 'Lingote de plata pulida para armamento intermedio y abalorios.',
    sources: [
      SRC.shopForja('Disponible siempre · 500 oro'),
      SRC.patrol('Botín en patrullas de nivel medio'),
      SRC.bastion('Recursos y oro para abastecerte rápido'),
    ],
    footerTip: 'Consejo · Disponible en stock fijo en Tienda · Forja.',
  },
  '/assets/items/lingote_electrum_app.webp': {
    name: 'Lingote de Electrum',
    subtitle: 'Aleación noble',
    description: 'Aleación natural de oro y plata de gran conductividad arcana.',
    sources: [
      SRC.shopForja('Disponible siempre · 650 oro'),
      SRC.patrol('Patrullas avanzadas del Bastión'),
      SRC.storyBoletaria('Recompensa en combates de élite'),
    ],
    footerTip: 'Consejo · Clave para forjar armas de 3 y 4 estrellas.',
  },
  '/assets/items/lingote_oro_app.webp': {
    name: 'Oro Fundido',
    subtitle: 'Metal precioso de forja',
    description: 'Lingote pesado de oro puro para piezas magistrales y aceites raros.',
    sources: [
      SRC.shopForja('Disponible siempre · 800 oro'),
      SRC.bastion('Mazmorra de Oro para financiar lotes'),
      SRC.patrol('Recompensas de patrullas de élite'),
    ],
    footerTip: 'Consejo · Puedes comprarlo en cantidad desde Tienda · Forja.',
  },
  '/assets/items/lingote_hierro_estelar_app.webp': {
    name: 'Hierro Estelar',
    subtitle: 'Metal legendario',
    description: 'Mineral celeste forjado en estrellas caídas para equipo superior.',
    sources: [
      SRC.shopForja('Rotación diaria de materiales raros'),
      SRC.storyBoletaria('Botín en combates de alto nivel'),
      SRC.patrol('Expediciones largas de la Orden'),
    ],
    footerTip: 'Consejo · Revisa la rotación diaria de la Tienda cada 24h.',
  },
  '/assets/items/lingote_netherita_app.webp': {
    name: 'Lingote de Netherita',
    subtitle: 'Metal abisal',
    description: 'Aleación oscurecida casi indestructible para piezas SSR.',
    sources: [
      SRC.shopForja('Rotación diaria de materiales de élite'),
      SRC.storyBoletaria('Recompensa de jefes en Boletaria'),
      SRC.auction('Ocasionalmente en subastas del Bastión'),
    ],
    footerTip: 'Consejo · Aparece en la rotación diaria de Tienda · Forja.',
  },
  '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp': {
    name: 'Mango de Espada',
    subtitle: 'Componente de forja',
    description: 'Empuñadura de madera y cuero con guarda metálica para hojas.',
    sources: [
      SRC.shopForja('Disponible siempre · 150 oro'),
      SRC.patrol('Botín frecuente en patrullas'),
      SRC.storyIcespear('Recompensa de capítulos de Icespear'),
    ],
    footerTip: 'Consejo · Necesario para forjar espadas, roperas y dagas.',
  },
  '/assets/items/mango_lanza.webp': {
    name: 'Mango de Lanza',
    subtitle: 'Componente de forja',
    description: 'Asta larga de madera resistente con refuerzos metálicos.',
    sources: [
      SRC.shopForja('Disponible siempre · 150 oro'),
      SRC.patrol('Recolección en patrullas de la Orden'),
      SRC.storyIcespear('Combates de la campaña principal'),
    ],
    footerTip: 'Consejo · En stock fijo dentro de Tienda · Forja.',
  },
  '/assets/items/mango_hacha_martillo.webp': {
    name: 'Mango de Hacha y Martillo',
    subtitle: 'Componente de forja',
    description: 'Mango robusto de madera oscura con remaches de bronce.',
    sources: [
      SRC.shopForja('Disponible siempre · 150 oro'),
      SRC.patrol('Patrullas de recolección'),
      SRC.storyIcespear('Botín de asaltos enemigos'),
    ],
    footerTip: 'Consejo · Esencial para armas pesadas en la Forja.',
  },
  '/assets/items/lomo_libro.webp': {
    name: 'Lomo de Grimorio',
    subtitle: 'Componente arcano',
    description: 'Lomo grueso de cuero cosido para encuadernar grimorios mágicos.',
    sources: [
      SRC.shopForja('Disponible siempre · 200 oro'),
      SRC.patrol('Expediciones arcanas de la Orden'),
      SRC.storyIcespear('Capítulos del Reino de los Sueños'),
    ],
    footerTip: 'Consejo · Combínalo con Kit de Inscripción en la Forja.',
  },
  '/assets/items/fragmento de quitina.webp': {
    name: 'Fragmento de Quitina',
    subtitle: 'Material orgánico',
    description: 'Placa dura de caparazón natural empleada en armaduras y aceites.',
    sources: [
      SRC.shopForja('Disponible siempre · 250 oro'),
      SRC.bastion('Combates contra insectos y bestias áureas'),
      SRC.patrol('Botín de patrullas fronterizas'),
    ],
    footerTip: 'Consejo · Muy útil tanto en la Forja como en la Botica.',
  },
  '/assets/items/kit_de_herreria_app.webp': {
    name: 'Kit de Herrería',
    subtitle: 'Herramienta de taller',
    description: 'Martillo, tenazas y herramientas metálicas para forjar y mejorar equipo.',
    sources: [
      SRC.shopForja('Disponible siempre · 150 oro'),
      SRC.patrol('Recompensas de patrullas regulares'),
      SRC.storyIcespear('Misiones iniciales del Bastión'),
    ],
    footerTip: 'Consejo · También sirve para subir de nivel tu equipo.',
  },
  '/assets/items/kit_de_joyeria_app.webp': {
    name: 'Kit de Joyería',
    subtitle: 'Herramienta de precisión',
    description: 'Estuche de pinzas finas para engarzar anillos, abalorios y encantamientos.',
    sources: [
      SRC.shopForja('Disponible siempre · 150 oro'),
      SRC.patrol('Patrullas del Bastión'),
      SRC.auction('Lotes de herramientas en subasta'),
    ],
    footerTip: 'Consejo · Siempre disponible en Tienda · Forja.',
  },
  '/assets/items/kit_de_inscripcion_app.webp': {
    name: 'Kit de Inscripción',
    subtitle: 'Herramienta arcana',
    description: 'Tintero, pluma y pergaminos para inscribir tomos y runas.',
    sources: [
      SRC.shopForja('Disponible siempre · 250 oro'),
      SRC.patrol('Patrullas de exploración'),
      SRC.storyIcespear('Recompensas de historia principal'),
    ],
    footerTip: 'Consejo · Disponible en stock permanente en Tienda · Forja.',
  },
  '/assets/items/shop_herb.webp': {
    name: 'Hierba de Icespear',
    subtitle: 'Ingrediente de botica',
    description: 'Planta medicinal de las cumbres usada como base en pociones de Raxxar.',
    sources: [
      SRC.shopMejora('Rotación diaria y suministros de alquimia'),
      SRC.patrol('Recolección de hierbas en patrullas'),
      SRC.storyIcespear('Botín de los bosques nevados de Icespear'),
    ],
    footerTip: 'Consejo · Base esencial para destilar pociones en la Botica.',
  },
  '/assets/items/semilla_xp.webp': {
    name: 'Semilla de Experiencia',
    subtitle: 'Ingrediente de botica',
    description: 'Semilla luminosa empleada en pociones revitalizantes y elixires.',
    sources: [
      SRC.shopMejora('Disponible en la rotación diaria de la Tienda'),
      SRC.bastion('Pruebas repetibles del Bastión de Entrenamiento'),
      SRC.patrol('Expediciones de recolección'),
    ],
    footerTip: 'Consejo · Destila con ella en la Botica de Icespear.',
  },
  '/assets/items/planta_xp.webp': {
    name: 'Planta de Experiencia',
    subtitle: 'Ingrediente de botica',
    description: 'Brote alquímico concentrado para pociones superiores y encantamientos.',
    sources: [
      SRC.shopMejora('Rotación diaria de artículos de mejora'),
      SRC.bastion('Recompensas del Bastión de Entrenamiento'),
      SRC.patrol('Patrullas de nivel medio y alto'),
    ],
    footerTip: 'Consejo · Combinable en recetas avanzadas de la Botica.',
  },
  '/assets/items/recurso_26_4x.webp': {
    name: 'Frasco de Destilación',
    subtitle: 'Recipiente de alquimia',
    description: 'Frasco sellado resistente a reacciones mágicas para pociones y aceites.',
    sources: [
      SRC.shopMejora('Suministros de mejora y alquimia'),
      SRC.shopForja('Materiales de taller en rotación'),
      SRC.patrol('Botín habitual en patrullas'),
    ],
    footerTip: 'Consejo · Requerido en casi todas las recetas de la Botica.',
  },
  '/assets/items/escamas_de_cryovain.webp': {
    name: 'Escamas de Cryovain',
    subtitle: 'Reliquia dracónica',
    description: 'Escamas gélidas desprendidas del temible dragón blanco de Icespear.',
    sources: [
      SRC.storyIcespear('Combate final contra Cryovain (Tomo I)'),
      SRC.bastion('Salas avanzadas del Bastión de Entrenamiento'),
      SRC.patrol('Expediciones de alto riesgo'),
    ],
    footerTip: 'Consejo · Material raro para piezas y aceites de máximo nivel.',
  },
  '/assets/items/rubi_app.webp': {
    name: 'Rubí',
    subtitle: 'Gema de mejora',
    description: 'Gema preciosa carmesí usada en forja avanzada, aceites y mejoras.',
    sources: [
      SRC.shopMejora('Disponible siempre · 1,000 oro'),
      SRC.patrol('Patrullas de búsqueda de tesoros'),
      SRC.storyIcespear('Cofres de capítulo de la campaña'),
    ],
    footerTip: 'Consejo · Stock fijo disponible en Tienda · Mejora.',
  },
  '/assets/items/diamante_app.webp': {
    name: 'Diamante',
    subtitle: 'Gema de mejora',
    description: 'Gema transparente de extraordinaria dureza para piezas selectas.',
    sources: [
      SRC.shopMejora('Disponible siempre · 1,000 oro'),
      SRC.patrol('Expediciones de élite de la Orden'),
      SRC.storyBoletaria('Recompensas de capítulos avanzados'),
    ],
    footerTip: 'Consejo · Siempre en stock en Tienda · Mejora.',
  },
  '/assets/items/zafiro_app.webp': {
    name: 'Zafiro',
    subtitle: 'Gema de mejora',
    description: 'Gema cristalina azul profunda empleada en encantamientos y joyería.',
    sources: [
      SRC.shopMejora('Rotación diaria · 1,000 oro'),
      SRC.patrol('Patrullas de la Orden'),
      SRC.bastion('Pruebas del Bastión de Entrenamiento'),
    ],
    footerTip: 'Consejo · Revisa Tienda · Mejora tras cada renovación diaria.',
  },
  '/assets/items/salvaje_gema_app.webp': {
    name: 'Gema Salvaje',
    subtitle: 'Gema elemental',
    description: 'Gema imbuida de energía natural para encantamientos y aceites.',
    sources: [
      SRC.shopMejora('Rotación diaria de gemas elementales'),
      SRC.patrol('Patrullas en tierras salvajes'),
      SRC.storyIcespear('Capítulos del bosque y las minas'),
    ],
    footerTip: 'Consejo · Muy demandada en aceites para armas de la Botica.',
  },
  '/assets/items/moneda de moonhaven.webp': {
    name: 'Moneda de Moonhaven',
    subtitle: 'Divisa y reliquia',
    description: 'Antigua moneda dorada acuñada en Moonhaven, valiosa en comercio y ofrendas.',
    sources: [
      SRC.bastion('Mazmorra de Oro repetible con cofres'),
      SRC.patrol('Envía héroes para acumular oro pasivo'),
      SRC.storyIcespear('Recompensas de misiones de campaña'),
      SRC.dailyRewards('Bonificaciones diarias del calendario'),
    ],
    footerTip: 'Consejo · El Bastión de Entrenamiento es la vía más rápida.',
  },
  '/assets/items/medallon moonhaven app.webp': {
    name: 'Medallón de Moonhaven',
    subtitle: 'Reliquia especial',
    description: 'Insignia dorada grabada usada en encantamientos de élite.',
    sources: [
      SRC.bastion('Botín de jefes en la Mazmorra de Oro'),
      SRC.storyIcespear('Capítulos del Mercado Negro y Mansión Ferton'),
      SRC.auction('Artículos raros en la Casa de Subastas'),
    ],
    footerTip: 'Consejo · Supera los jefes de capítulo en el Bastión.',
  },
  '/assets/items/ing_carne_aurea.webp': {
    name: 'Carne Áurea',
    subtitle: 'Botín de monstruo',
    description: 'Corte reluciente obtenido de bestias doradas del Bastión, usado como reactivo en la Botica.',
    sources: [
      SRC.bastion('Botín garantizado en la Mazmorra de Oro'),
      SRC.potions('Reactivo alquímico en recetas de la Botica'),
      SRC.patrol('Expediciones avanzadas de caza'),
    ],
    footerTip: 'Consejo · Se obtiene derrotando enemigos en el Bastión.',
  },
  '/src/assets/images/ing_orejas_goblin.webp': {
    name: 'Orejas de Goblin',
    subtitle: 'Ingrediente de monstruo',
    description: 'Orejas puntiagudas recolectadas de los goblins del bosque y hoggoblins para recetas exóticas del Fogón.',
    sources: [
      SRC.storyIcespear('Derrota goblins en Emboscada en el Bosque (M3) o Callejón (M10C)'),
      SRC.cooking('Úsalas en recetas de monstruos del Fogón de Icespear'),
      SRC.patrol('Expediciones de caza y patrulla'),
    ],
    footerTip: 'Consejo · Repite la Emboscada Goblin en el Bosque para conseguir más.',
  },
  '/src/assets/images/pot_ing_frost_lotus.webp': {
    name: 'Loto de Escarcha',
    subtitle: 'Hierba alquímica',
    description: 'Flor helada de las cumbres del norte, base de elixires gélidos y escudos arcanos.',
    sources: [
      SRC.potions('Compra directa y muestras diarias en la Alacena de la Botica'),
      SRC.patrol('Recolección de hierbas en patrullas del norte'),
      SRC.storyIcespear('Botín de las cumbres nevadas de Icespear'),
    ],
    footerTip: 'Consejo · Puedes comprarlo por 140 oro en la Alacena de la Botica.',
  },
  '/src/assets/images/pot_ing_silverleaf.webp': {
    name: 'Hojaplata',
    subtitle: 'Hierba medicinal',
    description: 'Hierba medicinal plateada muy apreciada en las primeras fórmulas de curación.',
    sources: [
      SRC.potions('Compra directa y muestras diarias en la Alacena de la Botica'),
      SRC.patrol('Recolección frecuente en patrullas'),
      SRC.storyIcespear('Senderos iniciales de Icespear'),
    ],
    footerTip: 'Consejo · Base económica (70 oro) en la Alacena de la Botica.',
  },
  '/src/assets/images/pot_ing_kingsblood.webp': {
    name: 'Flor de Sangrerregia',
    subtitle: 'Hierba vigorizante',
    description: 'Pétalos carmesí reales que avivan la sangre y potencian brebajes de combate.',
    sources: [
      SRC.potions('Compra directa y muestras diarias en la Alacena de la Botica'),
      SRC.patrol('Patrullas de nivel medio en la frontera'),
      SRC.bastion('Pruebas del Bastión de Entrenamiento'),
    ],
    footerTip: 'Consejo · Ideal para Poción de Sangre Escarlata y Furia Bárbara.',
  },
  '/src/assets/images/pot_ing_nether_wart.webp': {
    name: 'Verruga Abisal',
    subtitle: 'Reactivo del inframundo',
    description: 'Hongo carmesí abisal indispensable para catalizar casi cualquier poción clásica.',
    sources: [
      SRC.potions('Compra directa y muestras diarias en la Alacena de la Botica'),
      SRC.bastion('Botín en combates de la Mazmorra'),
      SRC.patrol('Expediciones fronterizas'),
    ],
    footerTip: 'Consejo · Catalizador básico por 85 oro en la Alacena.',
  },
  '/src/assets/images/pot_ing_blaze_powder.webp': {
    name: 'Polvo de Blaze',
    subtitle: 'Reactivo ígneo',
    description: 'Polvo ardiente de llamas elementales que enciende encantamientos y aceites ígneos.',
    sources: [
      SRC.potions('Compra directa en la Alacena de la Botica (150 oro)'),
      SRC.bastion('Botín de enemigos ígneos y jefes'),
      SRC.storyBoletaria('Recompensas de combates avanzados'),
    ],
    footerTip: 'Consejo · Clave para el Aceite Ígneo de Dragón y Lágrima de Fénix.',
  },
  '/src/assets/images/pot_ing_magma_cream.webp': {
    name: 'Crema de Magma',
    subtitle: 'Reactivo volcánico',
    description: 'Esfera volcánica incandescente usada en ungüentos protectores y filos ardientes.',
    sources: [
      SRC.potions('Compra directa en la Alacena de la Botica (165 oro)'),
      SRC.bastion('Combates del Bastión de Entrenamiento'),
      SRC.patrol('Expediciones largas de la Orden'),
    ],
    footerTip: 'Consejo · Disponible siempre en la Alacena de la Botica.',
  },
  '/src/assets/images/pot_ing_ghast_tear.webp': {
    name: 'Lágrima de Espectro',
    subtitle: 'Reactivo espectral SSR',
    description: 'Gota cristalina etérea de enorme pureza para pociones de regeneración y sellos sagrados.',
    sources: [
      SRC.potions('Disponible en la Alacena de la Botica (240 oro)'),
      SRC.storyBoletaria('Botín de espectros y jefes de Boletaria'),
      SRC.auction('Lotes ocasionales en Casa de Subastas'),
    ],
    footerTip: 'Consejo · Imprescindible para Lágrima de Fénix y Bálsamo del Exorcista.',
  },
  '/src/assets/images/pot_ing_fermented_eye.webp': {
    name: 'Ojo Fermentado',
    subtitle: 'Reactivo oscuro',
    description: 'Reactivo corrompido que invierte y oscurece fórmulas en venenos y aceites letales.',
    sources: [
      SRC.potions('Compra directa en la Alacena de la Botica (130 oro)'),
      SRC.storyIcespear('Emboscadas nocturnas y cuevas de arañas'),
      SRC.patrol('Patrullas de caza'),
    ],
    footerTip: 'Consejo · Úsalo para destilar Veneno de Sombra Profana.',
  },
  '/src/assets/images/pot_ing_glowstone_dust.webp': {
    name: 'Polvo Luminoso',
    subtitle: 'Catalizador brillante',
    description: 'Polvo áureo brillante que concentra e intensifica la potencia de las mezclas.',
    sources: [
      SRC.potions('Compra directa en la Alacena de la Botica (95 oro)'),
      SRC.patrol('Recolección automática en patrullas'),
      SRC.bastion('Cofres del Bastión de Entrenamiento'),
    ],
    footerTip: 'Consejo · Potenciador económico para múltiples recetas.',
  },
  '/src/assets/images/pot_ing_moon_dew.webp': {
    name: 'Rocío Lunar',
    subtitle: 'Catalizador arcano',
    description: 'Ampolla de néctar nocturno refinado usada en encantamientos y elixires de éter.',
    sources: [
      SRC.potions('Compra directa en la Alacena de la Botica (180 oro)'),
      SRC.storyIcespear('Capítulos del Reino de los Sueños'),
      SRC.patrol('Expediciones arcanas'),
    ],
    footerTip: 'Consejo · Clave para Runas de Concentración y Éter Arcano.',
  },
  '/src/assets/images/pot_ing_primordial_resin.webp': {
    name: 'Resina Primordial',
    subtitle: 'Esencia primordial SSR',
    description: 'Ámbar dorado que condensa energía pura de antiguos dominios arcanos.',
    sources: [
      SRC.potions('Disponible en la Alacena de la Botica (260 oro)'),
      SRC.bastion('Jefes y pruebas de élite del Bastión'),
      SRC.storyBoletaria('Botín de capítulos avanzados'),
    ],
    footerTip: 'Consejo · Eleva el poder de sellos divinos y elixires áureos.',
  },
  '/src/assets/images/pot_ing_astral_core.webp': {
    name: 'Núcleo Astral',
    subtitle: 'Catalizador legendario SSR',
    description: 'Estrella cristalina de ascensión suprema reservada para fórmulas legendarias.',
    sources: [
      SRC.potions('Disponible en la Alacena de la Botica (300 oro)'),
      SRC.storyBoletaria('Recompensas de jefes de élite'),
      SRC.auction('Ocasionalmente en subastas del Bastión'),
    ],
    footerTip: 'Consejo · Requerido en el Elixir Secreto y Encantamiento Astral.',
  },
  '/src/assets/images/pot_ing_crystal_vial.webp': {
    name: 'Vial de Cristal',
    subtitle: 'Recipiente de alquimia',
    description: 'Frasco facetado sellado con corcho y aro de latón capaz de contener cualquier destilado.',
    sources: [
      SRC.potions('Stock permanente en la Alacena de la Botica (55 oro)'),
      SRC.patrol('Botín habitual en patrullas de la Orden'),
      SRC.storyIcespear('Cofres de suministros de campaña'),
    ],
    footerTip: 'Consejo · El recipiente básico más usado de toda la Botica.',
  },
  '/src/assets/images/pot_ing_glistering_melon.webp': {
    name: 'Melón Reluciente',
    subtitle: 'Reliquia frutal áurea',
    description: 'Rodaja frutal incrustada de pepitas de oro, reactivo clave de curación instantánea.',
    sources: [
      SRC.potions('Disponible en la Alacena de la Botica (145 oro)'),
      SRC.bastion('Mazmorra de Oro repetible'),
      SRC.patrol('Patrullas de recolección'),
    ],
    footerTip: 'Consejo · Esencial para el Elixir de Rejuvenecimiento.',
  },
  '/src/assets/images/pot_ing_dragon_breath.webp': {
    name: 'Aliento Dracónico',
    subtitle: 'Reliquia dracónica SSR',
    description: 'Frasco con niebla púrpura dracónica para aceites persistentes y brebajes maestros.',
    sources: [
      SRC.potions('Disponible en la Alacena de la Botica (320 oro)'),
      SRC.storyIcespear('Combate final contra Cryovain (Tomo I)'),
      SRC.storyBoletaria('Botín de dragones y jefes superiores'),
    ],
    footerTip: 'Consejo · Componente supremo para aceites y fórmulas SSR.',
  },
};

/** Normaliza rutas para emparejar iconos aunque varíen espacios o mayúsculas. */
const normalizePath = (value?: string): string =>
  (value || '')
    .trim()
    .toLowerCase()
    .replace(/%20/g, ' ')
    .replace(/^\/src\/assets\/images\/(kitchen_|dish_|ing_|cat_)(.+?)(?:_\d+)?\.(jpg|png)$/, '/src/assets/images/$1$2.webp');

const NORMALIZED_MATERIAL_LOOKUP: Record<string, MaterialCatalogEntry> = Object.fromEntries(
  Object.entries(MATERIAL_ICON_CATALOG).map(([path, entry]) => [normalizePath(path), entry])
);

/** Obtiene el nombre legible de un material a partir de su icono. */
export function getMaterialDisplayName(icon: string, fallback = 'Material'): string {
  const exact = MATERIAL_ICON_CATALOG[icon] ?? NORMALIZED_MATERIAL_LOOKUP[normalizePath(icon)];
  if (exact) return exact.name;
  if (POTION_MATERIAL_NAMES[icon]) return POTION_MATERIAL_NAMES[icon];
  const file = icon.split('/').pop()?.replace(/\.\w+$/, '') ?? '';
  if (!file) return fallback;
  return file
    .replace(/_app$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Resuelve el catálogo completo de procedencias para cualquier divisa, material, ingrediente u objeto. */
export function resolveItemSources(query: ItemSourceQuery): ResolvedItemSource {
  const rawId = (query.id || '').trim().toLowerCase();
  const rawName = (query.name || '').trim();
  const lowerName = rawName.toLowerCase();
  const normIcon = normalizePath(query.icon);

  // 1. Divisas principales y Tiquet Tiefling
  if (
    rawId === 'currency_gold' ||
    rawId === 'gold' ||
    lowerName === 'oro' ||
    lowerName === 'moneda de oro' ||
    lowerName === 'monedas de oro' ||
    normIcon.includes('moneda_de_moonhaven')
  ) {
    return {
      key: 'currency_gold',
      name: 'Monedas de Oro',
      subtitle: 'Divisa principal del Bastión',
      description: 'Moneda de cambio usada en la Tienda, la Forja, la Botica, mejoras de equipo y el Fogón.',
      icon: '/assets/items/moneda_de_moonhaven.webp',
      currencyKind: 'gold',
      sources: [
        SRC.bastion('Mazmorra de Oro repetible · mayor ganancia por combate'),
        SRC.patrol('Recolecta oro pasivo enviando escuadrones'),
        SRC.storyIcespear('Premios por completar misiones de historia'),
        SRC.dailyRewards('Recompensas diarias por iniciar sesión'),
        SRC.mailbox('Tributos del gremio y correos pendientes'),
      ],
      footerTip: 'Consejo · Repite la Mazmorra de Oro en el Bastión para farmear rápido.',
    };
  }

  if (
    rawId === 'currency_tiefling_tickets' ||
    rawId === 'ticket_tiefling_single' ||
    rawId === 'ticket_tiefling_multi' ||
    query.categoryHint === 'ticket' ||
    lowerName.includes('tiquet') ||
    normIcon === normalizePath(TIEFLING_TICKET_ICON) ||
    normIcon.includes('tiefling_summon_ticket')
  ) {
    return {
      key: 'currency_tiefling_tickets',
      name: 'Tiquet Tiefling',
      subtitle: 'Tiquet de retirada especial',
      description: 'Permite realizar invocaciones exclusivas en el estandarte Sangre Infernal: Tieflings.',
      icon: TIEFLING_TICKET_ICON,
      isTieflingTicket: true,
      currencyKind: 'tiefling_tickets',
      sources: [
        SRC.shopMejora('Compra 1x (1,500 oro) o lote x10 (13,500 oro)'),
        SRC.bastion('Consigue oro en la Mazmorra para comprar tiquets'),
        SRC.welcomeEvent('Recompensas especiales de bienvenida'),
        SRC.mailbox('Regalos de campaña y eventos del Bastión'),
      ],
      footerTip: 'Consejo · El lote x10 en Tienda · Mejora ahorra 1,500 monedas de oro.',
    };
  }

  if (
    rawId === 'currency_astral_shards' ||
    rawId === 'astral_shards' ||
    rawId === 'rot_gema_recuerdo' ||
    lowerName.includes('cristales del recuerdo') ||
    lowerName.includes('gema recuerdo') ||
    lowerName.includes('diamantes') ||
    normIcon.includes('gema_del_recuerdo')
  ) {
    return {
      key: 'currency_astral_shards',
      name: 'Cristales del Recuerdo',
      subtitle: 'Divisa de invocación',
      description: 'Gemas luminosas empleadas para invocar héroes y armas en los estandartes principales.',
      icon: '/assets/items/gema_del_recuerdo.webp',
      currencyKind: 'astral_shards',
      sources: [
        SRC.storyIcespear('Premios solo al superar por primera vez cada misión y capítulo'),
        SRC.dailyRewards('Reclama cristales en el calendario diario'),
        SRC.welcomeEvent('Hitos gratuitos del Evento de Bienvenida'),
        SRC.forge('Completa hitos de forja para ganar cristales'),
        SRC.potions('Completa hitos de destilación en la Botica'),
        SRC.mailbox('Reclama ofrendas y correo oficial'),
      ],
      footerTip: 'Consejo · Los hitos de Forja y Botica otorgan cientos de cristales gratis.',
    };
  }

  if (
    rawId === 'currency_summon_crystals' ||
    rawId === 'summon_crystals' ||
    lowerName.includes('fragmentos astrales') ||
    lowerName.includes('fragmento astral') ||
    lowerName.includes('cristales de invocación') ||
    lowerName.includes('esquirlas')
  ) {
    return {
      key: 'currency_summon_crystals',
      name: 'Fragmentos Astrales',
      subtitle: 'Energía astral de barrido',
      description: 'Fragmentos empleados para repetir automáticamente (Auto) misiones completadas. No se otorgan en misiones.',
      icon: '/assets/items/fragmento_astral.webp',
      currencyKind: 'summon_crystals',
      sources: [
        SRC.patrol('Recompensas de patrullas de la Orden'),
        SRC.mailbox('Tributos imperiales y correo de bienvenida'),
        SRC.shopMejora('Lotes especiales de tienda'),
        SRC.dailyRewards('Recompensas por racha de conexión diaria'),
      ],
      footerTip: 'Consejo · Envía patrullas y revisa el Buzón para obtener Fragmentos Astrales.',
    };
  }

  // 2. Coincidencia exacta en el catálogo de materiales por ruta de icono
  const catalogMatch =
    (query.icon && MATERIAL_ICON_CATALOG[query.icon]) ||
    NORMALIZED_MATERIAL_LOOKUP[normIcon];

  if (catalogMatch) {
    return {
      key: rawId || normIcon || catalogMatch.name,
      name: rawName || catalogMatch.name,
      subtitle: query.subtitle || catalogMatch.subtitle,
      description: query.description || catalogMatch.description,
      icon: query.icon,
      sources: catalogMatch.sources,
      footerTip: catalogMatch.footerTip,
    };
  }

  // 3. Ingredientes de cocina del Fogón de Icespear
  const isAssetPath = (val?: string) =>
    Boolean(val && (val.startsWith('/') || val.startsWith('http') || val.startsWith('data:')));
  const cookingIng = COOKING_INGREDIENTS.find(
    (ing) =>
      (rawId && ing.id.toLowerCase() === rawId) ||
      (lowerName && ing.name.toLowerCase() === lowerName) ||
      (normIcon && isAssetPath(ing.icon) && normalizePath(ing.icon) === normIcon)
  );
  if (cookingIng || query.categoryHint === 'cooking_ingredient') {
    const isMonster = cookingIng?.category === 'monstruos' || lowerName.includes('monstruo') || lowerName.includes('goblin') || lowerName.includes('orejas') || lowerName.includes('dragón');
    const cookingIconPath = isAssetPath(cookingIng?.icon) ? cookingIng?.icon : undefined;
    const cookingEmoji = cookingIng?.icon && !isAssetPath(cookingIng.icon) ? cookingIng.icon : undefined;
    return {
      key: cookingIng?.id || rawId || rawName || 'cooking_ingredient',
      name: rawName || cookingIng?.name || 'Ingrediente de Cocina',
      subtitle: isMonster ? 'Ingrediente de monstruo' : 'Ingrediente del Fogón',
      description:
        query.description ||
        (isMonster
          ? 'Componente raro de bestias que desbloquea recetas avanzadas en el Fogón de Paco.'
          : `Ingrediente fresco de cocina (${cookingIng?.priceGold ?? 50} oro en la Despensa del Bastión).`),
      icon: query.icon || cookingIconPath,
      emoji: query.emoji || cookingEmoji,
      sources: isMonster
        ? [
            SRC.bastion('Derrota enemigos y jefes en la Mazmorra de Oro'),
            SRC.storyIcespear('Botín de bestias en capítulos de historia'),
            SRC.cooking('Revisa la Despensa y cocina recetas de monstruo'),
            SRC.patrol('Expediciones de caza de la Orden'),
          ]
        : [
            SRC.cooking('Compra directa y raciones diarias gratis en Despensa'),
            SRC.shopComida('Provisiones y platos preparados en la Tienda'),
            SRC.patrol('Suministros adicionales de patrulla'),
          ],
      footerTip: isMonster
        ? 'Consejo · Supera salas del Bastión para conseguir ingredientes de monstruo.'
        : 'Consejo · En la Despensa del Fogón puedes reclamar +2 raciones gratuitas.',
    };
  }

  // 4. Botellas de EXP y materiales de Despertar / Mejora de héroes
  if (
    query.categoryHint === 'xp' ||
    rawId.includes('botella_xp') ||
    rawId.includes('pocion_exp') ||
    lowerName.includes('botella de exp') ||
    lowerName.includes('poción de exp') ||
    normIcon.includes('pocion_exp') ||
    normIcon.includes('botella_xp')
  ) {
    return {
      key: rawId || rawName || 'xp_bottle',
      name: rawName || 'Botella de Experiencia',
      subtitle: 'Consumible de subida de nivel',
      description: query.description || 'Otorga puntos de experiencia para subir de nivel a tus héroes.',
      icon: query.icon || '/assets/items/pocion_exp_1.webp',
      sources: [
        SRC.bastion('Pruebas repetibles de experiencia en el Bastión'),
        SRC.shopMejora('Rotación diaria de botellas de EXP en Tienda'),
        SRC.patrol('Recompensas de patrullas activas'),
        SRC.storyIcespear('Premios por completar combates de historia'),
      ],
      footerTip: 'Consejo · El Bastión de Entrenamiento es la fuente constante de EXP.',
    };
  }

  // 4b. Materiales de sastrería para Atuendos (Skins)
  const skinMatKey = `${rawId} ${normIcon} ${lowerName}`;
  if (
    skinMatKey.includes('mat_paquetes_sospechosos') ||
    skinMatKey.includes('skinmat_paquetes') ||
    skinMatKey.includes('paquetes sospechosos')
  ) {
    return {
      key: 'mat_paquetes_sospechosos',
      name: rawName || 'Paquetes Sospechosos',
      subtitle: 'Material de sastrería para atuendos',
      description:
        query.description ||
        'Bultos de contrabando con avíos especiales para fabricar atuendos de héroe.',
      icon: query.icon || '/assets/heropage/skinmat_paquetes.webp',
      sources: [
        {
          id: 'quest_icespear_cap3_paquetes',
          title: 'Historia · Tomo I (Cap. III)',
          subtitle: 'Lanzas de Oro, Látigo del Capataz y Susurros del Callejón (combate y Barrido Astral)',
          action: { type: 'quest_tome', tomeId: 'omega_icespear' },
        },
        {
          id: 'quest_icespear_cap4_paquetes',
          title: 'Historia · Tomo I (Cap. IV)',
          subtitle: 'Recibidor Maldito, Escaleras de Sangre y Botellas y Llamas (combate y Barrido Astral)',
          action: { type: 'quest_tome', tomeId: 'omega_icespear' },
        },
      ],
      footerTip: 'Consejo · Puedes repetir esas 6 misiones con Barrido Astral para reunir paquetes rápido.',
    };
  }

  if (
    skinMatKey.includes('mat_polvo_hadas') ||
    skinMatKey.includes('skinmat_polvo_hadas') ||
    skinMatKey.includes('polvo de hadas')
  ) {
    return {
      key: 'mat_polvo_hadas',
      name: rawName || 'Polvo de Hadas',
      subtitle: 'Material de sastrería para atuendos',
      description:
        query.description ||
        'Polvo irisado que da brillo y color a los tejidos encantados de cada skin.',
      icon: query.icon || '/assets/heropage/skinmat_polvo_hadas.webp',
      sources: [
        {
          id: 'quest_icespear_cap3_hadas',
          title: 'Historia · Tomo I (Cap. III)',
          subtitle: 'Lanzas de Oro, Látigo del Capataz y Susurros del Callejón (combate y Barrido Astral)',
          action: { type: 'quest_tome', tomeId: 'omega_icespear' },
        },
        {
          id: 'quest_icespear_cap4_hadas',
          title: 'Historia · Tomo I (Cap. IV)',
          subtitle: 'Recibidor Maldito, Escaleras de Sangre y Botellas y Llamas (combate y Barrido Astral)',
          action: { type: 'quest_tome', tomeId: 'omega_icespear' },
        },
      ],
      footerTip: 'Consejo · Repite cualquiera de las 6 misiones de Ferton para farmear Polvo de Hadas.',
    };
  }

  if (
    skinMatKey.includes('mat_fragmentos_oseos') ||
    skinMatKey.includes('skinmat_huesos') ||
    skinMatKey.includes('fragmentos óseos') ||
    skinMatKey.includes('fragmentos oseos')
  ) {
    return {
      key: 'mat_fragmentos_oseos',
      name: rawName || 'Fragmentos Óseos',
      subtitle: 'Material de sastrería tribal',
      description:
        query.description ||
        'Restos de hueso para remaches y hebillas en atuendos de guerra.',
      icon: query.icon || '/assets/heropage/skinmat_huesos.webp',
      sources: [
        SRC.worldMap('Evento Asalto Orco • Paso Helado (recompensa repetible al vencer al Caudillo Gorrak)'),
      ],
      footerTip: 'Consejo · Entra en Asalto Orco desde el Mapa del Mundo tantas veces como necesites.',
    };
  }

  if (
    skinMatKey.includes('mat_colmillos') ||
    skinMatKey.includes('skinmat_colmillo') ||
    skinMatKey.includes('colmillos desgastados')
  ) {
    return {
      key: 'mat_colmillos',
      name: rawName || 'Colmillos Desgastados',
      subtitle: 'Material de sastrería tribal',
      description:
        query.description ||
        'Colmillos huecos que se usan como adornos de piel en la sastrería.',
      icon: query.icon || '/assets/heropage/skinmat_colmillo.webp',
      sources: [
        SRC.worldMap('Evento Asalto Orco • Paso Helado (recompensa repetible al vencer al Caudillo Gorrak)'),
      ],
      footerTip: 'Consejo · Derrota a la horda del Caudillo Gorrak en el Mapa del Mundo.',
    };
  }

  if (
    skinMatKey.includes('mat_talisman_orco') ||
    skinMatKey.includes('skinmat_talisman') ||
    skinMatKey.includes('talismán de jefe orco') ||
    skinMatKey.includes('talisman de jefe orco')
  ) {
    return {
      key: 'mat_talisman_orco',
      name: rawName || 'Talismán de Jefe Orco',
      subtitle: 'Reliquia de sastrería orca',
      description:
        query.description ||
        'Tótem de guerra orco, imprescindible para imitar el aspecto del Caudillo.',
      icon: query.icon || '/assets/heropage/skinmat_talisman.webp',
      sources: [
        SRC.worldMap('Evento Asalto Orco • Paso Helado (botín directo al derrotar al Caudillo Gorrak)'),
      ],
      footerTip: 'Consejo · Completa el evento Asalto Orco en el Mapa del Mundo.',
    };
  }

  if (
    skinMatKey.includes('mat_arapos') ||
    skinMatKey.includes('skinmat_arapos') ||
    skinMatKey.includes('montón de arapos') ||
    skinMatKey.includes('monton de arapos')
  ) {
    return {
      key: 'mat_arapos',
      name: rawName || 'Montón de Arapos',
      subtitle: 'Material de sastrería para atuendos',
      description:
        query.description ||
        'Jirones de tela gastada que sirven para coser y remendar atuendos.',
      icon: query.icon || '/assets/heropage/skinmat_arapos.webp',
      sources: [
        SRC.worldMap('Evento Vado de los Riscos • Emboscada de Bandidos (recompensa repetible en el Mapa del Mundo)'),
      ],
      footerTip: 'Consejo · Repele a los bandidos en el Vado de los Riscos desde el Mapa del Mundo.',
    };
  }

  if (
    skinMatKey.includes('mat_libro_sagrado') ||
    skinMatKey.includes('skinmat_libro') ||
    skinMatKey.includes('libro sagrado')
  ) {
    return {
      key: 'mat_libro_sagrado',
      name: rawName || 'Libro Sagrado',
      subtitle: 'Patrón de sastrería ritual',
      description:
        query.description ||
        'Tomo encuadernado en cuero que sirve de patrón para prendas rituales.',
      icon: query.icon || '/assets/heropage/skinmat_libro.webp',
      sources: [
        SRC.worldMap('Evento Vado de los Riscos • Emboscada de Bandidos (recompensa repetible en el Mapa del Mundo)'),
      ],
      footerTip: 'Consejo · Completa el evento de bandidos en el Mapa del Mundo para conseguir tomos.',
    };
  }

  // 5. Gemas, pergaminos y grimorios de Despertar
  if (
    normIcon.includes('mat_pergamino') ||
    normIcon.includes('mat_grimorio') ||
    normIcon.includes('mat_sello') ||
    normIcon.includes('mat_emblema') ||
    lowerName.includes('amatista') ||
    lowerName.includes('esmeralda') ||
    lowerName.includes('gema ') ||
    lowerName.includes('ascuas') ||
    query.categoryHint === 'cards'
  ) {
    return {
      key: rawId || rawName || 'upgrade_material',
      name: rawName || getMaterialDisplayName(query.icon || '', 'Reliquia de Mejora'),
      subtitle: query.subtitle || 'Material de mejora y despertar',
      description:
        query.description ||
        'Recurso mágico usado para despertar estrellas, potenciar héroes o forjar encantamientos.',
      icon: query.icon,
      sources: [
        SRC.shopMejora('Gemas y objetos de mejora fijos y rotativos'),
        SRC.storyIcespear('Botín de jefes y capítulos principales'),
        SRC.patrol('Patrullas de exploración del Bastión'),
        SRC.bastion('Pruebas del Bastión de Entrenamiento'),
      ],
      footerTip: 'Consejo · Consulta la pestaña Mejora de la Tienda cada día.',
    };
  }

  // 6. Pociones, elixires, aceites, venenos y encantamientos destilados
  if (
    lowerName.includes('poción') ||
    lowerName.includes('pocion') ||
    lowerName.includes('pócima') ||
    lowerName.includes('pocima') ||
    lowerName.includes('elixir') ||
    lowerName.includes('aceite') ||
    lowerName.includes('encantamiento') ||
    lowerName.includes('veneno') ||
    lowerName.includes('toxina') ||
    lowerName.includes('ponzoña') ||
    lowerName.includes('ponzona') ||
    lowerName.includes('bálsamo') ||
    lowerName.includes('balsamo') ||
    lowerName.includes('ungüento') ||
    lowerName.includes('unguento') ||
    lowerName.includes('runa') ||
    lowerName.includes('glifo') ||
    lowerName.includes('sello') ||
    lowerName.includes('talismán') ||
    lowerName.includes('talisman') ||
    lowerName.includes('esencia') ||
    lowerName.includes('tintura') ||
    lowerName.includes('brebaje') ||
    lowerName.includes('infusión') ||
    lowerName.includes('infusion') ||
    lowerName.includes('tónico') ||
    lowerName.includes('tonico') ||
    lowerName.includes('néctar') ||
    lowerName.includes('nectar') ||
    lowerName.includes('quintaesencia') ||
    normIcon.includes('#potion=') ||
    rawId.startsWith('crafted_combo_') ||
    rawId.startsWith('crafted_pair_') ||
    rawId.startsWith('crafted_single_') ||
    query.categoryHint === 'potion_material'
  ) {
    return {
      key: rawId || rawName || 'potion_item',
      name: rawName || getMaterialDisplayName(query.icon || '', 'Artículo de Botica'),
      subtitle: query.subtitle || 'Alquimia y Botica',
      description:
        query.description ||
        'Preparado alquímico destilado en la Botica de Icespear o recolectado en expediciones.',
      icon: query.icon,
      sources: [
        SRC.potions('Destila esta receta en la Botica de Icespear'),
        SRC.shopMejora('Suministros de alquimia en la Tienda'),
        SRC.patrol('Recolección en patrullas de la Orden'),
      ],
      footerTip: 'Consejo · Destilar en la Botica también suma para los hitos de cristales.',
    };
  }

  // 7. Comida y platos cocinados
  if (
    query.categoryHint === 'food' ||
    query.categoryHint === 'cooked_dish' ||
    lowerName.includes('ramen') ||
    lowerName.includes('pan') ||
    lowerName.includes('hamburguesa') ||
    lowerName.includes('estofado') ||
    lowerName.includes('asado')
  ) {
    return {
      key: rawId || rawName || 'food_item',
      name: rawName || 'Plato de la Taberna',
      subtitle: query.subtitle || 'Comida y consumible',
      description:
        query.description ||
        'Alimento nutritivo que otorga experiencia o potenciadores de combate a tu escuadrón.',
      icon: query.icon,
      sources: [
        SRC.cooking('Cocina platos combinando 3 ingredientes con Paco'),
        SRC.shopComida('Compra directa en la pestaña Comida de la Tienda'),
        SRC.patrol('Provisiones recuperadas en patrullas'),
      ],
      footerTip: 'Consejo · Cocinar en el Fogón sube el afecto y da raciones dobles.',
    };
  }

  // 8. Equipo forjado (armas, armaduras, cascos, anillos, abalorios)
  if (
    query.categoryHint === 'equipment' ||
    rawId.startsWith('crafted_') ||
    lowerName.includes('espada') ||
    lowerName.includes('lanza') ||
    lowerName.includes('hacha') ||
    lowerName.includes('daga') ||
    lowerName.includes('martillo') ||
    lowerName.includes('armadura') ||
    lowerName.includes('casco') ||
    lowerName.includes('anillo') ||
    lowerName.includes('escudo') ||
    lowerName.includes('arco')
  ) {
    return {
      key: rawId || rawName || 'equipment_item',
      name: rawName || 'Pieza de Equipo',
      subtitle: query.subtitle || 'Equipo de combate',
      description:
        query.description ||
        'Pieza equipable que aumenta el ataque, la defensa o la vida de tus héroes.',
      icon: query.icon,
      sources: [
        SRC.forge('Forja esta pieza y otras en el taller de Goryn'),
        SRC.auction('Puja por armas y reliquias en la Casa de Subastas'),
        SRC.draw('Algunas armas especiales aparecen en invocaciones'),
        SRC.storyIcespear('Recompensas destacadas de campaña'),
      ],
      footerTip: 'Consejo · Forjar piezas nuevas desbloquea hitos de Cristales del Recuerdo.',
    };
  }

  // 9. Herramientas y materiales genéricos
  if (query.categoryHint === 'tools' || lowerName.includes('kit')) {
    return {
      key: rawId || rawName || 'tool_item',
      name: rawName || getMaterialDisplayName(query.icon || '', 'Herramienta'),
      subtitle: query.subtitle || 'Herramienta de fabricación',
      description: query.description || 'Herramienta esencial para el taller de herrería y joyería.',
      icon: query.icon,
      sources: [
        SRC.shopForja('Disponible en la sección Forja de la Tienda'),
        SRC.patrol('Recompensa frecuente en patrullas'),
        SRC.storyIcespear('Botín de exploración en Icespear'),
      ],
      footerTip: 'Consejo · Mantén siempre reservas de kits para forjar sin pausas.',
    };
  }

  // 10. Respaldo universal garantizado (ningún objeto queda sin fuentes)
  return {
    key: rawId || normIcon || rawName || 'generic_item',
    name: rawName || getMaterialDisplayName(query.icon || '', 'Objeto del Bastión'),
    subtitle: query.subtitle || 'Objeto y material',
    description:
      query.description ||
      'Artículo coleccionable del Bastión de Icespear obtenible en tiendas y expediciones.',
    icon: query.icon,
    emoji: query.emoji,
    sources: [
      SRC.shopForja('Materiales de taller en la Tienda de Icespear'),
      SRC.shopMejora('Artículos de mejora y rotación diaria'),
      SRC.bastion('Botín repetible en el Bastión de Entrenamiento'),
      SRC.patrol('Recolección automática en Patrullas de la Orden'),
    ],
    footerTip: 'Consejo · Pulsa "Ir ahora" para saltar directo a cualquier destino.',
  };
}
