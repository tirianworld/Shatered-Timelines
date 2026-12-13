p = 'src/components/CombatView.tsx'
raw = open(p, 'rb').read().decode('utf-8')


def rep(old, new, label):
    global raw
    assert raw.count(old) == 1, (label, raw.count(old))
    raw = raw.replace(old, new)


# 1) id del enemigo en la unión
rep("  | 'araknoide_voraz'\r\n", "  | 'araknoide_voraz'\r\n  | 'zombie_cubo'\r\n", 'union')

# 2) configuración del enemigo
config = """export const DUNGEON_ENEMIES: Record<CombatEnemyId, EnemyConfig> = {\r
  zombie_cubo: {\r
    id: 'zombie_cubo',\r
    missionId: 'xp_farm_castillo_zombies',\r
    name: 'Zombi del Cubo',\r
    title: 'No Muerto de Bloques · Enjambre del Spawner',\r
    chamberName: 'El Patio del Castillo',\r
    chamberNumber: 1,\r
    spriteUrl: '/assets/combat/zombie_cubo_idle.webp',\r
    attackSpriteUrl: '/assets/combat/zombie_cubo_attack.webp',\r
    skillSpriteUrl: '/assets/combat/zombie_cubo_attack.webp',\r
    hurtSpriteUrl: '/assets/combat/zombie_cubo_hurt.webp',\r
    thumbUrl: '/assets/portraits/zombie_cubo_thumb.webp',\r
    maxHp: 320,\r
    width: 152,\r
    height: 202,\r
    scaleClass: 'w-[152px] h-[202px]',\r
    isBoss: false,\r
    isSemiboss: false,\r
    normalSkill: {\r
      name: 'Manotazo Podrido',\r
      desc: 'Balancea los brazos rígidos hacia delante con un gruñido de garganta seca.',\r
      damage: [20, 28],\r
      vfx: 'earth_titan',\r
      sfx: 'mc_zombie_groan',\r
      dndDamageType: 'bludgeoning',\r
    },\r
    specialSkill: {\r
      name: 'Gruñido Quebrado',\r
      desc: 'Se le rompe la voz a mitad de gruñido y arremete con todo el peso del cuerpo.',\r
      damage: [24, 33],\r
      vfx: 'earth_titan',\r
      sfx: 'mc_zombie_groan',\r
      dndDamageType: 'bludgeoning',\r
    },\r
    ultimateSkill: {\r
      name: 'Embestida del Cubo',\r
      desc: 'Corre en línea recta con los brazos abiertos hasta estamparse contra el objetivo.',\r
      damage: 42,\r
      sfx: 'mc_zombie_death',\r
      dndDamageType: 'bludgeoning',\r
    },\r
    rewards: {\r
      gold: 420,\r
      crystals: 18,\r
      item: {\r
        id: 'carne_putrefacta_cubo',\r
        name: 'Carne Putrefacta',\r
        rarity: 'SR',\r
        count: 1,\r
        icon: '/assets/portraits/zombie_cubo_thumb.webp',\r
        description: 'Trozo de carne verde que sigue moviéndose un rato después de arrancárselo a un zombi del cubo.',\r
      },\r
    },\r
  },\r
""".replace('\n', '\r\n')

rep("export const DUNGEON_ENEMIES: Record<CombatEnemyId, EnemyConfig> = {\r\n",
    lambda: None, 'noop') if False else None
rep("export const DUNGEON_ENEMIES: Record<CombatEnemyId, EnemyConfig> = {\r\n", config, 'config')

# 3) tres oleadas de dos o tres zombis
waves = """  } else if (missionId === 'xp_farm_castillo_zombies') {
    // El patio del castillo: tres oleadas de zombis quebrados por el spawner.
    const zombieWaves: CombatEnemyId[][] = [
      ['zombie_cubo', 'zombie_cubo'],
      ['zombie_cubo', 'zombie_cubo', 'zombie_cubo'],
      ['zombie_cubo', 'zombie_cubo', 'zombie_cubo'],
    ];
    configIds = zombieWaves[Math.min(Math.max(floor, 1), 3) - 1];
""".replace('\n', '\r\n')

