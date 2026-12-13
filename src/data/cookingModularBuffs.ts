import type { CombatConsumableBuffType, CombatConsumableDefinition } from '../types/combatConsumables';

export interface IngredientModularBonus {
  name: string;
  atkPct?: number;
  defPct?: number;
  critRatePct?: number;
  critDmgPct?: number;
  immediateHeal?: number;
  regenPerTurn?: number;
  shieldHp?: number;
  lifestealPct?: number;
  ultOrbs?: number;
  goldPct?: number;
  evadeNextHit?: boolean;
  purifyDebuffs?: boolean;
  pierceDefense?: boolean;
}

export const INGREDIENT_MODULAR_BONUSES: Record<string, IngredientModularBonus> = {
  // --- CARNES ---
  ing_pollo_calidad: {
    name: 'Pollo de Corral',
    atkPct: 8,
    immediateHeal: 10,
  },
  ing_carne_roja: {
    name: 'Carne Glacial',
    atkPct: 12,
    defPct: 5,
  },
  ing_carne_ahumada: {
    name: 'Carne Seca Curada',
    atkPct: 8,
    regenPerTurn: 4,
  },
  ing_lomo_jabali: {
    name: 'Chuletón de Jabalí',
    atkPct: 12,
    critRatePct: 8,
  },

  // --- VERDURAS ---
  ing_ajo_silvestre: {
    name: 'Ajo Silvestre',
    immediateHeal: 10,
    purifyDebuffs: true,
  },
  ing_patata_montana: {
    name: 'Patata de Icespear',
    immediateHeal: 15,
    defPct: 6,
  },
  ing_hortalizas_huerto: {
    name: 'Hortalizas de Huerto',
    immediateHeal: 12,
    regenPerTurn: 4,
  },
  ing_setas_cueva: {
    name: 'Setas de las Minas',
    immediateHeal: 15,
    lifestealPct: 8,
  },

  // --- FRUTAS ---
  ing_manzana_roja: {
    name: 'Manzana de Huerta',
    immediateHeal: 14,
    regenPerTurn: 4,
  },
  ing_fresas_bosque: {
    name: 'Fresas Silvestres',
    lifestealPct: 8,
    critRatePct: 8,
  },
  ing_limon_dorado: {
    name: 'Limón Aromático',
    purifyDebuffs: true,
    ultOrbs: 1,
  },
  ing_bayas_heladas: {
    name: 'Arándanos y Moras',
    regenPerTurn: 7,
    pierceDefense: true,
  },

  // --- HARINAS & GRANOS ---
  ing_harina_trigo: {
    name: 'Harina de Trigo',
    shieldHp: 10,
    defPct: 5,
  },
  ing_pan_rustico: {
    name: 'Pan Rústico',
    ultOrbs: 1,
    immediateHeal: 8,
  },
  ing_arroz_grano: {
    name: 'Arroz de Montaña',
    ultOrbs: 1,
    atkPct: 6,
  },
  ing_masa_madre: {
    name: 'Masa Madre Fermentada',
    shieldHp: 15,
    atkPct: 8,
  },

  // --- LÁCTEOS & HUEVOS ---
  ing_queso_cabra: {
    name: 'Queso Madurado',
    defPct: 10,
    shieldHp: 12,
  },
  ing_leche_fresca: {
    name: 'Jarra de Leche',
    immediateHeal: 15,
    regenPerTurn: 4,
  },
  ing_mantequilla_salada: {
    name: 'Mantequilla Salada',
    atkPct: 8,
    critDmgPct: 10,
  },
  ing_huevos_corral: {
    name: 'Huevos de Granja',
    critRatePct: 8,
    immediateHeal: 10,
  },

  // --- ESPECIAS & CONDIMENTOS ---
  ing_especias_dragon: {
    name: 'Especias de Dragón',
    atkPct: 10,
    critDmgPct: 15,
  },
  ing_sal_glacial: {
    name: 'Sal Marina Glacial',
    goldPct: 8,
    purifyDebuffs: true,
  },
  ing_hierbas_bosque: {
    name: 'Hierbas del Bosque',
    regenPerTurn: 6,
    defPct: 5,
  },
  ing_pimienta_negra: {
    name: 'Pimienta Negra',
    critRatePct: 8,
    pierceDefense: true,
  },
  ing_azucar: {
    name: 'Azúcar',
    ultOrbs: 1,
    immediateHeal: 8,
  },
  ing_canela: {
    name: 'Canela',
    regenPerTurn: 6,
    ultOrbs: 1,
  },

  // --- PESCADOS ---
  ing_salmon_helado: {
    name: 'Salmón del Río Helado',
    atkPct: 10,
    critRatePct: 10,
  },
  ing_trucha_arroyo: {
    name: 'Trucha Plateada',
    critRatePct: 8,
    regenPerTurn: 5,
  },
  ing_cangrejo_cueva: {
    name: 'Cangrejo de Cueva',
    defPct: 12,
    shieldHp: 18,
  },

  // --- MONSTRUOS ---
  ing_carne_devorador: {
    name: 'Carne de Devorador',
    atkPct: 16,
    pierceDefense: true,
  },
  ing_larvas_araknoide: {
    name: 'Larvas de Araknoide',
    immediateHeal: 20,
    critRatePct: 10,
  },
  ing_huevos_araknoide: {
    name: 'Huevos de Araknoide',
    critRatePct: 12,
    evadeNextHit: true,
  },
  ing_bichos_tesoro: {
    name: 'Bichos del Tesoro',
    goldPct: 15,
    lifestealPct: 10,
  },
  ing_orejas_goblin: {
    name: 'Orejas de Goblin',
    goldPct: 20,
  },
};

