import type React from 'react';

import curtainSantuarioCartoon from '../assets/images/detail_curtain_santuario_1795787103598.jpg';
import curtainOrderCartoon from '../assets/images/detail_curtain_order_1795787104874.jpg';

import propShopDoor from '../assets/images/transition_shop_door_v3.jpg';
import propTavernDoorCartoon from '../assets/images/cartoon_door_tavern_1795786641045.jpg';
import propInventoryDoorCartoon from '../assets/images/detail_door_inventory_1795787104631.jpg';
import propForgeGateCartoon from '../assets/images/detail_gate_forge_1795787107818.jpg';
import propCombatGateCartoon from '../assets/images/detail_gate_combat_1795787109576.jpg';
import propQuestScrollCartoon from '../assets/images/detail_scroll_quest_1795787173673.jpg';
import propWorldChartCartoon from '../assets/images/detail_chart_world_1795787108035.jpg';
import propPotionsCabinetCartoon from '../assets/images/cartoon_cabinet_potions_1795786645453.jpg';
import propHeroesMechDoorCartoon from '../assets/images/detail_mech_door_heroes_1795787595016.jpg';
import propGachaPortalCartoon from '../assets/images/detail_gate_gacha_1795787106869.jpg';
import propStoryTomeCartoon from '../assets/images/detail_tome_story_1795787109219.jpg';

export type CurtainTransitionStyle =
  | 'curtains'
  | 'drop_gate'
  | 'vault_doors'
  | 'diagonal_slash'
  | 'mechanical_vault'
  | 'scroll_unfurl'
  | 'quest_seal_scroll'
  | 'clamp_shutters'
  | 'astral_iris'
  | 'guild_banner_fan';

export interface CurtainMenuTheme {
  id: string;
  transitionStyle: CurtainTransitionStyle;
  leftArt: string;
  rightArt: string;
  mirrorRight: boolean;
  headerVariant?: 'santuario' | 'order';
  headerArt?: string;
  headerImgStyle?: React.CSSProperties;
  medallionArt?: string;
  medallionScale: number;
  medallionIsTransparentPng?: boolean;
  hideMedallion?: boolean;
  fallbackFabricColor: string;
  seamColor: string;
  seamShadow: string;
  haloBg: string;
  moteColors: [string, string, string];
}

const SANTUARIO_THEME: CurtainMenuTheme = {
  id: 'santuario',
  transitionStyle: 'curtains',
  leftArt: curtainSantuarioCartoon,
  rightArt: curtainSantuarioCartoon,
  mirrorRight: true,
  headerVariant: 'santuario',
  medallionScale: 1,
  hideMedallion: true,
  fallbackFabricColor: '#8B1A1F',
  seamColor: '#FDE047',
  seamShadow: 'none',
  haloBg: 'bg-[#F59E0B]',
  moteColors: ['#FDE047', '#FEF08A', '#F97316'],
};

const QUEST_THEME: CurtainMenuTheme = {
  id: 'quest',
  transitionStyle: 'quest_seal_scroll',
  leftArt: propQuestScrollCartoon,
  rightArt: propQuestScrollCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: true,
  fallbackFabricColor: '#E5CFA0',
  seamColor: '#38BDF8',
  seamShadow: 'none',
  haloBg: 'bg-[#38BDF8]',
  moteColors: ['#BAE6FD', '#38BDF8', '#FFFFFF'],
};

const HEROES_THEME: CurtainMenuTheme = {
  id: 'heroes',
  transitionStyle: 'mechanical_vault',
  leftArt: propHeroesMechDoorCartoon,
  rightArt: propHeroesMechDoorCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: true,
  fallbackFabricColor: '#25354C',
  seamColor: '#60A5FA',
  seamShadow: 'none',
  haloBg: 'bg-[#3B82F6]',
  moteColors: ['#93C5FD', '#FACC15', '#38BDF8'],
};

