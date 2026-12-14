import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { safeStorage } from '../utils/storage';
import { CheckCircle2, Sparkles, BookOpen, ChevronLeft } from 'lucide-react';
import { AutoRepeatModal } from './AutoRepeatModal';
import { QuestLibraryView } from './QuestLibraryView';
import { TrainingBastionHub } from './TrainingBastionHub';
import { PerseoQuestCatalogView } from './PerseoQuestCatalogView';
import { PERSEO_QUEST_TOME_ID } from '../data/perseoStoryData';

interface QuestMission {
  id: string;
  title: string;
  iconType: 'boss' | 'swords' | 'skull';
  difficulty: 'Facil' | 'Normal' | 'Dificil' | 'Extremo' | 'Pesadilla';
  description: string;
  portrait: string;
  portraitClass?: string;
  stageId: string;
  isStory?: boolean;
}

export const QuestView: React.FC = () => {
  const { activeQuestTome, setActiveQuestTome } = useGame();

  if (!activeQuestTome) {
    return (
      <QuestLibraryView
        onSelectTome={(tomeId) => {
          setActiveQuestTome(tomeId);
        }}
      />
    );
  }

  if (activeQuestTome === 'training_bastion') {
    return <TrainingTomeContent onBackToLibrary={() => setActiveQuestTome(null)} />;
  }

  if (activeQuestTome === PERSEO_QUEST_TOME_ID) {
    return <PerseoQuestCatalogView onBackToLibrary={() => setActiveQuestTome(null)} />;
  }

  return <QuestTomeContent onBackToLibrary={() => setActiveQuestTome(null)} />;
};

const TrainingTomeContent: React.FC<{ onBackToLibrary: () => void }> = ({ onBackToLibrary }) => (
  <div className="relative w-full h-full min-h-0">
    <TrainingBastionHub onBackToLibrary={onBackToLibrary} standalone />
  </div>
);

