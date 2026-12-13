export interface ExtraSignatureMeta {
  name: string;
  icon?: string;
  rarity: 'R' | 'SR' | 'SSR' | 'UR';
  lore: string;
}

type Triple = [string, string, string];

function addEntries(
  target: Record<string, ExtraSignatureMeta>,
  entries: Array<[Triple, ExtraSignatureMeta]>
): void {
  for (const [ids, meta] of entries) {
    const key = [...ids].sort().join('__');
    target[key] = meta;
  }
}

export const EXTRA_REAL_WORLD_SIGNATURES: Record<string, ExtraSignatureMeta> = {};

addEntries(EXTRA_REAL_WORLD_SIGNATURES, [
  // ─── ESPAÑA: TAPAS, PATATAS, HUEVOS Y SETAS ───────────────────────────────
  [
    ['ing_carne_ahumada', 'ing_especias_dragon', 'ing_patata_montana'],
    {
      name: 'Patatas Revolconas con Torreznos',
      rarity: 'SR',
      lore: 'Clásico abulense de patata machacada con pimentón tostado y trozos crujientes de carne curada.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_hortalizas_huerto', 'ing_patata_montana'],
    {
      name: 'Patatas a la Riojana Tradicionales',
      rarity: 'SR',
      lore: 'Guiso riojano de patatas chascadas a fuego lento con sofrito de huerta y carne curada.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_patata_montana', 'ing_sal_glacial'],
    {
      name: 'Patatas a lo Pobre al Ajillo',
      rarity: 'R',
      lore: 'Láminas de patata pochadas despacio con ajo dorado y un punto limpio de sal marina.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_hortalizas_huerto', 'ing_patata_montana'],
    {
      name: 'Patatas a lo Pobre de Huerta',
      rarity: 'R',
      lore: 'Receta andaluza tradicional de patatas tiernas confitadas con hortalizas frescas y ajo.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_huevos_corral', 'ing_patata_montana'],
    {
      name: 'Patatas a la Importancia',
      rarity: 'SR',
      lore: 'Rodajas de patata rebozadas en harina y huevo, fritas y terminadas en cazuela con caldo suave.',
    },
  ],
  [
    ['ing_especias_dragon', 'ing_patata_montana', 'ing_sal_glacial'],
    {
      name: 'Patatas Bravas Tradicionales',
      rarity: 'R',
      lore: 'Tapa madrileña clásica: dados de patata fritos en aceite caliente con salsa brava de pimentón y guindilla.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_huevos_corral', 'ing_patata_montana'],
    {
      name: 'Patatas con Alioli Casero',
      rarity: 'R',
      lore: 'Patatas doradas al estilo de taberna acompañadas de emulsión suave de ajo y huevo.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_hierbas_bosque', 'ing_patata_montana'],
    {
      name: 'Patatas Panaderas al Romero',
      rarity: 'R',
      lore: 'Rodajas de patata asadas al horno hasta dorar los bordes con ajo confitado y hierbas del monte.',
    },
  ],
  [
    ['ing_hortalizas_huerto', 'ing_huevos_corral', 'ing_patata_montana'],
    {
      name: 'Tortilla Paisana de Huerta',
      rarity: 'SR',
      lore: 'Tortilla española jugosa enriquecida con sofrito de verduras frescas y patata pochada.',
    },
  ],
  [
    ['ing_huevos_corral', 'ing_patata_montana', 'ing_setas_cueva'],
    {
      name: 'Tortilla Española de Setas',
      rarity: 'SR',
      lore: 'Patata confitada y setas salteadas cuajadas en sartén con huevo batido al punto jugoso.',
    },
  ],
  [
    ['ing_huevos_corral', 'ing_patata_montana', 'ing_queso_cabra'],
    {
      name: 'Tortilla de Patatas Rellena de Queso',
      rarity: 'SR',
      lore: 'Tortilla española clásica con corazón fundente de queso curado derretido al cuajar.',
    },
  ],
  [
    ['ing_huevos_corral', 'ing_patata_montana', 'ing_trucha_arroyo'],
    {
      name: 'Tortilla Jugosa de Trucha y Patata',
      rarity: 'SR',
      lore: 'Inspirada en las tortillas marineras del norte: huevo cuajado con patata y lascas de trucha.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_hortalizas_huerto', 'ing_huevos_corral'],
    {
      name: 'Huevos a la Flamenca Andaluces',
      rarity: 'SR',
      lore: 'Cazuela sevillana horneada con sofrito de verduras, carne curada y huevos cuajados encima.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_huevos_corral', 'ing_setas_cueva'],
    {
      name: 'Revuelto de Setas al Ajillo',
      rarity: 'SR',
      lore: 'Tapa clásica de mesón: setas doradas con láminas de ajo mezcladas con huevo cremoso fuera del fuego.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_huevos_corral', 'ing_setas_cueva'],
    {
      name: 'Revuelto de Setas y Carne Curada',
      rarity: 'SR',
      lore: 'Salteado rápido de setas de temporada y tiras de carne curada ligado con huevo jugoso.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_hierbas_bosque', 'ing_setas_cueva'],
    {
      name: 'Setas al Ajillo con Hierbas',
      rarity: 'R',
      lore: 'Setas frescas pasadas por plancha fuerte con ajo picado y romero aromático.',
    },
  ],
  [
    ['ing_especias_dragon', 'ing_pimienta_negra', 'ing_setas_cueva'],
    {
      name: 'Setas a la Plancha Picantes',
      rarity: 'R',
      lore: 'Sartenada rápida de setas tostadas con golpe vivo de pimentón y pimienta negra.',
    },
  ],
  [
    ['ing_hortalizas_huerto', 'ing_huevos_corral', 'ing_pan_rustico'],
    {
      name: 'Pisto Manchego con Huevo y Pan',
      rarity: 'R',
      lore: 'Sofrito lento de tomate y verduras de huerta coronado con huevo frito y pan para mojar.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_hortalizas_huerto', 'ing_sal_glacial'],
    {
      name: 'Pisto Manchego Tradicional',
      rarity: 'R',
      lore: 'Receta tradicional manchega de verduras pochadas lentamente hasta concentrar todo su dulzor.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_carne_ahumada', 'ing_pan_rustico'],
    {
      name: 'Migas del Pastor con Carne Curada',
      rarity: 'SR',
      lore: 'Pan rústico desmigado tostado lentamente con ajo dorado y tropezones de carne curada.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_especias_dragon', 'ing_pan_rustico'],
    {
      name: 'Migas Extremeñas al Pimentón',
      rarity: 'SR',
      lore: 'Migas tradicionales tostadas en sartén con pimentón rojo y tiras crujientes de carne curada.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_pan_rustico', 'ing_queso_cabra'],
    {
      name: 'Tosta Gratinada de Ajo y Queso',
      rarity: 'R',
      lore: 'Rebanada de pan rústico frotada con ajo tostado y cubierta de queso fundido al horno.',
    },
  ],
  [
    ['ing_hortalizas_huerto', 'ing_pan_rustico', 'ing_sal_glacial'],
    {
      name: 'Pa amb Tomàquet Catalán',
      rarity: 'R',
      lore: 'Pan rústico ligeramente tostado con tomate de huerta restregado y escamas de sal marina.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_pan_rustico', 'ing_sal_glacial'],
    {
      name: 'Tosta de Carne Curada y Sal Marina',
      rarity: 'R',
      lore: 'Bocado clásico de taberna española con lonchas finas de carne curada sobre pan crujiente.',
    },
  ],
  [
    ['ing_pan_rustico', 'ing_patata_montana', 'ing_queso_cabra'],
    {
      name: 'Montadito Gratinado de Patata y Queso',
      rarity: 'R',
      lore: 'Pan crujiente abierto con cama de patata asada y queso curado fundido por encima.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_pan_rustico', 'ing_pimienta_negra'],
    {
      name: 'Pepito de Ternera a la Pimienta',
      rarity: 'SR',
      lore: 'Clásico bocadillo español de filete tierno de ternera marcado a la plancha en pan crujiente.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_hortalizas_huerto', 'ing_pan_rustico'],
    {
      name: 'Montadito Serranito de Ternera',
      rarity: 'SR',
      lore: 'Bocadillo andaluz caliente de ternera a la plancha con verduras asadas en pan rústico.',
    },
  ],

  // ─── ESPAÑA: CROQUETAS Y EMPANADAS ────────────────────────────────────────
  [
    ['ing_carne_ahumada', 'ing_harina_trigo', 'ing_leche_fresca'],
    {
      name: 'Croquetas Caseras de Jamón Curado',
      rarity: 'SR',
      lore: 'Bechamel cremosa ligada con taquitos finos de carne curada, rebozada y frita hasta dorar.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_leche_fresca', 'ing_setas_cueva'],
    {
      name: 'Croquetas Cremosas de Setas',
      rarity: 'SR',
      lore: 'Croquetas artesanas de bechamel suave con sofrito picado de setas y rebozado crujiente.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_leche_fresca', 'ing_queso_cabra'],
    {
      name: 'Croquetas Fundentes de Queso Curado',
      rarity: 'R',
      lore: 'Masa cremosa de leche y queso curado frita en aceite bien caliente hasta quedar dorada.',
    },
  ],
  [
    ['ing_cangrejo_cueva', 'ing_harina_trigo', 'ing_leche_fresca'],
    {
      name: 'Croquetas Marineras de Cangrejo',
      rarity: 'SSR',
      lore: 'Tapa marinera de bechamel fina perfumada con carne dulce de cangrejo desmigado.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_leche_fresca', 'ing_trucha_arroyo'],
    {
      name: 'Croquetas Caseras de Trucha',
      rarity: 'SR',
      lore: 'Bechamel sedosa enriquecida con lascas limpias de trucha fresca y fritura dorada.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_harina_trigo', 'ing_hortalizas_huerto'],
    {
      name: 'Empanada Gallega de Ternera',
      rarity: 'SR',
      lore: 'Masa fina horneada rellena de zarangollo de verduras y ternera guisada a fuego lento.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_hortalizas_huerto', 'ing_trucha_arroyo'],
    {
      name: 'Empanada Gallega de Trucha y Verduras',
      rarity: 'SR',
      lore: 'Clásico gallego horneado con masa crujiente rellena de sofrito de huerta y lomos de trucha.',
    },
  ],
  [
    ['ing_cangrejo_cueva', 'ing_harina_trigo', 'ing_hortalizas_huerto'],
    {
      name: 'Empanada Marinera de Cangrejo',
      rarity: 'SSR',
      lore: 'Empanada dorada de masa fina rellena de pisto de huerta y carne jugosa de cangrejo.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_masa_madre', 'ing_sal_glacial'],
    {
      name: 'Bollo Preñao Asturiano',
      rarity: 'SR',
      lore: 'Pan artesano de masa fermentada horneado con un relleno jugoso de carne curada en su interior.',
    },
  ],

  // ─── ESPAÑA: ARROCES Y PAELLAS ────────────────────────────────────────────
  [
    ['ing_arroz_grano', 'ing_especias_dragon', 'ing_pollo_calidad'],
    {
      name: 'Arroz con Pollo al Pimentón',
      rarity: 'SR',
      lore: 'Arroz cocinado en cazuela con pollo de corral dorado y fondo aromático de pimentón.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_pollo_calidad', 'ing_setas_cueva'],
    {
      name: 'Arroz Meloso de Pollo y Setas',
      rarity: 'SR',
      lore: 'Receta española de arroz meloso guisado en caldo corto con pollo y setas de temporada.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_carne_ahumada', 'ing_patata_montana'],
    {
      name: 'Arroz al Horno Castellano',
      rarity: 'SR',
      lore: 'Arroz tradicional terminado al horno en cazuela de barro con patata dorada y carne curada.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_carne_ahumada', 'ing_huevos_corral'],
    {
      name: 'Arroz con Costra Tradicional',
      rarity: 'SR',
      lore: 'Plato levantino de arroz con carne curada cubierto de huevo batido y gratinado al horno.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_hortalizas_huerto', 'ing_huevos_corral'],
    {
      name: 'Arroz a la Cubana con Huevo',
      rarity: 'R',
      lore: 'Clásico casero español de arroz blanco suelto acompañado de salsa de tomate y huevo frito.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_ajo_silvestre', 'ing_trucha_arroyo'],
    {
      name: 'Arroz a Banda de Trucha al Ajillo',
      rarity: 'SR',
      lore: 'Arroz marinero cocido en caldo intenso de pescado con sofrito dorado de ajo y trucha.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_ajo_silvestre', 'ing_cangrejo_cueva'],
    {
      name: 'Arroz del Senyoret de Cangrejo',
      rarity: 'SSR',
      lore: 'Paella levantina de grano fino con todo el marisco limpio, ajo sofrito y fumet de cangrejo.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_cangrejo_cueva', 'ing_hortalizas_huerto'],
    {
      name: 'Arroz Caldoso de Cangrejo y Verduras',
      rarity: 'SSR',
      lore: 'Cazuela marinera caliente de arroz caldoso ligado con sofrito de huerta y carne de cangrejo.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_cangrejo_cueva', 'ing_pollo_calidad'],
    {
      name: 'Paella Mixta de Pollo y Cangrejo',
      rarity: 'SSR',
      lore: 'Paella española que reúne pollo dorado de corral y cangrejo fresco en un mismo socarrat.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_carne_roja', 'ing_hortalizas_huerto'],
    {
      name: 'Arroz de Montaña con Ternera y Verduras',
      rarity: 'SR',
      lore: 'Arroz seco tradicional cocido en caldo oscuro de ternera asada y hortalizas de huerta.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_hortalizas_huerto', 'ing_setas_cueva'],
    {
      name: 'Paella de Huerta y Setas',
      rarity: 'SR',
      lore: 'Paella vegetal de grano suelto con sofrito lento de verduras de temporada y setas doradas.',
    },
  ],

  // ─── ESPAÑA: CARNES, PESCADOS Y GUISOS DE CUCHARA ─────────────────────────
  [
    ['ing_ajo_silvestre', 'ing_hierbas_bosque', 'ing_pollo_calidad'],
    {
      name: 'Pollo al Ajillo Tradicional',
      rarity: 'R',
      lore: 'Trozos de pollo de corral dorados en sartén con abundante ajo tostado y hierbas aromáticas.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_huevos_corral', 'ing_pollo_calidad'],
    {
      name: 'Pollo en Pepitoria Clásico',
      rarity: 'SR',
      lore: 'Receta madrileña tradicional de pollo guisado en salsa ligada con yema de huevo y ajo.',
    },
  ],
  [
    ['ing_especias_dragon', 'ing_hortalizas_huerto', 'ing_pollo_calidad'],
    {
      name: 'Pollo al Chilindrón Aragonés',
      rarity: 'SR',
      lore: 'Guiso aragonés de pollo tierno estofado sobre fritada de tomate, pimiento y pimentón.',
    },
  ],
  [
    ['ing_hierbas_bosque', 'ing_limon_dorado', 'ing_pollo_calidad'],
    {
      name: 'Pollo Asado al Limón y Romero',
      rarity: 'R',
      lore: 'Pollo dorado al horno rociado con zumo fresco de limón y hierbas aromáticas.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_carne_roja', 'ing_queso_cabra'],
    {
      name: 'Cachopo Asturiano de Ternera y Queso',
      rarity: 'SSR',
      lore: 'Dos filetes grandes de ternera rellenos de carne curada y queso fundente, fritos hasta quedar crujientes.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_harina_trigo', 'ing_queso_cabra'],
    {
      name: 'Flamenquín Cordobés Crujiente',
      rarity: 'SR',
      lore: 'Rollito cordobés de carne curada y queso envuelto en rebozado dorado y frito al punto.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_hortalizas_huerto', 'ing_patata_montana'],
    {
      name: 'Estofado de Ternera a la Jardinera',
      rarity: 'SR',
      lore: 'Guiso casero de ternera cocida despacio con verduras de huerta y patatas en salsa trabada.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_patata_montana', 'ing_setas_cueva'],
    {
      name: 'Ternera Guisada con Patatas y Setas',
      rarity: 'SR',
      lore: 'Cazuela tradicional de carne tierna estofada en su jugo junto a patatas y setas.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_carne_roja', 'ing_patata_montana'],
    {
      name: 'Olla Podrida Castellana',
      rarity: 'SSR',
      lore: 'Puchero contundente de ternera, carne curada y patatas cocidas lentamente en caldo sustancioso.',
    },
  ],
  [
    ['ing_especias_dragon', 'ing_lomo_jabali', 'ing_patata_montana'],
    {
      name: 'Caldereta Extremeña de Jabalí',
      rarity: 'SSR',
      lore: 'Receta tradicional de caza estofada en caldero con pimentón tostado y patatas de guarnición.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_lomo_jabali', 'ing_setas_cueva'],
    {
      name: 'Jabalí a la Cazadora con Setas',
      rarity: 'SSR',
      lore: 'Medallones de jabalí guisados lentamente con ajo dorado y setas silvestres en salsa reducida.',
    },
  ],
  [
    ['ing_hortalizas_huerto', 'ing_patata_montana', 'ing_sal_glacial'],
    {
      name: 'Caldo Gallego de Huerta y Patatas',
      rarity: 'R',
      lore: 'Olla tradicional gallega de verduras frescas y cachelos de patata cocidos en caldo reconfortante.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_hierbas_bosque', 'ing_trucha_arroyo'],
    {
      name: 'Trucha al Ajillo con Hierbas',
      rarity: 'R',
      lore: 'Trucha abierta a la sartén con refrito chispeante de láminas de ajo dorado y hierbas.',
    },
  ],
  [
    ['ing_limon_dorado', 'ing_mantequilla_salada', 'ing_trucha_arroyo'],
    {
      name: 'Trucha a la Mantequilla y Limón',
      rarity: 'SR',
      lore: 'Lomos de trucha dorados en sartén con mantequilla salada y zumo fresco de limón.',
    },
  ],
  [
    ['ing_cangrejo_cueva', 'ing_hortalizas_huerto', 'ing_limon_dorado'],
    {
      name: 'Salpicón Fresco de Cangrejo',
      rarity: 'SSR',
      lore: 'Ensalada marinera española de carne de cangrejo con pimiento, hortalizas picadas y aliño cítrico.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_cangrejo_cueva', 'ing_pan_rustico'],
    {
      name: 'Txangurro a la Donostiarra',
      rarity: 'SSR',
      lore: 'Receta vasca de cangrejo desmigado guisado con sofrito de ajo y gratinado bajo pan rallado.',
    },
  ],
  [
    ['ing_especias_dragon', 'ing_patata_montana', 'ing_trucha_arroyo'],
    {
      name: 'Marmitako Marinero de Trucha',
      rarity: 'SR',
      lore: 'Guiso cántabro y vasco de patatas chascadas en caldo rojo de pimentón con dados de trucha.',
    },
  ],
  [
    ['ing_cangrejo_cueva', 'ing_especias_dragon', 'ing_trucha_arroyo'],
    {
      name: 'Zarzuela de Trucha y Cangrejo',
      rarity: 'SSR',
      lore: 'Cazuela marinera catalana de pescados y cangrejo guisados en picada intensa de pimentón.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_limon_dorado', 'ing_salmon_helado'],
    {
      name: 'Salmón a la Plancha al Ajillo y Limón',
      rarity: 'SSR',
      lore: 'Suprema de salmón marcada con piel crujiente y terminada con refrito de ajo y limón.',
    },
  ],

  // ─── ESPAÑA: POSTRES TRADICIONALES ────────────────────────────────────────
  [
    ['ing_canela', 'ing_leche_fresca', 'ing_pan_rustico'],
    {
      name: 'Torrijas Tradicionales de Leche y Canela',
      rarity: 'SR',
      lore: 'Rebanadas de pan asentado empapadas en leche infusionada con canela, doradas y espolvoreadas.',
    },
  ],
  [
    ['ing_azucar', 'ing_huevos_corral', 'ing_pan_rustico'],
    {
      name: 'Torrijas Doradas de Huevo y Azúcar',
      rarity: 'SR',
      lore: 'Pan rústico pasado por huevo batido y frito hasta quedar tierno por dentro y caramelizado.',
    },
  ],
  [
    ['ing_canela', 'ing_huevos_corral', 'ing_pan_rustico'],
    {
      name: 'Torrijas de Taberna a la Canela',
      rarity: 'SR',
      lore: 'Clásico de Semana Santa española: pan rústico bañado en huevo, dorado a la sartén y aromatizado con canela.',
    },
  ],
  [
    ['ing_azucar', 'ing_limon_dorado', 'ing_pan_rustico'],
    {
      name: 'Torrijas al Almíbar de Limón',
      rarity: 'SR',
      lore: 'Torrijas esponjosas bañadas en almíbar tibio de azúcar y cáscara aromática de limón.',
    },
  ],
  [
    ['ing_canela', 'ing_harina_trigo', 'ing_leche_fresca'],
    {
      name: 'Leche Frita con Canela',
      rarity: 'SR',
      lore: 'Postre tradicional del norte de España: masa cremosa de leche y harina cortada en dados, frita y rebozada en canela.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_leche_fresca', 'ing_limon_dorado'],
    {
      name: 'Leche Frita Aromatizada al Limón',
      rarity: 'SR',
      lore: 'Porciones tiernas de crema dulce de leche infusionada con limón, pasadas por sartén hasta dorar.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_canela', 'ing_leche_fresca'],
    {
      name: 'Arroz con Leche Asturiano a la Canela',
      rarity: 'SR',
      lore: 'Postre tradicional cocido muy despacio en leche entera con rama de canela hasta quedar cremoso.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_leche_fresca', 'ing_limon_dorado'],
    {
      name: 'Arroz con Leche al Aroma de Limón',
      rarity: 'SR',
      lore: 'Arroz dulce cocinado a fuego suave en leche infusionada con piel fresca de limón.',
    },
  ],
  [
    ['ing_azucar', 'ing_huevos_corral', 'ing_leche_fresca'],
    {
      name: 'Flan de Huevo Tradicional al Caramelo',
      rarity: 'SR',
      lore: 'Postre clásico cuajado al baño maría con leche fresca, huevo batido y caramelo tostado.',
    },
  ],
  [
    ['ing_huevos_corral', 'ing_leche_fresca', 'ing_limon_dorado'],
    {
      name: 'Flan Casero de Limón',
      rarity: 'R',
      lore: 'Flan suave y aromático perfumado con ralladura fresca de limón y leche tibia.',
    },
  ],
  [
    ['ing_azucar', 'ing_canela', 'ing_limon_dorado'],
    {
      name: 'Crema Catalana al Limón y Canela',
      rarity: 'SR',
      lore: 'Crema aromatizada con canela y limón coronada con una fina costra crujiente de azúcar quemado.',
    },
  ],
  [
    ['ing_huevos_corral', 'ing_mantequilla_salada', 'ing_queso_cabra'],
    {
      name: 'Quesada Pasiega Tradicional',
      rarity: 'SR',
      lore: 'Dulce típico de Cantabria horneado con queso fresco, mantequilla y huevo hasta quedar tierno y dorado.',
    },
  ],
  [
    ['ing_azucar', 'ing_huevos_corral', 'ing_queso_cabra'],
    {
      name: 'Tarta de Queso al Horno',
      rarity: 'SSR',
      lore: 'Tarta cremosa horneada a golpe fuerte hasta dorar la superficie y mantener el centro fundente.',
    },
  ],
  [
    ['ing_azucar', 'ing_fresas_bosque', 'ing_queso_cabra'],
    {
      name: 'Tarta de Queso con Fresas Silvestres',
      rarity: 'SSR',
      lore: 'Crema suave de queso dulce cubierta con mermelada brillante de fresas frescas.',
    },
  ],
  [
    ['ing_azucar', 'ing_bayas_heladas', 'ing_queso_cabra'],
    {
      name: 'Tarta de Queso con Arándanos y Moras',
      rarity: 'SSR',
      lore: 'Tarta cremosa de queso acompañada de compota de frutos del bosque reducida con azúcar.',
    },
  ],
  [
    ['ing_azucar', 'ing_harina_trigo', 'ing_limon_dorado'],
    {
      name: 'Bizcocho Esponjoso de Limón',
      rarity: 'R',
      lore: 'Bizcocho casero horneado con ralladura fresca de limón y costra ligeramente azucarada.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_huevos_corral', 'ing_limon_dorado'],
    {
      name: 'Magdalenas Caseras al Limón',
      rarity: 'R',
      lore: 'Bollitos esponjosos de masa batida horneados con copete dorado y aroma cítrico.',
    },
  ],
  [
    ['ing_azucar', 'ing_canela', 'ing_harina_trigo'],
    {
      name: 'Rosquillas Caseras de Canela',
      rarity: 'R',
      lore: 'Masa tierna frita en rosquillas doradas y rebozadas en caliente con azúcar y canela.',
    },
  ],
  [
    ['ing_canela', 'ing_harina_trigo', 'ing_huevos_corral'],
    {
      name: 'Buñuelos de Viento a la Canela',
      rarity: 'SR',
      lore: 'Bocados aireados de masa choux fritos hasta hincharse y perfumados con canela dulce.',
    },
  ],
  [
    ['ing_azucar', 'ing_harina_trigo', 'ing_manzana_roja'],
    {
      name: 'Buñuelos Crujientes de Manzana',
      rarity: 'SR',
      lore: 'Rodajas de manzana pasadas por masa ligera, fritas hasta dorar y cubiertas de azúcar.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_huevos_corral', 'ing_leche_fresca'],
    {
      name: 'Filloas Gallegas Tradicionales',
      rarity: 'R',
      lore: 'Finísimas láminas dulces de leche, harina y huevo cocinadas en sartén caliente.',
    },
  ],
  [
    ['ing_azucar', 'ing_canela', 'ing_manzana_roja'],
    {
      name: 'Manzanas Asadas a la Canela',
      rarity: 'R',
      lore: 'Manzanas enteras horneadas lentamente con azúcar caramelizada y rama de canela.',
    },
  ],
  [
    ['ing_azucar', 'ing_canela', 'ing_queso_cabra'],
    {
      name: 'Cuajada Dulce con Azúcar y Canela',
      rarity: 'R',
      lore: 'Postre lácteo tradicional del norte servido frío con azúcar y espolvoreado de canela.',
    },
  ],

  // ─── CLÁSICOS DEL MUNDO REAL ──────────────────────────────────────────────
  [
    ['ing_ajo_silvestre', 'ing_especias_dragon', 'ing_harina_trigo'],
    {
      name: 'Pasta Aglio, Olio e Peperoncino',
      rarity: 'R',
      lore: 'Clásico italiano de pasta salteada con láminas doradas de ajo y guindilla picante.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_mantequilla_salada', 'ing_queso_cabra'],
    {
      name: 'Pasta Alfredo a la Mantequilla y Queso',
      rarity: 'SR',
      lore: 'Pasta italiana emulsionada con mantequilla salada y abundante queso curado rallado.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_harina_trigo', 'ing_hortalizas_huerto'],
    {
      name: 'Pasta a la Boloñesa Tradicional',
      rarity: 'SR',
      lore: 'Ragú italiano de ternera cocido lentamente con hortalizas de huerta sobre pasta al dente.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_queso_cabra', 'ing_setas_cueva'],
    {
      name: 'Pasta Cremosa con Setas y Queso',
      rarity: 'SR',
      lore: 'Pasta fresca salteada con setas doradas y ligada al calor con queso curado.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_huevos_corral', 'ing_setas_cueva'],
    {
      name: 'Quiche Campestre de Setas',
      rarity: 'SR',
      lore: 'Tarta salada francesa rellena de setas salteadas y crema de huevo horneada hasta dorar.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_harina_trigo', 'ing_queso_cabra'],
    {
      name: 'Quiche Lorraine de Carne Curada y Queso',
      rarity: 'SR',
      lore: 'Especialidad de Lorena horneada con masa quebrada, carne curada dorada y queso fundido.',
    },
  ],
  [
    ['ing_carne_ahumada', 'ing_huevos_corral', 'ing_queso_cabra'],
    {
      name: 'Revuelto Gratinado de Queso y Carne Curada',
      rarity: 'SR',
      lore: 'Huevos camperos cremosos cocinados con queso fundente y tiras de carne curada.',
    },
  ],
  [
    ['ing_masa_madre', 'ing_queso_cabra', 'ing_sal_glacial'],
    {
      name: 'Pizza Quattro Formaggi Artesana',
      rarity: 'SR',
      lore: 'Masa madre horneada a piedra viva con abundante queso madurado burbujeante y escamas de sal.',
    },
  ],
  [
    ['ing_hortalizas_huerto', 'ing_masa_madre', 'ing_queso_cabra'],
    {
      name: 'Pizza Capricciosa de Huerta',
      rarity: 'SR',
      lore: 'Pizza italiana de masa fermentada con tomate, hortalizas asadas y queso fundido.',
    },
  ],
  [
    ['ing_ajo_silvestre', 'ing_masa_madre', 'ing_salmon_helado'],
    {
      name: 'Pizza Marinera de Salmón al Ajillo',
      rarity: 'SSR',
      lore: 'Base fina de masa madre horneada con láminas de salmón fresco y ajo dorado.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_mantequilla_salada', 'ing_queso_cabra'],
    {
      name: 'Risotto alla Parmigiana Clásico',
      rarity: 'SR',
      lore: 'Arroz italiano mantecado lentamente con mantequilla fría y queso curado rallado.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_cangrejo_cueva', 'ing_mantequilla_salada'],
    {
      name: 'Risotto Marinero de Cangrejo',
      rarity: 'SSR',
      lore: 'Risotto cremoso cocinado con caldo de marisco y rematado con carne de cangrejo y mantequilla.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_huevos_corral', 'ing_pollo_calidad'],
    {
      name: 'Oyakodon Japonés de Pollo y Huevo',
      rarity: 'SR',
      lore: 'Bol japonés tradicional de arroz blanco coronado con pollo jugoso y huevo semicujado.',
    },
  ],
  [
    ['ing_arroz_grano', 'ing_hierbas_bosque', 'ing_salmon_helado'],
    {
      name: 'Onigiri de Salmón a la Plancha',
      rarity: 'SR',
      lore: 'Triángulos japoneses de arroz prensado rellenos de salmón asado y hierbas aromáticas.',
    },
  ],
  [
    ['ing_carne_roja', 'ing_especias_dragon', 'ing_harina_trigo'],
    {
      name: 'Tacos Callejeros de Ternera Picante',
      rarity: 'SR',
      lore: 'Tortillas calientes de trigo rellenas de carne picada salteada con especias y guindilla.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_pollo_calidad', 'ing_queso_cabra'],
    {
      name: 'Arepas Reina Pepiada de Pollo y Queso',
      rarity: 'SR',
      lore: 'Tortas doradas a la plancha rellenas de pollo desmechado jugoso y queso fundido.',
    },
  ],
  [
    ['ing_azucar', 'ing_bayas_heladas', 'ing_leche_fresca'],
    {
      name: 'Panna Cotta de Frutos del Bosque',
      rarity: 'SR',
      lore: 'Postre italiano de nata cocida ligeramente azucarada y coronada con coulis de bayas.',
    },
  ],
  [
    ['ing_bayas_heladas', 'ing_harina_trigo', 'ing_leche_fresca'],
    {
      name: 'Tortitas con Arándanos y Moras',
      rarity: 'SR',
      lore: 'Pancakes esponjosos recién hechos servidos con bayas silvestres frescas.',
    },
  ],
  [
    ['ing_azucar', 'ing_fresas_bosque', 'ing_harina_trigo'],
    {
      name: 'Tarta Francesa de Fresas Glaseadas',
      rarity: 'SR',
      lore: 'Tartaleta crujiente horneada cubierta con fresas silvestres frescas glaseadas en azúcar.',
    },
  ],
  [
    ['ing_azucar', 'ing_mantequilla_salada', 'ing_manzana_roja'],
    {
      name: 'Tarta Tatin de Manzana Caramelizada',
      rarity: 'SSR',
      lore: 'Clásico francés de manzanas caramelizadas lentamente en mantequilla y azúcar tostado.',
    },
  ],
  [
    ['ing_azucar', 'ing_harina_trigo', 'ing_mantequilla_salada'],
    {
      name: 'Scones Ingleses de Mantequilla',
      rarity: 'SR',
      lore: 'Bollitos británicos tiernos y hojaldrados horneados con mantequilla salada fría y azúcar.',
    },
  ],
  [
    ['ing_fresas_bosque', 'ing_limon_dorado', 'ing_manzana_roja'],
    {
      name: 'Macedonia Fresca de Huerta al Limón',
      rarity: 'SR',
      lore: 'Fruta fresca troceada al momento y macerada en jugo aromático de limón.',
    },
  ],
  [
    ['ing_azucar', 'ing_fresas_bosque', 'ing_limon_dorado'],
    {
      name: 'Fresas Maceradas al Limón y Azúcar',
      rarity: 'SR',
      lore: 'Postre fresco de fresas partidas maceradas con azúcar y ralladura de limón.',
    },
  ],
  [
    ['ing_canela', 'ing_fresas_bosque', 'ing_manzana_roja'],
    {
      name: 'Compota de Manzana y Fresas a la Canela',
      rarity: 'SR',
      lore: 'Frutas de temporada cocidas despacio en su propio jugo dulce perfumado con canela.',
    },
  ],
  [
    ['ing_harina_trigo', 'ing_limon_dorado', 'ing_mantequilla_salada'],
    {
      name: 'Crepes Suzette al Limón',
      rarity: 'SR',
      lore: 'Crepes francesas flambeadas en salsa tibia de mantequilla caramelizada y cítricos.',
    },
  ],
]);