const GACHA_THEME: CurtainMenuTheme = {
  id: 'gacha',
  transitionStyle: 'astral_iris',
  leftArt: propGachaPortalCartoon,
  rightArt: propGachaPortalCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#39325A',
  seamColor: '#67E8F9',
  seamShadow: 'none',
  haloBg: 'bg-[#38BDF8]',
  moteColors: ['#67E8F9', '#FDE047', '#A78BFA'],
};

const SHOP_THEME: CurtainMenuTheme = {
  id: 'shop',
  transitionStyle: 'vault_doors',
  leftArt: propShopDoor,
  rightArt: propShopDoor,
  mirrorRight: true,
  medallionScale: 1,
  hideMedallion: true,
  fallbackFabricColor: '#5a260c',
  seamColor: '#FACC15',
  seamShadow: 'none',
  haloBg: 'bg-[#FACC15]',
  moteColors: ['#FEF08A', '#FACC15', '#F59E0B'],
};

const FORGE_THEME: CurtainMenuTheme = {
  id: 'forge',
  transitionStyle: 'drop_gate',
  leftArt: propForgeGateCartoon,
  rightArt: propForgeGateCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#3A424D',
  seamColor: '#FB923C',
  seamShadow: 'none',
  haloBg: 'bg-[#F97316]',
  moteColors: ['#FDBA74', '#FB923C', '#FDE047'],
};

const POTIONS_THEME: CurtainMenuTheme = {
  id: 'potions',
  transitionStyle: 'clamp_shutters',
  leftArt: propPotionsCabinetCartoon,
  rightArt: propPotionsCabinetCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#1E5B4D',
  seamColor: '#4ADE80',
  seamShadow: 'none',
  haloBg: 'bg-[#22C55E]',
  moteColors: ['#86EFAC', '#C084FC', '#4ADE80'],
};

const TAVERN_THEME: CurtainMenuTheme = {
  id: 'tavern',
  transitionStyle: 'vault_doors',
  leftArt: propTavernDoorCartoon,
  rightArt: propTavernDoorCartoon,
  mirrorRight: true,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#6D3418',
  seamColor: '#FDE047',
  seamShadow: 'none',
  haloBg: 'bg-[#F59E0B]',
  moteColors: ['#FDE68A', '#FDBA74', '#FEF08A'],
};

const COOKING_THEME: CurtainMenuTheme = {
  ...TAVERN_THEME,
  id: 'cooking',
};

const WORLD_THEME: CurtainMenuTheme = {
  id: 'world',
  transitionStyle: 'scroll_unfurl',
  leftArt: propWorldChartCartoon,
  rightArt: propWorldChartCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#2B838E',
  seamColor: '#FACC15',
  seamShadow: 'none',
  haloBg: 'bg-[#2DD4BF]',
  moteColors: ['#FDE047', '#99F6E4', '#F59E0B'],
};

const COMBAT_THEME: CurtainMenuTheme = {
  id: 'combat',
  transitionStyle: 'drop_gate',
  leftArt: propCombatGateCartoon,
  rightArt: propCombatGateCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#3B424D',
  seamColor: '#F87171',
  seamShadow: 'none',
  haloBg: 'bg-[#EF4444]',
  moteColors: ['#FCA5A5', '#FB923C', '#FDE047'],
};

const INVENTORY_THEME: CurtainMenuTheme = {
  id: 'inventory',
  transitionStyle: 'vault_doors',
  leftArt: propInventoryDoorCartoon,
  rightArt: propInventoryDoorCartoon,
  mirrorRight: true,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#5B2B13',
  seamColor: '#FACC15',
  seamShadow: 'none',
  haloBg: 'bg-[#EAB308]',
  moteColors: ['#FDE047', '#FACC15', '#4ADE80'],
};

