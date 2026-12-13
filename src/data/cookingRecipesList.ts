// Mapeo único 1-a-1 para cada combinación de 3 ingredientes distintos (3.276 recetas reales)
// Todas las recetas están inspiradas en platos y técnicas culinarias reales del mundo real.
import {
  SURPRISE_DISH,
  normalizeKitchenAssetPath,
  type CookingIngredient,
  type CookingRecipe,
  type IngredientCategory,
} from './cookingData';
import dishDuplicatesMap from './dishDuplicatesMap.json';
import { computeModularDishBuff } from './cookingModularBuffs';
import { resolveModularDishStyle } from '../utils/modularDishCompositor';
import { EXTRA_REAL_WORLD_SIGNATURES } from './spanishAndWorldSignatures';

const DUP_MAP = dishDuplicatesMap as Record<string, string>;
const resolveCanonicalDishIcon = (path: string): string =>
  normalizeKitchenAssetPath(DUP_MAP[path] || path);

const INGREDIENT_NAMES: Record<string, string> = {
  ing_pollo_calidad: 'Pollo de Corral',
  ing_carne_roja: 'Ternera',
  ing_carne_ahumada: 'Carne Curada',
  ing_lomo_jabali: 'Chuletón de Jabalí',
  ing_ajo_silvestre: 'Ajo',
  ing_patata_montana: 'Patata',
  ing_hortalizas_huerto: 'Verduras de Huerta',
  ing_setas_cueva: 'Setas',
  ing_manzana_roja: 'Manzana de Huerta',
  ing_fresas_bosque: 'Fresas Silvestres',
  ing_limon_dorado: 'Limón Aromático',
  ing_bayas_heladas: 'Arándanos y Moras',
  ing_harina_trigo: 'Harina de Trigo',
  ing_pan_rustico: 'Pan Rústico',
  ing_arroz_grano: 'Arroz',
  ing_masa_madre: 'Masa Madre',
  ing_queso_cabra: 'Queso Curado',
  ing_leche_fresca: 'Leche Fresca',
  ing_mantequilla_salada: 'Mantequilla Salada',
  ing_huevos_corral: 'Huevos de Granja',
  ing_especias_dragon: 'Guindilla y Pimentón',
  ing_sal_glacial: 'Sal Marina',
  ing_hierbas_bosque: 'Hierbas Aromáticas',
  ing_pimienta_negra: 'Pimienta Negra',
  ing_azucar: 'Azúcar',
  ing_canela: 'Canela',
  ing_salmon_helado: 'Salmón',
  ing_trucha_arroyo: 'Trucha',
  ing_cangrejo_cueva: 'Cangrejo',
  ing_carne_devorador: 'Solomillo de Caza Mayor',
  ing_larvas_araknoide: 'Larvas Crujientes',
  ing_huevos_araknoide: 'Huevos Exóticos',
  ing_bichos_tesoro: 'Insectos Dorados',
  ing_orejas_goblin: 'Orejas de Goblin',
};

interface SignatureRecipeMeta {
  name: string;
  icon?: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  lore: string;
}