const QuestTomeContent: React.FC<{ onBackToLibrary: () => void }> = ({ onBackToLibrary }) => {
  const {
    questProgress,
    isMissionCompleted,
    activeQuestTome,
    activeQuestChapter,
    setActiveQuestChapter,
    setPendingMissionLaunch,
    setSelectedCombatMissionId,
    navigateTo,
    addGold,
    addCrystals,
    addShelfItem,
  } = useGame();

  const isTome2 = activeQuestTome === 'tome_2_boletaria';

  const isChapter2Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('m4_puertas_selladas') ||
    questProgress.chapter >= 2;

  const isChapter3Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('m7_epilogo_aldea') ||
    questProgress.completedMissions.includes('m6_puerta_laberinto') ||
    questProgress.chapter >= 3;

  const isChapter4Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('m10e_taberna_duergar') ||
    questProgress.chapter >= 4;

  const isChapter5Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('m16_audiencia_baron') ||
    questProgress.chapter >= 5;

  const isChapter6Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('m21_coliseo_suenos') ||
    questProgress.chapter >= 6;

  const isT2Chapter2Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('t2_c1_m5_carreta_cid') ||
    questProgress.completedMissions.includes('t2_c1_m4_arana_acorazada') ||
    questProgress.completedMissions.includes('t2_c2_m1_ten_piedad');

  const isT2Chapter3Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('t2_c2_m1_ten_piedad') ||
    questProgress.completedMissions.some((id) => id.startsWith('t2_c3_'));

  const isT2Chapter4Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('t2_c3_m5_caballero_torre') ||
    questProgress.completedMissions.some((id) => id.startsWith('t2_c4_'));

  const isT2Chapter5Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('t2_c4_m4_astraea_vinland') ||
    questProgress.completedMissions.some((id) => id.startsWith('t2_c5_'));

  const isT2Chapter6Unlocked =
    questProgress.allMissionsCompleted ||
    questProgress.completedMissions.includes('t2_c5_m5_ostrava_corazon') ||
    questProgress.completedMissions.some((id) => id.startsWith('t2_c6_'));


  // Chapter 1 missions - Exclusively Icespear story & boss (no cave missions)
  const chapter1Missions: QuestMission[] = [
    {
      id: 'm1_tirano',
      title: 'Tirano de Escarcha',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'El Capitán Gabriel odia a los aventureros, pero la bestia Cryovain ha masacrado a su guardia.',
      portrait: '/assets/quest_icons/m1_tirano.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_1',
      isStory: true,
    },
    {
      id: 'm2_robo',
      title: 'Botín de Sangre',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        '¡El asalto a la mansión ha salido a la luz! Supera las 4 oleadas de la guardia urbana en el callejón y derrota al Sargento Acorazado.',
      portrait: '/assets/quest_icons/m2_robo.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_2',
      isStory: false,
    },
    {
      id: 'm3_bosque',
      title: 'Susurros de Nieve',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        '¡Caldo de Dragón huye al bosque invernal! Un viejo vagabundo revela el secreto de la antigua colonia minera de plata de Glimmerstone... ¡emboscada goblin!',
      portrait: '/assets/quest_icons/m3_bosque.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_3_bosque',
      isStory: false,
    },
    {
      id: 'm4_puertas_selladas',
      title: 'Puertas de Escarcha',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Las colosales puertas enanas de Glimmerstone están selladas bajo el hielo! Enfréntate al Devorador Quitinoso en 2 fases para obtener su Coraza y codiciada Carne de Devorador para la cocina.',
      portrait: '/assets/quest_icons/m4_puertas_selladas.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_puertas_selladas',
      isStory: false,
    },
  ];

  // Chapter 2 missions - The subterranean depths of Las Minas de Glimmerstone
  const chapter2Missions: QuestMission[] = [
    {
      id: 'm5_minas_historia',
      title: 'Minas de Glimmerstone',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'Caldo de Dragón cruza las Puertas Selladas descubriendo signos de actividad, una colonia enana aislada y un altivo emisario drow.',
      portrait: '/assets/quest_icons/m5_minas_historia.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_cuevas_historia',
      isStory: true,
    },
    {
      id: 'm3_cuevas_rojo',
      title: 'Furia Carmesí',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'Edacorn penetra en la cámara de cría de las cuevas carmesí y despierta sus alas espectrales. ¡Obtén valiosos Huevos y Larvas de Araknoide para la cocina de la taberna!',
      portrait: '/assets/quest_icons/m3_cuevas_rojo.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_cuevas_rojo',
      isStory: true,
    },
    {
      id: 'm4_cuevas_azul',
      title: 'Plaga de Escarcha',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'Pepe Loux llega a una caverna congelada y halla a un enano semicongelado mutando por un virus parásito en la roca. ¡Erradica a los 4 acechadores gélidos!',
      portrait: '/assets/quest_icons/m4_cuevas_azul.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_cuevas_azul',
      isStory: true,
    },
    {
      id: 'm5_cuevas_zancudo',
      title: 'Zancudo Espectral',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'El grupo se reúne ante la entrada prohibida al corazón de la colonia en el Underdark. Un pacto obligado con el drow y una emboscada con invocaciones os aguardan.',
      portrait: '/assets/quest_icons/m5_cuevas_zancudo.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_cuevas_zancudo',
      isStory: true,
    },
    {
      id: 'm6_puerta_laberinto',
      title: 'Laberinto de Lloth',
      iconType: 'skull',
      difficulty: 'Facil',
      description:
        '¡Penúltima Cinemática de Capítulo! Ante las monumentales puertas arácnidas, Lord Vaelas revela la oscura verdad del artefacto y desata su traición.',
      portrait: '/assets/quest_icons/m6_puerta_laberinto.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_puerta_laberinto',
      isStory: true,
    },
    {
      id: 'm7_epilogo_aldea',
      title: 'Regreso a Glimmerstone',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática Final y Epílogo del Capítulo 2! Caldo de Dragón llega a la aldea enana para anunciar la verdad y la apertura de las minas. Tras ello, en el laberinto, una misteriosa figura acecha...',
      portrait: '/assets/quest_icons/m7_epilogo_aldea.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_epilogo_aldea',
      isStory: true,
    },
  ];

  // Chapter 3 missions - The path through the snowy forest towards El Mercado Negro
  const chapter3Missions: QuestMission[] = [
    {
      id: 'm8_intro_capitulo3',
      title: 'Tambores de Guerra',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática de Apertura del Capítulo 3! Caldo de Dragón sale de las minas al bosque nevado y divisa un campamento de orcos de élite. Arlem urde una desternillante estratagema con magia de ilusión...',
      portrait: '/assets/quest_icons/m8_intro_capitulo3.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_intro_capitulo3',
      isStory: true,
    },
    {
      id: 'm9_emboscada_ferton',
      title: 'Lanzas de Oro',
      iconType: 'skull',
      difficulty: 'Facil',
      description:
        '¡Combate en el Camino Nevado! Una comitiva clandestina con armaduras de ébano y oro carga suministros por orden de un Capataz Hobgoblin: "¡Cargadlas muchachos, Ferton no espera!". ¡Sobrevive a 3 oleadas de lanceros, ballesteros y caballeros acorazados!',
      portrait: '/assets/quest_icons/m9_emboscada_ferton.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_camino_ferton',
      isStory: true,
    },
    {
      id: 'm10_hobgoblin_boss',
      title: 'Látigo del Capataz',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Duelo a Muerte contra el Capataz Hobgoblin! Tras la caída de su guardia, el furioso comandante insulta a sus soldados y se encara con Caldo de Dragón. ¡Una encarnizada boss fight en 3 fases: cuerpo a cuerpo, granadas alquímicas y su letal arma de fuego!',
      portrait: '/assets/quest_icons/m10_hobgoblin_boss.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_duelo_hobgoblin',
      isStory: true,
    },
    {
      id: 'm10b_encuentro_chispo',
      title: 'Luz del Paladín',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática de Regreso a Icespear! Al acercarse a la taberna, Caldo de Dragón se encuentra en mitad de la calle con Chispo Deez, un paladín de Marduk de Glimmerstone reclutado por el Capitán Gabriel. Tras presentarse Pepe Loux, ¡todos celebran en la taberna!',
      portrait: '/assets/quest_icons/m10b_encuentro_chispo.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_encuentro_chispo',
      isStory: true,
    },
    {
      id: 'm10c_callejon_hoggoblins',
      title: 'Susurros del Callejón',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        '¡Emboscada tras la taberna! En mitad del brindis, a Arlem le da un amarillo por el polvo de hada y sale al callejón trasero con Pepe Loux a vomitar arcoíris líquido. ¡Dos rondas contra hoggoblins encapuchados con dagas y ballestas que traen saludos de Ferton!',
      portrait: '/assets/quest_icons/m10c_callejon_hoggoblins.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_callejon_hoggoblins',
      isStory: true,
    },
    {
      id: 'm10d_mansion_baron',
      title: 'Máscara del Barón',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática del Mercado Negro! Al volver a la mesa de la taberna, el dragonborn negro Warthion guía a Caldo de Dragón por la puerta secreta hacia la antigua mazmorra subterránea y la mansión de Alistar Vandimere, Rey de Negro, quien ordena exterminar brutalmente a Ferton.',
      portrait: '/assets/quest_icons/m10d_mansion_baron.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_mansion_baron',
      isStory: true,
    },
    {
      id: 'm10e_taberna_duergar',
      title: 'Barriles de Ultrak',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Minijuego de Habilidad! Caldo de Dragón acude a la taberna duergar del Mercado Negro para trazar un plan contra Ferton. Ultrak inicia un concurso de bebida cuyo premio es Alcohol en Gas: elige 1 héroe (cuanta más Suerte tenga, más fácil será) y supera las ruedas durante 20 segundos.',
      portrait: '/assets/quest_icons/m10e_taberna_duergar.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_taberna_duergar',
      isStory: true,
    },
  ];

  // Chapter 4 missions - Mansión Ferton
  const chapter4Missions: QuestMission[] = [
    {
      id: 'm11_llegada_mansion_ferton',
      title: 'Sombras de Ferton',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática de Apertura del Capítulo IV! Caldo de Dragón llega a la mansión de Ferton y la ve repleta de guardias hoggoblin y de la Guardia Áurea. ¡Arlem idea la ilusión de un elemental de fuego para distraerlos y poder entrar!',
      portrait: '/assets/quest_icons/m11_llegada_mansion_ferton.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_llegada_mansion_ferton',
      isStory: true,
    },
    {
      id: 'm12_recibidor_mansion_ferton',
      title: 'Recibidor Maldito',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'Al acercarse a la puerta pensando que todos salieron tras el elemental, unos bugbears con traje negro de criados y detalles dorados aguardan en el recibidor armados con bandejas de plata y vajilla arrojadiza.',
      portrait: '/assets/quest_icons/m12_recibidor_mansion_ferton.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_recibidor_mansion_ferton',
      isStory: true,
    },
    {
      id: 'm13_escaleras_durnik',
      title: 'Escaleras de Sangre',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'Al subir las escaleras hacia la planta intermedia, el grupo se topa con Durnik, el guardaespaldas enano de Ferton. ¡Derrótalo en un combate de jefe y déjalo noqueado y atado!',
      portrait: '/assets/quest_icons/m13_escaleras_durnik.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_escaleras_durnik',
      isStory: true,
    },
    {
      id: 'm14_planta_intermedia_ferton',
      title: 'Botellas y Llamas',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'La ilusión del elemental se acaba y la Guardia Áurea y los hoggoblins en túnicas de Ferton irrumpen en tromba en la planta intermedia. Caldo de Dragón se tapa con telas y destapa el alcohol en gas: ¡barre 4 oleadas de enemigos completamente borrachos y debilitados!',
      portrait: '/assets/quest_icons/m14_planta_intermedia_ferton.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_planta_intermedia_ferton',
      isStory: true,
    },
    {
      id: 'm15_despacho_ferton',
      title: 'Cenizas de Ferton',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática Final del Capítulo IV! Un hoggoblin moribundo desata a Durnik, pero Pepe Loux le clava su propio martillo en el ojo. En el despacho, Ferton suplica hecho un ovillo hasta que la bola de fuego de Magordito incendia el alcohol en gas y reduce la mansión a cenizas.',
      portrait: '/assets/quest_icons/m15_despacho_ferton.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_despacho_ferton',
      isStory: true,
    },
    {
      id: 'm16_audiencia_baron',
      title: 'Invitados del Barón',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática Final del Capítulo IV! Caldo de Dragón se reúne con Alistar Vandimere. El Barón los felicita sorprendido por haber quemado la mansión y erradicado el legado y seguidores de Ferton, y les concede total libertad por todo el Mercado Negro como sus invitados.',
      portrait: '/assets/quest_icons/m16_audiencia_baron.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_audiencia_baron',
      isStory: true,
    },
  ];

  // Chapter 5 missions - El Reino de los Sueños
  const chapter5Missions: QuestMission[] = [
    {
      id: 'm17_despertar_suenos',
      title: 'Despertar en Cenizas',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática de Apertura del Capítulo V! Caldo de Dragón despierta en la taberna del Mercado Negro y descubre que Chispo Deez ha desaparecido. Warthion los lleva ante el Barón, quien revela el despertar de la antigua mazmorra y un portal oculto tras los pozos de pelea.',
      portrait: '/assets/quest_icons/m17_despertar_suenos.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_despertar_suenos',
      isStory: true,
    },
    {
      id: 'm18_primera_camara_gorgon',
      title: 'Mirada de Hierro',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Primera Cámara de la Mazmorra! Al llegar ante el portón tras los pozos de pelea, la piedra brilla con un fulgor rosado y se abre ante Caldo de Dragón. Dentro aguarda un colosal Gorgon, un toro de metal capaz de embestir con cornadas perforantes y exhalar aliento de niebla petrificante.',
      portrait: '/assets/quest_icons/m18_primera_camara_gorgon.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_primera_camara_gorgon',
      isStory: true,
    },
    {
      id: 'm19_segunda_camara_aire',
      title: 'Suspiro del Viento',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Segunda Cámara de la Mazmorra! Al cruzar el sello posterior de la sala del Gorgon, un ciclón viviente bloquea el paso. Este Elemental de Aire desata tajos de vendaval, lanza ráfagas de cuchillas cortantes y puede atrapar a un héroe en una prisión de torbellino.',
      portrait: '/assets/quest_icons/m19_segunda_camara_aire.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_segunda_camara_aire',
      isStory: true,
    },
    {
      id: 'm20_tercera_camara_bulezau',
      title: 'Colmillos del Bulezau',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Tercera Cámara de la Mazmorra! Tras cruzar el portal rosado de la sala del viento, un demonio caprino de piel enfermiza resguarda el sello del portal al Reino de los Sueños. Su toque exuda humo verde amarillento con moscas y lanza bolas ardientes de esa misma magia infecta.',
      portrait: '/assets/quest_icons/m20_tercera_camara_bulezau.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_tercera_camara_bulezau',
      isStory: true,
    },
    {
      id: 'm21_coliseo_suenos',
      title: 'Ecos del Coliseo',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Cinemática en el Reino de los Sueños! Al cruzar el portal abierto tras la Tercera Cámara, Caldo de Dragón llega al imponente Coliseo de los Sueños. Allí les recibe Varianthel, alto elfo eladrin y Príncipe de los Sueños, quien revela tener a Chispo Deez como su nuevo campeón favorito. Desbloquea el evento El Coliseo de los Sueños y el Plano de los Sueños en el Mapa del Mundo.',
      portrait: '/assets/quest_icons/m21_coliseo_suenos.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_coliseo_suenos',
      isStory: true,
    },
  ];

  // Chapter 6 missions - Sangre y Hielo
  const chapter6Missions: QuestMission[] = [
    {
      id: 'm21b_casa_gabriel',
      title: 'Casa Sin Voces',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        'Caldo de Dragón regresa a Icespear con Chispo Deez, convencidos de estar listos para dar caza a Cryovain. Pero al llamar a la casa del Capitán Gabriel, nadie responde...',
      portrait: '/assets/quest_icons/m21b_casa_gabriel.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_casa_gabriel',
      isStory: true,
    },
    {
      id: 'm21c_forzar_puerta',
      title: 'Puerta de Hielo',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        'El portón de roble y hierro del Capitán Gabriel está atrancado por el hielo. Supera el minijuego de skillchecks para reventar la cerradura y entrar en la casa.',
      portrait: '/assets/quest_icons/m21c_forzar_puerta.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_forzar_puerta',
      isStory: true,
    },
    {
      id: 'm21d_verdad_gabriel',
      title: 'Máscara de Hielo',
      iconType: 'skull',
      difficulty: 'Facil',
      description:
        '¡Cinemática de revelación! En la cueva descubren al verdadero Capitán Gabriel muerto y congelado junto a sus hombres antes siquiera de reclutarlos. El impostor confiesa ser Cryovain bajo órdenes de sus «Maestros» y se transforma en el Dragón Blanco.',
      portrait: '/assets/quest_icons/m21d_verdad_gabriel.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_verdad_gabriel',
      isStory: true,
    },
    {
      id: 'm22_cryovain_final',
      title: 'Cryovain de Escarcha',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        '¡Batalla Final de Sangre y Hielo! En la caverna de la cima montañosa, el colosal dragón blanco Cryovain desata zarpazos glaciales, desciende para morder y concentra un aliento helado mortal.',
      portrait: '/assets/quest_icons/m22_cryovain_final.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_cryovain_final',
      isStory: false,
    },
  ];

  // Tomo II - Capítulo I: Barracón Abandonado
  const tome2Chapter1Missions: QuestMission[] = [
    {
      id: 't2_c1_m1_trincheras_nomuertos',
      title: 'Trincheras Malditas',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        'Adéntrate en las trincheras de tierra batida a la entrada del barracón y despeja a los primeros no muertos que vagan entre las sombras.',
      portrait: '/assets/quest_icons/t2_c1_m1_trincheras_nomuertos.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c1_m1',
      isStory: true,
    },
    {
      id: 't2_c1_m2_jauria_salas',
      title: 'Jauría Hueca',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        'Cruza las dependencias en ruinas evitando los derrumbes mientras rechazas las embestidas de perros asalvajados y soldados no muertos.',
      portrait: '/assets/quest_icons/t2_c1_m2_jauria_salas.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c1_m2',
      isStory: true,
    },
    {
      id: 't2_c1_m3_custodios_anillo',
      title: 'Armadura Viva',
      iconType: 'swords',
      difficulty: 'Facil',
      description:
        'Alcanza el pasillo de la trampilla secreta y derrota a los últimos soldados no muertos y a la Armadura Reanimada que guarda el Anillo de Ladrón.',
      portrait: '/assets/quest_icons/t2_c1_m3_custodios_anillo.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c1_m3',
      isStory: true,
    },
    {
      id: 't2_c1_m4_arana_acorazada',
      title: 'Telar de Acero',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'En la cámara hexagonal bajo el barracón aguarda una colosal Araña Acorazada. Resiste sus barridos, telarañas y su Aliento de Fuego.',
      portrait: '/assets/quest_icons/t2_c1_m4_arana_acorazada.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c1_m4',
      isStory: true,
    },
    {
      id: 't2_c1_m5_carreta_cid',
      title: 'Camino al Santuario',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'Tras el colapso entre piedra negra incandescente, el misterioso caballero esclavo Cid os recoge en su carreta rumbo al Santuario de Kaliria.',
      portrait: '/assets/quest_icons/t2_c1_m5_carreta_cid.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c1_m5',
      isStory: true,
    },
  ];

  // Tomo II - Capítulo II: Santuario
  const tome2Chapter2Missions: QuestMission[] = [
    {
      id: 't2_c2_m1_ten_piedad',
      title: 'Ten Piedad',
      iconType: 'boss',
      difficulty: 'Facil',
      description:
        'En el interior de una iglesia destrozada e invadida por la maleza aguarda Ten Piedad, coloso marcado por los clavos del Culto a la Piedad. Resiste su barrido, sus zarzas y las espinas que escupe.',
      portrait: '/assets/quest_icons/t2_c2_m1_ten_piedad.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c2_m1',
      isStory: false,
    },
  ];

  // Tomo II - Capítulo III: Gran Torre
  const tome2Chapter3Missions: QuestMission[] = [
    {
      id: 't2_c3_m1_pantano_groffs',
      title: 'Fosos de la Gran Torre',
      iconType: 'swords',
      difficulty: 'Normal',
      description:
        'A los pies de la Gran Torre acechan Groffs pantanosos y Quasits abisales entre el bosque helado. Supera las 2 fases para abrir paso hacia las escaleras.',
      portrait: '/assets/quest_icons/t2_c3_m1_pantano_groffs.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c3_m1',
      isStory: false,
    },
    {
      id: 't2_c3_m2_celdas_quasits',
      title: 'Galería de Quasits',
      iconType: 'swords',
      difficulty: 'Normal',
      description:
        'Los senderos helados resuenan con risas ponzoñosas y aullidos que quiebran la mente. Sobrevive a 2 fases contra Quasits abisales y Howlers.',
      portrait: '/assets/quest_icons/t2_c3_m2_celdas_quasits.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c3_m2',
      isStory: false,
    },
    {
      id: 't2_c3_m3_jauria_howlers',
      title: 'Puente de los Aullidos',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'El viaducto gótico hacia la plaza interior está tomado por una jauría de Howlers y Groffs. Resiste 3 fases sin perder la cordura ante su Aullido Quebrantamentes.',
      portrait: '/assets/quest_icons/t2_c3_m3_jauria_howlers.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c3_m3',
      isStory: false,
    },
    {
      id: 't2_c3_m4_patio_asedio',
      title: 'Antesala de la Muralla',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'Todas las bestias de la Gran Torre convergen en el bosque exterior. Despeja 3 fases combinadas de Groffs, Quasits y Howlers antes de encarar al guardián.',
      portrait: '/assets/quest_icons/t2_c3_m4_patio_asedio.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c3_m4',
      isStory: false,
    },
    {
      id: 't2_c3_m5_caballero_torre',
      title: 'Caballero de la Torre',
      iconType: 'boss',
      difficulty: 'Dificil',
      description:
        'A las puertas heladas de la Gran Torre aguarda el colosal Caballero de la Torre tras su escudo alado. Su armadura inamovible no puede ser derribada: resiste su brutal Multiataque, Golpe de Escudo y Salto Aplastante.',
      portrait: '/assets/quest_icons/t2_c3_m5_caballero_torre.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c3_m5',
      isStory: false,
    },
  ];

  // Tomo II - Capítulo IV: Ciudad Subterránea de Mehetia
  const tome2Chapter4Missions: QuestMission[] = [
    {
      id: 't2_c4_m1_entrada_mehetia',
      title: 'Entrada a Mehetia',
      iconType: 'skull',
      difficulty: 'Normal',
      description:
        'Unos desgastados raíles conducen hacia una inmensa ciénaga rojiza bajo tierra. Escucha la advertencia de la voz grave y abre paso hacia los puentes de la Sala II y la Sala III.',
      portrait: '/assets/quest_icons/t2_c4_m1_entrada_mehetia.webp',
      portraitClass: 'scale-100 object-cover rounded-md drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c4_m1',
      isStory: true,
    },
    {
      id: 't2_c4_m2_sala_crawlers',
      title: 'Sala II: Core Spawn Crawlers',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'Mantente sobre los puentes sobre las aguas demoníacas y sobrevive al ataque de cuatro Core Spawn Crawlers subterráneos.',
      portrait: '/assets/quest_icons/t2_c4_m2_sala_crawlers.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c4_m2',
      isStory: false,
    },
    {
      id: 't2_c4_m3_sala_emissary',
      title: 'Sala III: Core Spawn Emissary',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'Sobre las pasarelas corroídas de Mehetia, un letal Core Spawn Emissary acecha entre la bruma carmesí de la ciénaga corrosiva.',
      portrait: '/assets/quest_icons/t2_c4_m3_sala_emissary.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c4_m3',
      isStory: false,
    },
    {
      id: 't2_c4_m4_astraea_vinland',
      title: 'Dama Astraea y Garl Vinland',
      iconType: 'boss',
      difficulty: 'Extremo',
      description:
        'Jefe Dual sobre los puentes retorcidos de Mehetia. Garl Vinland hace temblar las pasarelas con su martillo mientras Dama Astraea suplica paz. Si derrotas a Astraea antes que a Vinland, este se arrojará al agua perdiendo el botín.',
      portrait: '/assets/quest_icons/t2_c4_m4_astraea_vinland.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c4_m4',
      isStory: false,
    },
  ];

  // Tomo II - Capítulo V: Torre de Latria (Cinco Alturas)
  const tome2Chapter5Missions: QuestMission[] = [
    {
      id: 't2_c5_m1_latria_planta1',
      title: 'Planta I: Celdas de Ceniza',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'La primera altura de la prisión de Latria está flanqueada por celdas repletas de cadáveres y Ash Zombies que exhalan nubes sofocantes de ceniza.',
      portrait: '/assets/quest_icons/t2_c5_m1_latria_p1.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c5_m1',
      isStory: false,
    },
    {
      id: 't2_c5_m2_latria_planta2',
      title: 'Planta II: Pasillo de Celdas',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'Las celdas están dispuestas de forma escalonada: pasar frente a una puerta despierta a un Alhoon azotamentes liche con Explosión Mental.',
      portrait: '/assets/quest_icons/t2_c5_m2_latria_p2.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c5_m2',
      isStory: false,
    },
    {
      id: 't2_c5_m3_latria_planta3',
      title: 'Planta III: Galería Psíquica',
      iconType: 'swords',
      difficulty: 'Extremo',
      description:
        'Un tercer nivel más estrecho de la torre carcelaria donde dos puertas violadas liberan a dos Alhoons y Ash Zombies en oleadas sucesivas.',
      portrait: '/assets/quest_icons/t2_c5_m3_latria_p3.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c5_m3',
      isStory: false,
    },
    {
      id: 't2_c5_m4_latria_planta4',
      title: 'Planta IV: Antesala del Latido',
      iconType: 'swords',
      difficulty: 'Extremo',
      description:
        'Un latido lento y constante hace vibrar los barrotes desde lo alto. Supera el concilio de Alhoons que guarda las escaleras a la cúspide.',
      portrait: '/assets/quest_icons/t2_c5_m4_latria_p4.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c5_m4',
      isStory: false,
    },
    {
      id: 't2_c5_m5_ostrava_corazon',
      title: 'Planta V: Ostrava, Hijo del Rey',
      iconType: 'boss',
      difficulty: 'Pesadilla',
      description:
        'Bajo el grotesco Corazón de Latria encadenado al techo aguarda Ostrava, el Hijo del Rey Allant. Enfrenta su Hoja Mágica, Golpe Mata Inmortales y su presencia intimidante Hijo del Rey.',
      portrait: '/assets/quest_icons/t2_c5_m5_ostrava_boss.webp',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c5_m5',
      isStory: false,
    },
  ];

  // Tomo II - Capítulo VI: Castillo de Boletaria (3 Alturas + Capilla de Dorian + Final del Nexo)
  const tome2Chapter6Missions: QuestMission[] = [
    {
      id: 't2_c6_m1_recibidor_boletaria',
      title: 'Planta Baja: El Gran Recibidor',
      iconType: 'swords',
      difficulty: 'Dificil',
      description:
        'Un imponente recibidor revestido de madera tallada, tapices reales y un largo tapiz persa. Las armaduras históricas cobran vida bloqueando las dos escaleras.',
      portrait: '/assets/quest_icons/t2_c6_m1_recibidor.webp?v=2',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c6_m1',
      isStory: false,
    },
    {
      id: 't2_c6_m2_ala_izquierda_berbalangs',
      title: 'Planta I (Izq.): Sala de los Berbalangs',
      iconType: 'swords',
      difficulty: 'Extremo',
      description:
        'El ala izquierda de la primera planta no lleva a la planta superior, pero dos Berbalangs espectrales acechan entre las sombras de la galería.',
      portrait: '/assets/quest_icons/t2_c6_m2_berbalangs.webp?v=2',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c6_m2',
      isStory: false,
    },
    {
      id: 't2_c6_m3_ala_derecha_demonio_hueso',
      title: 'Planta I (Der.): Ceniza y Demonio de Hueso',
      iconType: 'swords',
      difficulty: 'Extremo',
      description:
        'El ala derecha hacia el ascensor de la tercera planta: atraviesa 3 Zombies de Ceniza y derrota al Demonio de Hueso que guarda la reja de hierro.',
      portrait: '/assets/quest_icons/t2_c6_m3_demonio_hueso.webp?v=2',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c6_m3',
      isStory: false,
    },
    {
      id: 't2_c6_m4_viejo_rey_allant',
      title: 'Planta III: Viejo Rey Allant',
      iconType: 'boss',
      difficulty: 'Pesadilla',
      description:
        'En la Sala del Trono en Ruinas bajo la lluvia aguarda el Viejo Rey Allant con Soulbrandt, Explosión de Alma, Tajo Sprint y Succionador de Almas.',
      portrait: '/assets/quest_icons/t2_c6_m4_allant.webp?v=2',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c6_m4',
      isStory: false,
    },
    {
      id: 't2_c6_m5_capilla_dorian',
      title: 'Capilla de los Lamentos · Rey Dorian',
      iconType: 'swords',
      difficulty: 'Normal',
      description:
        'Encuentro con el Rey Guerrero Dorian en la vieja capilla de la fortaleza: desbloquea la Quest «La Búsqueda del Balrog» y recibe el Vestigio de Tormenta.',
      portrait: '/assets/quest_icons/t2_c6_m5_dorian.webp?v=2',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c6_m5',
      isStory: true,
    },
    {
      id: 't2_c6_m6_final_nexo_allant',
      title: 'Final de Boletaria: El Corazón del Nexo',
      iconType: 'boss',
      difficulty: 'Pesadilla',
      description:
        'Desciende por la trampilla del Nexo hacia el pozo de energía demoníaca donde yace el verdadero Rey Allant y reclama La Marca de los Demonios.',
      portrait: '/assets/quest_icons/t2_c6_m6_final_nexo.webp?v=2',
      portraitClass: 'scale-100 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]',
      stageId: 'stage_t2_c6_m6',
      isStory: false,
    },
  ];

  // Active missions list based on selected tome and chapter
  const missions = isTome2
    ? activeQuestChapter === 6 && isT2Chapter6Unlocked
      ? tome2Chapter6Missions
      : activeQuestChapter === 5 && isT2Chapter5Unlocked
      ? tome2Chapter5Missions
      : activeQuestChapter === 4 && isT2Chapter4Unlocked
      ? tome2Chapter4Missions
      : activeQuestChapter === 3 && isT2Chapter3Unlocked
      ? tome2Chapter3Missions
      : activeQuestChapter === 2 && isT2Chapter2Unlocked
      ? tome2Chapter2Missions
      : tome2Chapter1Missions
    : activeQuestChapter === 6 && isChapter6Unlocked
    ? chapter6Missions
    : activeQuestChapter === 5 && isChapter5Unlocked
    ? chapter5Missions
    : activeQuestChapter === 4 && isChapter4Unlocked
    ? chapter4Missions
    : activeQuestChapter === 3 && isChapter3Unlocked
    ? chapter3Missions
    : activeQuestChapter === 2 && isChapter2Unlocked
    ? chapter2Missions
    : chapter1Missions;
  const currentChapter = isTome2
    ? activeQuestChapter === 6 && isT2Chapter6Unlocked
      ? 6
      : activeQuestChapter === 5 && isT2Chapter5Unlocked
      ? 5
      : activeQuestChapter === 4 && isT2Chapter4Unlocked
      ? 4
      : activeQuestChapter === 3 && isT2Chapter3Unlocked
      ? 3
      : activeQuestChapter === 2 && isT2Chapter2Unlocked
      ? 2
      : 1
    : activeQuestChapter === 6 && isChapter6Unlocked
    ? 6
    : activeQuestChapter === 5 && isChapter5Unlocked
    ? 5
    : activeQuestChapter === 4 && isChapter4Unlocked
    ? 4
    : activeQuestChapter === 3 && isChapter3Unlocked
    ? 3
    : activeQuestChapter === 2 && isChapter2Unlocked
    ? 2
    : 1;

  // Chest claimed states per chapter
  const [chestClaimedCh1, setChestClaimedCh1] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_ch1_claimed') === 'true';
  });
  const [chestClaimedCh2, setChestClaimedCh2] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_ch2_claimed') === 'true';
  });
  const [chestClaimedCh3, setChestClaimedCh3] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_ch3_claimed') === 'true';
  });
  const [chestClaimedCh4, setChestClaimedCh4] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_ch4_claimed') === 'true';
  });
  const [chestClaimedCh5, setChestClaimedCh5] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_ch5_claimed') === 'true';
  });
  const [chestClaimedCh6, setChestClaimedCh6] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_ch6_claimed') === 'true';
  });
  const [chestClaimedT2Ch1, setChestClaimedT2Ch1] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_t2_ch1_claimed') === 'true';
  });
  const [chestClaimedT2Ch2, setChestClaimedT2Ch2] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_t2_ch2_claimed') === 'true';
  });
  const [chestClaimedT2Ch3, setChestClaimedT2Ch3] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_t2_ch3_claimed') === 'true';
  });
  const [chestClaimedT2Ch4, setChestClaimedT2Ch4] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_t2_ch4_claimed') === 'true';
  });
  const [chestClaimedT2Ch5, setChestClaimedT2Ch5] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_t2_ch5_claimed') === 'true';
  });
  const [chestClaimedT2Ch6, setChestClaimedT2Ch6] = useState<boolean>(() => {
    return safeStorage.getItem('cdd_quest_chest_t2_ch6_claimed') === 'true';
  });
  const [showChestModal, setShowChestModal] = useState(false);
  const [autoRepeatMission, setAutoRepeatMission] = useState<QuestMission | null>(null);

  // Minimarco chapter carousel: strictly 3 complete 88px tabs + 6px gaps = 276px, stepping 1 by 1
  const TAB_STEP_PX = 94; // 88px tab + 6px gap
  const chapterTabsRef = useRef<HTMLDivElement>(null);
  const isChapterTabsDragging = useRef(false);
  const didDragChapterTabs = useRef(false);
  const chapterTabsStartX = useRef(0);
  const chapterTabsStartIndex = useRef(0);
  const chapterTabsIndexRef = useRef(0);
  const wheelStepLockRef = useRef(0);

  const maxChapterScrollIndex = 3;

  const snapChapterTabsTo = (targetIndex: number, smooth = true) => {
    const el = chapterTabsRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(maxChapterScrollIndex, targetIndex));
    chapterTabsIndexRef.current = clamped;
    el.scrollTo({
      left: clamped * TAB_STEP_PX,
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  useEffect(() => {
    // Keep active chapter cleanly visible within the 3-tab window [idx .. idx+2]
    const chIdx = Math.max(0, currentChapter - 1);
    const curWindowStart = chapterTabsIndexRef.current;
    if (chIdx < curWindowStart) {
      snapChapterTabsTo(chIdx, true);
    } else if (chIdx > curWindowStart + 2) {
      snapChapterTabsTo(chIdx - 2, true);
    } else {
      snapChapterTabsTo(curWindowStart, false);
    }
  }, [currentChapter, isTome2]);

  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isChapterTabsDragging.current || !chapterTabsRef.current) return;
      const deltaX = e.clientX - chapterTabsStartX.current;
      if (Math.abs(deltaX) > 6) {
        didDragChapterTabs.current = true;
      }
      const maxScrollLeft = maxChapterScrollIndex * TAB_STEP_PX;
      const baseScroll = chapterTabsStartIndex.current * TAB_STEP_PX;
      chapterTabsRef.current.scrollLeft = Math.max(
        0,
        Math.min(maxScrollLeft, baseScroll - deltaX)
      );
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      if (!isChapterTabsDragging.current) return;
      isChapterTabsDragging.current = false;
      const deltaX = e.clientX - chapterTabsStartX.current;
      let nextIdx = chapterTabsStartIndex.current;
      if (Math.abs(deltaX) >= 16 && maxChapterScrollIndex > 0) {
        nextIdx += deltaX < 0 ? 1 : -1;
      }
      snapChapterTabsTo(nextIdx, true);
      window.setTimeout(() => {
        didDragChapterTabs.current = false;
      }, 40);
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [maxChapterScrollIndex]);

  const handleChapterTabsPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    isChapterTabsDragging.current = true;
    didDragChapterTabs.current = false;
    chapterTabsStartX.current = e.clientX;
    chapterTabsStartIndex.current = chapterTabsIndexRef.current;
  };

  // Content scroll & drag interaction (no visible scrollbar, drag to scroll)
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isContentDragging = useRef(false);
  const contentStartY = useRef(0);
  const contentStartScroll = useRef(0);

  const handleContentPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    isContentDragging.current = true;
    contentStartY.current = e.clientY;
    contentStartScroll.current = scrollContainerRef.current?.scrollTop || 0;
  };

  const handleContentPointerMove = (e: React.PointerEvent) => {
    if (!isContentDragging.current || !scrollContainerRef.current) return;
    const deltaY = e.clientY - contentStartY.current;
    scrollContainerRef.current.scrollTop = contentStartScroll.current - deltaY;
  };

  const handleContentPointerUp = () => {
    isContentDragging.current = false;
  };

  // Dynamic completed missions count for current chapter
  const completedCount = missions.filter((m) =>
    isMissionCompleted(m.id)
  ).length;

  const totalCount = missions.length;
  const isChapterFullyCompleted =
    totalCount > 0 && (questProgress.allMissionsCompleted || completedCount >= totalCount);

  const getDifficultyColor = (diff: QuestMission['difficulty']) => {
    switch (diff) {
      case 'Facil':
        return 'text-[#15803d]';
      case 'Normal':
        return 'text-[#0369a1]';
      case 'Dificil':
        return 'text-[#7e22ce]';
      case 'Extremo':
        return 'text-[#c2410c]';
      case 'Pesadilla':
        return 'text-[#b91c1c]';
      default:
        return 'text-[#15803d]';
    }
  };

  const handleLaunchMission = (mission: QuestMission, forceStory = false, difficultyTier: 1 | 2 | 3 = 1) => {
    sound.playSFX('click');

    if (difficultyTier > 1) {
      setPendingMissionLaunch({ missionId: mission.id, destination: 'combat', difficultyTier });
      navigateTo('party');
      return;
    }

    if (mission.id === 'm10e_taberna_duergar') {
      setSelectedCombatMissionId('m10e_taberna_duergar');
      navigateTo('story');
      return;
    }

    if (mission.id === 'm21c_forzar_puerta') {
      if (forceStory) {
        setSelectedCombatMissionId('m21c_forzar_puerta_epilogo');
        navigateTo('story');
        return;
      }
      setPendingMissionLaunch({ missionId: 'm21c_forzar_puerta', destination: 'door_breach' });
      navigateTo('party');
      return;
    }

    const playsStory =
      (mission.id === 'm1_tirano' ||
        mission.id === 'm2_robo' ||
        mission.id === 'm3_bosque' ||
        mission.id === 'm4_puertas_selladas' ||
        mission.id === 'm5_minas_historia' ||
        mission.id === 'm8_intro_capitulo3' ||
        mission.id === 'm9_emboscada_ferton' ||
        mission.id === 'm10_hobgoblin_boss' ||
        mission.id === 'm10b_encuentro_chispo' ||
        mission.id === 'm10c_callejon_hoggoblins' ||
        mission.id === 'm10d_mansion_baron' ||
        mission.id === 'm11_llegada_mansion_ferton' ||
        mission.id === 'm12_recibidor_mansion_ferton' ||
        mission.id === 'm13_escaleras_durnik' ||
        mission.id === 'm14_planta_intermedia_ferton' ||
        mission.id === 'm15_despacho_ferton' ||
        mission.id === 'm16_audiencia_baron' ||
        mission.id === 'm17_despertar_suenos' ||
        mission.id === 'm18_primera_camara_gorgon' ||
        mission.id === 'm19_segunda_camara_aire' ||
        mission.id === 'm20_tercera_camara_bulezau' ||
        mission.id === 'm21_coliseo_suenos' ||
        mission.id === 'm21b_casa_gabriel' ||
        mission.id === 'm21d_verdad_gabriel' ||
        mission.id === 't2_c4_m1_entrada_mehetia' ||
        mission.id === 't2_c4_m4_astraea_vinland' ||
        mission.id === 't2_c5_m1_latria_planta1' ||
        mission.id === 't2_c5_m2_latria_planta2' ||
        mission.id === 't2_c5_m3_latria_planta3' ||
        mission.id === 't2_c5_m4_latria_planta4' ||
        mission.id === 't2_c5_m5_ostrava_corazon' ||
        mission.id === 't2_c6_m1_recibidor_boletaria' ||
        mission.id === 't2_c6_m2_ala_izquierda_berbalangs' ||
        mission.id === 't2_c6_m3_ala_derecha_demonio_hueso' ||
        mission.id === 't2_c6_m4_viejo_rey_allant' ||
        mission.id === 't2_c6_m5_capilla_dorian' ||
        mission.id === 't2_c6_m6_final_nexo_allant' ||
        mission.isStory) &&
      (!questProgress.completedMissions.includes(mission.id) || forceStory || mission.isStory);

    // Misiones ya vistas que se repiten pasan a su versión epílogo.
    let missionId = mission.id;
    if (playsStory && forceStory && questProgress.completedMissions.includes(mission.id)) {
      const epilogues: Record<string, string> = {
        t2_c1_m1_trincheras_nomuertos: 't2_c1_m1_trincheras_nomuertos_epilogo',
        m20_tercera_camara_bulezau: 'm20_tercera_camara_bulezau_epilogo',
        m19_segunda_camara_aire: 'm19_segunda_camara_aire_epilogo',
        m18_primera_camara_gorgon: 'm18_primera_camara_gorgon_epilogo',
        m14_planta_intermedia_ferton: 'm14_planta_intermedia_ferton_epilogo',
        m13_escaleras_durnik: 'm13_escaleras_durnik_epilogo',
        m12_recibidor_mansion_ferton: 'm12_recibidor_mansion_ferton_epilogo',
        m10c_callejon_hoggoblins: 'm10c_callejon_hoggoblins_epilogo',
        m10_hobgoblin_boss: 'm10_hobgoblin_boss_epilogo',
        m9_emboscada_ferton: 'm9_emboscada_ferton_epilogo',
        m2_robo: 'm2_robo_epilogo',
        m3_bosque: 'm3_bosque_epilogo',
        m4_puertas_selladas: 'm4_puertas_selladas_epilogo',
        m3_cuevas_rojo: 'm3_cuevas_rojo_epilogo',
        m4_cuevas_azul: 'm4_cuevas_azul_epilogo',
        m5_cuevas_zancudo: 'm5_cuevas_zancudo_epilogo',
      };
      missionId = epilogues[mission.id] ?? mission.id;
    }

    // Toda misión pasa primero por el selector de héroes.
    setPendingMissionLaunch({ missionId, destination: playsStory ? 'story' : 'combat' });
    navigateTo('party');
  };

  const handleClaimChest = () => {
    sound.playSFX('victory');
    if (isTome2) {
      if (currentChapter === 6) {
        if (!chestClaimedT2Ch6 && isChapterFullyCompleted) {
          addGold(120000);
          addCrystals(3500);
          addShelfItem({
            id: 'recompensa_boletaria_marca_demonios',
            name: 'La Marca de los Demonios',
            category: 'materials',
            count: 1,
            icon: '/assets/items/marca_demonios_boletaria.svg',
            rarity: 'UR',
            priceGold: 95000,
            description:
              'Reliquia definitiva de la campaña de Boletaria tras conquistar el Castillo de Boletaria y dar descanso al verdadero Rey Allant en el Corazón del Nexo.',
          });
          setChestClaimedT2Ch6(true);
          safeStorage.setItem('cdd_quest_chest_t2_ch6_claimed', 'true');
        }
        setShowChestModal(true);
        return;
      }
      if (currentChapter === 5) {
        if (!chestClaimedT2Ch5 && isChapterFullyCompleted) {
          addGold(80000);
          addCrystals(2500);
          addShelfItem({
            id: 'recompensa_latria_corazon_sello',
            name: 'Sello del Corazón de Latria',
            category: 'materials',
            count: 1,
            icon: '/assets/items/corazon_latria_sello.svg',
            rarity: 'UR',
            priceGold: 55000,
            description:
              'Emblema demoníaco obtenido tras ascender las cinco plantas de la Torre de Latria y derrotar a Ostrava, el Hijo del Rey.',
          });
          setChestClaimedT2Ch5(true);
          safeStorage.setItem('cdd_quest_chest_t2_ch5_claimed', 'true');
        }
        setShowChestModal(true);
        return;
      }
      if (currentChapter === 4) {
        if (!chestClaimedT2Ch4 && isChapterFullyCompleted) {
          addGold(65000);
          addCrystals(2000);
          addShelfItem({
            id: 'cristal_sangre_mehetia',
            name: 'Cristal Rojizo de Mehetia',
            category: 'materials',
            count: 4,
            icon: '/assets/items/cristal_sangre_mehetia.svg',
            rarity: 'SSR',
            priceGold: 1800,
            description:
              'Cristal carmesí extraído junto a los puentes de Mehetia. Puede venderse por oro o imbuirse en armas en la forja para otorgar un leve poder de sangre.',
          });
          addShelfItem({
            id: 'recompensa_mehetia_sello_cienaga',
            name: 'Sello Carmesí de Mehetia',
            category: 'materials',
            count: 1,
            icon: '/assets/items/alma_dama_astraea.svg',
            rarity: 'UR',
            priceGold: 42000,
            description:
              'Reliquia sellada de la Ciudad Subterránea de Mehetia tras sobrevivir a sus aguas demoníacas y a la sala de la Dama Astraea y Garl Vinland.',
          });
          setChestClaimedT2Ch4(true);
          safeStorage.setItem('cdd_quest_chest_t2_ch4_claimed', 'true');
        }
        setShowChestModal(true);
        return;
      }
      if (currentChapter === 3) {
        if (!chestClaimedT2Ch3 && isChapterFullyCompleted) {
          addGold(50000);
          addCrystals(1600);
          addShelfItem({
            id: 'recompensa_torre_latria_blason',
            name: 'Blasón Alado de la Gran Torre',
            category: 'materials',
            count: 1,
            icon: '/assets/items/escudo_caballero_torre.webp',
            rarity: 'UR',
            priceGold: 32000,
            description:
              'Insignia de acero bruñido grabada con alas plateadas obtenida al conquistar la Gran Torre y derrotar al Caballero de la Torre.',
          });
          setChestClaimedT2Ch3(true);
          safeStorage.setItem('cdd_quest_chest_t2_ch3_claimed', 'true');
        }
        setShowChestModal(true);
        return;
      }
      if (currentChapter === 2) {
        if (!chestClaimedT2Ch2 && isChapterFullyCompleted) {
          addGold(35000);
          addCrystals(1200);
          addShelfItem({
            id: 'recompensa_santuario_ten_piedad',
            name: 'Relicario del Santuario Profanado',
            category: 'materials',
            count: 1,
            icon: '/assets/portraits/ten_piedad_thumb.webp',
            rarity: 'UR',
            priceGold: 22000,
            description:
              'Relicario de bronce envuelto en zarzas y clavos rituales tras derrotar a Ten Piedad en la iglesia en ruinas.',
          });
          setChestClaimedT2Ch2(true);
          safeStorage.setItem('cdd_quest_chest_t2_ch2_claimed', 'true');
        }
        setShowChestModal(true);
        return;
      }
      if (!chestClaimedT2Ch1 && isChapterFullyCompleted) {
        addGold(25000);
        addCrystals(1000);
        addShelfItem({
          id: 'recompensa_barracon_abandonado_telarana',
          name: 'Reliquia del Barracón Abandonado',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/arana_acorazada_thumb.webp',
          rarity: 'UR',
          priceGold: 15000,
          description:
            'Trofeo del Barracón Abandonado con seda de la Araña Acorazada y esquirlas de piedra negra incandescente.',
        });
        setChestClaimedT2Ch1(true);
        safeStorage.setItem('cdd_quest_chest_t2_ch1_claimed', 'true');
      }
      setShowChestModal(true);
      return;
    }
    if (currentChapter === 1) {
      if (!chestClaimedCh1 && isChapterFullyCompleted) {
        addGold(15000);
        addCrystals(500);
        setChestClaimedCh1(true);
        safeStorage.setItem('cdd_quest_chest_ch1_claimed', 'true');
      }
    } else if (currentChapter === 2) {
      if (!chestClaimedCh2 && isChapterFullyCompleted) {
        addGold(25000);
        addCrystals(800);
        addShelfItem({
          id: 'recompensa_mina_plata',
          name: 'Veta de Plata Pura de Glimmerstone',
          category: 'materials',
          count: 5,
          icon: '/assets/items/lingote_plata_app.webp',
          rarity: 'SSR',
          priceGold: 5000,
          description: 'Lingotes de plata pura extraídos de las profundidades de Glimmerstone.',
        });
        setChestClaimedCh2(true);
        safeStorage.setItem('cdd_quest_chest_ch2_claimed', 'true');
      }
    } else if (currentChapter === 3) {
      if (!chestClaimedCh3 && isChapterFullyCompleted) {
        addGold(35000);
        addCrystals(1200);
        addShelfItem({
          id: 'recompensa_bosque_orcos',
          name: 'Estandarte del Clan Colmillo y Vino Especiado',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/gromock_icono.webp',
          rarity: 'UR',
          priceGold: 10000,
          description: 'Trofeos reclamados tras el despeje pacífico del campamento orco en los bosques de Icespear.',
        });
        setChestClaimedCh3(true);
        safeStorage.setItem('cdd_quest_chest_ch3_claimed', 'true');
      }
    } else if (currentChapter === 4) {
      if (!chestClaimedCh4 && isChapterFullyCompleted) {
        addGold(45000);
        addCrystals(1500);
        addShelfItem({
          id: 'recompensa_mansion_ferton_lacre',
          name: 'Lacre Dorado de la Mansión de Ferton',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/elemental_fuego_icono.webp',
          rarity: 'UR',
          priceGold: 15000,
          description: 'Sello aurífero arrebatado del vestíbulo principal de la Mansión de Ferton tras la distracción del elemental ilusorio.',
        });
        setChestClaimedCh4(true);
        safeStorage.setItem('cdd_quest_chest_ch4_claimed', 'true');
      }
    } else if (currentChapter === 5) {
      if (!chestClaimedCh5 && isChapterFullyCompleted) {
        addGold(60000);
        addCrystals(2000);
        setChestClaimedCh5(true);
        safeStorage.setItem('cdd_quest_chest_ch5_claimed', 'true');
      }
    } else if (currentChapter === 6) {
      if (!chestClaimedCh6 && isChapterFullyCompleted) {
        addGold(100000);
        addCrystals(3000);
        addShelfItem({
          id: 'recompensa_sangre_hielo_cryovain',
          name: 'Escamas de Cryovain',
          category: 'materials',
          count: 5,
          icon: '/assets/items/Escamas de Cryovain.webp',
          rarity: 'UR',
          priceGold: 25000,
          description: 'Escamas dracónicas blancas gélidas arrancadas a Cryovain en la cima helada.',
        });
        setChestClaimedCh6(true);
        safeStorage.setItem('cdd_quest_chest_ch6_claimed', 'true');
      }
    }
    setShowChestModal(true);
  };

  const handleSelectChapter = (chapterNum: number) => {
    if (didDragChapterTabs.current) return;
    if (isTome2) {
      if (chapterNum === 2 && !isT2Chapter2Unlocked) return;
      if (chapterNum === 3 && !isT2Chapter3Unlocked) return;
      if (chapterNum === 4 && !isT2Chapter4Unlocked) return;
      if (chapterNum === 5 && !isT2Chapter5Unlocked) return;
      if (chapterNum === 6 && !isT2Chapter6Unlocked) return;
      if (chapterNum !== 1 && chapterNum !== 2 && chapterNum !== 3 && chapterNum !== 4 && chapterNum !== 5 && chapterNum !== 6) return;
      sound.playSFX('click');
      setActiveQuestChapter(chapterNum);
      return;
    }
    // Capítulos bloqueados: pulsar no hace nada (ni sonido ni aviso).
    if (chapterNum === 2 && !isChapter2Unlocked) return;
    if (chapterNum === 3 && !isChapter3Unlocked) return;
    if (chapterNum === 4 && !isChapter4Unlocked) return;
    if (chapterNum === 5 && !isChapter5Unlocked) return;
    if (chapterNum === 6 && !isChapter6Unlocked) return;
    sound.playSFX('click');
    setActiveQuestChapter(chapterNum);
  };

  // Franja vertical exacta del minimarco empotrado superior en la imagen 768x1376 (sobre ancho completo 100%,
  // sin padding horizontal previo para que paddingTop escale exacto con object-cover object-top):
  // slot interior Y = 104..194px -> top 13.54%, height 11.72%.
  return (
    <div className="relative w-full h-full flex flex-col justify-start bg-[#1b0b04] select-none overflow-hidden">
      {/* 1. CARTOONY FULL-BLEED CHAPTER BOARD BACKGROUND */}
      <img
        src={
          isTome2
            ? currentChapter === 6
              ? '/assets/backgrounds/boletaria_gran_recibidor.webp'
              : currentChapter === 5
              ? '/assets/backgrounds/latria_prison_corridor.webp'
              : currentChapter === 4
              ? '/assets/backgrounds/mehetia_swamp_bridges.webp'
              : currentChapter === 3
              ? '/src/assets/images/quest_bg_latria_1797189932141.jpg'
              : currentChapter === 2
              ? '/src/assets/images/quest_bg_santuario_v5_1795636992891.jpg'
              : '/src/assets/images/quest_bg_barracon_v2_1795636861960.jpg'
            : currentChapter === 6
            ? '/src/assets/images/quest_bg_hielo_v2_1795636860672.jpg'
            : currentChapter === 5
            ? '/src/assets/images/quest_bg_suenos_v2_1795636859789.jpg'
            : currentChapter === 4
            ? '/src/assets/images/quest_bg_mansion_v2_1795636838900.jpg'
            : currentChapter === 3
            ? '/src/assets/images/quest_bg_mercado_v5_1795636959472.jpg'
            : currentChapter === 2
            ? '/src/assets/images/quest_bg_minas_v2_1795636859956.jpg'
            : '/src/assets/images/quest_bg_icespear_1795641363242.jpg'
        }
        alt={
          isTome2
            ? currentChapter === 6
              ? 'Tablón de Misiones del Castillo de Boletaria'
              : currentChapter === 5
              ? 'Tablón de Misiones de la Torre de Latria'
              : currentChapter === 4
              ? 'Tablón de Misiones de la Ciudad Subterránea de Mehetia'
              : currentChapter === 3
              ? 'Tablón de Misiones de la Gran Torre'
              : currentChapter === 2
              ? 'Tablón de Misiones del Santuario'
              : 'Tablón de Misiones del Barracón Abandonado'
            : currentChapter === 6
            ? 'Tablón de Misiones de Sangre y Hielo'
            : currentChapter === 5
            ? 'Tablón de Misiones de El Reino de los Sueños'
            : currentChapter === 4
            ? 'Tablón de Misiones de la Mansión Ferton'
            : currentChapter === 3
            ? 'Tablón de Misiones del Mercado Negro'
            : currentChapter === 2
            ? 'Las Minas de Glimmerstone'
            : 'Fondo Icespear'
        }
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-0"
      />

      {/* 2. TOP CHAPTER TABS (Anclados al % de altura real del fondo 603×1080 para no moverse en Y en ninguna pantalla) */}
      <div className="relative z-20 w-full h-[7.56%] shrink-0 pointer-events-none" />
      <div className="relative z-20 w-full h-[6.54%] shrink-0 flex items-center justify-center">
            <div
              ref={chapterTabsRef}
              onPointerDown={handleChapterTabsPointerDown}
              onWheel={(e) => {
                const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
                if (Math.abs(delta) < 4) return;
                const now = Date.now();
                if (now - wheelStepLockRef.current < 180) return;
                wheelStepLockRef.current = now;
                snapChapterTabsTo(chapterTabsIndexRef.current + (delta > 0 ? 1 : -1), true);
              }}
              className="w-[276px] h-[35px] flex items-center gap-[6px] overflow-x-hidden cursor-grab active:cursor-grabbing select-none touch-none"
              title="Desliza para cambiar de capítulo uno a uno"
            >
            {isTome2 ? (
              <>
                {/* TOMO 2 TAB 1: CAPITULO I BARRACÓN */}
                <button
                  type="button"
                  onClick={() => handleSelectChapter(1)}
                  className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                    currentChapter === 1
                      ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                      : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                  }`}
                >
                  <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                    CAPITULO I
                  </span>
                  <span
                    className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate max-w-full ${
                      currentChapter === 1 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                    }`}
                  >
                    BARRACÓN
                  </span>
                </button>

                {/* TOMO 2 TAB 2: CAPITULO II SANTUARIO */}
                <button
                  type="button"
                  onClick={() => handleSelectChapter(2)}
                  className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                    isT2Chapter2Unlocked
                      ? currentChapter === 2
                        ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                      : 'mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702]'
                  }`}
                  title={
                    isT2Chapter2Unlocked
                      ? 'Capítulo II: Santuario'
                      : 'Capítulo II: Santuario (Completa el Barracón para desbloquear)'
                  }
                >
                  <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                    CAPITULO II
                  </span>
                  <span className="flex items-center justify-center gap-0.5 max-w-full">
                    <span
                      className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate ${
                        isT2Chapter2Unlocked
                          ? currentChapter === 2
                            ? 'text-[#4A2511]'
                            : 'text-[#E8CE9F]'
                          : 'text-[#9C784E]'
                      }`}
                    >
                      SANTUARIO
                    </span>
                    {!isT2Chapter2Unlocked && (
                      <img
                        src="/assets/items/CANDADO.webp"
                        alt="Bloqueado"
                        draggable={false}
                        className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                      />
                    )}
                  </span>
                </button>

                {/* TOMO 2 TAB 3: CAPITULO III GRAN TORRE */}
                <button
                  type="button"
                  onClick={() => handleSelectChapter(3)}
                  className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                    isT2Chapter3Unlocked
                      ? currentChapter === 3
                        ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                      : 'mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702]'
                  }`}
                  title={
                    isT2Chapter3Unlocked
                      ? 'Capítulo III: Gran Torre'
                      : 'Capítulo III: Gran Torre (Completa el Santuario para desbloquear)'
                  }
                >
                  <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                    CAPITULO III
                  </span>
                  <span className="flex items-center justify-center gap-0.5 max-w-full">
                    <span
                      className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate ${
                        isT2Chapter3Unlocked
                          ? currentChapter === 3
                            ? 'text-[#4A2511]'
                            : 'text-[#E8CE9F]'
                          : 'text-[#9C784E]'
                      }`}
                    >
                      GRAN TORRE
                    </span>
                    {!isT2Chapter3Unlocked && (
                      <img
                        src="/assets/items/CANDADO.webp"
                        alt="Bloqueado"
                        draggable={false}
                        className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                      />
                    )}
                  </span>
                </button>

                {/* TOMO 2 TAB 4: CAPITULO IV CIUDAD SUBTERRÁNEA DE MEHETIA */}
                <button
                  type="button"
                  onClick={() => handleSelectChapter(4)}
                  className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                    isT2Chapter4Unlocked
                      ? currentChapter === 4
                        ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                      : 'mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702]'
                  }`}
                  title={
                    isT2Chapter4Unlocked
                      ? 'Capítulo IV: Ciudad Subterránea de Mehetia'
                      : 'Capítulo IV: Ciudad Subterránea de Mehetia (Derrota al Caballero de la Torre para desbloquear)'
                  }
                >
                  <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                    CAPITULO IV
                  </span>
                  <span className="flex items-center justify-center gap-0.5 max-w-full">
                    <span
                      className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate ${
                        isT2Chapter4Unlocked
                          ? currentChapter === 4
                            ? 'text-[#4A2511]'
                            : 'text-[#E8CE9F]'
                          : 'text-[#9C784E]'
                      }`}
                    >
                      MEHETIA
                    </span>
                    {!isT2Chapter4Unlocked && (
                      <img
                        src="/assets/items/CANDADO.webp"
                        alt="Bloqueado"
                        draggable={false}
                        className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                      />
                    )}
                  </span>
                </button>

                {/* TOMO 2 TAB 5: CAPITULO V TORRE DE LATRIA */}
                <button
                  type="button"
                  onClick={() => handleSelectChapter(5)}
                  className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                    isT2Chapter5Unlocked
                      ? currentChapter === 5
                        ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                      : 'mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702]'
                  }`}
                  title={
                    isT2Chapter5Unlocked
                      ? 'Capítulo V: Torre de Latria'
                      : 'Capítulo V: Torre de Latria (Supera Mehetia para desbloquear)'
                  }
                >
                  <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                    CAPITULO V
                  </span>
                  <span className="flex items-center justify-center gap-0.5 max-w-full">
                    <span
                      className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate ${
                        isT2Chapter5Unlocked
                          ? currentChapter === 5
                            ? 'text-[#4A2511]'
                            : 'text-[#E8CE9F]'
                          : 'text-[#9C784E]'
                      }`}
                    >
                      TORRE LATRIA
                    </span>
                    {!isT2Chapter5Unlocked && (
                      <img
                        src="/assets/items/CANDADO.webp"
                        alt="Bloqueado"
                        draggable={false}
                        className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                      />
                    )}
                  </span>
                </button>

                {/* TOMO 2 TAB 6: CAPITULO VI CASTILLO DE BOLETARIA */}
                <button
                  type="button"
                  onClick={() => handleSelectChapter(6)}
                  className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                    isT2Chapter6Unlocked
                      ? currentChapter === 6
                        ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                      : 'mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702]'
                  }`}
                  title={
                    isT2Chapter6Unlocked
                      ? 'Capítulo VI: Castillo de Boletaria'
                      : 'Capítulo VI: Castillo de Boletaria (Supera la Torre de Latria para desbloquear)'
                  }
                >
                  <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                    CAPITULO VI
                  </span>
                  <span className="flex items-center justify-center gap-0.5 max-w-full">
                    <span
                      className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate ${
                        isT2Chapter6Unlocked
                          ? currentChapter === 6
                            ? 'text-[#4A2511]'
                            : 'text-[#E8CE9F]'
                          : 'text-[#9C784E]'
                      }`}
                    >
                      BOLETARIA
                    </span>
                    {!isT2Chapter6Unlocked && (
                      <img
                        src="/assets/items/CANDADO.webp"
                        alt="Bloqueado"
                        draggable={false}
                        className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                      />
                    )}
                  </span>
                </button>
              </>
            ) : (
              <>
            {/* TAB 1: CAPITULO I ICESPEAR */}
            <button
              type="button"
              onClick={() => handleSelectChapter(1)}
              className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                currentChapter === 1
                  ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                  : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
              }`}
            >
              <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                CAPITULO I
              </span>
              <span
                className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate max-w-full ${
                  currentChapter === 1 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                }`}
              >
                ICESPEAR
              </span>
            </button>

            {/* TAB 2: CAPITULO II LAS MINAS */}
            {isChapter2Unlocked ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(2)}
                className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                  currentChapter === 2
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                }`}
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO II
                </span>
                <span
                  className={`text-[6.5px] font-bold uppercase leading-tight tracking-wider truncate max-w-full ${
                    currentChapter === 2 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                  }`}
                >
                  LAS MINAS
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectChapter(2)}
                className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702] flex flex-col items-center justify-center cursor-pointer px-1"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO II
                </span>
                <span className="flex items-center justify-center gap-0.5 max-w-full">
                  <span className="text-[6px] font-bold uppercase text-[#9C784E] leading-tight tracking-wider truncate">
                    LAS MINAS
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    draggable={false}
                    className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                  />
                </span>
              </button>
            )}

            {/* TAB 3: CAPITULO III EL MERCADO NEGRO */}
            {isChapter3Unlocked ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(3)}
                className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                  currentChapter === 3
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                }`}
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO III
                </span>
                <span
                  className={`text-[6px] font-bold uppercase leading-tight tracking-tight truncate max-w-full ${
                    currentChapter === 3 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                  }`}
                >
                  MERCADO NEGRO
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectChapter(3)}
                className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702] flex flex-col items-center justify-center cursor-pointer px-1"
                title="Capítulo III: El Mercado Negro (Bloqueado)"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO III
                </span>
                <span className="flex items-center justify-center gap-0.5 max-w-full">
                  <span className="text-[6px] font-bold uppercase text-[#9C784E] leading-tight tracking-tight truncate">
                    MERCADO NEGRO
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    draggable={false}
                    className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                  />
                </span>
              </button>
            )}

            {/* TAB 4: CAPITULO IV MANSIÓN FERTON */}
            {isChapter4Unlocked ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(4)}
                className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                  currentChapter === 4
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                }`}
                title="Capítulo IV: Mansión Ferton"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO IV
                </span>
                <span
                  className={`text-[6px] font-bold uppercase leading-tight tracking-tight truncate max-w-full ${
                    currentChapter === 4 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                  }`}
                >
                  MANSIÓN FERTON
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectChapter(4)}
                className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702] flex flex-col items-center justify-center cursor-pointer px-1"
                title="Capítulo IV: Mansión Ferton (Bloqueado)"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO IV
                </span>
                <span className="flex items-center justify-center gap-0.5 max-w-full">
                  <span className="text-[6px] font-bold uppercase text-[#9C784E] leading-tight tracking-tight truncate">
                    MANSIÓN FERTON
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    draggable={false}
                    className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                  />
                </span>
              </button>
            )}

            {/* TAB 5: CAPITULO V EL REINO DE LOS SUEÑOS */}
            {isChapter5Unlocked ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(5)}
                className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                  currentChapter === 5
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                }`}
                title="Capítulo V: El Reino de los Sueños"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO V
                </span>
                <span
                  className={`text-[6px] font-bold uppercase leading-tight tracking-tight truncate max-w-full ${
                    currentChapter === 5 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                  }`}
                >
                  REINO DE LOS SUEÑOS
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectChapter(5)}
                className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702] flex flex-col items-center justify-center cursor-pointer px-1"
                title="Capítulo V: El Reino de los Sueños (Bloqueado)"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO V
                </span>
                <span className="flex items-center justify-center gap-0.5 max-w-full">
                  <span className="text-[6px] font-bold uppercase text-[#9C784E] leading-tight tracking-tight truncate">
                    REINO SUEÑOS
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    draggable={false}
                    className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                  />
                </span>
              </button>
            )}

            {/* TAB 6: CAPITULO VI SANGRE Y HIELO */}
            {isChapter6Unlocked ? (
              <button
                type="button"
                onClick={() => handleSelectChapter(6)}
                className={`relative w-[88px] shrink-0 h-full rounded-[6px] border-2 flex flex-col items-center justify-center cursor-pointer transition-transform active:translate-y-0.5 px-1 ${
                  currentChapter === 6
                    ? 'mat-brass bg-[#E5A93B] border-[#2A1407] text-[#240F04] shadow-[inset_0_2px_0_#FDE68A,0_2px_0_#160702]'
                    : 'mat-wood-oak bg-[#4A2511] hover:bg-[#592D15] border-[#1B0A03] text-[#FDE68A] shadow-[inset_0_1px_0_#6B3A1E,0_2px_0_#140702]'
                }`}
                title="Capítulo VI: Sangre y Hielo"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO VI
                </span>
                <span
                  className={`text-[6px] font-bold uppercase leading-tight tracking-tight truncate max-w-full ${
                    currentChapter === 6 ? 'text-[#4A2511]' : 'text-[#E8CE9F]'
                  }`}
                >
                  SANGRE Y HIELO
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectChapter(6)}
                className="relative w-[88px] shrink-0 h-full rounded-[6px] border-2 mat-wood-dark bg-[#36190A] border-[#1B0A03] text-[#B08A5E] opacity-85 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_2px_0_#140702] flex flex-col items-center justify-center cursor-pointer px-1"
                title="Capítulo VI: Sangre y Hielo (Bloqueado)"
              >
                <span className="font-serif text-[7.5px] font-black uppercase leading-tight truncate max-w-full">
                  CAPITULO VI
                </span>
                <span className="flex items-center justify-center gap-0.5 max-w-full">
                  <span className="text-[6px] font-bold uppercase text-[#9C784E] leading-tight tracking-tight truncate">
                    SANGRE Y HIELO
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    draggable={false}
                    className="w-2.5 h-3 object-contain shrink-0 pointer-events-none"
                  />
                </span>
              </button>
            )}
              </>
            )}
            </div>
      </div>

      {/* 3. SCENIC WINDOW SPACER (Anclado al % de altura real del fondo 603×1080) */}
      <div className="relative z-10 w-full h-[19.35%] shrink-0 pointer-events-none" />

      {/* 4. MAIN CONTENT AREA ON WOODEN PLANKS (Contained cleanly inside carved side pillars) */}
      <div className="relative z-10 w-full flex-1 flex flex-col px-[8.5%] pb-2 overflow-hidden min-h-0">
        {/* PROGRESO DEL CAPITULO */}
        <div className="relative w-full rounded-[11px] p-2 sm:p-2.5 mat-wood-oak bg-[#4A2511] border-2 border-[#2A1407] shadow-[inset_0_2px_0_rgba(255,220,170,0.16),0_3px_0_#160702] flex items-center justify-between gap-2.5 shrink-0 my-1">
          <div className="flex-1 space-y-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] font-serif font-black text-[#fef3c7] tracking-wide uppercase [text-shadow:0_1px_0_#160702]">
              <span className="truncate">
                {isTome2
                  ? currentChapter === 5
                    ? 'PROGRESO CAPÍTULO V • TORRE DE LATRIA'
                    : currentChapter === 4
                    ? 'PROGRESO CAPÍTULO IV • MEHETIA'
                    : currentChapter === 3
                    ? 'PROGRESO CAPÍTULO III • GRAN TORRE'
                    : currentChapter === 2
                    ? 'PROGRESO CAPÍTULO II • SANTUARIO'
                    : 'PROGRESO CAPÍTULO I • BARRACÓN'
                  : currentChapter === 6
                  ? 'PROGRESO CAPÍTULO VI • SANGRE Y HIELO'
                  : currentChapter === 5
                  ? 'PROGRESO CAPÍTULO V • REINO DE LOS SUEÑOS'
                  : currentChapter === 4
                  ? 'PROGRESO CAPÍTULO IV • MANSIÓN FERTON'
                  : currentChapter === 3
                  ? 'PROGRESO CAPÍTULO III • MERCADO NEGRO'
                  : currentChapter === 2
                  ? 'PROGRESO CAPÍTULO II • LAS MINAS'
                  : 'PROGRESO CAPÍTULO I • ICESPEAR'}
              </span>
              <span className="font-mono text-[#f5d08a] text-[10px] shrink-0">
                {completedCount}/{totalCount}
              </span>
            </div>

            {/* Cel-Shaded Progress Bar */}
            <div className="relative w-full h-3.5 sm:h-4 rounded-full bg-[#2A1407] border-2 border-[#160702] p-0.5 overflow-hidden">
              <div
                className={`h-full rounded-full border-t border-white/30 ${
                  isTome2
                    ? currentChapter === 5
                      ? 'bg-[#9333EA]'
                      : currentChapter === 4
                      ? 'bg-[#B91C1C]'
                      : currentChapter === 3
                      ? 'bg-[#5B67B5]'
                      : currentChapter === 2
                      ? 'bg-[#1D8A5A]'
                      : 'bg-[#D46224]'
                    : currentChapter === 6
                    ? 'bg-[#2E7BB5]'
                    : currentChapter === 5
                    ? 'bg-[#C9528A]'
                    : currentChapter === 4
                    ? 'bg-[#E5A93B]'
                    : currentChapter === 3
                    ? 'bg-[#8A45B5]'
                    : currentChapter === 2
                    ? 'bg-[#1D8A5A]'
                    : 'bg-[#D46224]'
                } transition-all duration-500`}
                style={{ width: `${totalCount > 0 ? Math.min(100, (completedCount / totalCount) * 100) : 0}%` }}
              />
            </div>
          </div>

          {/* Treasure Chest in recessed slot */}
          <button
            type="button"
            onClick={handleClaimChest}
            className={`relative w-11 h-11 rounded-[9px] border-2 flex items-center justify-center shrink-0 cursor-pointer hover:brightness-110 active:translate-y-0.5 transition-all ${
              isChapterFullyCompleted
                ? 'mat-brass bg-[#E5A93B] border-[#2A1407] shadow-[inset_0_2px_0_#FDE68A,0_3px_0_#160702]'
                : 'mat-wood-dark bg-[#36190A] border-[#2A1407] shadow-[inset_0_2px_0_rgba(255,220,170,0.12),0_3px_0_#160702]'
            }`}
            title={
              isTome2
                ? currentChapter === 6
                  ? 'Cofre del Castillo de Boletaria'
                  : currentChapter === 5
                  ? 'Cofre de la Torre de Latria'
                  : currentChapter === 4
                  ? 'Cofre de la Ciudad Subterránea de Mehetia'
                  : currentChapter === 3
                  ? 'Cofre de la Gran Torre'
                  : currentChapter === 2
                  ? 'Cofre del Santuario'
                  : 'Cofre del Barracón Abandonado'
                : currentChapter === 6
                ? 'Cofre de Sangre y Hielo'
                : currentChapter === 5
                ? 'Cofre del Reino de los Sueños'
                : currentChapter === 4
                ? 'Cofre de la Mansión Ferton'
                : currentChapter === 3
                ? 'Cofre del Mercado Negro de Ferton'
                : currentChapter === 2
                ? 'Cofre de las Minas de Glimmerstone'
                : 'Cofre de Recompensas de Icespear'
            }
          >
            <img
              src={isChapterFullyCompleted ? '/assets/items/cofre_abierto.webp' : '/assets/items/cofre_cerrado.webp'}
              alt="Cofre"
              className="w-8 h-8 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]"
            />
          </button>
        </div>

        {/* MISSIONS LIST */}
        <div
          ref={scrollContainerRef}
          onPointerDown={handleContentPointerDown}
          onPointerMove={handleContentPointerMove}
          onPointerUp={handleContentPointerUp}
          onPointerCancel={handleContentPointerUp}
          onPointerLeave={handleContentPointerUp}
          className="w-full flex-1 overflow-y-auto no-scrollbar scroll-smooth flex flex-col gap-2.5 mt-1.5 pb-28 sm:pb-32 cursor-grab active:cursor-grabbing touch-pan-y"
        >
          {missions.length === 0 && (
            <div className="relative w-full rounded-xl overflow-hidden border-2 border-[#2A1407] mat-wood-oak px-4 py-6 text-center shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_3px_0_#160702] flex flex-col items-center justify-center space-y-2 mt-2">
              <h3 className="font-serif font-black text-sm text-[#fef3c7] tracking-wide">
                Capítulo I · Barracón Abandonado
              </h3>
              <p className="text-xs text-[#e8ce9f] leading-relaxed max-w-[260px]">
                Sin misiones disponibles de momento. Las incursiones en el barracón se desbloquearán próximamente.
              </p>
            </div>
          )}
          {missions.map((mission, idx) => {
            const isCompleted = isMissionCompleted(mission.id);
            // In chapter 2/3/4/5, first mission is automatically unlocked once Chapter is opened
            const isUnlocked =
              questProgress.allMissionsCompleted ||
              idx === 0 ||
              isMissionCompleted(missions[idx - 1].id) ||
              (missions[idx - 1].id === 'm6_puerta_laberinto' && isMissionCompleted('m6_cuevas_titan')) ||
              // En Mehetia, completar la entrada desbloquea tanto Sala II como Sala III (bifurcación)
              ((mission.id === 't2_c4_m2_sala_crawlers' || mission.id === 't2_c4_m3_sala_emissary') &&
                isMissionCompleted('t2_c4_m1_entrada_mehetia')) ||
              // Superar Sala II o Sala III abre paso a la Bossroom de Astraea y Garl Vinland
              (mission.id === 't2_c4_m4_astraea_vinland' &&
                (isMissionCompleted('t2_c4_m2_sala_crawlers') || isMissionCompleted('t2_c4_m3_sala_emissary'))) ||
              // En Castillo de Boletaria: M1 abre bifurcación Ala Izquierda (M2) y Ala Derecha (M3)
              ((mission.id === 't2_c6_m2_ala_izquierda_berbalangs' || mission.id === 't2_c6_m3_ala_derecha_demonio_hueso') &&
                isMissionCompleted('t2_c6_m1_recibidor_boletaria')) ||
              // Derrotar al Viejo Rey Allant (M4) abre tanto la Capilla de Dorian (M5) como el Corazón del Nexo (M6)
              ((mission.id === 't2_c6_m5_capilla_dorian' || mission.id === 't2_c6_m6_final_nexo_allant') &&
                isMissionCompleted('t2_c6_m4_viejo_rey_allant')) ||
              isCompleted;

            const isFertonMission = mission.id === 'm9_emboscada_ferton';
            const isCallejonHoggoblinsMission = mission.id === 'm10c_callejon_hoggoblins';
            const isBaronMansionMission = mission.id === 'm10d_mansion_baron';
            const isTabernaDuergarMission = mission.id === 'm10e_taberna_duergar';
            const isMansionFertonLlegadaMission = mission.id === 'm11_llegada_mansion_ferton';
            const isRecibidorMansionMission = mission.id === 'm12_recibidor_mansion_ferton';
            const isDurnikEscalerasMission = mission.id === 'm13_escaleras_durnik';
            const isPlantaIntermediaMansionMission = mission.id === 'm14_planta_intermedia_ferton';
            const isDespachoFertonMission = mission.id === 'm15_despacho_ferton';
            const isAudienciaBaronMission = mission.id === 'm16_audiencia_baron';
            const isDespertarSuenosMission = mission.id === 'm17_despertar_suenos';
            const isGorgonMazmorraMission = mission.id === 'm18_primera_camara_gorgon';
            const isAireMazmorraMission = mission.id === 'm19_segunda_camara_aire';
            const isBulezauMazmorraMission = mission.id === 'm20_tercera_camara_bulezau';
            const isColiseoSuenosMission = mission.id === 'm21_coliseo_suenos';
            const isCasaGabrielMission = mission.id === 'm21b_casa_gabriel';
            const isForzarPuertaMission = mission.id === 'm21c_forzar_puerta';
            const isVerdadGabrielMission = mission.id === 'm21d_verdad_gabriel';
            const isStoryMission =
              ((mission.isStory &&
                !isFertonMission &&
                !isCallejonHoggoblinsMission &&
                !isTabernaDuergarMission &&
                !isForzarPuertaMission &&
                !isRecibidorMansionMission &&
                !isDurnikEscalerasMission &&
                !isPlantaIntermediaMansionMission &&
                !isGorgonMazmorraMission &&
                !isAireMazmorraMission &&
                !isBulezauMazmorraMission) ||
                mission.id === 'm1_tirano' ||
                mission.id === 'm5_minas_historia');
            const earnedMissionStars = isCompleted
              ? Math.max(0, Math.min(3, questProgress.stars?.[mission.id] ?? 3))
              : 0;
            const isRoboMission = mission.id === 'm2_robo';
            const isBosqueMission = mission.id === 'm3_bosque';
            const isPuertasMission = mission.id === 'm4_puertas_selladas';
            const isLaberintoMission = mission.id === 'm6_puerta_laberinto';
            const isAldeaEpilogueMission = mission.id === 'm7_epilogo_aldea';

            // Una sola etiqueta por misión: Combate / Jefe / Historia / Minijuego.
            const isBossMission =
              mission.id === 'm1_tirano' ||
              mission.id === 'm4_puertas_selladas' ||
              mission.id === 'm10_hobgoblin_boss' ||
              mission.id === 'm13_escaleras_durnik' ||
              mission.id === 'm18_primera_camara_gorgon' ||
              mission.id === 'm19_segunda_camara_aire' ||
              mission.id === 'm20_tercera_camara_bulezau' ||
              mission.id === 'm22_cryovain_final' ||
              mission.id === 't2_c1_m4_arana_acorazada' ||
              mission.id === 't2_c2_m1_ten_piedad' ||
              mission.id === 't2_c3_m5_caballero_torre' ||
              mission.id === 't2_c4_m4_astraea_vinland' ||
              mission.id === 't2_c5_m5_ostrava_corazon' ||
              mission.id === 't2_c6_m4_viejo_rey_allant' ||
              mission.id === 't2_c6_m6_final_nexo_allant';
            // Misiones que son escena narrativa (cinemática) y no un combate.
            const isCinematicMission =
              isLaberintoMission ||
              isBaronMansionMission ||
              isMansionFertonLlegadaMission ||
              isDespachoFertonMission ||
              isAudienciaBaronMission ||
              isDespertarSuenosMission ||
              isColiseoSuenosMission ||
              isCasaGabrielMission ||
              isVerdadGabrielMission ||
              isAldeaEpilogueMission ||
              mission.id === 'm10b_encuentro_chispo' ||
              mission.id === 't2_c1_m5_carreta_cid' ||
              mission.id === 't2_c4_m1_entrada_mehetia' ||
              mission.id === 't2_c6_m5_capilla_dorian';
            const missionTypeLabel: 'Combate' | 'Jefe' | 'Historia' | 'Minijuego' =
              isTabernaDuergarMission || isForzarPuertaMission
                ? 'Minijuego'
                : isBossMission
                ? 'Jefe'
                : isCinematicMission
                ? 'Historia'
                : 'Combate';

            if (isCompleted || isUnlocked) {
              return (
                <div
                  key={mission.id}
                  onClick={() => handleLaunchMission(mission, false)}
                  className="group relative w-full min-h-[96px] sm:min-h-[100px] rounded-[11px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center px-2.5 sm:px-3 py-2 shrink-0 cursor-pointer hover:-translate-y-0.5 hover:brightness-[1.03] active:translate-y-0.5 transition-all"
                >
                  {/* Marco interior de pergamino y remaches de latón estilo cartoony */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                  />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
                  <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />

                  <div className="relative z-10 w-[62px] h-[62px] sm:w-[66px] sm:h-[66px] rounded-[9px] overflow-hidden mat-iron bg-[#3A3539] border-2 border-[#2A1407] shrink-0 shadow-[inset_0_2px_0_#1E1B1E,0_2px_0_#160702] flex items-center justify-center p-1">
                    <img
                      src={mission.portrait}
                      alt={mission.title}
                      className={`w-full h-full object-contain pointer-events-none select-none transition-transform duration-300 ${
                        mission.portraitClass || 'scale-100 object-contain'
                      }`}
                    />
                  </div>
                  <div className="relative z-10 flex-1 min-w-0 pl-2.5 pr-1.5 flex flex-col justify-center space-y-0.5">
                    <div className="flex flex-col items-start gap-1">
                      <h4 className="max-w-full font-serif font-black text-[12px] sm:text-[12.5px] text-[#281004] truncate leading-tight">
                        {mission.title}
                      </h4>
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] border font-sans font-black text-[7px] uppercase tracking-wide leading-none shadow-[0_1px_0_#160702] ${
                          missionTypeLabel === 'Jefe'
                            ? 'mat-crimson border-[#2A0B07] text-[#fef3c7]'
                            : missionTypeLabel === 'Historia'
                            ? 'mat-wood-oak border-[#2A1407] text-[#fef3c7]'
                            : missionTypeLabel === 'Minijuego'
                            ? 'mat-emerald border-[#103824] text-white'
                            : 'mat-terracotta border-[#2A1407] text-white'
                        }`}
                      >
                        {missionTypeLabel}
                      </span>
                    </div>
                    <p className="text-[9px] sm:text-[9.5px] text-[#4A2511] leading-snug font-semibold line-clamp-2">
                      {mission.description}
                    </p>
                    <span
                      className={`text-[9px] sm:text-[9.5px] font-black tracking-wide leading-none pt-0.5 ${getDifficultyColor(
                        mission.difficulty
                      )}`}
                    >
                      {mission.difficulty}
                    </span>
                  </div>

                  {/* Action Buttons: COMBATE / HISTORIA, and if completed: AUTO-REPEAT (BARRIDO ASTRAL) */}
                  <div className="relative z-10 flex flex-col items-center justify-center shrink-0 pl-0.5 space-y-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLaunchMission(mission, false);
                      }}
                      className="w-[80px] sm:w-[84px] py-1.5 px-1.5 rounded-[8px] border-2 border-[#2A1407] mat-terracotta shadow-[inset_0_2px_0_rgba(255,240,210,0.28),0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                      title={
                        isForzarPuertaMission
                          ? 'Forzar la puerta'
                          : isTabernaDuergarMission
                          ? 'Entrar al concurso'
                          : 'Entrar a combate'
                      }
                    >
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((starIdx) => (
                          <img
                            key={starIdx}
                            src={
                              earnedMissionStars >= starIdx
                                ? '/assets/items/estrella_mejora.webp'
                                : '/assets/items/estrella_bronce.webp'
                            }
                            alt=""
                            className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain drop-shadow"
                          />
                        ))}
                      </div>
                      <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.8)] leading-tight">
                        {isForzarPuertaMission
                          ? 'FORZAR'
                          : isTabernaDuergarMission
                          ? 'CONCURSO'
                          : isStoryMission
                          ? 'HISTORIA'
                          : 'COMBATE'}
                      </span>
                    </button>

                    {/* Secondary Action Row: VER and/or AUTO (BARRIDO ASTRAL) */}
                    {(() => {
                      const hasStoryBtn =
                        mission.isStory ||
                        mission.id === 'm1_tirano' ||
                        mission.id === 'm2_robo' ||
                        mission.id === 'm3_bosque' ||
                        mission.id === 'm4_puertas_selladas' ||
                        mission.id === 'm5_minas_historia' ||
                        mission.id === 'm8_intro_capitulo3' ||
                        mission.id === 'm9_emboscada_ferton' ||
                        mission.id === 'm10_hobgoblin_boss' ||
                        mission.id === 'm10b_encuentro_chispo' ||
                        mission.id === 'm10c_callejon_hoggoblins' ||
                        mission.id === 'm10d_mansion_baron' ||
                        mission.id === 'm10e_taberna_duergar' ||
                        mission.id === 'm11_llegada_mansion_ferton' ||
                        mission.id === 'm12_recibidor_mansion_ferton' ||
                        mission.id === 'm13_escaleras_durnik' ||
                        mission.id === 'm14_planta_intermedia_ferton' ||
                        mission.id === 'm15_despacho_ferton' ||
                        mission.id === 'm16_audiencia_baron' ||
                        mission.id === 'm17_despertar_suenos' ||
                        mission.id === 'm18_primera_camara_gorgon' ||
                        mission.id === 'm19_segunda_camara_aire' ||
                        mission.id === 'm20_tercera_camara_bulezau' ||
                        mission.id === 'm21_coliseo_suenos' ||
                        mission.id === 'm21b_casa_gabriel' ||
                        mission.id === 'm21c_forzar_puerta' ||
                        mission.id === 'm21d_verdad_gabriel' ||
                        mission.id === 't2_c5_m1_latria_planta1' ||
                        mission.id === 't2_c5_m2_latria_planta2' ||
                        mission.id === 't2_c5_m3_latria_planta3' ||
                        mission.id === 't2_c5_m4_latria_planta4' ||
                        mission.id === 't2_c5_m5_ostrava_corazon' ||
                        mission.id === 't2_c6_m1_recibidor_boletaria' ||
                        mission.id === 't2_c6_m2_ala_izquierda_berbalangs' ||
                        mission.id === 't2_c6_m3_ala_derecha_demonio_hueso' ||
                        mission.id === 't2_c6_m4_viejo_rey_allant' ||
                        mission.id === 't2_c6_m5_capilla_dorian' ||
                        mission.id === 't2_c6_m6_final_nexo_allant';

                      if (
                        hasStoryBtn &&
                        isCompleted &&
                        (mission.id === 'm10d_mansion_baron' ||
                          mission.id === 'm10e_taberna_duergar' ||
                          mission.id === 'm11_llegada_mansion_ferton' ||
                          mission.id === 'm15_despacho_ferton' ||
                          mission.id === 'm16_audiencia_baron' ||
                          mission.id === 'm17_despertar_suenos' ||
                          mission.id === 'm21_coliseo_suenos' ||
                          mission.id === 'm21b_casa_gabriel' ||
                          mission.id === 'm21c_forzar_puerta' ||
                          mission.id === 'm21d_verdad_gabriel' ||
                          mission.id === 't2_c1_m5_carreta_cid' ||
                          mission.id === 't2_c6_m5_capilla_dorian')
                      ) {
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLaunchMission(mission, true);
                            }}
                            className="w-[80px] sm:w-[84px] py-1 px-2 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center"
                            title="Volver a ver cinemática"
                          >
                            VER
                          </button>
                        );
                      }

                      if (hasStoryBtn && isCompleted) {
                        return (
                          <div className="flex items-center gap-1 w-[80px] sm:w-[84px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLaunchMission(mission, true);
                              }}
                              className="flex-1 py-1 px-1 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center truncate"
                              title="Ver historia"
                            >
                              VER
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sound.playSFX('click');
                                setAutoRepeatMission(mission);
                              }}
                              className="flex-1 py-1 px-1 rounded-[6px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[7.5px] font-black uppercase tracking-tight shadow-[0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-0.5"
                              title="Repetir automáticamente con Fragmentos Astrales (10✦)"
                            >
                              <img
                                src="/assets/items/fragmento_astral.webp"
                                alt=""
                                className="w-2.5 h-2.5 object-contain shrink-0"
                              />
                              <span>AUTO</span>
                            </button>
                          </div>
                        );
                      }

                      if (isCompleted && !hasStoryBtn) {
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSFX('click');
                              setAutoRepeatMission(mission);
                            }}
                            className="w-[80px] sm:w-[84px] py-1 px-1 rounded-[6px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[8px] font-black uppercase tracking-wider shadow-[0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1 group"
                            title="Repetir automáticamente con Fragmentos Astrales (10✦)"
                          >
                            <img
                              src="/assets/items/fragmento_astral.webp"
                              alt=""
                              className="w-3 h-3 object-contain shrink-0 group-hover:scale-110 transition-transform"
                            />
                            <span>AUTO ✦10</span>
                          </button>
                        );
                      }

                      if (hasStoryBtn && !isCompleted) {
                        return (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLaunchMission(mission, true);
                            }}
                            className="w-[80px] sm:w-[84px] py-1 px-2 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center"
                            title="Ver historia"
                          >
                            VER
                          </button>
                        );
                      }

                      return null;
                    })()}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={mission.id}
                className="relative w-full min-h-[84px] rounded-[11px] overflow-hidden flex items-center px-2.5 sm:px-3 py-2 mat-wood-dark bg-[#36190A] border-2 border-[#2A1407] opacity-90 shrink-0 shadow-[inset_0_1px_0_rgba(255,220,170,0.08),0_3px_0_#160702]"
              >
                <div className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-[8px] overflow-hidden mat-iron bg-[#2A2629] border-2 border-[#1B0A03] shrink-0 flex items-center justify-center">
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    className="w-5.5 h-6 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]"
                  />
                </div>
                <div className="relative flex-1 min-w-0 pl-2.5 flex flex-col justify-center space-y-0.5">
                  <h4 className="font-serif font-black text-xs sm:text-[12.5px] text-[#e8ce9f] truncate">
                    {mission.title}
                  </h4>
                  <p className="text-[9px] sm:text-[9.5px] text-[#c8a471] font-medium line-clamp-1">
                    {mission.description}
                  </p>
                </div>
                <div className="relative flex items-center gap-1 pr-1 shrink-0">
                  <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-[#fca5a5]">
                    BLOQUEADO
                  </span>
                  <img
                    src="/assets/items/CANDADO.webp"
                    alt="Bloqueado"
                    className="w-4 h-4.5 object-contain"
                  />
                </div>
              </div>
            );
          })}

          {/* REJUGABILIDAD DE CAPÍTULO: dificultad Normal y Difícil */}
          {(() => {
            const replayableIds = new Set([
              'm2_robo', 'm3_bosque', 'm4_puertas_selladas', 'm3_cuevas_rojo',
              'm4_cuevas_azul', 'm5_cuevas_zancudo', 'm9_emboscada_ferton',
              'm10_hobgoblin_boss', 'm10c_callejon_hoggoblins',
              'm12_recibidor_mansion_ferton', 'm13_escaleras_durnik',
              'm14_planta_intermedia_ferton', 'm18_primera_camara_gorgon',
              'm19_segunda_camara_aire', 'm20_tercera_camara_bulezau',
              'm22_cryovain_final', 't2_c1_m1_trincheras_nomuertos',
              't2_c1_m2_jauria_salas', 't2_c1_m3_custodios_anillo',
              't2_c1_m4_arana_acorazada', 't2_c2_m1_ten_piedad',
              't2_c3_m1_pantano_groffs', 't2_c3_m2_celdas_quasits',
              't2_c3_m3_jauria_howlers', 't2_c3_m4_patio_asedio',
              't2_c3_m5_caballero_torre',
              't2_c4_m2_sala_crawlers', 't2_c4_m3_sala_emissary',
              't2_c4_m4_astraea_vinland',
              't2_c5_m1_latria_planta1', 't2_c5_m2_latria_planta2',
              't2_c5_m3_latria_planta3', 't2_c5_m4_latria_planta4',
              't2_c5_m5_ostrava_corazon',
              't2_c6_m1_recibidor_boletaria', 't2_c6_m2_ala_izquierda_berbalangs',
              't2_c6_m3_ala_derecha_demonio_hueso', 't2_c6_m4_viejo_rey_allant',
              't2_c6_m6_final_nexo_allant',
            ]);
            const replayMissions = missions.filter((mission) => replayableIds.has(mission.id));
            const tierDone = (tier: 2 | 3) => replayMissions.length > 0 && replayMissions.every((mission) =>
              questProgress.completedMissions.includes(tier === 2 ? `${mission.id}__normal` : `${mission.id}__hard`)
            );
            const showNormal = isChapterFullyCompleted && replayMissions.length > 0;
            const showHard = showNormal && tierDone(2);
            const renderTier = (tier: 2 | 3) => (
              <React.Fragment key={tier}>
                <div className="mt-2 rounded-[11px] border-2 border-[#2A1407] mat-wood-oak px-3 py-2 flex items-center justify-between gap-2 shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_3px_0_#160702] shrink-0">
                  <h3 className={`font-serif font-black text-xs sm:text-sm uppercase tracking-wider [text-shadow:0_1px_0_#160702] ${tier === 2 ? 'text-[#f5d08a]' : 'text-[#fca5a5]'}`}>
                    {tier === 2 ? 'Nueva dificultad · Normal' : 'Nueva dificultad · Difícil'}
                  </h3>
                  <span className="text-[8.5px] sm:text-[9px] font-mono text-[#e8ce9f] shrink-0">
                    {tier === 2 ? '150% PV · 125% ATQ · 120% DEF' : '200% PV · 150% ATQ · 140% DEF'}
                  </span>
                </div>
                {replayMissions.map((mission) => {
                  const progressId = tier === 2 ? `${mission.id}__normal` : `${mission.id}__hard`;
                  const done = questProgress.completedMissions.includes(progressId);
                  const earnedTierStars = done
                    ? Math.max(0, Math.min(3, questProgress.stars?.[progressId] ?? 3))
                    : 0;
                  const isBossMission =
                    mission.id === 'm4_puertas_selladas' ||
                    mission.id === 'm10_hobgoblin_boss' ||
                    mission.id === 'm13_escaleras_durnik' ||
                    mission.id === 'm18_primera_camara_gorgon' ||
                    mission.id === 'm19_segunda_camara_aire' ||
                    mission.id === 'm20_tercera_camara_bulezau' ||
                    mission.id === 'm22_cryovain_final' ||
                    mission.id === 't2_c1_m4_arana_acorazada' ||
                    mission.id === 't2_c2_m1_ten_piedad' ||
                    mission.id === 't2_c3_m5_caballero_torre' ||
                    mission.id === 't2_c4_m4_astraea_vinland' ||
                    mission.id === 't2_c5_m5_ostrava_corazon' ||
                    mission.id === 't2_c6_m4_viejo_rey_allant' ||
                    mission.id === 't2_c6_m6_final_nexo_allant';
                  const missionTypeLabel: 'Combate' | 'Jefe' = isBossMission ? 'Jefe' : 'Combate';
                  const hasStoryBtn =
                    mission.isStory ||
                    mission.id === 'm2_robo' ||
                    mission.id === 'm3_bosque' ||
                    mission.id === 'm4_puertas_selladas' ||
                    mission.id === 'm9_emboscada_ferton' ||
                    mission.id === 'm10_hobgoblin_boss' ||
                    mission.id === 'm10c_callejon_hoggoblins' ||
                    mission.id === 'm12_recibidor_mansion_ferton' ||
                    mission.id === 'm13_escaleras_durnik' ||
                    mission.id === 'm14_planta_intermedia_ferton' ||
                    mission.id === 'm18_primera_camara_gorgon' ||
                    mission.id === 'm19_segunda_camara_aire' ||
                    mission.id === 'm20_tercera_camara_bulezau' ||
                    mission.id === 't2_c5_m1_latria_planta1' ||
                    mission.id === 't2_c5_m2_latria_planta2' ||
                    mission.id === 't2_c5_m3_latria_planta3' ||
                    mission.id === 't2_c5_m4_latria_planta4' ||
                    mission.id === 't2_c5_m5_ostrava_corazon' ||
                    mission.id === 't2_c6_m1_recibidor_boletaria' ||
                    mission.id === 't2_c6_m2_ala_izquierda_berbalangs' ||
                    mission.id === 't2_c6_m3_ala_derecha_demonio_hueso' ||
                    mission.id === 't2_c6_m4_viejo_rey_allant' ||
                    mission.id === 't2_c6_m6_final_nexo_allant';

                  return (
                    <div
                      key={progressId}
                      onClick={() => handleLaunchMission(mission, false, tier)}
                      className="group relative w-full min-h-[96px] sm:min-h-[100px] rounded-[11px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_0_2px_0_#FFF6E5,0_3px_0_#160702] flex items-center px-2.5 sm:px-3 py-2 shrink-0 cursor-pointer hover:-translate-y-0.5 hover:brightness-[1.03] active:translate-y-0.5 transition-all"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-[#C89F68]/75 z-0"
                      />
                      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
                      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-20" />

                      <div className="relative z-10 w-[62px] h-[62px] sm:w-[66px] sm:h-[66px] rounded-[9px] overflow-hidden mat-iron bg-[#3A3539] border-2 border-[#2A1407] shrink-0 shadow-[inset_0_2px_0_#1E1B1E,0_2px_0_#160702] flex items-center justify-center p-1">
                        <img
                          src={mission.portrait}
                          alt={mission.title}
                          className={`w-full h-full object-contain pointer-events-none select-none transition-transform duration-300 ${
                            mission.portraitClass || 'scale-100 object-contain'
                          }`}
                        />
                      </div>

                      <div className="relative z-10 flex-1 min-w-0 pl-2.5 pr-1.5 flex flex-col justify-center space-y-0.5">
                        <div className="flex flex-col items-start gap-1">
                          <h4 className="max-w-full font-serif font-black text-[12px] sm:text-[12.5px] text-[#281004] truncate leading-tight">
                            {mission.title}
                          </h4>
                          <span
                            className={`px-1.5 py-0.5 rounded-[4px] border font-sans font-black text-[7px] uppercase tracking-wide leading-none shadow-[0_1px_0_#160702] ${
                              missionTypeLabel === 'Jefe'
                                ? 'mat-crimson border-[#2A0B07] text-[#fef3c7]'
                                : 'mat-terracotta border-[#2A1407] text-white'
                            }`}
                          >
                            {missionTypeLabel}
                          </span>
                        </div>
                        <p className="text-[9px] sm:text-[9.5px] text-[#4A2511] leading-snug font-semibold line-clamp-2">
                          {mission.description}
                        </p>
                        <span
                          className={`text-[9px] sm:text-[9.5px] font-black tracking-wide leading-none pt-0.5 ${
                            tier === 2 ? getDifficultyColor('Normal') : getDifficultyColor('Dificil')
                          }`}
                        >
                          {tier === 2 ? 'Normal' : 'Difícil'}
                        </span>
                      </div>

                      <div className="relative z-10 flex flex-col items-center justify-center shrink-0 pl-0.5 space-y-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLaunchMission(mission, false, tier);
                          }}
                          className="w-[80px] sm:w-[84px] py-1.5 px-1.5 rounded-[8px] border-2 border-[#2A1407] mat-terracotta shadow-[inset_0_2px_0_rgba(255,240,210,0.28),0_2px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5"
                          title={tier === 2 ? 'Entrar a combate (Normal)' : 'Entrar a combate (Difícil)'}
                        >
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3].map((starIdx) => (
                              <img
                                key={starIdx}
                                src={
                                  earnedTierStars >= starIdx
                                    ? '/assets/items/estrella_mejora.webp'
                                    : '/assets/items/estrella_bronce.webp'
                                }
                                alt=""
                                className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain drop-shadow"
                              />
                            ))}
                          </div>
                          <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.8)] leading-tight">
                            COMBATE
                          </span>
                        </button>

                        {hasStoryBtn && done && (
                          <div className="flex items-center gap-1 w-[80px] sm:w-[84px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLaunchMission(mission, true);
                              }}
                              className="flex-1 py-1 px-1 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center truncate"
                              title="Ver historia"
                            >
                              VER
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                sound.playSFX('click');
                                setAutoRepeatMission({ ...mission, difficulty: tier === 2 ? 'Normal' : 'Dificil' });
                              }}
                              className="flex-1 py-1 px-1 rounded-[6px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[7.5px] font-black uppercase tracking-tight shadow-[0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-0.5"
                              title="Repetir automáticamente con Fragmentos Astrales (10✦)"
                            >
                              <img
                                src="/assets/items/fragmento_astral.webp"
                                alt=""
                                className="w-2.5 h-2.5 object-contain shrink-0"
                              />
                              <span>AUTO</span>
                            </button>
                          </div>
                        )}

                        {!hasStoryBtn && done && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playSFX('click');
                              setAutoRepeatMission({ ...mission, difficulty: tier === 2 ? 'Normal' : 'Dificil' });
                            }}
                            className="w-[80px] sm:w-[84px] py-1 px-1 rounded-[6px] border-2 border-[#103824] mat-emerald hover:brightness-110 text-white text-[8px] font-black uppercase tracking-wider shadow-[0_2px_0_#0A2216] active:translate-y-0.5 transition-all cursor-pointer flex items-center justify-center gap-1 group"
                            title="Repetir automáticamente con Fragmentos Astrales (10✦)"
                          >
                            <img
                              src="/assets/items/fragmento_astral.webp"
                              alt=""
                              className="w-3 h-3 object-contain shrink-0 group-hover:scale-110 transition-transform"
                            />
                            <span>AUTO ✦10</span>
                          </button>
                        )}

                        {hasStoryBtn && !done && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLaunchMission(mission, true);
                            }}
                            className="w-[80px] sm:w-[84px] py-1 px-2 rounded-[6px] border-2 border-[#2A1407] mat-wood-oak hover:brightness-110 text-[#fef3c7] text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-all cursor-pointer text-center"
                            title="Ver historia"
                          >
                            VER
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </React.Fragment>
            );
            return <>{showNormal && renderTier(2)}{showHard && renderTier(3)}</>;
          })()}
        </div>
      </div>

      {/* 5. CHEST REWARD MODAL (Pergamino Cartoony) */}
      {showChestModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setShowChestModal(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-4 select-none"
        >
          <div className="relative w-full max-w-[356px] h-[min(64vh,364px)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]">
            <img
              src="/assets/ui/rates_parchment_scroll.webp"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
            />
            <button
              type="button"
              onClick={() => {
                sound.playSFX('click');
                setShowChestModal(false);
              }}
              aria-label="Cerrar cofre"
              className="absolute top-[11.2%] right-[7.8%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]"
              />
            </button>

            <div className="absolute inset-x-[9.6%] top-[12.6%] bottom-[12.8%] flex flex-col items-center justify-center gap-2.5 text-center text-[#2b1003]">
              <div className="flex flex-col items-center">
                <div className="w-14 h-14 rounded-xl mat-wood-dark border-2 border-[#2A1407] flex items-center justify-center p-1.5 shadow-[inset_0_2px_0_rgba(255,220,170,0.14),0_3px_0_#160702]">
                  <img
                    src="/assets/items/cofre_abierto.webp"
                    alt="Cofre de Recompensas"
                    className="w-full h-full object-contain"
                  />
                </div>

                <h3 className="mt-1.5 font-serif font-black text-[15px] uppercase text-[#4c240c] leading-tight">
                  {isTome2
                    ? currentChapter === 6
                      ? '¡Cofre del Castillo de Boletaria!'
                      : currentChapter === 5
                      ? '¡Cofre de la Torre de Latria!'
                      : currentChapter === 4
                      ? '¡Cofre de Mehetia!'
                      : currentChapter === 3
                      ? '¡Cofre de la Gran Torre!'
                      : currentChapter === 2
                      ? '¡Cofre del Santuario!'
                      : '¡Cofre del Barracón!'
                    : currentChapter === 6
                    ? '¡Cofre de Sangre y Hielo!'
                    : currentChapter === 5
                    ? '¡Cofre del Reino de los Sueños!'
                    : currentChapter === 4
                    ? '¡Cofre de la Mansión Ferton!'
                    : currentChapter === 3
                    ? '¡Cofre del Campamento Orco!'
                    : currentChapter === 2
                    ? '¡Cofre de Glimmerstone!'
                    : '¡Cofre de Icespear!'}
                </h3>
              </div>

              <div className="w-full px-3 py-2 rounded-lg mat-parchment-inset border-2 border-[#C8A471]">
                <p className="text-[11px] font-semibold text-[#3f1d08] leading-snug">
                  {isTome2 && totalCount === 0
                    ? 'Las misiones del Capítulo I: Barracón Abandonado estarán disponibles próximamente. ¡Completa el capítulo cuando lleguen para abrir este cofre!'
                    : currentChapter === 5 && totalCount === 0
                    ? 'Las misiones del Capítulo V: El Reino de los Sueños estarán disponibles próximamente. ¡Completa el capítulo cuando lleguen para abrir este cofre!'
                    : isChapterFullyCompleted
                    ? `¡Has completado con éxito todas las misiones del Capítulo ${
                        currentChapter === 6
                          ? 'VI'
                          : currentChapter === 5
                          ? 'V'
                          : currentChapter === 4
                          ? 'IV'
                          : currentChapter === 3
                          ? 'III'
                          : currentChapter === 2
                          ? 'II'
                          : 'I'
                      }! Recompensas entregadas a tu bastión:`
                    : `Avanza y supera las misiones del Capítulo ${
                        currentChapter === 6
                          ? 'VI'
                          : currentChapter === 5
                          ? 'V'
                          : currentChapter === 4
                          ? 'IV'
                          : currentChapter === 3
                          ? 'III'
                          : currentChapter === 2
                          ? 'II'
                          : 'I'
                      } para reclamar el botín completo (${completedCount}/${totalCount}).`}
                </p>
              </div>

              {isChapterFullyCompleted ? (
                <div className="w-full flex items-center justify-center gap-4 py-2 rounded-lg mat-wood-oak border-2 border-[#2A1407] text-[#fef3c7]">
                  <div className="flex items-center gap-1.5 text-xs font-black font-mono">
                    <span>
                      +{isTome2 ? (currentChapter === 6 ? '120,000' : currentChapter === 5 ? '80,000' : currentChapter === 4 ? '65,000' : currentChapter === 3 ? '50,000' : currentChapter === 2 ? '35,000' : '25,000') : currentChapter === 6 ? '100,000' : currentChapter === 5 ? '60,000' : currentChapter === 4 ? '45,000' : currentChapter === 3 ? '35,000' : currentChapter === 2 ? '25,000' : '15,000'}
                    </span>
                    <img src="/assets/items/moneda_de_moonhaven.webp" alt="Oro" className="w-4 h-4 object-contain" />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-black font-mono">
                    <span>+{isTome2 ? (currentChapter === 6 ? '3,500' : currentChapter === 5 ? '2,500' : currentChapter === 4 ? '2,000' : currentChapter === 3 ? '1,600' : currentChapter === 2 ? '1,200' : '1,000') : currentChapter === 6 ? '3,000' : currentChapter === 5 ? '2,000' : currentChapter === 4 ? '1,500' : currentChapter === 3 ? '1,200' : currentChapter === 2 ? '800' : '500'}</span>
                    <img src="/assets/items/gema_del_recuerdo.webp" alt="Gemas" className="w-4 h-4 object-contain" />
                  </div>
                </div>
              ) : (
                <div className="w-full py-2 px-3 rounded-lg mat-parchment-inset border-2 border-[#C8A471] text-[10.5px] text-[#4c240c] font-mono font-bold">
                  {isTome2
                    ? currentChapter === 6
                      ? 'Recompensa final: +120,000 Oro, +3,500 Gemas y La Marca de los Demonios'
                      : currentChapter === 5
                      ? 'Recompensa final: +80,000 Oro, +2,500 Gemas y Sello del Corazón de Latria'
                      : currentChapter === 4
                      ? 'Recompensa final: +65,000 Oro, +2,000 Gemas, ×4 Cristales Rojizos y Sello de Mehetia'
                      : currentChapter === 3
                      ? 'Recompensa final: +50,000 Oro, +1,600 Gemas y Blasón Alado de la Gran Torre'
                      : currentChapter === 2
                      ? 'Recompensa final: +35,000 Oro, +1,200 Gemas y Relicario del Santuario'
                      : 'Recompensa final: +25,000 Oro, +1,000 Gemas y Reliquia del Barracón'
                    : currentChapter === 6
                    ? 'Recompensa final: +100,000 Oro, +3,000 Gemas y 5x Escamas de Cryovain'
                    : currentChapter === 5
                    ? 'Recompensa final: +60,000 Oro y +2,000 Gemas'
                    : currentChapter === 4
                    ? 'Recompensa final: +45,000 Oro, +1,500 Gemas y Lacre Dorado'
                    : currentChapter === 3
                    ? 'Recompensa final: +35,000 Oro, +1,200 Gemas y Estandarte Orco'
                    : currentChapter === 2
                    ? 'Recompensa final: +25,000 Oro, +800 Gemas y Veta de Plata'
                    : 'Recompensa final: +15,000 Oro y +500 Gemas'}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setShowChestModal(false);
                }}
                className="w-full py-2.5 mat-brass border-2 border-[#2A1407] text-[#2b1003] font-serif font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[inset_0_2px_0_rgba(255,248,220,0.45),0_3px_0_#160702] hover:brightness-110 active:translate-y-0.5 transition-all"
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Astral Fragment Auto-Repeat Modal */}
      {autoRepeatMission && (
        <AutoRepeatModal
          mission={autoRepeatMission}
          onClose={() => setAutoRepeatMission(null)}
        />
      )}
    </div>
  );
};
