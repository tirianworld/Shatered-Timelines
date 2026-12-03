import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import { NormalizedItemIcon } from './NormalizedItemIcon';
import { TIEFLING_TICKET_ICON } from '../data/gameContent';
import { TieflingTicketIcon } from '../utils/ticketIcon';
import { ShopPurchaseModal } from './ShopPurchaseModal';
import { SkinShopView } from './SkinShopView';

type ShopCategory = 'oro' | 'mejora' | 'fabricacion' | 'comida' | 'trajes';

export interface ShopItem {
  id: string;
  name: string;
  category: 'mejora' | 'fabricacion' | 'comida';
  cost: number;
  icon: string;
  description: string;
  givesCrystals?: number;
  givesTieflingTickets?: number;
  isDaily?: boolean;
}

const STORAGE_RESET_KEY = 'cdd_shop_reset_target_v2';
const STORAGE_SEED_KEY = 'cdd_shop_rotation_seed_v2';

// Core staples always available in the store
const FIXED_CORE_ITEMS: ShopItem[] = [
  // Gems / Mejora
  {
    id: 'gem_rubi',
    name: 'Rubí',
    category: 'mejora',
    cost: 1000,
    icon: '/assets/items/rubi_app.webp',
    description: 'Gema preciosa de color rojo intenso y brillo cristalino.',
  },
  {
    id: 'gem_diamante',
    name: 'Diamante',
    category: 'mejora',
    cost: 1000,
    icon: '/assets/items/diamante_app.webp',
    description: 'Gema transparente de extraordinaria dureza y gran pureza.',
  },
  {
    id: 'ticket_tiefling_single',
    name: 'Tiquet Tiefling',
    category: 'mejora',
    cost: 1500,
    icon: TIEFLING_TICKET_ICON,
    description: 'Tiquet especial de invocación.',
    givesTieflingTickets: 1,
  },
  {
    id: 'ticket_tiefling_multi',
    name: 'Tiquet Tiefling x10',
    category: 'mejora',
    cost: 13500,
    icon: TIEFLING_TICKET_ICON,
    description: 'Lote de diez tiquets especiales de invocación.',
    givesTieflingTickets: 10,
  },
  // Metals / Fabricación
  {
    id: 'ingot_hierro',
    name: 'Lingote de Hierro',
    category: 'fabricacion',
    cost: 200,
    icon: '/assets/items/lingote_app.webp',
    description: 'Lingote macizo de hierro fundido, resistente y versátil.',
  },
  {
    id: 'mango_espada',
    name: 'Mango de Espada',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
    description: 'Empuñadura de madera y cuero con guarda metálica.',
  },
  {
    id: 'ingot_cobre',
    name: 'Cobre',
    category: 'fabricacion',
    cost: 350,
    icon: '/assets/items/lingote_cobre_app.webp',
    description: 'Lingote de cobre rojizo, blando y fácil de trabajar.',
  },
  {
    id: 'ingot_plata',
    name: 'Plata',
    category: 'fabricacion',
    cost: 500,
    icon: '/assets/items/lingote_plata_app.webp',
    description: 'Lingote de plata pulida con brillo claro y acabado fino.',
  },
  {
    id: 'mango_lanza',
    name: 'Mango de Lanza',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/mango_lanza.webp',
    description: 'Asta larga de madera resistente con refuerzos metálicos.',
  },
  {
    id: 'mango_hacha_martillo',
    name: 'Mango de Hacha y Martillo',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/mango_hacha_martillo.webp',
    description: 'Mango robusto de madera oscura con remaches de bronce.',
  },
  {
    id: 'fragmento_quitina',
    name: 'Fragmento de Quitina',
    category: 'fabricacion',
    cost: 250,
    icon: '/assets/items/fragmento de quitina.webp',
    description: 'Placa dura de caparazón natural con textura fibrosa.',
  },
  {
    id: 'ingot_electrum',
    name: 'Electrum',
    category: 'fabricacion',
    cost: 650,
    icon: '/assets/items/lingote_electrum_app.webp',
    description: 'Lingote de aleación natural de oro y plata de tono pálido.',
  },
  {
    id: 'ingot_oro',
    name: 'Oro Fundido',
    category: 'fabricacion',
    cost: 800,
    icon: '/assets/items/lingote_oro_app.webp',
    description: 'Lingote pesado de oro puro de intenso brillo amarillo.',
  },
  // Kits / Fabricación
  {
    id: 'kit_herreria',
    name: 'Kit herrería',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/kit_de_herreria_app.webp',
    description: 'Conjunto de martillo, tenazas y herramientas metálicas.',
  },
  {
    id: 'kit_joyeria',
    name: 'Kit Joyería',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/kit_de_joyeria_app.webp',
    description: 'Estuche de pinzas finas y herramientas de precisión.',
  },
  {
    id: 'lomo_libro',
    name: 'Lomo de Grimorio',
    category: 'fabricacion',
    cost: 200,
    icon: '/assets/items/lomo_libro.webp',
    description: 'Lomo grueso de cuero cosido con refuerzos rígidos.',
  },
  {
    id: 'kit_inscripcion',
    name: 'Kit de Inscripción',
    category: 'fabricacion',
    cost: 250,
    icon: '/assets/items/kit_de_inscripcion_app.webp',
    description: 'Juego de tintero, pluma y hojas de pergamino.',
  },
  // Food / Comida
  {
    id: 'food_ramen',
    name: 'Ramen',
    category: 'comida',
    cost: 200,
    icon: '/assets/items/ramen.webp',
    description: 'Cuenco de caldo caliente con fideos, huevo y guarnición.',
  },
  {
    id: 'food_pan_ajo',
    name: 'Panes de ajo',
    category: 'comida',
    cost: 150,
    icon: '/assets/items/panes_de_ajo.webp',
    description: 'Rebanadas de pan tostado con mantequilla y ajo.',
  },
];

