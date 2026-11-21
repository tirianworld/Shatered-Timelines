import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import { X, Sparkles, PackageCheck } from 'lucide-react';

type ShopCategory = 'oro' | 'mejora' | 'fabricacion' | 'comida';

interface ShopItem {
  id: string;
  name: string;
  category: 'mejora' | 'fabricacion' | 'comida';
  cost: number;
  icon: string;
  description: string;
  givesCrystals?: number;
  isDaily?: boolean;
}

interface PromoBundle {
  id: string;
  title: string;
  subtitle: string;
  bannerImage: string;
  cost: number;
  rewardCrystals: number;
  items: { name: string; count: number; icon: string }[];
  description: string;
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
    description: 'Gema imbuida de calor volcánico para despertar habilidades de fuego.',
  },
  {
    id: 'gem_diamante',
    name: 'Diamante',
    category: 'mejora',
    cost: 1000,
    icon: '/assets/items/diamante_app.webp',
    description: 'Gema indestructible para ascender estrellas de héroes legendarios.',
  },
  // Metals / Fabricación
  {
    id: 'ingot_hierro',
    name: 'Lingote de Hierro',
    category: 'fabricacion',
    cost: 200,
    icon: '/assets/items/lingote_app.webp',
    description: 'Lingote de hierro templado indispensable para forjar espadas y armaduras.',
  },
  {
    id: 'mango_espada',
    name: 'Mango de Espada',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/aistudio/mango_de_espada_ITEM_80f48554.webp',
    description: 'Mango artesanal con guarda de bronce y empuñadura de cuero para forjar espadas.',
  },
  {
    id: 'ingot_cobre',
    name: 'Cobre',
    category: 'fabricacion',
    cost: 350,
    icon: '/assets/items/lingote_cobre_app.webp',
    description: 'Lingote maleable para forjar armas iniciales y accesorios.',
  },
  {
    id: 'ingot_plata',
    name: 'Plata',
    category: 'fabricacion',
    cost: 500,
    icon: '/assets/items/lingote_plata_app.webp',
    description: 'Plata bendecida por los sacerdotes del Bastión de Icespear.',
  },
  {
    id: 'mango_lanza',
    name: 'Mango de Lanza',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/mango_lanza.webp',
    description: 'Asta resistente reforzada para montar puntas de lanza y tridentes.',
  },
  {
    id: 'mango_hacha_martillo',
    name: 'Mango de Hacha y Martillo',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/mango_hacha_martillo.webp',
    description: 'Mango reforzado de madera oscura y engarces de bronce anaranjado para hachas y martillos.',
  },
  {
    id: 'fragmento_quitina',
    name: 'Fragmento de Quitina',
    category: 'fabricacion',
    cost: 250,
    icon: '/assets/items/fragmento de quitina.webp',
    description: 'Caparazón orgánico hiperresistente cosechado de colosos de hielo.',
  },
  {
    id: 'ingot_electrum',
    name: 'Electrum',
    category: 'fabricacion',
    cost: 650,
    icon: '/assets/items/lingote_electrum_app.webp',
    description: 'Aleación noble de oro y plata de gran afinidad arcana.',
  },
  {
    id: 'ingot_oro',
    name: 'Oro Fundido',
    category: 'fabricacion',
    cost: 800,
    icon: '/assets/items/lingote_oro_app.webp',
    description: 'Lingote macizo para forja de reliquias de la Casa Loux.',
  },
  // Kits / Fabricación
  {
    id: 'kit_herreria',
    name: 'Kit herrería',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/kit_de_herreria_app.webp',
    description: 'Herramientas básicas para temple de aceros y espadas.',
  },
  {
    id: 'kit_joyeria',
    name: 'Kit Joyería',
    category: 'fabricacion',
    cost: 150,
    icon: '/assets/items/kit_de_joyeria_app.webp',
    description: 'Alicates de precisión para engarzar anillos y amuletos.',
  },
  {
    id: 'lomo_libro',
    name: 'Lomo de Grimorio',
    category: 'fabricacion',
    cost: 200,
    icon: '/assets/items/lomo_libro.webp',
    description: 'Lomo de cuero reforzado y escamas para encuadernar grimorios.',
  },
  {
    id: 'kit_inscripcion',
    name: 'Kit de Inscripción',
    category: 'fabricacion',
    cost: 250,
    icon: '/assets/items/kit_de_inscripcion_app.webp',
    description: 'Tintas rúnicas, plumas y pergaminos para encantar grimorios.',
  },
  // Food / Comida
  {
    id: 'food_ramen',
    name: 'Ramen',
    category: 'comida',
    cost: 200,
    icon: '/assets/items/ramen.webp',
    description: 'Caldo humeante con fideos y huevo que restaura energía vital.',
  },
  {
    id: 'food_pan_ajo',
    name: 'Panes de ajo',
    category: 'comida',
    cost: 150,
    icon: '/assets/items/panes_de_ajo.webp',
    description: 'Tostadas crujientes con mantequilla y ajo aromatizado.',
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
      description: 'Cristal prismático para resonar con el portal astral.',
      givesCrystals: 100,
    },
    {
      id: 'rot_esmeralda',
      name: 'Esmeralda',
      category: 'mejora' as const,
      cost: 1000,
      icon: '/assets/items/esmeralda_app.webp',
      description: 'Joya forestal que canaliza la vitalidad de los manantiales.',
    },
    {
      id: 'rot_zafiro',
      name: 'Zafiro',
      category: 'mejora' as const,
      cost: 1000,
      icon: '/assets/items/zafiro_app.webp',
      description: 'Gema de agua profunda para encantar báculos y grimorios.',
    },
    {
      id: 'rot_gema_recuerdo',
      name: 'Gema Recuerdo',
      category: 'mejora' as const,
      cost: 1500,
      icon: '/assets/items/gema_del_recuerdo.webp',
      description: 'Reliquia milenaria que almacena memorias de héroes caídos.',
    },
    {
      id: 'rot_arcano_gema',
      name: 'Gema Arcana',
      category: 'mejora' as const,
      cost: 1250,
      icon: '/assets/items/arcano_gema_app.webp',
      description: 'Condensado de pura energía mística para ascensos arcanos.',
    },
    {
      id: 'rot_divino_gema',
      name: 'Gema Divina',
      category: 'mejora' as const,
      cost: 1400,
      icon: '/assets/items/divino_gema_app.webp',
      description: 'Resplandor bendito otorgado por el Tribunal Sagrado.',
    },
    {
      id: 'rot_ascuas_salvajes',
      name: 'Ascuas Salvajes',
      category: 'mejora' as const,
      cost: 850,
      icon: '/assets/items/ascuas_salvajes.webp',
      description: 'Fuego indómito de bestias abisales para despertar talentos.',
    },
    {
      id: 'rot_botella_xp_3',
      name: 'Botella XP III',
      category: 'mejora' as const,
      cost: 600,
      icon: '/assets/items/botella_experiencia_lvl_3.webp',
      description: 'Elixir de sabiduría pura para acelerar el ascenso heroico.',
    },
    {
      id: 'rot_polvo_onirico',
      name: 'Polvo Onírico',
      category: 'mejora' as const,
      cost: 500,
      icon: '/assets/items/polvo_onirico.webp',
      description: 'Polvo de estrellas que refuerza el espíritu de batalla.',
    },
  ],
  fabricacion: [
    {
      id: 'rot_ingot_electrum',
      name: 'Electrum',
      category: 'fabricacion' as const,
      cost: 650,
      icon: '/assets/items/lingote_electrum_app.webp',
      description: 'Aleación noble de oro y plata de gran afinidad arcana.',
    },
    {
      id: 'rot_ingot_oro',
      name: 'Oro Fundido',
      category: 'fabricacion' as const,
      cost: 800,
      icon: '/assets/items/lingote_oro_app.webp',
      description: 'Lingote macizo para forja de reliquias de la Casa Loux.',
    },
    {
      id: 'rot_ingot_mithrill',
      name: 'Mithrill',
      category: 'fabricacion' as const,
      cost: 1200,
      icon: '/assets/items/lingote_mithrill_app.webp',
      description: 'Metal legendario, liviano como pluma y duro como dragón.',
    },
    {
      id: 'rot_hierro_estelar',
      name: 'Hierro Estelar',
      category: 'fabricacion' as const,
      cost: 950,
      icon: '/assets/items/lingote_hierro_estelar_app.webp',
      description: 'Hierro caído del firmamento con propiedades antimagia.',
    },
    {
      id: 'rot_netherita',
      name: 'Netherita',
      category: 'fabricacion' as const,
      cost: 1800,
      icon: '/assets/items/lingote_netherita_app.webp',
      description: 'Lingote forjado en el núcleo abisal, prácticamente indestructible.',
    },
    {
      id: 'rot_escamas_cryovain',
      name: 'Escamas Cryovain',
      category: 'fabricacion' as const,
      cost: 1100,
      icon: '/assets/items/escamas_de_cryovain.webp',
      description: 'Escamas del dragón blanco de las cumbres heladas.',
    },
    {
      id: 'rot_sedas_exoticas',
      name: 'Sedas Exóticas',
      category: 'fabricacion' as const,
      cost: 750,
      icon: '/assets/items/sedas_exoticas_app.webp',
      description: 'Fibras arcanas para túnicas mágicas de hechiceros.',
    },
    {
      id: 'rot_fragmento_quitina',
      name: 'Quitina Fuerte',
      category: 'fabricacion' as const,
      cost: 600,
      icon: '/assets/items/fragmento_de_quitina.webp',
      description: 'Placas resistentes para corazas ligeras de cazador.',
    },
    {
      id: 'rot_kit_inscripcion',
      name: 'Kit Inscripción',
      category: 'fabricacion' as const,
      cost: 150,
      icon: '/assets/items/kit_de_inscripcion_app.webp',
      description: 'Tintas rúnicas y pergaminos para encantar grimorios.',
    },
    {
      id: 'rot_kit_peleteria',
      name: 'Kit Peletería',
      category: 'fabricacion' as const,
      cost: 150,
      icon: '/assets/items/kit_de_peleteria_app.webp',
      description: 'Agujas y tendones para curtir corazas de cuero y quitina.',
    },
  ],
  comida: [
    {
      id: 'rot_food_shushi',
      name: 'Sushi Dragón',
      category: 'comida' as const,
      cost: 300,
      icon: '/assets/items/Shushi.webp',
      description: 'Rollos frescos de salmón de las profundidades árticas.',
    },
    {
      id: 'rot_food_pizza',
      name: 'Pizza Horno',
      category: 'comida' as const,
      cost: 400,
      icon: '/assets/items/pizza.webp',
      description: 'Horneada a leña con queso fundido y orégano silvestre.',
    },
    {
      id: 'rot_food_hamburguesa',
      name: 'Hamburguesa',
      category: 'comida' as const,
      cost: 350,
      icon: '/assets/items/hamburguesa.webp',
      description: 'Deliciosa hamburguesa artesanal con carne de las colinas.',
    },
    {
      id: 'rot_food_paella',
      name: 'Paella Jaime',
      category: 'comida' as const,
      cost: 450,
      icon: '/assets/items/palla.webp',
      description: 'Arroz al azafrán con marisco fresco cocinado por el chef.',
    },
    {
      id: 'rot_food_quesarito',
      name: 'Quesarito',
      category: 'comida' as const,
      cost: 320,
      icon: '/assets/items/quesarito.webp',
      description: 'Burrito tostado rebosante de cuatro quesos fundidos.',
    },
    {
      id: 'rot_food_mcbites',
      name: 'McBites Fuego',
      category: 'comida' as const,
      cost: 280,
      icon: '/assets/items/mcbites.webp',
      description: 'Bocados crujientes con especias picantes del desierto.',
    },
    {
      id: 'rot_food_arepas',
      name: 'Arepas Reina',
      category: 'comida' as const,
      cost: 220,
      icon: '/assets/items/arepas.webp',
      description: 'Masa de maíz dorada rellena de pollo y aguacate.',
    },
    {
      id: 'rot_food_tortitas',
      name: 'Tortitas Dulces',
      category: 'comida' as const,
      cost: 260,
      icon: '/assets/items/tortitas.webp',
      description: 'Torre de tortitas esponjosas bañadas en sirope dorado.',
    },
    {
      id: 'rot_food_kebab',
      name: 'Kebab Especiado',
      category: 'comida' as const,
      cost: 400,
      icon: '/assets/items/kebab.webp',
      description: 'Pan de pita relleno de carne asada y salsa tártara.',
    },
    {
      id: 'rot_food_tortilla',
      name: 'Tortilla Casera',
      category: 'comida' as const,
      cost: 350,
      icon: '/assets/items/tortilla_patata.webp',
      description: 'Tortilla de patatas tradicional recién cuajada y jugosa.',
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

// Carved Roasted-Wood Shop Shelf Divider with Antique Brass Center Stud
const OrnateShelfDivider: React.FC = () => (
  <div className="relative w-full h-3 my-1.5 shrink-0 flex items-center justify-center pointer-events-none select-none">
    <div className="w-full h-[6px] rounded-full bg-gradient-to-b from-[#7a3918] via-[#4d200a] to-[#230c03] border-y border-[#140602] shadow-[0_3px_5px_rgba(0,0,0,0.8)]" />
    <div className="absolute w-2.5 h-2.5 rotate-45 rounded-[2px] border border-[#b47b34] bg-[#5c2c12] shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />
  </div>
);

export const ShopView: React.FC = () => {
  const { gold, addGold, addCrystals, addShelfItem, shelfInventory, sellShelfItem } = useGame();
  const [selectedCategory, setSelectedCategory] = useState<ShopCategory>('oro');
  const [purchaseToast, setPurchaseToast] = useState<{ message: string; success: boolean } | null>(null);
  const [selectedPromo, setSelectedPromo] = useState<PromoBundle | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);

  const sellableItems = useMemo(
    () =>
      shelfInventory
        .filter((it) => it.count > 0 && it.priceGold > 0)
        .sort((a, b) => {
          const aPriority = a.name.toLowerCase().includes('áurea') || a.name.toLowerCase().includes('aurea') ? 2 : a.category === 'materials' ? 1 : 0;
          const bPriority = b.name.toLowerCase().includes('áurea') || b.name.toLowerCase().includes('aurea') ? 2 : b.category === 'materials' ? 1 : 0;
          if (aPriority !== bPriority) return bPriority - aPriority;
          return b.priceGold - a.priceGold;
        }),
    [shelfInventory]
  );

  const totalSellableCount = useMemo(
    () => sellableItems.reduce((sum, it) => sum + it.count, 0),
    [sellableItems]
  );

  const totalSellableValue = useMemo(
    () => sellableItems.reduce((sum, it) => sum + it.count * it.priceGold, 0),
    [sellableItems]
  );

  const handleSellQuantity = (item: (typeof sellableItems)[number], qty: number) => {
    const sellCount = Math.max(1, Math.min(item.count, qty));
    const ok = sellShelfItem(item.id, sellCount);
    if (ok) {
      const earned = item.priceGold * sellCount;
      setPurchaseToast({
        message: `¡Vendido ${sellCount}x ${item.name} por +${earned.toLocaleString()} Oro!`,
        success: true,
      });
      setTimeout(() => setPurchaseToast(null), 2500);
    }
  };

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
        setIsRotating(true);
        setTimeout(() => setIsRotating(false), 600);
        setPurchaseToast({
          message: '¡Tienda reseteada! Nuevos materiales disponibles hoy.',
          success: true,
        });
        setTimeout(() => setPurchaseToast(null), 3000);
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
          description: 'Gema imbuida de calor volcánico para despertar habilidades de fuego.',
        },
        {
          id: 'rot_amatista',
          name: 'Amatista',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/amatista_app.webp',
          description: 'Cristal prismático para resonar con el portal astral.',
        },
        {
          id: 'gem_diamante',
          name: 'Diamante',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/diamante_app.webp',
          description: 'Gema indestructible para ascender estrellas de héroes legendarios.',
        },
        {
          id: 'rot_esmeralda',
          name: 'Esmeralda',
          category: 'mejora',
          cost: 1000,
          icon: '/assets/items/esmeralda_app.webp',
          description: 'Joya forestal que canaliza la vitalidad de los manantiales.',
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
          description: 'Lingote maleable para forjar armas iniciales y accesorios.',
        },
        {
          id: 'ingot_plata',
          name: 'Plata',
          category: 'fabricacion',
          cost: 500,
          icon: '/assets/items/lingote_plata_app.webp',
          description: 'Plata bendecida por los sacerdotes del Bastión de Icespear.',
        },
        {
          id: 'rot_ingot_electrum',
          name: 'Electrum',
          category: 'fabricacion',
          cost: 650,
          icon: '/assets/items/lingote_electrum_app.webp',
          description: 'Aleación noble de oro y plata de gran afinidad arcana.',
        },
        {
          id: 'rot_ingot_oro',
          name: 'Oro',
          category: 'fabricacion',
          cost: 800,
          icon: '/assets/items/lingote_oro_app.webp',
          description: 'Lingote macizo para forja de reliquias de la Casa Loux.',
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
          description: 'Herramientas básicas para temple de aceros y espadas.',
        },
        {
          id: 'rot_kit_inscripcion',
          name: 'Kit Inscripcio',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_inscripcion_app.webp',
          description: 'Tintas rúnicas y pergaminos para encantar grimorios.',
        },
        {
          id: 'kit_joyeria',
          name: 'Kit Joyería',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_joyeria_app.webp',
          description: 'Alicates de precisión para engarzar anillos y amuletos.',
        },
        {
          id: 'rot_kit_peleteria',
          name: 'Kit peletería',
          category: 'fabricacion',
          cost: 150,
          icon: '/assets/items/kit_de_peleteria_app.webp',
          description: 'Agujas y tendones para curtir corazas de cuero y quitina.',
        },
      ],
    ];
  }, []);

  // Category specific items chunked into rows of 4
  const categoryRows: ShopItem[][] = useMemo(() => {
    if (selectedCategory === 'oro') return canonicalRows;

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

  // 3 Promotional Bundles matching the 3 top banners
  const promoBundles: PromoBundle[] = [
    {
      id: 'bundle_pablo',
      title: 'Ingredientes Extraplanares',
      subtitle: 'Mejora Mágica Avanzada',
      bannerImage: '/assets/items/baner_pablo.webp',
      cost: 5000,
      rewardCrystals: 500,
      items: [
        { name: 'Rubí', count: 5, icon: '/assets/items/rubi_app.webp' },
        { name: 'Amatista', count: 5, icon: '/assets/items/amatista_app.webp' },
        { name: 'Diamante', count: 5, icon: '/assets/items/diamante_app.webp' },
        { name: 'Esmeralda', count: 5, icon: '/assets/items/esmeralda_app.webp' },
        { name: 'Botella XP III', count: 8, icon: '/assets/items/botella_experiencia_lvl_3.webp' },
      ],
      description:
        'Lote exclusivo de alquimia celestial preparado por Pablo. Acelera el despertar y las habilidades de tus héroes.',
    },
    {
      id: 'bundle_anibal',
      title: 'Materiales Exclusivos',
      subtitle: 'Forja y Metalurgia Real',
      bannerImage: '/assets/items/banner_anibal.webp',
      cost: 4500,
      rewardCrystals: 400,
      items: [
        { name: 'Cobre', count: 10, icon: '/assets/items/lingote_cobre_app.webp' },
        { name: 'Plata', count: 10, icon: '/assets/items/lingote_plata_app.webp' },
        { name: 'Electrum', count: 8, icon: '/assets/items/lingote_electrum_app.webp' },
        { name: 'Oro', count: 6, icon: '/assets/items/lingote_oro_app.webp' },
        { name: 'Kit Herrería', count: 4, icon: '/assets/items/kit_de_herreria_app.webp' },
      ],
      description:
        'Compilación de tomos y metales selectos supervisados por Aníbal. Ideal para forjar armamento de alto rango.',
    },
    {
      id: 'bundle_jaime',
      title: 'Lote de Alimentos Gourmet',
      subtitle: 'Gran Banquete de la Taberna',
      bannerImage: '/assets/items/banner_jaime.webp',
      cost: 3000,
      rewardCrystals: 300,
      items: [
        { name: 'Ramen', count: 6, icon: '/assets/items/ramen.webp' },
        { name: 'Pizza', count: 4, icon: '/assets/items/pizza.webp' },
        { name: 'Hamburguesa', count: 4, icon: '/assets/items/hamburguesa.webp' },
        { name: 'Panes de Ajo', count: 8, icon: '/assets/items/panes_de_ajo.webp' },
      ],
      description:
        'El festín más abundante de Icespear cocinado por Jaime. Restaura el vigor y llena las alforjas de tu grupo.',
    },
  ];

  const handleBuyItem = (item: ShopItem) => {
    if (gold >= item.cost) {
      sound.playSFX('coin');
      addGold(-item.cost);
      if (item.givesCrystals) {
        addCrystals(item.givesCrystals);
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
        count: 1,
        icon: item.icon,
        description: item.description,
        priceGold: Math.round(item.cost * 0.6),
        rarity: item.cost >= 1000 ? 'SSR' : item.cost >= 500 ? 'SR' : 'R',
        effectType: shelfCategory === 'food' ? 'xp' : undefined,
        effectValue: shelfCategory === 'food' ? 300 : undefined,
      });

      setPurchaseToast({
        message: `¡Has comprado ${item.name}! Guardado en el inventario.`,
        success: true,
      });
      setTimeout(() => setPurchaseToast(null), 2500);
    } else {
      sound.playSFX('hurt');
      setPurchaseToast({
        message: `¡Oro insuficiente para ${item.name}!`,
        success: false,
      });
      setTimeout(() => setPurchaseToast(null), 2500);
    }
  };

  const handleBuyBundle = (bundle: PromoBundle) => {
    if (gold >= bundle.cost) {
      sound.playSFX('victory');
      addGold(-bundle.cost);
      addCrystals(bundle.rewardCrystals);

      // Save each item from the purchased bundle into the shelf inventory
      bundle.items.forEach((it) => {
        let cat: 'materials' | 'food' | 'tools' = 'materials';
        const lower = it.name.toLowerCase();
        if (lower.includes('kit')) {
          cat = 'tools';
        } else if (
          lower.includes('ramen') ||
          lower.includes('pizza') ||
          lower.includes('hamburguesa') ||
          lower.includes('pan') ||
          lower.includes('ajo')
        ) {
          cat = 'food';
        } else {
          cat = 'materials';
        }

        addShelfItem({
          name: it.name,
          category: cat,
          count: it.count,
          icon: it.icon,
          description: `Obtenido del lote especial: ${bundle.title}.`,
          rarity: 'SSR',
          priceGold: 200,
          effectType: cat === 'food' ? 'xp' : undefined,
          effectValue: cat === 'food' ? 350 : undefined,
        });
      });

      setPurchaseToast({
        message: `¡Adquirido: ${bundle.title}! Artículos guardados en el inventario.`,
        success: true,
      });
      setSelectedPromo(null);
      setTimeout(() => setPurchaseToast(null), 3000);
    } else {
      sound.playSFX('hurt');
      setPurchaseToast({
        message: '¡No tienes suficiente oro para este lote!',
        success: false,
      });
      setTimeout(() => setPurchaseToast(null), 2500);
    }
  };

  return (
    <div className="relative w-full h-full flex-1 flex flex-col justify-start bg-[#160d08] select-none overflow-hidden overscroll-none">
      {/* Cohesive Roasted-Wood Guild Merchant Counter Backdrop */}
      <img
        src="/assets/items/shop_screen_bg.webp"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {/* 1. TOP CARVED WOOD HEADER WITH OCTAGONAL PLAQUE, 24H TIMER & SELL BUTTON */}
      <div className="relative z-10 w-full aspect-[1120/192] shrink-0 select-none overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
        {/* Hand-Drawn Cartoony Carved Wood Header Plaque */}
        <img
          src="/assets/items/shop_top_header_plaque.webp"
          alt="Cabecera Tienda"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
        />

        {/* Integrated Octagonal Plaque with Title & 24h Countdown */}
        <div className="absolute top-[11%] left-1/2 -translate-x-1/2 w-[38%] h-[78%] z-10 flex flex-col items-center justify-center pointer-events-auto px-1">
          <h1 className="font-serif font-black text-[#f6e3c2] text-[10.5px] sm:text-[11.5px] tracking-[0.2em] uppercase leading-none drop-shadow-[0_1.5px_2px_rgba(12,4,1,0.98)]">
            TIENDA
          </h1>
          <div className="flex items-center justify-center mt-[3px]">
            <span className="text-[7px] sm:text-[7.5px] font-bold text-[#e8be6b] tracking-tight drop-shadow-[0_1px_1.5px_rgba(12,4,1,0.98)] leading-none text-center whitespace-nowrap">
              Reseteo:{' '}
              <span className="font-mono tabular-nums text-[#f6e3c2] font-black">{formatRemainingTime(timeRemaining)}</span>
            </span>
          </div>
        </div>

        {/* Hand-Drawn Cartoony Sell Loot / Carne Áurea Button */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setIsSellModalOpen(true);
          }}
          className="absolute right-[2.2%] top-1/2 -translate-y-1/2 w-[26.5%] h-[58%] z-20 flex items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-all group"
          title="Vender botín y Carne Áurea"
        >
          <img
            src="/assets/items/shop_sell_btn.webp"
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]"
          />
          <div className="relative z-10 flex items-center justify-center gap-1 px-1.5">
            <img
              src="/assets/items/shop_sell_icon.webp"
              alt="Vender"
              referrerPolicy="no-referrer"
              className="w-4 h-4 sm:w-[18px] sm:h-[18px] object-contain drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] shrink-0 group-hover:scale-105 transition-transform"
            />
            <span className="font-serif font-black text-[9.5px] sm:text-[10px] tracking-wider uppercase text-[#f6e3c2] drop-shadow-[0_1.5px_1.5px_rgba(0,0,0,0.98)] leading-none">
              Vender
            </span>
          </div>
          {totalSellableCount > 0 && (
            <span className="absolute -top-1 -right-0.5 z-30 min-w-[15px] h-[15px] px-1 flex items-center justify-center rounded-full bg-[#e8b44c] border border-[#2a1004] text-[#1a0802] font-mono tabular-nums font-black text-[8px] leading-none shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              {totalSellableCount}
            </span>
          )}
        </button>
      </div>

      {/* 2. 4 CARTOONY CATEGORY TABS (SITTING RIGHT UNDER THE SHELF BEAM) */}
      <div className="relative z-20 w-full px-[5.5%] sm:px-[6%] shrink-0 my-1.5">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {/* CATEGORY 1: ORO */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setSelectedCategory('oro');
            }}
            className={`relative aspect-[340/240] w-full flex flex-col items-center justify-center p-1 cursor-pointer transition-all duration-150 active:scale-95 group ${
              selectedCategory === 'oro'
                ? 'scale-[1.03] drop-shadow-[0_2px_6px_rgba(217,140,42,0.5)]'
                : 'opacity-85 hover:opacity-100 hover:scale-[1.01]'
            }`}
          >
            <img
              src="/assets/items/shop_category_frame.webp"
              alt="Fondo Botón"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
            />
            {selectedCategory === 'oro' && (
              <div className="absolute inset-[3px] rounded border border-[#e8a838]/85 pointer-events-none" />
            )}
            <div className="relative z-10 flex flex-col items-center justify-center gap-0.5 mt-0.5">
              <img
                src="/assets/items/moneda_de_moonhaven.webp"
                alt="Oro"
                referrerPolicy="no-referrer"
                className="w-5 h-5 sm:w-5.5 sm:h-5.5 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]"
              />
              <span className="text-[8px] sm:text-[8.5px] font-serif font-black text-[#f6e3c2] uppercase tracking-wider drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.98)] leading-none">
                ORO
              </span>
            </div>
          </button>

          {/* CATEGORY 2: MEJORA */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setSelectedCategory('mejora');
            }}
            className={`relative aspect-[340/240] w-full flex flex-col items-center justify-center p-1 cursor-pointer transition-all duration-150 active:scale-95 group ${
              selectedCategory === 'mejora'
                ? 'scale-[1.03] drop-shadow-[0_2px_6px_rgba(217,140,42,0.5)]'
                : 'opacity-85 hover:opacity-100 hover:scale-[1.01]'
            }`}
          >
            <img
              src="/assets/items/shop_category_frame.webp"
              alt="Fondo Botón"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
            />
            {selectedCategory === 'mejora' && (
              <div className="absolute inset-[3px] rounded border border-[#e8a838]/85 pointer-events-none" />
            )}
            <div className="relative z-10 flex flex-col items-center justify-center gap-0.5 mt-0.5">
              <img
                src="/assets/items/shop_icon_mejora.webp"
                alt="Mejora"
                referrerPolicy="no-referrer"
                className="w-5 h-5 sm:w-5.5 sm:h-5.5 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]"
              />
              <span className="text-[8px] sm:text-[8.5px] font-serif font-black text-[#f6e3c2] uppercase tracking-wider drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.98)] leading-none">
                MEJORA
              </span>
            </div>
          </button>

          {/* CATEGORY 3: FABRICACIÓN */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setSelectedCategory('fabricacion');
            }}
            className={`relative aspect-[340/240] w-full flex flex-col items-center justify-center p-1 cursor-pointer transition-all duration-150 active:scale-95 group ${
              selectedCategory === 'fabricacion'
                ? 'scale-[1.03] drop-shadow-[0_2px_6px_rgba(217,140,42,0.5)]'
                : 'opacity-85 hover:opacity-100 hover:scale-[1.01]'
            }`}
          >
            <img
              src="/assets/items/shop_category_frame.webp"
              alt="Fondo Botón"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
            />
            {selectedCategory === 'fabricacion' && (
              <div className="absolute inset-[3px] rounded border border-[#e8a838]/85 pointer-events-none" />
            )}
            <div className="relative z-10 flex flex-col items-center justify-center gap-0.5 mt-0.5">
              <img
                src="/assets/items/lingote_plata_app.webp"
                alt="Fabricación"
                referrerPolicy="no-referrer"
                className="w-5 h-5 sm:w-5.5 sm:h-5.5 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]"
              />
              <span className="text-[6.5px] sm:text-[7px] font-serif font-black text-[#f6e3c2] uppercase tracking-tight drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.98)] leading-none">
                FABRICACIÓN
              </span>
            </div>
          </button>

          {/* CATEGORY 4: COMIDA */}
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              setSelectedCategory('comida');
            }}
            className={`relative aspect-[340/240] w-full flex flex-col items-center justify-center p-1 cursor-pointer transition-all duration-150 active:scale-95 group ${
              selectedCategory === 'comida'
                ? 'scale-[1.03] drop-shadow-[0_2px_6px_rgba(217,140,42,0.5)]'
                : 'opacity-85 hover:opacity-100 hover:scale-[1.01]'
            }`}
          >
            <img
              src="/assets/items/shop_category_frame.webp"
              alt="Fondo Botón"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
            />
            {selectedCategory === 'comida' && (
              <div className="absolute inset-[3px] rounded border border-[#e8a838]/85 pointer-events-none" />
            )}
            <div className="relative z-10 flex flex-col items-center justify-center gap-0.5 mt-0.5">
              <img
                src="/assets/items/ramen.webp"
                alt="Comida"
                referrerPolicy="no-referrer"
                className="w-5 h-5 sm:w-5.5 sm:h-5.5 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)]"
              />
              <span className="text-[8px] sm:text-[8.5px] font-serif font-black text-[#f6e3c2] uppercase tracking-wider drop-shadow-[0_1.5px_1px_rgba(0,0,0,0.98)] leading-none">
                COMIDA
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* 4. MAIN STORE ITEMS VIEWPORT OVER COHESIVE MERCHANT COUNTER */}
      <div className="relative z-10 w-full flex-1 min-h-0 px-[6.5%] sm:px-[7%] pb-[58px] sm:pb-[62px] flex flex-col overflow-hidden">
        <div className="relative w-full flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar px-0.5 pt-0.5 pb-2 flex flex-col">
          {/* Shelf 1: 3 Promotional Banners (Pablo, Aníbal, Jaime) displayed in 'oro' tab */}
          {selectedCategory === 'oro' && (
            <>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 w-full shrink-0">
                {promoBundles.map((promo) => (
                  <button
                    key={promo.id}
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setSelectedPromo(promo);
                    }}
                    className="relative aspect-[1047/1503] w-full rounded-md border-2 border-[#7a3f1a] overflow-hidden cursor-pointer hover:scale-[1.02] active:scale-95 transition-transform shadow-[0_4px_10px_rgba(0,0,0,0.8)]"
                    title={promo.title}
                  >
                    <img
                      src={promo.bannerImage}
                      alt={promo.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-fill pointer-events-none select-none"
                    />
                  </button>
                ))}
              </div>

              {/* Wooden Shelf Plank between Banners and Row 1 */}
              <OrnateShelfDivider />
            </>
          )}

          {/* Shelves 2, 3, 4: Rows of 4 cartoony item cards separated by carved wood shelf planks */}
          {categoryRows.map((row, rowIndex) => (
            <React.Fragment key={`row-${rowIndex}`}>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 w-full shrink-0">
                {row.map((item) => (
                  <div
                    key={item.id}
                    className={`relative aspect-[300/380] w-full flex flex-col items-center justify-between px-1.5 pt-1.5 pb-1.5 group transition-transform hover:scale-[1.02] ${
                      item.isDaily ? 'drop-shadow-[0_0_6px_rgba(217,140,42,0.45)]' : ''
                    }`}
                  >
                    {/* Daily Rotating Material Brass Tag */}
                    {item.isDaily && (
                      <div className="absolute -top-1 -right-0.5 z-20 flex items-center gap-0.5 px-1 py-[1px] bg-[#c78624] border border-[#f5d08a] text-[#1a0802] font-black text-[6.5px] leading-none rounded shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                        <Sparkles className="w-1.5 h-1.5 text-[#2c1303]" />
                        <span>¡HOY!</span>
                      </div>
                    )}

                    {/* Cohesive Cartoony Wooden/Brass Item Card Frame */}
                    <img
                      src="/assets/items/shop_item_card_frame.webp"
                      alt="Marco"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)]"
                    />

                    {/* Top: Item Title */}
                    <div className="relative z-10 w-full pt-0.5 text-center px-0.5">
                      <span className="font-sans font-bold text-[7.8px] sm:text-[8.5px] text-[#f6e3c2] tracking-tight leading-none truncate block drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                        {item.name}
                      </span>
                    </div>

                    {/* Center: Item Icon */}
                    <div className="relative z-10 flex-1 flex items-center justify-center my-0.5 w-full min-h-[38px] sm:min-h-[42px] px-1">
                      <img
                        src={item.icon}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="max-h-[40px] sm:max-h-[44px] max-w-[40px] sm:max-w-[44px] w-auto h-auto object-contain filter drop-shadow-[0_3px_5px_rgba(0,0,0,0.9)] group-hover:scale-106 transition-transform"
                      />
                    </div>

                    {/* Bottom: Warm Burnished Brass Price Button */}
                    <button
                      type="button"
                      onClick={() => handleBuyItem(item)}
                      className="relative z-10 w-[92%] h-[19px] sm:h-[21px] flex items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-all mb-0.5"
                      title={`Comprar por ${item.cost} Oro`}
                    >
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
                          className="w-2.5 h-2.5 sm:w-3 sm:h-3 object-contain"
                        />
                        <span className="font-mono tabular-nums font-black text-[8.5px] sm:text-[9.5px] text-[#220d03] leading-none drop-shadow-[0_1px_0_rgba(255,240,210,0.35)]">
                          {item.cost}
                        </span>
                      </div>
                    </button>
                  </div>
                ))}
              </div>

              {/* Wooden Shelf Divider between rows */}
              {rowIndex < categoryRows.length - 1 && <OrnateShelfDivider />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* FLOATING PURCHASE CONFIRMATION TOAST */}
      {purchaseToast && (
        <div
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl border-2 text-xs font-bold shadow-2xl flex items-center gap-2 animate-fade-in pointer-events-none ${
            purchaseToast.success
              ? 'bg-[#220f06] border-[#b47b34] text-[#f6e3c2]'
              : 'bg-[#2e0b0b]/95 border-[#a33b3b] text-red-200'
          }`}
        >
          {purchaseToast.success ? (
            <PackageCheck className="w-4 h-4 text-emerald-400" />
          ) : (
            <X className="w-4 h-4 text-red-400" />
          )}
          <span>{purchaseToast.message}</span>
        </div>
      )}

      {/* PROMOTIONAL BUNDLE DETAIL MODAL */}
      {selectedPromo && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedPromo(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-3 select-none animate-fade-in"
        >
          <div className="relative w-full max-w-sm rounded-2xl p-4 bg-[#1d0d06] border-[3px] border-[#8b451b] shadow-[0_10px_30px_rgba(0,0,0,0.9)] space-y-3">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setSelectedPromo(null)}
              className="absolute top-2.5 right-2.5 text-stone-400 hover:text-amber-100 p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="text-center space-y-0.5 pt-1">
              <span className="text-[10px] uppercase font-bold text-[#d99b52] tracking-widest">
                OFERTA EXCLUSIVA
              </span>
              <h3 className="font-serif font-black text-[#f6e3c2] text-base">
                {selectedPromo.title}
              </h3>
              <p className="text-[11px] text-amber-200/75 font-medium">
                {selectedPromo.subtitle}
              </p>
            </div>

            {/* Banner Artwork Preview */}
            <div className="w-full h-36 rounded-xl overflow-hidden border border-[#7a3f1a] shadow-inner">
              <img
                src={selectedPromo.bannerImage}
                alt={selectedPromo.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* Description */}
            <p className="text-xs text-stone-300 leading-relaxed text-center">
              {selectedPromo.description}
            </p>

            {/* Included Items Grid */}
            <div className="bg-[#130703] border border-[#5a260e] rounded-xl p-2.5 space-y-1.5">
              <span className="text-[10px] font-bold text-[#e2ad63] uppercase tracking-wide flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#d99b52]" />
                Contenido del Paquete:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {selectedPromo.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 bg-[#220f06] border border-[#5a250c] rounded-lg px-2 py-1"
                  >
                    <img
                      src={it.icon}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 object-contain"
                    />
                    <span className="text-[11px] font-bold text-stone-200">
                      {it.name} <span className="text-[#e2ad63] font-mono tabular-nums">x{it.count}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedPromo(null)}
                className="flex-1 py-2 rounded-xl bg-[#2a1308] hover:bg-[#381a0b] border border-[#6b3416] text-stone-300 text-xs font-bold cursor-pointer transition-all"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => handleBuyBundle(selectedPromo)}
                className="flex-1 py-2 rounded-xl bg-[#9e6118] hover:bg-[#b57221] border border-[#d99b52] text-[#f6e3c2] font-serif font-black text-xs cursor-pointer shadow-lg transition-all flex items-center justify-center gap-1.5"
              >
                <img
                  src="/assets/items/moneda_de_moonhaven.webp"
                  alt="Oro"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain"
                />
                <span className="tabular-nums">Comprar ({selectedPromo.cost.toLocaleString()})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SELL LOOT / CARNE ÁUREA MODAL — CARVED WOOD & BRASS MERCHANT LEDGER */}
      {isSellModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSellModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-2.5 select-none animate-fade-in"
        >
          <div className="relative w-full max-w-[382px] aspect-[790/1114] max-h-[86vh] flex flex-col">
            {/* Hand-Drawn Cartoony Carved Oak & Brass Modal Frame */}
            <img
              src="/assets/items/shop_sell_modal_panel.webp"
              alt="Mostrador de Compra y Venta"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0 drop-shadow-[0_14px_34px_rgba(0,0,0,0.95)]"
            />

            {/* Top Carved Wooden Crest Title Plaque */}
            <div className="absolute top-[5.8%] left-1/2 -translate-x-1/2 w-[48%] h-[7.6%] z-20 flex items-center justify-center gap-1 px-2 pointer-events-none">
              <img
                src="/assets/items/shop_sell_icon.webp"
                alt=""
                referrerPolicy="no-referrer"
                className="w-4 h-4 object-contain drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] shrink-0"
              />
              <h3 className="font-serif font-black text-[#f6e3c2] text-[10.5px] tracking-[0.14em] uppercase leading-none drop-shadow-[0_1.5px_2px_rgba(12,4,1,0.98)] whitespace-nowrap">
                MOSTRADOR
              </h3>
            </div>

            {/* Hand-Drawn Cartoony Brass & Crimson Close Button */}
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setIsSellModalOpen(false);
              }}
              className="absolute top-[2.4%] right-[2.4%] z-30 w-8 h-8 cursor-pointer hover:brightness-110 active:scale-95 transition-all"
              title="Cerrar"
              aria-label="Cerrar mostrador"
            >
              <img
                src="/assets/items/shop_close_btn.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]"
              />
            </button>

            {/* Inner Recessed Dark Counter Content */}
            <div className="relative z-10 flex-1 min-h-0 flex flex-col px-[10.5%] pt-[15.5%] pb-[8.5%]">
              {/* Clean Unboxed Header Subtitle & Value Summary */}
              <div className="text-center pb-2 mb-1.5 border-b border-[#6e3a1a]/60 shrink-0 px-1">
                <p className="text-[10.5px] text-[#e7cfab] leading-snug">
                  Vende Carne Áurea, botín y excedentes por Oro inmediato.
                </p>
                {sellableItems.length > 0 && (
                  <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px] font-bold text-[#d99b52] tabular-nums">
                    <span>{totalSellableCount} uds</span>
                    <span aria-hidden="true" className="text-[#8a582e]">·</span>
                    <span className="inline-flex items-center gap-1 text-[#f3c669]">
                      <img
                        src="/assets/items/moneda_de_moonhaven.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-3 h-3 object-contain"
                      />
                      <span className="font-mono">+{totalSellableValue.toLocaleString()} Oro</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Scrollable List of Hand-Drawn Merchant Ledger Rows */}
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-1.5 pr-0.5 py-0.5">
                {sellableItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center py-8 px-3 text-center gap-2.5">
                    <img
                      src="/assets/items/shop_sell_icon.webp"
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-contain opacity-65 drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]"
                    />
                    <p className="text-xs text-[#cbb393] leading-relaxed">
                      No tienes objetos vendibles en la alforja ahora mismo. Derrota manadas en la mazmorra de Midas para conseguir{' '}
                      <span className="text-[#f0be67] font-bold">Carne Áurea</span> y tesoros.
                    </p>
                  </div>
                ) : (
                  sellableItems.map((item) => (
                    <div
                      key={item.id}
                      className="relative w-full min-h-[64px] flex items-center justify-between gap-2 px-2.5 py-2"
                    >
                      {/* Hand-Drawn Row Plaque Background */}
                      <img
                        src="/assets/items/shop_sell_row_frame.webp"
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]"
                      />

                      {/* Left: Square Wooden/Brass Item Slot + Item Info */}
                      <div className="relative z-10 flex items-center gap-2 min-w-0 flex-1">
                        <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                          <img
                            src="/assets/items/shop_sell_slot_frame.webp"
                            alt=""
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
                          />
                          <img
                            src={item.icon}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="relative z-10 w-7 h-7 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]"
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 z-20 px-1 rounded bg-[#220d03] border border-[#b87b2c] text-[#f6e3c2] text-[8.5px] font-black font-mono tabular-nums leading-tight shadow">
                            x{item.count}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-serif font-bold text-[#f6e3c2] truncate leading-tight drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.95)]">
                            {item.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-[9.5px] font-mono tabular-nums font-bold text-[#eab85b]">
                            <img
                              src="/assets/items/moneda_de_moonhaven.webp"
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-2.5 h-2.5 object-contain shrink-0"
                            />
                            <span className="truncate">+{item.priceGold.toLocaleString()} Oro c/u</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Hand-Drawn Brass Action Buttons (Vender 1 & Todo if count > 1) */}
                      <div className="relative z-10 flex flex-col items-end justify-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSellQuantity(item, 1)}
                          className="relative w-[76px] h-[23px] flex items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-all"
                          title={`Vender 1x ${item.name} (+${item.priceGold.toLocaleString()} Oro)`}
                        >
                          <img
                            src="/assets/items/shop_buy_btn.webp"
                            alt=""
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                          />
                          <span className="relative z-10 font-serif font-black text-[8.5px] tracking-wide uppercase text-[#220d03] leading-none whitespace-nowrap drop-shadow-[0_1px_0_rgba(255,240,210,0.35)]">
                            Vender 1
                          </span>
                        </button>

                        {item.count > 1 && (
                          <button
                            type="button"
                            onClick={() => handleSellQuantity(item, item.count)}
                            className="relative w-[76px] h-[20px] flex items-center justify-center cursor-pointer hover:brightness-110 active:scale-95 transition-all"
                            title={`Vender todo (+${(item.priceGold * item.count).toLocaleString()} Oro)`}
                          >
                            <img
                              src="/assets/items/shop_sell_btn.webp"
                              alt=""
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
                            />
                            <span className="relative z-10 font-serif font-black text-[7.5px] tracking-wide uppercase text-[#f6e3c2] leading-none whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] tabular-nums">
                              Todo (x{item.count})
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