export interface ModularDishBuff {
  buffBadge: string;
  buffDescription: string;
  foodBuffType: CombatConsumableBuffType;
  atkMultiplier?: number;
  defMultiplier?: number;
  shieldHp?: number;
  immediateHeal?: number;
  regenPerTurn?: number;
  ultGaugeBonus?: number;
  critRateBonus?: number;
  critDamageBonus?: number;
  pierceDefense?: boolean;
  evadeNextHit?: boolean;
  purifyDebuffs?: boolean;
  lifestealRate?: number;
  goldXpMultiplier?: number;
}

function formatBonusInline(bonus: IngredientModularBonus, count = 1): string {
  const parts: string[] = [];
  if (bonus.atkPct) parts.push(`+${bonus.atkPct * count}% ATK`);
  if (bonus.defPct) parts.push(`+${bonus.defPct * count}% DEF`);
  if (bonus.critRatePct) parts.push(`+${bonus.critRatePct * count}% CRIT`);
  if (bonus.critDmgPct) parts.push(`+${bonus.critDmgPct * count}% Daño Crít.`);
  if (bonus.immediateHeal) parts.push(`+${bonus.immediateHeal * count} PV`);
  if (bonus.regenPerTurn) parts.push(`+${bonus.regenPerTurn * count} Regen`);
  if (bonus.shieldHp) parts.push(`+${bonus.shieldHp * count} Escudo`);
  if (bonus.lifestealPct) parts.push(`+${bonus.lifestealPct * count}% Robo Vida`);
  if (bonus.ultOrbs) {
    const orbs = bonus.ultOrbs * count;
    parts.push(`+${orbs} ${orbs === 1 ? 'Orbe Ulti' : 'Orbes Ulti'}`);
  }
  if (bonus.goldPct) parts.push(`+${bonus.goldPct * count}% Oro`);
  if (bonus.pierceDefense) parts.push('Perforación 50%');
  if (bonus.evadeNextHit) parts.push('Evasión');
  if (bonus.purifyDebuffs) parts.push('Purifica');
  return parts.join(', ');
}

export function formatIngredientBonus(ingredientId: string, count = 1): string {
  const bonus = INGREDIENT_MODULAR_BONUSES[ingredientId];
  if (!bonus) return '';
  return formatBonusInline(bonus, count);
}