// Recetas emblemáticas del mundo real (los bufos siempre se calculan de forma modular)
const CORE_SIGNATURES: Record<string, SignatureRecipeMeta> = {
  'ing_carne_roja__ing_harina_trigo__ing_patata_montana': {
    name: 'Steak & Chips Clásico',
    icon: '/assets/items/food_steak_chips.webp',
    rarity: 'SSR',
    lore: 'Solomillo sellado a la plancha en su punto acompañado de patatas fritas doradas y salsa ligera ligada con harina tostada.',
  },
  'ing_harina_trigo__ing_patata_montana__ing_salmon_helado': {
    name: 'Fish & Chips de Salmón',
    icon: '/assets/items/salmon_dishes/salmon_ing_harina_trigo__ing_patata_montana__ing_salmon_helado.webp',
    rarity: 'SSR',
    lore: 'Lomos de salmón rebozados en masa crujiente y fritos hasta dorar, servidos con bastones de patata al estilo británico.',
  },
  'ing_huevos_corral__ing_pan_rustico__ing_patata_montana': {
    name: 'Huevos Rotos con Patatas y Pan',
    icon: '/assets/items/food_eggs_chips.webp',
    rarity: 'SR',
    lore: 'Patatas fritas en aceite caliente coronadas con huevos estrellados de yema líquida y rebanadas de pan rústico para mojar.',
  },
  'ing_cangrejo_cueva__ing_harina_trigo__ing_huevos_corral': {
    name: 'Quiche de Cangrejo y Huevo',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_harina_trigo__ing_huevos_corral.webp',
    rarity: 'SR',
    lore: 'Tarta salada francesa de masa quebrada horneada con relleno suave de carne de cangrejo desmigada y huevo batido.',
  },
  'ing_ajo_silvestre__ing_huevos_araknoide__ing_patata_montana': {
    name: 'Tortilla Campesina al Ajillo',
    rarity: 'SSR',
    lore: 'Patatas confitadas lentamente con láminas de ajo dorado, cuajadas en sartén con huevos batidos hasta quedar jugosas.',
  },
  'ing_carne_devorador__ing_harina_trigo__ing_huevos_corral': {
    name: 'Milanesa Empanada Tradicional',
    icon: '/assets/items/food_devorador_empanada.webp',
    rarity: 'SSR',
    lore: 'Filete tierno pasado por harina y huevo batido, frito a temperatura viva hasta lograr un rebozado crujiente y dorado.',
  },
  'ing_especias_dragon__ing_hortalizas_huerto__ing_larvas_araknoide': {
    name: 'Wok Crujiente de Verduras Picantes',
    icon: '/assets/items/food_larvas_crujientes.webp',
    rarity: 'SR',
    lore: 'Salteado rápido al wok a fuego alto inspirado en la cocina callejera asiática, con verduras frescas y guindilla tostada.',
  },
  'ing_especias_dragon__ing_mantequilla_salada__ing_orejas_goblin': {
    name: 'Oreja a la Plancha con Pimentón',
    icon: '/src/assets/images/dish_orejas_goblin.webp',
    rarity: 'SSR',
    lore: 'Tapa española tradicional: oreja cocida, fileteada y marcada a la plancha en mantequilla salada con pimentón picante.',
  },
  'ing_ajo_silvestre__ing_orejas_goblin__ing_sal_glacial': {
    name: 'Oreja al Ajillo con Sal Marina',
    icon: '/src/assets/images/dish_orejas_goblin.webp',
    rarity: 'SR',
    lore: 'Receta clásica de mesón: tiras de oreja doradas en sartén muy caliente con ajo laminado crujiente y escamas de sal.',
  },
  'ing_especias_dragon__ing_orejas_goblin__ing_patata_montana': {
    name: 'Oreja a la Gallega con Patatas',
    icon: '/src/assets/images/dish_goblin_asado_patatas.webp',
    rarity: 'SR',
    lore: 'Inspirada en el pulpo a la gallega: oreja cocida en su punto servida sobre cachelos de patata cocida y pimentón rojo.',
  },
  'ing_orejas_goblin__ing_pan_rustico__ing_queso_cabra': {
    name: 'Tosta de Oreja con Queso Fundido',
    icon: '/src/assets/images/dish_goblin_tosta.webp',
    rarity: 'SR',
    lore: 'Rebanada de pan rústico tostado cubierto de oreja crujiente a la plancha y queso gratinado al golpe de horno.',
  },
  'ing_arroz_grano__ing_orejas_goblin__ing_setas_cueva': {
    name: 'Arroz Meloso de Oreja y Setas',
    icon: '/src/assets/images/dish_goblin_wok_arroz.webp',
    rarity: 'SR',
    lore: 'Arroz cocinado a fuego medio en caldo sustancioso con setas salteadas y dados tiernos de oreja caramelizada.',
  },
  'ing_lomo_jabali__ing_mantequilla_salada__ing_setas_cueva': {
    name: 'Boeuf Bourguignon con Setas',
    icon: '/assets/items/food_bourguignon.webp',
    rarity: 'SSR',
    lore: 'Estofado clásico de Borgoña: carne dorada en mantequilla y guisada lentamente con setas silvestres en salsa reducida.',
  },
  'ing_carne_ahumada__ing_harina_trigo__ing_hortalizas_huerto': {
    name: 'Ramen Casero de Caldo Curado',
    icon: '/assets/items/ramen.webp',
    rarity: 'SR',
    lore: 'Fideos frescos de trigo servidos en caldo caliente con verduras pochadas y láminas finas de carne curada.',
  },
  'ing_ajo_silvestre__ing_mantequilla_salada__ing_pan_rustico': {
    name: 'Pan de Ajo Tostado al Horno',
    icon: '/assets/items/panes_de_ajo.webp',
    rarity: 'R',
    lore: 'Rebanadas de pan rústico untadas con mantequilla batida y ajo picado, horneadas hasta quedar doradas y crujientes.',
  },
  'ing_ajo_silvestre__ing_huevos_corral__ing_pan_rustico': {
    name: 'Sopas de Ajo Tradicionales',
    icon: '/src/assets/images/dish_sopas_de_ajo_1795609422834.webp',
    rarity: 'SR',
    lore: 'Receta castellana tradicional: caldo caliente de ajo dorado y pan rústico asentado, coronado con huevo escalfado en su punto.',
  },
  'ing_ajo_silvestre__ing_especias_dragon__ing_pan_rustico': {
    name: 'Sopas de Ajo al Pimentón',
    icon: '/src/assets/images/dish_sopas_de_ajo_1795609422834.webp',
    rarity: 'SR',
    lore: 'Sofrito vivo de láminas de ajo y pimentón rojo tostado sobre rebanadas de pan rústico bañadas en caldo humeante.',
  },
  'ing_ajo_silvestre__ing_carne_ahumada__ing_pan_rustico': {
    name: 'Sopas de Ajo Castellanas con Carne Curada',
    icon: '/src/assets/images/dish_sopas_de_ajo_1795609422834.webp',
    rarity: 'SSR',
    lore: 'Cazuela reconfortante de sopa castellana con pan rústico empapado, ajos dorados y taquitos de carne curada.',
  },
  'ing_ajo_silvestre__ing_pan_rustico__ing_sal_glacial': {
    name: 'Sopas de Ajo Clásicas de Taberna',
    icon: '/src/assets/images/dish_sopas_de_ajo_1795609422834.webp',
    rarity: 'R',
    lore: 'Caldo sencillo y reconfortante de taberna invernal a base de ajo dorado, rebanadas de pan rústico y sal marina.',
  },
  'ing_harina_trigo__ing_leche_fresca__ing_sal_glacial': {
    name: 'Tortitas Clásicas (Pancakes)',
    icon: '/assets/items/tortitas.webp',
    rarity: 'R',
    lore: 'Masa batida de harina y leche fresca con una pizca de sal marina, cocinada a la sartén hasta quedar esponjosa.',
  },
  'ing_carne_roja__ing_harina_trigo__ing_queso_cabra': {
    name: 'Lasaña Boloñesa Gratinada',
    icon: '/assets/items/food_lasana.webp',
    rarity: 'SR',
    lore: 'Láminas de pasta fresca intercaladas con ragú de ternera cocinado a fuego lento y abundante queso gratinado.',
  },
  'ing_leche_fresca__ing_mantequilla_salada__ing_queso_cabra': {
    name: 'Fondue Suiza de Queso Fundido',
    icon: '/assets/items/food_fondue.webp',
    rarity: 'SR',
    lore: 'Receta alpina tradicional: queso madurado fundido lentamente con leche y mantequilla hasta obtener una crema sedosa.',
  },
  'ing_arroz_grano__ing_sal_glacial__ing_salmon_helado': {
    name: 'Sushi Nigiri de Salmón',
    icon: '/assets/items/salmon_dishes/salmon_ing_arroz_grano__ing_sal_glacial__ing_salmon_helado.webp',
    rarity: 'SR',
    lore: 'Bocados japoneses de arroz cocido sazonado con sal marina y coronados con láminas limpias de salmón fresco.',
  },
  'ing_especias_dragon__ing_sal_glacial__ing_salmon_helado': {
    name: 'Ceviche Picante de Salmón',
    icon: '/assets/items/salmon_dishes/salmon_ing_especias_dragon__ing_sal_glacial__ing_salmon_helado.webp',
    rarity: 'SR',
    lore: 'Dados de salmón fresco curados en sal marina y sazonados con guindilla fresca para un contraste limpio y vibrante.',
  },
  'ing_cangrejo_cueva__ing_especias_dragon__ing_sal_glacial': {
    name: 'Ceviche Picante de Cangrejo',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_especias_dragon__ing_sal_glacial.webp',
    rarity: 'SSR',
    lore: 'Carne de cangrejo desmigada macerada al momento con sal marina en escamas y toque picante de guindilla roja.',
  },
  'ing_cangrejo_cueva__ing_mantequilla_salada__ing_queso_cabra': {
    name: 'Cangrejo Thermidor Gratinado',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_mantequilla_salada__ing_queso_cabra.webp',
    rarity: 'SSR',
    lore: 'Clásico de la alta cocina francesa: carne de cangrejo ligada en mantequilla y gratinada al horno bajo capa de queso.',
  },
  'ing_ajo_silvestre__ing_cangrejo_cueva__ing_especias_dragon': {
    name: 'Cangrejo al Ajillo Picante',
    icon: '/assets/items/crab_dishes/crab_ing_ajo_silvestre__ing_cangrejo_cueva__ing_especias_dragon.webp',
    rarity: 'SSR',
    lore: 'Salteado rápido en cazuela de barro con ajo dorado, carne jugosa de cangrejo y cayena entera.',
  },
  'ing_cangrejo_cueva__ing_patata_montana__ing_trucha_arroyo': {
    name: 'Marmitako Marinero de Cangrejo y Trucha',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_patata_montana__ing_trucha_arroyo.webp',
    rarity: 'SR',
    lore: 'Guiso tradicional de pescadores del norte con patatas chascadas, lomos de trucha y caldo intenso de cangrejo.',
  },
  'ing_arroz_grano__ing_cangrejo_cueva__ing_huevos_corral': {
    name: 'Arroz Frito de Cangrejo y Huevo',
    icon: '/assets/items/crab_dishes/crab_ing_arroz_grano__ing_cangrejo_cueva__ing_huevos_corral.webp',
    rarity: 'SR',
    lore: 'Arroz suelto salteado al estilo cantonés en sartén honda con huevo revuelto en hilos y carne dulce de cangrejo.',
  },
  'ing_cangrejo_cueva__ing_mantequilla_salada__ing_pan_rustico': {
    name: 'Crab Roll en Pan Tostado',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_mantequilla_salada__ing_pan_rustico.webp',
    rarity: 'SR',
    lore: 'Bocadillo típico de Nueva Inglaterra: pan rústico dorado en mantequilla y relleno de cangrejo tierno.',
  },
  'ing_cangrejo_cueva__ing_carne_roja__ing_patata_montana': {
    name: 'Mar y Montaña de Ternera y Cangrejo',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_carne_roja__ing_patata_montana.webp',
    rarity: 'SSR',
    lore: 'Receta tradicional catalana que combina carne de ternera estofada con marisco fresco sobre patatas doradas.',
  },
  'ing_cangrejo_cueva__ing_carne_devorador__ing_setas_cueva': {
    name: 'Cazuela Mar y Bosque con Setas',
    icon: '/assets/items/crab_dishes/crab_ing_cangrejo_cueva__ing_carne_devorador__ing_setas_cueva.webp',
    rarity: 'UR',
    lore: 'Guiso profundo de caza y marisco cocinado a fuego lento con setas salteadas que concentran el sabor de la salsa.',
  },
  'ing_cangrejo_cueva__ing_masa_madre__ing_queso_cabra': {
    name: 'Pizza Marinera de Cangrejo y Queso',
    rarity: 'SSR',
    lore: 'Masa fermentada horneada a piedra viva con base de queso fundido y lascas jugosas de cangrejo.',
  },
  'ing_mantequilla_salada__ing_patata_montana__ing_trucha_arroyo': {
    name: 'Trucha a la Meunière con Patatas',
    icon: '/assets/items/trout_dishes/trout_ing_mantequilla_salada__ing_patata_montana__ing_trucha_arroyo.webp',
    rarity: 'SR',
    lore: 'Receta francesa clásica: trucha pasada por sartén en mantequilla noisette avellanada acompañada de patata cocida.',
  },
  'ing_pan_rustico__ing_queso_cabra__ing_trucha_arroyo': {
    name: 'Tosta de Trucha y Queso de Cabra',
    icon: '/assets/items/trout_dishes/trout_ing_pan_rustico__ing_queso_cabra__ing_trucha_arroyo.webp',
    rarity: 'SR',
    lore: 'Pan rústico tostado con queso cremoso untado y lomos de trucha desmigada al estilo de taberna nórdica.',
  },
  'ing_especias_dragon__ing_sal_glacial__ing_trucha_arroyo': {
    name: 'Tartar Picante de Trucha Curada',
    icon: '/assets/items/trout_dishes/trout_ing_especias_dragon__ing_sal_glacial__ing_trucha_arroyo.webp',
    rarity: 'SR',
    lore: 'Trucha fresca cortada a cuchillo y macerada ligeramente en sal marina y un toque vivo de pimentón picante.',
  },
  'ing_ajo_silvestre__ing_hortalizas_huerto__ing_trucha_arroyo': {
    name: 'Caldereta de Trucha con Verduras',
    icon: '/assets/items/trout_dishes/trout_ing_ajo_silvestre__ing_hortalizas_huerto__ing_trucha_arroyo.webp',
    rarity: 'SR',
    lore: 'Olla tradicional de río con sofrito lento de ajo y hortalizas frescas en el que se escalfa la trucha al final.',
  },
  'ing_harina_trigo__ing_huevos_corral__ing_salmon_helado': {
    name: 'Quiche de Salmón y Huevo',
    icon: '/assets/items/salmon_dishes/salmon_ing_harina_trigo__ing_huevos_corral__ing_salmon_helado.webp',
    rarity: 'SSR',
    lore: 'Tarta salada horneada con base crujiente de harina, cuajada suave de huevo campero y dados de salmón rosado.',
  },
  'ing_leche_fresca__ing_patata_montana__ing_salmon_helado': {
    name: 'Sopa Lohikeitto Finlandesa',
    icon: '/assets/items/salmon_dishes/salmon_ing_leche_fresca__ing_patata_montana__ing_salmon_helado.webp',
    rarity: 'SR',
    lore: 'Sopa finlandesa reconfortante de caldo cremoso de leche, dados tiernos de patata cocida y trozos de salmón.',
  },
  'ing_pan_rustico__ing_pimienta_negra__ing_salmon_helado': {
    name: 'Tosta de Salmón Gravlax a la Pimienta',
    icon: '/assets/items/salmon_dishes/salmon_ing_pan_rustico__ing_pimienta_negra__ing_salmon_helado.webp',
    rarity: 'SR',
    lore: 'Especialidad escandinava de salmón curado cortado en finas lonchas sobre pan rústico con pimienta negra recién molida.',
  },
  'ing_ajo_silvestre__ing_patata_montana__ing_pollo_calidad': {
    name: 'Pollo Asado al Ajillo con Patatas',
    icon: '/assets/items/chicken_dishes/chicken_ing_ajo_silvestre__ing_patata_montana__ing_pollo_calidad.webp',
    rarity: 'SR',
    lore: 'Pollo de corral asado al horno hasta dorar su piel sobre cama de patatas panaderas y dientes de ajo asado.',
  },
  'ing_harina_trigo__ing_huevos_corral__ing_pollo_calidad': {
    name: 'Empanada Casera de Pollo y Huevo',
    icon: '/assets/items/chicken_dishes/chicken_ing_harina_trigo__ing_huevos_corral__ing_pollo_calidad.webp',
    rarity: 'SR',
    lore: 'Masa dorada horneada rellena de guiso jugoso de pollo desmenuzado y huevo duro picado al estilo gallego.',
  },
  'ing_arroz_grano__ing_especias_dragon__ing_pollo_calidad': {
    name: 'Arroz con Pollo al Pimentón',
    icon: '/assets/items/chicken_dishes/chicken_ing_arroz_grano__ing_especias_dragon__ing_pollo_calidad.webp',
    rarity: 'SR',
    lore: 'Arroz tradicional cocinado en cazuela con dados de pollo dorados y fondo aromático de pimentón.',
  },
  'ing_hortalizas_huerto__ing_pollo_calidad__ing_setas_cueva': {
    name: 'Pollo en Fricasé con Setas y Verduras',
    icon: '/assets/items/chicken_dishes/chicken_ing_hortalizas_huerto__ing_pollo_calidad__ing_setas_cueva.webp',
    rarity: 'SR',
    lore: 'Guiso tradicional francés de pollo estofado a fuego suave con verduras de temporada y setas salteadas.',
  },
  'ing_hierbas_bosque__ing_masa_madre__ing_queso_cabra': {
    name: 'Pizza Artesana de Queso y Hierbas',
    icon: '/assets/items/pizza.webp',
    rarity: 'SR',
    lore: 'Masa fermentada estirada a mano y horneada a alta temperatura con queso fundido y hierbas aromáticas frescas.',
  },
  'ing_harina_trigo__ing_mantequilla_salada__ing_queso_cabra': {
    name: 'Arepas Doradas Rellenas de Queso',
    icon: '/assets/items/arepas.webp',
    rarity: 'SR',
    lore: 'Tortas asadas a la plancha con mantequilla salada y rellenas en caliente con abundante queso fundido.',
  },
  'ing_ajo_silvestre__ing_hortalizas_huerto__ing_setas_cueva': {
    name: 'Ratatouille Provenzal con Setas',
    icon: '/assets/items/food_ratatouille.webp',
    rarity: 'R',
    lore: 'Receta tradicional del sur de Francia: hortalizas de huerta asadas lentamente con ajo confitado y setas.',
  },
  'ing_especias_dragon__ing_harina_trigo__ing_pimienta_negra': {
    name: 'Totopos Crujientes Especiados',
    icon: '/assets/items/doritos.webp',
    rarity: 'R',
    lore: 'Triángulos finos de masa fritos hasta crujir y sazonados en caliente con mezcla de pimentón y pimienta negra.',
  },
  // Nuevos clásicos mundiales reales añadidos
  'ing_huevos_corral__ing_patata_montana__ing_sal_glacial': {
    name: 'Tortilla Española de Patatas',
    rarity: 'R',
    lore: 'Clásico español de patatas pochadas a fuego suave, mezcladas con huevo batido y sal, y cuajadas por ambos lados.',
  },
  'ing_carne_roja__ing_mantequilla_salada__ing_pimienta_negra': {
    name: 'Steak au Poivre a la Pimienta',
    rarity: 'SR',
    lore: 'Clásico bistró francés: solomillo de ternera sellado en mantequilla con costra de pimienta negra machacada.',
  },
  'ing_carne_roja__ing_leche_fresca__ing_setas_cueva': {
    name: 'Ternera Stroganoff con Setas',
    rarity: 'SSR',
    lore: 'Tiras finas de ternera salteadas a fuego rápido y bañadas en salsa cremosa láctea con setas laminadas.',
  },
  'ing_carne_roja__ing_mantequilla_salada__ing_patata_montana': {
    name: 'Pastel Parmentier de Ternera',
    rarity: 'SR',
    lore: 'Receta tradicional francesa de carne picada guisada cubierta por una capa cremosa de puré de patata y mantequilla.',
  },
  'ing_carne_ahumada__ing_huevos_corral__ing_patata_montana': {
    name: 'Huevos Rotos con Carne Curada',
    rarity: 'R',
    lore: 'Patatas fritas caseras cubiertas de huevos estrellados y tiras crujientes de carne curada pasada por sartén.',
  },
  'ing_carne_ahumada__ing_harina_trigo__ing_huevos_corral': {
    name: 'Pasta a la Carbonara Curada',
    rarity: 'R',
    lore: 'Receta italiana clásica de pasta ligada fuera del fuego con yema de huevo y dados dorados de carne curada.',
  },
  'ing_carne_ahumada__ing_pan_rustico__ing_queso_cabra': {
    name: 'Sándwich Croque-Monsieur',
    rarity: 'R',
    lore: 'Clásico francés de pan tostado relleno de carne curada y queso fundido gratinado hasta dorar.',
  },
  'ing_harina_trigo__ing_pimienta_negra__ing_queso_cabra': {
    name: 'Pasta Cacio e Pepe',
    rarity: 'R',
    lore: 'Plato romano tradicional: pasta al dente emulsionada con queso curado rallado y abundante pimienta negra tostada.',
  },
  'ing_arroz_grano__ing_queso_cabra__ing_setas_cueva': {
    name: 'Risotto ai Funghi con Queso',
    rarity: 'SR',
    lore: 'Arroz italiano cocinado poco a poco con caldo caliente, setas salteadas y mantecado final con queso curado.',
  },
  'ing_arroz_grano__ing_leche_fresca__ing_mantequilla_salada': {
    name: 'Arroz Cremoso con Leche y Mantequilla',
    rarity: 'SR',
    lore: 'Cocción lenta de arroz en leche entera hasta alcanzar textura melosa, redondeada con una nuez de mantequilla.',
  },
  'ing_arroz_grano__ing_cangrejo_cueva__ing_trucha_arroyo': {
    name: 'Paella Marinera de Cangrejo y Trucha',
    rarity: 'SR',
    lore: 'Arroz seco cocinado en paella ancha con fumet de pescado, trozos de trucha y carne sabrosa de cangrejo.',
  },
  'ing_arroz_grano__ing_hortalizas_huerto__ing_pollo_calidad': {
    name: 'Paella Campestre de Pollo y Verduras',
    rarity: 'R',
    lore: 'Arroz tradicional español sofrito con pollo troceado y verduras de huerta hasta lograr grano suelto y socarrat.',
  },
  'ing_leche_fresca__ing_mantequilla_salada__ing_patata_montana': {
    name: 'Puré Parmentier de Patata y Mantequilla',
    rarity: 'SR',
    lore: 'Patatas cocidas y tamizadas en caliente trabajando leche tibia y mantequilla salada hasta lograr textura sedosa.',
  },
  'ing_ajo_silvestre__ing_especias_dragon__ing_patata_montana': {
    name: 'Patatas Bravas al Ajillo',
    rarity: 'SR',
    lore: 'Dados de patata fritos en dos cocciones servidos con salsa picante de pimentón, guindilla y ajo dorado.',
  },
  'ing_ajo_silvestre__ing_hortalizas_huerto__ing_pan_rustico': {
    name: 'Bruschetta Italiana de Huerta',
    rarity: 'R',
    lore: 'Rebanada de pan rústico tostado a la parrilla, frotada con ajo fresco y cubierta con tomate y verduras picadas.',
  },
  'ing_hierbas_bosque__ing_masa_madre__ing_sal_glacial': {
    name: 'Focaccia Ligur al Romero y Sal',
    rarity: 'SR',
    lore: 'Pan plano italiano de masa fermentada horneado con hoyuelos crujientes, hierbas del bosque y escamas de sal marina.',
  },
  'ing_carne_ahumada__ing_especias_dragon__ing_masa_madre': {
    name: 'Pizza Diavola Picante',
    rarity: 'SSR',
    lore: 'Base fina de masa madre horneada con carne curada crujiente y un toque intenso de guindilla molida.',
  },
  'ing_masa_madre__ing_queso_cabra__ing_setas_cueva': {
    name: 'Pizza Bianca de Setas y Queso',
    rarity: 'SSR',
    lore: 'Pizza blanca italiana sin tomate, horneada con queso curado fundido y setas salteadas al calor del horno.',
  },
  'ing_harina_trigo__ing_leche_fresca__ing_pollo_calidad': {
    name: 'Croquetas Caseras de Pollo',
    rarity: 'R',
    lore: 'Bechamel espesa de harina y leche trabajada con pollo asado desmenuzado, boleada y frita hasta quedar crujiente.',
  },
  'ing_arroz_grano__ing_mantequilla_salada__ing_salmon_helado': {
    name: 'Salmón a la Plancha con Arroz a la Mantequilla',
    rarity: 'SSR',
    lore: 'Lomo de salmón marcado con piel crujiente en mantequilla salada sobre arroz blanco suelto.',
  },
  'ing_carne_ahumada__ing_sal_glacial__ing_trucha_arroyo': {
    name: 'Trucha a la Navarra con Carne Curada',
    rarity: 'R',
    lore: 'Receta tradicional navarra de trucha abierta y pasada por sartén rellena de lonchas sabrosas de carne curada.',
  },
  'ing_hortalizas_huerto__ing_huevos_corral__ing_sal_glacial': {
    name: 'Shakshuka de Huerta con Huevo',
    rarity: 'R',
    lore: 'Sofrito espeso de verduras y tomate en sartén donde se cuajan huevos enteros hasta que la clara queda firme.',
  },
  'ing_ajo_silvestre__ing_larvas_araknoide__ing_mantequilla_salada': {
    name: 'Escamoles Salteados a la Mantequilla y Ajo',
    rarity: 'SSR',
    lore: 'Inspirado en el manjar mexicano tradicional: salteado suave en mantequilla fundida con ajo finamente picado.',
  },
  'ing_carne_devorador__ing_harina_trigo__ing_setas_cueva': {
    name: 'Solomillo Wellington con Duxelles de Setas',
    rarity: 'UR',
    lore: 'Corte noble sellado y envuelto en picadillo concentrado de setas y masa hojaldrada dorada al horno.',
  },
  'ing_carne_roja__ing_hierbas_bosque__ing_pimienta_negra': {
    name: 'Entrecot a las Finas Hierbas y Pimienta',
    rarity: 'SR',
    lore: 'Corte de ternera asado a la parrilla e impregnado en reposo con hierbas aromáticas y pimienta machacada.',
  },
  'ing_lomo_jabali__ing_hierbas_bosque__ing_patata_montana': {
    name: 'Chuletón de Jabalí con Patatas al Romero',
    rarity: 'SR',
    lore: 'Pieza de caza marcada a fuego vivo y terminada al horno junto a patatas doradas con hierbas de monte.',
  },
  'ing_huevos_corral__ing_leche_fresca__ing_queso_cabra': {
    name: 'Quesada Salada de Queso Curado',
    rarity: 'R',
    lore: 'Cuajada horneada al estilo cántabro con huevo batido, leche fresca y queso curado rallado.',
  },
  'ing_ajo_silvestre__ing_patata_montana__ing_setas_cueva': {
    name: 'Salteado Campesino de Patatas y Setas',
    rarity: 'SR',
    lore: 'Patatas doradas en sartén acompañadas de setas salteadas a fuego vivo y perfumadas con ajo picado.',
  },
  'ing_hortalizas_huerto__ing_patata_montana__ing_pollo_calidad': {
    name: 'Pollo Asado Tradicional con Verduras y Patatas',
    rarity: 'R',
    lore: 'Asado dominical español de pollo dorado en su propio jugo sobre bandeja de patatas y verduras de huerta.',
  },
  'ing_azucar__ing_leche_fresca__ing_masa_madre': {
    name: 'Roscón de Reyes de Nata',
    icon: '/src/assets/images/dish_roscon_nata.webp',
    rarity: 'SSR',
    lore: 'Bollo dulce tradicional en forma de corona horneado con masa madre fermentada, relleno de abundante nata fresca montada y decorado con fruta escarchada y azúcar perlado.',
  },
  'ing_azucar__ing_huevos_corral__ing_masa_madre': {
    name: 'Roscón de Reyes de Crema',
    icon: '/src/assets/images/dish_roscon_crema.webp',
    rarity: 'SSR',
    lore: 'Corona esponjosa de masa madre horneada al estilo tradicional, rellena de crema pastelera dorada de huevo y azúcar y adornada con almendras y fruta confitada.',
  },
  'ing_azucar__ing_canela__ing_masa_madre': {
    name: 'Bollos de Canela Glaseados',
    rarity: 'SR',
    lore: 'Espirales tiernas de masa madre horneadas con canela aromática y glaseado dulce de azúcar.',
  },
  'ing_azucar__ing_canela__ing_leche_fresca': {
    name: 'Crema Catalana a la Canela',
    rarity: 'SR',
    lore: 'Crema dulce tradicional cocida a fuego suave con leche fresca, rama de canela y azúcar caramelizado.',
  },
  'ing_canela__ing_huevos_corral__ing_leche_fresca': {
    name: 'Natillas Caseras con Canela',
    rarity: 'R',
    lore: 'Postre tradicional de leche tibia infusionada con canela y ligada suavemente con yemas de huevo campero.',
  },
  'ing_azucar__ing_fresas_bosque__ing_leche_fresca': {
    name: 'Fresas con Nata y Azúcar',
    rarity: 'SR',
    lore: 'Postre clásico de fresas silvestres frescas bañadas en crema dulce de leche batida y azúcar.',
  },
  'ing_canela__ing_harina_trigo__ing_manzana_roja': {
    name: 'Tarta de Manzana y Canela',
    rarity: 'SR',
    lore: 'Tarta horneada de masa crujiente cubierta con láminas de manzana caramelizada y aroma de canela.',
  },
  'ing_azucar__ing_huevos_corral__ing_limon_dorado': {
    name: 'Crema de Limón (Lemon Curd)',
    rarity: 'SR',
    lore: 'Crema inglesa cítrica elaborada al baño maría con zumo fresco de limón, yema de huevo y azúcar.',
  },
  'ing_hierbas_bosque__ing_limon_dorado__ing_salmon_helado': {
    name: 'Salmón Asado al Limón y Hierbas',
    rarity: 'SSR',
    lore: 'Lomo de salmón marcado al horno con rodajas frescas de limón aromático y hierbas del bosque.',
  },
  'ing_azucar__ing_bayas_heladas__ing_harina_trigo': {
    name: 'Tarta Campestre de Arándanos y Moras',
    rarity: 'SR',
    lore: 'Base artesanal horneada rellena de bayas silvestres glaseadas en azúcar hasta quedar jugosas.',
  },
  'ing_bayas_heladas__ing_lomo_jabali__ing_pimienta_negra': {
    name: 'Chuletón de Jabalí en Salsa de Frutos del Bosque',
    rarity: 'SSR',
    lore: 'Carne de caza sellada a fuego vivo y napada con reducción intensa de arándanos, moras y pimienta negra.',
  },
  'ing_fresas_bosque__ing_harina_trigo__ing_leche_fresca': {
    name: 'Crepes Dulces de Fresas con Nata',
    rarity: 'SR',
    lore: 'Finas crepes francesas recién hechas rellenas de crema láctea tibia y fresas frescas cortadas.',
  },
};

