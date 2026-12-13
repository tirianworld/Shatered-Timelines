import type { DndDamageType } from '../types/dndCombatDamage';

import dmgBludgeoning from '../assets/images/dnd_dmg_bludgeoning_1795729518070.jpg';
import dmgPiercing from '../assets/images/dnd_dmg_piercing_1795729517644.jpg';
import dmgSlashing from '../assets/images/dnd_dmg_slashing_1795729518298.jpg';
import dmgFire from '../assets/images/dnd_dmg_fire_1795729612010.jpg';
import dmgCold from '../assets/images/dnd_dmg_cold_1795729519588.jpg';
import dmgLightning from '../assets/images/dnd_dmg_lightning_1795729519720.jpg';
import dmgThunder from '../assets/images/dnd_dmg_thunder_1795729520721.jpg';
import dmgAcid from '../assets/images/dnd_dmg_acid_1795729521070.jpg';
import dmgPoison from '../assets/images/dnd_dmg_poison_1795729520584.jpg';
import dmgNecrotic from '../assets/images/dnd_dmg_necrotic_1795729565749.jpg';
import dmgRadiant from '../assets/images/dnd_dmg_radiant_1795729567855.jpg';
import dmgForce from '../assets/images/dnd_dmg_force_1795729610628.jpg';
import dmgPsychic from '../assets/images/dnd_dmg_psychic_1795729566510.jpg';

export const DND_DAMAGE_ICONS: Record<DndDamageType, string> = {
  bludgeoning: dmgBludgeoning,
  piercing: dmgPiercing,
  slashing: dmgSlashing,
  fire: dmgFire,
  cold: dmgCold,
  lightning: dmgLightning,
  thunder: dmgThunder,
  acid: dmgAcid,
  poison: dmgPoison,
  necrotic: dmgNecrotic,
  radiant: dmgRadiant,
  force: dmgForce,
  psychic: dmgPsychic,
};
