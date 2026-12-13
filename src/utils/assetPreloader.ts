import { ALL_CURTAIN_ASSETS, PRIORITY_CURTAIN_ASSETS } from '../data/curtainThemes';
import { INITIAL_HEROES, STARTER_HERO_IDS } from '../data/heroesData';
import { preloadImageBatch, preloadImageUrls } from './imageLoader';

/**
 * Tier 0: Critical first-screen & persistent HUD images preloaded + decoded during TitleLoadingScreen
 * so entering the game and switching to primary tabs renders in 0ms with zero pop-in.
 */
export const TIER0_CRITICAL_ASSETS: string[] = [
  // Persistent Header & Footer
  '/assets/items/banner_superior_base.webp',
  '/assets/items/baarra_abajo.webp',
  '/assets/items/draw_nav_btn_v2.webp',
  '/assets/items/options_nav_btn_v2.webp',
  '/assets/items/quest_nav_btn_v2.webp',
  '/assets/items/recurso_2_4x_ui.webp',
  '/assets/items/recurso_3_4x_ui.webp',
  '/assets/items/santuario.webp',
  // Main Tab Backgrounds
  '/assets/items/heroes_screen_bg_v2.webp',
  '/assets/items/heroes_ledger_panel_v2.webp',
  '/assets/items/shop_board_quest_v17.webp',
  '/assets/items/party_selection_bg_v2.webp',
  '/assets/items/quest_library_bg_v2.webp',
  '/src/assets/images/inventory_shelf_cabinet_bg_1795629994281.jpg',
  '/src/assets/images/potion_apothecary_bg.webp',
  // Santuario Home Screen
  '/assets/aistudio/image_159218c1.webp',
  '/assets/backgrounds/icespear SANTUARIO BUTTON.webp',
  '/assets/backgrounds/icespear_luces.webp',
  '/src/assets/images/santuario_iso_terrain_1796823359517.jpg',
  '/src/assets/images/santuario_bldg_castle_1796823360335.jpg',
  '/src/assets/images/santuario_bldg_tavern_1796823360792.jpg',
  '/src/assets/images/santuario_bldg_forge_1796823361691.jpg',
  '/src/assets/images/santuario_bldg_mana_mine_1796823363358.jpg',
  '/src/assets/images/santuario_bldg_barracks_1796823362999.jpg',
  '/assets/items/Inventary_Button.webp',
  '/assets/items/WORLD BUTTON.webp',
  '/assets/ui/rates_parchment_scroll.webp',
  '/assets/ui/sello_cerrar.webp',
  // Priority Transition Curtains
  ...PRIORITY_CURTAIN_ASSETS,
  // Starter Hero Portraits
  ...INITIAL_HEROES.filter((h) => STARTER_HERO_IDS.includes(h.id)).map((h) => h.portrait),
];

/**
 * Tier 1: All remaining hero portraits, transition curtains, and quest chapter backdrops.
 * Decoded smoothly in the background right after entering the game.
 */
export const TIER1_CORE_ASSETS: string[] = [
  ...ALL_CURTAIN_ASSETS,
  ...INITIAL_HEROES.map((h) => h.portrait).filter(Boolean),
  '/src/assets/images/quest_bg_icespear_1795641363242.jpg',
  '/src/assets/images/quest_bg_santuario_v5_1795636992891.jpg',
  '/src/assets/images/quest_bg_barracon_v2_1795636861960.jpg',
  '/src/assets/images/quest_bg_hielo_v2_1795636860672.jpg',
  '/src/assets/images/quest_bg_mansion_v2_1795636838900.jpg',
  '/src/assets/images/quest_bg_mercado_v5_1795636959472.jpg',
  '/src/assets/images/quest_bg_minas_v2_1795636859956.jpg',
  '/src/assets/images/quest_bg_suenos_v2_1795636859789.jpg',
  '/assets/items/CANDADO.webp',
  '/assets/items/cofre_abierto.webp',
  '/assets/items/cofre_cerrado.webp',
  '/assets/items/estrella_bronce.webp',
  '/assets/items/estrella_mejora.webp',
  '/assets/items/fragmento_astral.webp',
  '/assets/items/gema_del_recuerdo.webp',
  '/assets/items/moneda_de_moonhaven.webp',
];

/**
 * Tier 2: Hero splash/banner art warmed up at low priority after Tier 1.
 */
export const TIER2_HERO_BANNERS: string[] = INITIAL_HEROES.map((h) => h.backgroundArt).filter(
  (u): u is string => Boolean(u)
);

let coreChunksPrefetched = false;

/**
 * Silently prefetches the most-visited lazy JS view chunks on idle so tab transitions
 * never pause waiting for code chunks to download or parse.
 */
export const prefetchCoreViewChunks = () => {
  if (coreChunksPrefetched) return;
  coreChunksPrefetched = true;

  const loaders: Array<() => Promise<unknown>> = [
    () => import('../components/HeroesView'),
    () => import('../components/GachaView'),
    () => import('../components/ShopView'),
    () => import('../components/InventoryView'),
    () => import('../components/ForgeView'),
    () => import('../components/TavernView'),
    () => import('../components/WorldMapView'),
    () => import('../components/PartySelectionView'),
    () => import('../components/CombatView'),
    () => import('../components/PlanesView'),
  ];

  let idx = 0;
  const runNext = () => {
    if (idx >= loaders.length) return;
    const loader = loaders[idx++];
    loader()
      .catch(() => undefined)
      .finally(() => {
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          (
            window as unknown as {
              requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
            }
          ).requestIdleCallback(runNext, { timeout: 600 });
        } else {
          globalThis.setTimeout(runNext, 80);
        }
      });
  };

  window.setTimeout(runNext, 400);
};

/**
 * Preloads & decodes Tier 0 critical assets during the Title Loading Screen
 * (bounded by timeoutMs so the title screen is always fast and snappy).
 */
export const preloadBootAssets = (timeoutMs = 1800): Promise<void> => {
  return preloadImageUrls(TIER0_CRITICAL_ASSETS, {
    priority: 'high',
    decode: true,
    timeoutMs,
  });
};

/**
 * Starts background tiered warm-up for all menus, portraits, curtains, and hero art.
 * Returns a cleanup callback.
 */
export const startBackgroundAssetWarmup = (): (() => void) => {
  const cancelTier0 = preloadImageBatch(TIER0_CRITICAL_ASSETS, { priority: 'high', decode: true });

  let cancelTier1: (() => void) | null = null;
  let cancelTier2: (() => void) | null = null;

  const t1 = window.setTimeout(() => {
    cancelTier1 = preloadImageBatch(TIER1_CORE_ASSETS, { priority: 'low', decode: true });
    prefetchCoreViewChunks();
  }, 350);

  const t2 = window.setTimeout(() => {
    cancelTier2 = preloadImageBatch(TIER2_HERO_BANNERS, { priority: 'low', decode: true });
  }, 2200);

  return () => {
    window.clearTimeout(t1);
    window.clearTimeout(t2);
    cancelTier0();
    cancelTier1?.();
    cancelTier2?.();
  };
};