const SIGNATURES: Record<string, SignatureRecipeMeta> = {
  ...EXTRA_REAL_WORLD_SIGNATURES,
  ...CORE_SIGNATURES,
};

function getGoblinEarDishIcon(ids: Set<string>, cats: IngredientCategory[]): string {
  if (ids.has('ing_arroz_grano')) {
    return cats.includes('pescados')
      ? '/src/assets/images/dish_goblin_mar_montana.webp'
      : '/src/assets/images/dish_goblin_wok_arroz.webp';
  }
  if (ids.has('ing_masa_madre')) {
    return '/src/assets/images/dish_goblin_pizza.webp';
  }
  if (ids.has('ing_harina_trigo')) {
    if (
      ids.has('ing_huevos_corral') ||
      ids.has('ing_huevos_araknoide') ||
      ids.has('ing_queso_cabra') ||
      ids.has('ing_leche_fresca')
    ) {
      return '/src/assets/images/dish_goblin_quiche.webp';
    }
    return '/src/assets/images/dish_goblin_empanada.webp';
  }
  if (ids.has('ing_pan_rustico')) {
    return '/src/assets/images/dish_goblin_tosta.webp';
  }
  if (ids.has('ing_huevos_corral') || ids.has('ing_huevos_araknoide')) {
    return '/src/assets/images/dish_goblin_tortilla.webp';
  }
  if (cats.includes('pescados')) {
    return '/src/assets/images/dish_goblin_mar_montana.webp';
  }
  if (ids.has('ing_patata_montana')) {
    return '/src/assets/images/dish_goblin_asado_patatas.webp';
  }
  if (ids.has('ing_queso_cabra') || ids.has('ing_leche_fresca')) {
    return '/src/assets/images/dish_goblin_gratin_queso.webp';
  }
  if (ids.has('ing_especias_dragon') || ids.has('ing_pimienta_negra') || ids.has('ing_ajo_silvestre')) {
    return '/src/assets/images/dish_orejas_goblin.webp';
  }
  if (cats.includes('lacteos')) {
    return '/src/assets/images/dish_goblin_gratin_queso.webp';
  }
  return '/src/assets/images/dish_goblin_cazuela_guiso.webp';
}

