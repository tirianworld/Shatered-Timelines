import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import { loadTavernCookingStock, saveTavernCookingStock } from '../data/cookingData';
import { Sparkles, CheckCircle2, RotateCcw, AlertCircle, Utensils, Package, BookOpen, Shirt, Bone, Shield } from 'lucide-react';

const AutoRepeatItemIcon: React.FC<{ icon: string; name: string; className?: string }> = ({
  icon,
  name,
  className = 'w-full h-full object-contain',
}) => {
  const [errored, setErrored] = useState(false);

  if (errored) {
    const low = icon.toLowerCase();
    if (low.includes('skinmat_libro')) return <BookOpen className="w-4 h-4 text-[#fde68a]" />;
    if (low.includes('skinmat_arapos')) return <Shirt className="w-4 h-4 text-[#fde68a]" />;
    if (low.includes('skinmat_polvo_hadas')) return <Sparkles className="w-4 h-4 text-[#fde68a]" />;
    if (low.includes('skinmat_paquetes')) return <Package className="w-4 h-4 text-[#fde68a]" />;
    if (low.includes('skinmat_colmillo') || low.includes('skinmat_huesos')) return <Bone className="w-4 h-4 text-[#fde68a]" />;
    if (low.includes('skinmat_talisman')) return <Shield className="w-4 h-4 text-[#fde68a]" />;
    return <Package className="w-4 h-4 text-[#fde68a]" />;
  }

  return (
    <img
      src={icon}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};

export interface MissionAutoRewardItem {
  id: string;
  name: string;
  category: 'materials' | 'food';
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  icon: string;
  count: number;
  description: string;
}

export interface MissionAutoRewardConfig {
  gold: number;
  crystals: number;
  items: MissionAutoRewardItem[];
  tavernStockBonus?: Record<string, number>;
}

export const MISSION_AUTO_REWARDS: Record<string, MissionAutoRewardConfig> = {
  m1_tirano: {
    gold: 2500,
    crystals: 100,
    items: [
      {
        id: 'pocion_vida_tirano',
        name: 'Poción de Vida Mayor',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/items/pocion_vida.webp',
        count: 2,
        description: 'Poción de alta graduación para restaurar vitalidad de Magordito en combate.',
      },
      {
        id: 'ing_hortalizas_huerto',
        name: 'Hortalizas de Huerto',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/items/ing_hortalizas.webp',
        count: 3,
        description: 'Vegetales frescos cosechados para la cocina de la taberna.',
      },
    ],
    tavernStockBonus: { ing_hortalizas_huerto: 3 },
  },
  m2_robo: {
    gold: 3500,
    crystals: 150,
    items: [
      {
        id: 'kebab_recompensa',
        name: 'Kebab Especiado de Mercader',
        category: 'food',
        rarity: 'SR',
        icon: '/assets/items/kebab.webp',
        count: 2,
        description: 'Carne adobada y asada con vegetales en pan pita tradicional.',
      },
      {
        id: 'ing_carne_ahumada',
        name: 'Carne Seca Curada',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/items/ing_carne_seca.webp',
        count: 3,
        description: 'Carne secada al humo de abeto para platos reconstituyentes.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 3 },
  },
  m3_bosque: {
    gold: 4500,
    crystals: 200,
    items: [
      {
        id: 'fragmento_quitina',
        name: 'Fragmento de Quitina',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/items/fragmento_de_quitina.webp',
        count: 3,
        description: 'Placas resistentes de coraza de bestias del bosque para forja.',
      },
      {
        id: 'ing_setas_cueva',
        name: 'Setas de las Minas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/items/ing_setas_cueva.webp',
        count: 2,
        description: 'Hongos cavernícolas umami para estofados de la taberna.',
      },
      {
        id: 'ing_orejas_goblin',
        name: 'Orejas de Goblin',
        category: 'materials',
        rarity: 'SR',
        icon: '/src/assets/images/ing_orejas_goblin.webp',
        count: 3,
        description: 'Orejas puntiagudas recolectadas de los goblins del bosque para recetas del Fogón.',
      },
    ],
    tavernStockBonus: { ing_setas_cueva: 2, ing_orejas_goblin: 3 },
  },
  m4_puertas_selladas: {
    gold: 8000,
    crystals: 300,
    items: [
      {
        id: 'coraza_quitinosa_titan',
        name: 'Coraza del Devorador Quitinoso',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/fragmento_de_quitina.webp',
        count: 1,
        description: 'El núcleo de coraza blindada del coloso de las puertas selladas.',
      },
      {
        id: 'ing_carne_devorador',
        name: 'Carne de Devorador',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/ing_carne_devorador.webp',
        count: 3,
        description: 'Carne densa y marmolada protegida por la coraza quitinosa para cocina exótica.',
      },
    ],
    tavernStockBonus: { ing_carne_devorador: 3 },
  },
  m5_minas_historia: {
    gold: 5000,
    crystals: 200,
    items: [
      {
        id: 'plata_glimmerstone',
        name: 'Lingote de Plata Glimmerstone',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/lingote_de_plata.webp',
        count: 2,
        description: 'Plata subterránea pura de máxima pureza extraída en las minas.',
      },
      {
        id: 'ing_patata_montana',
        name: 'Patata de Icespear',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/items/ing_patata_rara.webp',
        count: 4,
        description: 'Tubérculo dorado resistente a las heladas, base para tortillas.',
      },
    ],
    tavernStockBonus: { ing_patata_montana: 4 },
  },
  m3_cuevas_rojo: {
    gold: 7000,
    crystals: 250,
    items: [
      {
        id: 'huevo_carmesi',
        name: 'Huevo Carmesí Calcificado',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/fragmento_de_quitina.webp',
        count: 1,
        description: 'Huevo mutante petrificado de la cámara de cría con maná primigenio.',
      },
      {
        id: 'ing_huevos_araknoide',
        name: 'Huevos de Araknoide',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/items/ing_huevos_araknoide.webp',
        count: 4,
        description: 'Huevos translúcidos recolectados en los nidos carmesíes de la colonia.',
      },
      {
        id: 'ing_larvas_araknoide',
        name: 'Larvas de Araknoide',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/items/ing_larvas_araknoide.webp',
        count: 4,
        description: 'Larvas cavernícolas ricas en proteínas y maná residual para salteados.',
      },
    ],
    tavernStockBonus: { ing_huevos_araknoide: 4, ing_larvas_araknoide: 4 },
  },
  m4_cuevas_azul: {
    gold: 8000,
    crystals: 250,
    items: [
      {
        id: 'aguja_criogenica',
        name: 'Aguja Criogénica Parasitaria',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/fragmento_de_quitina.webp',
        count: 1,
        description: 'Púa glacial extraída de los acechadores congelados.',
      },
      {
        id: 'fragmento_quitina',
        name: 'Fragmento de Quitina',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/items/fragmento_de_quitina.webp',
        count: 4,
        description: 'Material quitinoso denso para forja de armaduras.',
      },
    ],
  },
  m5_cuevas_zancudo: {
    gold: 10000,
    crystals: 350,
    items: [
      {
        id: 'pata_aguja_zancudo',
        name: 'Pata Aguja de Zancudo',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/fragmento_astral.webp',
        count: 1,
        description: 'Extremidad puntiaguda del Jefe Zancudo Espectral con esencia abisal.',
      },
      {
        id: 'ing_especias_dragon',
        name: 'Especias de Dragón',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/items/ing_especias_chili.webp',
        count: 3,
        description: 'Pimientos picantes secos para platos ardientes de combate.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 3 },
  },
  m6_puerta_laberinto: {
    gold: 15000,
    crystals: 500,
    items: [
      {
        id: 'llave_laberinto_desactivada',
        name: 'Llave Inerte del Laberinto de Lloth',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/llave_laberinto_desactivada.webp',
        count: 1,
        description: 'Llave de obsidiana con forma de araña arrojada tras el sellado del laberinto.',
      },
      {
        id: 'ing_carne_devorador',
        name: 'Carne de Devorador',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/ing_carne_devorador.webp',
        count: 4,
        description: 'Carne de los especímenes del abismo para el fogón de Paco.',
      },
    ],
    tavernStockBonus: { ing_carne_devorador: 4 },
  },
  m7_epilogo_aldea: {
    gold: 20000,
    crystals: 800,
    items: [
      {
        id: 'llave_laberinto_desactivada',
        name: 'Emblema de Glimmerstone y Sombra del Laberinto',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/llave_laberinto_desactivada.webp',
        count: 1,
        description: 'Insignia de gratitud del clan enano de Glimmerstone y vestigio sombrío del titiritero.',
      },
      {
        id: 'ing_carne_devorador',
        name: 'Carne de Devorador',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/ing_carne_devorador.webp',
        count: 5,
        description: 'Carne de los especímenes del abismo para el fogón de Paco.',
      },
    ],
    tavernStockBonus: { ing_carne_devorador: 5 },
  },
  m9_emboscada_ferton: {
    gold: 28000,
    crystals: 1000,
    items: [
      {
        id: 'insignia_guardia_negra',
        name: 'Insignia de la Guardia Áurea',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/portraits/guarda_negro_espada_thumb.webp',
        count: 2,
        description: 'Medallón de ébano con bordes de oro grabado con el blasón clandestino de Ferton.',
      },
      {
        id: 'alabarda_ebano_oro',
        name: 'Filo de Alabarda de Ébano y Oro',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/guarda_negro_alabarda_thumb.webp',
        count: 1,
        description: 'Hoja de corte forjada en aleación negra enriquecida con láminas de oro puro.',
      },
      {
        id: 'cofre_contrabando_ferton',
        name: 'Cofre Blindado de Contrabando de Ferton',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/guarda_negro_pesado_thumb.webp',
        count: 1,
        description: 'Cofre de roble reforzado con placas de ébano y runas doradas interceptado en el camino nevado.',
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/heropage/skinmat_paquetes.webp',
        count: 2,
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        count: 2,
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 5 },
  },
  m10_hobgoblin_boss: {
    gold: 25000,
    crystals: 600,
    items: [
      {
        id: 'trabuco_ebano_oro_ferton',
        name: 'Trabuco de Fuego de Ébano y Oro',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/combat/hobgoblin_fase3_idle.webp',
        count: 1,
        description: 'Arma de fuego reglamentaria imperial incautada tras abatir al Capataz Hoggoblin de Ferton.',
      },
      {
        id: 'ing_orejas_goblin',
        name: 'Orejas de Goblin',
        category: 'materials',
        rarity: 'SR',
        icon: '/src/assets/images/ing_orejas_goblin.webp',
        count: 5,
        description: 'Orejas puntiagudas incautadas al Capataz y su banda para recetas del Fogón.',
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/heropage/skinmat_paquetes.webp',
        count: 2,
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        count: 2,
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
      },
    ],
    tavernStockBonus: { ing_orejas_goblin: 5 },
  },
  m10c_callejon_hoggoblins: {
    gold: 35000,
    crystals: 1400,
    items: [
      {
        id: 'daga_dorada_sicario',
        name: 'Daga Curva de Ébano y Oro',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/hoggoblin_daga_thumb.webp',
        count: 2,
        description: 'Daga ligera con filigranas doradas requisada a los hoggoblins encapuchados del callejón.',
      },
      {
        id: 'tunica_negra_dorada_ferton',
        name: 'Túnica Negra y Dorada con Capucha',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/hoggoblin_ballesta_thumb.webp',
        count: 1,
        description: 'Prenda ceremonial de los sicarios clandestinos de Ferton, manchada de arcoíris luminiscente.',
      },
      {
        id: 'ing_orejas_goblin',
        name: 'Orejas de Goblin',
        category: 'materials',
        rarity: 'SR',
        icon: '/src/assets/images/ing_orejas_goblin.webp',
        count: 4,
        description: 'Orejas puntiagudas incautadas a los hoggoblins del callejón para recetas del Fogón.',
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/heropage/skinmat_paquetes.webp',
        count: 2,
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        count: 2,
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 6, ing_orejas_goblin: 4 },
  },
  m12_recibidor_mansion_ferton: {
    gold: 42000,
    crystals: 1600,
    items: [
      {
        id: 'bandeja_plata_ferton',
        name: 'Bandeja de Plata de la Mansión Ferton',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/bugbear_criado_thumb.webp',
        count: 2,
        description: 'Bandeja de plata maciza grabada con el blasón de Ferton, empleada por los criados bugbear del recibidor.',
      },
      {
        id: 'librea_criado_negra_oro',
        name: 'Librea Negra y Dorada de Ferton',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/bugbear_criado_thumb.webp',
        count: 1,
        description: 'Traje ceremonial de criado negro con botones y ribetes de oro, símbolo de la servidumbre marcada de Ferton.',
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/heropage/skinmat_paquetes.webp',
        count: 2,
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        count: 2,
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 6 },
  },
  m13_escaleras_durnik: {
    gold: 52000,
    crystals: 2000,
    items: [
      {
        id: 'martillo_enano_durnik',
        name: 'Martillo de Guerra de Durnik',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/durnik_thumb.webp',
        count: 1,
        description: 'Pesado martillo enano de acero y filigranas de oro incautado al guardaespaldas personal de Ferton.',
      },
      {
        id: 'cuerda_nudo_guardaespaldas',
        name: 'Soga Marinera Reforzada',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/durnik_thumb.webp',
        count: 2,
        description: 'Cuerda resistente empleada para maniatar firmemente a Durnik en las escaleras de la mansión.',
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/heropage/skinmat_paquetes.webp',
        count: 2,
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        count: 2,
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 8 },
  },
  m14_planta_intermedia_ferton: {
    gold: 64000,
    crystals: 2400,
    items: [
      {
        id: 'alcohol_en_gas_residuo',
        name: 'Esencia Destilada de Alcohol en Gas',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/alcohol_en_gas.webp',
        count: 1,
        description: 'Vapor alquímico duergar condensado tras emborrachar a toda la planta intermedia de Ferton.',
      },
      {
        id: 'insignia_aurea_tunica_ferton',
        name: 'Emblema Áureo y Túnica de Ferton',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/guarda_negro_espada_thumb.webp',
        count: 2,
        description: 'Insignia mezclada de la Guardia Áurea y los hoggoblins en túnicas negras y doradas de Ferton.',
      },
      {
        id: 'mat_paquetes_sospechosos',
        name: 'Paquetes Sospechosos',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/heropage/skinmat_paquetes.webp',
        count: 3,
        description: 'Bultos de contrabando con los avíos que no se encuentran en la sastrería.',
      },
      {
        id: 'mat_polvo_hadas',
        name: 'Polvo de Hadas',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/heropage/skinmat_polvo_hadas.webp',
        count: 3,
        description: 'Polvo irisado que da brillo y color a los tejidos encantados.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 10 },
  },
  m18_primera_camara_gorgon: {
    gold: 85000,
    crystals: 3200,
    items: [
      {
        id: 'cuerno_hierro_gorgon',
        name: 'Cuerno de Hierro del Gorgon',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/gorgon_thumb.webp',
        count: 1,
        description: 'Cuerno metálico forjado con placas rúnicas arrancado al Gorgon guardián de la Primera Cámara.',
      },
      {
        id: 'esquirla_niebla_petrificante',
        name: 'Esquirla de Niebla Petrificante',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/gorgon_thumb.webp',
        count: 2,
        description: 'Residuo sólido de acero verde cristalizado por el aliento petrificante del Gorgon.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 12 },
  },
  m19_segunda_camara_aire: {
    gold: 95000,
    crystals: 3600,
    items: [
      {
        id: 'nucleo_ciclonico_aire',
        name: 'Esencia Etérea del Elemental de Aire',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/elemental_aire_thumb.webp',
        count: 1,
        description: 'Vórtice cristalizado de viento puro arrancado al Elemental de Aire guardián de la Segunda Cámara.',
      },
      {
        id: 'filo_vendaval_triangular',
        name: 'Filo de Vendaval Condensado',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/elemental_aire_thumb.webp',
        count: 2,
        description: 'Fragmento afilado de aire comprimido procedente de las cuchillas triangulares de la Segunda Cámara.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 14 },
  },
  m20_tercera_camara_bulezau: {
    gold: 105000,
    crystals: 4000,
    items: [
      {
        id: 'glandula_putrefaccion_bulezau',
        name: 'Glándula de Putrefacción del Bulezau',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/bulezau_thumb.webp',
        count: 1,
        description: 'Órgano abisal impregnado de miasma verdoso-amarillento arrancado al Bulezau de la Tercera Cámara.',
      },
      {
        id: 'ceniza_miasma_bulezau',
        name: 'Ascua de Miasma con Moscas',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/bulezau_thumb.webp',
        count: 2,
        description: 'Brasa biliosa de fuego pútrido que conserva el zumbido de las moscas abisales de la Tercera Cámara.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 16 },
  },
  m22_cryovain_final: {
    gold: 135000,
    crystals: 4800,
    items: [
      {
        id: 'corazon_helado_cryovain',
        name: 'Corazón Helado de Cryovain',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/cryovain_boss_thumb.webp',
        count: 1,
        description: 'Núcleo dracónico de hielo eterno arrebatado a Cryovain en la cima de la montaña.',
      },
      {
        id: 'escamas_de_cryovain',
        name: 'Escamas de Cryovain',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/Escamas de Cryovain.webp',
        count: 3,
        description: 'Placas albogélidas indestructibles desprendidas del gran dragón blanco de Icespear.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 20 },
  },
  t2_c1_m1_trincheras_nomuertos: {
    gold: 3000,
    crystals: 120,
    items: [
      {
        id: 'hueso_trincheras_barracon',
        name: 'Fémur Agrietado de las Trincheras',
        category: 'materials',
        rarity: 'R',
        icon: '/assets/portraits/no_muerto_thumb.webp',
        count: 3,
        description: 'Restos óseos reanimados recuperados de los no muertos que custodian la entrada al barracón.',
      },
    ],
    tavernStockBonus: { ing_hortalizas_huerto: 3 },
  },
  t2_c1_m2_jauria_salas: {
    gold: 4500,
    crystals: 180,
    items: [
      {
        id: 'colmillo_perro_asalvajado',
        name: 'Colmillo de Perro Asalvajado',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/portraits/perro_asalvajado_thumb.webp',
        count: 2,
        description: 'Canino afilado de las jaurías hambrientas del barracón en ruinas.',
      },
      {
        id: 'blason_soldado_hueco',
        name: 'Jirón Carmesí de Soldado No Muerto',
        category: 'materials',
        rarity: 'SR',
        icon: '/assets/portraits/soldado_no_muerto_thumb.webp',
        count: 2,
        description: 'Retazo de capa harapienta perteneciente a la antigua guarnición.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 4 },
  },
  t2_c1_m3_custodios_anillo: {
    gold: 7500,
    crystals: 280,
    items: [
      {
        id: 'anillo_ladron_barracon',
        name: 'Anillo de Ladrón del Barracón',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/armadura_reanimada_thumb.webp',
        count: 1,
        description: 'Sortija grabada extraída del cofre hexagonal tras vencer a la Armadura Reanimada.',
      },
    ],
    tavernStockBonus: { ing_setas_cueva: 4 },
  },
  t2_c1_m4_arana_acorazada: {
    gold: 16000,
    crystals: 550,
    items: [
      {
        id: 'ojo_arana_acorazada',
        name: 'Ojo de la Araña Acorazada',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/arana_acorazada_thumb.webp',
        count: 1,
        description: 'Orbe ígneo cristalizado del colosal arácnido blindado de la cámara hexagonal.',
      },
      {
        id: 'telarana_arana_acorazada',
        name: 'Telaraña de la Araña Acorazada',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/arana_acorazada_thumb.webp',
        count: 2,
        description: 'Madeja de seda acerada altamente inflamable obtenida en las ruinas incandescentes.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 5 },
  },
  t2_c2_m1_ten_piedad: {
    gold: 20000,
    crystals: 680,
    items: [
      {
        id: 'clavo_culto_piedad',
        name: 'Clavo Consagrado del Culto a la Piedad',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/ten_piedad_thumb.webp',
        count: 1,
        description: 'Clavo ritual forjado en hierro bendecido arrancado de la osamenta de Ten Piedad.',
      },
      {
        id: 'zarza_maldita_santuario',
        name: 'Zarza Espinada del Santuario',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/ten_piedad_thumb.webp',
        count: 2,
        description: 'Raíz espinosa impregnada de penitencia recogida entre las losas rotas de la iglesia.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 6 },
  },
  t2_c3_m1_pantano_groffs: {
    gold: 11500,
    crystals: 360,
    items: [
      {
        id: 'colmillo_acido_groff',
        name: 'Colmillo Ácido de Groff',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/groff_latria_thumb.webp',
        count: 2,
        description: 'Colmillo impregnado de bilis corrosiva arrancado en los fosos de la Gran Torre.',
      },
    ],
    tavernStockBonus: { ing_setas_cueva: 5 },
  },
  t2_c3_m2_celdas_quasits: {
    gold: 13500,
    crystals: 420,
    items: [
      {
        id: 'garra_venenosa_quasit',
        name: 'Garra Ponzoñosa de Quasit',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/quasit_latria_thumb.webp',
        count: 2,
        description: 'Garra abisal rezumante de veneno recogida en las galerías de la Gran Torre.',
      },
    ],
    tavernStockBonus: { ing_hierbas_heladas: 5 },
  },
  t2_c3_m3_jauria_howlers: {
    gold: 16500,
    crystals: 500,
    items: [
      {
        id: 'pua_aullante_howler',
        name: 'Púa Ósea de Howler',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/howler_latria_thumb.webp',
        count: 2,
        description: 'Espina abisal vibrante de ecos psíquicos obtenida en el Puente de los Aullidos.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 5 },
  },
  t2_c3_m4_patio_asedio: {
    gold: 19500,
    crystals: 580,
    items: [
      {
        id: 'sello_celda_latria',
        name: 'Sello Férreo de la Gran Torre',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/quest_icons/t2_c3_m4_patio_asedio.webp',
        count: 1,
        description: 'Llave de hierro oscuro arrebatada a las bestias abisales de la muralla interior.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 6 },
  },
  t2_c3_m5_caballero_torre: {
    gold: 28000,
    crystals: 900,
    items: [
      {
        id: 'nucleo_acero_torre',
        name: 'Núcleo de Acero de la Gran Torre',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/caballero_torre_thumb.webp',
        count: 1,
        description: 'Corazón férreo del colosal Caballero de la Gran Torre.',
      },
      {
        id: 'fragmento_escudo_alado',
        name: 'Esquirla del Escudo Alado',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/escudo_caballero_torre.webp',
        count: 2,
        description: 'Placa grabada con alas plateadas desprendida durante el derrumbe del coloso.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 8 },
  },
  t2_c4_m2_sala_crawlers: {
    gold: 22000,
    crystals: 640,
    items: [
      {
        id: 'cristal_sangre_mehetia',
        name: 'Cristal Rojizo de Mehetia',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/cristal_sangre_mehetia.svg',
        count: 2,
        description: 'Cristal carmesí extraído junto a los puentes de Mehetia. Puede venderse por oro o imbuirse en armas en la forja para otorgar un leve poder de sangre.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 6 },
  },
  t2_c4_m3_sala_emissary: {
    gold: 25000,
    crystals: 720,
    items: [
      {
        id: 'cristal_sangre_mehetia',
        name: 'Cristal Rojizo de Mehetia',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/items/cristal_sangre_mehetia.svg',
        count: 3,
        description: 'Cristal carmesí extraído junto a los puentes de Mehetia. Puede venderse por oro o imbuirse en armas en la forja para otorgar un leve poder de sangre.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 7 },
  },
  t2_c4_m4_astraea_vinland: {
    gold: 34000,
    crystals: 1100,
    items: [
      {
        id: 'alma_dama_astraea',
        name: 'Alma Purulenta de la Dama Astraea',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/alma_dama_astraea.svg',
        count: 1,
        description: 'Alma de demonio radiante entregada por la Dama Astraea tras la caída de Garl Vinland en la ciénaga de Mehetia.',
      },
      {
        id: 'martillo_bramd_garl',
        name: 'Fragmento del Martillo Bramd',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/martillo_bramd_garl.svg',
        count: 1,
        description: 'Acero oscuro forjado con púas del descomunal martillo de guerra de Garl Vinland.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 10 },
  },
  t2_c5_m1_latria_planta1: {
    gold: 24000,
    crystals: 740,
    items: [
      {
        id: 'ceniza_maldita_latria',
        name: 'Ceniza Ardiente de Latria',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/ash_zombie_thumb.webp',
        count: 2,
        description: 'Polvo calcinado y brasas oscuras recogidas de los Ash Zombies de la primera planta de Latria.',
      },
    ],
    tavernStockBonus: { ing_setas_cueva: 7 },
  },
  t2_c5_m2_latria_planta2: {
    gold: 27000,
    crystals: 820,
    items: [
      {
        id: 'reliquia_psiquica_alhoon',
        name: 'Reliquia Psíquica de Alhoon',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/alhoon_thumb.webp',
        count: 2,
        description: 'Fragmento de filacteria ilícida arrancado a un Alhoon en la segunda planta de Latria.',
      },
    ],
    tavernStockBonus: { ing_hierbas_heladas: 8 },
  },
  t2_c5_m3_latria_planta3: {
    gold: 30000,
    crystals: 900,
    items: [
      {
        id: 'reliquia_psiquica_alhoon',
        name: 'Reliquia Psíquica de Alhoon',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/alhoon_thumb.webp',
        count: 3,
        description: 'Fragmentos psíquicos recuperados de los Alhoons de la tercera planta de Latria.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 8 },
  },
  t2_c5_m4_latria_planta4: {
    gold: 33000,
    crystals: 980,
    items: [
      {
        id: 'reliquia_psiquica_alhoon',
        name: 'Reliquia Psíquica de Alhoon',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/alhoon_thumb.webp',
        count: 3,
        description: 'Núcleos arcanos de los tres Alhoons guardianes de la cuarta planta de la Torre de Latria.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 9 },
  },
  t2_c5_m5_ostrava_corazon: {
    gold: 42000,
    crystals: 1350,
    items: [
      {
        id: 'corazon_latria_sello',
        name: 'Sello del Corazón de Latria',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/corazon_latria_sello.svg',
        count: 1,
        description: 'Alma demoníaca ligada al grotesco Corazón de Latria que sellaba las puertas de Boletaria.',
      },
      {
        id: 'espada_runica_ostrava',
        name: 'Hoja Rúnica de Ostrava',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/espada_runica_ostrava.svg',
        count: 1,
        description: 'Espada mágica de Ostrava, el Hijo del Rey, imbuida con runas reales de Boletaria.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 12 },
  },
  t2_c6_m1_recibidor_boletaria: {
    gold: 30000,
    crystals: 880,
    items: [
      {
        id: 'acero_heraldico_boletaria',
        name: 'Acero Heráldico del Recibidor',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/quest_icons/t2_c6_m1_recibidor.webp',
        count: 2,
        description: 'Placas pulidas recuperadas de las armaduras reanimadas que custodian el Gran Recibidor del Castillo de Boletaria.',
      },
    ],
    tavernStockBonus: { ing_carne_ahumada: 9 },
  },
  t2_c6_m2_ala_izquierda_berbalangs: {
    gold: 34000,
    crystals: 980,
    items: [
      {
        id: 'pluma_espectral_berbalang',
        name: 'Pluma Espectral de Berbalang',
        category: 'materials',
        rarity: 'SSR',
        icon: '/assets/portraits/berbalang_thumb.webp',
        count: 2,
        description: 'Resto ectoplásmico arrancado a los Berbalangs que acechan el ala izquierda del Castillo de Boletaria.',
      },
    ],
    tavernStockBonus: { ing_hierbas_heladas: 9 },
  },
  t2_c6_m3_ala_derecha_demonio_hueso: {
    gold: 38000,
    crystals: 1120,
    items: [
      {
        id: 'aguijon_demonio_hueso',
        name: 'Aguijón Venenoso de Osyluth',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/portraits/demonio_hueso_thumb.webp',
        count: 2,
        description: 'Espina ósea goteando veneno infernal arrancada al Demonio de Hueso junto al ascensor del castillo.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 10 },
  },
  t2_c6_m4_viejo_rey_allant: {
    gold: 50000,
    crystals: 1600,
    items: [
      {
        id: 'soulbrandt_allant',
        name: 'Soulbrandt · Espada del Falso Rey',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/soulbrandt_allant.svg',
        count: 1,
        description: 'La gran espada demoníaca empuñada por el Viejo Rey Allant en la Sala del Trono en Ruinas.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 14 },
  },
  t2_c6_m6_final_nexo_allant: {
    gold: 65000,
    crystals: 2200,
    items: [
      {
        id: 'marca_demonios_boletaria',
        name: 'La Marca de los Demonios',
        category: 'materials',
        rarity: 'UR',
        icon: '/assets/items/marca_demonios_boletaria.svg',
        count: 1,
        description: 'Sello supremo de Boletaria obtenido en el Corazón del Nexo tras dar descanso al verdadero Rey Allant.',
      },
    ],
    tavernStockBonus: { ing_especias_dragon: 16 },
  },
};

const DEFAULT_REWARD: MissionAutoRewardConfig = {
  gold: 4000,
  crystals: 150,
  items: [
    {
      id: 'fragmento_quitina',
      name: 'Fragmento de Quitina',
      category: 'materials',
      rarity: 'SR',
      icon: '/assets/items/fragmento_de_quitina.webp',
      count: 2,
      description: 'Placas resistentes para mejoras en la forja.',
    },
    {
      id: 'ing_hortalizas_huerto',
      name: 'Hortalizas de Huerto',
      category: 'materials',
      rarity: 'R',
      icon: '/assets/items/ing_hortalizas.webp',
      count: 3,
      description: 'Ingredientes para cocinar platos de combate.',
    },
  ],
  tavernStockBonus: { ing_hortalizas_huerto: 3 },
};

export const ASTRAL_COST_PER_RUN = 10;
export const MAX_AUTO_REPEAT_RUNS = 12;

interface AutoRepeatModalProps {
  mission: {
    id: string;
    title: string;
    portrait: string;
    portraitClass?: string;
    difficulty: string;
    description: string;
  };
  onClose: () => void;
}

export const AutoRepeatModal: React.FC<AutoRepeatModalProps> = ({ mission, onClose }) => {
  const { summonCrystals, addSummonCrystals, addShelfItem } = useGame();

  const [count, setCount] = useState<number>(1);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [result, setResult] = useState<{
    count: number;
    items: {
      name: string;
      rarity: string;
      icon: string;
      totalCount: number;
    }[];
    tavernBonusApplied: boolean;
  } | null>(null);

  const rewardConfig = MISSION_AUTO_REWARDS[mission.id] || DEFAULT_REWARD;
  const affordableRuns = Math.floor(summonCrystals / ASTRAL_COST_PER_RUN);
  const maxPossibleRuns = Math.max(1, Math.min(MAX_AUTO_REPEAT_RUNS, affordableRuns));
  const totalCost = count * ASTRAL_COST_PER_RUN;
  const hasEnoughShards = summonCrystals >= totalCost;

  const handleAdjustCount = (newCount: number) => {
    sound.playSFX('click');
    const clamped = Math.max(1, Math.min(MAX_AUTO_REPEAT_RUNS, newCount, Math.max(1, maxPossibleRuns)));
    setCount(clamped);
  };

  const handleExecuteRepeat = () => {
    if (!hasEnoughShards || isExecuting) {
      sound.playSFX('card');
      return;
    }

    const effectiveCount = Math.min(MAX_AUTO_REPEAT_RUNS, Math.max(1, count));
    const effectiveCost = effectiveCount * ASTRAL_COST_PER_RUN;
    if (summonCrystals < effectiveCost) {
      sound.playSFX('card');
      return;
    }

    setIsExecuting(true);
    sound.playSFX('card');

    setTimeout(() => {
      // 1. Deduct Astral Fragments (repetitions never grant gold, gems, or astral fragments)
      addSummonCrystals(-effectiveCost);

      // 2. Add Items to Shelf Inventory
      const aggregatedItems: {
        name: string;
        rarity: string;
        icon: string;
        totalCount: number;
      }[] = [];

      rewardConfig.items.forEach((it) => {
        const totalItemCount = it.count * effectiveCount;
        addShelfItem({
          id: `${it.id}_auto_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          name: it.name,
          category: it.category,
          rarity: it.rarity,
          count: totalItemCount,
          icon: it.icon,
          description: it.description,
        });

        aggregatedItems.push({
          name: it.name,
          rarity: it.rarity,
          icon: it.icon,
          totalCount: totalItemCount,
        });
      });

      // 3. Update Tavern Cooking Stock if applicable
      let tavernBonusApplied = false;
      if (rewardConfig.tavernStockBonus) {
        try {
          const stock = loadTavernCookingStock();
          Object.entries(rewardConfig.tavernStockBonus).forEach(([ingId, baseAmt]) => {
            stock[ingId] = (stock[ingId] || 0) + baseAmt * effectiveCount;
          });
          saveTavernCookingStock(stock);
          tavernBonusApplied = true;
        } catch (e) {
          console.error('Failed to update tavern cooking stock during auto-repeat:', e);
        }
      }

      // 4. Celebration & Result State
      setIsExecuting(false);
      setResult({
        count: effectiveCount,
        items: aggregatedItems,
        tavernBonusApplied,
      });

      launchConfetti();
      sound.playSFX('victory');
    }, 450);
  };

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'UR':
        return 'border-[#4a1638] mat-crimson text-[#fef3c7]';
      case 'SSR':
        return 'border-[#2A1407] mat-brass text-[#2b1003]';
      case 'SR':
        return 'border-[#103824] mat-emerald text-white';
      default:
        return 'border-[#2A1407] mat-wood-oak text-[#fef3c7]';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sound.playSFX('click');
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#140A05]/80 select-none"
    >
      <div className="relative w-full max-w-[392px] h-[min(88vh,580px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
        <img
          src="/assets/ui/rates_parchment_scroll.webp"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />

        {/* Sello de lacre rojo */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            onClose();
          }}
          className="absolute top-[11.2%] right-[7.6%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
          title="Cerrar ventana"
          aria-label="Cerrar ventana"
        >
          <img
            src="/assets/ui/sello_cerrar.webp"
            alt="Cerrar"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
          />
        </button>

        <div className="absolute inset-x-[9.6%] top-[12.4%] bottom-[12.6%] flex flex-col text-[#2b1003]">
          {/* Modal Header */}
          <div className="shrink-0 pb-2 border-b-2 border-[#C8A471] flex items-center gap-2.5 pr-7">
            <div className="w-9 h-9 rounded-lg mat-wood-dark border-2 border-[#2A1407] p-1 flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_2px_0_#160702] shrink-0">
              <img
                src="/assets/items/fragmento_astral.webp"
                alt="Astral"
                className="w-6 h-6 object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] uppercase font-mono font-black tracking-wider text-[#6e3e1b]">
                  REPETICIÓN RÁPIDA
                </span>
                <span className="px-1.5 py-0.5 rounded-[4px] mat-emerald border border-[#103824] text-white font-mono text-[8px] font-black leading-none">
                  BARRIDO ASTRAL
                </span>
              </div>
              <h3 className="font-serif font-black text-sm text-[#2d1204] truncate">
                {mission.title}
              </h3>
            </div>
          </div>

          {/* Modal Body */}
          <div className="flex-1 min-h-0 pt-2.5 flex flex-col gap-2.5 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {result ? (
              <div className="flex flex-col items-center text-center space-y-2.5">
                <div className="w-12 h-12 rounded-xl mat-emerald border-2 border-[#103824] flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2216]">
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>

                <div>
                  <h4 className="font-serif font-black text-base text-[#2d1204] tracking-wide">
                    ¡BARRIDO COMPLETADO ({result.count}x)!
                  </h4>
                  <p className="text-[11px] font-semibold text-[#5a3114] mt-0.5 leading-snug">
                    Has obtenido todas las recompensas acumuladas de la misión instantáneamente.
                  </p>
                </div>

                {/* Currency notice for repeat clears */}
                <div className="w-full p-2 rounded-lg mat-parchment-inset border-2 border-[#C8A471] text-center">
                  <span className="text-[10.5px] font-bold text-[#5a3114] leading-tight block">
                    0 Oro · 0 Joyas — Las repeticiones otorgan únicamente materiales e ingredientes.
                  </span>
                </div>

                {/* Items grid */}
                <div className="w-full flex flex-col gap-1 text-left">
                  <span className="text-[9.5px] uppercase font-mono font-black text-[#5a3114] tracking-wider">
                    BOTÍN Y MATERIALES RECLAMADOS:
                  </span>
                  <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {result.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="p-1.5 rounded-lg mat-parchment-inset border-2 border-[#C8A471] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-md mat-wood-dark border-2 border-[#2A1407] p-1 shrink-0 flex items-center justify-center">
                            <AutoRepeatItemIcon icon={it.icon} name={it.name} className="w-full h-full object-contain" />
                          </div>
                          <div className="min-w-0 flex flex-col gap-0.5">
                            <span className="text-[11px] font-bold text-[#2b1003] truncate">{it.name}</span>
                            <span className={`text-[8px] font-mono font-black uppercase border ${getRarityBadge(it.rarity)} w-fit px-1 rounded-[3px] leading-tight`}>
                              {it.rarity}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-black text-[#104e37] shrink-0">
                          x{it.totalCount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {result.tavernBonusApplied && (
                  <div className="w-full p-2 rounded-lg mat-wood-oak border-2 border-[#2A1407] flex items-center gap-2 text-[#fef3c7] text-left">
                    <Utensils className="w-4 h-4 text-[#f5d08a] shrink-0" />
                    <span className="text-[10.5px] font-semibold leading-tight">
                      ¡Los ingredientes culinarios también se han depositado en la despensa del fogón de la taberna!
                    </span>
                  </div>
                )}

                {/* Result Actions */}
                <div className="flex items-center gap-2 w-full pt-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      setResult(null);
                    }}
                    className="flex-1 py-2 px-2.5 rounded-lg border-2 border-[#103824] mat-emerald shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2216] text-white font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    REPETIR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      onClose();
                    }}
                    className="flex-1 py-2 px-2.5 rounded-lg border-2 border-[#2A1407] mat-brass shadow-[inset_0_2px_0_rgba(255,248,220,0.45),0_3px_0_#160702] text-[#2b1003] font-black text-[11px] uppercase tracking-wider cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all"
                  >
                    ACEPTAR
                  </button>
                </div>
              </div>
            ) : (
              /* Configure Auto-Repeat View */
              <>
                {/* Mission Snapshot Banner */}
                <div className="p-2 rounded-lg mat-parchment-inset border-2 border-[#C8A471] flex items-center gap-2.5">
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden mat-wood-dark border-2 border-[#2A1407] shrink-0 flex items-center justify-center">
                    <img
                      src={mission.portrait}
                      alt={mission.title}
                      className={`w-full h-full object-contain ${mission.portraitClass || 'scale-[1.8] origin-top'}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-serif font-black text-[#2d1204] truncate">
                        {mission.title}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-[4px] mat-wood-oak border border-[#2A1407] text-[#fef3c7] font-mono text-[8.5px] font-black leading-none shrink-0">
                        {mission.difficulty}
                      </span>
                    </div>
                    <p className="text-[10px] font-semibold text-[#5a3114] line-clamp-2 leading-tight mt-0.5">
                      {mission.description}
                    </p>
                  </div>
                </div>

                {/* Astral Fragment Balance & Cost Box */}
                <div className="p-2.5 rounded-lg mat-wood-oak border-2 border-[#2A1407] shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_2px_0_#160702] flex items-center justify-between text-[#fef3c7]">
                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/items/fragmento_astral.webp"
                      alt="Fragmentos Astrales"
                      className="w-6 h-6 object-contain"
                    />
                    <div className="flex flex-col leading-tight">
                      <span className="text-[8.5px] uppercase font-mono font-bold text-[#f5d08a]">
                        TUS FRAGMENTOS
                      </span>
                      <span className="text-sm font-mono font-black text-white">
                        {summonCrystals.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end leading-tight">
                    <span className="text-[8.5px] uppercase font-mono font-bold text-[#f5d08a]">
                      COSTE / VEZ
                    </span>
                    <span className="text-xs font-mono font-black text-[#fde68a]">
                      {ASTRAL_COST_PER_RUN} ✦
                    </span>
                  </div>
                </div>

                {/* Repetition Multiplier Controls */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-mono font-black text-[#4c240c] tracking-wider">
                      REPETICIONES (MÁX. {MAX_AUTO_REPEAT_RUNS}):
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#5a3114]">
                      Coste: <strong className="text-[#2b1003] font-black">{totalCost} ✦</strong>
                    </span>
                  </div>

                  {/* Counter Stepper */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdjustCount(count - 1)}
                      disabled={count <= 1}
                      className="w-9 h-9 rounded-lg border-2 border-[#103824] mat-emerald hover:brightness-110 disabled:opacity-40 text-white text-base font-black flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_2px_0_#0A2216] transition-all cursor-pointer active:translate-y-0.5 disabled:pointer-events-none"
                    >
                      -
                    </button>

                    <div className="flex-1 h-9 rounded-lg mat-parchment-inset border-2 border-[#C8A471] flex items-center justify-center">
                      <span className="text-sm font-mono font-black text-[#2b1003]">
                        {count} {count === 1 ? 'Vez' : 'Veces'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdjustCount(count + 1)}
                      disabled={count >= maxPossibleRuns}
                      className="w-9 h-9 rounded-lg border-2 border-[#103824] mat-emerald hover:brightness-110 disabled:opacity-40 text-white text-base font-black flex items-center justify-center shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_2px_0_#0A2216] transition-all cursor-pointer active:translate-y-0.5 disabled:pointer-events-none"
                    >
                      +
                    </button>
                  </div>

                  {/* Quick preset buttons */}
                  <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                    {[1, 3, 5, 10].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleAdjustCount(preset)}
                        className={`py-1 rounded-md border-2 text-[10.5px] font-mono font-black uppercase transition-all cursor-pointer active:translate-y-0.5 ${
                          count === preset
                            ? 'border-[#2A1407] mat-brass text-[#2b1003] shadow-[inset_0_2px_0_rgba(255,248,220,0.45),0_2px_0_#160702]'
                            : 'border-[#2A1407] mat-wood-oak text-[#fef3c7] hover:brightness-110 shadow-[0_2px_0_#160702]'
                        }`}
                      >
                        x{preset}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleAdjustCount(maxPossibleRuns)}
                      className="py-1 rounded-md border-2 border-[#2A1407] mat-brass hover:brightness-110 text-[#2b1003] text-[10.5px] font-mono font-black uppercase shadow-[inset_0_2px_0_rgba(255,248,220,0.45),0_2px_0_#160702] transition-all cursor-pointer active:translate-y-0.5"
                      title={`Usar el máximo posible (hasta ${MAX_AUTO_REPEAT_RUNS} repeticiones)`}
                    >
                      MÁX
                    </button>
                  </div>
                </div>

                {/* Rewards Preview List */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[9.5px] uppercase font-mono font-black text-[#5a3114] tracking-wider">
                    BOTÍN ESTIMADO (TOTAL X{count}):
                  </span>

                  <div className="p-1.5 rounded-lg mat-parchment-inset border-2 border-[#C8A471] text-center">
                    <span className="text-[10px] font-bold text-[#5a3114] leading-tight block">
                      Sin oro, joyas ni fragmentos astrales al repetir (solo materiales e ingredientes)
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 max-h-24 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {rewardConfig.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="p-1.5 rounded-lg mat-parchment-inset border border-[#C8A471] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-5 h-5 shrink-0 flex items-center justify-center">
                            <AutoRepeatItemIcon icon={it.icon} name={it.name} className="w-5 h-5 object-contain" />
                          </div>
                          <span className="text-[#2b1003] truncate font-bold text-[10.5px]">{it.name}</span>
                        </div>
                        <span className="font-mono font-black text-[#104e37] shrink-0 text-[10.5px]">
                          x{it.count * count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Warning if not enough shards */}
                {!hasEnoughShards && (
                  <div className="p-2 rounded-lg mat-crimson border-2 border-[#2A0B07] flex items-center gap-2 text-[#fef3c7] text-[11px] font-bold">
                    <AlertCircle className="w-4 h-4 text-[#fde68a] shrink-0" />
                    <span>
                      Te faltan {totalCost - summonCrystals} ✦ Fragmentos Astrales para este barrido.
                    </span>
                  </div>
                )}

                {/* Execution Button */}
                <button
                  type="button"
                  onClick={handleExecuteRepeat}
                  disabled={!hasEnoughShards || isExecuting}
                  className={`w-full py-2.5 px-3 rounded-lg font-serif font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shrink-0 ${
                    hasEnoughShards && !isExecuting
                      ? 'border-2 border-[#103824] mat-emerald hover:brightness-110 text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.22),0_3px_0_#0A2216] cursor-pointer active:translate-y-0.5'
                      : 'border-2 border-[#2A1407] mat-wood-dark text-stone-400 cursor-not-allowed opacity-60'
                  }`}
                >
                  {isExecuting ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin text-white" />
                      <span>EJECUTANDO BARRIDO...</span>
                    </>
                  ) : (
                    <>
                      <img
                        src="/assets/items/fragmento_astral.webp"
                        alt=""
                        className="w-4 h-4 object-contain"
                      />
                      <span>¡REPETIR CON ASTRALES ({count}x)!</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
