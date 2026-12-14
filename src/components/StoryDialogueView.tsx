import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useGame } from '../context/GameContext';
import { sound } from '../services/soundService';
import { launchConfetti } from '../utils/confetti';
import { safeStorage } from '../utils/storage';
import {
  speakRoboticMidasAlert,
  speakRoboticMidasGolemsAlert,
  speakRoboticMidasV3Alert,
  speakRoboticMidasCap3ErrorAlert,
  speakRoboticMidasCap4FeywildAlert,
  speakRoboticMidasCap5ExtractionAlert,
  speakRoboticMidasCap5SurpriseAlert,
  speakRoboticMidasCap5FinalPhaseAlert,
  speakRoboticMidasCap6SurpriseStartAlert,
  stopRoboticMidasAlert,
  playDungeonMorphV2Sfx,
  playDungeonMorphV3Sfx,
  playDungeonMorphV4Sfx,
  playDungeonMorphV5FeywildSfx,
  playDungeonMorphV6NucleoSfx,
  playMidasScreamCollapseSfx,
  playMidasGoldenExtractionSfx,
  playMidasCorruptionMergeSfx,
  playMidasSoulReincarnationSfx,
  playMidasHellBanishSfx,
} from '../utils/roboticVoice';
import { SPRITE_POSE_SCALE } from '../data/spriteContentRatio';
import {
  PERSEO_QUEST_TOME_ID,
  PERSEO_M1_ID,
  PERSEO_M1_EPILOGUE_ID,
  PERSEO_M2_ID,
  PERSEO_M2_EPILOGUE_ID,
  PERSEO_M3_ID,
  PERSEO_M3_EPILOGUE_ID,
  STORY_PERSEO_M1_INTRO_DIALOGUE,
  STORY_PERSEO_M1_EPILOGUE_DIALOGUE,
  STORY_PERSEO_M2_INTRO_DIALOGUE,
  STORY_PERSEO_M2_EPILOGUE_DIALOGUE,
  STORY_PERSEO_M3_INTRO_DIALOGUE,
  STORY_PERSEO_M3_EPILOGUE_DIALOGUE,
} from '../data/perseoStoryData';
import {
  MEHETIA_M1_ID,
  MEHETIA_M4_ID,
  MEHETIA_M4_EPILOGUE_GARL_SUICIDE_ID,
  MEHETIA_M4_EPILOGUE_ASTRAEA_SUICIDE_ID,
  STORY_MEHETIA_M1_ENTRADA_DIALOGUE,
  STORY_MEHETIA_M4_BOSS_INTRO_DIALOGUE,
  STORY_MEHETIA_M4_EPILOGUE_GARL_SUICIDE_DIALOGUE,
  STORY_MEHETIA_M4_EPILOGUE_ASTRAEA_SUICIDE_DIALOGUE,
} from '../data/mehetiaStoryData';
import {
  LATRIA_P1_ID,
  LATRIA_P2_ID,
  LATRIA_P3_ID,
  LATRIA_P4_ID,
  LATRIA_P5_BOSS_ID,
  LATRIA_P5_PHASE2_CINEMATIC_ID,
  LATRIA_P5_BOSS_P2_ID,
  LATRIA_P5_EPILOGUE_ID,
  STORY_LATRIA_P1_INTRO_DIALOGUE,
  STORY_LATRIA_P2_INTRO_DIALOGUE,
  STORY_LATRIA_P3_INTRO_DIALOGUE,
  STORY_LATRIA_P4_INTRO_DIALOGUE,
  STORY_LATRIA_P5_OSTRAVA_INTRO_DIALOGUE,
  STORY_LATRIA_P5_OSTRAVA_PHASE2_CINEMATIC,
  STORY_LATRIA_P5_OSTRAVA_EPILOGUE_DIALOGUE,
} from '../data/latriaStoryData';
import {
  BOLETARIA_M1_RECIBIDOR_ID,
  BOLETARIA_M2_BERBALANGS_ID,
  BOLETARIA_M3_DEMONIO_HUESO_ID,
  BOLETARIA_M4_ALLANT_ID,
  BOLETARIA_M4_ALLANT_EPILOGUE_ID,
  BOLETARIA_M5_DORIAN_ID,
  BOLETARIA_M6_FINAL_NEXO_ID,
  BOLETARIA_M6_FINAL_NEXO_EPILOGUE_ID,
  STORY_BOLETARIA_M1_RECIBIDOR_DIALOGUE,
  STORY_BOLETARIA_M2_BERBALANGS_DIALOGUE,
  STORY_BOLETARIA_M3_DEMONIO_HUESO_DIALOGUE,
  STORY_BOLETARIA_M4_ALLANT_INTRO_DIALOGUE,
  STORY_BOLETARIA_M4_ALLANT_EPILOGUE_DIALOGUE,
  STORY_BOLETARIA_M5_DORIAN_DIALOGUE,
  STORY_BOLETARIA_M6_FINAL_NEXO_INTRO_DIALOGUE,
  STORY_BOLETARIA_M6_FINAL_NEXO_EPILOGUE_DIALOGUE,
} from '../data/boletariaCastleStoryData';
import { LatriaHeartAmbientOverlay, OstravaPuppetStringsExtension } from './LatriaHeartAmbientOverlay';
import {
  STORY_TIRANO_DIALOGUE,
  STORY_ROBO_DIALOGUE,
  STORY_ROBO_EPILOGUE_DIALOGUE,
  STORY_BOSQUE_DIALOGUE,
  STORY_BOSQUE_EPILOGUE_DIALOGUE,
  STORY_PUERTAS_SELLADAS_DIALOGUE,
  STORY_PUERTAS_SELLADAS_EPILOGUE_DIALOGUE,
  STORY_EMBOSCADA_BANDIDOS_DIALOGUE,
  STORY_EMBOSCADA_BANDIDOS_EPILOGUE_DIALOGUE,
  STORY_ASALTO_ORCO_DIALOGUE,
  STORY_ASALTO_ORCO_EPILOGUE_DIALOGUE,
  STORY_MINAS_HISTORIA_DIALOGUE,
  STORY_FURIA_CARMESI_DIALOGUE,
  STORY_FURIA_CARMESI_EPILOGUE_DIALOGUE,
  STORY_CAVERNA_CONGELADA_DIALOGUE,
  STORY_CAVERNA_CONGELADA_EPILOGUE_DIALOGUE,
  STORY_ZANCUDO_ESPECTRAL_DIALOGUE,
  STORY_ZANCUDO_ESPECTRAL_EPILOGUE_DIALOGUE,
  STORY_TITAN_MELENUDO_DIALOGUE,
  STORY_TITAN_MELENUDO_EPILOGUE_DIALOGUE,
  STORY_PUERTA_LABERINTO_DIALOGUE,
  STORY_ALDEA_EPILOGO_DIALOGUE,
  STORY_CAPITULO3_INTRO_DIALOGUE,
  STORY_CAPITULO3_M9_DIALOGUE,
  STORY_CAPITULO3_M9_EPILOGUE_DIALOGUE,
  STORY_CAPITULO3_M10_DIALOGUE,
  STORY_CAPITULO3_M10_EPILOGUE_DIALOGUE,
  STORY_CAPITULO3_CHISPO_DIALOGUE,
  STORY_CAPITULO3_MANSION_BARON_DIALOGUE,
  STORY_CAPITULO3_M10C_DIALOGUE,
  STORY_CAPITULO3_M10C_EPILOGUE_DIALOGUE,
  STORY_CAPITULO3_M10E_DIALOGUE,
  STORY_CAPITULO3_M10E_EPILOGUE_DIALOGUE,
  STORY_CAPITULO4_M11_DIALOGUE,
  STORY_CAPITULO4_M12_DIALOGUE,
  STORY_CAPITULO4_M12_EPILOGUE_DIALOGUE,
  STORY_CAPITULO4_M13_DIALOGUE,
  STORY_CAPITULO4_M13_EPILOGUE_DIALOGUE,
  STORY_CAPITULO4_M14_DIALOGUE,
  STORY_CAPITULO4_M14_EPILOGUE_DIALOGUE,
  STORY_CAPITULO4_M15_DIALOGUE,
  STORY_CAPITULO4_M16_DIALOGUE,
  STORY_CAPITULO5_M17_DIALOGUE,
  STORY_CAPITULO5_M18_DIALOGUE,
  STORY_CAPITULO5_M18_EPILOGUE_DIALOGUE,
  STORY_CAPITULO5_M19_DIALOGUE,
  STORY_CAPITULO5_M19_EPILOGUE_DIALOGUE,
  STORY_CAPITULO5_M20_DIALOGUE,
  STORY_CAPITULO5_M20_EPILOGUE_DIALOGUE,
  STORY_CAPITULO5_M21_COLISEO_DIALOGUE,
  STORY_EVENTO_COLISEO_EPILOGUE_DIALOGUE,
  STORY_CAPITULO6_INTRO_DIALOGUE,
  STORY_CAPITULO6_PUERTA_EPILOGUE_DIALOGUE,
  STORY_CAPITULO6_VERDAD_GABRIEL_DIALOGUE,
  STORY_TOMO2_C1_M5_CID_DIALOGUE,
  STORY_TOMO2_C1_BARRACON_INTRO_DIALOGUE,
  STORY_TOMO2_C1_BARRACON_EPILOGUE_DIALOGUE,
  STORY_TOMO2_C1_JAURIA_DIALOGUE,
  STORY_TOMO2_C1_ARMADURA_DIALOGUE,
  STORY_TOMO2_C1_ARANA_DIALOGUE,
  STORY_MIDAS_EASY_DIALOGUE,
  STORY_MIDAS_EASY_EPILOGUE_DIALOGUE,
  STORY_MIDAS_CAP1_BOSS_EPILOGUE_DIALOGUE,
  STORY_MIDAS_CAP2_INTRO_DIALOGUE,
  STORY_MIDAS_CAP2_BOSS_EPILOGUE_DIALOGUE,
  STORY_MIDAS_CAP3_INTRO_DIALOGUE,
  STORY_MIDAS_CAP3_BOSS_EPILOGUE_DIALOGUE,
  STORY_MIDAS_CAP4_INTRO_DIALOGUE,
  STORY_MIDAS_CAP4_BOSS_EPILOGUE_DIALOGUE,
  STORY_MIDAS_CAP5_INTRO_DIALOGUE,
  STORY_MIDAS_CAP5_BOSS_EPILOGUE_DIALOGUE,
  STORY_MIDAS_CAP6_INTRO_DIALOGUE,
  STORY_MIDAS_CAP6_BOSS_EPILOGUE_DIALOGUE,
  CHARACTER_PROFILES,
  DialogueLine,
  EmotionType,
  formatDialogueText,
} from '../data/storyDialogueData';
import { loadTavernCookingStock, saveTavernCookingStock } from '../data/cookingData';
import {
  KITCHEN_MONSTERS_INTRO_MISSION_ID,
  PACO_FOGON_DIALOGUE,
  PACO_MONSTERS_DIALOGUE,
} from '../data/kitchenIntroData';
import { FORGE_INTRO_MISSION_ID, GORYN_FORGE_DIALOGUE } from '../data/forgeIntroData';
import { BOTICA_INTRO_MISSION_ID, RAXXAR_BOTICA_DIALOGUE } from '../data/boticaIntroData';
import { NALA_ORDER_HQ_DIALOGUE, ORDER_HQ_INTRO_MISSION_ID } from '../data/orderHqIntroData';
import {
  Volume2,
  VolumeX,
  Play,
  FastForward,
  RotateCcw,
  BookOpen,
  X,
  Swords,
  ChevronRight,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';

interface StoryDialogueViewProps {
  onFinish?: () => void;
  onLaunchCombat?: () => void;
}

/**
 * Splits dialogue lines so that dialogue never shrinks or crams large paragraphs
 * into a single box. Long lines are naturally broken into multiple sequential screens.
 */
function paginateDialogueLines(lines: DialogueLine[]): DialogueLine[] {
  const result: DialogueLine[] = [];

  for (const line of lines) {
    const rawText = line.text;
    if (rawText.length <= 130) {
      result.push(line);
      continue;
    }

    // Split text into digestible sentences/clauses
    const sentenceRegex = /[^.!?…\n]+(?:[.!?…]+|\n|$)/g;
    const rawSentences = rawText.match(sentenceRegex) || [rawText];
    const chunks: string[] = [];
    let cur = '';

    for (const s of rawSentences) {
      const trimmed = s.trim();
      if (!trimmed) continue;
      if (!cur) {
        cur = trimmed;
      } else if ((cur + ' ' + trimmed).length <= 125) {
        cur += ' ' + trimmed;
      } else {
        chunks.push(cur);
        cur = trimmed;
      }
    }
    if (cur) chunks.push(cur);

    // If any chunk is still long, split by words
    const finalChunks: string[] = [];
    for (const c of chunks) {
      if (c.length <= 135) {
        finalChunks.push(c);
      } else {
        const words = c.split(' ');
        let sub = '';
        for (const w of words) {
          if (!sub) sub = w;
          else if ((sub + ' ' + w).length <= 120) sub += ' ' + w;
          else {
            finalChunks.push(sub);
            sub = w;
          }
        }
        if (sub) finalChunks.push(sub);
      }
    }

    finalChunks.forEach((chunk, idx) => {
      result.push({
        ...line,
        id: `${line.id}_p${idx}`,
        text: chunk,
        soundEffect: idx === 0 ? line.soundEffect : undefined,
        shakeScreen: idx === 0 ? line.shakeScreen : undefined,
        screenFlash: idx === 0 ? line.screenFlash : undefined,
      });
    });
  }

  return result.length > 0 ? result : lines;
}

export const StoryDialogueView: React.FC<StoryDialogueViewProps> = ({
  onFinish,
  onLaunchCombat,
}) => {
  const {
    navigateTo,
    selectedCombatMissionId,
    setSelectedCombatMissionId,
    setPendingMissionLaunch,
    completeQuestMission,
    addGold,
    addCrystals,
    addShelfItem,
    setActiveQuestChapter,
    setActiveQuestTome,
    setActiveWorldPlane,
    isMissionCompleted,
    unlockHero,
    unlockHeroPassive,
  } = useGame();

  const isTome2Ch1BarraconEpilogue =
    selectedCombatMissionId === 't2_c1_m1_trincheras_nomuertos_epilogo';
  const isTome2Ch1BarraconMission =
    selectedCombatMissionId === 't2_c1_m1_trincheras_nomuertos' ||
    isTome2Ch1BarraconEpilogue;
  const isTome2Ch1JauriaMission = selectedCombatMissionId === 't2_c1_m2_jauria_salas';
  const isTome2Ch1ArmaduraMission =
    selectedCombatMissionId === 't2_c1_m3_custodios_anillo';
  const isTome2Ch1AranaMission = selectedCombatMissionId === 't2_c1_m4_arana_acorazada';
  const isTome2Ch1Story =
    isTome2Ch1BarraconMission ||
    isTome2Ch1JauriaMission ||
    isTome2Ch1ArmaduraMission ||
    isTome2Ch1AranaMission;
  // Resumen del prólogo del Tomo II (el salto de historia no debe hablar de Cryovain).
  const tome2Ch1SkipTitle = isTome2Ch1BarraconMission
    ? '¡DESPERTAIS EN EL BARRACÓN ABANDONADO!'
    : isTome2Ch1JauriaMission
    ? '¡EMBOSCADA EN LA SALA TRES!'
    : isTome2Ch1ArmaduraMission
    ? '¡EL ANILLO DE LADRÓN ES VUESTRO!'
    : '¡LA ARAÑA ACORAZADA HA CAÍDO!';
  const tome2Ch1SkipText = isTome2Ch1BarraconMission
    ? 'Seis desconocidos despiertan casi desnudos en un barracón abandonado, lejos de Kaliria y sin saber cómo han llegado hasta allí. Una nota tras la mesa volcada les señala el equipo escondido tras el horno de la cocina, y el pasillo de la derecha termina en un muro: la única salida son las escaleras.'
    : isTome2Ch1JauriaMission
    ? 'En la sala dos, un mueble de alquimista guarda una poción de curación por cabeza. El pasillo largo acaba en una rejilla cerrada con llave, así que el grupo vuelve sobre sus pasos... y dos perros asalvajados saltan desde los papeles amontonados de la sala tres.'
    : isTome2Ch1ArmaduraMission
    ? 'Bajo la alfombra de la sala cinco aparece una llave oxidada: la de la rejilla. Tras abrirse paso entre tres soldados no muertos, Ragnavaldr sube a la sala hexagonal, donde una armadura en un pedestal cobra vida al tocar el cofre. Al vencerla, la armadura se desvanece y el cofre entrega el Anillo de Ladrón.'
    : 'En la sala seis, dos no muertos rezan arrodillados ante una puerta entreabierta. Al otro lado espera la Araña Acorazada: caparazón como escudo, telas que la guían y un cono de fuego que obliga a separarse. La bestia cae y el barracón empieza a arder.';
  const tome2Ch1SkipIcon = isTome2Ch1AranaMission
    ? '/assets/portraits/arana_acorazada_thumb.webp'
    : isTome2Ch1ArmaduraMission
    ? '/assets/portraits/armadura_reanimada_thumb.webp'
    : isTome2Ch1JauriaMission
    ? '/assets/portraits/perro_asalvajado_thumb.webp'
    : '/assets/portraits/no_muerto_thumb.webp';
  const isTome2Ch1CidMission =
    selectedCombatMissionId === 't2_c1_m5_carreta_cid' ||
    selectedCombatMissionId === 't2_c1_m5_carreta_cid_epilogo';
  const isMehetiaEntradaMission = selectedCombatMissionId === MEHETIA_M1_ID;
  const isMehetiaBossIntroMission = selectedCombatMissionId === MEHETIA_M4_ID;
  const isMehetiaBossEpilogueGarl =
    selectedCombatMissionId === MEHETIA_M4_EPILOGUE_GARL_SUICIDE_ID;
  const isMehetiaBossEpilogueAstraea =
    selectedCombatMissionId === MEHETIA_M4_EPILOGUE_ASTRAEA_SUICIDE_ID;
  const isMehetiaBossEpilogue = isMehetiaBossEpilogueGarl || isMehetiaBossEpilogueAstraea;
  const isLatriaP1Intro = selectedCombatMissionId === LATRIA_P1_ID;
  const isLatriaP2Intro = selectedCombatMissionId === LATRIA_P2_ID;
  const isLatriaP3Intro = selectedCombatMissionId === LATRIA_P3_ID;
  const isLatriaP4Intro = selectedCombatMissionId === LATRIA_P4_ID;
  const isLatriaP5BossIntro = selectedCombatMissionId === LATRIA_P5_BOSS_ID;
  const isLatriaP5Phase2Cinematic = selectedCombatMissionId === LATRIA_P5_PHASE2_CINEMATIC_ID;
  const isLatriaP5BossEpilogue = selectedCombatMissionId === LATRIA_P5_EPILOGUE_ID;
  const isLatriaFloorIntro =
    isLatriaP1Intro ||
    isLatriaP2Intro ||
    isLatriaP3Intro ||
    isLatriaP4Intro ||
    isLatriaP5BossIntro ||
    isLatriaP5Phase2Cinematic;
  const isBoletariaM1Intro = selectedCombatMissionId === BOLETARIA_M1_RECIBIDOR_ID;
  const isBoletariaM2Intro = selectedCombatMissionId === BOLETARIA_M2_BERBALANGS_ID;
  const isBoletariaM3Intro = selectedCombatMissionId === BOLETARIA_M3_DEMONIO_HUESO_ID;
  const isBoletariaM4Intro = selectedCombatMissionId === BOLETARIA_M4_ALLANT_ID;
  const isBoletariaM4Epilogue = selectedCombatMissionId === BOLETARIA_M4_ALLANT_EPILOGUE_ID;
  const isBoletariaM5Dorian = selectedCombatMissionId === BOLETARIA_M5_DORIAN_ID;
  const isBoletariaM6Intro = selectedCombatMissionId === BOLETARIA_M6_FINAL_NEXO_ID;
  const isBoletariaM6Epilogue = selectedCombatMissionId === BOLETARIA_M6_FINAL_NEXO_EPILOGUE_ID;
  const isBoletariaCombatIntro =
    isBoletariaM1Intro ||
    isBoletariaM2Intro ||
    isBoletariaM3Intro ||
    isBoletariaM4Intro ||
    isBoletariaM6Intro;
  const isBoletariaStoryOrEpilogue =
    isBoletariaM4Epilogue || isBoletariaM5Dorian || isBoletariaM6Epilogue;
  const isCh6VerdadGabrielMission =
    selectedCombatMissionId === 'm21d_verdad_gabriel' ||
    selectedCombatMissionId === 'm21d_verdad_gabriel_epilogo';
  const isCh6ForzarPuertaEpilogue =
    selectedCombatMissionId === 'm21c_forzar_puerta_epilogo';
  const isCh6CasaGabrielMission =
    selectedCombatMissionId === 'm21b_casa_gabriel' ||
    selectedCombatMissionId === 'm21b_casa_gabriel_epilogo';
  const isEventoColiseoEpilogue =
    selectedCombatMissionId === 'evento_coliseo_suenos_epilogo';
  const isColiseoSuenosMission =
    selectedCombatMissionId === 'm21_coliseo_suenos' ||
    selectedCombatMissionId === 'm21_coliseo_suenos_epilogo';
  const isBulezauMazmorraMission =
    selectedCombatMissionId === 'm20_tercera_camara_bulezau' ||
    selectedCombatMissionId === 'm20_tercera_camara_bulezau_epilogo';
  const isBulezauMazmorraEpilogue =
    selectedCombatMissionId === 'm20_tercera_camara_bulezau_epilogo';
  const isAireMazmorraMission =
    selectedCombatMissionId === 'm19_segunda_camara_aire' ||
    selectedCombatMissionId === 'm19_segunda_camara_aire_epilogo';
  const isAireMazmorraEpilogue =
    selectedCombatMissionId === 'm19_segunda_camara_aire_epilogo';
  const isGorgonMazmorraMission =
    selectedCombatMissionId === 'm18_primera_camara_gorgon' ||
    selectedCombatMissionId === 'm18_primera_camara_gorgon_epilogo';
  const isGorgonMazmorraEpilogue =
    selectedCombatMissionId === 'm18_primera_camara_gorgon_epilogo';
  const isDespertarSuenosMission =
    selectedCombatMissionId === 'm17_despertar_suenos' ||
    selectedCombatMissionId === 'm17_despertar_suenos_epilogo';
  const isAudienciaBaronMission =
    selectedCombatMissionId === 'm16_audiencia_baron' ||
    selectedCombatMissionId === 'm16_audiencia_baron_epilogo';
  const isDespachoFertonMission =
    selectedCombatMissionId === 'm15_despacho_ferton' ||
    selectedCombatMissionId === 'm15_despacho_ferton_epilogo';
  const isPlantaIntermediaMansionMission =
    selectedCombatMissionId === 'm14_planta_intermedia_ferton' ||
    selectedCombatMissionId === 'm14_planta_intermedia_ferton_epilogo';
  const isPlantaIntermediaMansionEpilogue =
    selectedCombatMissionId === 'm14_planta_intermedia_ferton_epilogo';
  const isDurnikEscalerasMission =
    selectedCombatMissionId === 'm13_escaleras_durnik' ||
    selectedCombatMissionId === 'm13_escaleras_durnik_epilogo';
  const isDurnikEscalerasEpilogue =
    selectedCombatMissionId === 'm13_escaleras_durnik_epilogo';
  const isRecibidorMansionMission =
    selectedCombatMissionId === 'm12_recibidor_mansion_ferton' ||
    selectedCombatMissionId === 'm12_recibidor_mansion_ferton_epilogo';
  const isRecibidorMansionEpilogue =
    selectedCombatMissionId === 'm12_recibidor_mansion_ferton_epilogo';
  const isMansionFertonLlegadaMission =
    selectedCombatMissionId === 'm11_llegada_mansion_ferton' ||
    selectedCombatMissionId === 'm11_llegada_mansion_ferton_epilogo';
  const isTabernaDuergarEpilogue =
    selectedCombatMissionId === 'm10e_taberna_duergar_epilogo';
  const isTabernaDuergarMission =
    selectedCombatMissionId === 'm10e_taberna_duergar';
  const isBaronMansionMission =
    selectedCombatMissionId === 'm10d_mansion_baron' ||
    selectedCombatMissionId === 'm10d_mansion_baron_epilogo';
  const isCallejonHoggoblinsMission =
    selectedCombatMissionId === 'm10c_callejon_hoggoblins' ||
    selectedCombatMissionId === 'm10c_callejon_hoggoblins_epilogo';
  const isCallejonHoggoblinsEpilogue =
    selectedCombatMissionId === 'm10c_callejon_hoggoblins_epilogo';
  const isChispoEncuentroMission =
    selectedCombatMissionId === 'm10b_encuentro_chispo' ||
    selectedCombatMissionId === 'm10b_encuentro_chispo_epilogo';
  const isHobgoblinBossMission =
    selectedCombatMissionId === 'm10_hobgoblin_boss' ||
    selectedCombatMissionId === 'm10_hobgoblin_boss_epilogo';
  const isHobgoblinBossEpilogue =
    selectedCombatMissionId === 'm10_hobgoblin_boss_epilogo';
  const isFertonMission =
    selectedCombatMissionId === 'm9_emboscada_ferton' ||
    selectedCombatMissionId === 'm9_emboscada_ferton_epilogo';
  const isFertonEpilogue =
    selectedCombatMissionId === 'm9_emboscada_ferton_epilogo';
  const isCapitulo3IntroMission =
    selectedCombatMissionId === 'm8_intro_capitulo3' ||
    selectedCombatMissionId === 'm8_intro_capitulo3_epilogo' ||
    selectedCombatMissionId === 'm8_campamento_orco';
  const isAldeaEpilogue =
    selectedCombatMissionId === 'm7_epilogo_aldea' ||
    selectedCombatMissionId === 'm7_epilogo_aldea_epilogo';
  const isLaberintoMission =
    selectedCombatMissionId === 'm6_puerta_laberinto' ||
    selectedCombatMissionId === 'm6_puerta_laberinto_epilogo' ||
    selectedCombatMissionId === 'm6_cuevas_titan';
  const isTitanEpilogue =
    selectedCombatMissionId === 'm6_cuevas_titan_epilogo' ||
    selectedCombatMissionId === 'm6_cuevas_titan_epilogue';
  const isTitanMission = selectedCombatMissionId === 'm6_cuevas_titan';
  const isZancudoEpilogue =
    selectedCombatMissionId === 'm5_cuevas_zancudo_epilogo' ||
    selectedCombatMissionId === 'm5_cuevas_zancudo_epilogue';
  const isZancudoMission = selectedCombatMissionId === 'm5_cuevas_zancudo';
  const isCavernaAzulEpilogue =
    selectedCombatMissionId === 'm4_cuevas_azul_epilogo' ||
    selectedCombatMissionId === 'm4_cuevas_azul_epilogue';
  const isCavernaAzulMission = selectedCombatMissionId === 'm4_cuevas_azul';
  const isFuriaCarmesiEpilogue =
    selectedCombatMissionId === 'm3_cuevas_rojo_epilogo' ||
    selectedCombatMissionId === 'm3_cuevas_rojo_epilogue';
  const isFuriaCarmesiMission = selectedCombatMissionId === 'm3_cuevas_rojo';
  const isAsaltoOrcoEpilogue =
    selectedCombatMissionId === 'evento_asalto_orco_epilogo' ||
    selectedCombatMissionId === 'evento_asalto_orco_epilogue';
  const isAsaltoOrcoMission = selectedCombatMissionId === 'evento_asalto_orco';
  const isEmboscadaEpilogue =
    selectedCombatMissionId === 'evento_emboscada_bandidos_epilogo' ||
    selectedCombatMissionId === 'evento_emboscada_bandidos_epilogue';
  const isEmboscadaMission = selectedCombatMissionId === 'evento_emboscada_bandidos';
  const isRoboEpilogue =
    selectedCombatMissionId === 'm2_robo_epilogo' ||
    selectedCombatMissionId === 'm2_robo_epilogue';
  const isBosqueEpilogue =
    selectedCombatMissionId === 'm3_bosque_epilogo' ||
    selectedCombatMissionId === 'm3_bosque_epilogue';
  const isPuertasEpilogue =
    selectedCombatMissionId === 'm4_puertas_selladas_epilogo' ||
    selectedCombatMissionId === 'm4_puertas_selladas_epilogue';
  const isRoboMission = selectedCombatMissionId === 'm2_robo';
  const isBosqueMission = selectedCombatMissionId === 'm3_bosque';
  const isPuertasMission = selectedCombatMissionId === 'm4_puertas_selladas';
  const isMinasHistoriaMission = selectedCombatMissionId === 'm5_minas_historia';
  const isKitchenIntro = selectedCombatMissionId === 'cocina_paco';
  const isKitchenMonstersIntro = selectedCombatMissionId === KITCHEN_MONSTERS_INTRO_MISSION_ID;
  const isForgeIntro = selectedCombatMissionId === FORGE_INTRO_MISSION_ID;
  const isBoticaIntro = selectedCombatMissionId === BOTICA_INTRO_MISSION_ID;
  const isOrderHqIntro = selectedCombatMissionId === ORDER_HQ_INTRO_MISSION_ID;
  const isMidasEasyMission =
    selectedCombatMissionId === 'midas_dungeon_easy' ||
    selectedCombatMissionId === 'midas_lvl_1_1';
  const isMidasCap1BossEpilogue = selectedCombatMissionId === 'midas_cap1_boss_epilogo';
  const isMidasCap2Intro = selectedCombatMissionId === 'midas_lvl_2_1';
  const isMidasCap2BossEpilogue = selectedCombatMissionId === 'midas_cap2_boss_epilogo';
  const isMidasCap3Intro = selectedCombatMissionId === 'midas_lvl_3_1';
  const isMidasCap3BossEpilogue = selectedCombatMissionId === 'midas_cap3_boss_epilogo';
  const isMidasCap4Intro = selectedCombatMissionId === 'midas_lvl_4_1';
  const isMidasCap4BossEpilogue = selectedCombatMissionId === 'midas_cap4_boss_epilogo';
  const isMidasCap5Intro = selectedCombatMissionId === 'midas_lvl_5_1';
  const isMidasCap5BossEpilogue = selectedCombatMissionId === 'midas_cap5_boss_epilogo';
  const isMidasCap6Intro = selectedCombatMissionId === 'midas_dungeon_rematch_c1';
  const isMidasCap6BossEpilogue = selectedCombatMissionId === 'midas_cap6_boss_epilogo';
  const isMidasEasyEpilogue = selectedCombatMissionId === 'midas_dungeon_easy_epilogo';
  const isMidasMorphEpilogue =
    isMidasCap1BossEpilogue ||
    isMidasCap2BossEpilogue ||
    isMidasCap3BossEpilogue ||
    isMidasCap4BossEpilogue ||
    isMidasCap5BossEpilogue;

  const isPerseoM1Intro = selectedCombatMissionId === PERSEO_M1_ID;
  const isPerseoM1Epilogue = selectedCombatMissionId === PERSEO_M1_EPILOGUE_ID;
  const isPerseoM2Intro = selectedCombatMissionId === PERSEO_M2_ID;
  const isPerseoM2Epilogue = selectedCombatMissionId === PERSEO_M2_EPILOGUE_ID;
  const isPerseoM3Intro = selectedCombatMissionId === PERSEO_M3_ID;
  const isPerseoM3Epilogue = selectedCombatMissionId === PERSEO_M3_EPILOGUE_ID;

  const rawDialogueLines = isPerseoM3Epilogue
    ? STORY_PERSEO_M3_EPILOGUE_DIALOGUE
    : isPerseoM3Intro
    ? STORY_PERSEO_M3_INTRO_DIALOGUE
    : isPerseoM2Epilogue
    ? STORY_PERSEO_M2_EPILOGUE_DIALOGUE
    : isPerseoM2Intro
    ? STORY_PERSEO_M2_INTRO_DIALOGUE
    : isPerseoM1Epilogue
    ? STORY_PERSEO_M1_EPILOGUE_DIALOGUE
    : isPerseoM1Intro
    ? STORY_PERSEO_M1_INTRO_DIALOGUE
    : isMidasCap6BossEpilogue
    ? STORY_MIDAS_CAP6_BOSS_EPILOGUE_DIALOGUE
    : isMidasCap6Intro
    ? STORY_MIDAS_CAP6_INTRO_DIALOGUE
    : isMidasCap5BossEpilogue
    ? STORY_MIDAS_CAP5_BOSS_EPILOGUE_DIALOGUE
    : isMidasCap4BossEpilogue
    ? STORY_MIDAS_CAP4_BOSS_EPILOGUE_DIALOGUE
    : isMidasCap5Intro
    ? STORY_MIDAS_CAP5_INTRO_DIALOGUE
    : isMidasCap3BossEpilogue
    ? STORY_MIDAS_CAP3_BOSS_EPILOGUE_DIALOGUE
    : isMidasCap4Intro
    ? STORY_MIDAS_CAP4_INTRO_DIALOGUE
    : isMidasCap3Intro
    ? STORY_MIDAS_CAP3_INTRO_DIALOGUE
    : isMidasCap2BossEpilogue
    ? STORY_MIDAS_CAP2_BOSS_EPILOGUE_DIALOGUE
    : isMidasCap2Intro
    ? STORY_MIDAS_CAP2_INTRO_DIALOGUE
    : isMidasCap1BossEpilogue
    ? STORY_MIDAS_CAP1_BOSS_EPILOGUE_DIALOGUE
    : isMidasEasyEpilogue
    ? STORY_MIDAS_EASY_EPILOGUE_DIALOGUE
    : isMidasEasyMission
    ? STORY_MIDAS_EASY_DIALOGUE
    : isKitchenMonstersIntro
    ? PACO_MONSTERS_DIALOGUE
    : isBoticaIntro
    ? RAXXAR_BOTICA_DIALOGUE
    : isOrderHqIntro
    ? NALA_ORDER_HQ_DIALOGUE
    : isForgeIntro
    ? GORYN_FORGE_DIALOGUE
    : isKitchenIntro
    ? PACO_FOGON_DIALOGUE
    : isTome2Ch1AranaMission
    ? STORY_TOMO2_C1_ARANA_DIALOGUE
    : isTome2Ch1ArmaduraMission
    ? STORY_TOMO2_C1_ARMADURA_DIALOGUE
    : isTome2Ch1JauriaMission
    ? STORY_TOMO2_C1_JAURIA_DIALOGUE
    : isTome2Ch1BarraconMission
    ? isTome2Ch1BarraconEpilogue
      ? STORY_TOMO2_C1_BARRACON_EPILOGUE_DIALOGUE
      : STORY_TOMO2_C1_BARRACON_INTRO_DIALOGUE
    : isTome2Ch1CidMission
    ? STORY_TOMO2_C1_M5_CID_DIALOGUE
    : isMehetiaEntradaMission
    ? STORY_MEHETIA_M1_ENTRADA_DIALOGUE
    : isMehetiaBossEpilogueGarl
    ? STORY_MEHETIA_M4_EPILOGUE_GARL_SUICIDE_DIALOGUE
    : isMehetiaBossEpilogueAstraea
    ? STORY_MEHETIA_M4_EPILOGUE_ASTRAEA_SUICIDE_DIALOGUE
    : isMehetiaBossIntroMission
    ? STORY_MEHETIA_M4_BOSS_INTRO_DIALOGUE
    : isLatriaP1Intro
    ? STORY_LATRIA_P1_INTRO_DIALOGUE
    : isLatriaP2Intro
    ? STORY_LATRIA_P2_INTRO_DIALOGUE
    : isLatriaP3Intro
    ? STORY_LATRIA_P3_INTRO_DIALOGUE
    : isLatriaP4Intro
    ? STORY_LATRIA_P4_INTRO_DIALOGUE
    : isLatriaP5BossIntro
    ? STORY_LATRIA_P5_OSTRAVA_INTRO_DIALOGUE
    : isLatriaP5Phase2Cinematic
    ? STORY_LATRIA_P5_OSTRAVA_PHASE2_CINEMATIC
    : isLatriaP5BossEpilogue
    ? STORY_LATRIA_P5_OSTRAVA_EPILOGUE_DIALOGUE
    : isBoletariaM1Intro
    ? STORY_BOLETARIA_M1_RECIBIDOR_DIALOGUE
    : isBoletariaM2Intro
    ? STORY_BOLETARIA_M2_BERBALANGS_DIALOGUE
    : isBoletariaM3Intro
    ? STORY_BOLETARIA_M3_DEMONIO_HUESO_DIALOGUE
    : isBoletariaM4Intro
    ? STORY_BOLETARIA_M4_ALLANT_INTRO_DIALOGUE
    : isBoletariaM4Epilogue
    ? STORY_BOLETARIA_M4_ALLANT_EPILOGUE_DIALOGUE
    : isBoletariaM5Dorian
    ? STORY_BOLETARIA_M5_DORIAN_DIALOGUE
    : isBoletariaM6Intro
    ? STORY_BOLETARIA_M6_FINAL_NEXO_INTRO_DIALOGUE
    : isBoletariaM6Epilogue
    ? STORY_BOLETARIA_M6_FINAL_NEXO_EPILOGUE_DIALOGUE
    : isCh6VerdadGabrielMission
    ? STORY_CAPITULO6_VERDAD_GABRIEL_DIALOGUE
    : isCh6ForzarPuertaEpilogue
    ? STORY_CAPITULO6_PUERTA_EPILOGUE_DIALOGUE
    : isCh6CasaGabrielMission
    ? STORY_CAPITULO6_INTRO_DIALOGUE
    : isEventoColiseoEpilogue
    ? STORY_EVENTO_COLISEO_EPILOGUE_DIALOGUE
    : isColiseoSuenosMission
    ? STORY_CAPITULO5_M21_COLISEO_DIALOGUE
    : isBulezauMazmorraEpilogue
    ? STORY_CAPITULO5_M20_EPILOGUE_DIALOGUE
    : isBulezauMazmorraMission
    ? STORY_CAPITULO5_M20_DIALOGUE
    : isAireMazmorraEpilogue
    ? STORY_CAPITULO5_M19_EPILOGUE_DIALOGUE
    : isAireMazmorraMission
    ? STORY_CAPITULO5_M19_DIALOGUE
    : isGorgonMazmorraEpilogue
    ? STORY_CAPITULO5_M18_EPILOGUE_DIALOGUE
    : isGorgonMazmorraMission
    ? STORY_CAPITULO5_M18_DIALOGUE
    : isDespertarSuenosMission
    ? STORY_CAPITULO5_M17_DIALOGUE
    : isAudienciaBaronMission
    ? STORY_CAPITULO4_M16_DIALOGUE
    : isDespachoFertonMission
    ? STORY_CAPITULO4_M15_DIALOGUE
    : isPlantaIntermediaMansionEpilogue
    ? STORY_CAPITULO4_M14_EPILOGUE_DIALOGUE
    : isPlantaIntermediaMansionMission
    ? STORY_CAPITULO4_M14_DIALOGUE
    : isDurnikEscalerasEpilogue
    ? STORY_CAPITULO4_M13_EPILOGUE_DIALOGUE
    : isDurnikEscalerasMission
    ? STORY_CAPITULO4_M13_DIALOGUE
    : isRecibidorMansionEpilogue
    ? STORY_CAPITULO4_M12_EPILOGUE_DIALOGUE
    : isRecibidorMansionMission
    ? STORY_CAPITULO4_M12_DIALOGUE
    : isMansionFertonLlegadaMission
    ? STORY_CAPITULO4_M11_DIALOGUE
    : isTabernaDuergarEpilogue
    ? STORY_CAPITULO3_M10E_EPILOGUE_DIALOGUE
    : isTabernaDuergarMission
    ? STORY_CAPITULO3_M10E_DIALOGUE
    : isBaronMansionMission
    ? STORY_CAPITULO3_MANSION_BARON_DIALOGUE
    : isCallejonHoggoblinsEpilogue
    ? STORY_CAPITULO3_M10C_EPILOGUE_DIALOGUE
    : isCallejonHoggoblinsMission
    ? STORY_CAPITULO3_M10C_DIALOGUE
    : isChispoEncuentroMission
    ? STORY_CAPITULO3_CHISPO_DIALOGUE
    : isHobgoblinBossEpilogue
    ? STORY_CAPITULO3_M10_EPILOGUE_DIALOGUE
    : isHobgoblinBossMission
    ? STORY_CAPITULO3_M10_DIALOGUE
    : isFertonEpilogue
    ? STORY_CAPITULO3_M9_EPILOGUE_DIALOGUE
    : isFertonMission
    ? STORY_CAPITULO3_M9_DIALOGUE
    : isCapitulo3IntroMission
    ? STORY_CAPITULO3_INTRO_DIALOGUE
    : isAldeaEpilogue
    ? STORY_ALDEA_EPILOGO_DIALOGUE

    : isLaberintoMission
    ? STORY_PUERTA_LABERINTO_DIALOGUE
    : isTitanEpilogue
    ? STORY_TITAN_MELENUDO_EPILOGUE_DIALOGUE
    : isTitanMission
    ? STORY_TITAN_MELENUDO_DIALOGUE
    : isZancudoEpilogue
    ? STORY_ZANCUDO_ESPECTRAL_EPILOGUE_DIALOGUE
    : isZancudoMission
    ? STORY_ZANCUDO_ESPECTRAL_DIALOGUE
    : isCavernaAzulEpilogue
    ? STORY_CAVERNA_CONGELADA_EPILOGUE_DIALOGUE
    : isCavernaAzulMission
    ? STORY_CAVERNA_CONGELADA_DIALOGUE
    : isFuriaCarmesiEpilogue
    ? STORY_FURIA_CARMESI_EPILOGUE_DIALOGUE
    : isAsaltoOrcoEpilogue
    ? STORY_ASALTO_ORCO_EPILOGUE_DIALOGUE
    : isAsaltoOrcoMission
    ? STORY_ASALTO_ORCO_DIALOGUE
    : isEmboscadaEpilogue
    ? STORY_EMBOSCADA_BANDIDOS_EPILOGUE_DIALOGUE
    : isEmboscadaMission
    ? STORY_EMBOSCADA_BANDIDOS_DIALOGUE
    : isPuertasEpilogue
    ? STORY_PUERTAS_SELLADAS_EPILOGUE_DIALOGUE
    : isPuertasMission
    ? STORY_PUERTAS_SELLADAS_DIALOGUE
    : isMinasHistoriaMission
    ? STORY_MINAS_HISTORIA_DIALOGUE
    : isFuriaCarmesiMission
    ? STORY_FURIA_CARMESI_DIALOGUE
    : isRoboEpilogue
    ? STORY_ROBO_EPILOGUE_DIALOGUE
    : isBosqueEpilogue
    ? STORY_BOSQUE_EPILOGUE_DIALOGUE
    : isRoboMission
    ? STORY_ROBO_DIALOGUE
    : isBosqueMission
    ? STORY_BOSQUE_DIALOGUE
    : STORY_TIRANO_DIALOGUE;

  const dialogueLines = useMemo(() => paginateDialogueLines(rawDialogueLines), [rawDialogueLines]);

  const [currentLineIndex, setCurrentLineIndex] = useState<number>(0);
  const [displayedText, setDisplayedText] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(true);
  const [isAutoPlay, setIsAutoPlay] = useState<boolean>(false);
  const [isBacklogOpen, setIsBacklogOpen] = useState<boolean>(false);
  const [isSkipConfirmOpen, setIsSkipConfirmOpen] = useState<boolean>(false);
  const [isStoryCompleted, setIsStoryCompleted] = useState<boolean>(false);
  const [storyReplayNoCurrency, setStoryReplayNoCurrency] = useState<boolean>(false);
  const [battleTransitionAlert, setBattleTransitionAlert] = useState<boolean>(false);
  const [screenFlash, setScreenFlash] = useState<'red' | 'cyan' | 'gold' | 'purple' | 'pink' | null>(null);
  const [isScreenShaking, setIsScreenShaking] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => sound.getIsMuted());

  const currentLine: DialogueLine = dialogueLines[currentLineIndex] || dialogueLines[0];
  const speakerProfile = CHARACTER_PROFILES[currentLine.speakerId] || CHARACTER_PROFILES.arlem;

  const hasEdacornSkullHelmet = isMissionCompleted('m20_tercera_camara_bulezau');
  const isPreBulezauHelmetMission =
    !isBulezauMazmorraEpilogue &&
    Boolean(selectedCombatMissionId) &&
    [
      'm1_tirano',
      'm2_robo',
      'm2_robo_epilogo',
      'm3_bosque',
      'm3_bosque_epilogo',
      'm4_puertas_selladas',
      'm4_puertas_selladas_epilogo',
      'evento_emboscada_bandidos',
      'evento_emboscada_bandidos_epilogo',
      'evento_asalto_orco',
      'evento_asalto_orco_epilogo',
      'm5_minas_historia',
      'm3_cuevas_rojo',
      'm3_cuevas_rojo_epilogo',
      'm4_cuevas_azul',
      'm4_cuevas_azul_epilogo',
      'm5_cuevas_zancudo',
      'm5_cuevas_zancudo_epilogo',
      'm6_cuevas_titan',
      'm6_cuevas_titan_epilogo',
      'm6_puerta_laberinto',
      'm7_epilogo_aldea',
      'm7_epilogo_aldea_epilogo',
      'm8_intro_capitulo3',
      'm8_intro_capitulo3_epilogo',
      'm8_campamento_orco',
      'm9_emboscada_ferton',
      'm9_emboscada_ferton_epilogo',
      'm10_hobgoblin_boss',
      'm10_hobgoblin_boss_epilogo',
      'm10b_encuentro_chispo',
      'm10b_encuentro_chispo_epilogo',
      'm10c_callejon_hoggoblins',
      'm10c_callejon_hoggoblins_epilogo',
      'm10d_mansion_baron',
      'm10d_mansion_baron_epilogo',
      'm10e_taberna_duergar',
      'm10e_taberna_duergar_epilogo',
      'm11_llegada_mansion_ferton',
      'm11_llegada_mansion_ferton_epilogo',
      'm12_recibidor_mansion_ferton',
      'm12_recibidor_mansion_ferton_epilogo',
      'm13_escaleras_durnik',
      'm13_escaleras_durnik_epilogo',
      'm14_planta_intermedia_ferton',
      'm14_planta_intermedia_ferton_epilogo',
      'm15_despacho_ferton',
      'm15_despacho_ferton_epilogo',
      'm16_audiencia_baron',
      'm16_audiencia_baron_epilogo',
      'm17_despertar_suenos',
      'm17_despertar_suenos_epilogo',
      'm18_primera_camara_gorgon',
      'm18_primera_camara_gorgon_epilogo',
      'm19_segunda_camara_aire',
      'm19_segunda_camara_aire_epilogo',
      'm20_tercera_camara_bulezau',
    ].includes(selectedCombatMissionId!);

  const resolveStoryPoseUrl = (
    characterId: typeof currentLine.speakerId,
    pose: string,
    profile: (typeof CHARACTER_PROFILES)[keyof typeof CHARACTER_PROFILES]
  ): string => {
    let effectivePose = pose;
    if (
      characterId === 'edacorn' &&
      hasEdacornSkullHelmet &&
      !isPreBulezauHelmetMission &&
      !isBulezauMazmorraEpilogue &&
      !pose.startsWith('alas') &&
      !pose.startsWith('casco_bulezau')
    ) {
      if (pose === 'saludo') effectivePose = 'casco_bulezau_saludo';
      else if (pose === 'llegada') effectivePose = 'casco_bulezau_llegada';
      else effectivePose = 'casco_bulezau';
    }
    return (
      profile.poses[effectivePose] ||
      Object.values(profile.poses)[0] ||
      profile.avatar
    );
  };

  const resolveStoryAvatarUrl = (
    line: DialogueLine,
    profile: (typeof CHARACTER_PROFILES)[keyof typeof CHARACTER_PROFILES]
  ): string => {
    if (
      line.speakerId === 'edacorn' &&
      (line.pose.startsWith('casco_bulezau') ||
        (hasEdacornSkullHelmet && !isPreBulezauHelmetMission && !isBulezauMazmorraEpilogue))
    ) {
      return '/assets/portraits/edacorn_bulezau_thumb.webp';
    }
    return profile.avatar;
  };

  // Speaker Animation States for Offscreen Slide-In & Slide-Out
  interface ActiveSpeakerState {
    characterId: typeof currentLine.speakerId;
    side: 'left' | 'right' | 'center';
    pose: string;
    emotion?: EmotionType;
    animType: 'enter' | 'hop';
    id: string;
  }

  interface ExitingSpeakerState {
    characterId: typeof currentLine.speakerId;
    side: 'left' | 'right' | 'center';
    pose: string;
    id: string;
  }

  const [activeSpeaker, setActiveSpeaker] = useState<ActiveSpeakerState>({
    characterId: currentLine.speakerId,
    side: currentLine.speakerSide,
    pose: currentLine.pose,
    emotion: currentLine.emotion,
    animType: 'enter',
    id: `active-${currentLine.speakerId}-0`,
  });

  const [exitingSpeaker, setExitingSpeaker] = useState<ExitingSpeakerState | null>(null);

  const prevSpeakerRef = useRef<{
    characterId: typeof currentLine.speakerId;
    side: 'left' | 'right' | 'center';
    pose: string;
  } | null>({
    characterId: currentLine.speakerId,
    side: currentLine.speakerSide,
    pose: currentLine.pose,
  });

  // Track speaker changes for slide-in / slide-out
  useEffect(() => {
    const newSpeakerId = currentLine.speakerId;
    const newSide = currentLine.speakerSide;
    const newPose = currentLine.pose;
    const newEmotion = currentLine.emotion;

    const prev = prevSpeakerRef.current;
    const speakerChanged = !prev || prev.characterId !== newSpeakerId || prev.side !== newSide;

    if (speakerChanged) {
      if (prev) {
        setExitingSpeaker({
          characterId: prev.characterId,
          side: prev.side,
          pose: prev.pose,
          id: `exit-${prev.characterId}-${Date.now()}`,
        });
      }

      setActiveSpeaker({
        characterId: newSpeakerId,
        side: newSide,
        pose: newPose,
        emotion: newEmotion,
        animType: 'enter',
        id: `active-${newSpeakerId}-${currentLineIndex}`,
      });

      const timer = setTimeout(() => {
        setExitingSpeaker(null);
      }, 360);

      prevSpeakerRef.current = {
        characterId: newSpeakerId,
        side: newSide,
        pose: newPose,
      };

      return () => clearTimeout(timer);
    } else {
      setActiveSpeaker({
        characterId: newSpeakerId,
        side: newSide,
        pose: newPose,
        emotion: newEmotion,
        animType: 'hop',
        id: `active-${newSpeakerId}-${currentLineIndex}`,
      });

      prevSpeakerRef.current = {
        characterId: newSpeakerId,
        side: newSide,
        pose: newPose,
      };
    }
  }, [currentLineIndex, currentLine.speakerId, currentLine.speakerSide, currentLine.pose, currentLine.emotion]);

  // Ref to handle auto-play timeout
  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Música propia de las cinemáticas (aventura épica), distinta de la del combate.
  const CINEMATIC_BGM = '/assets/audio/cinematic_adventure.mp3';

  // Background audio setup
  useEffect(() => {
    sound.initBGM(CINEMATIC_BGM);
    sound.playBGM();
    return () => {
      sound.stopBGM();
    };
  }, []);

  // Handle dramatic SFX & Screen Shake on line change
  useEffect(() => {
    if (currentLine.shakeScreen) {
      setIsScreenShaking(true);
      setTimeout(() => setIsScreenShaking(false), 500);
    }

    if (currentLine.screenFlash) {
      setScreenFlash(currentLine.screenFlash);
      setTimeout(() => setScreenFlash(null), 350);
    }

  }, [currentLineIndex, currentLine]);

  // Midas Epilogues (V2 / V3 / V4 / V5 Feywild / V6 Núcleo) & Cap II Intro: Voz robótica + transformación violenta de la mazmorra
  const [midasMorphStage, setMidasMorphStage] = useState<'warning' | 'morphing' | 'tundra' | 'savana' | 'jungla' | 'feywild' | 'nucleo'>('warning');
  const [isRoboticVoiceSpeaking, setIsRoboticVoiceSpeaking] = useState<boolean>(false);
  const midasMorphDoneRef = useRef<boolean>(false);
  const midasMorphTimerRef = useRef<number | null>(null);

  const triggerMidasMorphTransition = useCallback(
    (target: 'tundra' | 'savana' | 'jungla' | 'feywild' | 'nucleo') => {
      if (midasMorphDoneRef.current) return;
      midasMorphDoneRef.current = true;
      setMidasMorphStage('morphing');
      if (target === 'nucleo') {
        playDungeonMorphV6NucleoSfx();
      } else if (target === 'feywild') {
        playDungeonMorphV5FeywildSfx();
      } else if (target === 'jungla') {
        playDungeonMorphV4Sfx();
      } else if (target === 'savana') {
        playDungeonMorphV3Sfx();
      } else {
        playDungeonMorphV2Sfx();
      }
      setIsScreenShaking(true);
      setScreenFlash(target === 'nucleo' ? 'gold' : target === 'feywild' ? 'purple' : target === 'savana' ? 'gold' : 'cyan');

      if (midasMorphTimerRef.current) window.clearTimeout(midasMorphTimerRef.current);
      midasMorphTimerRef.current = window.setTimeout(() => {
        setIsScreenShaking(false);
        setScreenFlash(null);
        setMidasMorphStage(target);
      }, 950);
    },
    []
  );

  const replayMidasRoboticVoice = useCallback(() => {
    if (isMidasCap6Intro) {
      if (currentLine.speakerId === 'sistema_midas') {
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasCap6SurpriseStartAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
      }
      return;
    }
    setIsRoboticVoiceSpeaking(true);
    if (isMidasCap5BossEpilogue) {
      speakRoboticMidasCap5FinalPhaseAlert({
        onFinalPhaseStart: () => triggerMidasMorphTransition('nucleo'),
        onEnd: () => setIsRoboticVoiceSpeaking(false),
      });
      return;
    }
    if (isMidasCap5Intro) {
      if (currentLine.id === 'midas_c5_intro_4_sorpresa_final') {
        speakRoboticMidasCap5SurpriseAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
      } else {
        speakRoboticMidasCap5ExtractionAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
      }
      return;
    }
    if (isMidasCap2Intro) {
      speakRoboticMidasGolemsAlert({
        onEnd: () => setIsRoboticVoiceSpeaking(false),
      });
      return;
    }
    if (isMidasCap4BossEpilogue) {
      speakRoboticMidasCap4FeywildAlert({
        onEnd: () => setIsRoboticVoiceSpeaking(false),
      });
      return;
    }
    if (isMidasCap3BossEpilogue) {
      speakRoboticMidasCap3ErrorAlert({
        onRechargeStart: () => triggerMidasMorphTransition('jungla'),
        onEnd: () => setIsRoboticVoiceSpeaking(false),
      });
      return;
    }
    if (isMidasCap2BossEpilogue) {
      speakRoboticMidasV3Alert({
        onLoadingV3Start: () => triggerMidasMorphTransition('savana'),
        onEnd: () => setIsRoboticVoiceSpeaking(false),
      });
      return;
    }
    speakRoboticMidasAlert({
      onLoadingV2Start: () => triggerMidasMorphTransition('tundra'),
      onEnd: () => setIsRoboticVoiceSpeaking(false),
    });
  }, [isMidasCap6Intro, isMidasCap5BossEpilogue, isMidasCap5Intro, currentLine.id, currentLine.speakerId, isMidasCap2Intro, isMidasCap2BossEpilogue, isMidasCap3BossEpilogue, isMidasCap4BossEpilogue, triggerMidasMorphTransition]);

  useEffect(() => {
    if (isStoryCompleted) {
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      if (midasMorphTimerRef.current) {
        window.clearTimeout(midasMorphTimerRef.current);
        midasMorphTimerRef.current = null;
      }
      return;
    }

    if (isMidasCap6Intro) {
      if (currentLine.id === 'midas_c6_intro_1_sorpresa') {
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasCap6SurpriseStartAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
        return () => {
          stopRoboticMidasAlert();
          setIsRoboticVoiceSpeaking(false);
        };
      }
      // Una vez la IA se mete en el cuerpo de Midas, no suena ninguna voz TTS
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      if (currentLine.id === 'midas_c6_intro_2_posesion') {
        playMidasCorruptionMergeSfx();
      }
      return;
    }

    if (isMidasCap6BossEpilogue) {
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      if (currentLine.id === 'midas_c6_epi_2_alma_emerge') {
        playMidasSoulReincarnationSfx();
      } else if (
        currentLine.id === 'midas_c6_epi_9_circulo_dorado' ||
        currentLine.id === 'midas_c6_epi_10_manos_infierno'
      ) {
        playMidasHellBanishSfx();
      }
      return;
    }

    if (isMidasCap5Intro) {
      if (currentLine.id === 'midas_c5_intro_1_extraccion') {
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasCap5ExtractionAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
        return () => {
          stopRoboticMidasAlert();
          setIsRoboticVoiceSpeaking(false);
        };
      }
      if (currentLine.id === 'midas_c5_intro_4_sorpresa_final') {
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasCap5SurpriseAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
        return () => {
          stopRoboticMidasAlert();
          setIsRoboticVoiceSpeaking(false);
        };
      }
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      if (currentLine.id === 'midas_c5_intro_2_haz_polvo_dorado') {
        playMidasGoldenExtractionSfx();
      }
      return;
    }

    if (isMidasCap2Intro) {
      if (currentLine.speakerId === 'sistema_midas') {
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasGolemsAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
        return () => {
          stopRoboticMidasAlert();
          setIsRoboticVoiceSpeaking(false);
        };
      }
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      return;
    }

    if (!isMidasMorphEpilogue) {
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      if (midasMorphTimerRef.current) {
        window.clearTimeout(midasMorphTimerRef.current);
        midasMorphTimerRef.current = null;
      }
      return;
    }

    if (isMidasCap5BossEpilogue) {
      if (currentLineIndex === 0) {
        midasMorphDoneRef.current = false;
        setMidasMorphStage('warning');
        stopRoboticMidasAlert();
        setIsRoboticVoiceSpeaking(false);
        return;
      }

      if (currentLineIndex === 1) {
        setMidasMorphStage('warning');
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasCap5FinalPhaseAlert({
          onFinalPhaseStart: () => triggerMidasMorphTransition('nucleo'),
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
        return () => {
          stopRoboticMidasAlert();
          setIsRoboticVoiceSpeaking(false);
        };
      }

      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
      if (!midasMorphDoneRef.current) {
        triggerMidasMorphTransition('nucleo');
      }
      return;
    }

    if (isMidasCap4BossEpilogue) {
      if (currentLineIndex === 0) {
        midasMorphDoneRef.current = false;
        setMidasMorphStage('warning');
        setIsRoboticVoiceSpeaking(true);
        speakRoboticMidasCap4FeywildAlert({
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
        return () => {
          stopRoboticMidasAlert();
          setIsRoboticVoiceSpeaking(false);
        };
      }

      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);

      if (currentLineIndex === 1) {
        setMidasMorphStage('warning');
        playMidasScreamCollapseSfx();
        return;
      }

      if (!midasMorphDoneRef.current) {
        triggerMidasMorphTransition('feywild');
      }
      return;
    }

    const targetBiome: 'tundra' | 'savana' | 'jungla' = isMidasCap3BossEpilogue
      ? 'jungla'
      : isMidasCap2BossEpilogue
      ? 'savana'
      : 'tundra';

    if (currentLineIndex === 0) {
      midasMorphDoneRef.current = false;
      setMidasMorphStage('warning');
      setIsRoboticVoiceSpeaking(true);
      if (isMidasCap3BossEpilogue) {
        speakRoboticMidasCap3ErrorAlert({
          onRechargeStart: () => triggerMidasMorphTransition('jungla'),
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
      } else if (isMidasCap2BossEpilogue) {
        speakRoboticMidasV3Alert({
          onLoadingV3Start: () => triggerMidasMorphTransition('savana'),
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
      } else {
        speakRoboticMidasAlert({
          onLoadingV2Start: () => triggerMidasMorphTransition('tundra'),
          onEnd: () => setIsRoboticVoiceSpeaking(false),
        });
      }
      return () => {
        stopRoboticMidasAlert();
        setIsRoboticVoiceSpeaking(false);
      };
    }

    stopRoboticMidasAlert();
    setIsRoboticVoiceSpeaking(false);
    if (!midasMorphDoneRef.current) {
      triggerMidasMorphTransition(targetBiome);
    }
  }, [
    isMidasMorphEpilogue,
    isMidasCap2BossEpilogue,
    isMidasCap3BossEpilogue,
    isMidasCap4BossEpilogue,
    isMidasCap5BossEpilogue,
    isMidasCap6Intro,
    isMidasCap6BossEpilogue,
    isMidasCap5Intro,
    isMidasCap2Intro,
    currentLine.id,
    currentLine.speakerId,
    currentLineIndex,
    isStoryCompleted,
    triggerMidasMorphTransition,
  ]);

  useEffect(() => {
    return () => {
      stopRoboticMidasAlert();
      if (midasMorphTimerRef.current) {
        window.clearTimeout(midasMorphTimerRef.current);
      }
    };
  }, []);

  // Typewriter effect
  useEffect(() => {
    setIsTyping(true);
    setDisplayedText('');
    let charIdx = 0;
    const fullText = formatDialogueText(currentLine.text);

    if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);

    typewriterTimerRef.current = setInterval(() => {
      charIdx++;
      if (charIdx <= fullText.length) {
        setDisplayedText(fullText.slice(0, charIdx));
      } else {
        setIsTyping(false);
        if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
      }
    }, 20);

    return () => {
      if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
    };
  }, [currentLineIndex, currentLine.text]);

  // Handle auto-advance
  useEffect(() => {
    if (!isAutoPlay || isTyping) {
      if (autoPlayTimerRef.current) clearTimeout(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setTimeout(() => {
      handleAdvance();
    }, 2200);

    return () => {
      if (autoPlayTimerRef.current) clearTimeout(autoPlayTimerRef.current);
    };
  }, [isAutoPlay, isTyping, currentLineIndex]);

  const handleAdvance = useCallback(() => {
    // If still typing, complete current line instantly
    if (isTyping) {
      if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
      setDisplayedText(formatDialogueText(currentLine.text));
      setIsTyping(false);
      return;
    }

    // Advance to next line
    if (currentLineIndex < dialogueLines.length - 1) {
      setCurrentLineIndex((prev) => prev + 1);
    } else {
      if (isTabernaDuergarEpilogue) {
        handleCompleteStory();
      } else if (isTabernaDuergarMission) {
        setScreenFlash('gold');
        setBattleTransitionAlert(true);
        setTimeout(() => {
          handleStartDrinkingContest();
        }, 1050);
      } else if (isMehetiaEntradaMission) {
        const alreadyCleared = isMissionCompleted(MEHETIA_M1_ID);
        completeQuestMission(MEHETIA_M1_ID, 3);
        if (!alreadyCleared) {
          addGold(14000);
          addCrystals(450);
        }
        setActiveQuestChapter(4);
        handleReturnToQuests();
      } else if (isBoletariaStoryOrEpilogue || isLatriaP5BossEpilogue || isMehetiaBossEpilogue || isPerseoM3Epilogue || isPerseoM2Epilogue || isPerseoM1Epilogue || isMidasCap6BossEpilogue || isMidasCap5BossEpilogue || isMidasCap4BossEpilogue || isMidasCap3BossEpilogue || isMidasCap2BossEpilogue || isMidasCap1BossEpilogue || isMidasEasyEpilogue || isTome2Ch1CidMission || isCh6VerdadGabrielMission || isCh6ForzarPuertaEpilogue || isCh6CasaGabrielMission || isEventoColiseoEpilogue || isColiseoSuenosMission || isBulezauMazmorraEpilogue || isAireMazmorraEpilogue || isGorgonMazmorraEpilogue || isDespertarSuenosMission || isAudienciaBaronMission || isDespachoFertonMission || isMansionFertonLlegadaMission || isBaronMansionMission || isAldeaEpilogue || isLaberintoMission || isTitanEpilogue || isZancudoEpilogue || isCavernaAzulEpilogue || isFuriaCarmesiEpilogue || isRoboEpilogue || isBosqueEpilogue || isPuertasEpilogue || isEmboscadaEpilogue || isAsaltoOrcoEpilogue || isFertonEpilogue || isChispoEncuentroMission || isCallejonHoggoblinsEpilogue || isRecibidorMansionEpilogue || isDurnikEscalerasEpilogue || isPlantaIntermediaMansionEpilogue) {
        handleCompleteStory();
      } else if (isBoletariaCombatIntro || isLatriaFloorIntro || isMehetiaBossIntroMission || isPerseoM3Intro || isPerseoM2Intro || isPerseoM1Intro || isMidasCap6Intro || isMidasCap5Intro || isMidasCap4Intro || isMidasCap3Intro || isMidasCap2Intro || isMidasEasyMission || isTitanMission || isZancudoMission || isCavernaAzulMission || isRoboMission || isBosqueMission || isPuertasMission || isEmboscadaMission || isAsaltoOrcoMission || isFuriaCarmesiMission || (isFertonMission && !isFertonEpilogue) || (isCallejonHoggoblinsMission && !isCallejonHoggoblinsEpilogue) || (isRecibidorMansionMission && !isRecibidorMansionEpilogue) || (isDurnikEscalerasMission && !isDurnikEscalerasEpilogue) || (isPlantaIntermediaMansionMission && !isPlantaIntermediaMansionEpilogue) || (isGorgonMazmorraMission && !isGorgonMazmorraEpilogue) || (isAireMazmorraMission && !isAireMazmorraEpilogue) || (isBulezauMazmorraMission && !isBulezauMazmorraEpilogue)) {
        setScreenFlash(isBoletariaM4Intro || isBoletariaM2Intro ? 'cyan' : isBoletariaM3Intro ? 'red' : isBoletariaM6Intro ? 'purple' : isBoletariaM1Intro ? 'gold' : isLatriaP5Phase2Cinematic ? 'red' : isLatriaP5BossIntro ? 'gold' : isLatriaFloorIntro ? 'purple' : isMehetiaBossIntroMission ? 'red' : isPerseoM3Intro || isPerseoM2Intro || isPerseoM1Intro ? 'cyan' : isMidasCap6Intro ? 'gold' : isMidasCap5Intro ? 'purple' : isMidasCap4Intro ? 'cyan' : isMidasCap3Intro ? 'gold' : isMidasCap2Intro ? 'cyan' : isMidasEasyMission ? 'gold' : isBulezauMazmorraMission ? 'purple' : isAireMazmorraMission ? 'cyan' : isGorgonMazmorraMission ? 'pink' : isPlantaIntermediaMansionMission || isDurnikEscalerasMission || isRecibidorMansionMission ? 'gold' : isCallejonHoggoblinsMission ? 'red' : isFertonMission ? 'gold' : isTitanMission ? 'gold' : isZancudoMission ? 'purple' : isCavernaAzulMission ? 'cyan' : isFuriaCarmesiMission ? 'cyan' : 'red');
        setBattleTransitionAlert(true);
        setTimeout(() => {
          handleStartCombatAfterStory();
        }, 1200);
      } else if (isKitchenMonstersIntro) {
        finishKitchenMonstersIntro();
      } else if (isKitchenIntro) {
        finishKitchenIntro();
      } else if (isForgeIntro) {
        finishForgeIntro();
      } else if (isBoticaIntro) {
        finishBoticaIntro();
      } else if (isOrderHqIntro) {
        finishOrderHqIntro();
      } else {
        handleCompleteStory();
      }
    }
  }, [isTyping, currentLine.text, currentLineIndex, dialogueLines.length, isBoletariaCombatIntro, isBoletariaStoryOrEpilogue, isBoletariaM1Intro, isBoletariaM2Intro, isBoletariaM3Intro, isBoletariaM4Intro, isBoletariaM6Intro, isLatriaFloorIntro, isLatriaP5BossIntro, isLatriaP5Phase2Cinematic, isLatriaP5BossEpilogue, isMehetiaEntradaMission, isMehetiaBossIntroMission, isMehetiaBossEpilogue, isPerseoM3Intro, isPerseoM3Epilogue, isPerseoM2Intro, isPerseoM2Epilogue, isPerseoM1Intro, isPerseoM1Epilogue, isMidasCap6BossEpilogue, isMidasCap6Intro, isMidasCap5BossEpilogue, isMidasCap5Intro, isMidasCap4BossEpilogue, isMidasCap4Intro, isMidasCap3BossEpilogue, isMidasCap3Intro, isMidasCap2BossEpilogue, isMidasCap2Intro, isMidasCap1BossEpilogue, isMidasEasyMission, isMidasEasyEpilogue, isTome2Ch1CidMission, isCh6VerdadGabrielMission, isCh6ForzarPuertaEpilogue, isCh6CasaGabrielMission, isEventoColiseoEpilogue, isColiseoSuenosMission, isBulezauMazmorraMission, isBulezauMazmorraEpilogue, isAireMazmorraMission, isAireMazmorraEpilogue, isGorgonMazmorraMission, isGorgonMazmorraEpilogue, isDespertarSuenosMission, isAudienciaBaronMission, isDespachoFertonMission, isPlantaIntermediaMansionMission, isPlantaIntermediaMansionEpilogue, isDurnikEscalerasMission, isDurnikEscalerasEpilogue, isRecibidorMansionMission, isRecibidorMansionEpilogue, isMansionFertonLlegadaMission, isTabernaDuergarEpilogue, isTabernaDuergarMission, isBaronMansionMission, isAldeaEpilogue, isLaberintoMission, isTitanMission, isTitanEpilogue, isZancudoMission, isZancudoEpilogue, isRoboMission, isRoboEpilogue, isBosqueMission, isBosqueEpilogue, isPuertasMission, isPuertasEpilogue, isEmboscadaMission, isEmboscadaEpilogue, isAsaltoOrcoMission, isAsaltoOrcoEpilogue, isMinasHistoriaMission, isFuriaCarmesiMission, isFuriaCarmesiEpilogue, isCavernaAzulMission, isCavernaAzulEpilogue, isFertonMission, isFertonEpilogue, isHobgoblinBossMission, isHobgoblinBossEpilogue, isChispoEncuentroMission, isCallejonHoggoblinsMission, isCallejonHoggoblinsEpilogue]);

  const handleCompleteStory = () => {
    // Las bienvenidas del fogón y de la forja no son misiones: nunca deben
    // completar la misión 1 ni repartir sus recompensas.
    if (isOrderHqIntro) {
      finishOrderHqIntro();
      return;
    }
    if (isForgeIntro) {
      finishForgeIntro();
      return;
    }
    if (isKitchenIntro) {
      finishKitchenIntro();
      return;
    }
    if (isKitchenMonstersIntro) {
      finishKitchenMonstersIntro();
      return;
    }

    if (isMehetiaEntradaMission) {
      const alreadyCleared = isMissionCompleted(MEHETIA_M1_ID);
      completeQuestMission(MEHETIA_M1_ID, 3);
      if (!alreadyCleared) {
        addGold(14000);
        addCrystals(450);
      }
      setActiveQuestChapter(4);
      handleReturnToQuests();
      return;
    }

    if (!isMehetiaBossEpilogueGarl) {
      launchConfetti();
    }
    setIsStoryCompleted(true);
    setIsAutoPlay(false);

    if (isMidasCap6BossEpilogue || isMidasCap5BossEpilogue || isMidasCap4BossEpilogue || isMidasCap3BossEpilogue || isMidasCap2BossEpilogue || isMidasCap1BossEpilogue || isMidasEasyEpilogue || isTabernaDuergarEpilogue || isEventoColiseoEpilogue || isCh6ForzarPuertaEpilogue) {
      if (isMidasCap6BossEpilogue) {
        unlockHero('midas_nina');
      }
      // Las estrellas y recompensas ya se otorgaron al ganar el evento o el combate.
      return;
    }

    if (isTome2Ch1CidMission) {
      const alreadyCleared = isMissionCompleted('t2_c1_m5_carreta_cid');
      completeQuestMission('t2_c1_m5_carreta_cid', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(25000);
        addCrystals(1000);
        addShelfItem({
          id: `salvoconducto_santuario_kaliria_${Date.now()}`,
          name: 'Salvoconducto del Santuario de Kaliria',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/cid_icono.webp',
          rarity: 'UR',
          priceGold: 30000,
          description: 'Carta de paso entregada por Cid, el caballero esclavo, tras rescatar a Caldo de Dragón entre los escombros del barracón y guiarlos hacia Artorias en Kaliria.',
        });
      }
      return;
    }

    if (isMehetiaEntradaMission) {
      const alreadyCleared = isMissionCompleted(MEHETIA_M1_ID);
      completeQuestMission(MEHETIA_M1_ID, 3);
      if (!alreadyCleared) {
        addGold(14000);
        addCrystals(450);
      }
      setActiveQuestChapter(4);
      handleReturnToQuests();
      return;
    }

    if (isBoletariaM5Dorian) {
      const alreadyCleared = isMissionCompleted(BOLETARIA_M5_DORIAN_ID);
      completeQuestMission(BOLETARIA_M5_DORIAN_ID, 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(20000);
        addCrystals(600);
        addShelfItem({
          id: `vestigio_tormenta_${Date.now()}`,
          name: 'Vestigio de Tormenta',
          category: 'materials',
          count: 1,
          icon: '/assets/items/vestigio_tormenta.svg',
          rarity: 'UR',
          priceGold: 55000,
          description: 'Reliquia del antiguo Reino de Cadiria entregada por el Rey Guerrero Dorian en la Capilla de los Lamentos junto a la misión especial «La Búsqueda del Balrog» (escondido en las montañas de Glacio).',
        });
      }
      return;
    }

    if (isBoletariaCombatIntro || isBoletariaM4Epilogue || isBoletariaM6Epilogue || isMehetiaBossIntroMission || isMehetiaBossEpilogue || isLatriaFloorIntro || isLatriaP5BossEpilogue) {
      return;
    }

    if (isCh6VerdadGabrielMission) {
      const alreadyCleared = isMissionCompleted('m21d_verdad_gabriel');
      completeQuestMission('m21d_verdad_gabriel', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(225000);
        addCrystals(9500);
        addShelfItem({
          id: `insignia_helada_gabriel_${Date.now()}`,
          name: 'Insignia Helada del Verdadero Gabriel',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/verdad_gabriel_thumb.webp',
          rarity: 'UR',
          priceGold: 260000,
          description: 'Emblema de la guardia de Icespear recuperado ante la tumba glacial del verdadero Capitán Gabriel tras descubrir que Cryovain se hizo pasar por él bajo órdenes de sus «Maestros».',
        });
      }
      return;
    }

    if (isCh6CasaGabrielMission) {
      const alreadyCleared = isMissionCompleted('m21b_casa_gabriel');
      completeQuestMission('m21b_casa_gabriel', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(200000);
        addCrystals(8500);
        addShelfItem({
          id: `aldaba_helada_gabriel_${Date.now()}`,
          name: 'Aldaba Escarchada de Gabriel',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/casa_gabriel_thumb.webp',
          rarity: 'UR',
          priceGold: 220000,
          description: 'Aldaba de hierro cubierta de hielo recogida ante la puerta cerrada del Capitán Gabriel al regreso de Caldo de Dragón y Chispo Deez a Icespear.',
        });
      }
      return;
    }

    if (isColiseoSuenosMission) {
      const alreadyCleared = isMissionCompleted('m21_coliseo_suenos');
      completeQuestMission('m21_coliseo_suenos', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(190000);
        addCrystals(8000);
        addShelfItem({
          id: `invitacion_coliseo_varianthel_${Date.now()}`,
          name: 'Sello Real de Varianthel',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/varianthel_thumb.webp',
          rarity: 'UR',
          priceGold: 240000,
          description: 'Pase onírico sellado por el Príncipe de los Sueños que habilita el acceso al Plano de los Sueños y al torneo del Coliseo de los Sueños.',
        });
      }
      return;
    }

    if (isBulezauMazmorraEpilogue) {
      const alreadyCleared = isMissionCompleted('m20_tercera_camara_bulezau');
      completeQuestMission('m20_tercera_camara_bulezau', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(175000);
        addCrystals(7000);
        addShelfItem({
          id: `glandula_putrefaccion_bulezau_epilogo_${Date.now()}`,
          name: 'Glándula de Putrefacción de la Tercera Cámara',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/bulezau_thumb.webp',
          rarity: 'UR',
          priceGold: 210000,
          description: 'Reliquia abisal purificada tras abatir al Bulezau y disipar su miasma verdoso-amarillento en la Tercera Cámara.',
        });
      }
      return;
    }

    if (isAireMazmorraEpilogue) {
      const alreadyCleared = isMissionCompleted('m19_segunda_camara_aire');
      completeQuestMission('m19_segunda_camara_aire', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(160000);
        addCrystals(6500);
        addShelfItem({
          id: `esencia_eterea_aire_epilogo_${Date.now()}`,
          name: 'Esencia Etérea de la Segunda Cámara',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/elemental_aire_thumb.webp',
          rarity: 'UR',
          priceGold: 190000,
          description: 'Núcleo de viento condensado recuperado al disipar al Elemental de Aire de la Segunda Cámara.',
        });
      }
      return;
    }

    if (isPerseoM3Epilogue) {
      const alreadyCleared = isMissionCompleted(PERSEO_M3_ID);
      completeQuestMission(PERSEO_M3_ID, 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(35000);
        addCrystals(1200);
        addShelfItem({
          id: `reliquia_runica_avalon_${Date.now()}`,
          name: 'Reliquia Rúnica de Ávalon',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/chaman_avalon_thumb.webp',
          rarity: 'UR',
          priceGold: 95000,
          description:
            'Foco rúnico fracturado que dejó atrás el Chamán de la isla viajera de Ávalon al colapsar su portal en el Altar de la Escarcha.',
        });
      }
      return;
    }

    if (isPerseoM2Epilogue) {
      const alreadyCleared = isMissionCompleted(PERSEO_M2_ID);
      completeQuestMission(PERSEO_M2_ID, 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(22000);
        addCrystals(750);
        addShelfItem({
          id: `collar_arcano_goblins_${Date.now()}`,
          name: 'Collar Arcano de los Goblins',
          category: 'materials',
          count: 1,
          icon: '/assets/items/collar_hielo_arcano.webp',
          rarity: 'UR',
          priceGold: 65000,
          description:
            'Segundo collar de hielo rúnico arrebatado del cuello del Lobo Terrible tras derrotar a los goblins en el claro del bosque. Sus runas apuntan hacia un altar glacial.',
        });
      }
      return;
    }

    if (isPerseoM1Epilogue) {
      const alreadyCleared = isMissionCompleted(PERSEO_M1_ID);
      completeQuestMission(PERSEO_M1_ID, 3);
      unlockHeroPassive('perseo');
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(15000);
        addCrystals(500);
        addShelfItem({
          id: `collar_hielo_arcano_${Date.now()}`,
          name: 'Collar de Hielo Arcano',
          category: 'materials',
          count: 1,
          icon: '/assets/items/collar_hielo_arcano.webp',
          rarity: 'UR',
          priceGold: 45000,
          description:
            'Collar de hielo rúnico hallado entre el pelaje del Oso Lechuza Polar. Aún despide rastros de magia elemental antinatural.',
        });
      }
      return;
    }

    if (isGorgonMazmorraEpilogue) {
      const alreadyCleared = isMissionCompleted('m18_primera_camara_gorgon');
      completeQuestMission('m18_primera_camara_gorgon', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(145000);
        addCrystals(6000);
        addShelfItem({
          id: `placafierro_gorgon_epilogo_${Date.now()}`,
          name: 'Placa Ferroverde de la Primera Cámara',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/gorgon_thumb.webp',
          rarity: 'UR',
          priceGold: 175000,
          description: 'Trofeo metálico recuperado tras derrotar al Gorgon de Hierro guardián detrás de la puerta rosada de la mazmorra.',
        });
      }
      return;
    }

    if (isDespertarSuenosMission) {
      const alreadyCleared = isMissionCompleted('m17_despertar_suenos');
      completeQuestMission('m17_despertar_suenos', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(130000);
        addCrystals(5500);
        addShelfItem({
          id: `eco_runico_portal_suenos_${Date.now()}`,
          name: 'Sello Rúnico de los Pozos de Pelea',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/chispo_deez_icono.webp',
          rarity: 'UR',
          priceGold: 160000,
          description: 'Resonancia arcana de la antigua mazmorra del Mercado Negro que señala el rastro de Chispo Deez rumbo al Reino de los Sueños.',
        });
      }
      return;
    }

    if (isAudienciaBaronMission) {
      const alreadyCleared = isMissionCompleted('m16_audiencia_baron');
      completeQuestMission('m16_audiencia_baron', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(120000);
        addCrystals(5000);
        addShelfItem({
          id: `invitacion_baron_mercado_negro_${Date.now()}`,
          name: 'Pase de Invitado de Honor del Barón',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/el_baron_icono.webp',
          rarity: 'UR',
          priceGold: 150000,
          description: 'Salvoconducto dorado otorgado por Alistar Vandimere tras erradicar a Ferton y su mansión. Concede libertad total para circular por cualquier rincón del Mercado Negro.',
        });
      }
      return;
    }

    if (isDespachoFertonMission) {
      const alreadyCleared = isMissionCompleted('m15_despacho_ferton');
      completeQuestMission('m15_despacho_ferton', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(100000);
        addCrystals(4000);
        addShelfItem({
          id: `cenizas_sello_ferton_${Date.now()}`,
          name: 'Cenizas y Sello Calcinado de Ferton',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/ferton_icono.webp',
          rarity: 'UR',
          priceGold: 100000,
          description: 'Sello aurífero ennegrecido recogido entre las cenizas de la Mansión de Ferton tras la explosión del alcohol en gas.',
        });
      }
      return;
    }

    if (isPlantaIntermediaMansionEpilogue) {
      const alreadyCleared = isMissionCompleted('m14_planta_intermedia_ferton');
      completeQuestMission('m14_planta_intermedia_ferton', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(70000);
        addCrystals(2800);
        addShelfItem({
          id: `botella_alcohol_gas_ferton_${Date.now()}`,
          name: 'Destilado Etílico de la Mansión',
          category: 'materials',
          count: 1,
          icon: '/assets/items/alcohol_en_gas.webp',
          rarity: 'UR',
          priceGold: 80000,
          description: 'Trofeo de la planta intermedia tras tumbar a 4 oleadas borrachas de Guardia Áurea y hoggoblins con el alcohol en gas de Ultrak.',
        });
      }
      return;
    }

    if (isDurnikEscalerasEpilogue) {
      const alreadyCleared = isMissionCompleted('m13_escaleras_durnik');
      completeQuestMission('m13_escaleras_durnik', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(60000);
        addCrystals(2500);
        addShelfItem({
          id: `soga_y_martillo_durnik_${Date.now()}`,
          name: 'Martillo y Soga de Durnik',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/durnik_thumb.webp',
          rarity: 'UR',
          priceGold: 70000,
          description: 'Trofeo de las escaleras de Ferton tras dejar a su guardaespaldas enano noqueado y bien atado.',
        });
      }
      return;
    }

    if (isRecibidorMansionEpilogue) {
      const alreadyCleared = isMissionCompleted('m12_recibidor_mansion_ferton');
      completeQuestMission('m12_recibidor_mansion_ferton', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(55000);
        addCrystals(2200);
        addShelfItem({
          id: `bandeja_plata_ferton_${Date.now()}`,
          name: 'Bandeja de Plata y Librea de Ferton',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/bugbear_criado_thumb.webp',
          rarity: 'UR',
          priceGold: 60000,
          description: 'Bandeja de plata maciza y emblema de la servidumbre bugbear noqueada en el recibidor de la Mansión Ferton.',
        });
      }
      return;
    }

    if (isMansionFertonLlegadaMission) {
      const alreadyCleared = isMissionCompleted('m11_llegada_mansion_ferton');
      completeQuestMission('m11_llegada_mansion_ferton', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(50000);
        addCrystals(2000);
        addShelfItem({
          id: `tizon_ilusorio_elemental_${Date.now()}`,
          name: 'Ascua Ilusoria del Elemental de Fuego',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/elemental_fuego_icono.webp',
          rarity: 'UR',
          priceGold: 55000,
          description: 'Rescoldo arcano cristalizado tras la magistral ilusión con la que Arlem Díaz atrajo a los hoggoblins y a la Guardia Áurea fuera de la Mansión de Ferton.',
        });
      }
      return;
    }

    if (isBaronMansionMission) {
      const alreadyCleared = isMissionCompleted('m10d_mansion_baron');
      completeQuestMission('m10d_mansion_baron', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(75000);
        addCrystals(3000);
        addShelfItem({
          id: `sello_rey_negro_vandimere_${Date.now()}`,
          name: 'Sello Real del Rey de Negro (Vandimere)',
          category: 'materials',
          count: 1,
          icon: '/assets/items/insignia_mercado_negro_app.webp',
          rarity: 'UR',
          priceGold: 60000,
          description: 'Insignia hexagonal de plata y obsidiana entregada por Alistar Vandimere, Rey de Negro y Rey del Mercado Negro, sellando la cacería brutal contra Ferton.',
        });
      }
      return;
    }

    if (isCallejonHoggoblinsEpilogue) {
      const alreadyCleared = isMissionCompleted('m10c_callejon_hoggoblins');
      completeQuestMission('m10c_callejon_hoggoblins', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(45000);
        addCrystals(1800);
        addShelfItem({
          id: `tunica_sicario_ferton_${Date.now()}`,
          name: 'Túnica Negra y Dorada de Sicario de Ferton',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/hoggoblin_daga_thumb.webp',
          rarity: 'UR',
          priceGold: 40000,
          description: 'Túnica encapuchada negra con bordados dorados requisada a los hoggoblins que tendieron una emboscada en el callejón de la taberna.',
        });
        addShelfItem({
          id: `ing_orejas_goblin_${Date.now()}`,
          name: 'Orejas de Goblin',
          category: 'materials',
          count: 4,
          icon: '/src/assets/images/ing_orejas_goblin.webp',
          rarity: 'SR',
          priceGold: 150,
          description: 'Orejas puntiagudas incautadas a los hoggoblins del callejón para recetas del Fogón.',
        });
        try {
          const stock = loadTavernCookingStock();
          stock['ing_orejas_goblin'] = (stock['ing_orejas_goblin'] || 0) + 4;
          saveTavernCookingStock(stock);
        } catch (e) {
          console.error('Failed to update tavern stock:', e);
        }
      }
      return;
    }

    if (isChispoEncuentroMission) {
      const alreadyCleared = isMissionCompleted('m10b_encuentro_chispo');
      completeQuestMission('m10b_encuentro_chispo', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(30000);
        addCrystals(1200);
        addShelfItem({
          id: `jarra_glimmerstone_marduk_${Date.now()}`,
          name: 'Jarra Conmemorativa de Marduk y Glimmerstone',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/chispo_deez_icono.webp',
          rarity: 'UR',
          priceGold: 30000,
          description: 'Jarra de acero enano y oro grabada con el sol de Marduk, testigo del encuentro entre Chispo Deez y Pepe Loux en la taberna de Icespear.',
        });
      }
      return;
    }

    if (isHobgoblinBossEpilogue) {
      const alreadyCleared = isMissionCompleted('m10_hobgoblin_boss');
      completeQuestMission('m10_hobgoblin_boss', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(60000);
        addCrystals(2500);
        addShelfItem({
          id: `trabuco_oro_capataz_${Date.now()}`,
          name: 'Trabuco de Fuego de Ébano y Oro de Ferton',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/hobgoblin_capataz_thumb.webp',
          rarity: 'UR',
          priceGold: 45000,
          description: 'Arma de fuego artesanal con boca de bronce acampanada y recámara de oro requisada al Capataz de Ferton.',
        });
        addShelfItem({
          id: `salvoconducto_mercado_negro_${Date.now()}`,
          name: 'Salvoconducto Real del Mercado Negro',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/hobgoblin_capataz_thumb.webp',
          rarity: 'UR',
          priceGold: 50000,
          description: 'Pase maestro con el sello del halcón y la cadena de oro de Ferton para comerciar sin restricciones en el Mercado Negro.',
        });
      }
      return;
    }

    if (isFertonEpilogue) {
      const alreadyCleared = isMissionCompleted('m9_emboscada_ferton');
      completeQuestMission('m9_emboscada_ferton', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(40000);
        addCrystals(1500);
        addShelfItem({
          id: `manuscrito_ordenes_ferton_${Date.now()}`,
          name: 'Órdenes Selladas y Blasón de Ferton',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/guarda_negro_espada_thumb.webp',
          rarity: 'UR',
          priceGold: 35000,
          description: 'Manifiesto confidencial requisado del carromato con la firma de Ferton y la ruta secreta hacia los puestos de avanzada del Mercado Negro.',
        });
      }
      return;
    }

    if (isCapitulo3IntroMission) {
      const alreadyCleared = isMissionCompleted('m8_intro_capitulo3');
      completeQuestMission('m8_intro_capitulo3', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(25000);
        addCrystals(1000);
        addShelfItem({
          id: `efigie_ilusion_arlem_${Date.now()}`,
          name: 'Efigie Ilusoria de Arlem Orco',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/arlem_orco_thumb.webp',
          rarity: 'UR',
          priceGold: 25000,
          description: 'Tótem arcano imbuido con magia de alteración e ilusión menor. Conmemora el brillante engaño que desalojó el campamento orco del bosque sin derramar una sola gota de sangre.',
        });
      }
      return;
    }

    if (isAldeaEpilogue) {
      const alreadyCleared = isMissionCompleted('m7_epilogo_aldea');
      completeQuestMission('m7_epilogo_aldea', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(20000);
        addCrystals(800);
        addShelfItem({
          id: `emblema_glimmerstone_${Date.now()}`,
          name: 'Emblema de Glimmerstone y Sombra del Laberinto',
          category: 'materials',
          count: 1,
          icon: '/assets/items/llave_laberinto_desactivada.webp',
          rarity: 'UR',
          priceGold: 20000,
          description: 'Insignia de gratitud del clan enano de Glimmerstone y vestigio sombrío del titiritero que selló el destino de Lord Vaelas.',
        });
      }
      return;
    }

    if (isLaberintoMission) {
      const alreadyCleared = isMissionCompleted('m6_puerta_laberinto');
      completeQuestMission('m6_puerta_laberinto', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(15000);
        addCrystals(500);
        addShelfItem({
          id: `llave_desactivada_lloth_${Date.now()}`,
          name: 'Llave Inerte del Laberinto de Lloth',
          category: 'materials',
          count: 1,
          icon: '/assets/items/llave_laberinto_desactivada.webp',
          rarity: 'UR',
          priceGold: 15000,
          description: 'Llave de obsidiana con forma de araña arrojada tras el sellado del laberinto. Su amatista central está apagada y sus runas inertes: símbolo de la traición y perdición eterna de Lord Vaelas.',
        });
      }
      return;
    }

    if (isTitanEpilogue) {
      const alreadyCleared = isMissionCompleted('m6_cuevas_titan');
      completeQuestMission('m6_cuevas_titan', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(12000);
        addCrystals(400);
        addShelfItem({
          id: `pelaje_electrico_titan_${Date.now()}`,
          name: 'Pelaje Electrificado de Titán',
          category: 'materials',
          count: 1,
          icon: '/assets/items/cuero.webp',
          rarity: 'SSR',
          priceGold: 9500,
          description: 'Manto de cerdas del Titán Melenudo que aún chisporrotea con descargas eléctricas puras del Underdark.',
        });
      }
      return;
    }

    if (isZancudoEpilogue) {
      const alreadyCleared = isMissionCompleted('m5_cuevas_zancudo');
      completeQuestMission('m5_cuevas_zancudo', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(10000);
        addCrystals(350);
        addShelfItem({
          id: `pata_aguja_zancudo_${Date.now()}`,
          name: 'Aguja Espectral de Zancudo',
          category: 'materials',
          count: 1,
          icon: '/assets/items/fragmento_de_quitina.webp',
          rarity: 'SSR',
          priceGold: 8000,
          description: 'Pata larguísima e hiperdensa impregnada de magia sombría del Underdark.',
        });
      }
      return;
    }

    if (isCavernaAzulEpilogue) {
      const alreadyCleared = isMissionCompleted('m4_cuevas_azul');
      completeQuestMission('m4_cuevas_azul', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(8000);
        addCrystals(250);
        addShelfItem({
          id: `aguja_criogenica_viral_${Date.now()}`,
          name: 'Aguja Criogénica Parasitaria',
          category: 'materials',
          count: 1,
          icon: '/assets/items/fragmento_de_quitina.webp',
          rarity: 'SSR',
          priceGold: 6000,
          description: 'Púa glacial extraída de los acechadores congelados que inocula la mutación viral arácnida.',
        });
      }
      return;
    }

    if (isFuriaCarmesiEpilogue) {
      const alreadyCleared = isMissionCompleted('m3_cuevas_rojo');
      completeQuestMission('m3_cuevas_rojo', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(7000);
        addCrystals(250);
        addShelfItem({
          id: `huevo_carmesi_calcificado_${Date.now()}`,
          name: 'Huevo Carmesí Calcificado',
          category: 'materials',
          count: 1,
          icon: '/assets/items/fragmento_de_quitina.webp',
          rarity: 'SSR',
          priceGold: 5000,
          description: 'Huevo mutante petrificado de la cámara de cría tras la purga de Edacorn. Reliquia repleta de maná primigenio.',
        });
        addShelfItem({
          id: `ing_huevos_araknoide_${Date.now()}`,
          name: 'Huevos de Araknoide',
          category: 'materials',
          count: 4,
          icon: '/assets/items/ing_huevos_araknoide.webp',
          rarity: 'SR',
          priceGold: 160,
          description: 'Huevos translúcidos recolectados en los nidos carmesíes de la colonia. Ingrediente exótico con suave luminiscencia nutritiva.',
        });
        addShelfItem({
          id: `ing_larvas_araknoide_${Date.now()}`,
          name: 'Larvas de Araknoide',
          category: 'materials',
          count: 4,
          icon: '/assets/items/ing_larvas_araknoide.webp',
          rarity: 'SR',
          priceGold: 150,
          description: 'Larvas cavernícolas ricas en proteínas y maná residual. Crujientes al saltear y de gran valor culinario.',
        });
        try {
          const stock = loadTavernCookingStock();
          stock['ing_huevos_araknoide'] = (stock['ing_huevos_araknoide'] || 0) + 4;
          stock['ing_larvas_araknoide'] = (stock['ing_larvas_araknoide'] || 0) + 4;
          saveTavernCookingStock(stock);
        } catch (e) {
          console.error('Failed to update tavern stock:', e);
        }
      }
      return;
    }

    if (isMinasHistoriaMission) {
      const alreadyCleared = isMissionCompleted('m5_minas_historia');
      completeQuestMission('m5_minas_historia', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(5000);
        addCrystals(200);
        addShelfItem({
          id: `plata_glimmerstone_${Date.now()}`,
          name: 'Lingote de Plata Glimmerstone',
          category: 'materials',
          count: 2,
          icon: '/assets/items/lingote_de_plata.webp',
          rarity: 'SSR',
          priceGold: 3500,
          description: 'Plata subterránea pura de máxima pureza extraída por los hermanos Boran y Thora en las minas profundas.',
        });
      }
      return;
    }

    if (isAsaltoOrcoEpilogue) {
      // Oro, joyas y materiales de sastrería orcos ya fueron otorgados al vencer al Caudillo Gorrak en combate.
      return;
    }

    if (isEmboscadaEpilogue) {
      addGold(4000);
      addCrystals(150);
      addShelfItem({
        id: `kebab_recompensa_${Date.now()}`,
        name: 'Kebab Especiado de Mercader',
        category: 'food',
        count: 2,
        icon: '/assets/items/kebab.webp',
        rarity: 'SR',
        priceGold: 800,
        description: 'Suculenta porción de carne asada con hierbas de montaña entregada como muestra de agradecimiento por la caravana rescatada.',
      });
      addShelfItem({
        id: `tortilla_recompensa_${Date.now()}`,
        name: 'Tortilla de Patatas de la Caravana',
        category: 'food',
        count: 1,
        icon: '/assets/items/tortilla_patata.webp',
        rarity: 'SSR',
        priceGold: 1500,
        description: 'Generosa tortilla recién preparada por los mercaderes agradecidos tras ahuyentar a los bandidos de los riscos.',
      });
      return;
    }

    if (isPuertasEpilogue) {
      const alreadyCleared = isMissionCompleted('m4_puertas_selladas');
      completeQuestMission('m4_puertas_selladas', 3);
      setActiveQuestChapter(2);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(8000);
        addCrystals(300);
        addShelfItem({
          id: 'coraza_quitinosa_titan',
          name: 'Placas del Devorador Quitinoso',
          category: 'materials',
          count: 1,
          icon: '/assets/items/fragmento_de_quitina.webp',
          rarity: 'SSR',
          priceGold: 6000,
          description: 'Placas titánicas de quitina adamantina arrancadas del Devorador Quitinoso en las Puertas de Glimmerstone.',
        });
        addShelfItem({
          id: `ing_carne_devorador_${Date.now()}`,
          name: 'Carne de Devorador',
          category: 'materials',
          count: 3,
          icon: '/assets/items/ing_carne_devorador.webp',
          rarity: 'SSR',
          priceGold: 240,
          description: 'Carne densa y marmolada protegida por la coraza quitinosa del Devorador. Jugosa, potente y digna de un banquete colosal.',
        });
        try {
          const stock = loadTavernCookingStock();
          stock['ing_carne_devorador'] = (stock['ing_carne_devorador'] || 0) + 3;
          saveTavernCookingStock(stock);
        } catch (e) {
          console.error('Failed to update tavern stock:', e);
        }
      }
      return;
    }

    if (isRoboEpilogue) {
      const alreadyCleared = isMissionCompleted('m2_robo');
      completeQuestMission('m2_robo', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(2000);
        addCrystals(100);
      }
      return;
    }

    if (isBosqueEpilogue) {
      const alreadyCleared = isMissionCompleted('m3_bosque');
      completeQuestMission('m3_bosque', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(4000);
        addCrystals(150);
        addShelfItem({
          id: `ing_orejas_goblin_${Date.now()}`,
          name: 'Orejas de Goblin',
          category: 'materials',
          count: 3,
          icon: '/src/assets/images/ing_orejas_goblin.webp',
          rarity: 'SR',
          priceGold: 150,
          description: 'Orejas puntiagudas recolectadas de los goblins del bosque para el Fogón de la taberna.',
        });
        try {
          const stock = loadTavernCookingStock();
          stock['ing_orejas_goblin'] = (stock['ing_orejas_goblin'] || 0) + 3;
          saveTavernCookingStock(stock);
        } catch (e) {
          console.error('Failed to update tavern stock:', e);
        }
      }
      return;
    }

    if (isBosqueMission) {
      const alreadyCleared = isMissionCompleted('m3_bosque');
      completeQuestMission('m3_bosque', 3);
      if (alreadyCleared) {
        setStoryReplayNoCurrency(true);
      } else {
        addGold(3000);
        addCrystals(150);
        addShelfItem({
          id: `ing_orejas_goblin_${Date.now()}`,
          name: 'Orejas de Goblin',
          category: 'materials',
          count: 3,
          icon: '/src/assets/images/ing_orejas_goblin.webp',
          rarity: 'SR',
          priceGold: 150,
          description: 'Orejas puntiagudas recolectadas de los goblins del bosque para el Fogón de la taberna.',
        });
        try {
          const stock = loadTavernCookingStock();
          stock['ing_orejas_goblin'] = (stock['ing_orejas_goblin'] || 0) + 3;
          saveTavernCookingStock(stock);
        } catch (e) {
          console.error('Failed to update tavern stock:', e);
        }
      }
      return;
    }

    const alreadyClearedTirano = isMissionCompleted('m1_tirano');
    completeQuestMission('m1_tirano', 3);
    if (alreadyClearedTirano) {
      setStoryReplayNoCurrency(true);
    } else {
      addGold(2500);
      addCrystals(150);
      addShelfItem({
        id: 'escamas_cryovain_recompensa',
        name: 'Escamas de Cryovain',
        category: 'materials',
        count: 2,
        icon: '/assets/items/escamas_de_cryovain.webp',
        rarity: 'SSR',
        priceGold: 2000,
        description: 'Gélidas escamas desprendidas del dragón blanco Cryovain tras su ataque a Icespear.',
      });
    }
  };

  const handleSkipStory = () => {
    setIsSkipConfirmOpen(false);
    if (isKitchenIntro) {
      finishKitchenIntro();
      return;
    }
    if (isKitchenMonstersIntro) {
      finishKitchenMonstersIntro();
      return;
    }
    if (isForgeIntro) {
      finishForgeIntro();
      return;
    }
    if (isBoticaIntro) {
      finishBoticaIntro();
      return;
    }
    if (isOrderHqIntro) {
      finishOrderHqIntro();
      return;
    }
    if (isMehetiaEntradaMission) {
      const alreadyCleared = isMissionCompleted(MEHETIA_M1_ID);
      completeQuestMission(MEHETIA_M1_ID, 3);
      if (!alreadyCleared) {
        addGold(14000);
        addCrystals(450);
      }
      setActiveQuestChapter(4);
      handleReturnToQuests();
      return;
    }
    if (isBoletariaCombatIntro || isMehetiaBossIntroMission || isLatriaFloorIntro) {
      handleStartCombatAfterStory();
      return;
    }
    if (isBoletariaStoryOrEpilogue || isLatriaP5BossEpilogue || isMehetiaBossEpilogue || isTome2Ch1CidMission || isCh6VerdadGabrielMission || isCh6ForzarPuertaEpilogue || isCh6CasaGabrielMission || isEventoColiseoEpilogue || isColiseoSuenosMission) {
      handleCompleteStory();
      return;
    }
    if (isBulezauMazmorraEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isBulezauMazmorraMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isAireMazmorraEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isAireMazmorraMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isPerseoM3Epilogue) {
      handleCompleteStory();
      return;
    }
    if (isPerseoM3Intro) {
      handleStartCombatAfterStory();
      return;
    }
    if (isPerseoM2Epilogue) {
      handleCompleteStory();
      return;
    }
    if (isPerseoM2Intro) {
      handleStartCombatAfterStory();
      return;
    }
    if (isPerseoM1Epilogue) {
      handleCompleteStory();
      return;
    }
    if (isPerseoM1Intro) {
      handleStartCombatAfterStory();
      return;
    }
    if (isGorgonMazmorraEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isGorgonMazmorraMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isDespertarSuenosMission) {
      handleCompleteStory();
      return;
    }
    if (isAudienciaBaronMission) {
      handleCompleteStory();
      return;
    }
    if (isDespachoFertonMission) {
      handleCompleteStory();
      return;
    }
    if (isPlantaIntermediaMansionEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isPlantaIntermediaMansionMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isDurnikEscalerasEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isDurnikEscalerasMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isRecibidorMansionEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isRecibidorMansionMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isMansionFertonLlegadaMission || isTabernaDuergarEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isTabernaDuergarMission) {
      handleStartDrinkingContest();
      return;
    }
    if (isMidasCap6BossEpilogue || isMidasCap5BossEpilogue || isMidasCap4BossEpilogue || isMidasCap3BossEpilogue || isMidasCap2BossEpilogue || isMidasCap1BossEpilogue) {
      stopRoboticMidasAlert();
      handleCompleteStory();
      return;
    }
    if (isMidasCap6Intro || isMidasCap5Intro || isMidasCap4Intro || isMidasCap3Intro || isMidasCap2Intro) {
      stopRoboticMidasAlert();
      handleStartCombatAfterStory();
      return;
    }
    if (isMidasEasyEpilogue) {
      handleCompleteStory();
      return;
    }
    if (isMidasEasyMission) {
      handleStartCombatAfterStory();
      return;
    }
    if (isLaberintoMission || isTitanEpilogue || isZancudoEpilogue || isCavernaAzulEpilogue || isFuriaCarmesiEpilogue || isMinasHistoriaMission || isEmboscadaEpilogue || isRoboEpilogue || isBosqueEpilogue || isPuertasEpilogue || isAsaltoOrcoEpilogue) {
      handleCompleteStory();
    } else if (isTitanMission || isZancudoMission || isCavernaAzulMission || isEmboscadaMission || isRoboMission || isBosqueMission || isPuertasMission || isFuriaCarmesiMission) {
      handleStartCombatAfterStory();
    } else {
      handleCompleteStory();
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const muted = sound.toggleMute();
    if (muted) {
      stopRoboticMidasAlert();
      setIsRoboticVoiceSpeaking(false);
    }
    setIsMuted(muted);
  };

  const handleToggleAutoPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAutoPlay((prev) => !prev);
  };

  const handleOpenBacklog = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsBacklogOpen(true);
  };

  const handleStartDrinkingContest = () => {
    setSelectedCombatMissionId('m10e_taberna_duergar');
    setPendingMissionLaunch({
      missionId: 'm10e_taberna_duergar',
      destination: 'drinking_contest',
    });
    navigateTo('party', true);
  };

  const handleStartCombatAfterStory = () => {
    if (isTitanMission) {
      setSelectedCombatMissionId('m6_cuevas_titan');
    } else if (isZancudoMission) {
      setSelectedCombatMissionId('m5_cuevas_zancudo');
    } else if (isCavernaAzulMission) {
      setSelectedCombatMissionId('m4_cuevas_azul');
    } else if (isFuriaCarmesiMission) {
      setSelectedCombatMissionId('m3_cuevas_rojo');
    } else if (isMinasHistoriaMission) {
      setSelectedCombatMissionId('m3_cuevas_rojo');
    } else if (isAsaltoOrcoMission) {
      setSelectedCombatMissionId('evento_asalto_orco');
    } else if (isEmboscadaMission) {
      setSelectedCombatMissionId('evento_emboscada_bandidos');
    } else if (isPuertasMission) {
      setSelectedCombatMissionId('m4_puertas_selladas');
    } else if (isBosqueMission) {
      setSelectedCombatMissionId('m3_bosque');
    } else if (isBulezauMazmorraMission) {
      setSelectedCombatMissionId('m20_tercera_camara_bulezau');
    } else if (isAireMazmorraMission) {
      setSelectedCombatMissionId('m19_segunda_camara_aire');
    } else if (isPerseoM3Intro) {
      setSelectedCombatMissionId(PERSEO_M3_ID);
    } else if (isPerseoM2Intro) {
      setSelectedCombatMissionId(PERSEO_M2_ID);
    } else if (isPerseoM1Intro) {
      setSelectedCombatMissionId(PERSEO_M1_ID);
    } else if (isGorgonMazmorraMission) {
      setSelectedCombatMissionId('m18_primera_camara_gorgon');
    } else if (isPlantaIntermediaMansionMission) {
      setSelectedCombatMissionId('m14_planta_intermedia_ferton');
    } else if (isDurnikEscalerasMission) {
      setSelectedCombatMissionId('m13_escaleras_durnik');
    } else if (isRecibidorMansionMission) {
      setSelectedCombatMissionId('m12_recibidor_mansion_ferton');
    } else if (isCallejonHoggoblinsMission) {
      setSelectedCombatMissionId('m10c_callejon_hoggoblins');
    } else if (isHobgoblinBossMission) {
      setSelectedCombatMissionId('m10_hobgoblin_boss');
    } else if (isFertonMission) {
      setSelectedCombatMissionId('m9_emboscada_ferton');
    } else if (isRoboMission) {
      setSelectedCombatMissionId('m2_robo');
    } else if (isTome2Ch1AranaMission) {
      setSelectedCombatMissionId('t2_c1_m4_arana_acorazada');
    } else if (isTome2Ch1ArmaduraMission) {
      setSelectedCombatMissionId('t2_c1_m3_custodios_anillo');
    } else if (isTome2Ch1JauriaMission) {
      setSelectedCombatMissionId('t2_c1_m2_jauria_salas');
    } else if (isMidasCap6Intro) {
      setSelectedCombatMissionId('midas_dungeon_rematch_c1');
    } else if (isMidasCap5Intro) {
      setSelectedCombatMissionId('midas_lvl_5_1');
    } else if (isMidasCap4Intro) {
      setSelectedCombatMissionId('midas_lvl_4_1');
    } else if (isMidasCap3Intro) {
      setSelectedCombatMissionId('midas_lvl_3_1');
    } else if (isMidasCap2Intro) {
      setSelectedCombatMissionId('midas_lvl_2_1');
    } else if (isMidasEasyMission) {
      setSelectedCombatMissionId(selectedCombatMissionId === 'midas_lvl_1_1' ? 'midas_lvl_1_1' : 'midas_dungeon_easy');
    } else if (isMehetiaBossIntroMission) {
      setSelectedCombatMissionId(MEHETIA_M4_ID);
    } else if (isLatriaP1Intro) {
      setSelectedCombatMissionId(LATRIA_P1_ID);
    } else if (isLatriaP2Intro) {
      setSelectedCombatMissionId(LATRIA_P2_ID);
    } else if (isLatriaP3Intro) {
      setSelectedCombatMissionId(LATRIA_P3_ID);
    } else if (isLatriaP4Intro) {
      setSelectedCombatMissionId(LATRIA_P4_ID);
    } else if (isLatriaP5BossIntro) {
      setSelectedCombatMissionId(LATRIA_P5_BOSS_ID);
    } else if (isLatriaP5Phase2Cinematic) {
      setSelectedCombatMissionId(LATRIA_P5_BOSS_P2_ID);
    } else if (isBoletariaM1Intro) {
      setSelectedCombatMissionId(BOLETARIA_M1_RECIBIDOR_ID);
    } else if (isBoletariaM2Intro) {
      setSelectedCombatMissionId(BOLETARIA_M2_BERBALANGS_ID);
    } else if (isBoletariaM3Intro) {
      setSelectedCombatMissionId(BOLETARIA_M3_DEMONIO_HUESO_ID);
    } else if (isBoletariaM4Intro) {
      setSelectedCombatMissionId(BOLETARIA_M4_ALLANT_ID);
    } else if (isBoletariaM6Intro) {
      setSelectedCombatMissionId(BOLETARIA_M6_FINAL_NEXO_ID);
    } else if (isTome2Ch1BarraconMission) {
      setSelectedCombatMissionId('t2_c1_m1_trincheras_nomuertos');
    } else {
      setSelectedCombatMissionId('m1_tirano');
    }
    if (onLaunchCombat) {
      onLaunchCombat();
    } else {
      navigateTo('combat');
    }
  };

  // La bienvenida de Paco no es una misión: al terminar se vuelve directo al fogón.
  const finishKitchenIntro = () => {
    if (onFinish) {
      onFinish();
    } else {
      navigateTo('cooking');
    }
  };

  // La charla de la cocina exótica tampoco es una misión: vuelve al Fogón.
  const finishKitchenMonstersIntro = () => {
    if (onFinish) {
      onFinish();
    } else {
      navigateTo('cooking');
    }
  };

  // La bienvenida de Goryn tampoco es una misión: al terminar se vuelve a la forja.
  const finishForgeIntro = () => {
    if (onFinish) {
      onFinish();
    } else {
      navigateTo('forge');
    }
  };

  const finishBoticaIntro = () => {
    if (onFinish) {
      onFinish();
    } else {
      navigateTo('tavern');
    }
  };

  // La presentación de Nala tampoco es una misión: al terminar se vuelve a la Sede de Orden.
  const finishOrderHqIntro = () => {
    if (onFinish) {
      onFinish();
    } else {
      navigateTo('order');
    }
  };

  const handleReturnToQuests = () => {
    stopRoboticMidasAlert();
    if (isPerseoM1Intro || isPerseoM1Epilogue || isPerseoM2Intro || isPerseoM2Epilogue || isPerseoM3Intro || isPerseoM3Epilogue) {
      setActiveQuestTome(PERSEO_QUEST_TOME_ID);
      setActiveQuestChapter(1);
    }
    if (isMidasCap6BossEpilogue || isMidasCap6Intro || isMidasCap5BossEpilogue || isMidasCap4BossEpilogue || isMidasCap3BossEpilogue || isMidasCap2BossEpilogue || isMidasCap1BossEpilogue || isMidasEasyEpilogue) {
      safeStorage.setItem('cdd_midas_open_chapter_menu_on_return', 'true');
      setActiveQuestTome('training_bastion');
    }
    if (isAsaltoOrcoEpilogue || isEmboscadaEpilogue) {
      setSelectedCombatMissionId(null);
      navigateTo('world');
      return;
    }
    if (onFinish) {
      onFinish();
    } else {
      navigateTo('quest');
    }
  };


  return (
    <div
      onClick={handleAdvance}
      className={`relative w-full h-full flex flex-col justify-between overflow-hidden select-none bg-black cursor-pointer ${
        isScreenShaking ? 'animate-fgo-shake' : ''
      }`}
    >
      {/* 1. SCENE BACKGROUND */}
      {isMidasMorphEpilogue ? (
        <>
          {midasMorphStage === 'warning' && (
            <img
              src={
                isMidasCap5BossEpilogue
                  ? '/assets/backgrounds/boveda_midas_feerico.webp'
                  : isMidasCap4BossEpilogue
                  ? '/assets/backgrounds/boveda_midas_jungla.webp'
                  : isMidasCap3BossEpilogue
                  ? '/assets/backgrounds/boveda_midas_savana.webp'
                  : isMidasCap2BossEpilogue
                  ? '/assets/backgrounds/sala_caballero_escarcha.webp'
                  : '/assets/backgrounds/boveda_midas_veneno.webp'
              }
              alt={
                isMidasCap5BossEpilogue
                  ? 'Bóveda de Midas Capítulo V: Bosque Feérico (Feywild)'
                  : isMidasCap4BossEpilogue
                  ? 'Bóveda de Midas Capítulo IV: Jungla de Trueno'
                  : isMidasCap3BossEpilogue
                  ? 'Bóveda de Midas Capítulo III: Savana Ardiente'
                  : isMidasCap2BossEpilogue
                  ? 'Sala del Caballero de Escarcha'
                  : 'Bóveda de Midas Capítulo I'
              }
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
            />
          )}
          {midasMorphStage === 'morphing' && (
            <>
              <img
                src={
                  isMidasCap5BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_nucleo.webp'
                    : isMidasCap4BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_feerico.webp'
                    : isMidasCap3BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_jungla.webp'
                    : isMidasCap2BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_savana.webp'
                    : '/assets/backgrounds/boveda_midas_tundra.webp'
                }
                alt={
                  isMidasCap5BossEpilogue
                    ? 'Bóveda de Midas Capítulo VI: Corazón del Semiplano (Núcleo)'
                    : isMidasCap4BossEpilogue
                    ? 'Bóveda de Midas Capítulo V: Bosque Feérico (Feywild)'
                    : isMidasCap3BossEpilogue
                    ? 'Bóveda de Midas Capítulo IV: Jungla de Trueno'
                    : isMidasCap2BossEpilogue
                    ? 'Bóveda de Midas Capítulo III: Savana Ardiente'
                    : 'Bóveda de Midas Capítulo II: Tundra'
                }
                className={`${
                  isMidasCap5BossEpilogue
                    ? 'animate-midas-nucleo-burst'
                    : isMidasCap4BossEpilogue
                    ? 'animate-midas-feywild-burst'
                    : isMidasCap3BossEpilogue
                    ? 'animate-midas-jungla-burst'
                    : isMidasCap2BossEpilogue
                    ? 'animate-midas-savana-burst'
                    : 'animate-midas-tundra-burst'
                } absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0`}
              />
              <img
                src={
                  isMidasCap5BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_feerico.webp'
                    : isMidasCap4BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_jungla.webp'
                    : isMidasCap3BossEpilogue
                    ? '/assets/backgrounds/boveda_midas_savana.webp'
                    : isMidasCap2BossEpilogue
                    ? '/assets/backgrounds/sala_caballero_escarcha.webp'
                    : '/assets/backgrounds/boveda_midas_veneno.webp'
                }
                alt={
                  isMidasCap5BossEpilogue
                    ? 'Colapso Capítulo V: Bosque Feérico'
                    : isMidasCap4BossEpilogue
                    ? 'Colapso Capítulo IV'
                    : isMidasCap3BossEpilogue
                    ? 'Colapso Capítulo III'
                    : isMidasCap2BossEpilogue
                    ? 'Colapso Capítulo II'
                    : 'Colapso Capítulo I'
                }
                className="animate-midas-glitch-tear absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0"
              />
            </>
          )}
          {midasMorphStage === 'tundra' && (
            <img
              src="/assets/backgrounds/boveda_midas_tundra.webp"
              alt="Bóveda de Midas Capítulo II: Tundra"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-opacity duration-500"
            />
          )}
          {midasMorphStage === 'savana' && (
            <img
              src="/assets/backgrounds/boveda_midas_savana.webp"
              alt="Bóveda de Midas Capítulo III: Savana Ardiente"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-opacity duration-500"
            />
          )}
          {midasMorphStage === 'jungla' && (
            <img
              src="/assets/backgrounds/boveda_midas_jungla.webp"
              alt="Bóveda de Midas Capítulo IV: Jungla de Trueno"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-opacity duration-500"
            />
          )}
          {midasMorphStage === 'feywild' && (
            <img
              src="/assets/backgrounds/boveda_midas_feerico.webp"
              alt="Bóveda de Midas Capítulo V: Bosque Feérico (Feywild)"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-opacity duration-500"
            />
          )}
          {midasMorphStage === 'nucleo' && (
            <img
              src="/assets/backgrounds/boveda_midas_nucleo.webp"
              alt="Bóveda de Midas Capítulo VI: Corazón del Semiplano (Núcleo)"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-opacity duration-500"
            />
          )}

          {/* Midas V2/V3/V4/V5/V6 Glitch Scanlines & Transformation Overlay */}
          {midasMorphStage === 'warning' && (!isMidasCap5BossEpilogue || currentLineIndex === 1) && (
            <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
              <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(239,68,68,0.12)_0px,rgba(239,68,68,0.12)_2px,transparent_2px,transparent_6px)] opacity-75" />
              <div className="animate-midas-scanline absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-red-500/30 to-transparent" />
              <div className="absolute inset-0 shadow-[inset_0_0_85px_rgba(220,38,38,0.65)] animate-pulse" />
            </div>
          )}

          {midasMorphStage === 'morphing' && (
            <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
              <div
                className={`absolute inset-0 ${
                  isMidasCap5BossEpilogue
                    ? 'bg-[repeating-linear-gradient(0deg,rgba(251,191,36,0.28)_0px,rgba(251,191,36,0.28)_3px,transparent_3px,transparent_8px)]'
                    : isMidasCap4BossEpilogue
                    ? 'bg-[repeating-linear-gradient(0deg,rgba(217,70,239,0.24)_0px,rgba(217,70,239,0.24)_3px,transparent_3px,transparent_9px)]'
                    : isMidasCap3BossEpilogue
                    ? 'bg-[repeating-linear-gradient(0deg,rgba(16,185,129,0.24)_0px,rgba(16,185,129,0.24)_3px,transparent_3px,transparent_9px)]'
                    : isMidasCap2BossEpilogue
                    ? 'bg-[repeating-linear-gradient(0deg,rgba(245,158,11,0.24)_0px,rgba(245,158,11,0.24)_3px,transparent_3px,transparent_9px)]'
                    : 'bg-[repeating-linear-gradient(0deg,rgba(34,211,238,0.22)_0px,rgba(34,211,238,0.22)_3px,transparent_3px,transparent_9px)]'
                }`}
              />
              <div
                className={`absolute inset-0 mix-blend-screen animate-pulse ${
                  isMidasCap5BossEpilogue
                    ? 'bg-amber-300/45'
                    : isMidasCap4BossEpilogue
                    ? 'bg-fuchsia-400/30'
                    : isMidasCap3BossEpilogue
                    ? 'bg-emerald-400/30'
                    : isMidasCap2BossEpilogue
                    ? 'bg-amber-400/30'
                    : 'bg-cyan-300/25'
                }`}
              />
              <div
                className={`absolute top-[22%] inset-x-0 h-5 blur-[1px] -translate-x-4 ${
                  isMidasCap5BossEpilogue
                    ? 'bg-yellow-100/65'
                    : isMidasCap4BossEpilogue
                    ? 'bg-fuchsia-200/55'
                    : isMidasCap3BossEpilogue
                    ? 'bg-emerald-200/55'
                    : isMidasCap2BossEpilogue
                    ? 'bg-amber-200/55'
                    : 'bg-cyan-200/50'
                }`}
              />
              <div className="absolute top-[61%] inset-x-0 h-7 bg-white/40 blur-[1px] translate-x-6" />
              {isMidasCap5BossEpilogue && (
                <div aria-hidden="true" className="stage-fx stage-fx--gold-dust absolute inset-0 pointer-events-none overflow-hidden">
                  {Array.from({ length: 28 }).map((_, idx) => (
                    <span
                      key={idx}
                      className="stage-fx__p"
                      style={{
                        left: `${(idx * 13 + 3) % 100}%`,
                        width: `${4 + (idx % 4)}px`,
                        height: `${4 + (idx % 4)}px`,
                        opacity: 0.95,
                        animationDuration: `${1.8 + (idx % 4) * 0.45}s`,
                        animationDelay: `${-(idx * 0.2)}s`,
                        ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 34}px`,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {midasMorphStage === 'tundra' && (
            <div aria-hidden="true" className="stage-fx stage-fx--snow absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 19) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.72,
                    animationDuration: `${4.2 + (idx % 4) * 1.1}s`,
                    animationDelay: `${-(idx * 0.45)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 18}px`,
                  }}
                />
              ))}
            </div>
          )}

          {midasMorphStage === 'savana' && (
            <div aria-hidden="true" className="stage-fx stage-fx--embers absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 17 + 7) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.78,
                    animationDuration: `${3.6 + (idx % 4) * 0.9}s`,
                    animationDelay: `${-(idx * 0.4)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 16}px`,
                  }}
                />
              ))}
            </div>
          )}

          {midasMorphStage === 'jungla' && (
            <div aria-hidden="true" className="stage-fx stage-fx--wind absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 19 + 5) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.78,
                    animationDuration: `${3.4 + (idx % 4) * 0.9}s`,
                    animationDelay: `${-(idx * 0.38)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 20}px`,
                  }}
                />
              ))}
            </div>
          )}

          {midasMorphStage === 'feywild' && (
            <div aria-hidden="true" className="stage-fx stage-fx--feywild absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 20 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 17 + 4) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.84,
                    animationDuration: `${3.8 + (idx % 4) * 1.0}s`,
                    animationDelay: `${-(idx * 0.42)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 22}px`,
                  }}
                />
              ))}
            </div>
          )}

          {midasMorphStage === 'nucleo' && (
            <div aria-hidden="true" className="stage-fx stage-fx--gold-dust absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 24 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 15 + 3) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.88,
                    animationDuration: `${3.2 + (idx % 4) * 0.85}s`,
                    animationDelay: `${-(idx * 0.35)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 26}px`,
                  }}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <img
            src={currentLine.background}
            alt="Fondo Historia"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 transition-opacity duration-700 ease-in-out"
          />
          {currentLine.background === '/assets/backgrounds/latria_heart_bossroom.webp' && (
            <div className="absolute inset-0 z-[1] pointer-events-none">
              <LatriaHeartAmbientOverlay
                mode="story"
                phaseTwoPuppet={
                  (isLatriaP5Phase2Cinematic && currentLine.act >= 3) ||
                  (isLatriaP5BossEpilogue && currentLine.act === 1)
                }
                heartDead={isLatriaP5BossEpilogue && currentLine.act >= 2}
              />
            </div>
          )}
          {isMidasCap2Intro && (
            <div aria-hidden="true" className="stage-fx stage-fx--snow absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 16 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 19) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.68,
                    animationDuration: `${4.4 + (idx % 4) * 1.1}s`,
                    animationDelay: `${-(idx * 0.45)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 16}px`,
                  }}
                />
              ))}
            </div>
          )}
          {isMidasCap3Intro && (
            <div aria-hidden="true" className="stage-fx stage-fx--embers absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 16 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 17 + 7) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.72,
                    animationDuration: `${3.8 + (idx % 4) * 0.9}s`,
                    animationDelay: `${-(idx * 0.4)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 15}px`,
                  }}
                />
              ))}
            </div>
          )}
          {isMidasCap4Intro && (
            <div aria-hidden="true" className="stage-fx stage-fx--wind absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 16 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 19 + 5) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.72,
                    animationDuration: `${3.5 + (idx % 4) * 0.9}s`,
                    animationDelay: `${-(idx * 0.38)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 18}px`,
                  }}
                />
              ))}
            </div>
          )}
          {isMidasCap5Intro && (
            <div aria-hidden="true" className="stage-fx stage-fx--feywild absolute inset-0 pointer-events-none overflow-hidden z-[2]">
              {Array.from({ length: 18 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 17 + 4) % 100}%`,
                    width: `${3 + (idx % 3)}px`,
                    height: `${3 + (idx % 3)}px`,
                    opacity: 0.78,
                    animationDuration: `${3.8 + (idx % 4) * 1.0}s`,
                    animationDelay: `${-(idx * 0.42)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 20}px`,
                  }}
                />
              ))}
            </div>
          )}
          {(isMidasCap6Intro || isMidasCap6BossEpilogue) && (
            <div
              aria-hidden="true"
              className={`stage-fx ${
                currentLine.id === 'midas_c6_epi_10_manos_infierno' ? 'stage-fx--embers' : 'stage-fx--gold-dust'
              } absolute inset-0 pointer-events-none overflow-hidden z-[2]`}
            >
              {Array.from({ length: 20 }).map((_, idx) => (
                <span
                  key={idx}
                  className="stage-fx__p"
                  style={{
                    left: `${(idx * 15 + 3) % 100}%`,
                    width: `${3 + (idx % 4)}px`,
                    height: `${3 + (idx % 4)}px`,
                    opacity: 0.85,
                    animationDuration: `${3.2 + (idx % 4) * 0.85}s`,
                    animationDelay: `${-(idx * 0.35)}s`,
                    ['--fx-drift' as string]: `${(idx % 2 === 0 ? 1 : -1) * 24}px`,
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Atmospheric Overlays */}
      {currentLine.bgOverlay === 'tavern-warmth' && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-amber-950/20 to-black/30 pointer-events-none z-[1]" />
      )}
      {currentLine.bgOverlay === 'blizzard-frost' && (
        <div className="absolute inset-0 bg-gradient-to-t from-sky-950/80 via-cyan-950/30 to-black/40 pointer-events-none z-[1]" />
      )}
      {currentLine.bgOverlay === 'tense-shadow' && (
        <div className="absolute inset-0 bg-gradient-to-t from-red-950/80 via-black/40 to-black/50 pointer-events-none z-[1]" />
      )}
      {currentLine.bgOverlay === 'void-purple' && (
        <div className="absolute inset-0 bg-gradient-to-t from-purple-950/90 via-[#180326]/50 to-black/60 pointer-events-none z-[1]" />
      )}

      {/* Show, Don't Tell Visual Staging for Perseo's Cutscenes */}
      {(currentLine.id === 'perseo_m1_5' || currentLine.id.startsWith('perseo_m1_5_')) && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-[25] flex items-center justify-center overflow-hidden">
          <div className="w-[260px] h-1.5 rotate-[-24deg] bg-gradient-to-r from-transparent via-cyan-200 to-transparent shadow-[0_0_26px_rgba(34,211,238,0.95)] animate-ping" />
        </div>
      )}
      {(currentLine.id === 'perseo_m1_ep_1' || currentLine.id.startsWith('perseo_m1_ep_1_')) && (
        <div aria-hidden="true" className="absolute right-[10%] bottom-[26%] w-44 h-44 pointer-events-none z-[25]">
          <span className="absolute left-[18%] top-[18%] w-2 h-2 rounded-full bg-cyan-300/80 shadow-[0_0_12px_#67e8f9] animate-ping" />
          <span className="absolute right-[22%] top-[34%] w-1.5 h-1.5 rounded-full bg-sky-200/75 shadow-[0_0_10px_#38bdf8] animate-bounce" />
          <span className="absolute left-[46%] bottom-[24%] w-2 h-2 rounded-full bg-cyan-200/70 shadow-[0_0_12px_#22d3ee] animate-pulse" />
        </div>
      )}
      {(currentLine.id === 'perseo_m2_6' ||
        currentLine.id.startsWith('perseo_m2_6_') ||
        currentLine.id === 'perseo_m2_7' ||
        currentLine.id.startsWith('perseo_m2_7_')) && (
        <div aria-hidden="true" className="absolute right-[10%] bottom-[28%] w-48 h-48 pointer-events-none z-[25] flex items-center justify-center">
          <div className="w-36 h-36 rounded-full border-4 border-cyan-300/85 shadow-[0_0_32px_rgba(34,211,238,0.9)] animate-ping" />
          <div className="absolute w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(165,243,252,0.55)_0%,rgba(6,182,212,0.22)_52%,transparent_75%)] blur-md animate-pulse" />
        </div>
      )}
      {(currentLine.id === 'perseo_m3_2' ||
        currentLine.id.startsWith('perseo_m3_2_') ||
        currentLine.id === 'perseo_m3_3' ||
        currentLine.id.startsWith('perseo_m3_3_') ||
        currentLine.id === 'perseo_m3_4' ||
        currentLine.id.startsWith('perseo_m3_4_') ||
        currentLine.id === 'perseo_m3_5' ||
        currentLine.id.startsWith('perseo_m3_5_') ||
        currentLine.id === 'perseo_m3_6' ||
        currentLine.id.startsWith('perseo_m3_6_') ||
        currentLine.id === 'perseo_m3_7' ||
        currentLine.id.startsWith('perseo_m3_7_') ||
        currentLine.id === 'perseo_m3_8' ||
        currentLine.id.startsWith('perseo_m3_8_')) && (
        <div aria-hidden="true" className="absolute right-[6%] sm:right-[10%] top-[16%] w-52 h-52 sm:w-64 sm:h-64 pointer-events-none z-[4] flex items-center justify-center">
          <div className="w-full h-full rounded-full border-2 border-dashed border-cyan-300/75 shadow-[0_0_45px_rgba(34,211,238,0.65)] animate-[spin_11s_linear_infinite]" />
          <div className="absolute inset-4 rounded-full border-2 border-sky-200/70 shadow-[inset_0_0_36px_rgba(56,189,248,0.65)] animate-[spin_7s_linear_infinite_reverse]" />
          <div className="absolute inset-8 rounded-full bg-[radial-gradient(circle,rgba(207,250,254,0.72)_0%,rgba(34,211,238,0.42)_45%,rgba(8,145,178,0.12)_72%,transparent_100%)] blur-sm animate-pulse" />
        </div>
      )}
      {(currentLine.id === 'perseo_m3_ep_1' || currentLine.id.startsWith('perseo_m3_ep_1_')) && (
        <div aria-hidden="true" className="absolute right-[8%] top-[18%] w-56 h-56 pointer-events-none z-[25] flex items-center justify-center">
          <div className="w-48 h-48 rounded-full border-4 border-cyan-200/90 shadow-[0_0_48px_rgba(103,232,249,0.95)] animate-ping" />
          <div className="absolute w-32 h-32 rounded-full bg-[radial-gradient(circle,rgba(236,254,255,0.85)_0%,rgba(34,211,238,0.35)_55%,transparent_80%)] blur-md animate-pulse" />
        </div>
      )}
      {(currentLine.id === 'perseo_m3_ep_3' || currentLine.id.startsWith('perseo_m3_ep_3_')) && (
        <div aria-hidden="true" className="absolute right-[10%] bottom-[24%] w-48 h-56 pointer-events-none z-[15] flex flex-col items-center justify-end">
          <div className="w-40 h-44 rounded-full bg-[radial-gradient(circle,rgba(165,243,252,0.38)_0%,rgba(56,189,248,0.16)_52%,transparent_78%)] blur-xl animate-pulse" />
          <span className="w-3 h-3 rounded-full bg-cyan-200 shadow-[0_0_18px_#67e8f9] animate-ping mb-4" />
        </div>
      )}

      {/* Screen Flash on Critical Dramatic Beats */}
      {screenFlash && (
        <div
          className={`absolute inset-0 z-40 pointer-events-none transition-opacity duration-300 ${
            screenFlash === 'red'
              ? 'bg-red-600/50'
              : screenFlash === 'cyan'
              ? 'bg-cyan-400/50'
              : screenFlash === 'purple'
              ? 'bg-purple-600/70 shadow-[inset_0_0_90px_rgba(168,85,247,0.9)]'
              : screenFlash === 'pink'
              ? 'bg-pink-400/45 shadow-[inset_0_0_110px_rgba(244,114,182,0.85)]'
              : 'bg-amber-300/60'
          }`}
        />
      )}

      {/* 2. TOP FGO HUD / CONTROLS */}
      <div className="relative z-30 w-full px-3 pt-2.5 flex items-center justify-between text-amber-100 shrink-0 gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {isMidasCap1BossEpilogue && (
            <div
              className={`px-2 py-1 rounded-md border text-[8.5px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 shadow backdrop-blur-xs ${
                midasMorphStage === 'warning'
                  ? 'bg-red-950/90 border-red-500/80 text-red-200 animate-pulse'
                  : midasMorphStage === 'morphing'
                  ? 'bg-cyan-950/95 border-cyan-300 text-cyan-100 animate-bounce'
                  : 'bg-sky-950/90 border-sky-400/70 text-sky-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  midasMorphStage === 'warning'
                    ? 'bg-red-400 animate-ping'
                    : 'bg-cyan-300 animate-pulse'
                }`}
              />
              <span className="truncate">
                {midasMorphStage === 'warning'
                  ? 'CAP. I // BRECHA V1'
                  : midasMorphStage === 'morphing'
                  ? 'CARGANDO V2...'
                  : 'CAP. II // TUNDRA V2'}
              </span>
            </div>
          )}
          {isMidasCap2BossEpilogue && (
            <div
              className={`px-2 py-1 rounded-md border text-[8.5px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 shadow backdrop-blur-xs ${
                midasMorphStage === 'warning'
                  ? 'bg-red-950/90 border-red-500/80 text-red-200 animate-pulse'
                  : midasMorphStage === 'morphing'
                  ? 'bg-amber-950/95 border-amber-300 text-amber-100 animate-bounce'
                  : 'bg-orange-950/90 border-amber-400/75 text-amber-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  midasMorphStage === 'warning'
                    ? 'bg-red-400 animate-ping'
                    : 'bg-amber-300 animate-pulse'
                }`}
              />
              <span className="truncate">
                {midasMorphStage === 'warning'
                  ? 'CAP. II // BRECHA V2'
                  : midasMorphStage === 'morphing'
                  ? 'DESPLEGANDO V3...'
                  : 'CAP. III // SAVANA V3'}
              </span>
            </div>
          )}
          {isMidasCap3BossEpilogue && (
            <div
              className={`px-2 py-1 rounded-md border text-[8.5px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 shadow backdrop-blur-xs ${
                midasMorphStage === 'warning'
                  ? 'bg-red-950/90 border-red-500/80 text-red-200 animate-pulse'
                  : midasMorphStage === 'morphing'
                  ? 'bg-emerald-950/95 border-emerald-300 text-emerald-100 animate-bounce'
                  : 'bg-emerald-950/90 border-cyan-400/75 text-emerald-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  midasMorphStage === 'warning'
                    ? 'bg-red-400 animate-ping'
                    : 'bg-emerald-300 animate-pulse'
                }`}
              />
              <span className="truncate">
                {midasMorphStage === 'warning'
                  ? 'CAP. III // ERROR DE DATOS'
                  : midasMorphStage === 'morphing'
                  ? 'POTENCIA RECARGANDO...'
                  : 'CAP. IV // JUNGLA V4'}
              </span>
            </div>
          )}
          {isMidasCap4BossEpilogue && (
            <div
              className={`px-2 py-1 rounded-md border text-[8.5px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 shadow backdrop-blur-xs ${
                midasMorphStage === 'warning'
                  ? 'bg-red-950/90 border-red-500/80 text-red-200 animate-pulse'
                  : midasMorphStage === 'morphing'
                  ? 'bg-fuchsia-950/95 border-fuchsia-300 text-fuchsia-100 animate-bounce'
                  : 'bg-purple-950/90 border-fuchsia-400/75 text-fuchsia-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  midasMorphStage === 'warning'
                    ? 'bg-red-400 animate-ping'
                    : 'bg-fuchsia-300 animate-pulse'
                }`}
              />
              <span className="truncate">
                {midasMorphStage === 'warning'
                  ? 'CAP. IV // FUENTE AGOTADA'
                  : midasMorphStage === 'morphing'
                  ? 'EXTRAPOLANDO FEYWILD...'
                  : 'CAP. V // FEYWILD'}
              </span>
            </div>
          )}
          {isMidasCap5BossEpilogue && (
            <div
              className={`px-2 py-1 rounded-md border text-[8.5px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 shadow backdrop-blur-xs ${
                midasMorphStage === 'warning' && currentLineIndex === 0
                  ? 'bg-emerald-950/90 border-emerald-400/75 text-emerald-200'
                  : midasMorphStage === 'warning'
                  ? 'bg-red-950/90 border-red-500/80 text-amber-200 animate-pulse'
                  : midasMorphStage === 'morphing'
                  ? 'bg-amber-950/95 border-yellow-300 text-yellow-100 animate-bounce'
                  : 'bg-amber-950/90 border-amber-400/80 text-amber-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  midasMorphStage === 'warning' && currentLineIndex === 0
                    ? 'bg-emerald-300'
                    : midasMorphStage === 'warning'
                    ? 'bg-red-400 animate-ping'
                    : 'bg-yellow-300 animate-pulse'
                }`}
              />
              <span className="truncate">
                {midasMorphStage === 'warning' && currentLineIndex === 0
                  ? 'CAP. V // GUARDIÁN CAÍDO'
                  : midasMorphStage === 'warning'
                  ? 'FASE FINAL ACTIVADA'
                  : midasMorphStage === 'morphing'
                  ? 'TORMENTA DE ORO...'
                  : 'CAP. VI // EL NÚCLEO'}
              </span>
            </div>
          )}
        </div>

        {/* FGO Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {((isMidasMorphEpilogue && (isMidasCap5BossEpilogue ? currentLineIndex === 1 : currentLineIndex === 0)) ||
            ((isMidasCap2Intro || isMidasCap5Intro || isMidasCap6Intro) && currentLine.speakerId === 'sistema_midas')) && (
            <button
              type="button"
              onClick={replayMidasRoboticVoice}
              className="px-2 py-1 rounded-md bg-red-950/90 text-red-200 border border-red-500/70 hover:brightness-125 text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow cursor-pointer transition-all active:scale-95"
              title="Repetir voz robótica"
            >
              <RotateCcw className="w-3 h-3" />
              <span>VOZ</span>
            </button>
          )}
          {/* AUTO PLAY BUTTON */}
          <button
            type="button"
            onClick={handleToggleAutoPlay}
            className={`px-2.5 py-1 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 border shadow transition-all cursor-pointer ${
              isAutoPlay
                ? 'bg-emerald-800 text-emerald-100 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                : 'bg-[#220d05]/90 text-stone-300 border-[#5e270d] hover:text-white'
            }`}
            title="Avance Automático"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAutoPlay ? 'bg-emerald-400 animate-pulse' : 'bg-stone-500'
              }`}
            />
            <span>AUTO</span>
          </button>

          {/* LOG / BACKLOG BUTTON */}
          <button
            type="button"
            onClick={handleOpenBacklog}
            className="px-2.5 py-1 rounded-md bg-[#220d05]/90 text-stone-300 border border-[#5e270d] hover:text-white text-[9px] font-black uppercase tracking-wider shadow cursor-pointer transition-all active:scale-95"
            title="Historial de Diálogos"
          >
            LOG
          </button>

          {/* AUDIO MUTE TOGGLE */}
          <button
            type="button"
            onClick={handleToggleMute}
            className="p-1 rounded-md bg-[#220d05]/90 text-stone-300 border border-[#5e270d] hover:text-white shadow cursor-pointer"
            title={isMuted ? 'Activar Sonido' : 'Silenciar'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-amber-300" />}
          </button>

          {/* SKIP BUTTON */}
          <button
            type="button"
            onClick={() => setIsSkipConfirmOpen(true)}
            className="px-2.5 py-1 rounded-md bg-gradient-to-b from-[#852a12] to-[#541907] text-amber-200 border border-[#a33d18] hover:brightness-110 text-[9px] font-black uppercase tracking-wider shadow flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Saltar Diálogo"
          >
            <FastForward className="w-3 h-3" />
            <span>SKIP</span>
          </button>
        </div>
      </div>

      {/* 3. CHARACTER STAGE (Waist-Up Visual Novel Quality with Slide-In & Slide-Out Transitions) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20 flex items-end">
        {/* Outgoing Speaker (Sliding Out Offscreen) */}
        {exitingSpeaker && (() => {
          const exitProf = CHARACTER_PROFILES[exitingSpeaker.characterId];
          const exitPoseUrl = resolveStoryPoseUrl(
            exitingSpeaker.characterId,
            exitingSpeaker.pose,
            exitProf
          );
          return (
            <div
              key={exitingSpeaker.id}
              className="absolute inset-x-0 bottom-0 z-10 flex justify-center items-end pointer-events-none select-none"
            >
              <div className="relative animate-fgo-exit-center flex flex-col items-center pointer-events-none select-none">
              {exitingSpeaker.characterId === 'sistema_midas' ? (
                <div className="w-40 h-40 mb-56 rounded-full border-2 border-cyan-400/50 bg-slate-950/60 backdrop-blur-xs opacity-60" />
              ) : exitingSpeaker.characterId === 'golems_pruebas' ? (
                <div className="mb-[235px] sm:mb-[260px] flex items-end justify-center gap-1 opacity-75">
                  <img
                    src="/assets/combat/swamp_caballero_boss_idle.webp"
                    alt="Gólems de las Pruebas"
                    referrerPolicy="no-referrer"
                    className="h-[220px] sm:h-[250px] w-auto object-contain"
                  />
                </div>
              ) : exitingSpeaker.characterId === 'midas_poseida' &&
                (exitingSpeaker.pose === 'arrodillada_herida' || exitingSpeaker.pose === 'alma_saliendo') ? (
                <img
                  src={exitPoseUrl}
                  alt={exitProf.name}
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className="mb-[202px] sm:mb-[226px] h-[330px] sm:h-[365px] w-auto max-w-none object-contain opacity-85 transition-all"
                />
              ) : exitingSpeaker.characterId === 'midas_poseida' ? (
                <img
                  src={exitPoseUrl}
                  alt={exitProf.name}
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className="mb-[115px] sm:mb-[135px] h-[545px] sm:h-[590px] w-auto max-w-none object-contain opacity-85 transition-all"
                />
              ) : exitingSpeaker.characterId === 'midas_nina' ? (
                <img
                  src={exitPoseUrl}
                  alt={exitProf.name}
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className="mb-[145px] sm:mb-[165px] h-[430px] sm:h-[470px] w-auto max-w-none object-contain opacity-85 transition-all"
                />
              ) : exitingSpeaker.characterId === 'midas_nega' ? (
                <img
                  src={exitPoseUrl}
                  alt={exitProf.name}
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className="mb-[125px] sm:mb-[145px] h-[520px] sm:h-[565px] w-auto max-w-none object-contain opacity-85 transition-all"
                />
              ) : exitingSpeaker.characterId === 'midas' && exitingSpeaker.pose === 'statue' ? (
                <img
                  src={exitPoseUrl}
                  alt={exitProf.name}
                  style={{
                    filter: 'sepia(0.92) saturate(2.35) brightness(1.06) contrast(1.06) drop-shadow(0 0 18px rgba(251,191,36,0.72))',
                    transformOrigin: 'bottom center',
                  }}
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className={`${exitProf.framing.height} w-auto max-w-none object-contain opacity-90 transition-all ${exitProf.framing.translateY}`}
                />
              ) : (
                <img
                  src={exitPoseUrl}
                  alt={exitProf.name}
                  style={{
                    scale: String(SPRITE_POSE_SCALE[exitPoseUrl.split('?')[0]] ?? 1),
                    transformOrigin: 'bottom center',
                  }}
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className={`object-contain brightness-90 transition-all ${
                    exitingSpeaker.characterId === 'midas' && exitingSpeaker.pose === 'sentada'
                      ? 'mb-[268px] sm:mb-[295px] h-[325px] sm:h-[355px] w-auto max-w-none'
                      : exitingSpeaker.characterId === 'midas' && exitingSpeaker.pose === 'desmayada'
                      ? 'mb-[216px] sm:mb-[238px] w-[345px] sm:w-[370px] h-auto max-w-none opacity-85'
                      : exitingSpeaker.characterId === 'midas' && exitingSpeaker.pose === 'polvo_dorado'
                      ? 'h-[410px] sm:h-[450px] w-auto max-w-none mb-[255px] sm:mb-[285px] -translate-y-[54px] scale-[0.86] opacity-0'
                      : exitingSpeaker.characterId === 'midas' && exitingSpeaker.pose === 'flotando_oro'
                      ? 'h-[410px] sm:h-[450px] w-auto max-w-none mb-[255px] sm:mb-[285px]'
                      : `${exitProf.framing.height} w-auto max-w-none ${exitProf.framing.translateY}`
                  }`}
                />
              )}
              </div>
            </div>
          );
        })()}

        {/* Active Speaker (Centered in Stage with Smooth Enter / Hop Transitions) */}
        {activeSpeaker && (() => {
          const activeProf = CHARACTER_PROFILES[activeSpeaker.characterId];
          const activePoseUrl = resolveStoryPoseUrl(
            activeSpeaker.characterId,
            activeSpeaker.pose,
            activeProf
          );
          const isTitanSleeping =
            activeSpeaker.characterId === 'titan' && activeSpeaker.pose === 'durmiendo';
          const enterAnim =
            activeSpeaker.animType === 'enter'
              ? 'animate-fgo-enter-center'
              : 'animate-fgo-hop';

          return (
            <div
              key={activeSpeaker.id}
              className="absolute inset-x-0 bottom-0 z-20 flex justify-center items-end pointer-events-none select-none"
            >
              <div className={`relative ${enterAnim} flex flex-col items-center pointer-events-none select-none`}>
              {isTitanSleeping && (
                <div className="absolute top-[20%] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-slate-950/90 px-3.5 py-1.5 rounded-full border border-cyan-400 shadow-[0_0_24px_rgba(56,189,248,0.7)] animate-bounce">
                  <span className="text-xl">💤</span>
                  <span className="text-xs font-black uppercase tracking-wider text-cyan-200 font-mono">
                    ROOOOOONC... ZZZ...
                  </span>
                  <span className="text-sm animate-pulse text-yellow-300">⚡</span>
                </div>
              )}
              {/* Character Standing / Sleeping / Dizzy / AI Core Sprite */}
              {activeSpeaker.characterId === 'sistema_midas' ? (() => {
                const isGolemsCore = activeSpeaker.pose === 'golems';
                const isCap6SurpriseCore = isMidasCap6Intro && activeSpeaker.pose === 'sorpresa';
                const isCap5ExtractionCore = isMidasCap5Intro && activeSpeaker.pose === 'extraccion';
                const isCap5SurpriseCore = isMidasCap5Intro && activeSpeaker.pose === 'feywild';
                const isV6NucleoCore = isMidasCap5BossEpilogue;
                const isV3SavanaCore = isMidasCap2BossEpilogue;
                const isV4JunglaCore = isMidasCap3BossEpilogue;
                const isV5FeywildCore = isMidasCap4BossEpilogue;
                const isWarning = isCap6SurpriseCore || (!isGolemsCore && !isCap5ExtractionCore && !isCap5SurpriseCore && !isV6NucleoCore && midasMorphStage === 'warning');
                const isWarmCore = isGolemsCore || isCap5ExtractionCore || isV6NucleoCore || (isV3SavanaCore && !isWarning);
                const isThunderCore = isV4JunglaCore && !isWarning;
                const isFeywildCore = isCap5SurpriseCore || (isV5FeywildCore && !isWarning);

                const glowClass = isWarning
                  ? 'bg-red-600/35'
                  : isFeywildCore
                  ? 'bg-fuchsia-500/40'
                  : isThunderCore
                  ? 'bg-emerald-400/40'
                  : isWarmCore
                  ? 'bg-amber-400/40'
                  : 'bg-cyan-400/40';
                const outerRingClass = isWarning
                  ? 'border-red-400/80 shadow-[0_0_25px_rgba(239,68,68,0.6)]'
                  : isFeywildCore
                  ? 'border-fuchsia-300/90 shadow-[0_0_28px_rgba(217,70,239,0.75)]'
                  : isThunderCore
                  ? 'border-emerald-300/90 shadow-[0_0_28px_rgba(16,185,129,0.75)]'
                  : isWarmCore
                  ? 'border-amber-300/90 shadow-[0_0_28px_rgba(251,191,36,0.75)]'
                  : 'border-cyan-300/90 shadow-[0_0_28px_rgba(34,211,238,0.75)]';
                const innerRingClass = isWarning
                  ? 'border-amber-400/70'
                  : isFeywildCore
                  ? 'border-emerald-300/85'
                  : isThunderCore
                  ? 'border-cyan-300/85'
                  : isWarmCore
                  ? 'border-orange-300/85'
                  : 'border-sky-300/85';
                const irisClass = isWarning
                  ? 'border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.75)]'
                  : isFeywildCore
                  ? 'border-fuchsia-300 shadow-[0_0_32px_rgba(192,132,252,0.88)]'
                  : isThunderCore
                  ? 'border-emerald-300 shadow-[0_0_32px_rgba(16,185,129,0.85)]'
                  : isWarmCore
                  ? 'border-amber-300 shadow-[0_0_32px_rgba(245,158,11,0.85)]'
                  : 'border-cyan-300 shadow-[0_0_32px_rgba(34,211,238,0.85)]';
                const titleColorClass = isWarning
                  ? 'text-red-300'
                  : isFeywildCore
                  ? 'text-fuchsia-200'
                  : isThunderCore
                  ? 'text-emerald-200'
                  : isWarmCore
                  ? 'text-amber-200'
                  : 'text-cyan-200';
                const barColorClass = isWarning
                  ? 'bg-red-400'
                  : isFeywildCore
                  ? 'bg-fuchsia-300'
                  : isThunderCore
                  ? 'bg-emerald-300'
                  : isWarmCore
                  ? 'bg-amber-300'
                  : 'bg-cyan-300';
                const statusColorClass = isWarning
                  ? 'text-amber-300 animate-pulse'
                  : isFeywildCore
                  ? 'text-emerald-200'
                  : isThunderCore
                  ? 'text-cyan-200'
                  : isWarmCore
                  ? 'text-orange-200'
                  : 'text-sky-300';

                const coreTitle = isCap6SurpriseCore
                  ? 'NÚCLEO FINAL'
                  : isGolemsCore
                  ? 'NÚCLEO V2'
                  : isCap5ExtractionCore
                  ? 'EXTRACCIÓN'
                  : isCap5SurpriseCore
                  ? 'FASE FINAL'
                  : isV6NucleoCore
                  ? midasMorphStage === 'nucleo'
                    ? 'NÚCLEO V6'
                    : 'FASE FINAL'
                  : isV5FeywildCore
                  ? isWarning
                    ? 'SISTEMA V4'
                    : midasMorphStage === 'morphing'
                    ? 'SALTO PLANAR'
                    : 'NÚCLEO V5'
                  : isV4JunglaCore
                  ? isWarning
                    ? 'SISTEMA V3'
                    : 'NÚCLEO V4'
                  : isV3SavanaCore
                  ? isWarning
                    ? 'SISTEMA V2'
                    : 'NÚCLEO V3'
                  : isWarning
                  ? 'SISTEMA V1'
                  : 'NÚCLEO V2';
                const coreStatus = isCap6SurpriseCore
                  ? 'INICIANDO SORPRESA'
                  : isGolemsCore
                  ? 'GOLEMS ÁUREOS'
                  : isCap5ExtractionCore
                  ? 'FASE FIINAL'
                  : isCap5SurpriseCore
                  ? 'SORPRESA FINAL'
                  : isV6NucleoCore
                  ? midasMorphStage === 'morphing'
                    ? 'TORMENTA ÁUREA'
                    : midasMorphStage === 'nucleo'
                    ? 'NÚCLEO ACTIVO'
                    : 'SORPRESA LISTA'
                  : isV5FeywildCore
                  ? isWarning
                    ? 'ABSORBIENDO FUENTE'
                    : midasMorphStage === 'morphing'
                    ? 'CARGANDO FEYWILD'
                    : 'FEYWILD ACTIVO'
                  : isV4JunglaCore
                  ? isWarning
                    ? 'DATOS ERRÓNEOS'
                    : midasMorphStage === 'morphing'
                    ? 'RECARGANDO POTENCIA'
                    : 'JUNGLA ACTIVA'
                  : isV3SavanaCore
                  ? isWarning
                    ? 'CAPACIDAD INSUFICIENTE'
                    : midasMorphStage === 'morphing'
                    ? 'DESPLEGANDO V3'
                    : 'SAVANA ACTIVA'
                  : isWarning
                  ? 'BRECHA DETECTADA'
                  : midasMorphStage === 'morphing'
                  ? 'CARGANDO V2'
                  : 'TUNDRA ACTIVA';

                return (
                  <div className="relative mb-[285px] sm:mb-[305px] flex flex-col items-center justify-center">
                    {/* Holographic Midas AI Core */}
                    <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center">
                      <div
                        className={`absolute inset-0 rounded-full blur-2xl transition-colors duration-500 ${glowClass}`}
                      />
                      {/* Outer rotating arcane ring */}
                      <div
                        className={`absolute inset-1 rounded-full border-2 border-dashed animate-[celestialRuneSpin_7s_linear_infinite] ${outerRingClass}`}
                      />
                      {/* Middle counter-rotating ring */}
                      <div
                        className={`absolute inset-5 rounded-full border-2 animate-[celestialRuneSpin_4.5s_linear_infinite_reverse] ${innerRingClass}`}
                      />
                      {/* Inner core octagon / iris */}
                      <div
                        className={`relative w-28 h-28 rounded-full border-2 bg-slate-950/90 flex flex-col items-center justify-center shadow-inner overflow-hidden ${irisClass}`}
                      >
                        <span
                          className={`text-[9px] font-mono font-black tracking-[0.22em] uppercase ${titleColorClass}`}
                        >
                          {coreTitle}
                        </span>
                        {/* Robotic voice waveform visualizer */}
                        <div className="flex items-end justify-center gap-1 h-8 my-1.5">
                          {[0.55, 0.9, 1, 0.75, 0.95, 0.65, 0.85].map((h, i) => (
                            <span
                              key={i}
                              className={`w-1.5 rounded-full transition-all ${barColorClass} ${
                                isRoboticVoiceSpeaking || (!isGolemsCore && !isCap5ExtractionCore && !isCap5SurpriseCore && midasMorphStage === 'morphing')
                                  ? 'animate-midas-voice-bar'
                                  : 'opacity-65'
                              }`}
                              style={{
                                height: `${Math.round(h * 28)}px`,
                                animationDelay: `${i * 0.07}s`,
                              }}
                            />
                          ))}
                        </div>
                        <span
                          className={`text-[7.5px] font-mono font-bold uppercase tracking-wider text-center px-1 ${statusColorClass}`}
                        >
                          {coreStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })() : activeSpeaker.characterId === 'voz_mehetia' ? (
                <div className="relative mb-[150px] sm:mb-[175px] flex items-end justify-center pointer-events-none select-none">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-12 rounded-full bg-[radial-gradient(circle,rgba(185,28,28,0.52)_0%,rgba(69,10,10,0.32)_52%,transparent_78%)] blur-2xl animate-pulse"
                  />
                  <img
                    src={activePoseUrl}
                    alt="Voz Grave en las Sombras"
                    referrerPolicy="no-referrer"
                    className="h-[360px] sm:h-[410px] w-auto max-w-none object-contain brightness-0 opacity-85 drop-shadow-[0_0_24px_rgba(220,38,38,0.85)] relative z-10"
                  />
                </div>
              ) : activeSpeaker.characterId === 'golems_pruebas' ? (
                <div className="relative mb-[235px] sm:mb-[260px] flex items-end justify-center w-[94vw] max-w-[420px] pointer-events-none select-none">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-4 -bottom-4 top-8 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.45)_0%,rgba(168,85,247,0.22)_55%,transparent_80%)] blur-xl animate-pulse"
                  />
                  <div className="relative z-10 flex items-end justify-center -space-x-7 sm:-space-x-6">
                    <img
                      src="/assets/combat/swamp_caballero_boss_idle.webp"
                      alt="Caballero de los Pantanos"
                      referrerPolicy="no-referrer"
                      className="h-[155px] sm:h-[180px] w-auto object-contain drop-shadow-[0_0_14px_rgba(34,197,94,0.65)] translate-y-2 opacity-95"
                    />
                    <img
                      src="/assets/combat/caballero_escarcha_boss_idle.webp"
                      alt="Caballero de Escarcha"
                      referrerPolicy="no-referrer"
                      className="h-[175px] sm:h-[200px] w-auto object-contain drop-shadow-[0_0_16px_rgba(56,189,248,0.75)] translate-y-1 z-10"
                    />
                    <img
                      src="/assets/combat/savana_caballero_boss_idle.webp"
                      alt="Caballero Solar de Savana"
                      referrerPolicy="no-referrer"
                      className="h-[205px] sm:h-[235px] w-auto object-contain drop-shadow-[0_0_20px_rgba(251,191,36,0.85)] z-20"
                    />
                    <img
                      src="/assets/combat/jungla_caballero_boss_idle.webp"
                      alt="Caballero del Trueno"
                      referrerPolicy="no-referrer"
                      className="h-[175px] sm:h-[200px] w-auto object-contain drop-shadow-[0_0_16px_rgba(16,185,129,0.75)] translate-y-1 z-10"
                    />
                    <img
                      src="/assets/combat/feerico_caballero_boss_idle.webp"
                      alt="Caballero Feérico"
                      referrerPolicy="no-referrer"
                      className="h-[155px] sm:h-[180px] w-auto object-contain drop-shadow-[0_0_14px_rgba(217,70,239,0.7)] translate-y-2 opacity-95"
                    />
                  </div>
                </div>
              ) : activeSpeaker.characterId === 'midas_poseida' && activeSpeaker.pose === 'corrompiendo' ? (
                <div className="relative mb-[115px] sm:mb-[135px] flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-12 rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.55)_0%,rgba(168,85,247,0.38)_48%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute -inset-6 rounded-full border-2 border-dashed border-red-400/80 animate-[celestialRuneSpin_4s_linear_infinite] pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border-2 border-purple-300/75 animate-[celestialRuneSpin_3s_linear_infinite_reverse] pointer-events-none"
                  />
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[545px] sm:h-[590px] w-auto max-w-none object-contain animate-midas-corruption-possess relative z-20"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas_poseida' &&
                (activeSpeaker.pose === 'arrodillada_herida' || activeSpeaker.pose === 'alma_saliendo') ? (
                <div className="relative mb-[202px] sm:mb-[226px] flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className={`absolute -inset-10 rounded-full blur-xl animate-pulse pointer-events-none ${
                      activeSpeaker.pose === 'alma_saliendo'
                        ? 'bg-[radial-gradient(circle,rgba(253,224,71,0.68)_0%,rgba(245,158,11,0.32)_52%,transparent_78%)]'
                        : 'bg-[radial-gradient(circle,rgba(239,68,68,0.4)_0%,rgba(245,158,11,0.2)_50%,transparent_76%)]'
                    }`}
                  />
                  {activeSpeaker.pose === 'alma_saliendo' && (
                    <>
                      {/* Haz vertical dorado del alma abandonando el cuerpo */}
                      <div
                        aria-hidden="true"
                        className="absolute -top-44 bottom-6 w-28 sm:w-36 bg-gradient-to-t from-amber-400/65 via-yellow-200/55 to-transparent blur-md pointer-events-none z-10 animate-pulse"
                      />
                      {/* Esfera radiante del alma de Midas ascendiendo */}
                      <div
                        aria-hidden="true"
                        className="animate-midas-soul-emerge absolute top-6 z-30 flex items-center justify-center pointer-events-none"
                      >
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[radial-gradient(circle,#ffffff_0%,#fef08a_42%,#f59e0b_80%,transparent_100%)] shadow-[0_0_38px_rgba(253,224,71,1)] border-2 border-yellow-100/90" />
                      </div>
                    </>
                  )}
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    referrerPolicy="no-referrer"
                    style={{
                      filter:
                        activeSpeaker.pose === 'alma_saliendo'
                          ? 'drop-shadow(0 0 28px rgba(253,224,71,0.9))'
                          : 'drop-shadow(0 0 20px rgba(239,68,68,0.55))',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[330px] sm:h-[365px] w-auto max-w-none object-contain relative z-20 transition-all"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas_poseida' ? (
                <div className="relative mb-[115px] sm:mb-[135px] flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.42)_0%,rgba(220,38,38,0.24)_52%,transparent_78%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    referrerPolicy="no-referrer"
                    style={{
                      filter: 'drop-shadow(0 0 24px rgba(245,158,11,0.75))',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[545px] sm:h-[590px] w-auto max-w-none object-contain animate-[combatSpriteBreath_3.2s_ease-in-out_infinite] relative z-20"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas_nina' ? (
                <div className="relative mb-[145px] sm:mb-[165px] flex items-center justify-center">
                  {activeSpeaker.pose === 'circulo_dorado' ? (
                    <>
                      {/* Resplandor áureo detrás de Midas Niña */}
                      <div
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[370px] h-[370px] sm:w-[400px] sm:h-[400px] rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.52)_0%,rgba(245,158,11,0.24)_46%,transparent_74%)] blur-xl animate-pulse pointer-events-none z-0"
                      />
                      {/* Capa trasera (grande): círculo arcano dorado */}
                      <div
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[368px] sm:h-[368px] pointer-events-none z-10"
                      >
                        <svg
                          viewBox="0 0 200 200"
                          className="w-full h-full animate-[celestialRuneSpin_14s_linear_infinite] drop-shadow-[0_0_16px_rgba(253,224,71,0.9)]"
                          fill="none"
                        >
                          <defs>
                            <linearGradient id="midasArcaneGoldBack" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#fef9c3" />
                              <stop offset="50%" stopColor="#fde047" />
                              <stop offset="100%" stopColor="#f59e0b" />
                            </linearGradient>
                          </defs>
                          {/* Anillos exteriores concéntricos */}
                          <circle cx="100" cy="100" r="94" stroke="url(#midasArcaneGoldBack)" strokeWidth="2.2" strokeOpacity="0.95" />
                          <circle cx="100" cy="100" r="88" stroke="#fef08a" strokeWidth="1" strokeDasharray="3 4" strokeOpacity="0.85" />
                          <circle cx="100" cy="100" r="76" stroke="url(#midasArcaneGoldBack)" strokeWidth="1.8" strokeOpacity="0.9" />
                          {/* Marcas rúnicas radiales entre anillos */}
                          {Array.from({ length: 24 }).map((_, idx) => {
                            const angle = idx * 15;
                            const isCardinal = idx % 3 === 0;
                            return (
                              <g key={idx} transform={`rotate(${angle} 100 100)`}>
                                <line
                                  x1="100"
                                  y1={isCardinal ? 6 : 11}
                                  x2="100"
                                  y2={isCardinal ? 24 : 19}
                                  stroke="#fef08a"
                                  strokeWidth={isCardinal ? 1.8 : 1}
                                  strokeOpacity={isCardinal ? 0.95 : 0.7}
                                />
                                {idx % 6 === 0 && (
                                  <polygon
                                    points="100,2 103.5,7 100,12 96.5,7"
                                    fill="#fef9c3"
                                    fillOpacity="0.95"
                                  />
                                )}
                              </g>
                            );
                          })}
                          {/* Octagrama arcano inscrito */}
                          <rect
                            x="46"
                            y="46"
                            width="108"
                            height="108"
                            stroke="url(#midasArcaneGoldBack)"
                            strokeWidth="1.4"
                            strokeOpacity="0.82"
                          />
                          <rect
                            x="46"
                            y="46"
                            width="108"
                            height="108"
                            transform="rotate(45 100 100)"
                            stroke="#fef08a"
                            strokeWidth="1.4"
                            strokeOpacity="0.82"
                          />
                          {/* Círculo intermedio y nodos en vértices */}
                          <circle cx="100" cy="100" r="54" stroke="#fde047" strokeWidth="1.2" strokeDasharray="6 4" strokeOpacity="0.8" />
                          {Array.from({ length: 8 }).map((_, idx) => (
                            <circle
                              key={idx}
                              cx="100"
                              cy="24"
                              r="2.4"
                              fill="#fef9c3"
                              transform={`rotate(${idx * 45} 100 100)`}
                            />
                          ))}
                        </svg>
                      </div>
                      {/* Capa delantera (más pequeña en el centro): sello arcano dorado */}
                      <div
                        aria-hidden="true"
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[164px] h-[164px] sm:w-[182px] sm:h-[182px] pointer-events-none z-30"
                      >
                        <svg
                          viewBox="0 0 200 200"
                          className="w-full h-full animate-[celestialRuneSpin_8s_linear_infinite_reverse] drop-shadow-[0_0_14px_rgba(254,240,138,0.95)]"
                          fill="none"
                        >
                          <defs>
                            <linearGradient id="midasArcaneGoldFront" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#ffffff" />
                              <stop offset="45%" stopColor="#fef08a" />
                              <stop offset="100%" stopColor="#fbbf24" />
                            </linearGradient>
                          </defs>
                          <circle cx="100" cy="100" r="90" stroke="url(#midasArcaneGoldFront)" strokeWidth="2.4" strokeOpacity="0.92" />
                          <circle cx="100" cy="100" r="80" stroke="#fef08a" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.88" />
                          <circle cx="100" cy="100" r="64" stroke="url(#midasArcaneGoldFront)" strokeWidth="1.6" strokeOpacity="0.85" />
                          {/* Estrella arcana de 4 puntas + rombos */}
                          <polygon
                            points="100,12 114,86 188,100 114,114 100,188 86,114 12,100 86,86"
                            stroke="#fef9c3"
                            strokeWidth="1.5"
                            strokeOpacity="0.8"
                            fill="rgba(253,224,71,0.08)"
                          />
                          {Array.from({ length: 12 }).map((_, idx) => (
                            <g key={idx} transform={`rotate(${idx * 30} 100 100)`}>
                              <line
                                x1="100"
                                y1="12"
                                x2="100"
                                y2="21"
                                stroke="#ffffff"
                                strokeWidth="1.6"
                                strokeOpacity="0.9"
                              />
                              {idx % 3 === 0 && (
                                <circle cx="100" cy="36" r="2.6" fill="#fef9c3" />
                              )}
                            </g>
                          ))}
                          <circle cx="100" cy="100" r="28" stroke="#fef08a" strokeWidth="1.2" strokeOpacity="0.72" />
                        </svg>
                      </div>
                    </>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.4)_0%,rgba(251,191,36,0.16)_50%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                    />
                  )}
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    referrerPolicy="no-referrer"
                    style={{
                      filter:
                        activeSpeaker.pose === 'circulo_dorado'
                          ? 'drop-shadow(0 0 28px rgba(253,224,71,0.95))'
                          : 'drop-shadow(0 0 18px rgba(251,191,36,0.65))',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[430px] sm:h-[470px] w-auto max-w-none object-contain relative z-20 transition-all"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas_nega' ? (
                <div className="relative mb-[125px] sm:mb-[145px] flex items-center justify-center">
                  {activeSpeaker.pose === 'infierno' ? (
                    <>
                      {/* Resplandor abisal del portal infernal bajo Midas Nega */}
                      <div
                        aria-hidden="true"
                        className="absolute -bottom-6 w-72 h-24 rounded-[100%] bg-[radial-gradient(ellipse,rgba(220,38,38,0.85)_0%,rgba(127,29,29,0.55)_52%,transparent_80%)] blur-md animate-pulse pointer-events-none z-10"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.45)_0%,rgba(244,114,182,0.22)_50%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                      />
                    </>
                  ) : (
                    <div
                      aria-hidden="true"
                      className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(251,113,133,0.42)_0%,rgba(190,24,93,0.2)_50%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                    />
                  )}
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    referrerPolicy="no-referrer"
                    style={{
                      filter:
                        activeSpeaker.pose === 'infierno'
                          ? 'drop-shadow(0 0 28px rgba(239,68,68,0.9))'
                          : 'drop-shadow(0 0 22px rgba(251,113,133,0.72))',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className={`h-[520px] sm:h-[565px] w-auto max-w-none object-contain relative z-20 ${
                      activeSpeaker.pose === 'infierno'
                        ? 'animate-midas-hell-drag'
                        : 'animate-[combatSpriteBreath_3.2s_ease-in-out_infinite]'
                    }`}
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'flotando_oro' ? (
                <div className="relative mb-[255px] sm:mb-[285px] flex items-center justify-center">
                  {/* Halo radiante dorado bajo y alrededor de Midas flotando en polvo de oro */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-12 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.52)_0%,rgba(245,158,11,0.25)_48%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                  />
                  {/* Anillos rúnicos de polvo dorado girando alrededor */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-6 rounded-full border-2 border-dashed border-amber-300/60 animate-[celestialRuneSpin_12s_linear_infinite] pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border border-yellow-200/45 animate-[celestialRuneSpin_9s_linear_infinite_reverse] pointer-events-none"
                  />
                  {/* Motas y torbellino de polvo de oro suspendiendo a Midas */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-10 pointer-events-none overflow-visible z-30"
                  >
                    <span className="absolute left-[8%] top-[14%] w-2.5 h-2.5 rounded-full bg-yellow-200 shadow-[0_0_12px_#fde047] animate-ping" />
                    <span className="absolute right-[10%] top-[20%] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_10px_#fbbf24] animate-bounce" />
                    <span className="absolute left-[18%] bottom-[22%] w-2 h-2 rounded-full bg-yellow-100 shadow-[0_0_10px_#fef08a] animate-ping" />
                    <span className="absolute right-[14%] bottom-[14%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_12px_#fde047] animate-pulse" />
                    <span className="absolute left-[46%] top-[2%] w-2.5 h-2.5 rounded-full bg-yellow-100 shadow-[0_0_14px_#fde047] animate-ping" />
                    <span className="absolute left-[30%] bottom-[4%] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_12px_#f59e0b] animate-bounce" />
                  </div>
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{
                      filter: 'drop-shadow(0 0 26px rgba(251,191,36,0.78))',
                      transformOrigin: 'center center',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[410px] sm:h-[450px] w-auto max-w-none object-contain animate-midas-float-gold relative z-20"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'polvo_dorado' ? (
                <div className="relative mb-[255px] sm:mb-[285px] flex items-center justify-center">
                  {/* Haz vertical de polvo dorado rodeando a Midas hasta hacerla desaparecer */}
                  <div
                    aria-hidden="true"
                    className="animate-midas-golden-pillar absolute -top-[340px] -bottom-24 w-64 sm:w-72 bg-gradient-to-b from-amber-300/10 via-yellow-200/45 to-amber-400/75 blur-md pointer-events-none z-10"
                  />
                  <div
                    aria-hidden="true"
                    className="animate-midas-golden-pillar absolute -top-[340px] -bottom-24 w-32 sm:w-40 bg-gradient-to-b from-yellow-100/20 via-amber-200/65 to-yellow-300/90 blur-sm pointer-events-none z-20"
                  />
                  {/* Remolinos y chispas de polvo dorado envolviendo a Midas */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-10 pointer-events-none overflow-visible z-30"
                  >
                    <span className="absolute left-[10%] top-[10%] w-2.5 h-2.5 rounded-full bg-yellow-200 shadow-[0_0_12px_#fde047] animate-ping" />
                    <span className="absolute right-[12%] top-[22%] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_10px_#fbbf24] animate-bounce" />
                    <span className="absolute left-[18%] bottom-[26%] w-2 h-2 rounded-full bg-yellow-100 shadow-[0_0_10px_#fef08a] animate-ping" />
                    <span className="absolute right-[16%] bottom-[16%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_12px_#fde047] animate-pulse" />
                    <span className="absolute left-[42%] top-[4%] w-3 h-3 rounded-full bg-yellow-100 shadow-[0_0_14px_#fde047] animate-ping" />
                    <span className="absolute left-[32%] bottom-[8%] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_12px_#f59e0b] animate-bounce" />
                  </div>
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{ transformOrigin: 'bottom center' }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[410px] sm:h-[450px] w-auto max-w-none object-contain animate-midas-golden-vanish relative z-20"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'desmayada' ? (
                <div className="relative mb-[216px] sm:mb-[238px] flex items-center justify-center">
                  {/* Violent source-drain shockwave aura as Midas screams and collapses unconscious */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-8 rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.45)_0%,rgba(168,85,247,0.28)_50%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{
                      filter: 'brightness(0.82) saturate(0.7) drop-shadow(0 0 18px rgba(236,72,153,0.5))',
                      transformOrigin: 'center center',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="w-[345px] sm:w-[370px] h-auto max-w-none object-contain animate-midas-collapse relative z-20"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'aura_debil' ? (
                <div className={`relative flex items-center justify-center ${activeProf.framing.translateY}`}>
                  {/* Faint fading divine aura wisps flickering softly around Midas */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.22)_0%,rgba(16,185,129,0.12)_52%,transparent_76%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none overflow-visible z-20 opacity-65"
                  >
                    <span className="absolute left-[18%] top-[18%] w-1.5 h-1.5 rounded-full bg-amber-200/75 animate-ping" />
                    <span className="absolute right-[16%] top-[30%] w-1 h-1 rounded-full bg-emerald-200/70 animate-pulse" />
                  </div>
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{
                      filter: 'brightness(0.88) saturate(0.75) drop-shadow(0 0 12px rgba(251,191,36,0.28))',
                      transformOrigin: 'bottom center',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className={`${activeProf.framing.height} w-auto max-w-none object-contain animate-[combatSpriteBreath_3.8s_ease-in-out_infinite]`}
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'sentada' ? (
                <div className="relative mb-[268px] sm:mb-[295px] flex items-center justify-center">
                  {/* Seated resting aura & mental echo waves from the dungeon in Midas's head */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.36)_0%,rgba(239,68,68,0.22)_50%,transparent_75%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{
                      filter: 'brightness(0.95) saturate(0.95) drop-shadow(0 0 22px rgba(245,158,11,0.6))',
                      transformOrigin: 'bottom center',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="h-[325px] sm:h-[355px] w-auto max-w-none object-contain animate-midas-seated relative z-20"
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'mareada' ? (
                <div className={`relative flex items-center justify-center ${activeProf.framing.translateY}`}>
                  {/* Frosty vertigo aura around Midas */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.34)_0%,rgba(251,191,36,0.18)_48%,transparent_75%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{
                      filter: 'brightness(0.95) saturate(0.88) drop-shadow(0 0 22px rgba(56,189,248,0.55))',
                      transformOrigin: 'bottom center',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className={`${activeProf.framing.height} w-auto max-w-none object-contain animate-midas-dizzy`}
                  />
                </div>
              ) : activeSpeaker.characterId === 'midas' && activeSpeaker.pose === 'statue' ? (
                <div className={`relative flex items-center justify-center ${activeProf.framing.translateY}`}>
                  {/* Shimmering gold-dust aura & particles for Midas animated statue vision */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.52)_0%,rgba(245,158,11,0.2)_45%,transparent_75%)] blur-xl animate-pulse pointer-events-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none overflow-visible z-20"
                  >
                    <span className="absolute left-[14%] top-[14%] w-2 h-2 rounded-full bg-amber-200 shadow-[0_0_10px_#fde047] animate-ping" />
                    <span className="absolute right-[12%] top-[28%] w-1.5 h-1.5 rounded-full bg-yellow-300 shadow-[0_0_8px_#fbbf24] animate-bounce" />
                    <span className="absolute left-[22%] bottom-[24%] w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#f59e0b] animate-pulse" />
                    <span className="absolute right-[18%] bottom-[16%] w-2 h-2 rounded-full bg-yellow-200 shadow-[0_0_10px_#fde047] animate-ping" />
                  </div>
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    style={{
                      filter: 'sepia(0.92) saturate(2.35) brightness(1.1) contrast(1.06) drop-shadow(0 0 22px rgba(251,191,36,0.88))',
                      transformOrigin: 'bottom center',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className={`${activeProf.framing.height} w-auto max-w-none object-contain animate-[combatSpriteBreath_3.6s_ease-in-out_infinite]`}
                  />
                </div>
              ) : activeProf.id === 'ostrava_puppet' ? (
                <div
                  style={{
                    scale: String(SPRITE_POSE_SCALE[activePoseUrl.split('?')[0]] ?? 1),
                    transformOrigin: 'bottom center',
                  }}
                  className={`relative inline-flex items-end justify-center overflow-visible ${activeProf.framing.height} drop-shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all duration-500 brightness-110 ${activeProf.framing.translateY}`}
                >
                  <OstravaPuppetStringsExtension spriteUrl={activePoseUrl} />
                  <img
                    src={activePoseUrl}
                    alt={activeProf.name}
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                    }}
                    className="relative h-full w-auto max-w-none object-contain z-10"
                  />
                </div>
              ) : (
                <img
                  src={activePoseUrl}
                  alt={activeProf.name}
                  style={
                    !isTitanSleeping
                      ? {
                          scale: String(SPRITE_POSE_SCALE[activePoseUrl.split('?')[0]] ?? 1),
                          transformOrigin: 'bottom center',
                        }
                      : undefined
                  }
                  onError={(event) => {
                    event.currentTarget.style.visibility = 'hidden';
                  }}
                  className={`${activeProf.framing.height} w-auto max-w-none object-contain drop-shadow-[0_0_24px_rgba(251,191,36,0.35)] transition-all duration-500 ${
                    isTitanSleeping
                      ? 'brightness-110 rotate-[-85deg] translate-y-[28%] scale-[0.80] filter saturate-80'
                      : currentLine.id === 'perseo_m3_1' ||
                        currentLine.id.startsWith('perseo_m3_1_') ||
                        currentLine.id === 'perseo_m3_2' ||
                        currentLine.id.startsWith('perseo_m3_2_')
                      ? `${activeProf.framing.translateY} -mb-6 brightness-[0.58] opacity-90 scale-95`
                      : currentLine.id === 'perseo_m1_ep_1' || currentLine.id.startsWith('perseo_m1_ep_1_')
                      ? `${activeProf.framing.translateY} -mb-8 brightness-90 saturate-75`
                      : currentLine.id === 'perseo_m2_ep_1' || currentLine.id.startsWith('perseo_m2_ep_1_')
                      ? `${activeProf.framing.translateY} -mb-3 opacity-75 saturate-90`
                      : currentLine.id === 'perseo_m3_ep_1' || currentLine.id.startsWith('perseo_m3_ep_1_')
                      ? `${activeProf.framing.translateY} translate-x-3 brightness-95 drop-shadow-[0_0_28px_rgba(34,211,238,0.8)]`
                      : `brightness-110 ${activeProf.framing.translateY}`
                  }`}
                />
              )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* 4. AUTHENTIC FATE/GRAND ORDER DIALOGUE BOX (Taller, 4% larger, flush to bottom, hides waist-down completely) */}
      <div className="relative z-30 w-full px-0 pb-0 shrink-0 mt-auto">
        {/* Dialogue frame container scaled 4% larger and taller */}
        <div className="relative w-full h-[245px] sm:h-[270px] scale-[1.04] origin-bottom flex flex-col justify-end bg-gradient-to-t from-black via-[#0d0401] to-[#0d0401]/95">
          {/* Exact Ornate Dialog Frame Asset - 4% larger with crisp drop-shadow */}
          <img
            src="/assets/items/panel_dialogo_idl.webp"
            alt="Panel de Diálogo"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none drop-shadow-[0_-4px_20px_rgba(0,0,0,0.98)]"
          />

          {/* SPEAKER RIBBON (Top-Left Golden Scroll on panel_dialogo_idl.png) */}
          <div
            className="absolute left-[3.2%] top-[3%] w-[36%] h-[20%] flex flex-col justify-center items-center text-center px-1 pointer-events-none select-none z-10"
          >
            <span className="font-serif font-black text-[12px] sm:text-[14px] uppercase tracking-wide text-[#381303] leading-none drop-shadow-[0_1px_0_rgba(255,240,200,0.85)] truncate max-w-full">
              {currentLine.speakerName}
            </span>
            <span className="text-[7.5px] sm:text-[8.5px] font-sans font-bold uppercase tracking-wider text-[#632408] leading-tight truncate max-w-full mt-0.5">
              {currentLine.speakerTitle || speakerProfile.title}
            </span>
          </div>

          {/* DIALOGUE TEXT BODY (Centered inside the dark parchment scroll body, responsive fit, never cuts off) */}
          <div
            className="absolute left-[5%] right-[8%] top-[22%] bottom-[6%] flex flex-col justify-start overflow-y-auto no-scrollbar pointer-events-auto z-10 px-1 pt-0.5"
          >
            <p className="font-sans text-[#fef3c7] font-semibold text-[13px] sm:text-[14px] leading-[1.44] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] tracking-wide selection:bg-amber-600 break-words">
              {displayedText}
              {isTyping && (
                <span className="inline-block w-1.5 h-3.5 bg-amber-400 ml-1 animate-pulse align-middle" />
              )}
            </p>
          </div>

          {/* PROMPT NEXT INDICATOR (Bottom-Right Heart/Shield Badge with Pulsing Bounce) */}
          <div
            className="absolute right-[2.5%] bottom-[5%] w-[10%] h-[18%] flex items-center justify-center pointer-events-none z-10"
          >
            {!isTyping && (
              <div className="animate-fgo-cursor flex items-center justify-center">
                <ChevronRight className="w-5 h-5 text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,1)] transform rotate-90" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. BACKLOG MODAL (Fate/Grand Order style scrollable text log) */}
      {isBacklogOpen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setIsBacklogOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-4 select-none animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm max-h-[80vh] flex flex-col mat-wood-oak border-2 border-[#E5A93B] rounded-xl shadow-[0_6px_0_#160702] overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-2.5 mat-wood-dark border-b-2 border-[#2A1407] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-300" />
                <h3 className="font-serif font-black text-xs uppercase tracking-wider text-[#FDE68A]">
                  Historial de Diálogo (Log)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBacklogOpen(false)}
                className="w-7 h-7 rounded-md mat-crimson border-2 border-[#2A0B07] text-white flex items-center justify-center shadow-[0_2px_0_#2A0B07] cursor-pointer active:translate-y-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable list of lines heard so far */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 [scrollbar-width:thin] text-left">
              {dialogueLines.slice(0, currentLineIndex + 1).map((line, idx) => {
                const charProf = CHARACTER_PROFILES[line.speakerId] || CHARACTER_PROFILES.arlem;
                return (
                  <div
                    key={line.id}
                    className="flex gap-2.5 p-2 rounded-lg mat-wood-dark border border-[#2A1407]"
                  >
                    <img
                      src={resolveStoryAvatarUrl(line, charProf)}
                      alt={charProf.name}
                      className="w-10 h-10 rounded-md object-cover border-2 border-[#E5A93B] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-black text-[11px] text-[#FDE68A]">
                          {charProf.name}
                        </span>
                        <span className="text-[8px] font-mono text-stone-400">#{idx + 1}</span>
                      </div>
                      <p className="text-[10.5px] text-stone-100 leading-snug mt-0.5">
                        {formatDialogueText(line.text)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="p-2.5 mat-wood-dark border-t-2 border-[#2A1407] text-center">
              <button
                type="button"
                onClick={() => setIsBacklogOpen(false)}
                className="w-full py-1.5 rounded-lg mat-brass border-2 border-[#2A1407] text-[#240F04] font-black text-[10px] uppercase tracking-wider cursor-pointer shadow-[0_2px_0_#2A1407] active:translate-y-0.5"
              >
                Cerrar Historial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. SKIP CONFIRMATION MODAL */}
      {isSkipConfirmOpen && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setIsSkipConfirmOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/80 p-4 select-none animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xs p-4 mat-wood-oak border-2 border-[#E5A93B] rounded-xl text-center space-y-3 shadow-[0_6px_0_#160702]"
          >
            <h4 className="font-serif font-black text-sm uppercase text-amber-300">
              {isPerseoM3Epilogue
                ? '¿Saltar Colapso del Portal de Ávalon?'
                : isPerseoM3Intro
                ? '¿Saltar Infiltración e Iniciar Bossfight?'
                : isPerseoM2Epilogue
                ? '¿Saltar Liberación del Lobo Terrible?'
                : isPerseoM2Intro
                ? '¿Saltar Rastro e Iniciar Combate?'
                : isPerseoM1Epilogue
                ? '¿Saltar Hallazgo del Collar Arcano?'
                : isPerseoM1Intro
                ? '¿Saltar Cinemática e Iniciar Rescate?'
                : isCh6VerdadGabrielMission
                ? '¿Saltar la Revelación de Cryovain?'
                : isCh6ForzarPuertaEpilogue
                ? '¿Saltar Desenlace de la Casa de Gabriel?'
                : isCh6CasaGabrielMission
                ? '¿Saltar Regreso a Icespear?'
                : isAireMazmorraEpilogue
                ? '¿Saltar Epílogo de la Segunda Cámara?'
                : isAireMazmorraMission
                ? '¿Saltar Escena e Iniciar Bossfight?'
                : isGorgonMazmorraEpilogue
                ? '¿Saltar Epílogo de la Primera Cámara?'
                : isGorgonMazmorraMission
                ? '¿Saltar Escena e Iniciar Bossfight?'
                : isDespertarSuenosMission
                ? '¿Saltar Apertura de El Reino de los Sueños?'
                : isAudienciaBaronMission
                ? '¿Saltar Audiencia con el Barón?'
                : isDespachoFertonMission
                ? '¿Saltar Cinemática de la Mansión?'
                : isPlantaIntermediaMansionEpilogue
                ? '¿Saltar Epílogo de la Planta Intermedia?'
                : isPlantaIntermediaMansionMission
                ? '¿Saltar Escena del Alcohol en Gas?'
                : isDurnikEscalerasEpilogue
                ? '¿Saltar Epílogo de Durnik?'
                : isDurnikEscalerasMission
                ? '¿Saltar Escena e Iniciar Bossfight?'
                : isRecibidorMansionEpilogue
                ? '¿Saltar Epílogo del Recibidor?'
                : isRecibidorMansionMission
                ? '¿Saltar Escena e Iniciar Combate?'
                : isMansionFertonLlegadaMission
                ? '¿Saltar Llegada a la Mansión?'
                : isTabernaDuergarEpilogue
                ? '¿Saltar Epílogo de Victoria?'
                : isTabernaDuergarMission
                ? '¿Saltar Diálogo e Ir al Concurso?'
                : isKitchenMonstersIntro
                ? '¿Saltar la charla de Paco?'
                : isKitchenIntro
                ? '¿Saltar la bienvenida de Paco?'
                : isForgeIntro
                ? '¿Saltar la bienvenida de Goryn?'
                : isBoticaIntro
                ? '¿Saltar la bienvenida de la Botica?'
                : isOrderHqIntro
                ? '¿Saltar la presentación de Nala?'
                : isRoboMission
                ? '¿Saltar Diálogo e Iniciar Combate?'
                : isMidasCap6BossEpilogue
                ? '¿Saltar Final del Núcleo?'
                : isMidasCap6Intro
                ? '¿Saltar Intro del Capítulo VI?'
                : isMidasCap5BossEpilogue
                ? '¿Saltar Epílogo del Feywild?'
                : isMidasCap5Intro
                ? '¿Saltar Intro del Capítulo V?'
                : isMidasCap4BossEpilogue
                ? '¿Saltar Cinemática V5 (Feywild)?'
                : isMidasCap4Intro
                ? '¿Saltar Intro del Capítulo IV?'
                : isMidasCap3BossEpilogue
                ? '¿Saltar Cinemática V4?'
                : isMidasCap3Intro
                ? '¿Saltar Intro del Capítulo III?'
                : isMidasCap2BossEpilogue
                ? '¿Saltar Cinemática V3?'
                : isMidasCap2Intro
                ? '¿Saltar Intro del Capítulo II?'
                : isMidasCap1BossEpilogue
                ? '¿Saltar Cinemática V2?'
                : isMidasEasyEpilogue
                ? '¿Saltar Epílogo de la Bóveda?'
                : '¿Saltar Prólogo de Historia?'}
            </h4>
            <p className="text-[11px] text-stone-300 leading-relaxed">
              {isPerseoM3Epilogue
                ? 'Saltarás el colapso del portal de Ávalon, la advertencia del chamán y el juramento final de Perseo, y pasarás al resumen de recompensas.'
                : isPerseoM3Intro
                ? 'Saltarás la llegada sigilosa de Perseo al Altar de la Escarcha y el discurso del Chamán de Ávalon para comenzar directamente su bossfight.'
                : isPerseoM2Epilogue
                ? 'Saltarás la liberación del Lobo Terrible, el hallazgo del segundo collar rúnico y el nuevo rastro hacia el glaciar, y pasarás al resumen de recompensas.'
                : isPerseoM2Intro
                ? 'Saltarás el rastreo de la estela de hielo arcano y la emboscada de los goblins en el claro para entrar directamente al combate contra los goblins y el Lobo Terrible.'
                : isPerseoM1Epilogue
                ? 'Saltarás la escena donde Perseo percibe los rastros de magia elemental sobre el oso lechuza polar y descubre el collar de hielo arcano, y pasarás al resumen de recompensas.'
                : isPerseoM1Intro
                ? 'Saltarás la escena de Lira recogiendo bayas silvestres y la intervención de Perseo para entrar directamente al combate contra el Oso Lechuza Polar.'
                : isCh6VerdadGabrielMission
                ? 'Saltarás el hallazgo del verdadero Capitán Gabriel congelado junto a sus hombres, la confesión de Cryovain sobre sus «Maestros» y su transformación en el Dragón Blanco.'
                : isCh6ForzarPuertaEpilogue
                ? 'Saltarás el hallazgo de la casa destrozada, el círculo arcano de sangre congelada y la aparición del Capitán Gabriel en la cueva de Cryovain.'
                : isCh6CasaGabrielMission
                ? 'Saltarás el regreso de Caldo de Dragón y Chispo Deez a Icespear ante la puerta cerrada del Capitán Gabriel.'
                : isAireMazmorraEpilogue
                ? 'Saltarás el final de la Segunda Cámara tras disipar al Elemental de Aire y pasarás al resumen de recompensas.'
                : isAireMazmorraMission
                ? 'Saltarás la entrada a la Segunda Cámara y la aparición del Elemental de Aire para comenzar directamente su bossfight.'
                : isGorgonMazmorraEpilogue
                ? 'Saltarás la caída del Gorgon de Hierro en la Primera Cámara y pasarás al resumen de recompensas.'
                : isGorgonMazmorraMission
                ? 'Saltarás la apertura rosada de la puerta y el encuentro con el Gorgon de Hierro para comenzar directamente su bossfight.'
                : isDespertarSuenosMission
                ? 'Saltarás el despertar en la taberna tras desaparecer Chispo Deez y la revelación del Barón sobre el portal de los pozos de pelea.'
                : isAudienciaBaronMission
                ? 'Saltarás la reunión de Caldo de Dragón con el Barón tras el incendio de la mansión y pasarás al resumen final del Capítulo IV.'
                : isDespachoFertonMission
                ? 'Saltarás el desenlace contra Durnik y Ferton en su despacho, la bola de fuego sobre el alcohol en gas y el incendio de la mansión.'
                : isPlantaIntermediaMansionEpilogue
                ? 'Saltarás el final de la planta intermedia, cuando Caldo de Dragón se quita las telas tras barrer las 4 oleadas borrachas.'
                : isPlantaIntermediaMansionMission
                ? 'Saltarás el final de la ilusión y el momento en que os tapáis con telas para liberar el alcohol en gas, e iniciarás las 4 oleadas borrachas.'
                : isDurnikEscalerasEpilogue
                ? 'Saltarás la escena en la que dejáis a Durnik noqueado y atado en el rellano y pasarás al resumen antes de entrar en la planta intermedia.'
                : isDurnikEscalerasMission
                ? 'Saltarás el encuentro en las escaleras de Ferton y comenzarás directamente la bossfight contra Durnik.'
                : isRecibidorMansionEpilogue
                ? 'Saltarás el hallazgo de las marcas de esclavitud en los bugbears noqueados y pasarás directamente al resumen para subir a la planta intermedia.'
                : isRecibidorMansionMission
                ? 'Saltarás la sorpresa en el recibidor de Ferton y comenzarás de inmediato el combate contra los bugbears criados de traje negro y oro.'
                : isMansionFertonLlegadaMission
                ? 'Saltarás la llegada ante la mansión de Ferton y la distracción del elemental de fuego ilusorio.'
                : isTabernaDuergarEpilogue
                ? 'Saltarás la celebración del grupo tras ganar el concurso de Ultrak y pasarás directamente al resumen rumbo a la Mansión de Ferton.'
                : isTabernaDuergarMission
                ? 'Saltarás la escena en la taberna duergar de Ultrak e iniciarás directamente la cuenta atrás del concurso de bebida.'
                : isKitchenMonstersIntro
                ? 'Pasarás directamente a la rueda de Monstruos, con los componentes exóticos que se pueden cocinar.'
                : isKitchenIntro
                ? 'Pasarás directamente al tutorial de cocina: Paco te dejará los ingredientes del asado del día y te señalará cuál tocar.'
                : isForgeIntro
                ? 'Pasarás directamente al tutorial de forja: Goryn te dejará el material y el oro para la Espada de Hierro y te señalará qué tocar.'
                : isBoticaIntro
                ? 'Pasarás directamente al tutorial de la botica: tendrás los materiales y el oro para la Poción de Vida Menor y se te señalará qué tocar.'
                : isOrderHqIntro
                ? 'Pasarás directamente a la Sede de Orden, donde Nala te señalará qué pestaña tocar para aprender a usar la sede.'
                : isRoboMission
                ? 'Saltarás la escena cómica del asalto a la mansión y comenzarás de inmediato el combate contra las 4 oleadas de la guardia urbana en el callejón.'
                : isMidasCap6BossEpilogue
                ? 'Saltarás la liberación del alma de Midas, su reencarnación en niña y el destierro de Midas Nega a los infiernos mediante el círculo dorado.'
                : isMidasCap6Intro
                ? 'Saltarás la posesión de Midas por parte de la IA, su invocación teatral y la aparición de los cinco gólems de las pruebas para comenzar la Prueba I.'
                : isMidasCap5BossEpilogue
                ? 'Saltarás la victoria sobre el Caballero Feérico, el aviso de la Fase Final, la tormenta de oro en polvo y vuestra aparición en el Núcleo frente a Midas.'
                : isMidasCap5Intro
                ? 'Saltarás el protocolo de extracción, la desaparición de Midas entre el haz de polvo dorado y el aviso sobre la sorpresa final, y entrarás directo al combate en el Bosque Feérico.'
                : isMidasCap4BossEpilogue
                ? 'Saltarás el drenaje total de energía de la fuente, el grito y desmayo de Midas, y la carga de la mazmorra hacia el Capítulo V: Bosque Feérico (Feywild).'
                : isMidasCap4Intro
                ? 'Saltarás la escena sobre el silencio en la mente de Midas, su aura divina apagándose y el conjuro raro de Magordito, y comenzarás el combate en la Jungla de Trueno.'
                : isMidasCap3BossEpilogue
                ? 'Saltarás el aviso de datos erróneos, la explicación de Midas sobre los gólems guardianes y la transformación hacia el Capítulo IV: Jungla de Trueno.'
                : isMidasCap3Intro
                ? 'Saltarás la escena en la que Midas necesita sentarse mareada por escuchar la mazmorra en su cabeza y comenzarás directamente el combate de la Savana Ardiente.'
                : isMidasCap2BossEpilogue
                ? 'Saltarás el aviso de emergencia de capacidad mágica insuficiente y la transformación repentina de la mazmorra hacia el Capítulo III: Savana Ardiente.'
                : isMidasCap2Intro
                ? 'Saltarás la escena del mareo de Midas, la activación de los Golems Áureos y la aparición del Berserker Gólem de Tundra para comenzar directamente el combate.'
                : isMidasCap1BossEpilogue
                ? 'Saltarás el aviso de emergencia de la voz robótica y la transformación repentina de la mazmorra hacia el Capítulo II: Tundra de Escarcha.'
                : isMidasEasyEpilogue
                ? 'Saltarás la huida de los Guinbang tras el ruido del combate y la aparición del Monstruo del Óxido dorado.'
                : isMidasEasyMission
                ? 'Saltarás la súplica de Midas en Icespear y entrarás directamente al primer sector de su mazmorra comprometida.'
                : isTome2Ch1Story
                ? 'Darás por vista la escena del barracón y pasarás directamente al combate de la misión.'
                : 'Completarás la escena narrativa, firmarás el contrato del Capitán Gabriel y desbloquearás la batalla contra Cryovain.'}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsSkipConfirmOpen(false)}
                className="flex-1 py-1.5 rounded-lg mat-iron border-2 border-[#201D20] text-stone-100 text-[10px] font-bold uppercase shadow-[0_2px_0_#160702] cursor-pointer active:translate-y-0.5"
              >
                Continuar Viendo
              </button>
              <button
                type="button"
                onClick={handleSkipStory}
                className="flex-1 py-1.5 rounded-lg mat-crimson border-2 border-[#2A0B07] text-white text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-[0_2px_0_#2A0B07] active:translate-y-0.5"
              >
                {isPerseoM3Epilogue || isPerseoM2Epilogue || isPerseoM1Epilogue || isMidasCap6BossEpilogue || isMidasCap5BossEpilogue || isMidasCap4BossEpilogue || isMidasCap3BossEpilogue || isMidasCap2BossEpilogue || isMidasCap1BossEpilogue || isMidasEasyEpilogue || isCh6VerdadGabrielMission || isCh6ForzarPuertaEpilogue || isCh6CasaGabrielMission || isAireMazmorraEpilogue || isGorgonMazmorraEpilogue || isDespertarSuenosMission || isAudienciaBaronMission || isDespachoFertonMission || isPlantaIntermediaMansionEpilogue || isDurnikEscalerasEpilogue || isRecibidorMansionEpilogue || isMansionFertonLlegadaMission || isTabernaDuergarEpilogue ? 'Finalizar' : isPerseoM3Intro || isPerseoM2Intro || isPerseoM1Intro || isMidasCap6Intro || isMidasCap5Intro || isMidasCap4Intro || isMidasCap3Intro || isMidasCap2Intro ? '¡Al Combate!' : isMidasEasyMission ? '¡Al Semiplano!' : isAireMazmorraMission || isGorgonMazmorraMission || isPlantaIntermediaMansionMission || isDurnikEscalerasMission || isRecibidorMansionMission ? '¡Al Combate!' : isTabernaDuergarMission ? '¡Elegir Héroe!' : isKitchenMonstersIntro ? 'Ver Monstruos' : isKitchenIntro ? 'Al Tutorial' : isForgeIntro ? 'Al Yunque' : isBoticaIntro ? 'Al Alambique' : isRoboMission ? '¡A las Armas!' : 'Saltar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BATTLE TRANSITION ALERT OVERLAY (IMMEDIATE CUTSCENE TO COMBAT / MINIGAME TRANSITION) */}
      {battleTransitionAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/85 p-4 select-none animate-in fade-in zoom-in-95">
          <div className="relative w-full max-w-xs p-5 mat-wood-dark border-2 border-[#B93829] rounded-xl text-center space-y-2.5 shadow-[0_6px_0_#160702]">
            <div className="w-12 h-12 mx-auto rounded-lg mat-crimson border-2 border-[#2A0B07] flex items-center justify-center shadow-[0_2px_0_#2A0B07]">
              <Swords className="w-6 h-6 text-white" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-red-400 block animate-pulse">
              {isPerseoM3Intro
                ? '¡EL ALTAR DE LA ESCARCHA • JEFE DE CAPÍTULO!'
                : isPerseoM2Intro
                ? '¡CLARO DEL BOSQUE • EMBOSCADA GOBLIN!'
                : isPerseoM1Intro
                ? '¡CRÓNICAS DE PERSEO • RESCATE EN LA TUNDRA!'
                : isMidasCap6Intro
                ? '¡CORAZÓN DEL SEMIPLANO • PRUEBA I!'
                : isMidasCap5Intro
                ? '¡BOSQUE FEÉRICO • NIVEL 1!'
                : isMidasCap4Intro
                ? '¡JUNGLA DE TRUENO • NIVEL 1!'
                : isMidasCap3Intro
                ? '¡SAVANA ARDIENTE • NIVEL 1!'
                : isMidasCap2Intro
                ? '¡GOLEMS ÁUREOS ACTIVADOS!'
                : isMidasEasyMission
                ? '¡EL REINO DE MIDAS EN PELIGRO!'
                : isAireMazmorraMission
                ? '¡TORBELLINO EN LA SEGUNDA CÁMARA! ¡JEFE!'
                : isGorgonMazmorraMission
                ? '¡LA PUERTA ROSADA SE ABRE! ¡JEFE DE CÁMARA!'
                : isPlantaIntermediaMansionMission
                ? '¡SE ACABÓ LA ILUSIÓN! ¡ALCOHOL EN GAS!'
                : isDurnikEscalerasMission
                ? '¡COMBATE DE JEFE EN LAS ESCALERAS!'
                : isRecibidorMansionMission
                ? '¡EMBOSCADA EN EL RECIBIDOR!'
                : isTabernaDuergarMission
                ? '¡CONCURSO EN LA BARRA DE ULTRAK!'
                : isCallejonHoggoblinsMission
                ? '¡EMBOSCADA TRAS LA TABERNA!'
                : isTitanMission
                ? '¡DESPERTAR DEL TITÁN MELENUDO!'
                : isZancudoMission
                ? '¡EMBOSCADA EN LAS TELARAÑAS!'
                : isCavernaAzulMission
                ? '¡BROTE PARASITARIO EN EL HIELO!'
                : isEmboscadaMission
                ? '¡ASALTO EN EL VADO!'
                : isPuertasMission
                ? '¡EL SELLO SE ROMPE!'
                : '¡ALARMA EN EL CALLEJÓN!'}
            </span>
            <h3 className="font-serif font-black text-base uppercase text-amber-200">
              {isPerseoM3Intro
                ? '¡El Chamán de Ávalon!'
                : isPerseoM2Intro
                ? '¡Goblins y el Lobo Terrible!'
                : isPerseoM1Intro
                ? '¡El Oso Lechuza Polar!'
                : isMidasCap6Intro
                ? '¡Los Cinco Gólems de las Pruebas!'
                : isMidasCap5Intro
                ? '¡Guardianes Encantados del Feywild!'
                : isMidasCap4Intro
                ? '¡Legión Sauria Maya entre la Maleza!'
                : isMidasCap3Intro
                ? '¡Guardia Solar del Faraón en la Arena!'
                : isMidasCap2Intro
                ? '¡El Berserker Gólem de Tundra se Acerca!'
                : isMidasEasyMission
                ? '¡La Mazmorra Comprometida Activa sus Defensas!'
                : isAireMazmorraMission
                ? '¡El Elemental de Aire!'
                : isGorgonMazmorraMission
                ? '¡El Gorgon de Hierro!'
                : isPlantaIntermediaMansionMission
                ? '¡4 Oleadas de Guardias y Hoggoblins Borrachos!'
                : isDurnikEscalerasMission
                ? '¡Durnik, el Guardaespaldas de Ferton!'
                : isRecibidorMansionMission
                ? '¡Bugbears Criados de Ferton!'
                : isTabernaDuergarMission
                ? '¡Elige 1 Campeón para Beber!'
                : isCallejonHoggoblinsMission
                ? '¡Hoggoblins Encapuchados!'
                : isTitanMission
                ? '¡El Titán Melenudo!'
                : isZancudoMission
                ? '¡El Zancudo Espectral!'
                : isCavernaAzulMission
                ? '¡Acechadores Gélidos!'
                : isEmboscadaMission
                ? '¡Emboscada de Bandidos!'
                : isPuertasMission
                ? '¡Devorador Quitinoso!'
                : '¡Rodeados por la Guardia!'}
            </h3>
            <p className="text-[11px] text-stone-200 leading-snug">
              {isPerseoM3Intro
                ? 'Perseo se planta ante el Altar de la Escarcha para detener el ritual de la isla viajera. ¡Derrota al Chamán de Ávalon antes de que abra el portal y conquiste el páramo!'
                : isPerseoM2Intro
                ? 'Perseo llegó un instante tarde: el collar de hielo arcano se cerró sobre el cuello del Lobo Terrible. ¡Derrota a los goblins y libera a la bestia de su frenesí!'
                : isPerseoM1Intro
                ? 'Perseo se interpone entre la bestia ártica y Lira, la niña genasi de hielo. ¡Detén al Oso Lechuza Polar y protege a tu tribu!'
                : isMidasCap6Intro
                ? 'La IA ha tomado el cuerpo de Midas y ha invocado a los gólems de las pruebas. ¡Supera la Prueba I ante el Caballero de los Pantanos del Núcleo!'
                : isMidasCap5Intro
                ? 'Tras desaparecer Midas en el haz de polvo dorado para la sorpresa final, Caldo de Dragón se lanza al Bosque Feérico para rescatarla antes de la Fase Final.'
                : isMidasCap4Intro
                ? 'Con el aura divina de Midas al límite, Caldo de Dragón se adentra en la Jungla de Trueno para frenar la recarga antes de que sea tarde.'
                : isMidasCap3Intro
                ? 'Midas reposa un momento para calmar el eco de la mazmorra en su mente mientras Caldo de Dragón se abre paso en la Savana Ardiente.'
                : isMidasCap2Intro
                ? 'La inteligencia mágica confirma la carga V2 y libera a sus Soldados Gólems entre la ventisca. ¡Derriba al Berserker Gólem de Tundra para proteger a Midas!'
                : isMidasEasyMission
                ? 'Midas os ha transportado al primer sector de su bóveda para detener la inteligencia mágica rebelde que drena su poder. ¡Abre paso hacia el núcleo!'
                : isAireMazmorraMission
                ? 'En la Segunda Cámara os aguarda un voraz Elemental de Aire. ¡Cuidado con sus tajos de vendaval, sus ráfagas de cuchillas y su vórtice capaz de inmovilizar a un héroe!'
                : isGorgonMazmorraMission
                ? 'En la Primera Cámara os aguarda un colosal toro de metal. ¡Cuidado con sus devastadoras cornadas perforantes y su aliento de niebla petrificante!'
                : isPlantaIntermediaMansionMission
                ? 'Caldo de Dragón se tapa con telas y suelta el alcohol en gas. ¡Barre 4 oleadas de entre 3 y 4 guardias áureos y hoggoblins tambaleantes y debilitados!'
                : isDurnikEscalerasMission
                ? '¡El guardaespaldas enano de Ferton bloquea el rellano con armadura pesada y su enorme martillo de guerra! ¡Noquéalo para atarlo!'
                : isRecibidorMansionMission
                ? '¡Criados bugbear con traje negro y detalles dorados os esperan dentro del recibidor! ¡Esquiva sus bandejas de plata y vajilla en 2 rondas!'
                : isTabernaDuergarMission
                ? 'Solo puede participar 1 héroe (cuanta más Suerte tenga, más fácil será). Supera 10, 12 o 18 aciertos en 20s para ganar el Alcohol en Gas.'
                : isCallejonHoggoblinsMission
                ? '¡Sicarios de Ferton con túnicas negras y doradas bloquean la puerta trasera de la taberna! ¡Sobrevive a 2 rondas contra dagas y ballestas!'
                : isTitanMission
                ? '¡El estornudo de Lord Vaelas ha despertado al titán! Todos sus ataques son eléctricos (25% aturdimiento) y tiene 80% de resistencia al daño definitivo.'
                : isZancudoMission
                ? '¡La temible tejedora de agujas desciende de las vigas! Cuidado: ¡cada vez que recibe daño invoca a un araknoide básico más!'
                : isCavernaAzulMission
                ? '¡Cuatro acechadores gélidos emergen de las estalagmitas! Pepe Loux se dispone a erradicar la infección arácnida.'
                : isEmboscadaMission
                ? '¡Defiende la caravana de mercaderes y derrota al grupo de forajidos!'
                : isPuertasMission
                ? '¡Una monstruosidad ancestral despierta frente a las puertas selladas!'
                : 'Los silbatos de alerta resuenan en la noche de Icespear. ¡Iniciando combate de 4 oleadas consecutivas!'}
            </p>
          </div>
        </div>
      )}

      {/* 7. STORY MISSION CLEAR VICTORY MODAL (Fate/Grand Order style quest banner) */}
      {isStoryCompleted && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140A05]/85 p-4 select-none animate-fade-in"
        >
          <div className="relative w-full max-w-sm mat-wood-oak border-2 border-[#E5A93B] rounded-xl p-4 sm:p-5 text-center text-stone-100 shadow-[0_6px_0_#160702] space-y-3.5">
            {/* Top Crest */}
            <div className="flex justify-center -mt-8 sm:-mt-9">
              <div className="w-14 h-14 rounded-xl mat-brass p-1 border-2 border-[#2A1407] shadow-[0_3px_0_#2A1407] flex items-center justify-center">
                <Trophy className="w-7 h-7 text-[#240F04]" />
              </div>
            </div>

            {/* Mission Clear Banner */}
            <div>
              <span className="px-2.5 py-0.5 rounded-[4px] mat-brass border border-[#2A1407] text-[9px] font-black uppercase tracking-widest text-[#240F04] inline-block mb-1">
                {isPerseoM3Epilogue
                  ? 'CRÓNICAS DE PERSEO • JEFE DE CAPÍTULO I DERROTADO'
                  : isPerseoM2Epilogue
                  ? 'CRÓNICAS DE PERSEO • MISIÓN II COMPLETADA'
                  : isPerseoM1Epilogue
                  ? 'CRÓNICAS DE PERSEO • CAPÍTULO I COMPLETADO'
                  : isMidasCap6BossEpilogue
                  ? 'CAPÍTULO VI • DESENLACE DEL SEMIPLANO'
                  : isMidasCap5BossEpilogue
                  ? 'PROTOCOLO V6 • FASE FINAL'
                  : isMidasCap4BossEpilogue
                  ? 'PROTOCOLO V5 • SALTO AL FEYWILD'
                  : isMidasCap3BossEpilogue
                  ? 'PROTOCOLO V4 • RECARGA DE EMERGENCIA'
                  : isMidasCap2BossEpilogue
                  ? 'PROTOCOLO V3 • CAPÍTULO II COMPLETADO'
                  : isMidasCap1BossEpilogue
                  ? 'PROTOCOLO V2 • CAPÍTULO I COMPLETADO'
                  : isMidasEasyEpilogue
                  ? 'EPÍLOGO: LA BÓVEDA DE MIDAS'
                  : isCh6VerdadGabrielMission
                  ? 'CAPÍTULO VI • REVELACIÓN FINAL: EL FALSO CAPITÁN'
                  : isCh6ForzarPuertaEpilogue
                  ? 'CAPÍTULO VI • EPÍLOGO: LA TRAICIÓN EN LA CIMA'
                  : isCh6CasaGabrielMission
                  ? 'CAPÍTULO VI • HISTORIA: REGRESO A ICESPEAR'
                  : isEventoColiseoEpilogue
                  ? 'EVENTO COMPLETADO • EL COLISEO DE LOS SUEÑOS'
                  : isColiseoSuenosMission
                  ? 'CAPÍTULO V • NUEVO PLANO Y EVENTO DESBLOQUEADOS'
                  : isBulezauMazmorraEpilogue
                  ? 'EPÍLOGO: TERCERA CÁMARA • PORTAL ABIERTO'
                  : isAireMazmorraEpilogue
                  ? 'EPÍLOGO: SEGUNDA CÁMARA DE LA MAZMORRA'
                  : isGorgonMazmorraEpilogue
                  ? 'EPÍLOGO: PRIMERA CÁMARA DE LA MAZMORRA'
                  : isDespertarSuenosMission
                  ? 'HISTORIA: CAPÍTULO V • EL REINO DE LOS SUEÑOS'
                  : isAudienciaBaronMission
                  ? '¡CAPÍTULO IV COMPLETADO • CAPÍTULO V DESBLOQUEADO!'
                  : isDespachoFertonMission
                  ? 'HISTORIA: CAPÍTULO IV • MANSIÓN EN CENIZAS'
                  : isPlantaIntermediaMansionEpilogue
                  ? 'EPÍLOGO: PLANTA INTERMEDIA DESPEJADA'
                  : isDurnikEscalerasEpilogue
                  ? 'EPÍLOGO: ESCALERAS DE LA MANSIÓN'
                  : isRecibidorMansionEpilogue
                  ? 'EPÍLOGO: EL RECIBIDOR DE LA MANSIÓN'
                  : isMansionFertonLlegadaMission
                  ? 'HISTORIA: CAPÍTULO IV • MANSIÓN FERTON'
                  : isTabernaDuergarEpilogue
                  ? 'EPÍLOGO: EL CONCURSO DE ULTRAK'
                  : isBaronMansionMission
                  ? 'HISTORIA: CAPÍTULO III • EL REY DE NEGRO'
                  : isCapitulo3IntroMission
                  ? 'HISTORIA: CAPÍTULO III • EL CAMPAMENTO ORCO'
                  : isAldeaEpilogue
                  ? '¡CAPÍTULO II: LAS MINAS DE GLIMMERSTONE COMPLETADO!'
                  : isLaberintoMission
                  ? '¡EL LABERINTO DE LLOTH SELLADO PARA SIEMPRE!'
                  : isZancudoEpilogue
                  ? '¡EL ZANCUDO ESPECTRAL PURGADO!'
                  : isCavernaAzulEpilogue
                  ? '¡INFECCIÓN GLACIAL PURIFICADA!'
                  : isFuriaCarmesiEpilogue
                  ? '¡CÁMARA CARMESÍ PURGADA!'
                  : isAsaltoOrcoEpilogue
                  ? '¡MISIÓN DE MAPA SUPERADA CON ÉXITO!'
                  : isAsaltoOrcoMission
                  ? 'MISIÓN DE MAPA: ASALTO ORCO CANÍBAL'
                  : isMinasHistoriaMission
                  ? 'HISTORIA: BAJO LA MONTAÑA'
                  : isPuertasEpilogue
                  ? '¡CAPÍTULO I COMPLETADO • NUEVO CAPÍTULO DISPONIBLE!'
                  : isPuertasMission
                  ? 'HISTORIA: LAS PUERTAS SELLADAS'
                  : isRoboEpilogue
                  ? 'EPÍLOGO: ROBO NO TAN JUSTO'
                  : isBosqueEpilogue
                  ? 'EPÍLOGO: PISADAS EN LA NIEVE'
                  : isRoboMission
                  ? 'HISTORIA: ROBO NO TAN JUSTO'
                  : isBosqueMission
                  ? 'HISTORIA: PISADAS EN LA NIEVE'
                  : isBoletariaM6Epilogue
                  ? 'FINAL DE BOLETARIA · EL CORAZÓN DEL NEXO'
                  : isBoletariaM5Dorian
                  ? 'CAPILLA DE LOS LAMENTOS · QUEST ESPECIAL DESBLOQUEADA'
                  : isBoletariaM4Epilogue
                  ? 'EPÍLOGO · SALA DEL TRONO DE BOLETARIA'
                  : isLatriaP5BossEpilogue
                  ? 'EPÍLOGO · CAPÍTULO V: TORRE DE LATRIA'
                  : isMehetiaBossEpilogueGarl
                  ? 'EPÍLOGO · TRAGEDIA EN LA CIÉNAGA DE MEHETIA'
                  : isMehetiaBossEpilogueAstraea
                  ? 'EPÍLOGO · CIUDAD SUBTERRÁNEA DE MEHETIA'
                  : isMehetiaBossIntroMission
                  ? 'JEFE DUAL · CIÉNAGA DE MEHETIA'
                  : isTome2Ch1Story
                  ? 'HISTORIA: TOMO II • EL BARRACÓN ABANDONADO'
                  : 'PRÓLOGO DE HISTORIA SUPERADO'}
              </span>
              <h3 className="font-serif font-black text-lg sm:text-xl uppercase text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                {isBoletariaM6Epilogue
                  ? '¡FIN DE BOLETARIA · LA MARCA DE LOS DEMONIOS OBTENIDA!'
                  : isBoletariaM5Dorian
                  ? '¡REY GUERRERO DORIAN · QUEST: LA BÚSQUEDA DEL BALROG!'
                  : isBoletariaM4Epilogue
                  ? '¡EL IMPOSTOR HA CAÍDO · TRAMPILLA ABIERTA EN EL NEXO!'
                  : isLatriaP5BossEpilogue
                  ? '¡CORAZÓN DE LATRIA SILENCIADO!'
                  : isMehetiaBossEpilogueGarl
                  ? 'GARL VINLAND SE ARROJÓ AL ABISMO · SIN BOTÍN'
                  : isMehetiaBossEpilogueAstraea
                  ? '¡DAMA ASTRAEA Y GARL VINLAND DESCANSAN EN PAZ!'
                  : isMehetiaBossIntroMission
                  ? '¡DAMA ASTRAEA Y GARL VINLAND!'
                  : isMidasCap6BossEpilogue
                  ? '¡MIDAS LIBERADA Y MIDAS NEGA DESTERRADA!'
                  : isMidasCap5BossEpilogue
                  ? '¡APARICIÓN EN EL NÚCLEO!'
                  : isMidasCap4BossEpilogue
                  ? '¡MAZMORRA CARGADA: EL FEYWILD!'
                  : isMidasCap3BossEpilogue
                  ? '¡MAZMORRA RECARGADA: JUNGLA DE TRUENO!'
                  : isMidasCap2BossEpilogue
                  ? '¡MAZMORRA CARGADA EN V3: SAVANA!'
                  : isMidasCap1BossEpilogue
                  ? '¡MAZMORRA CARGADA EN V2: TUNDRA!'
                  : isMidasEasyEpilogue
                  ? '¡EL DEVORADOR DE HIERRO DESPIERTA!'
                  : isCh6VerdadGabrielMission
                  ? '¡CRYOVAIN SE TRANSFORMA ANTE VOSOTROS!'
                  : isPerseoM3Epilogue
                  ? '¡PORTAL DE ÁVALON CERRADO • EL PÁRAMO A SALVO!'
                  : isPerseoM2Epilogue
                  ? '¡LOBO TERRIBLE LIBERADO • RASTRO AL GLACIAR!'
                  : isPerseoM1Epilogue
                  ? '¡LIRA A SALVO • COLLAR DE HIELO ARCANO HALLADO!'
                  : isCh6ForzarPuertaEpilogue
                  ? '¡TRAMPA EN LA CUEVA DE CRYOVAIN!'
                  : isCh6CasaGabrielMission
                  ? '¡NADIE ABRE EN CASA DE GABRIEL!'
                  : isEventoColiseoEpilogue
                  ? '¡CAMPEONES DEL COLISEO DE LOS SUEÑOS!'
                  : isColiseoSuenosMission
                  ? '¡VARIANTHEL Y EL COLISEO DE LOS SUEÑOS!'
                  : isBulezauMazmorraEpilogue
                  ? '¡BULEZAU ABATIDO • PORTAL AL REINO DE LOS SUEÑOS!'
                  : isAireMazmorraEpilogue
                  ? '¡ELEMENTAL DE AIRE DISIPADO!'
                  : isGorgonMazmorraEpilogue
                  ? '¡GORGON DE HIERRO DERROTADO!'
                  : isDespertarSuenosMission
                  ? '¡HACIA LOS POZOS DE PELEA!'
                  : isAudienciaBaronMission
                  ? '¡LIBERTAD TOTAL EN EL MERCADO NEGRO!'
                  : isDespachoFertonMission
                  ? '¡EL FIN DE FERTON Y SU MANSIÓN!'
                  : isPlantaIntermediaMansionEpilogue
                  ? '¡4 OLEADAS BORRACHAS BARRIDAS CON ÉXITO!'
                  : isDurnikEscalerasEpilogue
                  ? '¡DURNIK NOQUEADO Y ATADO EN LAS ESCALERAS!'
                  : isRecibidorMansionEpilogue
                  ? '¡SERVIDUMBRE NOQUEADA EN EL RECIBIDOR!'
                  : isMansionFertonLlegadaMission
                  ? '¡DISTRACCIÓN EN LA MANSIÓN DE FERTON!'
                  : isTabernaDuergarEpilogue
                  ? '¡ALCOHOL EN GAS CONSEGUIDO!'
                  : isBaronMansionMission
                  ? '¡PACTO SELLADO CON ALISTAR VANDIMERE!'
                  : isCapitulo3IntroMission
                  ? '¡LA GRAN FARSA DEL BARDO ILUSIONISTA!'
                  : isAldeaEpilogue
                  ? '¡LA ALDEA ENANA A SALVO Y EL PEÓN ENCADENADO!'
                  : isLaberintoMission
                  ? '¡LA TRAICIÓN DEL DROW CASTIGADA Y MINAS A SALVO!'
                  : isZancudoEpilogue
                  ? '¡LA CAÍDA DE LA TEJEDORA DE AGUJAS!'
                  : isCavernaAzulEpilogue
                  ? '¡LA CAÍDA DE LOS ACECHADORES GÉLIDOS!'
                  : isFuriaCarmesiEpilogue
                  ? '¡EL EXTERMINIO DE LA TRINIDAD CARMESÍ!'
                  : isMinasHistoriaMission
                  ? '¡PACTO SELLADO BAJO LA MONTAÑA!'
                  : isAsaltoOrcoEpilogue
                  ? '¡FAMILIA TIEFLING A SALVO!'
                  : isAsaltoOrcoMission
                  ? '¡ALERTA CANÍBAL EN EL PASO HELADO!'
                  : isPuertasEpilogue
                  ? '¡CAPÍTULO II: LAS MINAS DESBLOQUEADO!'
                  : isPuertasMission
                  ? '¡Acorralados ante el Muro Enano!'
                  : isRoboEpilogue
                  ? '¡El Enigma de la Figura Oscura!'
                  : isBosqueEpilogue
                  ? '¡El Horror de la Jaula Liberado!'
                  : isRoboMission
                  ? '¡Sorprendidos In Fraganti!'
                  : isBosqueMission
                  ? '¡Emboscada en el Bosque!'
                  : isTome2Ch1Story
                  ? tome2Ch1SkipTitle
                  : '¡Contrato de Cryovain Aceptado!'}
              </h3>
              <p className="text-[11px] text-stone-300 leading-snug mt-1">
                {isPerseoM3Epilogue
                  ? 'Perseo venció al Chamán de Ávalon en el Altar de la Escarcha y colapsó el portal antes de que el pueblo de la isla viajera pudiera invadir estas costas. Aunque el chamán juró que Ávalon ya navega hacia el páramo, hoy la tribu de Perseo vuelve a estar a salvo.'
                  : isPerseoM2Epilogue
                  ? 'Perseo derrotó a los goblins en el claro del bosque y rompió el collar de hielo arcano que sometía al Lobo Terrible. La bestia recuperó la calma, inclinó la cabeza agradecida y se alejó, mientras las runas del segundo collar señalan hacia un altar oculto en el glaciar.'
                  : isPerseoM1Epilogue
                  ? 'Perseo detuvo al Oso Lechuza Polar y salvó a Lira, la niña genasi de hielo. Al examinar a la bestia calmada, detectó rastros de magia elemental antinatural y descubrió un collar fracturado de hielo arcano entre su pelaje. ¡Pasiva de Perseo despertada!'
                  : isMidasCap6BossEpilogue
                  ? 'La Midas corrompida hincó la rodilla herida y el alma de Midas emergió para reencarnarse en una versión niña. El cascarón vacío se convirtió en Midas Nega —de oro rosa, piel pálida y pelo blanco— antes de que la pequeña Midas la desterrara con su círculo dorado y manos demoníacas la arrastraran a los infiernos.'
                  : isMidasCap5BossEpilogue
                  ? 'Tras derrotar al Caballero Feérico del Feywild, la inteligencia mágica anunció que la sorpresa estaba lista e inició la Fase Final. Una tormenta de oro en polvo envolvió a Caldo de Dragón y los transportó directamente al Núcleo... donde Midas aguarda suspendida en el aire, flotando en polvo de oro.'
                  : isMidasCap4BossEpilogue
                  ? 'Al caer el Caballero del Trueno de la Jungla, la inteligencia mágica drenó por completo la energía de la fuente y buscó planos fuera del Plano Material. Midas pegó un grito desgarrador y se desmayó sin aura divina mientras la mazmorra cargaba por completo el Capítulo V: Bosque Feérico (Feywild).'
                  : isMidasCap3BossEpilogue
                  ? 'Al caer el Caballero Solar de Savana, la mazmorra detectó datos erróneos y falta de potencia en sus referencias, iniciando la recarga hacia la Jungla de Trueno. Midas explicó que el sistema aún solo puede forjar regimientos de soldados gólems sin mente propia inspirados en sus Caballeros guardianes, imbuyéndolos con la magia de cada capítulo.'
                  : isMidasCap2BossEpilogue
                  ? 'Tras caer el Caballero de Escarcha, la inteligencia mágica anunció que sus defensas continúan comprometidas y su capacidad mágica es insuficiente, desplegando el Protocolo V3 para transformar la mazmorra en el Capítulo III: Savana Ardiente.'
                  : isMidasCap1BossEpilogue
                  ? 'Tras caer el Caballero de los Pantanos, la voz metálica de la mazmorra anunció que sus defensas principales habían sido comprometidas y activó el Protocolo V2, transformando de golpe todo el semiplano en la Tundra de Escarcha del Capítulo II.'
                  : isMidasEasyEpilogue
                  ? 'Los Guinbang salieron huyendo a toda velocidad al escuchar que el estruendo de vuestro combate había atraído a una bestia metálica. ¡Un Monstruo del Óxido dorado ha irrumpido en la bóveda para devorar vuestro acero!'
                  : isCh6VerdadGabrielMission
                  ? 'Caldo de Dragón descubrió al verdadero Capitán Gabriel muerto y congelado junto a sus hombres antes siquiera de haberlos reclutado. El impostor confesó que Cryovain fingió ser Gabriel todo este tiempo bajo órdenes de sus «Maestros» y se transformó en el Dragón Blanco para matarlos.'
                  : isCh6ForzarPuertaEpilogue
                  ? 'Al entrar en la casa completamente destrozada, Caldo de Dragón y Chispo Deez hallaron un círculo arcano trazado con sangre congelada. Al acercarse a investigarlo, el hechizo los teletransportó directamente a la cueva de Cryovain... ¡con el Capitán Gabriel sonriendo delante de ellos!'
                  : isCh6CasaGabrielMission
                  ? 'Caldo de Dragón ha regresado a Icespear junto a Chispo Deez, listos para dar caza a Cryovain. Como nadie abre la puerta de la casa del Capitán Gabriel, el grupo decide forzar la entrada.'
                  : isEventoColiseoEpilogue
                  ? 'Caldo de Dragón ha arrasado las rondas del Coliseo de los Sueños ante la atenta mirada del Príncipe Varianthel. Todo el estadio onírico celebra vuestra victoria mientras Chispo Deez aguarda el duelo decisivo.'
                  : isColiseoSuenosMission
                  ? 'Varianthel, Príncipe de los Sueños, ha confesado que Chispo Deez es su nuevo campeón favorito y solo lo liberará si ganáis su torneo. Se ha desbloqueado el evento «El Coliseo de los Sueños» y el nuevo plano «Plano de los Sueños» en el Mapa del Mundo (Rosa de los Vientos).'
                  : isBulezauMazmorraEpilogue
                  ? 'Caldo de Dragón venció al Bulezau en la Tercera Cámara. Edacorn le arrancó la calavera al demonio y se la incrustó sobre su propio yelmo como su nuevo casco permanente en cinemáticas. Al disiparse la peste, el sello del fondo se rompió abriendo de par en par el Portal al Reino de los Sueños.'
                  : isAireMazmorraEpilogue
                  ? 'Tras abrir el sello posterior de la Primera Cámara, Caldo de Dragón se adentró en la sala ciclónea de la Segunda Cámara. Esquivando los tajos de vendaval, las ráfagas de cuchillas de aire y las prisiones de torbellino, lograron disipar al Elemental de Aire y despejar la vía hacia las siguientes cámaras.'
                  : isGorgonMazmorraEpilogue
                  ? 'Tras abrirse la puerta con un resplandor rosado, Caldo de Dragón se enfrentó al Gorgon de Hierro en la Primera Cámara. Esquivando sus brutales cornadas metálicas y su espesa niebla petrificante, lograron tumbar al toro de acero y despejar el paso hacia las profundidades.'
                  : isDespertarSuenosMission
                  ? 'Caldo de Dragón despertó en la taberna del Mercado Negro descubriendo que Chispo Deez había desaparecido. Warthion los condujo ante el Barón, quien reveló que las antiguas runas de la mazmorra subterránea se han activado y que Chispo estaría en el Reino de los Sueños. Para rescatarlo, el grupo acepta completar la mazmorra que resguarda el portal oculto tras los pozos de pelea.'
                  : isAudienciaBaronMission
                  ? 'Alistar Vandimere felicitó a Caldo de Dragón tras enterarse de que quemaron la mansión de Ferton, erradicaron su legado y acabaron con todos sus seguidores, concediéndoles libertad total por todo el Mercado Negro. Al marcharse el grupo, el misterioso encapuchado apareció ante el Barón para confirmar que todo marcha según lo previsto... y dio inicio la Fase I.'
                  : isDespachoFertonMission
                  ? 'Pepe Loux acabó al instante con Durnik clavándole su propio martillo en el ojo. En el despacho, mientras Ferton suplicaba hecho un ovillo, Magordito lanzó una bola de fuego que prendió el alcohol en gas: Caldo de Dragón escapó a duras penas y la mansión quedó reducida a cenizas.'
                  : isPlantaIntermediaMansionEpilogue
                  ? 'Cuando se disipó la ilusión del elemental y los guardias y hoggoblins irrumpieron en tromba, Caldo de Dragón se protegió con telas y descorchó el alcohol en gas. Todos los invasores acabaron borrachos, tambaleándose y rendidos en la planta intermedia.'
                  : isDurnikEscalerasEpilogue
                  ? 'Caldo de Dragón derrotó a Durnik, el guardaespaldas enano de Ferton, en el rellano de las escaleras. Tras dejarlo noqueado y fuertemente atado con cuerda, la puerta hacia la planta intermedia queda abierta.'
                  : isRecibidorMansionEpilogue
                  ? 'Caldo de Dragón dejó noqueados a los bugbears criados del recibidor tras esquivar sus bandejas de plata y vajilla. Al descubrir que llevaban marcas de esclavitud grabadas, el grupo decide subir ya a la planta intermedia para liberar el Alcohol en Gas.'
                  : isMansionFertonLlegadaMission
                  ? 'Caldo de Dragón llegó ante la mansión de Ferton y la vio atestada de guardias hoggoblin y de la Guardia Áurea. Con una ilusión arcana de Elemental de Fuego, Arlem Díaz sembró el pánico y los alejó del portón, abriendo el camino al interior.'
                  : isTabernaDuergarEpilogue
                  ? 'Ultrak ha proclamado campeón a Caldo de Dragón y les ha entregado el codiciado frasco de Alcohol en Gas. Tras celebrar la hazaña en la taberna duergar, el grupo pone rumbo decidido hacia la mansión de Ferton para emborrachar a sus guardias.'
                  : isBaronMansionMission
                  ? 'Warthion guió a Caldo de Dragón desde su mesa de la taberna por la puerta secreta hasta la antigua mazmorra del Mercado Negro. En su mansión, Alistar Vandimere —el Rey de Negro y Rey del Mercado Negro— os ha encomendado exterminar a Ferton con la máxima brutalidad para enviar una advertencia ejemplar.'
                  : isCapitulo3IntroMission
                  ? '¡Arlem Díaz ha embaucado a los orcos de élite haciéndose pasar por uno de ellos con magia de ilusión! Convencidos de que las minas están calientes y vacías de enanos, los orcos han trasladado todo su campamento al interior mientras esperan a Gromock, dejando libre el paso hacia el Mercado Negro.'
                  : isAldeaEpilogue
                  ? '¡Caldo de Dragón ha devuelto la paz a la aldea subterránea! Las familias enanas eligen quedarse en su verdadero hogar bajo la montaña con las puertas abiertas. Mientras tanto, en las tinieblas del laberinto, la figura encapuchada ha cobrado a su nuevo peón... ¡El engranaje del destino avanza!'
                  : isLaberintoMission
                  ? '¡Lord Vaelas ha quedado sepultado en su propio laberinto de pruebas por la eternidad! Las compuertas de Lloth se cerraron de golpe tras él, la plaga de araknoides ha cesado y cada miembro de Caldo de Dragón porta una llave inerte. ¡Descended a la aldea para presenciar el epílogo!'
                  : isZancudoEpilogue
                  ? '¡Caldo de Dragón y Lord Vaelas han aniquilado al Zancudo Espectral! La entrada al corazón más profundo de la colonia queda abierta y el descenso final hacia la Reina y el artefacto drow os aguarda.'
                  : isCavernaAzulEpilogue
                  ? '¡Pepe Loux ha erradicado la plaga parasitaria de los cuatro acechadores gélidos en la caverna congelada! El sacrificio de Durnik ha sido honrado y la galería queda libre del virus arácnido.'
                  : isFuriaCarmesiEpilogue
                  ? '¡Edacorn ha purgado la cámara de cría calcinando los racimos de huevos carmesís con fuego y azufre! La galería oeste queda libre de peligro y los diarios mineros de la Casa Loux han sido recuperados.'
                  : isMinasHistoriaMission
                  ? 'Caldo de Dragón ha sellado el juramento con la colonia enana para exterminar a la plaga de araknoides del Underdark y descender hasta las simas de la Madre de Nidos. ¡Las galerías mineras os aguardan!'
                  : isAsaltoOrcoEpilogue
                  ? '¡El temible Caudillo Gorrak y sus orcos han sido derrotados! Kallista abraza con lágrimas en los ojos a su pequeña Lily mientras Caldo de Dragón las escolta sanas y salvas hacia la calidez del Gran Santuario de Icespear.'
                  : isAsaltoOrcoMission
                  ? '¡Los orcos afirman que nunca han probado tiefling y pretenden devorar a la pequeña de cuernos morados y a su madre! Caldo de Dragón interviene para impedir la tragedia.'
                  : isPuertasEpilogue
                  ? '¡El descomunal Devorador Quitinoso ha mordido el polvo de la nieve! Con la Llave Maestra enana y los sellos arcanos destruidos, las puertas hacia la colonia subterránea de Glimmerstone han quedado abiertas de par en par. ¡El Capítulo II: Las Minas ya está desbloqueado en el panel de misiones!'
                  : isPuertasMission
                  ? '¡Las gigantescas puertas de la colonia minera están selladas a vuestras espaldas! La monstruosidad subterránea corta el desfiladero y Caldo de Dragón debe luchar por su supervivencia.'
                  : isRoboEpilogue
                  ? 'Con un chasquido de dedos, la enigmática silueta encapuchada de ojos morados borró los recuerdos de los guardias noqueados. Caldo de Dragón escapa velozmente con el botín de la mansión... ¡pero las intenciones de esta entidad permanecen en las sombras!'
                  : isBosqueEpilogue
                  ? '¡Los goblins derrotados abrieron la jaula de hierro enano oculta en la maleza! El colosal Devorador Quitinoso los engulló en un santiamén y ahora embiste a toda carrera persiguiendo a Caldo de Dragón hacia la colonia minera de plata.'
                  : isRoboMission
                  ? '¡El atraco a la mansión ha salido a pedir de boca... hasta que sonaron los silbatos de alarma! Cuatro oleadas de la guardia os rodean en el callejón.'
                  : isBosqueMission
                  ? '¡El anciano vagabundo os reveló la entrada secreta a la colonia minera de plata de Glimmerstone! Pero una jauría de goblins salta de los pinos para cortar vuestro paso.'
                  : isBoletariaM6Epilogue
                  ? 'Al poner fin a la agonía del verdadero Rey Allant en el Corazón del Nexo, los últimos susurros del monarca por Alfred, Metas, Oolan y Ostrava se apagaron en silencio. Los héroes reclamaron La Marca de los Demonios y concluyeron la campaña de Boletaria.'
                  : isBoletariaM5Dorian
                  ? 'El Rey Guerrero Dorian reveló su pasado como antiguo rey inmortal y encomendó al grupo la misión especial «La Búsqueda del Balrog» en las montañas de Glacio, obsequiándoles el Vestigio de Tormenta del antiguo Reino de Cadiria.'
                  : isBoletariaM4Epilogue
                  ? 'El Viejo Rey Allant se reveló como un demonio impostor que usurpó el trono. Con Soulbrandt en vuestro poder, una trampilla se ha abierto en el centro del Nexo conduciendo hacia el verdadero Rey Allant.'
                  : isLatriaP5BossEpilogue
                  ? 'Ostrava, el Hijo del Rey, cayó cumpliendo el juramento impuesto por su padre. Las cadenas del Corazón de Latria se partieron y el sello demoníaco sobre las puertas de Boletaria quedó roto.'
                  : isMehetiaBossEpilogueGarl
                  ? 'Al derrotar a la Dama Astraea antes que a su guardián, Garl Vinland se arrojó con su armadura y reliquias a las aguas corrosivas de Mehetia, llevándose consigo todo el botín del combate.'
                  : isMehetiaBossEpilogueAstraea
                  ? 'Tras la caída de Garl Vinland, la Dama Astraea se quitó la vida en silencio sobre el puente. El zumbido de la ciénaga cesó y el grupo recuperó el Alma Purulenta y el fragmento de Bramd.'
                  : isMehetiaBossIntroMission
                  ? 'La Dama Astraea os ha rogado marcharos por última vez, pero Garl Vinland ya golpea el suelo con Bramd haciendo temblar los puentes y caer escombros del techo.'
                  : isTome2Ch1Story
                  ? tome2Ch1SkipText
                  : 'El Capitán Gabriel se ha tragado su odio hacia los aventureros ante la desesperación de la masacre de su guardia. ¡Caldo de Dragón marcha hacia el glaciar!'}
              </p>

            </div>

            {/* Mission Rewards Container */}
            <div className="mat-wood-dark border-2 border-[#2A1407] rounded-xl p-2.5 space-y-2">
              <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 block">
                Recompensas de Misión
              </span>
              <div className="grid grid-cols-3 gap-2">
                {/* Reward 1: Oro */}
                <div className="flex flex-col items-center p-1.5 rounded-lg mat-wood-oak border border-[#2A1407]">
                  <span className="font-mono text-xs font-black text-amber-400">
                    {storyReplayNoCurrency
                      ? '+0'
                      : isPerseoM3Epilogue
                      ? '+35,000'
                      : isPerseoM2Epilogue
                      ? '+22,000'
                      : isPerseoM1Epilogue
                      ? '+15,000'
                      : isMidasCap6BossEpilogue
                      ? '+50,000'
                      : isMidasCap5BossEpilogue
                      ? '+30,000'
                      : isMidasCap4BossEpilogue
                      ? '+26,000'
                      : isMidasCap3BossEpilogue
                      ? '+22,000'
                      : isMidasCap2BossEpilogue
                      ? '+18,000'
                      : isMidasCap1BossEpilogue
                      ? '+12,000'
                      : isMidasEasyEpilogue
                      ? 'GANADO'
                      : isCh6VerdadGabrielMission
                      ? '+225,000'
                      : isCh6ForzarPuertaEpilogue
                      ? 'GANADO'
                      : isCh6CasaGabrielMission
                      ? '+200,000'
                      : isEventoColiseoEpilogue
                      ? 'GANADO'
                      : isColiseoSuenosMission
                      ? '+190,000'
                      : isBulezauMazmorraEpilogue
                      ? '+175,000'
                      : isAireMazmorraEpilogue
                      ? '+160,000'
                      : isGorgonMazmorraEpilogue
                      ? '+145,000'
                      : isDespertarSuenosMission
                      ? '+130,000'
                      : isAudienciaBaronMission
                      ? '+120,000'
                      : isDespachoFertonMission
                      ? '+100,000'
                      : isPlantaIntermediaMansionEpilogue
                      ? '+70,000'
                      : isDurnikEscalerasEpilogue
                      ? '+60,000'
                      : isRecibidorMansionEpilogue
                      ? '+55,000'
                      : isMansionFertonLlegadaMission
                      ? '+50,000'
                      : isTabernaDuergarEpilogue
                      ? 'GANADO'
                      : isBaronMansionMission
                      ? '+75,000'
                      : isCapitulo3IntroMission
                      ? '+25,000'
                      : isAldeaEpilogue
                      ? '+20,000'
                      : isLaberintoMission
                      ? '+15,000'
                      : isZancudoEpilogue
                      ? '+10,000'
                      : isCavernaAzulEpilogue
                      ? '+8,000'
                      : isFuriaCarmesiEpilogue
                      ? '+7,000'
                      : isMinasHistoriaMission
                      ? '+5,000'
                      : isAsaltoOrcoEpilogue
                      ? '+5,000'
                      : isEmboscadaEpilogue
                      ? '+4,000'
                      : isAsaltoOrcoMission
                      ? '+3,000'
                      : isPuertasEpilogue
                      ? '+8,000'
                      : isPuertasMission
                      ? '+4,000'
                      : isRoboEpilogue
                      ? '+2,000'
                      : isBosqueEpilogue
                      ? '+4,000'
                      : isBoletariaM5Dorian
                      ? '+20,000'
                      : isBoletariaM4Epilogue || isBoletariaM6Epilogue
                      ? 'GANADO'
                      : isLatriaP5BossEpilogue
                      ? 'GANADO'
                      : isMehetiaBossEpilogueGarl
                      ? '+0'
                      : isMehetiaBossEpilogueAstraea
                      ? 'GANADO'
                      : isMehetiaBossIntroMission
                      ? 'JEFE DUAL'
                      : isRoboMission
                      ? '+1,500'
                      : isBosqueMission
                      ? '+3,000'
                      : '+2,500'}
                  </span>
                  <span className="text-[8px] font-bold uppercase text-amber-200">ORO</span>
                </div>
                {/* Reward 2: Gemas */}
                <div className="flex flex-col items-center p-1.5 rounded-lg mat-wood-oak border border-[#2A1407]">
                  <span className="font-mono text-xs font-black text-sky-400">
                    {storyReplayNoCurrency
                      ? '+0'
                      : isPerseoM3Epilogue
                      ? '+1,200'
                      : isPerseoM2Epilogue
                      ? '+750'
                      : isPerseoM1Epilogue
                      ? '+500'
                      : isMidasCap6BossEpilogue
                      ? '+1,200'
                      : isMidasCap5BossEpilogue
                      ? '+700'
                      : isMidasCap4BossEpilogue
                      ? '+600'
                      : isMidasCap3BossEpilogue
                      ? '+520'
                      : isMidasCap2BossEpilogue
                      ? '+420'
                      : isMidasCap1BossEpilogue
                      ? '+350'
                      : isMidasEasyEpilogue
                      ? 'JEFE'
                      : isCh6VerdadGabrielMission
                      ? '+9,500'
                      : isCh6ForzarPuertaEpilogue
                      ? 'GANADO'
                      : isCh6CasaGabrielMission
                      ? '+8,500'
                      : isEventoColiseoEpilogue
                      ? 'GANADO'
                      : isColiseoSuenosMission
                      ? '+8,000'
                      : isBulezauMazmorraEpilogue
                      ? '+7,000'
                      : isAireMazmorraEpilogue
                      ? '+6,500'
                      : isGorgonMazmorraEpilogue
                      ? '+6,000'
                      : isDespertarSuenosMission
                      ? '+5,500'
                      : isAudienciaBaronMission
                      ? '+5,000'
                      : isDespachoFertonMission
                      ? '+4,000'
                      : isPlantaIntermediaMansionEpilogue
                      ? '+2,800'
                      : isDurnikEscalerasEpilogue
                      ? '+2,500'
                      : isRecibidorMansionEpilogue
                      ? '+2,200'
                      : isMansionFertonLlegadaMission
                      ? '+2,000'
                      : isTabernaDuergarEpilogue
                      ? 'GANADO'
                      : isBaronMansionMission
                      ? '+3,000'
                      : isCapitulo3IntroMission
                      ? '+1,000'
                      : isAldeaEpilogue
                      ? '+800'
                      : isLaberintoMission
                      ? '+500'
                      : isZancudoEpilogue
                      ? '+350'
                      : isCavernaAzulEpilogue
                      ? '+250'
                      : isFuriaCarmesiEpilogue
                      ? '+250'
                      : isMinasHistoriaMission
                      ? '+200'
                      : isAsaltoOrcoEpilogue
                      ? '+200'
                      : isEmboscadaEpilogue
                      ? '+150'
                      : isAsaltoOrcoMission
                      ? '+100'
                      : isPuertasEpilogue
                      ? '+300'
                      : isPuertasMission
                      ? '+150'
                      : isRoboEpilogue
                      ? '+100'
                      : isBosqueEpilogue
                      ? '+150'
                      : isBoletariaM5Dorian
                      ? '+600'
                      : isBoletariaM4Epilogue || isBoletariaM6Epilogue
                      ? 'GANADO'
                      : isLatriaP5BossEpilogue
                      ? 'GANADO'
                      : isMehetiaBossEpilogueGarl
                      ? '+0'
                      : isMehetiaBossEpilogueAstraea
                      ? 'GANADO'
                      : isMehetiaBossIntroMission
                      ? 'SALA 5'
                      : isRoboMission
                      ? '+50'
                      : isBosqueMission
                      ? '+100'
                      : '+150'}
                  </span>
                  <span className="text-[8px] font-bold uppercase text-sky-200">{isMidasEasyEpilogue ? 'NUEVO RETO' : 'GEMAS'}</span>
                </div>
                {/* Reward 3 */}
                <div className="flex flex-col items-center p-1.5 rounded-lg mat-wood-oak border border-[#2A1407]">
                  <img
                    src={
                      isPerseoM3Epilogue
                        ? '/assets/portraits/chaman_avalon_thumb.webp'
                        : isPerseoM2Epilogue
                        ? '/assets/portraits/lobo_terrible_thumb.webp'
                        : isPerseoM1Epilogue
                        ? '/assets/items/collar_hielo_arcano.webp'
                        : isMidasCap6BossEpilogue
                        ? '/assets/portraits/midas_nina_thumb.webp'
                        : isMidasCap5BossEpilogue
                        ? '/assets/portraits/midas_poseida_boss_thumb.webp'
                        : isMidasCap4BossEpilogue
                        ? '/assets/portraits/golem_fey_silfo_thumb.webp'
                        : isMidasCap3BossEpilogue
                        ? '/assets/portraits/golem_maya_jaguar_thumb.webp'
                        : isMidasCap2BossEpilogue
                        ? '/assets/portraits/golem_egipcio_medjay_thumb.webp'
                        : isMidasCap1BossEpilogue
                        ? '/assets/portraits/golem_vikingo_berserker_thumb.webp'
                        : isMidasEasyEpilogue
                        ? '/assets/portraits/devorador_hierro_thumb.webp'
                        : isCh6VerdadGabrielMission
                        ? '/assets/portraits/verdad_gabriel_thumb.webp'
                        : isCh6ForzarPuertaEpilogue
                        ? '/assets/portraits/puerta_gabriel_thumb.webp'
                        : isCh6CasaGabrielMission
                        ? '/assets/portraits/casa_gabriel_thumb.webp'
                        : isEventoColiseoEpilogue
                        ? '/assets/portraits/coliseo_onirico_thumb.webp'
                        : isColiseoSuenosMission
                        ? '/assets/portraits/varianthel_thumb.webp'
                        : isBulezauMazmorraEpilogue
                        ? '/assets/portraits/bulezau_thumb.webp'
                        : isAireMazmorraEpilogue
                        ? '/assets/portraits/elemental_aire_thumb.webp'
                        : isGorgonMazmorraEpilogue
                        ? '/assets/portraits/gorgon_thumb.webp'
                        : isDespertarSuenosMission
                        ? '/assets/portraits/chispo_deez_icono.webp'
                        : isAudienciaBaronMission
                        ? '/assets/portraits/el_baron_icono.webp'
                        : isDespachoFertonMission
                        ? '/assets/portraits/ferton_icono.webp'
                        : isPlantaIntermediaMansionEpilogue
                        ? '/assets/items/alcohol_en_gas.webp'
                        : isDurnikEscalerasEpilogue
                        ? '/assets/portraits/durnik_thumb.webp'
                        : isRecibidorMansionEpilogue
                        ? '/assets/portraits/bugbear_criado_thumb.webp'
                        : isMansionFertonLlegadaMission
                        ? '/assets/portraits/elemental_fuego_icono.webp'
                        : isTabernaDuergarEpilogue
                        ? '/assets/items/alcohol_en_gas.webp'
                        : isBaronMansionMission
                        ? '/assets/items/insignia_mercado_negro_app.webp'
                        : isCapitulo3IntroMission
                        ? '/assets/portraits/arlem_orco_thumb.webp'
                        : isAldeaEpilogue || isLaberintoMission
                        ? '/assets/items/llave_laberinto_desactivada.webp'
                        : isZancudoEpilogue
                        ? '/assets/combat/semiboss_zancudo_thumb.webp'
                        : isCavernaAzulEpilogue
                        ? '/assets/portraits/enano_infectado_thumb.webp'
                        : isFuriaCarmesiEpilogue
                        ? '/assets/portraits/edacorn_alas_thumb.webp'
                        : isMinasHistoriaMission
                        ? '/assets/portraits/enanos_mineros_thumb.webp'
                        : isAsaltoOrcoEpilogue || isAsaltoOrcoMission
                        ? '/assets/combat/orco_caudillo_thumb.webp'
                        : isEmboscadaEpilogue || isEmboscadaMission
                        ? '/assets/combat/bandido_lider_thumb.webp'
                        : isPuertasEpilogue || isPuertasMission
                        ? '/assets/combat/bestia_jaula_clean.webp'
                        : isRoboEpilogue
                        ? '/assets/items/cofre_sellado_mansion.webp'
                        : isBosqueEpilogue
                        ? '/assets/portraits/bestia_jaula_thumb.webp'
                        : isRoboMission
                        ? '/assets/combat/guardia_lanza_thumb.webp'
                        : isBosqueMission
                        ? '/assets/combat/goblin_garrote_thumb.webp'
                        : isBoletariaM6Epilogue
                        ? '/assets/items/marca_demonios_boletaria.svg'
                        : isBoletariaM5Dorian
                        ? '/assets/items/vestigio_tormenta.svg'
                        : isBoletariaM4Epilogue
                        ? '/assets/items/soulbrandt_allant.svg'
                        : isLatriaP5BossEpilogue
                        ? '/assets/items/corazon_latria_sello.svg'
                        : isMehetiaBossEpilogueGarl
                        ? '/assets/portraits/garl_vinland_thumb.webp'
                        : isMehetiaBossEpilogueAstraea
                        ? '/assets/items/alma_dama_astraea.svg'
                        : isMehetiaBossIntroMission
                        ? '/assets/portraits/garl_vinland_thumb.webp'
                        : isTome2Ch1Story
                        ? tome2Ch1SkipIcon
                        : '/assets/items/escamas_de_cryovain.webp'
                    }
                    alt="Recompensa"
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 object-contain"
                  />
                  <span className="text-[8px] font-bold uppercase text-amber-300 mt-0.5 truncate max-w-[80px]">
                    {isBoletariaM6Epilogue
                      ? 'MARCA DEMONIOS'
                      : isBoletariaM5Dorian
                      ? 'VESTIGIO TORMENTA'
                      : isBoletariaM4Epilogue
                      ? 'SOULBRANDT UR'
                      : isLatriaP5BossEpilogue
                      ? 'CORAZÓN LATRIA'
                      : isMehetiaBossEpilogueGarl
                      ? 'BOTÍN PERDIDO'
                      : isMehetiaBossEpilogueAstraea
                      ? 'ALMA ASTRAEA'
                      : isMehetiaBossIntroMission
                      ? 'ASTRAEA + GARL'
                      : isPerseoM3Epilogue
                      ? 'RELIQUIA ÁVALON'
                      : isPerseoM2Epilogue
                      ? '2.º COLLAR UR'
                      : isPerseoM1Epilogue
                      ? 'COLLAR ARCANO'
                      : isMidasCap6BossEpilogue
                      ? 'MIDAS RENACIDA'
                      : isMidasCap5BossEpilogue
                      ? 'CAPÍTULO VI'
                      : isMidasCap4BossEpilogue
                      ? 'CAPÍTULO V'
                      : isMidasCap3BossEpilogue
                      ? 'CAPÍTULO IV'
                      : isMidasCap2BossEpilogue
                      ? 'CAPÍTULO III'
                      : isMidasCap1BossEpilogue
                      ? 'CAPÍTULO II'
                      : isMidasEasyEpilogue
                      ? 'JEFE ÁUREO'
                      : isCh6VerdadGabrielMission
                      ? 'INSIGNIA UR'
                      : isCh6ForzarPuertaEpilogue
                      ? 'CERROJO UR'
                      : isCh6CasaGabrielMission
                      ? 'ALDABA UR'
                      : isEventoColiseoEpilogue
                      ? 'LAUREL ONÍRICO'
                      : isColiseoSuenosMission
                      ? 'SELLO VARIANTHEL'
                      : isBulezauMazmorraEpilogue
                      ? 'GLÁNDULA UR'
                      : isAireMazmorraEpilogue
                      ? 'NÚCLEO AIRE UR'
                      : isGorgonMazmorraEpilogue
                      ? 'PLACA GORGON UR'
                      : isDespertarSuenosMission
                      ? 'SELLO RÚNICO UR'
                      : isAudienciaBaronMission
                      ? 'PASE BARÓN UR'
                      : isDespachoFertonMission
                      ? 'CENIZAS UR'
                      : isPlantaIntermediaMansionEpilogue
                      ? 'GAS ETÍLICO UR'
                      : isDurnikEscalerasEpilogue
                      ? 'MARTILLO UR'
                      : isRecibidorMansionEpilogue
                      ? 'BANDEJA UR'
                      : isMansionFertonLlegadaMission
                      ? 'ILUSIÓN UR'
                      : isTabernaDuergarEpilogue
                      ? 'ALCOHOL EN GAS'
                      : isBaronMansionMission
                      ? 'SELLO NEGRO'
                      : isCapitulo3IntroMission
                      ? 'EFIGIE UR'
                      : isAldeaEpilogue
                      ? 'EMBLEMA UR'
                      : isLaberintoMission
                      ? 'LLAVE INERTE'
                      : isZancudoEpilogue
                      ? 'AGUJA ZANCUDO'
                      : isCavernaAzulEpilogue
                      ? 'AGUJA VIRAL'
                      : isFuriaCarmesiEpilogue
                      ? 'HUEVO SSR'
                      : isMinasHistoriaMission
                      ? 'PACTO ENANO'
                      : isAsaltoOrcoEpilogue
                      ? 'BOTÍN ORCO'
                      : isEmboscadaEpilogue
                      ? 'BOTÍN BANDIDOS'
                      : isAsaltoOrcoMission
                      ? 'BANDA ORCA'
                      : isPuertasEpilogue
                      ? 'CORAZA TITÁN'
                      : isPuertasMission
                      ? 'JEFE 2 FASES'
                      : isRoboEpilogue
                      ? 'COFRE BOTÍN'
                      : isBosqueEpilogue
                      ? 'DEVORADOR'
                      : isRoboMission
                      ? 'INSIGNIA'
                      : isBosqueMission
                      ? 'MAPA PLATA'
                      : isTome2Ch1Story
                      ? 'RELATO II'
                      : 'x2 ESCAMAS'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              {!isBoletariaStoryOrEpilogue && !isLatriaP5BossEpilogue && !isMehetiaBossEpilogue && !isMehetiaEntradaMission && !isPerseoM3Epilogue && !isPerseoM2Epilogue && !isPerseoM1Epilogue && !isMidasCap6BossEpilogue && !isMidasCap5BossEpilogue && !isMidasCap4BossEpilogue && !isMidasCap3BossEpilogue && !isMidasCap2BossEpilogue && !isMidasCap1BossEpilogue && !isMidasEasyEpilogue && !isCh6VerdadGabrielMission && !isCh6ForzarPuertaEpilogue && !isCh6CasaGabrielMission && !isEventoColiseoEpilogue && !isColiseoSuenosMission && !isBulezauMazmorraEpilogue && !isAireMazmorraEpilogue && !isGorgonMazmorraEpilogue && !isDespertarSuenosMission && !isAudienciaBaronMission && !isDespachoFertonMission && !isPlantaIntermediaMansionEpilogue && !isDurnikEscalerasEpilogue && !isRecibidorMansionEpilogue && !isMansionFertonLlegadaMission && !isTabernaDuergarEpilogue && !isBaronMansionMission && !isCallejonHoggoblinsEpilogue && !isChispoEncuentroMission && !isFertonEpilogue && !isCapitulo3IntroMission && !isAldeaEpilogue && !isLaberintoMission && !isRoboEpilogue && !isBosqueEpilogue && !isPuertasEpilogue && !isEmboscadaEpilogue && !isAsaltoOrcoEpilogue && !isFuriaCarmesiEpilogue && !isCavernaAzulEpilogue && !isZancudoEpilogue && (
                <button
                  type="button"
                  onClick={handleStartCombatAfterStory}
                  className="w-full py-2.5 mat-terracotta border-2 border-[#2A1407] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#160702] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Swords className="w-4 h-4" />
                  <span>
                    {isMehetiaBossIntroMission
                      ? '¡Enfrentar a Garl Vinland y Dama Astraea!'
                      : isPerseoM3Intro
                      ? '¡Enfrentar al Chamán de Ávalon!'
                      : isPerseoM2Intro
                      ? '¡Enfrentar a los Goblins y al Lobo Terrible!'
                      : isPerseoM1Intro
                      ? '¡Enfrentar al Oso Lechuza Polar!'
                      : isBulezauMazmorraMission
                      ? '¡Enfrentar al Bulezau!'
                      : isAireMazmorraMission
                      ? '¡Enfrentar al Elemental de Aire!'
                      : isGorgonMazmorraMission
                      ? '¡Enfrentar al Gorgon de Hierro!'
                      : isPlantaIntermediaMansionMission
                      ? '¡Barrer las 4 Oleadas Borrachas! (3-4 Enemigos)'
                      : isDurnikEscalerasMission
                      ? '¡Enfrentar a Durnik, Guardaespaldas de Ferton!'
                      : isRecibidorMansionMission
                      ? '¡Enfrentar a los Bugbears Criados! (2 Rondas)'
                      : isCallejonHoggoblinsMission
                      ? '¡Enfrentar a los Hoggoblins Encapuchados! (2 Rondas)'
                      : isFertonMission
                      ? '¡Enfrentar a la Guardia Áurea! (3 Oleadas)'
                      : isMinasHistoriaMission
                      ? '¡Iniciar Exterminio: Araknoide Carmesí!'
                      : isAsaltoOrcoMission
                      ? '¡Enfrentar al Caudillo Gorrak y sus Orcos!'
                      : isEmboscadaMission
                      ? '¡Combatir la Emboscada de Bandidos!'
                      : isPuertasMission
                      ? '¡Enfrentar al Devorador Quitinoso (Jefe 2 Fases)!'
                      : isRoboMission
                      ? '¡Combatir a la Guardia por Oleadas!'
                      : isBosqueMission
                      ? '¡Combatir la Emboscada Goblin!'
                      : isTome2Ch1Story
                      ? '¡Entrar en el Barracón!'
                      : '¡Ir al Combate contra Cryovain!'}
                  </span>
                </button>
              )}

              {isMidasEasyEpilogue && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setPendingMissionLaunch({
                      missionId: 'midas_dungeon_boss_devorador',
                      destination: 'combat',
                      difficultyTier: 1,
                    });
                    setSelectedCombatMissionId('midas_dungeon_boss_devorador');
                    navigateTo('party', true);
                  }}
                  className="w-full py-2.5 mat-terracotta border-2 border-[#2A1407] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#160702] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Swords className="w-4 h-4 text-amber-200" />
                  <span>¡Enfrentar al Jefe: Devorador de Hierro!</span>
                </button>
              )}

              {(isColiseoSuenosMission || isEventoColiseoEpilogue) && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setActiveWorldPlane('plano_suenos');
                    navigateTo('world');
                  }}
                  className="w-full py-2.5 mat-emerald border-2 border-[#103824] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#103824] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>¡Viajar al Plano de los Sueños!</span>
                </button>
              )}

              {isLaberintoMission && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCombatMissionId('m7_epilogo_aldea');
                    setCurrentLineIndex(0);
                    setIsStoryCompleted(false);
                    setIsAutoPlay(false);
                  }}
                  className="w-full py-2.5 mat-emerald border-2 border-[#103824] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#103824] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>¡Ver Epílogo: El Retorno a Glimmerstone!</span>
                </button>
              )}

              {isCh6CasaGabrielMission && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setPendingMissionLaunch({
                      missionId: 'm21c_forzar_puerta',
                      destination: 'door_breach',
                    });
                    setSelectedCombatMissionId('m21c_forzar_puerta');
                    navigateTo('party', true);
                  }}
                  className="w-full py-2.5 mat-emerald border-2 border-[#103824] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#103824] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Sparkles className="w-4 h-4 text-cyan-200" />
                  <span>¡Forzar la Puerta de Gabriel!</span>
                </button>
              )}

              {isCh6ForzarPuertaEpilogue && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setSelectedCombatMissionId('m21d_verdad_gabriel');
                    setCurrentLineIndex(0);
                    setIsStoryCompleted(false);
                    setIsAutoPlay(false);
                  }}
                  className="w-full py-2.5 mat-emerald border-2 border-[#103824] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#103824] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Sparkles className="w-4 h-4 text-cyan-200" />
                  <span>¡Continuar: La Verdad Bajo el Hielo!</span>
                </button>
              )}

              {isCh6VerdadGabrielMission && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setPendingMissionLaunch({
                      missionId: 'm22_cryovain_final',
                      destination: 'combat',
                    });
                    setSelectedCombatMissionId('m22_cryovain_final');
                    navigateTo('party', true);
                  }}
                  className="w-full py-2.5 mat-crimson border-2 border-[#2A0B07] text-white font-black rounded-lg text-xs uppercase tracking-wider cursor-pointer shadow-[0_3px_0_#2A0B07] flex items-center justify-center gap-2 active:translate-y-0.5 transition-transform"
                >
                  <Swords className="w-4 h-4 text-amber-200" />
                  <span>¡Enfrentar a Cryovain, El Tirano Blanco!</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isEventoColiseoEpilogue) {
                    setActiveWorldPlane('plano_suenos');
                    navigateTo('world');
                  } else if (isCh6VerdadGabrielMission || isCh6ForzarPuertaEpilogue || isCh6CasaGabrielMission) {
                    setActiveQuestChapter(6);
                    handleReturnToQuests();
                  } else if (isColiseoSuenosMission || isBulezauMazmorraEpilogue || isAireMazmorraMission || isGorgonMazmorraMission || isDespertarSuenosMission) {
                    setActiveQuestChapter(5);
                    handleReturnToQuests();
                  } else if (isAudienciaBaronMission || isDespachoFertonMission || isPlantaIntermediaMansionMission || isDurnikEscalerasMission || isRecibidorMansionMission || isMansionFertonLlegadaMission || isTabernaDuergarEpilogue) {
                    setActiveQuestChapter(4);
                    handleReturnToQuests();
                  } else if (isBaronMansionMission) {
                    setActiveQuestChapter(3);
                    handleReturnToQuests();
                  } else if (isCallejonHoggoblinsMission || isChispoEncuentroMission || isCapitulo3IntroMission || isFertonMission || isHobgoblinBossMission) {
                    setActiveQuestChapter(3);
                    handleReturnToQuests();
                  } else if (isAldeaEpilogue) {
                    setActiveQuestChapter(3);
                    handleReturnToQuests();
                  } else if (isBosqueEpilogue) {
                    setSelectedCombatMissionId('m4_puertas_selladas');
                  } else if (isPuertasEpilogue) {
                    setActiveQuestChapter(2);
                    handleReturnToQuests();
                  } else if (isBoletariaStoryOrEpilogue) {
                    setActiveQuestChapter(6);
                    handleReturnToQuests();
                  } else if (isLatriaP5BossEpilogue) {
                    setActiveQuestChapter(5);
                    handleReturnToQuests();
                  } else if (isMehetiaBossEpilogue) {
                    setActiveQuestChapter(4);
                    handleReturnToQuests();
                  } else {
                    handleReturnToQuests();
                  }
                }}
                className="w-full py-2.5 mat-brass border-2 border-[#2A1407] text-[#240F04] font-black shadow-[0_3px_0_#2A1407] rounded-lg text-xs uppercase tracking-wider cursor-pointer transition-transform active:translate-y-0.5"
              >
                {isBoletariaM6Epilogue
                  ? '¡Boletaria Completada! Volver al Castillo de Boletaria'
                  : isBoletariaM5Dorian
                  ? 'Volver al Castillo de Boletaria (Quest Balrog anotada)'
                  : isBoletariaM4Epilogue
                  ? 'Volver al Castillo · Capilla de Dorian y Corazón del Nexo abiertos'
                  : isLatriaP5BossEpilogue
                  ? 'Volver a Misiones (Capítulo V: Torre de Latria)'
                  : isMehetiaBossEpilogue
                  ? 'Volver a Misiones (Capítulo IV: Mehetia)'
                  : isPerseoM3Epilogue || isPerseoM2Epilogue || isPerseoM1Epilogue
                  ? 'Volver a las Misiones de Perseo'
                  : isMidasCap6BossEpilogue
                  ? '¡Mazmorra de Midas Completada! Volver al Hub'
                  : isMidasCap5BossEpilogue
                  ? '¡Avanzar al Capítulo VI: Corazón del Semiplano!'
                  : isMidasCap4BossEpilogue
                  ? '¡Avanzar al Capítulo V: Bosque Feérico!'
                  : isMidasCap3BossEpilogue
                  ? '¡Avanzar al Capítulo IV: Jungla de Trueno!'
                  : isMidasCap2BossEpilogue
                  ? '¡Avanzar al Capítulo III: Savana Ardiente!'
                  : isMidasCap1BossEpilogue
                  ? '¡Avanzar al Capítulo II: Tundra de Escarcha!'
                  : isCh6VerdadGabrielMission || isCh6ForzarPuertaEpilogue || isCh6CasaGabrielMission
                  ? 'Volver a Misiones (Capítulo VI)'
                  : isEventoColiseoEpilogue
                  ? 'Volver al Coliseo (Mapa del Mundo)'
                  : isColiseoSuenosMission
                  ? '¡Torneo y Plano Desbloqueados! Volver a Misiones'
                  : isBulezauMazmorraEpilogue
                  ? '¡Portal Abierto! Ir a Misiones'
                  : isAireMazmorraEpilogue
                  ? '¡Segunda Cámara Despejada! Volver a Misiones'
                  : isGorgonMazmorraEpilogue
                  ? '¡Primera Cámara Despejada! Volver a Misiones'
                  : isDespertarSuenosMission
                  ? '¡Rumbo a los Pozos de Pelea! Volver a Misiones'
                  : isAudienciaBaronMission
                  ? '¡Capítulo IV Finalizado! Volver a Misiones'
                  : isDespachoFertonMission
                  ? '¡Reunirse con el Barón! Volver a Misiones'
                  : isPlantaIntermediaMansionEpilogue
                  ? '¡Planta Intermedia Despejada! Volver a Misiones'
                  : isDurnikEscalerasEpilogue || isRecibidorMansionEpilogue
                  ? '¡Subir a la Planta Intermedia! Volver a Misiones'
                  : isMansionFertonLlegadaMission
                  ? '¡Adentro de la Mansión! Volver a Misiones'
                  : isTabernaDuergarEpilogue
                  ? '¡Rumbo a la Mansión de Ferton! Volver a Misiones'
                  : isBaronMansionMission
                  ? '¡Trato Sellado! Volver a Misiones'
                  : isCallejonHoggoblinsEpilogue
                  ? '¡Callejón Despejado! Volver a Misiones'
                  : isChispoEncuentroMission
                  ? '¡Brindis Celebrado! Volver a Misiones'
                  : isCapitulo3IntroMission
                  ? '¡Capítulo III Desbloqueado! Volver a Misiones'
                  : isAldeaEpilogue
                  ? '¡Capítulo II Finalizado! Volver a Misiones'
                  : isLaberintoMission
                  ? 'Volver al Menú de Misiones'
                  : isFuriaCarmesiEpilogue
                  ? '¡Galería Oeste Purgada! Volver al Nexo'
                  : isMinasHistoriaMission
                  ? '¡Pacto Sellado! Volver al Mapa'
                  : isAsaltoOrcoEpilogue
                  ? '¡Misión Cumplida! Volver al Mapa'
                  : isEmboscadaEpilogue
                  ? '¡Misión Cumplida! Volver al Mapa'
                  : isPuertasEpilogue
                  ? '¡Desbloquear Capítulo II: Las Minas!'
                  : isRoboEpilogue
                  ? 'Continuar con el Botín Seguro'
                  : isBosqueEpilogue
                  ? '¡Avanzar a las Puertas Selladas!'
                  : 'Volver al Panel'}
              </button>
            </div>
          </div>
        </div>

      )}
    </div>
  );
};