function getAraknoideEggDishIcon(ids: Set<string>, cats: IngredientCategory[]): string {
  if (ids.has('ing_arroz_grano')) {
    if (ids.has('ing_queso_cabra') || ids.has('ing_mantequilla_salada') || ids.has('ing_setas_cueva')) {
      return '/src/assets/images/dish_meat_risotto.webp';
    }
    return '/src/assets/images/dish_meat_wok.webp';
  }
  if (ids.has('ing_masa_madre')) {
    if (
      ids.has('ing_queso_cabra') ||
      cats.includes('carnes') ||
      ids.has('ing_hortalizas_huerto') ||
      ids.has('ing_carne_devorador')
    ) {
      return '/src/assets/images/dish_meat_pizza.webp';
    }
    return '/src/assets/images/dish_single_focaccia_artesana.webp';
  }
  if (ids.has('ing_harina_trigo')) {
    if (ids.has('ing_leche_fresca')) {
      return '/src/assets/images/dish_single_crepes_sencillos.webp';
    }
    if (
      ids.has('ing_carne_ahumada') ||
      ids.has('ing_carne_devorador') ||
      ids.has('ing_lomo_jabali') ||
      ids.has('ing_carne_roja')
    ) {
      return ids.has('ing_huevos_corral') || ids.has('ing_queso_cabra')
        ? '/src/assets/images/dish_meat_quiche.webp'
        : '/src/assets/images/dish_meat_empanada.webp';
    }
    if (ids.has('ing_queso_cabra') || ids.has('ing_mantequilla_salada') || ids.has('ing_pimienta_negra')) {
      return '/src/assets/images/dish_meat_pasta.webp';
    }
    if (ids.has('ing_hortalizas_huerto') || ids.has('ing_setas_cueva') || ids.has('ing_ajo_silvestre')) {
      return '/src/assets/images/dish_meat_quiche.webp';
    }
    return '/src/assets/images/dish_meat_empanada.webp';
  }
  if (ids.has('ing_pan_rustico')) {
    return '/src/assets/images/dish_single_tosta_rustica.webp';
  }
  if (ids.has('ing_patata_montana')) {
    return '/assets/items/tortilla_patata.webp';
  }
  if (ids.has('ing_lomo_jabali') || ids.has('ing_carne_devorador')) {
    return '/src/assets/images/dish_meat_jabali.webp';
  }
  if (ids.has('ing_carne_roja') || ids.has('ing_carne_ahumada')) {
    return '/src/assets/images/dish_arak_revuelto_carne.webp';
  }
  return '/src/assets/images/dish_single_tortilla_exotica.webp';
}

function getMeatDishIcon(ids: Set<string>): string {
  if (ids.has('ing_arroz_grano')) {
    if (ids.has('ing_queso_cabra') || ids.has('ing_mantequilla_salada') || ids.has('ing_setas_cueva')) {
      return '/src/assets/images/dish_meat_risotto.webp';
    }
    if (ids.has('ing_huevos_corral') || ids.has('ing_especias_dragon')) {
      return '/src/assets/images/dish_meat_wok.webp';
    }
    return '/src/assets/images/dish_meat_arroz.webp';
  }
  if (ids.has('ing_masa_madre')) {
    return '/src/assets/images/dish_meat_pizza.webp';
  }
  if (ids.has('ing_harina_trigo')) {
    if (ids.has('ing_carne_ahumada') && ids.has('ing_huevos_corral') && !ids.has('ing_carne_roja') && !ids.has('ing_lomo_jabali')) {
      return '/src/assets/images/dish_meat_pasta.webp';
    }
    if (ids.has('ing_huevos_corral')) {
      return '/src/assets/images/dish_meat_quiche.webp';
    }
    if (ids.has('ing_queso_cabra') || ids.has('ing_leche_fresca') || ids.has('ing_mantequilla_salada')) {
      return '/src/assets/images/dish_meat_pasta.webp';
    }
    return '/src/assets/images/dish_meat_empanada.webp';
  }
  if (ids.has('ing_pan_rustico')) {
    return '/src/assets/images/dish_meat_tosta.webp';
  }
  if (ids.has('ing_huevos_corral')) {
    return '/src/assets/images/dish_meat_revuelto.webp';
  }
  if (ids.has('ing_patata_montana')) {
    if (ids.has('ing_lomo_jabali') && !ids.has('ing_carne_roja')) {
      return '/src/assets/images/dish_meat_jabali.webp';
    }
    if (ids.has('ing_carne_ahumada') && !ids.has('ing_carne_roja')) {
      return '/src/assets/images/dish_meat_curada.webp';
    }
    return '/assets/items/food_steak_chips.webp';
  }
  if (ids.has('ing_leche_fresca') || ids.has('ing_setas_cueva')) {
    return '/src/assets/images/dish_meat_estofado.webp';
  }
  if (ids.has('ing_mantequilla_salada') || ids.has('ing_queso_cabra')) {
    return '/src/assets/images/dish_meat_solomillo.webp';
  }
  if (ids.has('ing_especias_dragon')) {
    return '/src/assets/images/dish_meat_picante.webp';
  }
  if (ids.has('ing_lomo_jabali')) {
    return '/src/assets/images/dish_meat_jabali.webp';
  }
  if (ids.has('ing_carne_ahumada') && !ids.has('ing_carne_roja')) {
    return '/src/assets/images/dish_meat_curada.webp';
  }
  return '/src/assets/images/dish_meat_plancha.webp';
}

function getDishIcon(ings: CookingIngredient[]): string {
  const ids = new Set(ings.map((i) => i.id));
  const cats = ings.map((i) => i.category);

  let rawIcon = '';
  // Platos con Orejas de Goblin (inspirados en platos reales de oreja de cerdo)
  if (ids.has('ing_orejas_goblin')) {
    rawIcon = getGoblinEarDishIcon(ids, cats);
  } else if (ids.has('ing_huevos_araknoide')) {
    rawIcon = getAraknoideEggDishIcon(ids, cats);
  } else if (cats.includes('carnes')) {
    rawIcon = getMeatDishIcon(ids);
  } else if (ids.has('ing_larvas_araknoide')) {
    rawIcon = '/assets/items/food_larvas_crujientes.webp';
  } else if (ids.has('ing_bichos_tesoro')) {
    rawIcon = '/assets/items/ing_bichos_tesoro.webp';
  } else if (ids.has('ing_carne_devorador')) {
    rawIcon = '/assets/items/food_devorador_empanada.webp';
  } else if (ids.has('ing_masa_madre')) {
    rawIcon = '/assets/items/pizza.webp';
  } else if (ids.has('ing_arroz_grano')) {
    rawIcon = cats.includes('pescados') ? '/assets/items/food_sushi_salmon.webp' : '/assets/items/ramen.webp';
  } else if (ids.has('ing_harina_trigo') && ids.has('ing_leche_fresca')) {
    rawIcon = '/assets/items/tortitas.webp';
  } else if (ids.has('ing_pan_rustico') && ids.has('ing_ajo_silvestre')) {
    rawIcon = '/assets/items/panes_de_ajo.webp';
  } else if (ids.has('ing_queso_cabra') && ids.has('ing_harina_trigo')) {
    rawIcon = '/assets/items/arepas.webp';
  } else if (ids.has('ing_patata_montana')) {
    if (cats.includes('pescados')) rawIcon = '/assets/items/food_fish_chips.webp';
    else if (ids.has('ing_huevos_corral')) rawIcon = '/assets/items/food_eggs_chips.webp';
    else rawIcon = '/assets/items/tortilla_patata.webp';
  } else if (ids.has('ing_salmon_helado') && ids.has('ing_arroz_grano')) {
    rawIcon = '/assets/items/food_sushi_salmon.webp';
  } else if (cats.includes('pescados')) {
    rawIcon = ids.has('ing_especias_dragon') || ids.has('ing_sal_glacial') ? '/assets/items/food_ceviche.webp' : '/assets/items/food_fish_chips.webp';
  } else if (cats.includes('lacteos')) {
    if (ids.has('ing_queso_cabra') && ids.has('ing_leche_fresca')) rawIcon = '/assets/items/food_fondue.webp';
    else if (ids.has('ing_huevos_corral')) rawIcon = '/assets/items/tortilla_patata.webp';
    else rawIcon = '/assets/items/quesarito.webp';
  } else if (cats.every((c) => c === 'verduras')) {
    rawIcon = '/assets/items/food_ratatouille.webp';
  } else if (cats.includes('frutas')) {
    if (ids.has('ing_harina_trigo')) rawIcon = '/assets/items/tortitas.webp';
    else if (ids.has('ing_leche_fresca')) rawIcon = '/src/assets/images/dish_single_crema_leche.webp';
    else rawIcon = '/src/assets/images/dish_single_verduras_salteado.webp';
  } else if (cats.includes('especias')) {
    rawIcon = '/assets/items/doritos.webp';
  } else {
    rawIcon = '/assets/items/castillo_sopa.webp';
  }

  return resolveCanonicalDishIcon(rawIcon);
}

function buildModularDishSrc(
  ings: CookingIngredient[],
  staticFallback: string,
  recipeName?: string,
  recipeLore?: string
): string {
  const sortedIds = ings.map((i) => i.id).sort();
  const style = resolveModularDishStyle(sortedIds, recipeName, recipeLore);
  const cleanFallback = staticFallback.split('#')[0] || '/src/assets/images/dish_meat_plancha.webp';
  return `${cleanFallback}#modular=${sortedIds.join('__')}&style=${style}`;
}

function calculateBuff(ings: CookingIngredient[]): {
  buffBadge: string;
  buffDescription: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
} {
  const rarities = ings.map((i) => i.rarity);
  const ssrCount = rarities.filter((r) => r === 'SSR').length;
  const srCount = rarities.filter((r) => r === 'SR').length;

  let rarity: 'R' | 'SR' | 'SSR' | 'UR' = 'R';
  if (ssrCount >= 2 || (ssrCount >= 1 && srCount >= 2)) {
    rarity = 'UR';
  } else if (ssrCount >= 1 || srCount >= 2) {
    rarity = 'SSR';
  } else if (srCount >= 1) {
    rarity = 'SR';
  }

  const modular = computeModularDishBuff(ings.map((i) => i.id));
  return {
    rarity,
    buffBadge: modular.buffBadge,
    buffDescription: modular.buffDescription,
  };
}

// Metadatos culinarios reales por ingrediente para componer platos auténticos
interface CulinaryProfile {
  /** Nombre corto para el título ("Ternera", "Cangrejo", "Patatas") */
  noun: string;
  /** Cómo aparece como complemento en el título ("al Ajillo", "con Patatas", "al Queso") */
  complement: string;
  /** Qué aporta en la preparación real de la receta */
  prepStep: string;
  /** Prioridad para protagonizar el nombre del plato (menor = más protagonista) */
  priority: number;
}