export function computeModularDishBuff(ingredientIds: string[]): ModularDishBuff {
  let atkPct = 0;
  let defPct = 0;
  let critRatePct = 0;
  let critDmgPct = 0;
  let immediateHeal = 0;
  let regenPerTurn = 0;
  let shieldHp = 0;
  let lifestealPct = 0;
  let ultOrbs = 0;
  let goldPct = 0;
  let evadeNextHit = false;
  let purifyDebuffs = false;
  let pierceDefense = false;

  const groupedCounts = new Map<string, number>();

  for (const rawId of ingredientIds) {
    const bonus = INGREDIENT_MODULAR_BONUSES[rawId];
    if (!bonus) continue;
    groupedCounts.set(rawId, (groupedCounts.get(rawId) || 0) + 1);

    atkPct += bonus.atkPct || 0;
    defPct += bonus.defPct || 0;
    critRatePct += bonus.critRatePct || 0;
    critDmgPct += bonus.critDmgPct || 0;
    immediateHeal += bonus.immediateHeal || 0;
    regenPerTurn += bonus.regenPerTurn || 0;
    shieldHp += bonus.shieldHp || 0;
    lifestealPct += bonus.lifestealPct || 0;
    ultOrbs += bonus.ultOrbs || 0;
    goldPct += bonus.goldPct || 0;
    if (bonus.evadeNextHit) evadeNextHit = true;
    if (bonus.purifyDebuffs) purifyDebuffs = true;
    if (bonus.pierceDefense) pierceDefense = true;
  }

  // Caps saludables para balance de combate
  const cappedDefPct = Math.min(45, defPct);
  const cappedCritRatePct = Math.min(75, critRatePct);
  const cappedLifestealPct = Math.min(45, lifestealPct);
  const cappedUltOrbs = Math.min(4, ultOrbs);

  const badgeParts: string[] = [];
  if (atkPct > 0) badgeParts.push(`+${atkPct}% ATK`);
  if (cappedDefPct > 0) badgeParts.push(`+${cappedDefPct}% DEF`);
  if (cappedCritRatePct > 0) badgeParts.push(`+${cappedCritRatePct}% CRIT`);
  if (critDmgPct > 0) badgeParts.push(`+${critDmgPct}% DAÑO CRIT`);
  if (immediateHeal > 0) badgeParts.push(`+${immediateHeal} PV`);
  if (regenPerTurn > 0) badgeParts.push(`+${regenPerTurn} REGEN`);
  if (shieldHp > 0) badgeParts.push(`+${shieldHp} ESCUDO`);
  if (cappedLifestealPct > 0) badgeParts.push(`+${cappedLifestealPct}% ROBO VIDA`);
  if (cappedUltOrbs > 0) {
    badgeParts.push(`+${cappedUltOrbs} ${cappedUltOrbs === 1 ? 'ORBE ULTI' : 'ORBES ULTI'}`);
  }
  if (goldPct > 0) badgeParts.push(`+${goldPct}% ORO`);
  if (pierceDefense) badgeParts.push('PERFORACIÓN');
  if (evadeNextHit) badgeParts.push('EVASIÓN');
  if (purifyDebuffs) badgeParts.push('PURIFICA');

  const buffBadge = badgeParts.length > 0 ? badgeParts.join(' · ') : '+15% ATK & DEF';

  const totalTextParts: string[] = [];
  if (atkPct > 0) totalTextParts.push(`+${atkPct}% Ataque`);
  if (cappedDefPct > 0) totalTextParts.push(`+${cappedDefPct}% Defensa`);
  if (cappedCritRatePct > 0) totalTextParts.push(`+${cappedCritRatePct}% Crítico`);
  if (critDmgPct > 0) totalTextParts.push(`+${critDmgPct}% Daño Crítico`);
  if (immediateHeal > 0) totalTextParts.push(`+${immediateHeal} PV al instante`);
  if (regenPerTurn > 0) totalTextParts.push(`+${regenPerTurn} PV por turno`);
  if (shieldHp > 0) totalTextParts.push(`Escudo de ${shieldHp} PV`);
  if (cappedLifestealPct > 0) totalTextParts.push(`${cappedLifestealPct}% Robo de Vida`);
  if (cappedUltOrbs > 0) {
    totalTextParts.push(`+${cappedUltOrbs} ${cappedUltOrbs === 1 ? 'Orbe Definitivo' : 'Orbes Definitivos'}`);
  }
  if (goldPct > 0) totalTextParts.push(`+${goldPct}% Oro al vencer`);
  if (pierceDefense) totalTextParts.push('Perforación 50%');
  if (evadeNextHit) totalTextParts.push('Evasión del primer golpe');
  if (purifyDebuffs) totalTextParts.push('Purifica alteraciones');

  const breakdownParts: string[] = [];
  groupedCounts.forEach((count, ingId) => {
    const bonus = INGREDIENT_MODULAR_BONUSES[ingId];
    if (!bonus) return;
    const prefix = count > 1 ? `${bonus.name} ×${count}` : bonus.name;
    breakdownParts.push(`${prefix} (${formatBonusInline(bonus, count)})`);
  });

  const buffDescription =
    totalTextParts.length > 0
      ? `Efecto total: ${totalTextParts.join(', ')}. Aporte modular: ${breakdownParts.join(' + ')}.`
      : 'Receta equilibrada de la taberna: otorga +15% de ataque y defensa en combate.';

  let foodBuffType: CombatConsumableBuffType = 'atk_boost';
  if (evadeNextHit) foodBuffType = 'evasion';
  else if (cappedUltOrbs > 0) foodBuffType = 'ultimate_gauge';
  else if (pierceDefense) foodBuffType = 'pierce';
  else if (cappedCritRatePct >= 10 || critDmgPct >= 15) foodBuffType = 'crit_boost';
  else if (cappedLifestealPct > 0) foodBuffType = 'lifesteal';
  else if (shieldHp > 0 || cappedDefPct >= 12) foodBuffType = 'def_shield';
  else if (immediateHeal >= 20 || regenPerTurn >= 6) foodBuffType = 'hp_regen';
  else if (goldPct >= 10) foodBuffType = 'fortune';

  return {
    buffBadge,
    buffDescription,
    foodBuffType,
    atkMultiplier: atkPct > 0 ? Number((1 + atkPct / 100).toFixed(2)) : undefined,
    defMultiplier: cappedDefPct > 0 ? Number((1 - cappedDefPct / 100).toFixed(2)) : undefined,
    shieldHp: shieldHp > 0 ? shieldHp : undefined,
    immediateHeal: immediateHeal > 0 ? immediateHeal : undefined,
    regenPerTurn: regenPerTurn > 0 ? regenPerTurn : undefined,
    ultGaugeBonus: cappedUltOrbs > 0 ? cappedUltOrbs : undefined,
    critRateBonus: cappedCritRatePct > 0 ? Number((cappedCritRatePct / 100).toFixed(2)) : undefined,
    critDamageBonus: critDmgPct > 0 ? Number((critDmgPct / 100).toFixed(2)) : undefined,
    pierceDefense: pierceDefense || undefined,
    evadeNextHit: evadeNextHit || undefined,
    purifyDebuffs: purifyDebuffs || undefined,
    lifestealRate: cappedLifestealPct > 0 ? Number((cappedLifestealPct / 100).toFixed(2)) : undefined,
    goldXpMultiplier: goldPct > 0 ? Number((1 + goldPct / 100).toFixed(2)) : undefined,
  };
}