const ORDER_THEME: CurtainMenuTheme = {
  id: 'order',
  transitionStyle: 'curtains',
  leftArt: curtainOrderCartoon,
  rightArt: curtainOrderCartoon,
  mirrorRight: true,
  headerVariant: 'order',
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#481E73',
  seamColor: '#FACC15',
  seamShadow: 'none',
  haloBg: 'bg-[#A855F7]',
  moteColors: ['#FEF08A', '#E9D5FF', '#FACC15'],
};

const STORY_THEME: CurtainMenuTheme = {
  id: 'story',
  transitionStyle: 'scroll_unfurl',
  leftArt: propStoryTomeCartoon,
  rightArt: propStoryTomeCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: false,
  fallbackFabricColor: '#F0DEC0',
  seamColor: '#FACC15',
  seamShadow: 'none',
  haloBg: 'bg-[#F59E0B]',
  moteColors: ['#FDE68A', '#FCA5A5', '#FACC15'],
};

const SOCIAL_THEME: CurtainMenuTheme = {
  id: 'social',
  transitionStyle: 'guild_banner_fan',
  leftArt: '/assets/backgrounds/social_hall_bg.webp',
  rightArt: '/assets/backgrounds/social_hall_bg.webp',
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: true,
  fallbackFabricColor: '#1E3A8A',
  seamColor: '#FDE047',
  seamShadow: 'none',
  haloBg: 'bg-[#3B82F6]',
  moteColors: ['#FDE047', '#60A5FA', '#F59E0B'],
};

const MAILBOX_THEME: CurtainMenuTheme = {
  id: 'mailbox',
  transitionStyle: 'scroll_unfurl',
  leftArt: propQuestScrollCartoon,
  rightArt: propQuestScrollCartoon,
  mirrorRight: false,
  medallionScale: 1,
  hideMedallion: true,
  fallbackFabricColor: '#7F1D1D',
  seamColor: '#FDE047',
  seamShadow: 'none',
  haloBg: 'bg-[#DC2626]',
  moteColors: ['#FCA5A5', '#FDE047', '#F59E0B'],
};

const TAB_TO_THEME: Record<string, CurtainMenuTheme> = {
  santuario: SANTUARIO_THEME,
  camp: SANTUARIO_THEME,
  quest: QUEST_THEME,
  heroes: HEROES_THEME,
  party: HEROES_THEME,
  draw: GACHA_THEME,
  gacha: GACHA_THEME,
  shop: SHOP_THEME,
  auction: SHOP_THEME,
  forge: FORGE_THEME,
  potions: POTIONS_THEME,
  tavern: TAVERN_THEME,
  drinking_contest: TAVERN_THEME,
  cooking: COOKING_THEME,
  world: WORLD_THEME,
  planes: WORLD_THEME,
  patrol: WORLD_THEME,
  combat: COMBAT_THEME,
  door_breach: COMBAT_THEME,
  pits: COMBAT_THEME,
  inventory: INVENTORY_THEME,
  order: ORDER_THEME,
  clan: ORDER_THEME,
  social: SOCIAL_THEME,
  friends: SOCIAL_THEME,
  mailbox: MAILBOX_THEME,
  story: STORY_THEME,
};

export const getCurtainThemeForTab = (tab: string): CurtainMenuTheme => {
  return TAB_TO_THEME[tab] ?? SANTUARIO_THEME;
};

export const PRIORITY_CURTAIN_ASSETS: string[] = Array.from(
  new Set(
    [
      SANTUARIO_THEME.leftArt,
      QUEST_THEME.leftArt,
      HEROES_THEME.leftArt,
      '/assets/aistudio/LOGO_MOONHAVEN_b955d1a3.webp',
      GACHA_THEME.leftArt,
      SHOP_THEME.leftArt,
    ].filter((x): x is string => Boolean(x))
  )
);

export const ALL_CURTAIN_ASSETS = Array.from(
  new Set(
    Object.values(TAB_TO_THEME).flatMap((t) =>
      [t.leftArt, t.rightArt].filter((x): x is string => Boolean(x))
    )
  )
);