const CULINARY_PROFILES: Record<string, CulinaryProfile> = {
  ing_cangrejo_cueva: {
    noun: 'Cangrejo',
    complement: 'Cangrejo',
    prepStep: 'carne de cangrejo desmigada',
    priority: 1,
  },
  ing_salmon_helado: {
    noun: 'Salmón',
    complement: 'Salmón',
    prepStep: 'lomos frescos de salmón',
    priority: 2,
  },
  ing_trucha_arroyo: {
    noun: 'Trucha',
    complement: 'Trucha',
    prepStep: 'lomos limpios de trucha',
    priority: 3,
  },
  ing_carne_roja: {
    noun: 'Ternera',
    complement: 'Ternera',
    prepStep: 'dados tiernos de ternera sellada',
    priority: 4,
  },
  ing_lomo_jabali: {
    noun: 'Jabalí',
    complement: 'Jabalí',
    prepStep: 'chuletón de caza marcado a fuego fuerte',
    priority: 5,
  },
  ing_pollo_calidad: {
    noun: 'Pollo',
    complement: 'Pollo',
    prepStep: 'pollo de corral dorado en su jugo',
    priority: 6,
  },
  ing_carne_ahumada: {
    noun: 'Carne Curada',
    complement: 'Carne Curada',
    prepStep: 'tiras salteadas de carne curada',
    priority: 7,
  },
  ing_carne_devorador: {
    noun: 'Solomillo de Caza',
    complement: 'Solomillo de Caza',
    prepStep: 'corte magro de caza mayor sellado a la sartén',
    priority: 8,
  },
  ing_orejas_goblin: {
    noun: 'Oreja de Goblin',
    complement: 'Oreja',
    prepStep: 'oreja cocida y tostada hasta quedar crujiente',
    priority: 9,
  },
  ing_larvas_araknoide: {
    noun: 'Larvas Salteadas',
    complement: 'Larvas Crujientes',
    prepStep: 'larvas tostadas al estilo de cocina entomofágica',
    priority: 10,
  },
  ing_bichos_tesoro: {
    noun: 'Insectos Dorados',
    complement: 'Insectos Crujientes',
    prepStep: 'bocado crujiente salteado a fuego vivo',
    priority: 11,
  },
  ing_huevos_araknoide: {
    noun: 'Huevos Exóticos',
    complement: 'Huevo Exótico',
    prepStep: 'huevos escalfados de textura sedosa',
    priority: 12,
  },
  ing_patata_montana: {
    noun: 'Patatas',
    complement: 'Patatas',
    prepStep: 'patatas doradas a fuego medio',
    priority: 13,
  },
  ing_setas_cueva: {
    noun: 'Setas',
    complement: 'Setas',
    prepStep: 'setas silvestres salteadas hasta soltar su aroma',
    priority: 14,
  },
  ing_hortalizas_huerto: {
    noun: 'Verduras',
    complement: 'Verduras',
    prepStep: 'sofrito fresco de verduras de huerta',
    priority: 15,
  },
  ing_manzana_roja: {
    noun: 'Manzana',
    complement: 'Manzana',
    prepStep: 'gajos tiernos de manzana dulce de huerta',
    priority: 15.2,
  },
  ing_fresas_bosque: {
    noun: 'Fresas',
    complement: 'Fresas',
    prepStep: 'fresas silvestres frescas cortadas en láminas',
    priority: 15.4,
  },
  ing_bayas_heladas: {
    noun: 'Arándanos y Moras',
    complement: 'Frutos del Bosque',
    prepStep: 'bayas silvestres jugosas reducidas en su propio jugo',
    priority: 15.6,
  },
  ing_limon_dorado: {
    noun: 'Limón',
    complement: 'Limón',
    prepStep: 'zumo fresco y ralladura aromática de limón dorado',
    priority: 18.5,
  },
  ing_queso_cabra: {
    noun: 'Queso Curado',
    complement: 'Queso',
    prepStep: 'queso curado fundido sobre la preparación',
    priority: 16,
  },
  ing_huevos_corral: {
    noun: 'Huevo',
    complement: 'Huevo',
    prepStep: 'huevo campero batido o estrellado al momento',
    priority: 17,
  },
  ing_ajo_silvestre: {
    noun: 'Ajo',
    complement: 'Ajo',
    prepStep: 'láminas de ajo dorado lentamente',
    priority: 18,
  },
  ing_arroz_grano: {
    noun: 'Arroz',
    complement: 'Arroz',
    prepStep: 'arroz cocido al punto absorbiendo todo el caldo',
    priority: 19,
  },
  ing_masa_madre: {
    noun: 'Masa Madre',
    complement: 'Masa Artesana',
    prepStep: 'masa fermentada horneada hasta quedar crujiente',
    priority: 20,
  },
  ing_harina_trigo: {
    noun: 'Pasta de Trigo',
    complement: 'Harina Tostada',
    prepStep: 'ligazón suave o masa fina de harina de trigo',
    priority: 21,
  },
  ing_pan_rustico: {
    noun: 'Pan Rústico',
    complement: 'Pan Tostado',
    prepStep: 'rebanadas de pan rústico dorado al calor',
    priority: 22,
  },
  ing_mantequilla_salada: {
    noun: 'Mantequilla',
    complement: 'Mantequilla',
    prepStep: 'emulsión dorada de mantequilla salada',
    priority: 23,
  },
  ing_leche_fresca: {
    noun: 'Crema de Leche',
    complement: 'Leche',
    prepStep: 'cocción cremosa en leche entera tibia',
    priority: 24,
  },
  ing_especias_dragon: {
    noun: 'Guindilla',
    complement: 'Guindilla',
    prepStep: 'toque picante de pimentón y guindilla tostada',
    priority: 25,
  },
  ing_hierbas_bosque: {
    noun: 'Hierbas',
    complement: 'Finas Hierbas',
    prepStep: 'infusión aromática de romero, tomillo y laurel',
    priority: 26,
  },
  ing_pimienta_negra: {
    noun: 'Pimienta',
    complement: 'Pimienta Negra',
    prepStep: 'golpe final de pimienta negra recién molida',
    priority: 27,
  },
  ing_sal_glacial: {
    noun: 'Sal Marina',
    complement: 'Sal Marina',
    prepStep: 'punto final de escamas de sal marina',
    priority: 28,
  },
  ing_azucar: {
    noun: 'Azúcar',
    complement: 'Glaseado Dulce',
    prepStep: 'punto dorado y acaramelado de azúcar refinada',
    priority: 29,
  },
  ing_canela: {
    noun: 'Canela',
    complement: 'Canela',
    prepStep: 'aroma cálido de canela en rama y molida',
    priority: 30,
  },
};

type CulinaryFinishGroup = 'pot' | 'pan' | 'oven' | 'cold' | 'sweet' | 'sauce';

interface CulinaryTechnique {
  /** Base del título ("Paella", "Risotto", "Quiche", etc.) */
  titlePrefix: string;
  /** ID del ingrediente base si la técnica ya lo nombra (para no repetir "Paella de Arroz") */
  absorbedIngredientId?: string;
  /** Verbo/descripción técnica de cocina real */
  methodIntro: string;
  /** Familia de acabado para evitar combinaciones contradictorias al desambiguar */
  finishGroup: CulinaryFinishGroup;
}