/**
 * Extrae de 1 a 3 IDs de ingredientes de un plato cocinado en el Fogón (`food_ing_...` o `rec_...`).
 */
export function parseCookedDishIngredientIds(itemId: string): string[] | null {
  if (!itemId) return null;
  let rawKey = '';
  if (itemId.startsWith('food_ing_')) {
    rawKey = itemId.slice('food_'.length);
  } else if (itemId.startsWith('rec_ing_')) {
    rawKey = itemId.slice('rec_'.length);
  } else {
    return null;
  }

  const parts = rawKey.split('__').filter(Boolean);
  if (parts.length < 1 || parts.length > 3) return null;
  if (parts.some((id) => !INGREDIENT_MODULAR_BONUSES[id])) return null;
  return parts;
}

export function buildModularCombatConsumable(
  itemId: string,
  itemName: string,
  ingredientIds: string[]
): CombatConsumableDefinition {
  const mod = computeModularDishBuff(ingredientIds);
  return {
    id: itemId,
    name: itemName || 'Plato del Fogón',
    foodEffectTitle: `🍲 ${itemName || 'Banquete Modular'} (${mod.buffBadge})`,
    foodEffectBadge: mod.buffBadge,
    foodBuffType: mod.foodBuffType,
    detailedEffect: mod.buffDescription,
    atkMultiplier: mod.atkMultiplier,
    defMultiplier: mod.defMultiplier,
    shieldHp: mod.shieldHp,
    immediateHeal: mod.immediateHeal,
    regenPerTurn: mod.regenPerTurn,
    ultGaugeBonus: mod.ultGaugeBonus,
    critRateBonus: mod.critRateBonus,
    critDamageBonus: mod.critDamageBonus,
    pierceDefense: mod.pierceDefense,
    evadeNextHit: mod.evadeNextHit,
    purifyDebuffs: mod.purifyDebuffs,
    lifestealRate: mod.lifestealRate,
    goldXpMultiplier: mod.goldXpMultiplier,
  };
}