rep("  } else if (missionId === 'evento_coliseo_suenos') {\r\n",
    waves + "  } else if (missionId === 'evento_coliseo_suenos') {\r\n",
    'waves')

# 4) sonido y color de sus ataques
rep("      case 'araknoide_voraz':\r\n        vfxType = 'crimson_claw';\r\n",
    "      case 'zombie_cubo':\r\n"
    "        vfxType = 'earth_titan';\r\n"
    "        themeColor = '#84cc16';\r\n"
    "        attackSfx = isUlt ? 'mc_zombie_death' : 'mc_zombie_groan';\r\n"
    "        break;\r\n"
    "      case 'araknoide_voraz':\r\n        vfxType = 'crimson_claw';\r\n",
    'sfx')

# 5) recompensas y progresión de las tres oleadas
branch = """    // Granja de XP · El Patio del Castillo: tres oleadas de zombis del cubo
    if (selectedCombatMissionId === 'xp_farm_castillo_zombies') {
      sound.playSFX('victory');
      launchConfetti();

      const waveGold = 2200 + currentFloor * 1500;
      const waveCrystals = 90 + currentFloor * 50;
      const firstEnemyCfg =
        DUNGEON_ENEMIES[activeEnemiesRef.current[0]?.configId] || DUNGEON_ENEMIES['zombie_cubo'];
      const itemDrop = {
        id: `${firstEnemyCfg.rewards.item.id}_w${currentFloor}`,
        name: firstEnemyCfg.rewards.item.name,
        count: 1,
        icon: firstEnemyCfg.rewards.item.icon,
        rarity: firstEnemyCfg.rewards.item.rarity,
        description: firstEnemyCfg.rewards.item.description,
      };

      setAccumulatedLoot((prev) => ({
        gold: prev.gold + waveGold,
        crystals: prev.crystals + waveCrystals,
        items: [...prev.items, itemDrop],
      }));

      if (currentFloor >= 3) {
        completeQuestMission('xp_farm_castillo_zombies', computeMissionStars());
        addGold(14000);
        addCrystals(520);
        addShelfItem({
          id: `nucleo_spawner_roto_${Date.now()}`,
          name: 'Núcleo del Spawner Roto',
          category: 'materials',
          count: 1,
          icon: '/assets/portraits/zombie_cubo_thumb.webp',
          rarity: 'SSR',
          priceGold: 9000,
          description: 'Fragmento del spawner que se sobrecalentó en el patio del castillo. Sigue brillando en verde aquamarina.',
        });

        if (accumulatedLoot.gold > 0) addGold(accumulatedLoot.gold);
        if (accumulatedLoot.crystals > 0) addCrystals(accumulatedLoot.crystals);
        accumulatedLoot.items.forEach((it) =>
          addShelfItem({
            id: `${it.id}_${Date.now()}`,
            name: it.name,
            category: 'materials',
            rarity: it.rarity as any,
            count: it.count,
            icon: it.icon,
            description: it.description,
          })
        );
        setAccumulatedLoot({ gold: 0, crystals: 0, items: [] });

        setWaveClearBanner({
          floor: 3,
          gold: 14000,
          crystals: 520,
          nextFloor: 3,
        });

        setSelectedCombatMissionId(null);
        return;
      }

      setWaveClearBanner({
        floor: currentFloor,
        gold: waveGold,
        crystals: waveCrystals,
        nextFloor: currentFloor + 1,
      });

      setTimeout(() => {
        startChamber(currentFloor + 1);
      }, 1800);
      return;
    }

""".replace('\n', '\r\n')

rep("    // Recompensas exclusivas del Bastión: solo oro o botellas de EXP existentes.\r\n",
    branch + "    // Recompensas exclusivas del Bastión: solo oro o botellas de EXP existentes.\r\n",
    'branch')

open(p, 'wb').write(raw.encode('utf-8'))
print('combat ok')