function selectRealWorldTechnique(ings: CookingIngredient[]): CulinaryTechnique {
  const ids = new Set(ings.map((i) => i.id));
  const cats = ings.map((i) => i.category);
  const hasFish = cats.includes('pescados');
  const hasMeat =
    cats.includes('carnes') ||
    ids.has('ing_carne_devorador') ||
    ids.has('ing_orejas_goblin') ||
    ids.has('ing_larvas_araknoide') ||
    ids.has('ing_bichos_tesoro');
  const hasEgg = ids.has('ing_huevos_corral') || ids.has('ing_huevos_araknoide');
  const hasDairy = ids.has('ing_queso_cabra') || ids.has('ing_leche_fresca') || ids.has('ing_mantequilla_salada');
  const hasVeggies = ids.has('ing_hortalizas_huerto') || ids.has('ing_setas_cueva') || ids.has('ing_ajo_silvestre');
  const hasSweetSpice = ids.has('ing_azucar') || ids.has('ing_canela');
  const hasSweetFruit =
    ids.has('ing_manzana_roja') || ids.has('ing_fresas_bosque') || ids.has('ing_bayas_heladas');
  const hasFruit = cats.includes('frutas');
  const isSweetDessertContext =
    !hasMeat &&
    !hasFish &&
    !ids.has('ing_ajo_silvestre') &&
    !ids.has('ing_pimienta_negra') &&
    !ids.has('ing_especias_dragon') &&
    (hasSweetSpice || hasSweetFruit || (ids.has('ing_limon_dorado') && (ids.has('ing_leche_fresca') || ids.has('ing_harina_trigo'))));

  if (ids.has('ing_arroz_grano')) {
    if (isSweetDessertContext || (ids.has('ing_leche_fresca') && hasSweetSpice)) {
      return {
        titlePrefix: 'Arroz con Leche',
        absorbedIngredientId: 'ing_arroz_grano',
        methodIntro: 'Postre tradicional español cocido despacio en leche tibia y aromas dulces',
        finishGroup: 'sweet',
      };
    }
    if (hasFish) {
      return {
        titlePrefix: 'Paella',
        absorbedIngredientId: 'ing_arroz_grano',
        methodIntro: 'Arroz cocido en paella ancha con caldo corto marinero al estilo levantino',
        finishGroup: 'pan',
      };
    }
    if (ids.has('ing_queso_cabra') || ids.has('ing_mantequilla_salada')) {
      return {
        titlePrefix: 'Risotto',
        absorbedIngredientId: 'ing_arroz_grano',
        methodIntro: 'Arroz mantecado poco a poco con caldo caliente al estilo italiano',
        finishGroup: 'pot',
      };
    }
    if (ids.has('ing_setas_cueva') || ids.has('ing_leche_fresca')) {
      return {
        titlePrefix: 'Arroz Meloso',
        absorbedIngredientId: 'ing_arroz_grano',
        methodIntro: 'Cocción española en cazuela hasta obtener un grano cremoso y meloso',
        finishGroup: 'pot',
      };
    }
    if (hasEgg || ids.has('ing_especias_dragon')) {
      return {
        titlePrefix: 'Arroz Salteado',
        absorbedIngredientId: 'ing_arroz_grano',
        methodIntro: 'Arroz suelto salteado en sartén honda a fuego vivo',
        finishGroup: 'pan',
      };
    }
    if (ids.has('ing_patata_montana') || ids.has('ing_carne_ahumada')) {
      return {
        titlePrefix: 'Arroz al Horno',
        absorbedIngredientId: 'ing_arroz_grano',
        methodIntro: 'Arroz castellano y levantino terminado al horno en cazuela de barro',
        finishGroup: 'oven',
      };
    }
    return {
      titlePrefix: 'Arroz en Cazuela',
      absorbedIngredientId: 'ing_arroz_grano',
      methodIntro: 'Arroz tradicional español cocinado en cazuela de barro con buen fondo',
      finishGroup: 'pot',
    };
  }

  if (ids.has('ing_masa_madre')) {
    if (isSweetDessertContext) {
      return {
        titlePrefix: 'Coca Dulce',
        absorbedIngredientId: 'ing_masa_madre',
        methodIntro: 'Masa dulce fermentada horneada al estilo mediterráneo hasta quedar tierna y dorada',
        finishGroup: 'sweet',
      };
    }
    if (!ids.has('ing_queso_cabra') && (ids.has('ing_hortalizas_huerto') || ids.has('ing_carne_ahumada') || hasFish)) {
      return {
        titlePrefix: 'Coca de Recapte',
        absorbedIngredientId: 'ing_masa_madre',
        methodIntro: 'Masa fina catalana horneada a la piedra con ingredientes asados de temporada',
        finishGroup: 'oven',
      };
    }
    if (ids.has('ing_queso_cabra') || hasMeat || hasFish || ids.has('ing_hortalizas_huerto')) {
      return {
        titlePrefix: 'Pizza Artesana',
        absorbedIngredientId: 'ing_masa_madre',
        methodIntro: 'Masa madre fermentada horneada a piedra viva',
        finishGroup: 'oven',
      };
    }
    return {
      titlePrefix: 'Focaccia',
      absorbedIngredientId: 'ing_masa_madre',
      methodIntro: 'Pan plano italiano de masa fermentada horneado hasta dorar',
      finishGroup: 'oven',
    };
  }

  if (ids.has('ing_harina_trigo')) {
    if (isSweetDessertContext) {
      if (ids.has('ing_leche_fresca') && !hasEgg && !hasSweetFruit) {
        return {
          titlePrefix: 'Leche Frita',
          absorbedIngredientId: 'ing_harina_trigo',
          methodIntro: 'Postre español de masa cremosa de leche cortada en porciones y frita hasta dorar',
          finishGroup: 'sweet',
        };
      }
      if (ids.has('ing_leche_fresca') && (hasEgg || ids.has('ing_mantequilla_salada'))) {
        return {
          titlePrefix: 'Filloas',
          absorbedIngredientId: 'ing_harina_trigo',
          methodIntro: 'Finas láminas dulces tradicionales doradas vuelta y vuelta en sartén',
          finishGroup: 'sweet',
        };
      }
      if (hasSweetFruit) {
        return {
          titlePrefix: 'Tarta',
          absorbedIngredientId: 'ing_harina_trigo',
          methodIntro: 'Tarta artesanal horneada sobre base dorada de harina y fruta fresca',
          finishGroup: 'sweet',
        };
      }
      return {
        titlePrefix: 'Bizcocho',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Repostería tradicional española horneada hasta quedar esponjosa y dorada',
        finishGroup: 'sweet',
      };
    }
    if (hasFruit && !hasMeat && !hasFish) {
      if (ids.has('ing_leche_fresca') && (hasEgg || ids.has('ing_mantequilla_salada'))) {
        return {
          titlePrefix: 'Crepes',
          absorbedIngredientId: 'ing_harina_trigo',
          methodIntro: 'Fina masa cocinada vuelta y vuelta en sartén caliente',
          finishGroup: 'sweet',
        };
      }
      return {
        titlePrefix: 'Tarta',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Tarta artesanal horneada sobre base dorada de harina y fruta fresca',
        finishGroup: 'sweet',
      };
    }
    if (hasEgg && (hasMeat || hasFish || hasVeggies)) {
      if (hasDairy || ids.has('ing_setas_cueva')) {
        return {
          titlePrefix: 'Quiche',
          absorbedIngredientId: 'ing_harina_trigo',
          methodIntro: 'Tarta salada francesa de masa quebrada horneada con relleno ligado',
          finishGroup: 'oven',
        };
      }
      return {
        titlePrefix: 'Empanada',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Empanada tradicional horneada de masa fina rellena con huevo y sofrito',
        finishGroup: 'oven',
      };
    }
    if (ids.has('ing_leche_fresca') && (hasMeat || hasFish || ids.has('ing_setas_cueva') || ids.has('ing_queso_cabra'))) {
      return {
        titlePrefix: 'Croquetas',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Bechamel española cremosa ligada en sartén, boleada y frita hasta quedar crujiente',
        finishGroup: 'pan',
      };
    }
    if (ids.has('ing_leche_fresca') && (hasEgg || ids.has('ing_mantequilla_salada'))) {
      return {
        titlePrefix: 'Filloas',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Masa fina tradicional cuajada en sartén caliente hasta dorar',
        finishGroup: 'pan',
      };
    }
    if (hasMeat || hasFish) {
      return {
        titlePrefix: 'Empanada Gallega',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Masa fina de trigo horneada hasta quedar crujiente con relleno jugoso',
        finishGroup: 'oven',
      };
    }
    if (hasDairy) {
      return {
        titlePrefix: 'Pasta Fresca',
        absorbedIngredientId: 'ing_harina_trigo',
        methodIntro: 'Pasta artesana cocida al dente y ligada con su salsa en sartén',
        finishGroup: 'pan',
      };
    }
    return {
      titlePrefix: 'Croquetas',
      absorbedIngredientId: 'ing_harina_trigo',
      methodIntro: 'Fritura española dorada y crujiente con interior meloso ligado con harina tostada',
      finishGroup: 'pan',
    };
  }

  if (ids.has('ing_pan_rustico')) {
    if (isSweetDessertContext && (ids.has('ing_leche_fresca') || hasEgg)) {
      return {
        titlePrefix: 'Torrijas',
        absorbedIngredientId: 'ing_pan_rustico',
        methodIntro: 'Rebanadas de pan rústico empapadas, doradas en sartén y aromatizadas al estilo español',
        finishGroup: 'sweet',
      };
    }
    if (ids.has('ing_ajo_silvestre') && !ids.has('ing_queso_cabra') && !isSweetDessertContext) {
      return {
        titlePrefix: 'Sopas de Ajo',
        absorbedIngredientId: 'ing_ajo_silvestre',
        methodIntro: 'Caldo caliente castellano de ajo dorado y rebanadas de pan rústico empapadas',
        finishGroup: 'pot',
      };
    }
    if (hasMeat && ids.has('ing_queso_cabra')) {
      return {
        titlePrefix: 'Montadito Caliente',
        absorbedIngredientId: 'ing_pan_rustico',
        methodIntro: 'Pan rústico crujiente pasado por plancha en caliente al estilo de taberna',
        finishGroup: 'pan',
      };
    }
    return {
      titlePrefix: 'Tosta',
      absorbedIngredientId: 'ing_pan_rustico',
      methodIntro: 'Rebanada de pan rústico tostada al punto y servida en caliente',
      finishGroup: 'oven',
    };
  }

  if (hasEgg) {
    if (isSweetDessertContext && ids.has('ing_leche_fresca')) {
      return {
        titlePrefix: 'Flan Casero',
        absorbedIngredientId: 'ing_huevos_corral',
        methodIntro: 'Postre tradicional cuajado suavemente al baño maría con leche y huevo',
        finishGroup: 'sweet',
      };
    }
    const isExoticEgg = !ids.has('ing_huevos_corral');
    if (ids.has('ing_patata_montana')) {
      return {
        titlePrefix: isExoticEgg ? 'Tortilla Jugosa' : 'Tortilla Española',
        absorbedIngredientId: isExoticEgg ? 'ing_huevos_araknoide' : 'ing_huevos_corral',
        methodIntro: 'Preparación tradicional cuajada en sartén con huevo batido y patata',
        finishGroup: 'pan',
      };
    }
    return {
      titlePrefix: isExoticEgg ? 'Revuelto Cremoso' : 'Revuelto',
      absorbedIngredientId: isExoticEgg ? 'ing_huevos_araknoide' : 'ing_huevos_corral',
      methodIntro: 'Revuelto jugoso cocinado a fuego suave para mantener textura cremosa',
      finishGroup: 'pan',
    };
  }

  if (ids.has('ing_patata_montana')) {
    if (hasFish) {
      return {
        titlePrefix: 'Marmitako',
        methodIntro: 'Guiso marinero español en olla tradicional con patata chascada y caldo corto',
        finishGroup: 'pot',
      };
    }
    if (hasMeat) {
      return {
        titlePrefix: 'Caldereta',
        methodIntro: 'Cocción pausada en cazuela para enternecer la carne junto a las patatas',
        finishGroup: 'pot',
      };
    }
    if (ids.has('ing_especias_dragon') || ids.has('ing_ajo_silvestre')) {
      return {
        titlePrefix: 'Patatas Bravas',
        absorbedIngredientId: 'ing_patata_montana',
        methodIntro: 'Patatas fritas doradas servidas al estilo español de taberna',
        finishGroup: 'pan',
      };
    }
    if (ids.has('ing_leche_fresca') || ids.has('ing_mantequilla_salada')) {
      return {
        titlePrefix: 'Puré Parmentier',
        methodIntro: 'Receta francesa clásica de patata cocida trabajada en cazuela',
        finishGroup: 'pot',
      };
    }
    return {
      titlePrefix: 'Patatas a lo Pobre',
      absorbedIngredientId: 'ing_patata_montana',
      methodIntro: 'Láminas de patata pochadas lentamente en sartén al estilo tradicional',
      finishGroup: 'pan',
    };
  }

  if (hasFish && hasMeat) {
    return {
      titlePrefix: 'Mar y Montaña',
      methodIntro: 'Cocina tradicional española de mar y montaña que une carne dorada y pescado en un mismo fondo',
      finishGroup: 'pot',
    };
  }

  if (hasFish) {
    if (ids.has('ing_sal_glacial') || ids.has('ing_especias_dragon') || ids.has('ing_limon_dorado')) {
      return {
        titlePrefix: 'Ceviche',
        methodIntro: 'Pescado fresco curado en frío con sal y aderezo aromático',
        finishGroup: 'cold',
      };
    }
    if (ids.has('ing_mantequilla_salada')) {
      return {
        titlePrefix: 'A la Meunière',
        methodIntro: 'Pescado dorado a la sartén y bañado en mantequilla avellanada',
        finishGroup: 'pan',
      };
    }
    return {
      titlePrefix: 'Caldereta Marinera',
      methodIntro: 'Cocción breve en cazuela de barro para mantener todo el jugo del pescado',
      finishGroup: 'pot',
    };
  }

  if (hasMeat) {
    if (ids.has('ing_leche_fresca') || ids.has('ing_setas_cueva') || ids.has('ing_hortalizas_huerto')) {
      return {
        titlePrefix: 'Estofado',
        methodIntro: 'Cocción lenta en cazuela tapada hasta lograr carne tierna y salsa ligada',
        finishGroup: 'pot',
      };
    }
    if (ids.has('ing_mantequilla_salada') || ids.has('ing_queso_cabra')) {
      return {
        titlePrefix: 'Solomillo en Salsa',
        methodIntro: 'Sellado rápido a fuego vivo y terminado en su salsa reducida',
        finishGroup: 'pan',
      };
    }
    return {
      titlePrefix: 'Asado a la Plancha',
      methodIntro: 'Marcado directo a la plancha para sellar jugos con sabor a brasa',
      finishGroup: 'pan',
    };
  }

  if (hasDairy) {
    if (isSweetDessertContext) {
      if (ids.has('ing_queso_cabra')) {
        return {
          titlePrefix: 'Quesada',
          methodIntro: 'Postre cántabro tradicional horneado con queso dulce y aroma casero',
          finishGroup: 'sweet',
        };
      }
      if (hasFruit) {
        return {
          titlePrefix: 'Fresas y Crema',
          methodIntro: 'Fruta fresca servida sobre crema dulce láctea batida',
          finishGroup: 'sweet',
        };
      }
      return {
        titlePrefix: 'Crema Catalana',
        methodIntro: 'Crema dulce tradicional cocida suavemente a fuego lento',
        finishGroup: 'sweet',
      };
    }
    if (ids.has('ing_queso_cabra')) {
      return {
        titlePrefix: 'Gratinado',
        methodIntro: 'Gratinado al horno bajo capa dorada y burbujeante de queso',
        finishGroup: 'oven',
      };
    }
    return {
      titlePrefix: 'Crema Suave',
      methodIntro: 'Crema caliente trabajada a fuego lento hasta quedar aterciopelada',
      finishGroup: 'pot',
    };
  }

  if (hasFruit) {
    if (ids.has('ing_azucar') || ids.has('ing_canela')) {
      return {
        titlePrefix: 'Compota',
        methodIntro: 'Fruta cocida lentamente a fuego suave en su almíbar aromático',
        finishGroup: 'sweet',
      };
    }
    return {
      titlePrefix: 'Macedonia',
      methodIntro: 'Selección fresca de fruta cortada al momento con aderezo aromático',
      finishGroup: 'cold',
    };
  }

  if (hasVeggies) {
    return {
      titlePrefix: 'Pisto Manchego',
      methodIntro: 'Sofrito lento de sartén al estilo tradicional español',
      finishGroup: 'pan',
    };
  }

  if (ids.has('ing_azucar') || ids.has('ing_canela')) {
    return {
      titlePrefix: 'Almíbar Especiado',
      methodIntro: 'Reducción dulce a fuego suave perfumada con especias de confitería',
      finishGroup: 'sweet',
    };
  }

  return {
    titlePrefix: 'Mojo Tradicional',
    methodIntro: 'Maceración y majado tradicional en mortero de piedra',
    finishGroup: 'sauce',
  };
}

