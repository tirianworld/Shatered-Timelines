import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bone,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Gem,
  Info,
  Lock,
  Package,
  Shield,
  Shirt,
  Sparkles,
  Sword,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { GameHeader } from './GameHeader';
import { sound } from '../services/soundService';
import { INITIAL_HEROES } from '../data/heroesData';
import { MONGRAAL_IDLE_SPRITE_URL, MONGRAAL_PORTRAIT_URL } from '../data/mongraalCardArt';
import { ExclusivePassiveModal } from './ExclusivePassiveModal';
import { getHeroPassive } from '../data/heroPassives';
import { PERSEO_QUEST_TOME_ID } from '../data/perseoStoryData';
import { getHeroSkillsForModal } from '../data/heroSkillInfo';
import { HERO_EQUIP_ART } from '../data/heroEquipSprites';
import { HERO_LEVEL_ART } from '../data/heroLevelSprites';
import { HERO_AWAKEN_ART } from '../data/heroAwakenSprites';
import {
  HERO_ULTIMATE_ART,
  HERO_ULTIMATE_GLOW_CLASS,
  HERO_ULTIMATE_LEVITATING,
} from '../data/heroUltimateSprites';
import {
  getHeroSkinDefinition,
  getHeroSkins,
  getHeroEffectivePortrait,
  type HeroSkinDefinition,
} from '../data/heroSkins';
import { useCleanTrimmedSprite } from '../utils/cutoutAsset';
import { BlinkingHeroSprite } from './BlinkingHeroSprite';
import {
  canHeroEquipWeapon,
  getHeroWeaponExpertise,
  WEAPON_TYPE_META,
} from '../data/heroWeaponTypes';
import { useDynamicEquippedWeaponSprite } from '../utils/equippedWeaponSprite';

const A = '/assets/heropage';

type HeroTab = 'descripcion' | 'equipo' | 'nivel' | 'despertar' | 'definitiva' | 'skins';
type EquipmentCategory = 'helmet' | 'armor' | 'weapon' | 'ring' | 'accessory';

const PAGES: { id: HeroTab; label: string }[] = [
  { id: 'descripcion', label: 'DESCRIPCIÓN' },
  { id: 'equipo', label: 'EQUIPO' },
  { id: 'nivel', label: 'NIVEL' },
  { id: 'despertar', label: 'DESPERTAR' },
  { id: 'definitiva', label: 'DEFINITIVA' },
  { id: 'skins', label: 'SKINS' },
];

const VISIBLE_NAV_TABS = 5;
const MAX_NAV_OFFSET = Math.max(0, PAGES.length - VISIBLE_NAV_TABS);
const MAX_ULTIMATE_LEVEL = 6;

const ATTRIBUTE_ORB: Record<string, string> = {
  Arcano: '/assets/items/atributo arcano.webp',
  Natural: '/assets/items/atributo natural.webp',
  Sagrado: '/assets/items/atributo fe.webp',
  Profano: '/assets/items/atributo OSCURO.webp',
};

/** Arte de cuerpo completo de cada héroe. */
const HERO_ART: Record<string, string> = {
  arlem_diaz: '/assets/combat/arlem_idle.webp',
  kairon: `${A}/arte_kairon.webp`,
  el_baron: `${A}/arte_el_baron.webp`,
  pepe_loux: `${A}/arte_pepe_loux.webp`,
  prometeo: `${A}/arte_prometeo.webp`,
  roxanne: `${A}/arte_roxanne.webp`,
  ragnavaldr: `${A}/arte_ragnavaldr.webp`,
  smurph_draco: `${A}/arte_smurph_draco.webp`,
  magordito: `${A}/arte_magordito.webp`,
  edacorn: `${A}/arte_edacorn.webp`,
  midas_nina: `${A}/arte_midas_nina.webp`,
  stariax: '/src/assets/images/hero_desc_stariax.webp',
  perseo: `${A}/arte_perseo.webp`,
  mongraal: MONGRAAL_IDLE_SPRITE_URL,
  aeliana: `${A}/arte_aeliana.webp`,
  arthorius: `${A}/arte_arthorius.webp`,
  raxxar: '/assets/aistudio/raxxar_brazos_cruzados_bfeb054c.webp',
  barled: '/assets/combat/barled_idle.webp',
  chispo_deez: '/assets/combat/chispo_idle.webp',
  giovani: '/assets/combat/giovani_idle.webp',
  borroco: '/src/assets/images/hero_desc_borroco.webp',
  gromock: '/src/assets/images/hero_desc_gromock.webp',
  widow: '/src/assets/images/hero_desc_widow.webp',
  sven: '/src/assets/images/hero_desc_sven.webp',
  onan: '/src/assets/images/hero_desc_onan.webp',
  kurogame: '/src/assets/images/hero_desc_kurogame.webp',
  kaladin: '/src/assets/images/hero_desc_kaladin.webp',
  alma_fellas: '/src/assets/images/hero_desc_alma_fellas.webp',
  whisky: '/src/assets/images/hero_desc_whisky.webp',
  lymeir: `${A}/arte_lymeir.webp`,
};

/** Raza de cada héroe (icono + nombre). */
const HERO_RACE: Record<string, { label: string; icon: string }> = {
  edacorn: { label: 'Aasimar', icon: `${A}/raza_aasimar.webp` },
  pepe_loux: { label: 'Enano', icon: `${A}/raza_enano.webp` },
  midas_nina: { label: 'Diosa', icon: `${A}/raza_aasimar.webp` },
  stariax: { label: 'Tiefling', icon: `${A}/raza_humano.webp` },
  prometeo: { label: 'Genasi / Tiefling', icon: `${A}/raza_humano.webp` },
  perseo: { label: 'Erkan / Genasi', icon: `${A}/raza_humano.webp` },
  raxxar: { label: 'Tiefling / Leonin', icon: `${A}/raza_humano.webp` },
  mongraal: { label: 'Tiefling', icon: `${A}/raza_humano.webp` },
  roxanne: { label: 'Vulpin', icon: `${A}/raza_humano.webp` },
  giovani: { label: 'Arakokra', icon: `${A}/raza_humano.webp` },
  alma_fellas: { label: 'Arakokra', icon: `${A}/raza_humano.webp` },
  whisky: { label: 'Arakokra', icon: `${A}/raza_humano.webp` },
  kurogame: { label: 'Leonin', icon: `${A}/raza_humano.webp` },
  lymeir: { label: 'Arakokra', icon: `${A}/raza_humano.webp` },
};
const DEFAULT_RACE = { label: 'Humano', icon: `${A}/raza_humano.webp` };

const RARITY_BADGE: Record<string, string> = {
  UR: '/assets/ui/grade_badge_ur.webp',
  SSR: '/assets/ui/grade_badge_ssr.webp',
  SR: '/assets/ui/grade_badge_sr.webp',
  R: '/assets/ui/grade_badge_r.webp',
};

const AWAKEN_MATERIALS: Record<string, { name: string; icon: string; stars: number }> = {
  pergamino_natural: { name: 'Pergamino Natural', icon: `${A}/mat_pergamino_natural.webp`, stars: 4 },
  pergamino_arcano: { name: 'Pergamino Arcano', icon: `${A}/mat_pergamino_arcano.webp`, stars: 4 },
  pergamino_divino: { name: 'Pergamino Divino', icon: `${A}/mat_pergamino_divino.webp`, stars: 4 },
  pergamino_oscuro: { name: 'Pergamino Oscuro', icon: `${A}/mat_pergamino_oscuro.webp`, stars: 4 },
  grimorio_culto: { name: 'Grimorio del Culto a los Dragones', icon: `${A}/mat_grimorio_culto.webp`, stars: 4 },
  grimorio_luz_solar: { name: 'Grimorio de la Luz Solar', icon: `${A}/mat_grimorio_luz_solar.webp`, stars: 4 },
  grimorio_luna_oscura: { name: 'Grimorio de la Luna Oscura', icon: `${A}/mat_grimorio_luna_oscura.webp`, stars: 4 },
  grimorio_piedad: { name: 'Grimorio de la Piedad', icon: `${A}/mat_grimorio_piedad.webp`, stars: 4 },
  grimorio_tres_sables: { name: 'Grimorio de los Tres Sables', icon: `${A}/mat_grimorio_tres_sables.webp`, stars: 4 },
  sello_caldo_dragon: { name: 'Sello Caldo de Dragón', icon: `${A}/mat_sello_caldo_dragon.webp`, stars: 5 },
  emblema_mercado_negro: { name: 'Insignia Mercado Negro', icon: `${A}/mat_emblema_mercado_negro.webp`, stars: 4 },
};

const AWAKEN_KITS: Record<string, [string, string, string]> = {
  arlem_diaz: ['pergamino_arcano', 'grimorio_culto', 'sello_caldo_dragon'],
  kairon: ['pergamino_oscuro', 'grimorio_luz_solar', 'sello_caldo_dragon'],
  edacorn: ['pergamino_oscuro', 'grimorio_piedad', 'sello_caldo_dragon'],
  roxanne: ['pergamino_oscuro', 'grimorio_luna_oscura', 'sello_caldo_dragon'],
  el_baron: ['pergamino_oscuro', 'grimorio_tres_sables', 'emblema_mercado_negro'],
  prometeo: ['pergamino_oscuro', 'grimorio_piedad', 'sello_caldo_dragon'],
  ragnavaldr: ['pergamino_oscuro', 'grimorio_piedad', 'sello_caldo_dragon'],
  smurph_draco: ['pergamino_oscuro', 'grimorio_culto', 'sello_caldo_dragon'],
  midas_nina: ['pergamino_divino', 'grimorio_luz_solar', 'sello_caldo_dragon'],
  stariax: ['pergamino_oscuro', 'grimorio_luna_oscura', 'emblema_mercado_negro'],
  perseo: ['pergamino_oscuro', 'grimorio_piedad', 'sello_caldo_dragon'],
  mongraal: ['pergamino_oscuro', 'grimorio_piedad', 'emblema_mercado_negro'],
  lymeir: ['pergamino_arcano', 'grimorio_luz_solar', 'sello_caldo_dragon'],
};

const ATTR_PERGAMINO: Record<string, string> = {
  Natural: 'pergamino_natural',
  Arcano: 'pergamino_arcano',
  Sagrado: 'pergamino_divino',
  Profano: 'pergamino_oscuro',
};

const AWAKEN_QTY = [5, 1, 10];
const AWAKEN_GOLD = 50000;
const AWAKEN_GEMS = 10;

const equipCategoryOf = (type: string): EquipmentCategory => {
  if (type === 'helmet') return 'helmet';
  if (type === 'armor') return 'armor';
  if (type === 'weapon') return 'weapon';
  if (type === 'ring') return 'ring';
  return 'accessory';
};

const rarityDotColor = (rarity?: string) =>
  rarity === 'UR' ? '#f97316' : rarity === 'SSR' ? '#c084fc' : rarity === 'SR' ? '#6ee7ff' : '#fbbf24';

const EQUIP_CATEGORIES: { id: EquipmentCategory; label: string; Icon: typeof Sword }[] = [
  { id: 'helmet', label: 'Cascos', Icon: Crown },
  { id: 'armor', label: 'Armaduras', Icon: Shirt },
  { id: 'weapon', label: 'Armas', Icon: Sword },
  { id: 'ring', label: 'Anillos', Icon: Gem },
  { id: 'accessory', label: 'Abalorios', Icon: Sparkles },
];

const renderSkinMaterialFallbackIcon = (matId: string, dimmed: boolean) => {
  const cls = `w-5 h-5 ${dimmed ? 'text-[#9c7246]/55' : 'text-[#fde68a]'}`;
  if (matId === 'mat_libro_sagrado') return <BookOpen className={cls} />;
  if (matId === 'mat_arapos') return <Shirt className={cls} />;
  if (matId === 'mat_polvo_hadas') return <Sparkles className={cls} />;
  if (matId === 'mat_paquetes_sospechosos') return <Package className={cls} />;
  if (matId === 'mat_colmillos' || matId === 'mat_fragmentos_oseos') return <Bone className={cls} />;
  if (matId === 'mat_talisman_orco') return <Shield className={cls} />;
  return <Gem className={cls} />;
};

const fmt = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

const useResponsiveGameScale = () => {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scaleFit = Math.min(vw / 407, vh / 792);
      setScale(scaleFit);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return scale;
};

const starCountFor = (rarity?: string) => (rarity === 'SSR' || rarity === 'UR' ? 5 : rarity === 'SR' ? 4 : 3);

/** Cinta/separador cartoony de madera para cada sección del libro (reemplaza las cintas raster). */
const BookRibbon: React.FC<{ title: string }> = ({ title }) => (
  <div className="relative flex items-center justify-center shrink-0">
    <div className="h-[1.5px] flex-1 bg-[#9C6B38]/60" />
    <div className="mx-1.5 rounded-[5px] border-2 border-[#2A1407] mat-wood-oak px-3 py-[2px] shadow-[inset_0_1px_0_rgba(255,220,160,0.22),0_2px_0_#160702]">
      <span className="block font-serif text-[8.5px] font-black uppercase tracking-[0.15em] text-[#fde68a] leading-tight">
        {title}
      </span>
    </div>
    <div className="h-[1.5px] flex-1 bg-[#9C6B38]/60" />
  </div>
);

const StatTile: React.FC<{ icon: string; value: string; label: string }> = ({ icon, value, label }) => (
  <div className="relative flex flex-col items-center justify-center rounded-[7px] border-2 border-[#8A4A10] mat-wood-dark shadow-[inset_0_2px_0_rgba(255,220,160,0.14),0_2px_0_#160702] py-[5px] px-0.5">
    <img src={icon} alt="" className="w-[21px] h-[21px] object-contain" />
    <span className="mt-[2px] font-mono tabular-nums text-[10.5px] font-black leading-none text-[#f6c46a] drop-shadow-[0_1px_0_#160702]">
      {value}
    </span>
    <span className="mt-[2px] text-[7px] font-black uppercase leading-none tracking-[0.03em] text-[#f6c46a]/85">
      {label}
    </span>
  </div>
);

interface HeroPageViewProps {
  heroId: string;
  onClose: () => void;
}

