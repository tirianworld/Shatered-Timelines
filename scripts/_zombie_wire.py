import re

# ------------------------------------------------------------ soundService
p = 'src/services/soundService.ts'
raw = open(p, 'rb').read().decode('utf-8')


def rep(old, new, label):
    global raw
    assert raw.count(old) == 1, (label, raw.count(old))
    raw = raw.replace(old, new)


rep("const disablePitchPreservation = (audio: HTMLAudioElement) => {",
    "import { playMinecraftSfx } from './minecraftSfx';\r\n\r\n"
    "const disablePitchPreservation = (audio: HTMLAudioElement) => {",
    'import')

rep("""  public playSFX(name: string, options?: SfxOptions) {\r
    if (this.isMuted) return;\r
""",
    """  public playSFX(name: string, options?: SfxOptions) {\r
    if (this.isMuted) return;\r
    // Gruñidos sintetizados del zombi del cubo: no tienen fichero de audio.\r
    if (playMinecraftSfx(name, this.volume * 0.85 * (options?.volume ?? 1))) {\r
      return;\r
    }\r
""",
    'hook')

open(p, 'wb').write(raw.encode('utf-8'))
print('sound ok')

# ------------------------------------------------------------ EnemyAttackVfxOverlay
p = 'src/components/EnemyAttackVfxOverlay.tsx'
raw = open(p, 'rb').read().decode('utf-8')

entry = """  zombie_cubo: {
    mode: 'punch_slam',
    shader: 'crimson',
    particles: 'dust',
    accentColor: '#84cc16',
    spriteSrc: '/assets/combat/no_muerto_vfx_slam.webp',
    impactSrc: '/assets/combat/raxxar_vfx_impacto.webp',
    onoSrc: '/assets/combat/guardia_ono_crack.webp',
    onoGlowColor: 'sickly',
  },
""".replace('\n', '\r\n')

anchor = "  // === TOMO II CAPÍTULO I: BARRACÓN ABANDONADO ===\r\n"
assert raw.count(anchor) == 1, raw.count(anchor)
raw = raw.replace(anchor, entry + anchor)

open(p, 'wb').write(raw.encode('utf-8'))
print('overlay ok')

# ------------------------------------------------------------ StoryDialogueView
p = 'src/components/StoryDialogueView.tsx'
raw = open(p, 'rb').read().decode('utf-8')

old = "      setSelectedCombatMissionId('resource_trial_xp');"
assert raw.count(old) == 1, raw.count(old)
raw = raw.replace(old, "      setSelectedCombatMissionId('xp_farm_castillo_zombies');")

open(p, 'wb').write(raw.encode('utf-8'))
print('story wire ok')

# ------------------------------------------------------------ Diálogos: Acto IV
p = 'src/data/storyDialogueData.ts'
raw = open(p, 'rb').read().decode('utf-8')

BG = "'/assets/backgrounds/granja_xp_patio_arco.webp'"
ACT = 'Acto IV: El Patio del Castillo'

lines = [
    ('xp_farm_17_zero_despierta', 'zero_nada', 'Zero Nada', 'Aspirante a Nivel 30', 'right', 'ruego', 'surprise', False, 'whisper', None, None,
     '¿Dónde...? ¿Qué ha pasado? ¿Por qué está todo tan oscuro?'),
    ('xp_farm_18_pablo_castillo', 'pablo', 'Tivuron222', 'Explorador', 'center', 'alarma', 'exclamation', True, 'roar', None, None,
     'Estamos en el patio del castillo. Y está lleno de monstruos.'),
    ('xp_farm_19_jaime_spawner', 'jaime', 'DJFentanilo', 'Rey del Teteo', 'left', 'default', 'surprise', False, 'click', 'cyan', 'blizzard-frost',
     'El spawner está fallando. Mirad esa luz... es la misma luz aquamarina de antes.'),
    ('xp_farm_20_isma_bloques', 'ismael', 'RongasAmongas', 'Veterano', 'right', 'alarma', 'exclamation', True, 'roar', None, 'tense-shadow',
     '¡Se han roto los bloques! Los bloques que los contenían están partidos, y salen más y más.'),
    ('xp_farm_21_pablo_puerta', 'pablo', 'Tivuron222', 'Explorador', 'center', 'alarma', 'angry', False, 'click', None, 'tense-shadow',
     'Si llegan a la puerta, entran al castillo. No podemos dejar que se acerquen.'),
    ('xp_farm_22_jaime_ordena', 'jaime', 'DJFentanilo', 'Rey del Teteo', 'left', 'amenaza', 'angry', False, 'slam', None, None,
     'Isma, conmigo. Vamos a matarlos rápido, antes de que se multipliquen.'),
    ('xp_farm_23_isma_corre', 'ismael', 'RongasAmongas', 'Veterano', 'right', 'alarma', 'angry', True, 'slam', None, None,
     '¡Vamos! ¡Que no se escape ni uno!'),
    ('xp_farm_24_zero_armando', 'zero_nada', 'Zero Nada', 'Aspirante a Nivel 30', 'left', 'huida', 'surprise', False, 'click', None, None,
     '¡Yo voy a buscar a Armando! ¡Avisadme si se pone feo!'),
    ('xp_farm_25_pablo_aguantar', 'pablo', 'Tivuron222', 'Explorador', 'center', 'alarma', 'sweat', False, 'whisper', None, 'tense-shadow',
     '¡Zero, espera...! Se ha ido. Pues nada: a aguantar el patio.'),
]

blocks = []
for (lid, sid, sname, stitle, side, pose, emo, shake, sound, flash, overlay, text) in lines:
    b = "  {\r\n"
    b += "    id: '%s',\r\n" % lid
    b += "    act: 4,\r\n"
    b += "    actTitle: '%s',\r\n" % ACT
    b += "    speakerId: '%s',\r\n" % sid
    b += "    speakerName: '%s',\r\n" % sname
    b += "    speakerTitle: '%s',\r\n" % stitle
    b += "    speakerSide: '%s',\r\n" % side
    b += "    pose: '%s',\r\n" % pose
    b += "    emotion: '%s',\r\n" % emo
    if shake:
        b += "    shakeScreen: true,\r\n"
    b += "    text: '%s',\r\n" % text
    b += "    background: %s,\r\n" % BG
    if flash:
        b += "    screenFlash: '%s',\r\n" % flash
    if overlay:
        b += "    bgOverlay: '%s',\r\n" % overlay
    if sound:
        b += "    soundEffect: '%s',\r\n" % sound
    b += "  },\r\n"
    blocks.append(b)

pattern_tail = re.compile(r"\r\n\];\r\n\s*$")
assert len(pattern_tail.findall(raw)) == 1, len(pattern_tail.findall(raw))
raw = pattern_tail.sub(lambda _m: "".join(blocks) + "];\r\n", raw)

open(p, 'wb').write(raw.encode('utf-8'))
print('acto IV ok')

# ------------------------------------------------------------ Tarjeta de la Granja de XP
p = 'src/components/TrainingBastionHub.tsx'
raw = open(p, 'rb').read().decode('utf-8')

old = "Zero Nada huye de Jaime por la cámara de slime. Magor asoma por su barra, el cielo\n                de Icespear se rompe y el spawner estalla."
new = "Zero Nada huye de DJFentanilo por la cámara de slime, Magor asoma por su barra y el\n                spawner estalla. Al despertar, el patio del castillo está lleno de zombis."
print('card', raw.count(old))
if raw.count(old) == 1:
    raw = raw.replace(old, new)
    open(p, 'wb').write(raw.encode('utf-8'))
    print('tarjeta ok')