const CULINARY_FINISHES_BY_GROUP: Record<CulinaryFinishGroup, string[]> = {
  pot: ['de la Abuela', 'de Mesón', 'en Olla de Barro', 'al Estilo Tradicional', 'de Taberna', 'Casero'],
  pan: ['de Mesón', 'al Estilo Taberna', 'de la Casa', 'al Punto', 'al Estilo Español', 'Casero'],
  oven: ['al Horno de Leña', 'de Obrador', 'al Estilo Artesano', 'de Taberna', 'Tradicional', 'de la Casa'],
  cold: ['Fresco', 'al Estilo Marinero', 'de Temporada', 'Aromático', 'de Verano', 'Tradicional'],
  sweet: ['de Confitería', 'de Convento', 'al Estilo Casero', 'de Domingo', 'Tradicional', 'Artesanal'],
  sauce: ['de Mortero', 'al Estilo Canario', 'de Taberna', 'Artesanal', 'Tradicional', 'de la Casa'],
};

function buildRealWorldRecipe(
  ings: [CookingIngredient, CookingIngredient, CookingIngredient],
  usedNames: Set<string>
): { name: string; lore: string } {
  const ordered = [...ings].sort((a, b) => {
    const pa = CULINARY_PROFILES[a.id]?.priority ?? 99;
    const pb = CULINARY_PROFILES[b.id]?.priority ?? 99;
    return pa - pb;
  });

  const technique = selectRealWorldTechnique(ordered);

  // Si la técnica ya nombra uno de los 3 ingredientes (ej. Paella -> Arroz, Tortilla -> Huevo),
  // destacamos los otros ingredientes para no sonar redundantes y mencionar igualmente los 3 conceptos.
  const remaining = technique.absorbedIngredientId
    ? ordered.filter((ing) => ing.id !== technique.absorbedIngredientId)
    : ordered;

  const pMain = CULINARY_PROFILES[remaining[0]?.id ?? ordered[0].id];
  const pSecond = CULINARY_PROFILES[remaining[1]?.id ?? ordered[1].id];
  const pThird = remaining[2] ? CULINARY_PROFILES[remaining[2].id] : undefined;

  let baseName: string;
  if (pThird) {
    baseName = `${technique.titlePrefix} de ${pMain.noun} con ${pSecond.complement} y ${pThird.complement}`;
  } else {
    baseName = `${technique.titlePrefix} de ${pMain.noun} con ${pSecond.complement}`;
  }

  let finalName = baseName;
  if (usedNames.has(finalName)) {
    const finishes = CULINARY_FINISHES_BY_GROUP[technique.finishGroup];
    for (const finish of finishes) {
      const candidate = `${baseName} ${finish}`;
      if (!usedNames.has(candidate)) {
        finalName = candidate;
        break;
      }
    }
  }
  usedNames.add(finalName);

  const step0 = CULINARY_PROFILES[ordered[0].id]?.prepStep ?? INGREDIENT_NAMES[ordered[0].id] ?? ordered[0].name;
  const step1 = CULINARY_PROFILES[ordered[1].id]?.prepStep ?? INGREDIENT_NAMES[ordered[1].id] ?? ordered[1].name;
  const step2 = CULINARY_PROFILES[ordered[2].id]?.prepStep ?? INGREDIENT_NAMES[ordered[2].id] ?? ordered[2].name;

  const lore = `${technique.methodIntro}: combina ${step0} junto con ${step1} y ${step2}.`;

  return { name: finalName, lore };
}

function buildTripleRecipeObject(
  ings: [CookingIngredient, CookingIngredient, CookingIngredient],
  usedNames?: Set<string>
): CookingRecipe {
  const [ing0, ing1, ing2] = ings;
  const sortedIds = [ing0.id, ing1.id, ing2.id].sort();
  const canonicalKey = sortedIds.join('__');
  const sig = SIGNATURES[canonicalKey];

  const generated = sig
    ? { name: sig.name, lore: sig.lore }
    : buildRealWorldRecipe(ings, usedNames ?? new Set<string>());
  const fallbackIcon = getDishIcon(ings);
  const icon = sig?.icon
    ? resolveCanonicalDishIcon(sig.icon)
    : buildModularDishSrc(ings, fallbackIcon, generated.name, generated.lore);
  const computedBuff = calculateBuff(ings);
  const buff = sig
    ? {
        buffBadge: computedBuff.buffBadge,
        buffDescription: computedBuff.buffDescription,
        rarity: sig.rarity,
      }
    : computedBuff;

  return {
    id: `rec_${canonicalKey}`,
    name: generated.name,
    icon,
    rarity: buff.rarity,
    buffBadge: buff.buffBadge,
    buffDescription: buff.buffDescription,
    lore: generated.lore,
    requiredCategories: [ing0.category, ing1.category, ing2.category],
    specificIngredientIds: [sortedIds[0], sortedIds[1], sortedIds[2]],
    shelfItemId: `food_${canonicalKey}`,
  };
}

let cachedAllRecipes: CookingRecipe[] | null = null;
let cachedRecipesById: Map<string, CookingRecipe> | null = null;

export function generateAllCookingRecipes(ingredients: CookingIngredient[]): CookingRecipe[] {
  const recipes: CookingRecipe[] = [];
  const usedNames = new Set<string>();

  for (const sig of Object.values(SIGNATURES)) {
    usedNames.add(sig.name);
  }

  for (let i = 0; i < ingredients.length; i++) {
    for (let j = i + 1; j < ingredients.length; j++) {
      for (let k = j + 1; k < ingredients.length; k++) {
        recipes.push(buildTripleRecipeObject([ingredients[i], ingredients[j], ingredients[k]], usedNames));
      }
    }
  }

  return recipes;
}

export function getAllCookingRecipes(ingredients: CookingIngredient[]): CookingRecipe[] {
  if (!cachedAllRecipes) {
    cachedAllRecipes = generateAllCookingRecipes(ingredients);
    cachedRecipesById = new Map(cachedAllRecipes.map((rec) => [rec.id, rec]));
  }
  return cachedAllRecipes;
}

export function getRecipesByIdMap(ingredients: CookingIngredient[]): Map<string, CookingRecipe> {
  if (!cachedRecipesById) {
    getAllCookingRecipes(ingredients);
  }
  return cachedRecipesById!;
}

export function matchCookingRecipe(ingredients: CookingIngredient[]): CookingRecipe {
  const valid = ingredients.filter((ing): ing is CookingIngredient => Boolean(ing));
  if (valid.length === 0) {
    return SURPRISE_DISH;
  }

  const uniqueMap = new Map<string, CookingIngredient>();
  for (const ing of valid) {
    uniqueMap.set(ing.id, ing);
  }
  const uniqueIngredients = Array.from(uniqueMap.values());
  if (uniqueIngredients.length === 0 || uniqueIngredients.length !== valid.length) {
    return SURPRISE_DISH;
  }

  if (uniqueIngredients.length < 3) {
    return buildPartialCookingRecipe(uniqueIngredients);
  }

  const triple: [CookingIngredient, CookingIngredient, CookingIngredient] = [
    uniqueIngredients[0],
    uniqueIngredients[1],
    uniqueIngredients[2],
  ];
  if (cachedRecipesById) {
    const sortedIds = triple.map((i) => i.id).sort();
    const matched = cachedRecipesById.get(`rec_${sortedIds.join('__')}`);
    if (matched) return matched;
  }

  return buildTripleRecipeObject(triple);
}

const SINGLE_INGREDIENT_DISH_ICONS: Record<string, string> = {
  ing_pollo_calidad: '/src/assets/images/dish_single_pollo_plancha.webp',
  ing_carne_roja: '/src/assets/images/dish_single_ternera_plancha.webp',
  ing_carne_ahumada: '/src/assets/images/dish_single_carne_curada.webp',
  ing_lomo_jabali: '/src/assets/images/dish_single_jabali_plancha.webp',
  ing_ajo_silvestre: '/src/assets/images/dish_single_ajo_salteado.webp',
  ing_patata_montana: '/src/assets/images/dish_single_patatas_asadas.webp',
  ing_hortalizas_huerto: '/src/assets/images/dish_single_verduras_salteado.webp',
  ing_setas_cueva: '/src/assets/images/dish_single_setas_salteado.webp',
  ing_manzana_roja: '/src/assets/images/ing_manzana_roja.webp',
  ing_fresas_bosque: '/src/assets/images/ing_fresas_bosque.webp',
  ing_limon_dorado: '/src/assets/images/ing_limon_dorado.webp',
  ing_bayas_heladas: '/src/assets/images/ing_bayas_heladas.webp',
  ing_harina_trigo: '/src/assets/images/dish_single_crepes_sencillos.webp',
  ing_pan_rustico: '/src/assets/images/dish_single_tosta_rustica.webp',
  ing_arroz_grano: '/src/assets/images/dish_single_arroz_cazuela.webp',
  ing_masa_madre: '/src/assets/images/dish_single_focaccia_artesana.webp',
  ing_queso_cabra: '/src/assets/images/dish_single_queso_gratinado.webp',
  ing_leche_fresca: '/src/assets/images/dish_single_crema_leche.webp',
  ing_mantequilla_salada: '/src/assets/images/dish_single_mantequilla_salteada.webp',
  ing_huevos_corral: '/src/assets/images/dish_single_tortilla_francesa.webp',
  ing_especias_dragon: '/src/assets/images/dish_single_guindilla_salteada.webp',
  ing_sal_glacial: '/src/assets/images/dish_single_sal_marina.webp',
  ing_hierbas_bosque: '/src/assets/images/dish_single_hierbas_salteadas.webp',
  ing_pimienta_negra: '/src/assets/images/dish_single_pimienta_salteada.webp',
  ing_azucar: '/src/assets/images/ing_azucar_spice.webp',
  ing_canela: '/src/assets/images/ing_canela_spice.webp',
  ing_salmon_helado: '/src/assets/images/dish_single_salmon_plancha.webp',
  ing_trucha_arroyo: '/src/assets/images/dish_single_trucha_plancha.webp',
  ing_cangrejo_cueva: '/src/assets/images/dish_single_cangrejo_plancha.webp',
  ing_carne_devorador: '/src/assets/images/dish_single_solomillo_caza.webp',
  ing_larvas_araknoide: '/src/assets/images/dish_single_larvas_salteadas.webp',
  ing_huevos_araknoide: '/src/assets/images/dish_single_tortilla_exotica.webp',
  ing_bichos_tesoro: '/src/assets/images/dish_single_insectos_dorados.webp',
  ing_orejas_goblin: '/src/assets/images/dish_single_goblin_plancha.webp',
};