export const HeroPageView: React.FC<HeroPageViewProps> = ({ heroId, onClose }) => {
  const scale = useResponsiveGameScale();
  const {
    heroes,
    gold,
    addGold,
    astralShards,
    addAstralShards,
    inventory,
    deductMaterials,
    getMaterialCount,
    useInventoryItem,
    awakenHero,
    upgradeHeroUltimate,
    evolveHeroRarity,
    getOwnedEquipment,
    equipHeroItem,
    unequipHeroItem,
    openForgeEquipmentUpgrade,
    openItemSource,
    equippedSkins,
    getEquippedSkinId,
    isSkinUnlocked,
    unlockHeroSkin,
    equipHeroSkin,
    isHeroPassiveUnlocked,
    setSelectedCombatMissionId,
    setCurrentTab,
    setActiveQuestTome,
    setActiveQuestChapter,
    navigateTo,
  } = useGame();

  const [tab, setTab] = useState<HeroTab>('descripcion');
  const [navOffset, setNavOffset] = useState(0);
  const [navDragPx, setNavDragPx] = useState(0);
  const [isNavDragging, setIsNavDragging] = useState(false);
  const [ultFeedback, setUltFeedback] = useState<string | null>(null);
  const [evoFeedback, setEvoFeedback] = useState<string | null>(null);
  const [brokenUltIcon, setBrokenUltIcon] = useState(false);
  const [skinIndex, setSkinIndex] = useState(0);
  const [brokenMatIcons, setBrokenMatIcons] = useState<Record<string, boolean>>({});
  const [equipTab, setEquipTab] = useState<EquipmentCategory>('weapon');
  const [showInfo, setShowInfo] = useState(false);
  const [showPassiveModal, setShowPassiveModal] = useState(false);
  const pageCanvasRef = useRef<HTMLDivElement | null>(null);
  const navSwipeRef = useRef<{ pointerId: number | null; startX: number; moved: boolean }>({
    pointerId: null,
    startX: 0,
    moved: false,
  });
  const suppressNavClickRef = useRef(false);
  const navWheelLockRef = useRef(0);
  const ultFeedbackTimerRef = useRef<number | null>(null);
  const [assigned, setAssigned] = useState<Record<string, number>>({});
  const assignedRef = useRef<Record<string, number>>({});
  const [matAssigned, setMatAssigned] = useState<Record<string, number>>({});
  const matAssignedRef = useRef<Record<string, number>>({});
  const pressRef = useRef<{
    itemId: string;
    direction: 1 | -1;
    mode: 'xp' | 'mat';
    x: number;
    y: number;
    timer: number | null;
    ticks: number;
    moved: boolean;
    cleanup?: () => void;
  } | null>(null);

  const baseHero = useMemo(() => INITIAL_HEROES.find((h) => h.id === heroId), [heroId]);
  const ownedHero = useMemo(() => heroes.find((h) => h.id === heroId), [heroes, heroId]);
  const resolvedHero = ownedHero ?? baseHero;

  const heroSkins = useMemo(() => getHeroSkins(resolvedHero?.id), [resolvedHero?.id]);
  const hasCustomSkins = heroSkins.length > 0;
  const equippedSkinId = getEquippedSkinId(resolvedHero?.id ?? '');
  const equippedSkinDef = useMemo(
    () => getHeroSkinDefinition(resolvedHero?.id, equippedSkinId),
    [resolvedHero?.id, equippedSkinId]
  );

  useEffect(() => {
    if (heroSkins.length === 0) {
      setSkinIndex(0);
      return;
    }
    const idx = heroSkins.findIndex((s) => s.id === equippedSkinId);
    setSkinIndex(idx >= 0 ? idx : 0);
  }, [heroId, tab, heroSkins, equippedSkinId]);

  const baseRawHeroArt = resolvedHero
    ? HERO_ART[resolvedHero.id] ?? resolvedHero.portrait ?? resolvedHero.backgroundArt ?? '/assets/combat/arlem_idle.webp'
    : '/assets/combat/arlem_idle.webp';
  const rawHeroArt = equippedSkinDef?.art ?? baseRawHeroArt;
  const dynamicHeroArt = useDynamicEquippedWeaponSprite(
    rawHeroArt,
    resolvedHero?.id ?? '',
    resolvedHero
  );
  const heroArt = useCleanTrimmedSprite(dynamicHeroArt);
  const rawHeroEquipArt =
    equippedSkinDef?.equipArt ?? (resolvedHero ? HERO_EQUIP_ART[resolvedHero.id] ?? baseRawHeroArt : baseRawHeroArt);
  const dynamicHeroEquipArt = useDynamicEquippedWeaponSprite(
    rawHeroEquipArt,
    resolvedHero?.id ?? '',
    resolvedHero
  );
  const heroEquipArt = useCleanTrimmedSprite(dynamicHeroEquipArt);
  const rawHeroLevelArt =
    equippedSkinDef?.levelArt ?? (resolvedHero ? HERO_LEVEL_ART[resolvedHero.id] ?? baseRawHeroArt : baseRawHeroArt);
  const heroLevelArt = useCleanTrimmedSprite(rawHeroLevelArt);
  const rawHeroAwakenArt =
    equippedSkinDef?.awakenArt ?? (resolvedHero ? HERO_AWAKEN_ART[resolvedHero.id] ?? baseRawHeroArt : baseRawHeroArt);
  const heroAwakenArt = useCleanTrimmedSprite(rawHeroAwakenArt);
  const rawHeroUltimateArt =
    equippedSkinDef && equippedSkinDef.id !== 'clasico'
      ? equippedSkinDef.awakenArt ?? equippedSkinDef.art ?? rawHeroAwakenArt
      : resolvedHero
      ? HERO_ULTIMATE_ART[resolvedHero.id] ?? rawHeroAwakenArt
      : rawHeroAwakenArt;
  const heroUltimateArt = useCleanTrimmedSprite(rawHeroUltimateArt);

  const selectedSkin: HeroSkinDefinition | null = heroSkins[skinIndex] ?? heroSkins[0] ?? null;
  const selectedSkinPreview = useCleanTrimmedSprite(selectedSkin?.art ?? rawHeroArt);

  useEffect(() => {
    setUltFeedback(null);
    setBrokenUltIcon(false);
    return () => {
      if (ultFeedbackTimerRef.current !== null) {
        window.clearTimeout(ultFeedbackTimerRef.current);
      }
    };
  }, [heroId]);

  const heroUltimateEntry = useMemo(() => {
    if (!resolvedHero) return null;
    const entries = getHeroSkillsForModal({
      id: resolvedHero.id,
      name: resolvedHero.name,
      portrait: resolvedHero.portrait,
      skills: resolvedHero.skills,
    });
    return entries.find((e) => e.isUltimate) ?? null;
  }, [resolvedHero]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showPassiveModal) return;
      if (showInfo) {
        sound.playSFX('click');
        setShowInfo(false);
        return;
      }
      sound.playSFX('click');
      onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPassiveModal, showInfo, onClose]);

  if (!baseHero || !resolvedHero) return null;

  const hero = resolvedHero;
  const stats = hero.stats;
  const stars = Math.min(5, Math.max(1, hero.stars ?? 1));
  const isArlem = hero.id === 'arlem_diaz';
  const level = hero.level ?? 1;
  const maxLevel = 60;

  const skinMatHas = (m: { icon: string; name: string }) => getMaterialCount(m.icon, m.name);
  const canCraftSkin = (skin: HeroSkinDefinition) =>
    !isSkinUnlocked(hero.id, skin.id) && skin.materials.every((m) => skinMatHas(m) >= m.count);

  const craftSkin = () => {
    if (!selectedSkin || isSkinUnlocked(hero.id, selectedSkin.id)) return;
    const requirements = selectedSkin.materials.map((m) => ({ icon: m.icon, name: m.name, count: m.count }));
    if (!deductMaterials(requirements)) {
      sound.playSFX('hurt');
      return;
    }
    unlockHeroSkin(hero.id, selectedSkin.id);
    equipHeroSkin(hero.id, selectedSkin.id);
    sound.playSFX('upgrade');
  };

  const handleEquipSkin = (skinId: string) => {
    if (!isSkinUnlocked(hero.id, skinId)) {
      sound.playSFX('hurt');
      return;
    }
    equipHeroSkin(hero.id, skinId);
    sound.playSFX('click');
  };

  const hp = Math.round(stats.hp);
  const atk = Math.round(stats.attack * 10) / 10;
  const def = Math.round(stats.defense * 10) / 10;
  const energy = Math.round(stats.speed);
  const luck = Math.round(stats.critRate * 1000) / 10;

  const statCards = [
    { label: 'Vida', value: fmt(hp), icon: `${A}/stat_vida.webp` },
    { label: 'Ataque', value: fmt(atk), icon: `${A}/stat_ataque.webp` },
    { label: 'Defensa', value: fmt(def), icon: `${A}/stat_defensa.webp` },
    { label: 'Energía', value: fmt(energy), icon: `${A}/stat_energia.webp` },
    { label: 'Suerte', value: fmt(luck), icon: `${A}/stat_suerte.webp` },
  ];

  const ultimateLevel = Math.min(MAX_ULTIMATE_LEVEL, Math.max(1, hero.ultimateLevel ?? 1));
  const heroDupes = Math.max(0, hero.dupes ?? 0);
  const ultGoldCost = ultimateLevel * 25000;
  const ultCrystalCost = ultimateLevel * 5;
  const isUltMax = ultimateLevel >= MAX_ULTIMATE_LEVEL;
  const canUpgradeUltGold = !isUltMax && heroDupes >= 1 && gold >= ultGoldCost;
  const canUpgradeUltCrystals = !isUltMax && heroDupes >= 1 && astralShards >= ultCrystalCost;

  const stepNavOffset = (delta: -1 | 1) => {
    setNavOffset((prev) => {
      const next = Math.min(MAX_NAV_OFFSET, Math.max(0, prev + delta));
      if (next !== prev) sound.playSFX('click');
      return next;
    });
  };

  const handleNavPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    navSwipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
    };
  };

  const handleNavPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const swipe = navSwipeRef.current;
    if (swipe.pointerId !== e.pointerId) return;
    const dx = e.clientX - swipe.startX;
    if (!swipe.moved && Math.abs(dx) > 8) {
      swipe.moved = true;
      setIsNavDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture not supported
      }
    }
    if (swipe.moved) {
      const atStart = navOffset === 0 && dx > 0;
      const atEnd = navOffset === MAX_NAV_OFFSET && dx < 0;
      const damped = atStart || atEnd ? dx * 0.24 : Math.max(-78, Math.min(78, dx));
      setNavDragPx(damped);
    }
  };

  const finishNavSwipe = (e: React.PointerEvent<HTMLDivElement>) => {
    const swipe = navSwipeRef.current;
    if (swipe.pointerId !== e.pointerId) return;
    const dx = e.clientX - swipe.startX;
    const didMove = swipe.moved;
    navSwipeRef.current = { pointerId: null, startX: 0, moved: false };
    setIsNavDragging(false);
    setNavDragPx(0);

    if (didMove) {
      suppressNavClickRef.current = true;
      window.setTimeout(() => {
        suppressNavClickRef.current = false;
      }, 90);
      if (dx <= -20 && navOffset < MAX_NAV_OFFSET) {
        stepNavOffset(1);
      } else if (dx >= 20 && navOffset > 0) {
        stepNavOffset(-1);
      }
    }
  };

  const handleNavWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (now - navWheelLockRef.current < 180) return;
    const axis = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(axis) < 8) return;
    navWheelLockRef.current = now;
    if (axis > 0 && navOffset < MAX_NAV_OFFSET) stepNavOffset(1);
    else if (axis < 0 && navOffset > 0) stepNavOffset(-1);
  };

  const goTab = (next: HeroTab) => {
    if (suppressNavClickRef.current) return;
    sound.playSFX('click');
    setTab(next);
    const idx = PAGES.findIndex((p) => p.id === next);
    if (idx >= 0) {
      setNavOffset((prev) => {
        if (idx < prev) return idx;
        if (idx >= prev + VISIBLE_NAV_TABS) return Math.min(MAX_NAV_OFFSET, idx - VISIBLE_NAV_TABS + 1);
        return prev;
      });
    }
  };

  const handleUpgradeUltimate = (payment: 'gold' | 'crystals') => {
    const ok = upgradeHeroUltimate(hero.id, payment);
    if (!ok) return;
    const nextLv = Math.min(MAX_ULTIMATE_LEVEL, ultimateLevel + 1);
    setUltFeedback(`¡Definitiva mejorada a Nv. ${nextLv}/${MAX_ULTIMATE_LEVEL}!`);
    if (ultFeedbackTimerRef.current !== null) {
      window.clearTimeout(ultFeedbackTimerRef.current);
    }
    ultFeedbackTimerRef.current = window.setTimeout(() => {
      setUltFeedback(null);
    }, 2400);
  };

  const xpPotions = inventory.filter((i) => (i.effect?.xpAmount ?? 0) > 0);
  const potionsRef = useRef(xpPotions);
  potionsRef.current = xpPotions;

  const awakenKit: string[] =
    AWAKEN_KITS[hero.id] ?? [
      ATTR_PERGAMINO[hero.attribute] ?? 'pergamino_natural',
      'grimorio_culto',
      'sello_caldo_dragon',
    ];
  const awakenRequirements = awakenKit.map((id, i) => {
    const material = AWAKEN_MATERIALS[id] ?? AWAKEN_MATERIALS.pergamino_natural;
    return {
      ...material,
      id,
      need: AWAKEN_QTY[i] ?? 1,
      owned: inventory.find((it) => it.id === id)?.count ?? 0,
    };
  });
  const awakenReqRef = useRef(awakenRequirements);
  awakenReqRef.current = awakenRequirements;

  const matAssignedTotal = awakenRequirements.reduce((sum, r) => sum + (matAssigned[r.id] ?? 0), 0);
  const matNeedTotal = awakenRequirements.reduce((sum, r) => sum + r.need, 0);
  const allMaterialsAssigned = awakenRequirements.every((r) => (matAssigned[r.id] ?? 0) >= r.need);
  const canAwaken = allMaterialsAssigned && stars < 5 && gold >= AWAKEN_GOLD;
  const canAwakenWithGems = allMaterialsAssigned && stars < 5 && astralShards >= AWAKEN_GEMS;

  const applyAwakening = () => {
    const pending = awakenRequirements.map((r) => ({ id: r.id, count: matAssigned[r.id] ?? 0 }));
    if (pending.some((p, i) => p.count < awakenRequirements[i].need)) {
      sound.playSFX('hurt');
      return;
    }
    if (!awakenHero(hero.id, pending, AWAKEN_GOLD)) return;
    matAssignedRef.current = {};
    setMatAssigned({});
  };

  const applyAwakeningWithGems = () => {
    const pending = awakenRequirements.map((r) => ({ id: r.id, count: matAssigned[r.id] ?? 0 }));
    if (
      pending.some((p, i) => p.count < awakenRequirements[i].need) ||
      stars >= 5 ||
      astralShards < AWAKEN_GEMS
    ) {
      sound.playSFX('hurt');
      return;
    }
    if (!awakenHero(hero.id, pending, 0)) return;
    addAstralShards(-AWAKEN_GEMS);
    matAssignedRef.current = {};
    setMatAssigned({});
  };

  const writeAssigned = (next: Record<string, number>) => {
    assignedRef.current = next;
    setAssigned(next);
  };

  const stepAssign = (itemId: string, direction: 1 | -1, mode: 'xp' | 'mat' = 'xp'): boolean => {
    if (mode === 'mat') {
      const requirement = awakenReqRef.current.find((r) => r.id === itemId);
      if (!requirement) return false;
      const current = matAssignedRef.current;
      const qty = current[itemId] ?? 0;
      if (direction === 1) {
        if (qty >= requirement.need || qty >= requirement.owned) return false;
        const next = { ...current, [itemId]: qty + 1 };
        matAssignedRef.current = next;
        setMatAssigned(next);
        return true;
      }
      if (qty <= 0) return false;
      const next = { ...current, [itemId]: qty - 1 };
      matAssignedRef.current = next;
      setMatAssigned(next);
      return true;
    }

    const list = potionsRef.current;
    const startIdx = list.findIndex((p) => p.id === itemId);
    if (startIdx < 0) return false;

    const current = assignedRef.current;
    for (let i = startIdx; i >= 0; i -= 1) {
      const potion = list[i];
      const qty = current[potion.id] ?? 0;
      const canChange = direction === 1 ? potion.count - qty > 0 : qty > 0;
      if (canChange) {
        writeAssigned({ ...current, [potion.id]: qty + direction });
        return true;
      }
    }
    return false;
  };

  const stopPress = () => {
    const press = pressRef.current;
    if (press) {
      if (press.timer !== null) window.clearTimeout(press.timer);
      if (press.cleanup) press.cleanup();
    }
    pressRef.current = null;
  };

  const pressTick = (press: {
    itemId: string;
    direction: 1 | -1;
    mode: 'xp' | 'mat';
    timer: number | null;
    ticks: number;
    moved: boolean;
  }) => {
    if (pressRef.current !== press) return;
    press.timer = null;
    if (press.itemId && stepAssign(press.itemId, press.direction, press.mode)) {
      sound.playSFX('click');
      press.ticks += 1;
    }
    press.timer = window.setTimeout(() => pressTick(press), Math.max(45, 150 - press.ticks * 9));
  };

  const beginPress = (
    e: React.PointerEvent,
    itemId: string,
    direction: 1 | -1,
    mode: 'xp' | 'mat' = 'xp'
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stopPress();
    const press: NonNullable<typeof pressRef.current> = {
      itemId,
      direction,
      mode,
      x: e.clientX,
      y: e.clientY,
      timer: null,
      ticks: 0,
      moved: false,
    };

    const handleWindowMove = (ev: PointerEvent) => {
      if (pressRef.current !== press) return;
      if (Math.abs(ev.clientX - press.x) > 8 || Math.abs(ev.clientY - press.y) > 8) {
        press.moved = true;
      }
      const target = document
        .elementFromPoint(ev.clientX, ev.clientY)
        ?.closest('[data-press-item]') as HTMLElement | null;
      if (
        target &&
        target.dataset.pressMode === press.mode &&
        target.dataset.pressDir === String(press.direction)
      ) {
        const nextId = target.dataset.pressItem || '';
        if (nextId && nextId !== press.itemId) {
          press.itemId = nextId;
          // If already rapid-adding (or moved directly onto another bottle), apply immediately without stutter
          if (press.ticks > 0) {
            if (stepAssign(press.itemId, press.direction, press.mode)) {
              sound.playSFX('click');
              press.ticks += 1;
            }
          }
        }
      } else {
        // Paused briefly while pointer is in the gap between slots; resumes seamlessly on next slot
        press.itemId = '';
      }
    };

    const handleWindowEnd = (ev: PointerEvent) => {
      if (pressRef.current !== press) return;
      const isQuickTap = !press.moved && press.ticks === 0;
      const finalId = press.itemId;
      stopPress();
      if (isQuickTap && ev.type === 'pointerup' && finalId) {
        if (stepAssign(finalId, press.direction, press.mode)) sound.playSFX('click');
      }
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowEnd);
    window.addEventListener('pointercancel', handleWindowEnd);
    press.cleanup = () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowEnd);
      window.removeEventListener('pointercancel', handleWindowEnd);
    };

    pressRef.current = press;
    press.timer = window.setTimeout(() => pressTick(press), 260);
  };

  const movePress = () => {
    // Handled globally via window pointermove while press is active
  };

  const endPress = () => {
    // Handled globally via window pointerup/pointercancel while press is active
  };

  useEffect(() => {
    const cancel = () => stopPress();
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, []);

  const goldCostForXp = (xp: number) => Math.round(xp / 5);
  const gemCostForXp = (xp: number) => (xp > 0 ? Math.max(1, Math.ceil(goldCostForXp(xp) / 200)) : 0);

  const applyAssignedPotions = () => {
    const pending = Object.entries(assigned).filter(([, qty]) => qty > 0);
    if (pending.length === 0) {
      sound.playSFX('click');
      return;
    }
    const totalXp = pending.reduce((sum, [itemId, qty]) => {
      const potion = inventory.find((i) => i.id === itemId);
      return sum + (potion?.effect?.xpAmount ?? 0) * qty;
    }, 0);
    const cost = goldCostForXp(totalXp);
    if (gold < cost) {
      sound.playSFX('hurt');
      return;
    }
    addGold(-cost);
    stopPress();
    pending.forEach(([itemId, qty]) => {
      for (let i = 0; i < qty; i += 1) useInventoryItem(itemId, hero.id);
    });
    writeAssigned({});
  };

  const applyAssignedPotionsWithGems = () => {
    const pending = Object.entries(assigned).filter(([, qty]) => qty > 0);
    if (pending.length === 0) {
      sound.playSFX('click');
      return;
    }
    const totalXp = pending.reduce((sum, [itemId, qty]) => {
      const potion = inventory.find((i) => i.id === itemId);
      return sum + (potion?.effect?.xpAmount ?? 0) * qty;
    }, 0);
    const gemCost = gemCostForXp(totalXp);
    if (astralShards < gemCost) {
      sound.playSFX('hurt');
      return;
    }
    addAstralShards(-gemCost);
    stopPress();
    pending.forEach(([itemId, qty]) => {
      for (let i = 0; i < qty; i += 1) useInventoryItem(itemId, hero.id);
    });
    writeAssigned({});
  };

  const passive = getHeroPassive(hero);
  const passiveIconSrc = isArlem
    ? `${A}/pasiva_arlem.webp`
    : hero.id === 'mongraal'
    ? MONGRAAL_PORTRAIT_URL
    : `/assets/portraits/${hero.id}_icono.webp`;

  /* ======================= 1. DESCRIPCIÓN (distribución exacta original) ======================= */
  const renderDescripcion = () => (
    <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-1.5">
      <BookRibbon title="Personaje" />

      {/* PERSONAJE: contenedor horizontal unificado con datos a la izquierda y sprite integrado a la derecha */}
      <div className="relative h-[216px] shrink-0">
        {/* Fondo y borde del contenedor horizontal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[10px] bottom-0 z-0 rounded-[10px] border-2 border-[#8A4A10] bg-[linear-gradient(180deg,#F2CA85_0%,#E6AD57_58%,#D78E34_100%)] p-[3px] shadow-[inset_0_1px_0_rgba(255,244,216,0.6),0_2px_0_#5C2C0C]"
        >
          <div className="h-full w-full rounded-[6px] border border-[#B86F22]/45" />
        </div>

        {/* Botón de información en la esquina superior derecha de la ficha */}
        <button
          type="button"
          onClick={() => {
            sound.playSFX('click');
            setShowInfo(true);
          }}
          title="Ver ficha completa"
          aria-label="Ver ficha completa"
          className="absolute right-[8px] top-[16px] z-30 w-4 h-4 rounded border border-[#2A1407] mat-wood-dark flex items-center justify-center text-[#f5d08a] cursor-pointer hover:brightness-110 active:scale-95 transition-transform"
        >
          <Info className="w-2.5 h-2.5" />
        </button>

        {/* Columna izquierda: rareza, nombre, despertar, atributo y raza */}
        <div className="relative z-20 flex h-full w-[56%] flex-col justify-center gap-2 pb-1.5 pl-2.5 pr-1 pt-[15px]">
          <div className="flex items-start gap-1.5">
            <img
              src={RARITY_BADGE[hero.rarity] ?? RARITY_BADGE.SR}
              alt={hero.rarity}
              className="w-[46px] h-auto object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)] shrink-0"
            />
            <div className="leading-tight pt-0.5">
              <p className="font-serif text-[10px] font-black text-[#7c3810] drop-shadow-[0_1px_0_rgba(255,240,205,0.6)] whitespace-nowrap">
                [{hero.alliance ?? 'Caldo de Dragón'}]
              </p>
              <p className="font-serif text-[18px] font-black leading-none text-[#5f2405] drop-shadow-[0_1px_0_rgba(255,242,210,0.85)] whitespace-nowrap">
                {hero.name}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 pl-0.5">
            <div>
              <p className="font-serif text-[13.5px] font-black leading-tight text-[#3b1904]">Despertar:</p>
              <div className="mt-[2px] flex items-center gap-[2px]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <img
                    key={i}
                    src={i < stars ? '/assets/ui/estrella_llena.webp' : '/assets/ui/estrella_hueca.webp'}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-[20px] h-[20px] object-contain drop-shadow-[0_1px_1px_rgba(20,7,2,0.45)]"
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="font-serif text-[13.5px] font-black leading-tight text-[#3b1904]">Atributo:</p>
              <div className="mt-[2px] flex items-center gap-[5px]">
                <img
                  src={ATTRIBUTE_ORB[hero.attribute] ?? ATTRIBUTE_ORB.Natural}
                  alt=""
                  className="w-[23px] h-[23px] object-contain"
                />
                <span className="text-[14px] font-black leading-tight text-[#2b1103]">{hero.attribute}</span>
              </div>
            </div>

            <div>
              <p className="font-serif text-[13.5px] font-black leading-tight text-[#3b1904]">Raza:</p>
              <div className="mt-[2px] flex items-center gap-[5px]">
                <img
                  src={(HERO_RACE[hero.id] ?? DEFAULT_RACE).icon}
                  alt=""
                  className="w-[23px] h-[23px] object-contain"
                />
                <span className="text-[14px] font-black leading-tight text-[#2b1103]">{passive.race}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Derecha: sprite encajado en el contenedor horizontal, al ras del borde inferior y con la cabeza saliendo arriba */}
        <div className="pointer-events-none absolute right-[2px] top-[-4px] bottom-[2px] w-[46%] z-10 overflow-hidden rounded-br-[8px] pt-[4px]">
          <BlinkingHeroSprite
            rawSrc={rawHeroArt}
            displaySrc={heroArt}
            hero={resolvedHero}
            alt={hero.name}
            className="h-full w-full object-cover object-top drop-shadow-[0_2px_5px_rgba(42,16,4,0.3)] animate-hero-idle-stand"
          />
        </div>

        {/* Borde inferior en primer plano para cerrar limpiamente el recorte del sprite */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] z-20 rounded-b-[10px] border-x-2 border-b-2 border-[#8A4A10]"
        />
      </div>

      {/* ESTADÍSTICAS */}
      <BookRibbon title="Estadísticas" />
      <div className="grid grid-cols-5 gap-1.5 shrink-0">
        {statCards.map((s) => (
          <StatTile key={s.label} {...s} />
        ))}
      </div>

      {/* HABILIDAD PASIVA */}
      <BookRibbon title="Habilidad pasiva" />
      {(() => {
        const isPassiveUnlocked = isHeroPassiveUnlocked(hero.id);
        const isPerseoHero = hero.id === 'perseo';
        const openPerseoCatalog = () => {
          sound.playSFX('click');
          setShowPassiveModal(false);
          onClose();
          navigateTo('quest');
          setActiveQuestTome(PERSEO_QUEST_TOME_ID);
          setActiveQuestChapter(1);
        };
        const startPassiveTrial = () => {
          if (isPerseoHero) {
            openPerseoCatalog();
            return;
          }
          sound.playSFX('click');
          setShowPassiveModal(false);
          setSelectedCombatMissionId(`passive_trial:${hero.id}:${level}`);
          onClose();
          setCurrentTab('combat');
        };
        return (
          <div className="w-full rounded-[8px] border border-[#8A5A2B]/60 mat-parchment-inset px-2.5 py-2 shrink-0 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (isPerseoHero) {
                  openPerseoCatalog();
                  return;
                }
                sound.playSFX('click');
                setShowPassiveModal(true);
              }}
              aria-label={isPerseoHero ? 'Abrir catálogo de misiones de Perseo' : `Ver habilidad exclusiva de ${hero.name}`}
              className="group w-full flex items-center gap-2.5 text-left cursor-pointer hover:brightness-[1.03] active:scale-[0.99] transition-all"
            >
              <div className="relative w-[46px] h-[46px] rounded-[7px] border-2 border-[#2A1407] mat-iron p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={passiveIconSrc}
                  alt="Habilidad pasiva"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-contain rounded-[3px] group-hover:scale-105 transition-transform ${
                    isPassiveUnlocked ? '' : 'opacity-45 grayscale-[45%]'
                  }`}
                />
                {!isPassiveUnlocked && (
                  <div className="absolute inset-0 bg-[#140803]/45 flex items-center justify-center">
                    <div className="w-6 h-6 rounded-full bg-[#2a1205]/95 border border-[#f5c542] flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                      <Lock className="w-3.5 h-3.5 text-[#fde68a]" strokeWidth={2.6} />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[10px] font-black text-[#8a1c0b] truncate">
                    {passive.name}
                  </span>
                  {!isPassiveUnlocked ? (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded bg-[#3b1507] border border-[#b45309]/70 text-[8px] font-black text-[#fde68a] uppercase tracking-wide shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Bloqueada
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-[1px] rounded bg-[#14532d] border border-[#4ade80]/60 text-[8px] font-black text-[#bbf7d0] uppercase tracking-wide shrink-0">
                      Activa
                    </span>
                  )}
                </div>
                <p className="text-[9.5px] font-bold leading-[1.2] text-[#40200a] line-clamp-2">
                  {passive.shortSummary}
                </p>
              </div>
            </button>
            {isPerseoHero ? (
              <button
                type="button"
                onClick={openPerseoCatalog}
                className="w-full py-1.5 px-2.5 rounded-[6px] bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0c4a6e] border border-[#7dd3fc]/85 text-[#f0f9ff] text-[10px] font-black tracking-wide shadow-[0_2px_0_#061524] hover:brightness-110 active:translate-y-[1px] transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Sword className="w-3.5 h-3.5 text-[#bae6fd]" />
                <span>Catálogo de Misiones de Perseo</span>
              </button>
            ) : !isPassiveUnlocked ? (
              <button
                type="button"
                onClick={startPassiveTrial}
                className="w-full py-1.5 px-2.5 rounded-[6px] bg-gradient-to-b from-[#d97706] via-[#b45309] to-[#7c2d12] border border-[#fde68a]/80 text-[#fffbeb] text-[10px] font-black tracking-wide shadow-[0_2px_0_#2a1105] hover:brightness-110 active:translate-y-[1px] transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Sword className="w-3.5 h-3.5 text-[#fde68a]" />
                <span>Desbloquear Pasiva · Misión Solo (Nv. {level})</span>
              </button>
            ) : null}
          </div>
        );
      })()}

      {/* RANGO & ASCENSIÓN DE RAREZA (R → SR → SSR, máx. SSR) */}
      {(() => {
        const nextRarity: 'SR' | 'SSR' | null =
          hero.rarity === 'R' ? 'SR' : hero.rarity === 'SR' ? 'SSR' : null;
        const ultLv = Math.max(1, hero.ultimateLevel ?? 1);
        const canEvolve = Boolean(
          nextRarity && level >= maxLevel && stars >= 5 && ultLv >= 6
        );
        return (
          <div className="flex items-center justify-between gap-2 px-1 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={RARITY_BADGE[hero.rarity] ?? RARITY_BADGE.SR}
                alt={hero.rarity}
                className="w-[46px] h-auto object-contain shrink-0"
              />
              <div className="leading-tight min-w-0">
                <p className="text-[10px] font-black text-[#5b3a1c]">
                  {hero.rarity === 'UR'
                    ? 'Ultra Raro'
                    : hero.rarity === 'SSR'
                      ? 'Súper Raro (SSR)'
                      : hero.rarity === 'SR'
                        ? 'Super Raro (SR)'
                        : 'Raro (R)'}
                </p>
                <p className="text-[10.5px] font-black text-[#3b1c06]">Máximo Nivel:{maxLevel}</p>
                {nextRarity && (
                  <p className="text-[8px] font-bold text-[#7c3f14] leading-tight mt-0.5">
                    → {nextRarity}: Nv.{level}/{maxLevel} · ★{stars}/5 · Ult.{ultLv}/6
                  </p>
                )}
              </div>
            </div>
            {canEvolve && nextRarity ? (
              <button
                type="button"
                onClick={() => {
                  const res = evolveHeroRarity(hero.id);
                  if (res.ok && res.nextRarity) {
                    setEvoFeedback(
                      res.unlockedSkinName
                        ? `¡${hero.name} ascendió a ${res.nextRarity}! Reiniciado a Nv.1 con mayores stats base · Skin desbloqueada: ${res.unlockedSkinName}`
                        : `¡${hero.name} ascendió a ${res.nextRarity}! Reiniciado a Nv.1 con mayores stats base.`
                    );
                    window.setTimeout(() => setEvoFeedback(null), 4200);
                  }
                }}
                className="mat-emerald px-3 py-2 rounded-[6px] border-2 border-[#103824] text-[9.5px] font-black uppercase tracking-wide text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.35),0_3px_0_#0A2416] cursor-pointer active:translate-y-0.5 transition-transform shrink-0 animate-pulse"
              >
                Ascender a {nextRarity}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goTab('nivel')}
                className="mat-brass px-4 py-2 rounded-[6px] border-2 border-[#2A1407] text-[10.5px] font-black uppercase tracking-wide text-[#2B1204] shadow-[inset_0_2px_0_rgba(255,250,220,0.45),0_3px_0_#160702] cursor-pointer active:translate-y-0.5 transition-transform shrink-0"
              >
                Mejorar
              </button>
            )}
          </div>
        );
      })()}

      {/* Banner de celebración de Ascensión de Rareza */}
      {evoFeedback && (
        <div
          role="status"
          className="rounded-[8px] border-2 border-[#103824] mat-emerald bg-[#1D8A5A] px-2.5 py-1.5 text-center text-[9.5px] font-serif font-black text-white shadow-[0_2px_6px_rgba(0,0,0,0.4)] animate-fade-in shrink-0"
        >
          {evoFeedback}
        </div>
      )}

      {/* INFORMACIÓN */}
      <div className="flex flex-col gap-1.5 w-full shrink-0">
        <BookRibbon title="Información" />
        <div className="w-full rounded-[8px] border border-[#8A5A2B]/65 mat-parchment-inset px-3 py-2 shadow-[inset_0_1px_2px_rgba(42,20,7,0.12)]">
          <p className="w-full text-[11.5px] sm:text-[12px] font-bold leading-[1.38] tracking-[0.01em] text-[#240F04]">
            {hero.bio}
          </p>
        </div>
      </div>
    </div>
  );

  /* ======================= 2. EQUIPO (distribución exacta original) ======================= */
  const renderEquipo = () => {
    const legacyRing = hero.equipped?.accessory?.type === 'ring' ? hero.equipped.accessory : undefined;
    const slotDefs = [
      { key: 'helmet' as const, label: 'Casco', item: hero.equipped?.helmet, side: 'left' as const },
      { key: 'armor' as const, label: 'Armadura', item: hero.equipped?.armor, side: 'left' as const },
      { key: 'weapon' as const, label: 'Arma', item: hero.equipped?.weapon, side: 'left' as const },
      { key: 'ring' as const, label: 'Anillo', item: hero.equipped?.ring ?? legacyRing, side: 'right' as const },
      {
        key: 'accessory' as const,
        label: 'Abalorio',
        item: legacyRing ? undefined : hero.equipped?.accessory,
        side: 'right' as const,
      },
    ];

    const equippedElsewhere = new Set<string>();
    heroes.forEach((h) => {
      if (h.id === hero.id) return;
      Object.values(h.equipped ?? {}).forEach((it) => {
        if (it?.id) equippedElsewhere.add(it.id);
      });
    });
    const equippedHere = new Set(
      Object.values(hero.equipped ?? {})
        .map((it) => it?.id)
        .filter((id): id is string => Boolean(id))
    );

    const ownedGear = getOwnedEquipment();
    const visible = ownedGear.filter(
      (it) => !equippedElsewhere.has(it.id) && !equippedHere.has(it.id) && equipCategoryOf(it.type) === equipTab
    );

    const bonus = { hp: 0, attack: 0, defense: 0, speed: 0, critRate: 0 };
    Object.values(hero.equipped ?? {}).forEach((it) => {
      if (!it) return;
      bonus.hp += it.stats.hp ?? 0;
      bonus.attack += it.stats.attack ?? 0;
      bonus.defense += it.stats.defense ?? 0;
      bonus.speed += it.stats.speed ?? 0;
      bonus.critRate += it.stats.critRate ?? 0;
    });

    const bonusTiles = [
      { label: 'Vida', value: fmt(Math.round(bonus.hp)), icon: `${A}/stat_vida.webp` },
      { label: 'Ataque', value: fmt(Math.round(bonus.attack)), icon: `${A}/stat_ataque.webp` },
      { label: 'Defensa', value: fmt(Math.round(bonus.defense)), icon: `${A}/stat_defensa.webp` },
      { label: 'Energía', value: fmt(Math.round(bonus.speed)), icon: `${A}/stat_energia.webp` },
      { label: 'Suerte', value: fmt(Math.round(bonus.critRate * 1000) / 10), icon: `${A}/stat_suerte.webp` },
    ];

    const categoryCount = (id: EquipmentCategory) =>
      ownedGear.filter(
        (it) => !equippedElsewhere.has(it.id) && !equippedHere.has(it.id) && equipCategoryOf(it.type) === id
      ).length;

    const leftSlots = slotDefs.filter((s) => s.side === 'left');
    const rightSlots = slotDefs.filter((s) => s.side === 'right');

    const renderSlotBtn = (slot: (typeof slotDefs)[number]) => {
      const item = slot.item;
      return (
        <button
          key={slot.key}
          type="button"
          title={
            item
              ? `${slot.label}: ${item.name} (Nv ${item.level}) · toca para quitar`
              : `${slot.label} vacío`
          }
          onClick={() => {
            if (item) unequipHeroItem(hero.id, slot.key);
            else sound.playSFX('click');
          }}
          className={`relative w-[52px] h-[52px] flex items-center justify-center overflow-hidden rounded-[7px] transition-transform ${
            item
              ? 'border-2 border-[#E5A93B] mat-wood-dark shadow-[0_2px_0_#160702] cursor-pointer active:scale-95'
              : 'border border-[#8A5A2B]/60 mat-parchment-inset shadow-[inset_0_2px_5px_rgba(64,32,8,0.22)] cursor-default'
          }`}
        >
          {item ? (
            <>
              <img src={item.icon} alt={item.name} className="h-[70%] w-[70%] object-contain" />
              <span className="absolute left-0.5 top-0.5 rounded-[2px] bg-[#160a04]/90 px-[3px] text-[7px] font-black text-[#f6c46a]">
                Nv {item.level}
              </span>
            </>
          ) : null}
        </button>
      );
    };

    return (
      <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-1.5">
        <BookRibbon title="Equipamiento" />

        {/* Héroe en el centro flanqueado por 3 ranuras a la izquierda y 2 a la derecha */}
        <div className="relative h-[196px] shrink-0 flex items-center justify-between px-1">
          <div className="flex flex-col gap-2 z-10">{leftSlots.map(renderSlotBtn)}</div>

          <div className="pointer-events-none relative flex-1 h-full overflow-hidden flex items-center justify-center pt-1.5">
            <div className="absolute inset-x-10 bottom-1 h-2.5 rounded-full bg-[#3A1906]/25 blur-[2px] animate-hero-shadow-idle" />
            <BlinkingHeroSprite
              rawSrc={rawHeroEquipArt}
              displaySrc={heroEquipArt}
              hero={resolvedHero}
              alt={hero.name}
              className="h-full w-full object-contain object-bottom drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)] animate-hero-idle-equip"
            />
          </div>

          <div className="flex flex-col justify-center gap-3 z-10">{rightSlots.map(renderSlotBtn)}</div>
        </div>

        {/* BONIFICACIONES TOTALES */}
        <BookRibbon title="Bonificaciones totales" />
        <div className="grid grid-cols-5 gap-1.5 shrink-0">
          {bonusTiles.map((s) => (
            <StatTile key={s.label} icon={s.icon} value={s.value} label={s.label} />
          ))}
        </div>

        {/* INVENTARIO DE EQUIPO */}
        <BookRibbon title="Inventario de equipo" />
        <div className="space-y-1.5 shrink-0">
          <div className="grid grid-cols-5 gap-1">
            {EQUIP_CATEGORIES.map(({ id, label, Icon }) => {
              const active = equipTab === id;
              const count = categoryCount(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    sound.playSFX('click');
                    setEquipTab(id);
                  }}
                  title={label}
                  className={`flex items-center justify-center gap-0.5 rounded-[5px] border-2 py-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'border-[#2A1407] mat-brass text-[#240F04] shadow-[0_2px_0_#160702]'
                      : 'border-[#5A3214] mat-wood-dark text-[#e8bd7e] hover:brightness-110'
                  }`}
                >
                  <Icon className="w-2.5 h-2.5 shrink-0" />
                  <span className="text-[6.5px] font-black uppercase tracking-tight truncate">{label.slice(0, 5)}</span>
                  {count > 0 && (
                    <span className="rounded-[2px] bg-[#160a04]/80 px-[2px] text-[6px] font-black leading-none text-[#f6c46a]">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Indicador de Maestría / Tipos de arma permitidos (estilo Tensura: Isekai Memories) */}
          {equipTab === 'weapon' && (() => {
            const exp = getHeroWeaponExpertise(hero.id);
            const prefMeta = WEAPON_TYPE_META[exp.preferred];
            const allowedText = exp.allowed.map((t) => WEAPON_TYPE_META[t].label).join(' · ');
            return (
              <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-[5px] border border-[#8A5A2B]/65 bg-[#3A1E0B]/15">
                <div className="flex items-center gap-1.5 min-w-0">
                  <img
                    src={prefMeta.icon}
                    alt={prefMeta.label}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span className="font-serif font-black text-[8.5px] text-[#3B1805] truncate">
                    Maestría: {prefMeta.label}
                  </span>
                </div>
                <span className="font-serif font-bold text-[8px] text-[#6E3E1B] shrink-0">
                  Permitidas: {allowedText}
                </span>
              </div>
            );
          })()}

          <div className="grid grid-cols-5 gap-2 max-h-[126px] overflow-y-auto no-scrollbar pr-0.5">
            {(() => {
              const sortedVisible =
                equipTab === 'weapon'
                  ? [...visible].sort((a, b) => {
                      const ca = canHeroEquipWeapon(hero.id, a);
                      const cb = canHeroEquipWeapon(hero.id, b);
                      if (ca.allowed !== cb.allowed) return ca.allowed ? -1 : 1;
                      if (ca.isPreferred !== cb.isPreferred) return ca.isPreferred ? -1 : 1;
                      return 0;
                    })
                  : visible;
              return Array.from({ length: Math.max(10, Math.ceil(sortedVisible.length / 5) * 5) }).map((_, i) => {
                const item = sortedVisible[i];
                if (!item) {
                  return (
                    <div
                      key={`eq-empty-${i}`}
                      className="aspect-square w-full rounded-[6px] border border-[#8A5A2B]/50 mat-parchment-inset shadow-[inset_0_2px_4px_rgba(64,32,8,0.2)]"
                    />
                  );
                }
                const rarityColor = rarityDotColor(item.rarity);
                const compat =
                  item.type === 'weapon'
                    ? canHeroEquipWeapon(hero.id, item)
                    : { allowed: true, isPreferred: false, reason: undefined };
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!compat.allowed) {
                        sound.playSFX('hurt');
                        return;
                      }
                      equipHeroItem(hero.id, item.id);
                    }}
                    title={
                      compat.allowed
                        ? `${item.name} · Nv ${item.level}${compat.isPreferred ? ' · ★ Maestría' : ''} · ${item.description}`
                        : `${item.name} · No compatible (${compat.reason ?? 'Tipo de arma restringido'})`
                    }
                    className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[6px] border-2 mat-wood-dark transition-transform ${
                      compat.allowed
                        ? 'border-[#2A1407] cursor-pointer active:scale-95 hover:border-[#E5A93B]'
                        : 'border-[#4A3B31] opacity-45 grayscale cursor-not-allowed'
                    }`}
                  >
                    <img src={item.icon} alt={item.name} className="h-[70%] w-[70%] object-contain" />
                    <span className="absolute left-0.5 top-0.5 rounded-[2px] bg-[#160a04]/90 px-[3px] text-[6.5px] font-black text-[#f6c46a]">
                      Nv {item.level}
                    </span>
                    {compat.allowed && compat.isPreferred && (
                      <span
                        title="Arma de Maestría"
                        className="absolute right-0.5 top-0.5 text-[8px] leading-none text-[#FDE047] drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]"
                      >
                        ★
                      </span>
                    )}
                    {!compat.allowed && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                        <Lock className="w-3.5 h-3.5 text-[#FDE68A] drop-shadow" />
                      </span>
                    )}
                    <span
                      className="absolute bottom-1 right-1 h-2 w-2 rounded-full border border-black/50"
                      style={{ backgroundColor: rarityColor }}
                    />
                  </button>
                );
              });
            })()}
          </div>
        </div>

        {/* Botones inferiores */}
        <div className="flex items-center justify-center gap-3 shrink-0 pt-0.5">
          <button
            type="button"
            onClick={() => {
              sound.playSFX('click');
              const target = hero.equipped?.weapon ?? getOwnedEquipment()[0] ?? null;
              onClose();
              openForgeEquipmentUpgrade(target);
            }}
            className="mat-iron w-[144px] py-2 rounded-[6px] border-2 border-[#161416] text-[9px] font-black uppercase tracking-wide text-[#F4E1C1] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_0_#160702] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <Sword className="w-3 h-3" /> Mejorar equipo
          </button>
          <button
            type="button"
            onClick={() => sound.playSFX('click')}
            className="mat-emerald w-[144px] py-2 rounded-[6px] border-2 border-[#103824] text-[9px] font-black uppercase tracking-wide text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#0A2416] flex items-center justify-center gap-1 cursor-pointer active:translate-y-0.5 transition-transform"
          >
            <Gem className="w-3 h-3" /> Vender equipo
          </button>
        </div>
      </div>
    );
  };

  /* ======================= 3. NIVEL (distribución exacta original + efectos de texto) ======================= */
  const renderNivel = () => {
    const potions = inventory.filter((i) => (i.effect?.xpAmount ?? 0) > 0);
    const assignedXp = potions.reduce((sum, p) => sum + (assigned[p.id] ?? 0) * (p.effect?.xpAmount ?? 0), 0);

    let projXp = (hero.currentXp ?? 0) + assignedXp;
    let projLevel = level;
    let projReq = hero.xpToNextLevel ?? 100;
    while (projXp >= projReq && projLevel < maxLevel) {
      projXp -= projReq;
      projLevel += 1;
      projReq = Math.round(projReq * 1.25);
    }
    const fillPct = Math.min(100, Math.round((projXp / Math.max(1, projReq)) * 100));
    const pendingLevels = projLevel - level;

    const statRows = [
      { key: 'Vida', icon: `${A}/stat_vida.webp`, value: hp },
      { key: 'Ataque', icon: `${A}/stat_ataque.webp`, value: atk },
      { key: 'Defensa', icon: `${A}/stat_defensa.webp`, value: def },
      { key: 'Energía', icon: `${A}/stat_energia.webp`, value: energy },
      { key: 'Suerte', icon: `${A}/stat_suerte.webp`, value: luck },
    ];

    return (
      <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-2">
        {/* Nombre + gremio (mismo estilo y sombras del original) */}
        <div className="text-center shrink-0">
          <p className="font-serif text-[8px] font-black uppercase leading-none tracking-[0.18em] text-[#8a4a1a]/85">
            [{hero.alliance ?? 'Caldo de Dragón'}]
          </p>
          <p className="mt-[3px] font-serif text-[18px] font-black leading-[1.05] text-[#6d3308] drop-shadow-[0_1px_0_rgba(255,238,205,0.9)]">
            {hero.name}
          </p>
          <div className="mx-auto mt-[4px] h-[2px] w-[48%] rounded-full bg-[#B5641A]" />
        </div>

        {/* Mitad superior: marco horizontal estilo Descripción con Lv, EXP y 5 stats a la izquierda | Hero Art integrado a la derecha */}
        <div className="relative h-[244px] shrink-0">
          {/* Fondo y borde del contenedor horizontal */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[10px] bottom-0 z-0 rounded-[10px] border-2 border-[#8A4A10] bg-[linear-gradient(180deg,#F2CA85_0%,#E6AD57_58%,#D78E34_100%)] p-[3px] shadow-[inset_0_1px_0_rgba(255,244,216,0.6),0_2px_0_#5C2C0C]"
          >
            <div className="h-full w-full rounded-[6px] border border-[#B86F22]/45" />
          </div>

          <div className="relative z-20 flex h-full w-[56%] flex-col justify-center gap-3.5 pb-2 pl-2.5 pr-1 pt-[14px]">
            <div>
              <div className="flex items-end gap-[4px]">
                <span className="mat-wood-dark rounded-[4px] border border-[#8A4A10] px-[6px] py-[2px] text-[10.5px] font-black uppercase leading-none tracking-[0.1em] text-[#FFD98A] shadow-[0_2px_0_#160702]">
                  Lv.
                </span>
                <span className="font-serif text-[20px] font-black leading-none tabular-nums text-[#552006]">
                  {level}
                </span>
                {pendingLevels > 0 && (
                  <>
                    <span className="text-[13px] font-black leading-none text-[#0d6f96]">→</span>
                    <span className="font-serif text-[20px] font-black leading-none tabular-nums text-[#0d6f96]">
                      {projLevel}
                    </span>
                  </>
                )}
              </div>

              <div className="relative mt-[6px] h-[17px] overflow-hidden rounded-[4px] border-2 border-[#2C1004] bg-[#3A1206]">
                <div
                  className="absolute inset-y-[1.5px] left-[1.5px] rounded-[2px] bg-[#E5A93B] border-b-2 border-[#A66510] transition-all duration-300"
                  style={{ width: `calc(${Math.max(2, fillPct)}% - 3px)` }}
                />
                <div className="pointer-events-none absolute inset-x-[2px] top-[1.5px] h-[2px] rounded-full bg-white/30" />
                <span className="pointer-events-none absolute inset-y-0 right-[5px] flex items-center text-[9px] font-black leading-none tabular-nums text-[#ffe9c6]">
                  {fmt(projXp)} / {fmt(projReq)}
                </span>
              </div>
            </div>

            <div className="space-y-[7px]">
              {statRows.map((row) => (
                <div key={row.key} className="flex items-center gap-[7px]">
                  <span className="flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-[4px] border border-[#7A3B0C] bg-[#240F05] shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]">
                    <img src={row.icon} alt="" className="h-[13.5px] w-[13.5px] object-contain" />
                  </span>
                  <span className="w-[52px] shrink-0 font-sans text-[10px] font-black uppercase leading-none tracking-[0.04em] text-[#4C1E05] [text-shadow:0_1px_0_rgba(255,242,205,0.65)]">
                    {row.key}
                  </span>
                  <span className="ml-[4px] font-sans text-[15.5px] font-black leading-none tracking-[-0.02em] tabular-nums text-[#046E9E] [-webkit-text-stroke:0.35px_rgba(2,44,68,0.5)] [text-shadow:0_1px_0_rgba(255,244,214,0.85)]">
                    {fmt(row.value)}
                  </span>
                  <span className="ml-[3px] font-sans text-[10.5px] font-extrabold leading-none tabular-nums text-[#1A738F]/78 [text-shadow:0_1px_0_rgba(255,244,214,0.6)]">
                    /{fmt(row.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pointer-events-none absolute right-[2px] top-[-4px] bottom-[2px] w-[46%] z-10 overflow-hidden rounded-br-[8px] pt-[4px]">
            <BlinkingHeroSprite
              rawSrc={rawHeroLevelArt}
              displaySrc={heroLevelArt}
              alt={hero.name}
              className="h-full w-full object-cover object-top drop-shadow-[0_2px_5px_rgba(42,16,4,0.3)] animate-hero-idle-level"
            />
          </div>

          {/* Borde inferior en primer plano para cerrar limpiamente el recorte del sprite */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] z-20 rounded-b-[10px] border-x-2 border-b-2 border-[#8A4A10]"
          />
        </div>

        {/* MATERIALES NECESARIOS */}
        <BookRibbon title="Materiales necesarios" />

        {/* Fila 1: Pociones asignadas */}
        <div className="rounded-[9px] border-2 border-[#2A1407] mat-wood-dark px-2.5 h-[56px] shrink-0 flex items-center justify-center gap-2.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]">
          {assignedXp === 0 ? (
            <p className="text-center text-[8.5px] font-black leading-tight text-[#ffeccd]/80 drop-shadow-[0_1px_1px_rgba(60,25,0,0.7)]">
              Toca una poción abajo para asignarla · mantén pulsado para asignarlas todas
            </p>
          ) : (
            potions
              .filter((p) => (assigned[p.id] ?? 0) > 0)
              .map((p) => {
                const qty = assigned[p.id] ?? 0;
                return (
                  <button
                    key={`sel-${p.id}`}
                    type="button"
                    data-press-item={p.id}
                    data-press-dir="-1"
                    data-press-mode="xp"
                    title={`${p.name}: ${qty} asignada(s) · toca para quitar una`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      beginPress(e, p.id, -1);
                    }}
                    onPointerMove={movePress}
                    onPointerUp={endPress}
                    onPointerCancel={stopPress}
                    onContextMenu={(e) => e.preventDefault()}
                    className="relative h-[44px] w-[44px] rounded-[7px] border-2 border-[#E5A93B] mat-wood-oak shrink-0 cursor-pointer select-none touch-none active:scale-95 transition-transform"
                  >
                    <img
                      src={p.icon}
                      alt={p.name}
                      className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 h-[56%] max-w-[60%] object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]"
                    />
                    <span className="absolute bottom-[16%] left-[14%] text-[9px] font-black leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {qty}
                    </span>
                    <div className="absolute bottom-[6%] inset-x-0 flex justify-center gap-[0.5px]">
                      {Array.from({ length: starCountFor(p.rarity) }).map((_, s) => (
                        <img key={s} src={`${A}/estrella_mejora.webp`} alt="" className="w-[5px] h-[5px] object-contain" />
                      ))}
                    </div>
                  </button>
                );
              })
          )}
        </div>

        {/* Fila 2: 5 pociones disponibles (proporciones uniformes) */}
        <div className="grid grid-cols-5 gap-2.5 shrink-0">
          {Array.from({ length: 5 }).map((_, i) => {
            const potion = potions[i];
            if (!potion) {
              return (
                <div
                  key={`empty-${i}`}
                  className="aspect-square rounded-[8px] border border-[#8A5A2B]/50 mat-parchment-inset opacity-60"
                />
              );
            }
            const owned = potion.count;
            const qty = assigned[potion.id] ?? 0;
            const remaining = owned - qty;
            return (
              <div
                key={potion.id}
                role="button"
                tabIndex={0}
                data-press-item={potion.id}
                data-press-dir="1"
                data-press-mode="xp"
                title={`${potion.name} · +${potion.effect?.xpAmount ?? 0} EXP · quedan ${remaining}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  beginPress(e, potion.id, 1);
                }}
                onPointerMove={movePress}
                onPointerUp={endPress}
                onPointerCancel={stopPress}
                onContextMenu={(e) => e.preventDefault()}
                className={`relative aspect-square rounded-[8px] border-2 mat-wood-dark select-none touch-none cursor-pointer active:scale-95 transition-transform shadow-[0_2px_0_#160702] ${
                  qty > 0 ? 'border-[#F5C542] ring-1 ring-[#F5C542]' : 'border-[#2A1407]'
                }`}
              >
                <img
                  src={potion.icon}
                  alt={potion.name}
                  className={`absolute left-1/2 top-[41%] -translate-x-1/2 -translate-y-1/2 h-[56%] max-w-[60%] object-contain ${
                    remaining === 0 ? 'opacity-30 grayscale' : ''
                  }`}
                />
                <span className="absolute bottom-[18%] left-[14%] text-[10px] font-black leading-none text-white drop-shadow-[0_1px_0_#160702]">
                  {remaining}
                </span>
                <div className="absolute bottom-[6%] inset-x-0 flex justify-center gap-[0.5px]">
                  {Array.from({ length: starCountFor(potion.rarity) }).map((_, s) => (
                    <img
                      key={s}
                      src={`${A}/estrella_mejora.webp`}
                      alt=""
                      className={`w-[5.5px] h-[5.5px] object-contain ${remaining === 0 ? 'opacity-40' : ''}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* COSTE / APLICAR */}
        <div className="grid grid-cols-2 gap-3 shrink-0 pt-0.5">
          <button
            type="button"
            onClick={applyAssignedPotions}
            className={`py-2 rounded-[6px] border-2 flex flex-col items-center justify-center leading-none transition-transform ${
              assignedXp > 0
                ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_2px_0_rgba(255,250,220,0.5),0_3px_0_#160702] cursor-pointer active:translate-y-0.5'
                : 'mat-parchment-inset border-[#8A5A2B] text-[#5C3616] opacity-85 cursor-pointer active:translate-y-0.5'
            }`}
          >
            <span className="flex items-center gap-1 text-[10.5px] font-black">
              <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="w-3.5 h-3.5 object-contain" />
              {fmt(goldCostForXp(assignedXp))}
            </span>
            <span className="mt-[2px] text-[6.5px] font-black uppercase tracking-[0.1em]">Aplicar EXP</span>
          </button>
          <button
            type="button"
            onClick={applyAssignedPotionsWithGems}
            title={
              assignedXp > 0
                ? `Mejorar con ${fmt(gemCostForXp(assignedXp))} diamantes en vez de oro`
                : 'Asigna pociones para mejorar con diamantes'
            }
            className={`mat-iron py-2 rounded-[6px] border-2 border-[#161416] flex flex-col items-center justify-center leading-none text-[#8CE2FF] shadow-[inset_0_2px_0_rgba(255,255,255,0.18),0_3px_0_#160702] cursor-pointer active:translate-y-0.5 transition-transform ${
              assignedXp > 0 && astralShards < gemCostForXp(assignedXp) ? 'opacity-70' : ''
            }`}
          >
            <span className="flex items-center gap-1 text-[10.5px] font-black tabular-nums">
              <Gem className="w-3.5 h-3.5" /> {fmt(gemCostForXp(assignedXp))}
            </span>
            <span className="mt-[2px] text-[6.5px] font-black uppercase tracking-[0.1em] text-[#B8EEFF]">
              Con diamantes
            </span>
          </button>
        </div>
      </div>
    );
  };

  /* ======================= 4. DESPERTAR (distribución exacta original sin huecos + efectos de texto) ======================= */
  const renderDespertar = () => {
    const requirements = awakenRequirements;
    const filledStars = Math.min(5, Math.max(0, stars));

    const statRows = [
      { key: 'Vida', icon: `${A}/stat_vida.webp`, value: hp },
      { key: 'Ataque', icon: `${A}/stat_ataque.webp`, value: atk },
      { key: 'Defensa', icon: `${A}/stat_defensa.webp`, value: def },
      { key: 'Energía', icon: `${A}/stat_energia.webp`, value: energy },
      { key: 'Suerte', icon: `${A}/stat_suerte.webp`, value: luck },
    ];

    return (
      <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-2">
        {/* Nombre + gremio (mismo estilo original) */}
        <div className="text-center shrink-0">
          <p className="font-serif text-[8px] font-black uppercase leading-none tracking-[0.18em] text-[#8a4a1a]/85">
            [{hero.alliance ?? 'Caldo de Dragón'}]
          </p>
          <p className="mt-[3px] font-serif text-[18px] font-black leading-[1.05] text-[#6d3308] drop-shadow-[0_1px_0_rgba(255,238,205,0.9)]">
            {hero.name}
          </p>
          <div className="mx-auto mt-[4px] h-[2px] w-[48%] rounded-full bg-[#B5641A]" />
        </div>

        {/* Mitad superior: marco horizontal estilo Descripción con Estrellas y 5 stats a la izquierda | Hero Art integrado a la derecha */}
        <div className="relative h-[244px] shrink-0">
          {/* Fondo y borde del contenedor horizontal */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[10px] bottom-0 z-0 rounded-[10px] border-2 border-[#8A4A10] bg-[linear-gradient(180deg,#F2CA85_0%,#E6AD57_58%,#D78E34_100%)] p-[3px] shadow-[inset_0_1px_0_rgba(255,244,216,0.6),0_2px_0_#5C2C0C]"
          >
            <div className="h-full w-full rounded-[6px] border border-[#B86F22]/45" />
          </div>

          <div className="relative z-20 flex h-full w-[56%] flex-col justify-center gap-3.5 pb-2 pl-2.5 pr-1 pt-[14px]">
            <div className="space-y-1.5">
              <div className="flex items-center gap-[5px]">
                <span className="mat-wood-dark flex items-center gap-[3px] rounded-[4px] border border-[#8A4A10] px-[6px] py-[2px] text-[10px] font-black uppercase leading-none tracking-[0.08em] text-[#FFD98A] shadow-[0_2px_0_#160702]">
                  <img src={`${A}/estrella_mejora.webp`} alt="" className="h-[10px] w-[10px] object-contain" />
                  Despertar
                </span>
                <span className="font-serif text-[20px] font-black leading-none tabular-nums text-[#552006]">
                  {stars}
                </span>
                <span className="text-[9px] font-black uppercase leading-none tracking-[0.08em] text-[#6e340c]/85">
                  / 5
                </span>
                {allMaterialsAssigned && stars < 5 && (
                  <>
                    <span className="text-[13px] font-black leading-none text-[#0d6f96]">→</span>
                    <span className="font-serif text-[20px] font-black leading-none tabular-nums text-[#0d6f96]">
                      {Math.min(5, stars + 1)}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-[3px]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <img
                    key={i}
                    src={`${A}/estrella_mejora.webp`}
                    alt=""
                    className={`h-[19px] w-[19px] object-contain drop-shadow-[0_1px_1px_rgba(60,20,0,0.35)] ${
                      i < filledStars ? '' : 'opacity-25 grayscale'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-[7px]">
              {statRows.map((row) => (
                <div key={row.key} className="flex items-center gap-[7px]">
                  <span className="flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-[4px] border border-[#7A3B0C] bg-[#240F05] shadow-[inset_0_1px_2px_rgba(0,0,0,0.75)]">
                    <img src={row.icon} alt="" className="h-[13.5px] w-[13.5px] object-contain" />
                  </span>
                  <span className="w-[52px] shrink-0 font-sans text-[10px] font-black uppercase leading-none tracking-[0.04em] text-[#4C1E05] [text-shadow:0_1px_0_rgba(255,242,205,0.65)]">
                    {row.key}
                  </span>
                  <span className="ml-[4px] font-sans text-[15.5px] font-black leading-none tracking-[-0.02em] tabular-nums text-[#046E9E] [-webkit-text-stroke:0.35px_rgba(2,44,68,0.5)] [text-shadow:0_1px_0_rgba(255,244,214,0.85)]">
                    {fmt(row.value)}
                  </span>
                  <span className="ml-[3px] font-sans text-[10.5px] font-extrabold leading-none tabular-nums text-[#1A738F]/78 [text-shadow:0_1px_0_rgba(255,244,214,0.6)]">
                    /{fmt(row.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pointer-events-none absolute right-[2px] top-[-4px] bottom-[2px] w-[46%] z-10 overflow-hidden rounded-br-[8px] pt-[4px]">
            <img
              src={heroAwakenArt}
              alt={hero.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top animate-hero-idle-awaken"
            />
          </div>

          {/* Borde inferior en primer plano para cerrar limpiamente el recorte del sprite */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] z-20 rounded-b-[10px] border-x-2 border-b-2 border-[#8A4A10]"
          />
        </div>

        {/* MATERIALES NECESARIOS */}
        <BookRibbon title="Materiales necesarios" />

        {/* Fila 1: Materiales asignados */}
        <div className="rounded-[9px] border-2 border-[#2A1407] mat-wood-dark px-2.5 h-[56px] shrink-0 flex items-center justify-center gap-2.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]">
          {matAssignedTotal === 0 ? (
            <p className="text-center text-[8.5px] font-black leading-tight text-[#ffeccd]/80 drop-shadow-[0_1px_1px_rgba(60,25,0,0.7)]">
              Toca un material abajo para asignarlo · mantén pulsado para asignar varios
            </p>
          ) : (
            requirements
              .filter((r) => (matAssigned[r.id] ?? 0) > 0)
              .map((r) => {
                const qty = matAssigned[r.id] ?? 0;
                return (
                  <div
                    key={`sel-${r.id}`}
                    role="button"
                    tabIndex={0}
                    data-press-item={r.id}
                    data-press-dir="-1"
                    data-press-mode="mat"
                    title={`${r.name}: ${qty} asignado(s) · toca para quitar`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      beginPress(e, r.id, -1, 'mat');
                    }}
                    onPointerMove={movePress}
                    onPointerUp={endPress}
                    onPointerCancel={stopPress}
                    onContextMenu={(e) => e.preventDefault()}
                    className="relative h-[44px] w-[44px] rounded-[7px] border-2 border-[#E5A93B] mat-wood-oak shrink-0 select-none touch-none cursor-pointer active:scale-95"
                  >
                    <img
                      src={r.icon}
                      alt={r.name}
                      className="absolute left-1/2 top-[42%] h-[56%] max-w-[60%] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]"
                    />
                    <span className="absolute bottom-[16%] left-[14%] text-[9px] font-black leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {qty}
                    </span>
                    <div className="absolute bottom-[6%] inset-x-0 flex justify-center gap-[0.5px]">
                      {Array.from({ length: r.stars }).map((_, s) => (
                        <img key={s} src={`${A}/estrella_mejora.webp`} alt="" className="h-[5px] w-[5px] object-contain" />
                      ))}
                    </div>
                  </div>
                );
              })
          )}
        </div>

        {/* Fila 2: 3 materiales centrados con proporción uniforme */}
        <div className="flex items-center justify-center gap-3.5 shrink-0">
          {requirements.map((r) => {
            const qty = matAssigned[r.id] ?? 0;
            const remaining = r.owned - qty;
            const missing = qty < r.need;
            return (
              <div
                key={r.id}
                role="button"
                tabIndex={0}
                data-press-item={r.id}
                data-press-dir="1"
                data-press-mode="mat"
                title={`${r.name} · quedan ${remaining} de ${r.owned} · necesitas ${r.need}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  beginPress(e, r.id, 1, 'mat');
                }}
                onPointerMove={movePress}
                onPointerUp={endPress}
                onPointerCancel={stopPress}
                onContextMenu={(e) => e.preventDefault()}
                className={`relative w-[58px] h-[58px] rounded-[8px] border-2 mat-wood-dark shrink-0 select-none touch-none cursor-pointer active:scale-95 transition-transform shadow-[0_2px_0_#160702] ${
                  qty > 0 ? 'border-[#F5C542] ring-1 ring-[#F5C542]' : 'border-[#2A1407]'
                }`}
              >
                <img
                  src={r.icon}
                  alt={r.name}
                  className={`absolute left-1/2 top-[41%] h-[56%] max-w-[60%] -translate-x-1/2 -translate-y-1/2 object-contain ${
                    remaining === 0 || !missing ? 'opacity-50' : ''
                  }`}
                />
                <span className="absolute right-[8%] top-[6%] rounded-[2px] bg-[#160a04]/90 px-[3px] text-[7px] font-black leading-none text-[#f6c46a]">
                  x{r.need}
                </span>
                <span className="absolute bottom-[18%] left-[14%] text-[10.5px] font-black leading-none text-white drop-shadow-[0_1px_0_#160702]">
                  {remaining}
                </span>
                <div className="absolute bottom-[6%] inset-x-0 flex justify-center gap-[0.5px]">
                  {Array.from({ length: r.stars }).map((_, s) => (
                    <img
                      key={s}
                      src={`${A}/estrella_mejora.webp`}
                      alt=""
                      className={`h-[5.5px] w-[5.5px] object-contain ${remaining === 0 ? 'opacity-40' : ''}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* COSTE / DESPERTAR */}
        <div className="grid grid-cols-2 gap-3 shrink-0 pt-0.5">
          <button
            type="button"
            onClick={applyAwakening}
            disabled={!canAwaken}
            className={`py-2 rounded-[6px] border-2 flex flex-col items-center justify-center leading-none transition-transform ${
              canAwaken
                ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_2px_0_rgba(255,250,220,0.5),0_3px_0_#160702] cursor-pointer active:translate-y-0.5'
                : 'mat-parchment-inset border-[#8A5A2B] text-[#5C3616] opacity-75 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-1 text-[10.5px] font-black">
              <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="h-3.5 w-3.5 object-contain" />
              {fmt(AWAKEN_GOLD)}
            </span>
            <span className="mt-[2px] text-[6.5px] font-black uppercase tracking-[0.1em]">
              Despertar {matAssignedTotal}/{matNeedTotal}
            </span>
          </button>
          <button
            type="button"
            onClick={applyAwakeningWithGems}
            disabled={!canAwakenWithGems}
            title={`Despertar con ${fmt(AWAKEN_GEMS)} cristales del recuerdo en vez de oro`}
            className={`mat-iron py-2 rounded-[6px] border-2 border-[#161416] flex flex-col items-center justify-center leading-none text-[#8CE2FF] shadow-[inset_0_2px_0_rgba(255,255,255,0.18),0_3px_0_#160702] transition-transform ${
              canAwakenWithGems ? 'cursor-pointer active:translate-y-0.5' : 'opacity-65 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-1 text-[10.5px] font-black tabular-nums">
              <Gem className="h-3.5 w-3.5" /> {fmt(AWAKEN_GEMS)}
            </span>
            <span className="mt-[2px] text-[6.5px] font-black uppercase tracking-[0.1em] text-[#B8EEFF]">
              Con diamantes
            </span>
          </button>
        </div>
      </div>
    );
  };

  /* ======================= 5. DEFINITIVA (Mejora con dupes + oro o cristales del recuerdo) ======================= */
  const renderDefinitiva = () => {
    const ultTier = heroUltimateEntry?.tiers[0];
    const fallbackUltSkill = hero.skills[hero.skills.length - 1];
    const ultTitle = ultTier?.title ?? fallbackUltSkill?.name ?? 'Movimiento Definitivo';
    const ultDesc =
      ultTier?.description ??
      fallbackUltSkill?.description ??
      'Desata la técnica definitiva del héroe para infligir daño masivo en combate.';
    const ultImage = ultTier?.image ?? '';
    const baseDamagePct =
      ultTier?.damagePercent ?? Math.round((fallbackUltSkill?.damageMultiplier ?? 3.0) * 100);
    const currentBonusPct = (ultimateLevel - 1) * 20;
    const currentEffectivePct = Math.round(baseDamagePct * (1 + (ultimateLevel - 1) * 0.2));
    const nextEffectivePct = Math.round(baseDamagePct * (1 + ultimateLevel * 0.2));
    const portraitSrc = getHeroEffectivePortrait(
      hero.id,
      hero.id === 'mongraal' ? MONGRAAL_PORTRAIT_URL : hero.portrait,
      equippedSkins
    );

    return (
      <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-2">
        {/* Encabezado del héroe */}
        <div className="text-center shrink-0">
          <p className="font-serif text-[8px] font-black uppercase leading-none tracking-[0.18em] text-[#8a4a1a]/85">
            [{hero.alliance ?? 'Caldo de Dragón'}]
          </p>
          <p className="mt-[3px] font-serif text-[18px] font-black leading-[1.05] text-[#6d3308] drop-shadow-[0_1px_0_rgba(255,238,205,0.9)]">
            {hero.name}
          </p>
          <div className="mx-auto mt-[4px] h-[2px] w-[48%] rounded-full bg-[#B5641A]" />
        </div>

        {/* Vitrina dorada unificada: nivel definitivo + carta de definitiva a la izquierda | arte del héroe a la derecha */}
        <div className="relative h-[238px] shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[10px] bottom-0 z-0 rounded-[10px] border-2 border-[#8A4A10] bg-[linear-gradient(180deg,#F2CA85_0%,#E6AD57_58%,#D78E34_100%)] p-[3px] shadow-[inset_0_1px_0_rgba(255,244,216,0.6),0_2px_0_#5C2C0C]"
          >
            <div className="h-full w-full rounded-[6px] border border-[#B86F22]/45" />
          </div>

          <div className="relative z-20 flex h-full w-[58%] flex-col justify-between pb-2.5 pl-2.5 pr-1 pt-[16px]">
            {/* Nivel definitivo actual + previsualización */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-[5px]">
                <span className="mat-wood-dark flex items-center gap-[3px] rounded-[4px] border border-[#8A4A10] px-[6px] py-[2px] text-[9.5px] font-black uppercase leading-none tracking-[0.08em] text-[#FFD98A] shadow-[0_2px_0_#160702]">
                  <Flame className="h-[10px] w-[10px] text-[#fbbf24]" />
                  Definitiva
                </span>
                <span className="font-serif text-[19px] font-black leading-none tabular-nums text-[#552006]">
                  Nv.{ultimateLevel}
                </span>
                <span className="text-[9px] font-black uppercase leading-none tracking-[0.06em] text-[#6e340c]/85">
                  /{MAX_ULTIMATE_LEVEL}
                </span>
                {!isUltMax && heroDupes >= 1 && (
                  <>
                    <span className="text-[12px] font-black leading-none text-[#046E9E]">→</span>
                    <span className="font-serif text-[19px] font-black leading-none tabular-nums text-[#046E9E]">
                      {ultimateLevel + 1}
                    </span>
                  </>
                )}
              </div>

              {/* 6 sellos de nivel definitivo */}
              <div className="flex items-center gap-[4px]">
                {Array.from({ length: MAX_ULTIMATE_LEVEL }).map((_, i) => {
                  const filled = i < ultimateLevel;
                  const isNextReady = !isUltMax && heroDupes >= 1 && i === ultimateLevel;
                  return (
                    <span
                      key={i}
                      className={`h-[18px] w-[18px] rounded-[4px] border flex items-center justify-center shadow-[0_1px_0_#160702] transition-all ${
                        filled
                          ? 'border-[#5C2C0C] bg-[linear-gradient(180deg,#FEF08A_0%,#F59E0B_100%)] text-[#451A03]'
                          : isNextReady
                          ? 'border-[#0369a1] bg-[linear-gradient(180deg,#bae6fd_0%,#38bdf8_100%)] text-[#082f49] animate-pulse'
                          : 'border-[#5A3214] bg-[#2B1205]/85 text-[#9c7246]/45'
                      }`}
                    >
                      <span className="font-mono text-[9px] font-black leading-none">{i + 1}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Carta + nombre + escalado de potencia */}
            <div className="flex items-center gap-2 rounded-[8px] border border-[#8A4A10]/70 bg-[#240F05]/92 p-1.5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.65)]">
              <div className="relative h-[44px] w-[44px] shrink-0 overflow-hidden rounded-[6px] border-2 border-[#F5C542] bg-[#160803] flex items-center justify-center">
                {ultImage && !brokenUltIcon ? (
                  <img
                    src={ultImage}
                    alt={ultTitle}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenUltIcon(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Flame className="h-5 w-5 text-[#fbbf24]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[10.5px] font-black leading-tight text-[#fde68a] line-clamp-2">
                  {ultTitle}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[9.5px] font-black tabular-nums leading-none">
                  <span className="text-[#fbbf24]">{currentEffectivePct}% ATQ</span>
                  {!isUltMax && (
                    <span className="text-[#7dd3fc]">→ {nextEffectivePct}%</span>
                  )}
                </div>
              </div>
            </div>

            {/* Resumen de bono actual */}
            <div className="rounded-[6px] border border-[#8A5A2B]/60 mat-parchment-inset px-2 py-1">
              <p className="text-[8.5px] font-black leading-tight text-[#4C1E05]">
                Bono en combate:{' '}
                <span className="text-[#046E9E]">
                  +{currentBonusPct}% potencia definitiva
                </span>
                {!isUltMax && (
                  <span className="text-[#7c2d12]"> (+20% por nivel)</span>
                )}
              </p>
            </div>
          </div>

          {/* Sprite del héroe cargando ki a la derecha */}
          <div className="pointer-events-none absolute right-[1px] top-[-10px] bottom-[2px] w-[46%] z-10 flex items-end justify-center overflow-visible pt-[6px]">
            <img
              src={heroUltimateArt}
              alt={`${hero.name} acumulando ki`}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-contain object-bottom ${
                HERO_ULTIMATE_GLOW_CLASS[hero.id] ?? 'hero-ki-gold'
              } ${
                HERO_ULTIMATE_LEVITATING.has(hero.id)
                  ? 'animate-hero-idle-ki-float'
                  : 'animate-hero-idle-ki'
              }`}
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] z-20 rounded-b-[10px] border-x-2 border-b-2 border-[#8A4A10]"
          />
        </div>

        {/* Descripción del movimiento definitivo */}
        <div className="rounded-[8px] border border-[#8A5A2B]/65 mat-parchment-inset px-2.5 py-1.5 shrink-0">
          <p className="text-[9px] font-semibold leading-[1.3] text-[#40200a] line-clamp-3">
            {ultDesc}
          </p>
        </div>

        {/* Sección de Dupe del héroe */}
        <BookRibbon title="Dupe del héroe" />

        <div className="rounded-[9px] border-2 border-[#2A1407] mat-wood-dark px-2.5 py-2 shrink-0 flex items-center gap-2.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Medallón de dupe del héroe */}
          <div
            className={`relative h-[48px] w-[48px] shrink-0 rounded-full border-2 p-[2px] shadow-[0_2px_0_#160702] ${
              heroDupes >= 1
                ? 'border-[#F5C542] bg-[linear-gradient(180deg,#FEF08A_0%,#B45309_100%)]'
                : 'border-[#6b3a14] bg-[#241006]'
            }`}
          >
            <div className="h-full w-full overflow-hidden rounded-full bg-[#120806]">
              <img
                src={portraitSrc}
                alt={`Dupe de ${hero.name}`}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover object-top ${
                  heroDupes >= 1 ? '' : 'opacity-45 grayscale'
                }`}
              />
            </div>
            <span
              className={`absolute -bottom-1 -right-1 rounded-[4px] border px-1 py-[1px] font-mono text-[8.5px] font-black leading-none tabular-nums shadow-[0_1px_0_#000] ${
                heroDupes >= 1
                  ? 'border-[#451a03] bg-[#fbbf24] text-[#2b1003]'
                  : 'border-[#5a3214] bg-[#1e0e06] text-[#c8955a]'
              }`}
            >
              x{heroDupes}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <p className="font-serif text-[10.5px] font-black leading-tight text-[#fde68a] truncate">
                Moneda de {hero.name}
              </p>
              <span
                className={`font-mono text-[9.5px] font-black tabular-nums shrink-0 ${
                  heroDupes >= 1 || isUltMax ? 'text-[#86efac]' : 'text-[#fca5a5]'
                }`}
              >
                {isUltMax ? 'MAX' : `${Math.min(heroDupes, 1)}/1`}
              </span>
            </div>
            <p className="mt-0.5 text-[8.5px] font-semibold leading-[1.25] text-[#ffeccd]/85">
              {ultFeedback ? (
                <span className="font-black text-[#fde047]">{ultFeedback}</span>
              ) : isUltMax ? (
                'Movimiento definitivo alcanzado al nivel máximo (6/6).'
              ) : heroDupes >= 1 ? (
                `Tienes ${heroDupes} ${heroDupes === 1 ? 'dupe disponible' : 'dupes disponibles'}. Gasta 1 dupe + oro o cristales del recuerdo.`
              ) : (
                `Te falta 1 dupe de ${hero.name}. Cada copia repetida que te toque en Invocación te da +1 dupe.`
              )}
            </p>
          </div>
        </div>

        {/* Botones de mejora: Oro o Cristales del Recuerdo */}
        {isUltMax ? (
          <div className="flex justify-center shrink-0 pt-0.5">
            <div className="mat-emerald w-full py-2.5 rounded-[6px] border-2 border-[#103824] text-center text-[10.5px] font-black uppercase tracking-[0.08em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#0A2416] flex items-center justify-center gap-1.5">
              <Check className="w-3.5 h-3.5" strokeWidth={3.5} />
              <span>Movimiento definitivo al máximo (6/6)</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => handleUpgradeUltimate('gold')}
              disabled={!canUpgradeUltGold}
              title={`Mejorar definitiva con 1 dupe y ${fmt(ultGoldCost)} de oro`}
              className={`py-2 rounded-[6px] border-2 flex flex-col items-center justify-center leading-none transition-transform ${
                canUpgradeUltGold
                  ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_2px_0_rgba(255,250,220,0.5),0_3px_0_#160702] cursor-pointer active:translate-y-0.5'
                  : 'mat-parchment-inset border-[#8A5A2B] text-[#5C3616] opacity-75 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1 text-[10.5px] font-black tabular-nums">
                <img src="/assets/items/moneda_de_moonhaven.webp" alt="" className="h-3.5 w-3.5 object-contain" />
                {fmt(ultGoldCost)}
              </span>
              <span className="mt-[2px] text-[6.5px] font-black uppercase tracking-[0.08em]">
                Mejorar con oro
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleUpgradeUltimate('crystals')}
              disabled={!canUpgradeUltCrystals}
              title={`Mejorar definitiva con 1 dupe y ${fmt(ultCrystalCost)} cristales del recuerdo`}
              className={`mat-iron py-2 rounded-[6px] border-2 border-[#161416] flex flex-col items-center justify-center leading-none text-[#8CE2FF] shadow-[inset_0_2px_0_rgba(255,255,255,0.18),0_3px_0_#160702] transition-transform ${
                canUpgradeUltCrystals ? 'cursor-pointer active:translate-y-0.5' : 'opacity-65 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-1 text-[10.5px] font-black tabular-nums">
                <img
                  src="/assets/items/gema_del_recuerdo.webp"
                  alt=""
                  className="h-3.5 w-3.5 object-contain"
                />
                {fmt(ultCrystalCost)}
              </span>
              <span className="mt-[2px] text-[6.5px] font-black uppercase tracking-[0.06em] text-[#B8EEFF]">
                Cristales del recuerdo
              </span>
            </button>
          </div>
        )}
      </div>
    );
  };

  /* ======================= 6. SKINS (nuevo estilo dorado unificado) ======================= */
  const renderSkins = () => {
    const heroHeader = (
      <div className="text-center shrink-0">
        <p className="font-serif text-[8px] font-black uppercase leading-none tracking-[0.18em] text-[#8a4a1a]/85">
          [{hero.alliance ?? 'Caldo de Dragón'}]
        </p>
        <p className="mt-[3px] font-serif text-[18px] font-black leading-[1.05] text-[#6d3308] drop-shadow-[0_1px_0_rgba(255,238,205,0.9)]">
          {hero.name}
        </p>
        <div className="mx-auto mt-[4px] h-[2px] w-[48%] rounded-full bg-[#B5641A]" />
      </div>
    );

    if (!hasCustomSkins || !selectedSkin) {
      return (
        <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-2">
          {heroHeader}

          {/* Vitrina dorada unificada con aspecto base equipado */}
          <div className="relative h-[244px] shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[10px] bottom-0 z-0 rounded-[10px] border-2 border-[#8A4A10] bg-[linear-gradient(180deg,#F2CA85_0%,#E6AD57_58%,#D78E34_100%)] p-[3px] shadow-[inset_0_1px_0_rgba(255,244,216,0.6),0_2px_0_#5C2C0C]"
            >
              <div className="h-full w-full rounded-[6px] border border-[#B86F22]/45" />
            </div>

            <div className="relative z-20 flex h-full w-[56%] flex-col justify-between pb-2.5 pl-2.5 pr-1 pt-[18px]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="mat-wood-dark rounded-[4px] border border-[#8A4A10] px-[6px] py-[2px] text-[9px] font-black uppercase leading-none tracking-[0.1em] text-[#FFD98A] shadow-[0_2px_0_#160702]">
                    Atuendo
                  </span>
                  <span className="text-[10px] font-black text-[#14532d]">Equipada</span>
                </div>
                <p className="font-serif text-[17px] font-black leading-tight text-[#552006] drop-shadow-[0_1px_0_rgba(255,242,210,0.8)]">
                  Clásico
                </p>
                <p className="text-[9.5px] font-bold leading-snug text-[#4d2208]">
                  Aspecto base · {hero.title}
                </p>
              </div>

              <div className="rounded-[7px] border border-[#8A5A2B]/55 mat-parchment-inset px-2 py-1.5">
                <p className="text-[9px] font-semibold leading-snug text-[#40200a]">
                  Sin bonificación adicional. Indumentaria original del héroe.
                </p>
              </div>
            </div>

            <div className="pointer-events-none absolute right-[2px] top-[-4px] bottom-[2px] w-[46%] z-10 overflow-hidden rounded-br-[8px] pt-[4px]">
              <img
                src={heroArt}
                alt={hero.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top drop-shadow-[0_2px_5px_rgba(42,16,4,0.3)] animate-hero-idle-stand"
              />
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] z-20 rounded-b-[10px] border-x-2 border-b-2 border-[#8A4A10]"
            />
          </div>

          <BookRibbon title="Atuendos del héroe" />

          <div className="rounded-[9px] border-2 border-[#8A5A2B]/70 mat-parchment-inset px-3 py-4 text-center space-y-1.5 shrink-0">
            <Shirt className="w-6 h-6 text-[#8a4a1a] mx-auto" />
            <p className="font-serif text-[11px] font-black uppercase tracking-[0.1em] text-[#5C2C0C]">
              Sastrería en preparación
            </p>
            <p className="text-[9.5px] font-semibold leading-[1.35] text-[#40200a]">
              Próximamente más atuendos para este héroe.
            </p>
          </div>

          <div className="flex justify-center shrink-0 pb-1">
            <div className="mat-emerald w-[66%] py-2 rounded-[6px] border-2 border-[#103824] text-center text-[10.5px] font-black uppercase tracking-[0.08em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#0A2416]">
              Atuendo clásico equipado
            </div>
          </div>
        </div>
      );
    }

    const isSelectedUnlocked = isSkinUnlocked(hero.id, selectedSkin.id);
    const isSelectedEquipped = equippedSkinId === selectedSkin.id;
    const canCraftSelected = canCraftSkin(selectedSkin);
    const shortSkinLabel = (skin: HeroSkinDefinition) =>
      skin.shortName ?? (skin.id === 'clasico' ? 'Clásico' : skin.id);

    return (
      <div className="h-full flex flex-col justify-between px-3 py-2.5 gap-1.5">
        {heroHeader}

        {/* Vitrina dorada unificada con datos del atuendo a la izquierda y recorte del sprite a la derecha */}
        <div className="relative h-[244px] shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[10px] bottom-0 z-0 rounded-[10px] border-2 border-[#8A4A10] bg-[linear-gradient(180deg,#F2CA85_0%,#E6AD57_58%,#D78E34_100%)] p-[3px] shadow-[inset_0_1px_0_rgba(255,244,216,0.6),0_2px_0_#5C2C0C]"
          >
            <div className="h-full w-full rounded-[6px] border border-[#B86F22]/45" />
          </div>

          <div className="relative z-20 flex h-full w-[56%] flex-col justify-between pb-2.5 pl-2.5 pr-1 pt-[16px]">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="mat-wood-dark rounded-[4px] border border-[#8A4A10] px-[6px] py-[2px] text-[9px] font-black uppercase leading-none tracking-[0.1em] text-[#FFD98A] shadow-[0_2px_0_#160702]">
                  Atuendo
                </span>
                <span
                  className={`text-[9.5px] font-black leading-none ${
                    isSelectedEquipped
                      ? 'text-[#14532d]'
                      : isSelectedUnlocked
                      ? 'text-[#046E9E]'
                      : 'text-[#8a1c0b]'
                  }`}
                >
                  {isSelectedEquipped ? 'Equipada' : isSelectedUnlocked ? 'Desbloqueada' : 'Bloqueada'}
                </span>
              </div>

              <p className="font-serif text-[15.5px] font-black leading-[1.08] text-[#552006] drop-shadow-[0_1px_0_rgba(255,242,210,0.85)]">
                {selectedSkin.name}
              </p>
              <p className="text-[9.5px] font-bold leading-tight text-[#6e340c]">{selectedSkin.subtitle}</p>
            </div>

            <div className="rounded-[7px] border border-[#8A5A2B]/55 mat-parchment-inset px-2 py-1.5">
              <p className="text-[9px] font-black leading-[1.25] text-[#7c2d12]">{selectedSkin.bonus}</p>
            </div>

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setSkinIndex((i) => (i - 1 + heroSkins.length) % heroSkins.length);
                }}
                aria-label="Atuendo anterior"
                className="w-7 h-7 rounded-[6px] border-2 border-[#2A1407] mat-brass text-[#240F04] flex items-center justify-center cursor-pointer shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-transform shrink-0"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={3} />
              </button>

              <span className="font-mono tabular-nums text-[10px] font-black text-[#4d2208]">
                {skinIndex + 1} / {heroSkins.length}
              </span>

              <button
                type="button"
                onClick={() => {
                  sound.playSFX('click');
                  setSkinIndex((i) => (i + 1) % heroSkins.length);
                }}
                aria-label="Atuendo siguiente"
                className="w-7 h-7 rounded-[6px] border-2 border-[#2A1407] mat-brass text-[#240F04] flex items-center justify-center cursor-pointer shadow-[0_2px_0_#160702] active:translate-y-0.5 transition-transform shrink-0"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={3} />
              </button>
            </div>
          </div>

          <div className="pointer-events-none absolute right-[2px] top-[-4px] bottom-[2px] w-[46%] z-10 overflow-hidden rounded-br-[8px] pt-[4px]">
            <BlinkingHeroSprite
              rawSrc={selectedSkin?.art ?? rawHeroArt}
              displaySrc={selectedSkinPreview}
              alt={selectedSkin.name}
              className="h-full w-full object-cover object-top drop-shadow-[0_2px_5px_rgba(42,16,4,0.3)] animate-hero-idle-stand"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[10px] z-20 rounded-b-[10px] border-x-2 border-b-2 border-[#8A4A10]"
          />
        </div>

        {/* Selector de atuendos (2x2 cuando hay 4+ skins como Arlem Dragón) */}
        <div
          className={`grid gap-1.5 shrink-0 ${
            heroSkins.length > 3 ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          {heroSkins.map((skin, i) => {
            const selected = i === skinIndex;
            const unlocked = isSkinUnlocked(hero.id, skin.id);
            const equipped = equippedSkinId === skin.id;
            return (
              <button
                key={skin.id}
                type="button"
                title={`${skin.name} · ${equipped ? 'equipada' : unlocked ? 'desbloqueada' : 'bloqueada'}`}
                onClick={() => {
                  sound.playSFX('click');
                  setSkinIndex(i);
                }}
                className={`relative rounded-[7px] border-2 px-1.5 py-1 flex items-center gap-1.5 text-left cursor-pointer transition-all active:scale-95 ${
                  selected
                    ? 'border-[#E5A93B] mat-wood-oak shadow-[0_2px_0_#160702]'
                    : 'border-[#5A3214] mat-wood-dark hover:border-[#A5681F]'
                }`}
              >
                <div className="h-[30px] w-[30px] shrink-0 overflow-hidden rounded-[5px] border border-[#6b3a14] bg-[#120806]">
                  <img
                    src={skin.portrait}
                    alt={skin.name}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover object-top ${unlocked ? '' : 'opacity-65 grayscale-[35%]'}`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[9px] font-black leading-tight text-[#ffe9c2]">
                    {shortSkinLabel(skin)}
                  </p>
                  <p
                    className={`mt-0.5 truncate text-[7.5px] font-bold leading-none ${
                      equipped ? 'text-[#86efac]' : unlocked ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'
                    }`}
                  >
                    {equipped ? 'Equipada' : unlocked ? 'Lista' : 'Bloqueada'}
                  </p>
                </div>
                {equipped ? (
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border border-[#7fe0a3] bg-[#2f7546]">
                    <Check className="h-2.5 w-2.5 text-[#d9ffe6]" strokeWidth={4} />
                  </span>
                ) : !unlocked ? (
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[4px] border border-[#d4764f] bg-[#7a2418]">
                    <Lock className="h-2 w-2 text-[#ffd9c9]" strokeWidth={3} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Historia del atuendo */}
        <div className="rounded-[8px] border border-[#8A5A2B]/65 mat-parchment-inset px-2.5 py-1.5 text-center shrink-0">
          <p className="text-[9.5px] font-semibold leading-[1.28] text-[#40200a] line-clamp-2">
            {selectedSkin.description}
          </p>
        </div>

        {/* Sastrería / Equipamiento */}
        {!isSelectedUnlocked ? (
          selectedSkin.unlockedByEvolution ? (
            <div className="rounded-[8px] border-2 border-[#8A5A2B] mat-parchment-inset px-3 py-2.5 text-center space-y-1 shrink-0">
              <p className="font-serif text-[10px] font-black uppercase tracking-wide text-[#8a1c0b]">
                Skin de Ascensión a SSR
              </p>
              <p className="text-[9.5px] font-bold leading-snug text-[#40200a]">
                Lleva a {hero.name} al máximo (Nv.{maxLevel}, ★5 y Ult.6) y asciéndelo de rareza para desbloquear esta armadura automáticamente.
              </p>
            </div>
          ) : (
          <>
            <BookRibbon title="Materiales necesarios" />
            <div className="flex items-center justify-center gap-2.5 shrink-0">
              {selectedSkin.materials.map((mat) => {
                const have = skinMatHas(mat);
                const enough = have >= mat.count;
                const iconFailed = Boolean(brokenMatIcons[mat.id]);
                return (
                  <button
                    key={`${selectedSkin.id}-${mat.id}`}
                    type="button"
                    onClick={() => {
                      sound.playSFX('click');
                      openItemSource({
                        id: mat.id,
                        name: mat.name,
                        icon: mat.icon,
                        ownedCountOverride: have,
                      });
                    }}
                    title={`${mat.name} · tienes ${have} de ${mat.count} · toca para ver dónde conseguirlo`}
                    className={`relative w-[54px] h-[54px] rounded-[8px] border-2 mat-wood-dark flex flex-col items-center justify-center gap-0.5 shadow-[0_2px_0_#160702] cursor-pointer active:scale-95 transition-transform ${
                      enough ? 'border-[#E5A93B]' : 'border-[#2A1407]'
                    }`}
                  >
                    {iconFailed ? (
                      <div className="h-[54%] flex items-center justify-center">
                        {renderSkinMaterialFallbackIcon(mat.id, !enough)}
                      </div>
                    ) : (
                      <img
                        src={mat.icon}
                        alt={mat.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenMatIcons((prev) => (prev[mat.id] ? prev : { ...prev, [mat.id]: true }))
                        }
                        className={`h-[54%] w-[70%] object-contain ${enough ? '' : 'opacity-40 grayscale'}`}
                      />
                    )}
                    <span
                      className={`font-mono tabular-nums text-[8.5px] font-black leading-none ${
                        enough ? 'text-[#ffe9c2]' : 'text-[#e59a76]'
                      }`}
                    >
                      {Math.min(have, mat.count)}/{mat.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-center shrink-0 pb-0.5">
              <button
                type="button"
                onClick={craftSkin}
                disabled={!canCraftSelected}
                className={`w-[64%] py-2 rounded-[6px] border-2 text-[10.5px] font-black uppercase tracking-[0.08em] transition-transform ${
                  canCraftSelected
                    ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_2px_0_rgba(255,250,220,0.5),0_2px_0_#160702] cursor-pointer active:translate-y-0.5'
                    : 'mat-parchment-inset border-[#7A4A14] text-[#5C3616] opacity-70 cursor-not-allowed'
                }`}
              >
                Fabricar atuendo
              </button>
            </div>
          </>
          )
        ) : isSelectedEquipped ? (
          <>
            <BookRibbon title="Atuendo activo" />
            <div className="rounded-[8px] border border-[#103824]/45 mat-parchment-inset px-3 py-2 text-center shrink-0">
              <p className="text-[9.5px] font-bold leading-snug text-[#14532d]">
                Aspecto activo en combate, pozos, retrato y fichas del héroe.
              </p>
            </div>
            <div className="flex justify-center shrink-0 pb-0.5">
              <div className="mat-emerald w-[64%] py-2 rounded-[6px] border-2 border-[#103824] text-center text-[10.5px] font-black uppercase tracking-[0.08em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#0A2416] flex items-center justify-center gap-1.5">
                <Check className="w-3.5 h-3.5" strokeWidth={3.5} />
                <span>Atuendo equipado</span>
              </div>
            </div>
          </>
        ) : (
          <>
            <BookRibbon title="Atuendo desbloqueado" />
            <div className="rounded-[8px] border border-[#8A5A2B]/65 mat-parchment-inset px-3 py-2 text-center shrink-0">
              <p className="text-[9.5px] font-bold leading-snug text-[#40200a]">
                Listo para equipar: cambia los sprites del libro, retrato y combate.
              </p>
            </div>
            <div className="flex justify-center shrink-0 pb-0.5">
              <button
                type="button"
                onClick={() => handleEquipSkin(selectedSkin.id)}
                className="mat-brass w-[64%] py-2 rounded-[6px] border-2 border-[#2A1407] text-[#2B1204] text-[10.5px] font-black uppercase tracking-[0.08em] shadow-[inset_0_2px_0_rgba(255,250,220,0.5),0_2px_0_#160702] cursor-pointer active:translate-y-0.5 transition-transform"
              >
                Equipar atuendo
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const targetContainer =
    typeof document !== 'undefined'
      ? document.getElementById('game-canvas') || document.body
      : null;

  if (!targetContainer) return null;

  const isBodyPortal = typeof document !== 'undefined' && targetContainer === document.body;

  const bookSurface = (
    <div
      ref={pageCanvasRef}
      style={
        isBodyPortal
          ? {
              width: 407,
              height: 792,
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
            }
          : undefined
      }
      className={
        isBodyPortal
          ? 'relative flex flex-col bg-[#1c0803] shadow-2xl overflow-hidden shrink-0 select-none'
          : 'absolute inset-0 z-[85] flex flex-col bg-[#1c0803] overflow-hidden select-none animate-fade-in'
      }
    >
      {/* Barra superior del juego */}
      <GameHeader onBack={onClose} />

      {/* Barra de navegación superior deslizable de uno en uno mostrando siempre todos los botones visibles al 100% */}
      <div className="relative z-20 flex items-center gap-[2px] px-[4px] py-1 bg-[#240e06] border-b-2 border-[#3d1405]">
        <button
          type="button"
          onClick={() => stepNavOffset(-1)}
          disabled={navOffset <= 0}
          aria-label="Deslizar pestañas a la izquierda"
          className={`h-[26px] w-[15px] shrink-0 rounded-[4px] border flex items-center justify-center transition-all ${
            navOffset > 0
              ? 'mat-wood-oak border-[#8A4A10] text-[#fde68a] cursor-pointer active:scale-95 hover:brightness-110'
              : 'bg-[#1a0a04] border-[#3d1b0a] text-[#6d4525]/45 cursor-default'
          }`}
        >
          <ChevronLeft className="w-3 h-3" strokeWidth={3} />
        </button>

        <div
          onPointerDown={handleNavPointerDown}
          onPointerMove={handleNavPointerMove}
          onPointerUp={finishNavSwipe}
          onPointerCancel={finishNavSwipe}
          onWheel={handleNavWheel}
          className="relative flex-1 min-w-0 overflow-hidden touch-none cursor-grab active:cursor-grabbing"
        >
          <div
            style={{
              transform: `translateX(calc(-${navOffset * (100 / VISIBLE_NAV_TABS)}% + ${navDragPx}px))`,
            }}
            className={`flex items-stretch ${
              isNavDragging ? '' : 'transition-transform duration-200 ease-out'
            }`}
          >
            {PAGES.map((p) => {
              const active = p.id === tab;
              const showUltReadyDot = p.id === 'definitiva' && !isUltMax && heroDupes >= 1;
              return (
                <div
                  key={p.id}
                  style={{ width: `${100 / VISIBLE_NAV_TABS}%` }}
                  className="shrink-0 px-[1.5px]"
                >
                  <button
                    type="button"
                    onClick={() => goTab(p.id)}
                    className={`relative w-full rounded-[4px] border-2 px-[2px] py-[6px] text-[6.8px] font-black uppercase tracking-[0.02em] whitespace-nowrap transition-transform active:translate-y-0.5 cursor-pointer ${
                      active
                        ? 'mat-brass border-[#2A1407] text-[#2B1204] shadow-[inset_0_1px_0_#FDE68A,0_2px_0_#160702]'
                        : 'mat-wood-dark border-[#5A3214] text-[#C8955A] hover:text-[#E8BD7E]'
                    }`}
                  >
                    {p.label}
                    {showUltReadyDot && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-[3px] -right-[2px] h-[6px] w-[6px] rounded-full border border-[#2A1407] bg-[#fde047] shadow-[0_0_5px_#facc15]"
                      />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => stepNavOffset(1)}
          disabled={navOffset >= MAX_NAV_OFFSET}
          aria-label="Deslizar pestañas a la derecha"
          className={`h-[26px] w-[15px] shrink-0 rounded-[4px] border flex items-center justify-center transition-all ${
            navOffset < MAX_NAV_OFFSET
              ? 'mat-wood-oak border-[#8A4A10] text-[#fde68a] cursor-pointer active:scale-95 hover:brightness-110'
              : 'bg-[#1a0a04] border-[#3d1b0a] text-[#6d4525]/45 cursor-default'
          }`}
        >
          <ChevronRight className="w-3 h-3" strokeWidth={3} />
        </button>
      </div>

      {/* Marco exterior de madera del libro + Página abierta de pergamino */}
      <div className="relative flex-1 min-h-0 p-1.5 mat-wood-dark flex flex-col">
        <div className="relative flex-1 min-h-0 rounded-[12px] mat-wood-oak border-2 border-[#160702] p-1 shadow-[inset_0_2px_0_rgba(255,220,160,0.18),0_4px_12px_rgba(0,0,0,0.75)] flex flex-col">
          <div className="relative flex-1 min-h-0 rounded-[8px] mat-parchment bg-[#F4E1C1] border-2 border-[#2A1407] shadow-[inset_8px_0_14px_rgba(120,64,18,0.16),inset_0_2px_0_#FFF6E5] overflow-hidden flex flex-col text-[#2B1003]">
            {/* Doble línea caligráfica + remaches de libro */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[4px] rounded-[5px] border border-[#8A5A2B]/45 z-0"
            />
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#E5A93B] border border-[#2A1407] z-10" />

            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar">
              {tab === 'descripcion' && renderDescripcion()}
              {tab === 'equipo' && renderEquipo()}
              {tab === 'nivel' && renderNivel()}
              {tab === 'despertar' && renderDespertar()}
              {tab === 'definitiva' && renderDefinitiva()}
              {tab === 'skins' && renderSkins()}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de detalles (Pergamino enrollado + distribución vertical limpia con Raza, Caldo de Dragón y 5 estrellas) */}
      {showInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ficha de ${hero.name}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              sound.playSFX('click');
              setShowInfo(false);
            }
          }}
          className="absolute inset-0 z-40 flex items-center justify-center bg-[#140A05]/82 p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[350px] h-[438px] drop-shadow-[0_14px_24px_rgba(0,0,0,0.88)]"
          >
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
                setShowInfo(false);
              }}
              aria-label="Cerrar"
              className="absolute top-[11%] right-[7.4%] z-30 w-8 h-8 cursor-pointer hover:scale-105 active:scale-90 transition-transform"
            >
              <img
                src="/assets/ui/sello_cerrar.webp"
                alt="Cerrar"
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_2px_0_rgba(22,7,2,0.85)]"
              />
            </button>

            <div className="absolute inset-x-[10.4%] top-[12.8%] bottom-[13.2%] flex flex-col justify-center gap-2.5 text-[#240F04]">
              {/* Cabecera centrada: retrato enmarcado en latón + nombre */}
              <div className="flex items-center justify-center gap-2.5 pr-5">
                <div className="w-9 h-9 rounded-lg border-2 border-[#E5A93B] bg-gradient-to-b from-[#fef08a] via-[#E5A93B] to-[#92400e] p-[1.5px] shrink-0 shadow-[0_2px_0_#160702]">
                  <div className="w-full h-full rounded-[6px] border border-[#2A1407] bg-[#FFFAF0] overflow-hidden">
                    <img
                      src={getHeroEffectivePortrait(hero.id, hero.portrait, equippedSkins)}
                      alt={hero.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
                <p className="font-serif text-[14px] font-black uppercase tracking-[0.08em] text-[#3B1805] leading-tight truncate [text-shadow:0_1px_0_rgba(255,248,220,0.75)]">
                  {hero.name}
                </p>
              </div>

              {/* Tarjeta interior en papel cálido con los 4 remaches de latón y filas limpias */}
              <div className="relative rounded-xl bg-[#FFFAF0] border-2 border-[#2A1407] px-4 py-3 shadow-[0_3px_0_#160702,inset_0_1.5px_0_#FFFFFF] space-y-1.5 text-[10.5px]">
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-[5px] h-[5px] rounded-full border border-[#2A1407] bg-gradient-to-br from-[#FEF08A] via-[#E5A93B] to-[#92400E]" />

                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Clase</span>
                  <span className="font-black text-[#240F04]">{hero.heroClass}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Raza</span>
                  <span className="inline-flex items-center gap-1.5 font-black text-[#240F04]">
                    <img
                      src={(HERO_RACE[hero.id] ?? DEFAULT_RACE).icon}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 object-contain shrink-0"
                    />
                    <span>{passive.race}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Atributo</span>
                  <span className="inline-flex items-center gap-1.5 font-black text-[#240F04]">
                    <img
                      src={ATTRIBUTE_ORB[hero.attribute] ?? ATTRIBUTE_ORB.Natural}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 object-contain shrink-0"
                    />
                    <span>{hero.attribute}</span>
                  </span>
                </div>
                {passive.origin && (
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                    <span className="font-serif font-bold text-[#6e3e1b]">Origen</span>
                    <span className="font-black text-[#240F04] text-right truncate max-w-[160px]">{passive.origin}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Alianza</span>
                  <span className="inline-flex items-center gap-1.5 font-black text-[#240F04]">
                    <img
                      src="/assets/ui/alianza_caldo_dragon.webp"
                      alt="Caldo de Dragón"
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 object-contain drop-shadow-[0_1px_1px_rgba(20,7,2,0.55)] shrink-0"
                    />
                    <span>{hero.alliance ?? 'Caldo de Dragón'}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Rareza</span>
                  <span className="px-1.5 py-[1px] rounded border border-[#2A1407] mat-brass text-[#240F04] font-mono font-black text-[9px] shadow-[0_1px_0_#160702]">
                    {hero.rarity}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Nivel</span>
                  <span className="font-mono font-black text-[#240F04]">
                    {level} / {maxLevel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C89F68]/75 pb-1">
                  <span className="font-serif font-bold text-[#6e3e1b]">Estrellas</span>
                  <span className="inline-flex items-center gap-[2px]" aria-label={`${stars} de 5 estrellas`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <img
                        key={i}
                        src={i < stars ? '/assets/ui/estrella_llena.webp' : '/assets/ui/estrella_hueca.webp'}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain drop-shadow-[0_1px_1px_rgba(20,7,2,0.45)]"
                      />
                    ))}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif font-bold text-[#6e3e1b]">Definitiva</span>
                  <span className="font-mono font-black text-[#240F04]">
                    Nv. {ultimateLevel} / {MAX_ULTIMATE_LEVEL}{' '}
                    <span className="text-[#7a4b25] font-bold">({heroDupes} dupes)</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPassiveModal && (
        <ExclusivePassiveModal
          hero={{
            id: hero.id,
            name: hero.name,
            portrait: getHeroEffectivePortrait(
              hero.id,
              hero.id === 'mongraal' ? MONGRAAL_PORTRAIT_URL : hero.portrait,
              equippedSkins
            ),
            heroClass: hero.heroClass,
            attribute: hero.attribute,
            alliance: hero.alliance,
          }}
          isLocked={!isHeroPassiveUnlocked(hero.id)}
          heroLevel={level}
          onStartPassiveTrial={() => {
            sound.playSFX('click');
            setShowPassiveModal(false);
            if (hero.id === 'perseo') {
              onClose();
              navigateTo('quest');
              setActiveQuestTome(PERSEO_QUEST_TOME_ID);
              setActiveQuestChapter(1);
              return;
            }
            setSelectedCombatMissionId(`passive_trial:${hero.id}:${level}`);
            onClose();
            setCurrentTab('combat');
          }}
          portalTarget={pageCanvasRef.current}
          onClose={() => setShowPassiveModal(false)}
        />
      )}
    </div>
  );

  return createPortal(
    isBodyPortal ? (
      <div className="fixed inset-0 z-[85] w-full h-full bg-[#0a0402] flex items-center justify-center p-0 select-none overflow-hidden animate-fade-in">
        {bookSurface}
      </div>
    ) : (
      bookSurface
    ),
    targetContainer
  );
};