// Pool of rotating items that change every 24 hours
const ROTATING_POOLS = {
  mejora: [
    {
      id: 'rot_amatista',
      name: 'Amatista',
      category: 'mejora' as const,
      cost: 1000,
      icon: '/assets/items/amatista_app.webp',
      description: 'Gema translúcida de color violeta con facetas pulidas.',
      givesCrystals: 100,
    },
    {
      id: 'rot_esmeralda',
      name: 'Esmeralda',
      category: 'mejora' as const,
      cost: 1000,
      icon: '/assets/items/esmeralda_app.webp',
      description: 'Gema preciosa de color verde intenso y brillo vítreo.',
    },
    {
      id: 'rot_zafiro',
      name: 'Zafiro',
      category: 'mejora' as const,
      cost: 1000,
      icon: '/assets/items/zafiro_app.webp',
      description: 'Gema cristalina de tonalidad azul profunda.',
    },
    {
      id: 'rot_gema_recuerdo',
      name: 'Gema Recuerdo',
      category: 'mejora' as const,
      cost: 1500,
      icon: '/assets/items/gema_del_recuerdo.webp',
      description: 'Cristal azulado de facetas brillantes y reflejos claros.',
    },
    {
      id: 'rot_arcano_gema',
      name: 'Gema Arcana',
      category: 'mejora' as const,
      cost: 1250,
      icon: '/assets/items/arcano_gema_app.webp',
      description: 'Gema pulida de tonalidad azulada con destellos internos.',
    },
    {
      id: 'rot_divino_gema',
      name: 'Gema Divina',
      category: 'mejora' as const,
      cost: 1400,
      icon: '/assets/items/divino_gema_app.webp',
      description: 'Gema luminosa de tonos dorados y superficie tersa.',
    },
    {
      id: 'rot_ascuas_salvajes',
      name: 'Ascuas Salvajes',
      category: 'mejora' as const,
      cost: 850,
      icon: '/assets/items/ascuas_salvajes.webp',
      description: 'Fragmentos minerales incandescentes de color rojizo.',
    },
    {
      id: 'rot_botella_xp_3',
      name: 'Botella XP III',
      category: 'mejora' as const,
      cost: 600,
      icon: '/assets/items/botella_experiencia_lvl_3.webp',
      description: 'Frasco de cristal sellado con líquido luminoso.',
    },
    {
      id: 'rot_polvo_onirico',
      name: 'Polvo Onírico',
      category: 'mejora' as const,
      cost: 500,
      icon: '/assets/items/polvo_onirico.webp',
      description: 'Polvo mineral fino con ligeros destellos nacarados.',
    },
  ],
  fabricacion: [
    {
      id: 'rot_ingot_electrum',
      name: 'Electrum',
      category: 'fabricacion' as const,
      cost: 650,
      icon: '/assets/items/lingote_electrum_app.webp',
      description: 'Lingote de aleación natural de oro y plata de tono pálido.',
    },
    {
      id: 'rot_ingot_oro',
      name: 'Oro Fundido',
      category: 'fabricacion' as const,
      cost: 800,
      icon: '/assets/items/lingote_oro_app.webp',
      description: 'Lingote pesado de oro puro de intenso brillo amarillo.',
    },
    {
      id: 'rot_ingot_mithrill',
      name: 'Mithrill',
      category: 'fabricacion' as const,
      cost: 1200,
      icon: '/assets/items/lingote_mithrill_app.webp',
      description: 'Lingote de metal plateado extremadamente ligero y resistente.',
    },
    {
      id: 'rot_hierro_estelar',
      name: 'Hierro Estelar',
      category: 'fabricacion' as const,
      cost: 950,
      icon: '/assets/items/lingote_hierro_estelar_app.webp',
      description: 'Lingote metálico oscuro con vetas grisáceas brillantes.',
    },
    {
      id: 'rot_netherita',
      name: 'Netherita',
      category: 'fabricacion' as const,
      cost: 1800,
      icon: '/assets/items/lingote_netherita_app.webp',
      description: 'Lingote de metal muy denso, oscuro y de gran dureza.',
    },
    {
      id: 'rot_escamas_cryovain',
      name: 'Escamas Cryovain',
      category: 'fabricacion' as const,
      cost: 1100,
      icon: '/assets/items/escamas_de_cryovain.webp',
      description: 'Escamas gruesas de color blanco nacarado y tacto frío.',
    },
    {
      id: 'rot_sedas_exoticas',
      name: 'Sedas Exóticas',
      category: 'fabricacion' as const,
      cost: 750,
      icon: '/assets/items/sedas_exoticas_app.webp',
      description: 'Rollos de tela suave y ligera con acabado satinado.',
    },
    {
      id: 'rot_fragmento_quitina',
      name: 'Quitina Fuerte',
      category: 'fabricacion' as const,
      cost: 600,
      icon: '/assets/items/fragmento_de_quitina.webp',
      description: 'Placas gruesas de caparazón endurecido.',
    },
    {
      id: 'rot_kit_inscripcion',
      name: 'Kit Inscripción',
      category: 'fabricacion' as const,
      cost: 150,
      icon: '/assets/items/kit_de_inscripcion_app.webp',
      description: 'Juego de tintero, pluma y hojas de pergamino.',
    },
    {
      id: 'rot_kit_peleteria',
      name: 'Kit Peletería',
      category: 'fabricacion' as const,
      cost: 150,
      icon: '/assets/items/kit_de_peleteria_app.webp',
      description: 'Conjunto de agujas gruesas, hilo resistente y cuchilla.',
    },
  ],
  comida: [
    {
      id: 'rot_food_shushi',
      name: 'Sushi Dragón',
      category: 'comida' as const,
      cost: 300,
      icon: '/assets/items/Shushi.webp',
      description: 'Piezas frescas de arroz envueltas con pescado y alga.',
    },
    {
      id: 'rot_food_pizza',
      name: 'Pizza Horno',
      category: 'comida' as const,
      cost: 400,
      icon: '/assets/items/pizza.webp',
      description: 'Masa horneada con salsa de tomate, queso fundido y hierbas.',
    },
    {
      id: 'rot_food_hamburguesa',
      name: 'Hamburguesa',
      category: 'comida' as const,
      cost: 350,
      icon: '/assets/items/hamburguesa.webp',
      description: 'Pan tierno relleno de carne asada, queso y vegetales.',
    },
    {
      id: 'rot_food_paella',
      name: 'Paella Jaime',
      category: 'comida' as const,
      cost: 450,
      icon: '/assets/items/palla.webp',
      description: 'Arroz cocinado con marisco variado y especias.',
    },
    {
      id: 'rot_food_quesarito',
      name: 'Quesarito',
      category: 'comida' as const,
      cost: 320,
      icon: '/assets/items/quesarito.webp',
      description: 'Tortilla enrollada y tostada con relleno de carne y queso fundido.',
    },
    {
      id: 'rot_food_mcbites',
      name: 'McBites Fuego',
      category: 'comida' as const,
      cost: 280,
      icon: '/assets/items/mcbites.webp',
      description: 'Bocados crujientes de carne empanada con un toque picante.',
    },
    {
      id: 'rot_food_arepas',
      name: 'Arepas Reina',
      category: 'comida' as const,
      cost: 220,
      icon: '/assets/items/arepas.webp',
      description: 'Masa de maíz dorada a la plancha con relleno sabroso.',
    },
    {
      id: 'rot_food_tortitas',
      name: 'Tortitas Dulces',
      category: 'comida' as const,
      cost: 260,
      icon: '/assets/items/tortitas.webp',
      description: 'Torre de tortitas esponjosas cubiertas de sirope dulce.',
    },
    {
      id: 'rot_food_kebab',
      name: 'Kebab Especiado',
      category: 'comida' as const,
      cost: 400,
      icon: '/assets/items/kebab.webp',
      description: 'Pan plano relleno de carne asada en láminas y salsa.',
    },
    {
      id: 'rot_food_tortilla',
      name: 'Tortilla Casera',
      category: 'comida' as const,
      cost: 350,
      icon: '/assets/items/tortilla_patata.webp',
      description: 'Tortilla tradicional de huevo cuajado con patata.',
    },
  ],
};