function getPartialDishIcon(ings: CookingIngredient[]): string {
  if (ings.length === 1) {
    const singleIcon = SINGLE_INGREDIENT_DISH_ICONS[ings[0].id];
    if (singleIcon) return singleIcon;
  }

  const ids = new Set(ings.map((i) => i.id));
  const cats = ings.map((i) => i.category);

  if (ids.has('ing_ajo_silvestre') && ids.has('ing_pan_rustico') && !ids.has('ing_mantequilla_salada')) {
    return '/src/assets/images/dish_sopas_de_ajo_1795609422834.webp';
  }
  if (ids.has('ing_huevos_corral')) {
    return resolveCanonicalDishIcon('/assets/items/tortilla_patata.webp');
  }
  if (ids.has('ing_arroz_grano') && cats.includes('pescados')) {
    return resolveCanonicalDishIcon('/assets/items/food_sushi_salmon.webp');
  }
  if (ids.has('ing_cangrejo_cueva') || ids.has('ing_salmon_helado')) {
    return resolveCanonicalDishIcon('/assets/items/food_ceviche.webp');
  }
  if (ids.has('ing_trucha_arroyo')) {
    return resolveCanonicalDishIcon('/assets/items/food_fish_chips.webp');
  }
  if (ids.has('ing_pollo_calidad')) {
    return resolveCanonicalDishIcon('/src/assets/images/dish_meat_plancha.webp');
  }

  return getDishIcon(ings);
}

export function buildPartialCookingRecipe(ings: CookingIngredient[]): CookingRecipe {
  const ordered = [...ings].sort((a, b) => {
    const pa = CULINARY_PROFILES[a.id]?.priority ?? 99;
    const pb = CULINARY_PROFILES[b.id]?.priority ?? 99;
    return pa - pb;
  });

  const sortedIds = ordered.map((i) => i.id).sort();
  const canonicalKey = sortedIds.join('__');
  const computedBuff = calculateBuff(ordered);

  let name: string;
  let lore: string;

  if (ordered.length === 1) {
    const single = ordered[0];
    const p = CULINARY_PROFILES[single.id];
    const noun = p?.noun ?? INGREDIENT_NAMES[single.id] ?? single.name;
    const step = p?.prepStep ?? single.name.toLowerCase();

    if (single.id === 'ing_huevos_corral') {
      name = 'Tortilla Francesa de Granja';
      lore = 'Huevos de granja batidos al momento y cuajados en sartén hasta quedar dorados y jugosos.';
    } else if (single.id === 'ing_huevos_araknoide') {
      name = 'Tortilla Jugosa Exótica';
      lore = 'Huevos exóticos batidos suavemente y cuajados en sartén con textura sedosa.';
    } else if (single.id === 'ing_pan_rustico') {
      name = 'Tosta Rústica Crujiente';
      lore = 'Rebanada gruesa de pan rústico cortada al momento y dorada al calor.';
    } else if (single.id === 'ing_arroz_grano') {
      name = 'Arroz Blanco en Cazuela';
      lore = 'Arroz tradicional cocido en cazuela a fuego suave hasta quedar suelto y en su punto.';
    } else if (single.id === 'ing_patata_montana') {
      name = 'Patatas Asadas al Horno';
      lore = 'Patatas de montaña horneadas lentamente hasta quedar tiernas por dentro y doradas por fuera.';
    } else if (single.id === 'ing_queso_cabra') {
      name = 'Queso Curado Gratinado';
      lore = 'Queso curado gratinado al horno bajo golpe de calor hasta burbujear.';
    } else if (single.id === 'ing_leche_fresca') {
      name = 'Crema Tibia de Leche';
      lore = 'Leche fresca trabajada a fuego lento en cazuela hasta lograr una crema suave.';
    } else if (single.id === 'ing_masa_madre') {
      name = 'Focaccia Artesana';
      lore = 'Masa madre fermentada horneada a piedra viva hasta quedar crujiente.';
    } else if (single.id === 'ing_harina_trigo') {
      name = 'Crepes Sencillos';
      lore = 'Masa ligera de trigo cocinada vuelta y vuelta en sartén caliente.';
    } else if (single.id === 'ing_azucar') {
      name = 'Caramelo Tostado Artesanal';
      lore = 'Cristales de azúcar fundidos suavemente al calor hasta lograr un caramelo dorado aromático.';
    } else if (single.id === 'ing_canela') {
      name = 'Infusión Tostada de Canela';
      lore = 'Ramas aromáticas de canela ligeramente tostadas al calor para liberar su fragancia dulce.';
    } else if (single.id === 'ing_manzana_roja') {
      name = 'Manzana Asada al Horno';
      lore = 'Gajos de manzana horneados lentamente en su propio jugo dulce hasta dorar.';
    } else if (single.id === 'ing_fresas_bosque') {
      name = 'Fresas Maceradas';
      lore = 'Fresas frescas partidas por la mitad y maceradas ligeramente en su propio néctar.';
    } else if (single.id === 'ing_limon_dorado') {
      name = 'Rodajas de Limón Confitado';
      lore = 'Cítrico dorado cortado en rodajas limpias y confitado suavemente para realzar su aroma.';
    } else if (single.id === 'ing_bayas_heladas') {
      name = 'Compota de Arándanos y Moras';
      lore = 'Bayas silvestres cocidas brevemente a fuego suave hasta obtener una compota brillante.';
    } else if (single.id === 'ing_ajo_silvestre') {
      name = 'Cabeza de Ajos Asados';
      lore = 'Dientes de ajo asados lentamente hasta quedar dulces y untuosos al estilo tradicional.';
    } else if (single.id === 'ing_hortalizas_huerto') {
      name = 'Parrillada de Verduras de Huerta';
      lore = 'Hortalizas frescas cortadas en láminas y marcadas a la plancha hasta dorar.';
    } else if (single.id === 'ing_setas_cueva') {
      name = 'Setas a la Plancha';
      lore = 'Setas enteras marcadas a fuego fuerte sobre plancha caliente para concentrar su jugo.';
    } else if (single.id === 'ing_mantequilla_salada') {
      name = 'Mantequilla Dorada (Noisette)';
      lore = 'Mantequilla salada fundida lentamente hasta adquirir un aroma tostado a avellana.';
    } else if (single.id === 'ing_especias_dragon') {
      name = 'Mojo Rojo de Pimentón';
      lore = 'Aderezo tradicional picante trabajado en mortero con pimentón y guindilla.';
    } else if (single.id === 'ing_sal_glacial') {
      name = 'Salmuera Marina de Taberna';
      lore = 'Cristales de sal marina disueltos en salmuera limpia para adobo y curado.';
    } else if (single.id === 'ing_hierbas_bosque') {
      name = 'Infusión Aromática de Hierbas';
      lore = 'Ramillete de romero, tomillo y laurel infusionado en caliente para perfumar guisos.';
    } else if (single.id === 'ing_pimienta_negra') {
      name = 'Molienda Tostada de Pimienta';
      lore = 'Granos de pimienta negra tostados brevemente en sartén seca y majados al momento.';
    } else if (
      single.category === 'carnes' ||
      single.category === 'pescados' ||
      single.id === 'ing_carne_devorador' ||
      single.id === 'ing_orejas_goblin'
    ) {
      name = `${noun} a la Plancha`;
      lore = `Preparación directa a la sartén: ${step}.`;
    } else {
      name = `Salteado Casero de ${noun}`;
      lore = `Preparación sencilla en sartén caliente: ${step}.`;
    }
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_pan_rustico') {
    name = 'Sopas de Ajo';
    lore = 'Caldo caliente tradicional de taberna con dientes de ajo dorado y rebanadas de pan rústico empapadas.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_huevos_corral' && sortedIds[1] === 'ing_patata_montana') {
    name = 'Tortilla Española de Patatas';
    lore = 'Clásico español de patatas pochadas a fuego suave mezcladas con huevo batido y cuajadas en sartén.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_especias_dragon' && sortedIds[1] === 'ing_patata_montana') {
    name = 'Patatas Bravas';
    lore = 'Dados de patata fritos en aceite caliente servidos con salsa brava picante de pimentón.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_pollo_calidad') {
    name = 'Pollo al Ajillo';
    lore = 'Trozos dorados de pollo de corral salteados en cazuela con abundante ajo laminado.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_setas_cueva') {
    name = 'Setas al Ajillo';
    lore = 'Tapa tradicional de setas frescas salteadas a fuego vivo con ajo dorado picado.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_cangrejo_cueva') {
    name = 'Cangrejo al Ajillo';
    lore = 'Carne de cangrejo salteada en cazuela de barro con láminas crujientes de ajo.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_trucha_arroyo') {
    name = 'Trucha al Ajillo';
    lore = 'Trucha fresca pasada por sartén con refrito dorado de láminas de ajo.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_carne_ahumada' && sortedIds[1] === 'ing_trucha_arroyo') {
    name = 'Trucha a la Navarra';
    lore = 'Receta tradicional navarra de trucha a la sartén rellena de lonchas sabrosas de carne curada.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_carne_ahumada' && sortedIds[1] === 'ing_harina_trigo') {
    name = 'Croquetas de Jamón Curado';
    lore = 'Bechamel dorada con taquitos de carne curada, boleada y frita hasta quedar crujiente.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_harina_trigo' && sortedIds[1] === 'ing_pollo_calidad') {
    name = 'Croquetas Caseras de Pollo';
    lore = 'Croquetas artesanas rellenas de pollo asado desmenuzado y rebozado crujiente.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_leche_fresca' && sortedIds[1] === 'ing_pan_rustico') {
    name = 'Torrijas de Leche';
    lore = 'Rebanadas de pan rústico empapadas en leche tibia y doradas en sartén al estilo tradicional.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_arroz_grano' && sortedIds[1] === 'ing_leche_fresca') {
    name = 'Arroz con Leche';
    lore = 'Postre español tradicional cocido muy despacio en leche entera hasta quedar cremoso.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_hortalizas_huerto' && sortedIds[1] === 'ing_pan_rustico') {
    name = 'Pa amb Tomàquet';
    lore = 'Rebanada de pan rústico tostada y untada con tomate maduro de huerta.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_huevos_corral') {
    name = 'Alioli Tradicional';
    lore = 'Salsa emulsionada clásica de ajo majado y yema de huevo hasta lograr textura espesa.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_carne_roja' && sortedIds[1] === 'ing_queso_cabra') {
    name = 'Cachopo de Ternera y Queso';
    lore = 'Filetes tiernos de ternera rellenos de queso curado fundente y dorados a la plancha.';
  } else if (sortedIds.length === 2 && sortedIds[0] === 'ing_harina_trigo' && sortedIds[1] === 'ing_leche_fresca') {
    name = 'Leche Frita Tradicional';
    lore = 'Masa dulce cremosa de harina y leche cortada en porciones y dorada en sartén.';
  } else {
    const technique = selectRealWorldTechnique(ordered);
    const remaining = technique.absorbedIngredientId
      ? ordered.filter((ing) => ing.id !== technique.absorbedIngredientId)
      : ordered;

    const pMain = CULINARY_PROFILES[remaining[0]?.id ?? ordered[0].id];
    const pSecond = remaining[1] ? CULINARY_PROFILES[remaining[1].id] : undefined;

    name = pSecond
      ? `${technique.titlePrefix} de ${pMain.noun} con ${pSecond.complement}`
      : `${technique.titlePrefix} de ${pMain.noun}`;

    const step0 =
      CULINARY_PROFILES[ordered[0].id]?.prepStep ?? INGREDIENT_NAMES[ordered[0].id] ?? ordered[0].name;
    const step1 =
      CULINARY_PROFILES[ordered[1].id]?.prepStep ?? INGREDIENT_NAMES[ordered[1].id] ?? ordered[1].name;

    lore = `${technique.methodIntro}: combina ${step0} con ${step1}.`;
  }

  const staticFallback = getPartialDishIcon(ordered);
  const isSopasDeAjoPair =
    sortedIds.length === 2 && sortedIds[0] === 'ing_ajo_silvestre' && sortedIds[1] === 'ing_pan_rustico';
  const icon =
    (ordered.length === 1 && ordered[0].category !== 'frutas') || isSopasDeAjoPair
      ? staticFallback
      : buildModularDishSrc(ordered, staticFallback, name, lore);

  return {
    id: `rec_${canonicalKey}`,
    name,
    icon,
    rarity: computedBuff.rarity,
    buffBadge: computedBuff.buffBadge,
    buffDescription: computedBuff.buffDescription,
    lore,
    requiredCategories: ordered.map((i) => i.category),
    specificIngredientIds: sortedIds,
    shelfItemId: `food_${canonicalKey}`,
  };
}