// Deterministic selection based on daily seed
function pickDailyItems<T>(pool: T[], seed: number, count: number): T[] {
  const result: T[] = [];
  const copy = [...pool];
  let s = Math.abs(seed);
  for (let i = 0; i < count && copy.length > 0; i++) {
    s = (s * 9301 + 49297) % 233280;
    const idx = Math.floor((s / 233280) * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}

// Sleek carved medieval wooden hanging beam matching Heroes color & Quest brass-riveted craftsmanship
const HeroesShelfDivider: React.FC<{ isFirst?: boolean }> = ({ isFirst = false }) => (
  <div
    className={`relative z-30 w-full shrink-0 flex items-center justify-center pointer-events-none select-none ${
      isFirst ? 'mt-0' : 'mt-2.5'
    }`}
  >
    <img
      src="/assets/items/shop_shelf_quest_v8.webp"
      alt=""
      referrerPolicy="no-referrer"
      draggable={false}
      className="w-full h-[14px] sm:h-[16px] object-fill drop-shadow-[0_4px_6px_rgba(14,5,1,0.72)]"
    />
  </div>
);

// Cadenita metálica individual que cuelga cada pergamino desde el palo de madera
const HangingChain: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 20"
    className="relative z-20 w-[12px] h-[14px] -mt-[4px] -mb-[6px] pointer-events-none select-none drop-shadow-[0_2px_2px_rgba(12,4,1,0.85)]"
  >
    {/* Eslabón superior oculto parcialmente tras el palo */}
    <rect
      x="5"
      y="0"
      width="6"
      height="7"
      rx="3"
      fill="none"
      stroke="#362210"
      strokeWidth="2.6"
    />
    <rect
      x="5"
      y="0"
      width="6"
      height="7"
      rx="3"
      fill="none"
      stroke="#b89154"
      strokeWidth="1.4"
    />
    {/* Eslabón central de canto */}
    <rect
      x="6.6"
      y="5"
      width="2.8"
      height="6.5"
      rx="1.4"
      fill="#2b190b"
      stroke="#d4ae6a"
      strokeWidth="0.9"
    />
    {/* Eslabón inferior enganchado al remache del pergamino */}
    <rect
      x="5"
      y="9.5"
      width="6"
      height="7.5"
      rx="3"
      fill="none"
      stroke="#362210"
      strokeWidth="2.6"
    />
    <rect
      x="5"
      y="9.5"
      width="6"
      height="7.5"
      rx="3"
      fill="none"
      stroke="#cfa563"
      strokeWidth="1.4"
    />
    {/* Argolla de enganche al pin */}
    <circle cx="8" cy="17.2" r="2.1" fill="#cfa563" stroke="#362210" strokeWidth="1" />
  </svg>
);

export const ShopView: React.FC = () => {
  const {
    gold,
    addGold,
    addCrystals,
    addTieflingTickets,
    addShelfItem,
    shelfInventory,
    tieflingTickets,
    pendingShopCategory,
    setPendingShopCategory,
  } = useGame();
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>(() => pendingShopCategory ?? 'oro');
  const [selectedItem, setSelectedItem] = useState<ShopItem | null>(null);

  useEffect(() => {
    if (!pendingShopCategory) return;
    setSelectedCategory(pendingShopCategory);
    setSelectedItem(null);
    setPendingShopCategory(null);
  }, [pendingShopCategory, setPendingShopCategory]);

  // 24-Hour Reset State
  const [nextResetTime, setNextResetTime] = useState<number>(() => {
    const saved = safeStorage.getItem(STORAGE_RESET_KEY);
    const now = Date.now();
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed > now) {
        return parsed;
      }
    }
    const next = now + 24 * 60 * 60 * 1000;
    safeStorage.setItem(STORAGE_RESET_KEY, next.toString());
    return next;
  });

  const [rotationSeed, setRotationSeed] = useState<number>(() => {
    const saved = safeStorage.getItem(STORAGE_SEED_KEY);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed)) return parsed;
    }
    const daySeed = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
    safeStorage.setItem(STORAGE_SEED_KEY, daySeed.toString());
    return daySeed;
  });

  const [timeRemaining, setTimeRemaining] = useState<number>(() => {
    return Math.max(0, Math.floor((nextResetTime - Date.now()) / 1000));
  });

  // Cycle reset handler
  const executeReset = useCallback(
    (manual: boolean = false) => {
      const now = Date.now();
      const newNext = now + 24 * 60 * 60 * 1000;
      const newSeed = rotationSeed + 1;

      safeStorage.setItem(STORAGE_RESET_KEY, newNext.toString());
      safeStorage.setItem(STORAGE_SEED_KEY, newSeed.toString());

      setNextResetTime(newNext);
      setRotationSeed(newSeed);
      setTimeRemaining(24 * 60 * 60);

      if (manual) {
        sound.playSFX('upgrade');
      }
    },
    [rotationSeed]
  );

  // Live 1-second countdown ticker
  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.floor((nextResetTime - Date.now()) / 1000));
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        executeReset(false);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [nextResetTime, executeReset]);

  // Format seconds into HH:MM:SS
  const formatRemainingTime = (totalSec: number): string => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Compute daily rotating items for today's seed
  const dailyRotatingItems = useMemo(() => {
    const rotatingGems = pickDailyItems(ROTATING_POOLS.mejora, rotationSeed * 7 + 1, 2).map((i) => ({
      ...i,
      isDaily: true,
    }));
    const rotatingMetals = pickDailyItems(ROTATING_POOLS.fabricacion, rotationSeed * 13 + 3, 2).map((i) => ({
      ...i,
      isDaily: true,
    }));
    const rotatingFoods = pickDailyItems(ROTATING_POOLS.comida, rotationSeed * 19 + 5, 2).map((i) => ({
      ...i,
      isDaily: true,
    }));

    return {
      mejora: rotatingGems,
      fabricacion: rotatingMetals,
      comida: rotatingFoods,
    };
  }, [rotationSeed]);

  // The 3 Canonical Rows of 4 items each for the 'ORO' view (matching image_abcac5c6.png)
  const canonicalRows: ShopItem[][] = useMemo(() => {
    return [
      // Row 1: The 4 Classic Gems (Rubí, Amatista, Diamante, Esmeralda)
      [
        {
          id: 'gem_rubi',
          name: 'Rubí',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/rubi_app.webp',
          description: 'Gema preciosa de color rojo intenso y brillo cristalino.',
        },
        {
          id: 'rot_amatista',
          name: 'Amatista',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/amatista_app.webp',
          description: 'Gema translúcida de color violeta con facetas pulidas.',
        },
        {
          id: 'gem_diamante',
          name: 'Diamante',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/diamante_app.webp',
          description: 'Gema transparente de extraordinaria dureza y gran pureza.',
        },
        {
          id: 'rot_esmeralda',
          name: 'Esmeralda',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/esmeralda_app.webp',
          description: 'Gema preciosa de color verde intenso y brillo vítreo.',
        },
      ],
      // Row 2: The 4 Core Metal Ingots (Cobre, Plata, Electrum, Oro)
      [
        {
          id: 'ingot_cobre',
          name: 'Cobre',
          category: 'fabricacion',
          cost: 350,
          icon: '/assets/items/lingote_cobre_app.webp',
          description: 'Lingote de cobre rojizo, blando y fácil de trabajar.',
        },
        {
          id: 'ingot_plata',
          name: 'Plata',
          category: 'fabricacion',
          cost: 500,
          icon: '/assets/items/lingote_plata_app.webp',
          description: 'Lingote de plata pulida con brillo claro y acabado fino.',
        },
        {
          id: 'rot_ingot_electrum',
          name: 'Electrum',
          category: 'fabricacion',
          cost: 650,
          icon: '/assets/items/lingote_electrum_app.webp',
          description: 'Lingote de aleación natural de oro y plata de tono pálido.',
        },
        {
          id: 'rot_ingot_oro',
          name: 'Oro',
          category: 'fabricacion',
          cost: 800,
          icon: '/assets/items/lingote_oro_app.webp',
          description: 'Lingote pesado de oro puro de intenso brillo amarillo.',
        },
      ],
      // Row 3: The 4 Artisan Kits (Kit herrería, Kit Inscripción, Kit Joyería, Kit peletería)
      [
        {
          id: 'kit_herreria',
          name: 'Kit herrería',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_herreria_app.webp',
          description: 'Conjunto de martillo, tenazas y herramientas metálicas.',
        },
        {
          id: 'rot_kit_inscripcion',
          name: 'Kit Inscripcio',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_inscripcion_app.webp',
          description: 'Juego de tintero, pluma y hojas de pergamino.',
        },
        {
          id: 'kit_joyeria',
          name: 'Kit Joyería',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_joyeria_app.webp',
          description: 'Estuche de pinzas finas y herramientas de precisión.',
        },
        {
          id: 'rot_kit_peleteria',
          name: 'Kit peletería',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_peleteria_app.webp',
          description: 'Conjunto de agujas gruesas, hilo resistente y cuchilla.',
        },
      ],
    ];
  }, []);

  // Category specific items chunked into rows of 4
  const categoryRows: ShopItem[][] = useMemo(() => {
    if (selectedCategory === 'oro' || selectedCategory === 'trajes') return canonicalRows;

    const fixedForCategory = FIXED_CORE_ITEMS.filter((i) => i.category === selectedCategory);
    const dailyForCategory = dailyRotatingItems[selectedCategory];
    const poolRemaining = ROTATING_POOLS[selectedCategory]
      .filter((i) => !dailyForCategory.some((d) => d.id === i.id))
      .map((i) => ({ ...i, isDaily: false }));

    const all = [...dailyForCategory, ...fixedForCategory, ...poolRemaining];
    const rows: ShopItem[][] = [];
    for (let i = 0; i < all.length; i += 4) {
      rows.push(all.slice(i, i + 4));
    }
    return rows;
  }, [selectedCategory, canonicalRows, dailyRotatingItems]);

  const handleSelectItem = (item: ShopItem) => {
    sound.playSFX('click');
    setSelectedItem(item);
  };

  const handleConfirmPurchase = (item: ShopItem, quantity: number) => {
    const qty = Math.max(1, Math.floor(quantity));
    const totalCost = item.cost * qty;
    if (gold >= totalCost) {
      sound.playSFX('coin');
      addGold(-totalCost);
      if (item.givesTieflingTickets) {
        addTieflingTickets(item.givesTieflingTickets * qty);
        setSelectedItem(null);
        return;
      }
      if (item.givesCrystals) {
        addCrystals(item.givesCrystals * qty);
      }

      // Map category to inventory
      let shelfCategory: 'materials' | 'food' | 'tools' = 'materials';
      if (item.category === 'comida') {
        shelfCategory = 'food';
      } else if (item.category === 'fabricacion') {
        shelfCategory = item.id.includes('kit') || item.name.toLowerCase().includes('kit') ? 'tools' : 'materials';
      } else {
        shelfCategory = 'materials';
      }

      addShelfItem({
        id: item.id,
        name: item.name,
        category: shelfCategory,
        count: qty,
        icon: item.icon,
        description: item.description,
        priceGold: Math.round(item.cost * 0.6),
        rarity: item.cost >= 1000 ? 'SSR' : item.cost >= 500 ? 'SR' : 'R',
        effectType: shelfCategory === 'food' ? 'xp' : undefined,
        effectValue: shelfCategory === 'food' ? 300 : undefined,
      });
      setSelectedItem(null);
    } else {
      sound.playSFX('hurt');
    }
  };

  const getOwnedCount = (item: ShopItem): number => {
    if (item.givesTieflingTickets) {
      return tieflingTickets;
    }
    const cleanName = item.name.trim().toLowerCase();
    return shelfInventory
      .filter((it) => it.id === item.id || it.name.trim().toLowerCase() === cleanName)
      .reduce((sum, it) => sum + it.count, 0);
  };

  const categoryTabs: {
    id: ShopCategory;
    label: string;
    icon: string;
  }[] = [
    { id: 'oro', label: 'ORO', icon: '/assets/items/moneda_de_moonhaven.webp' },
    { id: 'mejora', label: 'MEJORA', icon: '/assets/items/shop_icon_mejora.webp' },
    { id: 'fabricacion', label: 'FORJA', icon: '/assets/items/lingote_plata_app.webp' },
    { id: 'comida', label: 'COMIDA', icon: '/assets/items/ramen.webp' },
    { id: 'trajes', label: 'TRAJES', icon: '/assets/heropage/skinmat_arapos.webp' },
  ];

  if (selectedCategory === 'trajes') {
    return <SkinShopView onClose={() => setSelectedCategory('oro')} />;
  }

  return (
    <div className="relative w-full h-full flex-1 bg-[#4a200b] select-none overflow-hidden overscroll-none">
      {/* Integrated Medieval Shop Board (Lantern-Free, Full 3D Pillar Pedestal Relief & Native Planks) */}
      <img
        src="/assets/items/shop_board_quest_v16.webp"
        alt="Tablón Medieval de Tienda"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {/* 1. BUTTONS MASKED STRICTLY INSIDE THE UPPER INTEGRATED FRAME */}
      <div className="absolute left-[13.5%] right-[13.5%] top-[5.7%] h-[7.4%] z-20 overflow-hidden flex items-center justify-center px-1 rounded-[3px]">
        <div className="grid grid-cols-5 gap-1 w-full items-center">
          {categoryTabs.map((tab) => {
            const isActive = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setSelectedCategory(tab.id);
                }}
                className={`relative aspect-[340/230] w-full flex flex-col items-center justify-center p-0.5 cursor-pointer transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded group ${
                  isActive
                    ? 'scale-[1.03] brightness-105 drop-shadow-[0_2px_2px_rgba(18,6,1,0.85)]'
                    : 'opacity-85 hover:opacity-100 hover:scale-[1.01] drop-shadow-[0_2px_2px_rgba(18,6,1,0.65)]'
                }`}
              >
                <img
                  src="/assets/items/shop_tab_plaque_v9.webp"
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                />
                {isActive && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-[13%] inset-y-[16%] rounded-[2px] bg-[#FEF08A]/25 border border-[#F59E0B] pointer-events-none z-10"
                  />
                )}
                <div className="relative z-20 flex flex-col items-center justify-center gap-0.5">
                  <img
                    src={tab.icon}
                    alt={tab.label}
                    referrerPolicy="no-referrer"
                    className={`w-4 h-4 object-contain drop-shadow-[0_1.5px_2px_rgba(45,20,5,0.55)] transition-transform ${
                      isActive ? 'scale-105' : 'group-hover:scale-105'
                    }`}
                  />
                  <span
                    className={`text-[6.8px] sm:text-[7.2px] font-serif font-black uppercase tracking-wide leading-none whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,245,220,0.45)] ${
                      isActive ? 'text-[#2b0d02]' : 'text-[#4a1e09]'
                    }`}
                  >
                    {tab.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. ITEMS MASKED STRICTLY INSIDE THE SHORTENED LOWER INTEGRATED FRAME */}
      <div className="absolute left-[13.6%] right-[13.6%] top-[23.0%] bottom-[24.0%] z-10 overflow-hidden rounded-[2px] shadow-[inset_0_5px_10px_rgba(14,5,1,0.5)]">
        <div className="w-full h-full overflow-y-auto overflow-x-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden px-1.5 pt-1.5 pb-2 flex flex-col">
          {categoryRows.map((row, rowIndex) => (
            <React.Fragment key={`row-${rowIndex}`}>
              <HeroesShelfDivider isFirst={rowIndex === 0} />

              <div className="grid grid-cols-4 gap-1.5 w-full shrink-0">
                {row.map((item) => (
                  <div key={item.id} className="flex flex-col items-center w-full group">
                    <HangingChain />

                    <button
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`relative z-10 aspect-[300/380] w-full flex flex-col items-center justify-between px-1 pt-[15px] pb-1.5 cursor-pointer transition-transform duration-150 origin-top group-hover:scale-[1.03] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] rounded-sm ${
                        item.isDaily ? 'ring-2 ring-[#F5C542]' : ''
                      }`}
                      title={`Ver detalles y comprar ${item.name} por ${item.cost} Oro`}
                    >
                      {/* Pinned Heroes-Style Aged Speckled Parchment Sheet */}
                      <img
                        src="/assets/items/shop_heroes_paper_v7.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0 drop-shadow-[0_2px_4px_rgba(18,6,1,0.6)] group-hover:brightness-105 transition-all"
                      />

                      {/* Subtle Daily Rotating Material Indicator */}
                      {item.isDaily && (
                        <div className="absolute -top-0.5 right-0.5 z-20 px-1 py-[1px] bg-[#b45309] border border-[#f5d08a] text-[#fff8e7] font-black text-[5.5px] tracking-wide leading-none rounded-[2px] shadow-[0_1px_2px_rgba(18,6,1,0.75)]">
                          HOY
                        </div>
                      )}

                      {/* Top: Crisp Dark Ink Item Title on Parchment */}
                      <div className="relative z-10 w-full text-center px-0.5">
                        <span className="font-serif font-bold text-[7px] sm:text-[7.5px] text-[#3d1604] tracking-tight leading-none truncate block">
                          {item.name}
                        </span>
                      </div>

                      {/* Center: Normalized Item Icon (same visual size across all canvases) */}
                      <div className="relative z-10 flex-1 flex items-center justify-center my-0.5 w-full min-h-[30px] px-0.5">
                        {item.icon === TIEFLING_TICKET_ICON ? (
                          <TieflingTicketIcon
                            src={item.icon}
                            alt={item.name}
                            className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] object-contain group-hover:scale-106 transition-transform filter drop-shadow-[0_2px_3px_rgba(45,20,5,0.55)]"
                          />
                        ) : (
                          <NormalizedItemIcon
                            src={item.icon}
                            alt={item.name}
                            boxClassName="w-[32px] h-[32px] sm:w-[34px] sm:h-[34px] group-hover:scale-106 transition-transform"
                            imgClassName="filter drop-shadow-[0_2px_3px_rgba(45,20,5,0.45)]"
                          />
                        )}
                      </div>

                      {/* Bottom: Warm Burnished Brass Price Button */}
                      <div className="relative z-10 w-[92%] h-[16px] sm:h-[18px] flex items-center justify-center group-hover:brightness-110 transition-all">
                        <img
                          src="/assets/items/shop_buy_btn.webp"
                          alt="Comprar"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                        />
                        <div className="relative z-10 flex items-center justify-center gap-0.5 px-1">
                          <img
                            src="/assets/items/moneda_de_moonhaven.webp"
                            alt="Oro"
                            referrerPolicy="no-referrer"
                            className="w-2.5 h-2.5 object-contain"
                          />
                          <span className="font-mono tabular-nums font-black text-[7.5px] sm:text-[8px] text-[#220d03] leading-none drop-shadow-[0_1px_0_rgba(255,240,210,0.35)]">
                            {item.cost}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </React.Fragment>
          ))}

          {/* Quiet Unboxed Daily Rotation Timer inside the Notice Board */}
          <div className="pt-2.5 pb-0.5 text-center text-[8.5px] font-extrabold text-[#f6e3c2] tracking-wide drop-shadow-[0_1.5px_2px_rgba(16,5,1,0.98)]">
            Renovación diaria ·{' '}
            <span className="font-mono tabular-nums text-[#f5d08a]">
              {formatRemainingTime(timeRemaining)}
            </span>
          </div>
        </div>
      </div>

      {/* Modal de confirmación y cantidad de compra */}
      {selectedItem && (
        <ShopPurchaseModal
          item={selectedItem}
          gold={gold}
          ownedCount={getOwnedCount(selectedItem)}
          onConfirm={handleConfirmPurchase}
          onClose={() => setSelectedItem(null)}
        />
      )}
    </div>
  );
};
