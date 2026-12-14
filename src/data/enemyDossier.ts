/**
 * Ficha de inspección de enemigos (mantener pulsado sobre un enemigo en el combate).
 *
 * Reúne lo que el combate ya sabe de cada enemigo: sus tres habilidades con su daño, el
 * efecto que aplican y las mecánicas especiales de los jefes. El juego no guarda nivel ni
 * ataque propios del enemigo, así que aquí se derivan de sus datos reales (daño de sus
 * habilidades y PV máximos) para poder mostrarlos como en la ficha de referencia.
 */

export interface DossierSkillSource {
  name: string;
  desc: string;
  damage: number | [number, number];
  dndDamageType?: string;
  condition?: { type?: string; duration?: number; stacks?: number; title?: string };
}

export interface EnemyDossierSource {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  isBoss?: boolean;
  isSemiboss?: boolean;
  isMineral?: boolean;
  hasPhaseTwo?: boolean;
  normalSkill: DossierSkillSource;
  specialSkill: DossierSkillSource;
  ultimateSkill: DossierSkillSource;
}

export interface DossierSkill {
  label: string;
  name: string;
  desc: string;
  damage: string;
  typeLabel: string;
  typeIcon: string;
  typeColor: string;
  effect?: string;
}

export interface EnemyDossier {
  level: number;
  attack: number;
  defense: number;
  role: string;
  passives: string[];
  resistances: string[];
  immunities: string[];
  badges: { icon: string; label: string }[];
  skills: DossierSkill[];
}

const DAMAGE_TYPES: Record<string, { label: string; icon: string; color: string }> = {
  slashing: { label: 'Cortante', icon: '⚔️', color: '#f87171' },
  piercing: { label: 'Perforante', icon: '🗡️', color: '#fbbf24' },
  bludgeoning: { label: 'Contundente', icon: '🔨', color: '#f59e0b' },
  fire: { label: 'Fuego', icon: '🔥', color: '#fb923c' },
  cold: { label: 'Frío', icon: '❄️', color: '#67e8f9' },
  lightning: { label: 'Rayo', icon: '⚡', color: '#facc15' },
  thunder: { label: 'Trueno', icon: '🔊', color: '#a78bfa' },
  poison: { label: 'Veneno', icon: '☠️', color: '#84cc16' },
  acid: { label: 'Ácido', icon: '🧪', color: '#a3e635' },
  necrotic: { label: 'Necrótico', icon: '💀', color: '#c084fc' },
  psychic: { label: 'Psíquico', icon: '🌀', color: '#f472b6' },
  force: { label: 'Fuerza', icon: '💥', color: '#38bdf8' },
  radiant: { label: 'Radiante', icon: '✨', color: '#fde68a' },
};

const FALLBACK_TYPE = { label: 'Físico', icon: '⚔️', color: '#d6d3d1' };

/** Mecánicas que el propio combate implementa para estos enemigos. */
const SIGNATURE: Record<
  string,
  { passives?: string[]; resistances?: string[]; immunities?: string[]; defense?: number }
> = {
  arana_acorazada_boss: {
    passives: [
      'Acecha colgada de las telarañas del techo y desciende en picado para barrer la arena.',
      'Capullo de Ceniza: si no recibe daño en el turno, la seda ígnea sella sus heridas y le devuelve vida.',
      'Al aterrizar sacude el suelo y deja una onda sísmica que golpea a toda la vanguardia.',
    ],
    resistances: ['Quitina Blindada: reduce el daño recibido un 25 % durante 2 turnos'],
    defense: 25,
  },
  groff_latria: {
    passives: [
      'Depredador del Cieno (D&D): sus fauces ácidas corroen la armadura del rival y desgarran con zarpazos pantanosos.',
      'Engullir del Pantano: satura a su presa con veneno corrosivo al cargar su definitiva.',
    ],
    resistances: ['Ácido 30 %', 'Veneno 30 %'],
    defense: 16,
  },
  quasit_latria: {
    passives: [
      'Demonio Abisal (D&D): aplica Veneno con cada garrazo y puede Aterrar al héroe para reducir su ataque.',
      'Emboscada Invisible: golpea por sorpresa aplicando veneno doble.',
    ],
    resistances: ['Frío 30 %', 'Fuego 30 %', 'Rayo 30 %'],
    immunities: ['Envenenado'],
    defense: 13,
  },
  howler_latria: {
    passives: [
      'Aullido Quebrantamentes (D&D): su alarido psíquico aterroriza y quebranta la mente de quien lo escucha.',
      'Mordisco Desgarrador: sus colmillos y púas óseas infligen sangrado constante.',
    ],
    resistances: ['Frío 30 %', 'Fuego 30 %', 'Rayo 30 %'],
    defense: 18,
  },
  caballero_torre_boss: {
    passives: [
      'Armadura Inamovible de la Torre: su coraza colosal reduce permanentemente todo el daño recibido un 50 % y jamás puede ser derribado ni aturdido.',
      'Construcción de Asedio (D&D): sus impactos devastadores duplican el daño contra escudos y barreras protectoras.',
      'Multiataque Colosal: encadena dos tajos de Espada Larga y un Golpe de Escudo, además de su sísmico Salto Aplastante.',
    ],
    resistances: [
      'Permanente: -50 % daño (Contundente, Perforante, Cortante, Fuego, Frío, Ácido, Necrótico, Radiante)',
    ],
    immunities: ['Derribo', 'Aturdimiento', 'Envenenado'],
    defense: 22,
  },
  core_spawn_crawler: {
    passives: [
      'Aberración Subterránea (D&D): ataca en jauría de 4 especímenes con Multiataque de garras óseas y mordiscos aberrantes desde los puentes de Mehetia.',
      'Aguas Demoníacas de Mehetia: las aguas rojizas de sangre, veneno y barro dañan en combate; la resistencia al veneno mitiga el golpe, pero no lo anula del todo.',
    ],
    resistances: ['Frío 30 %', 'Psíquico 30 %'],
    immunities: ['Cegado'],
    defense: 15,
  },
  core_spawn_emissary: {
    passives: [
      'Emisario del Núcleo (D&D): aberración alada de quitina ósea que canaliza orbes psíquicos y zarpazos corrosivos.',
      'Aguas Demoníacas de Mehetia: las aguas rojizas de la ciénaga corroen a los héroes al final del turno; la resistencia al veneno solo reduce parcialmente su efecto.',
    ],
    resistances: ['Frío 40 %', 'Fuego 30 %', 'Psíquico 50 %'],
    immunities: ['Asustado', 'Hechizado'],
    defense: 19,
  },
  garl_vinland_boss: {
    passives: [
      'Encantamiento de Plata Oscura: su armadura y escudo otorgan resistencia (-50 %) a todo el daño de hechizos.',
      'Bendición de Astraea: mientras la Dama Astraea esté viva y pueda verlo, obtiene ventaja en un ataque por turno.',
      'Golpe Divino y Multiataque: realiza 3 golpes con Bramd añadiendo +3d8 de daño radiante, derribando objetivos y causando caída de escombros; también puede lanzar Curar Heridas (2d8+3).',
      'Juramento a Astraea: si Dama Astraea muere antes que Garl Vinland, este se arroja a las aguas corruptas y se pierde todo el botín del combate.',
    ],
    resistances: ['Daño de Hechizos 50 % (Plata Oscura)'],
    immunities: ['Encantado'],
    defense: 20,
  },
  dama_astraea_boss: {
    passives: [
      'Hasta que la muerte nos separe: mientras Garl Vinland esté vivo prioriza Purificar (Restauración Superior). Cuando Garl muere, la Dama Astraea se suicida entregando el botín completo.',
      'Resistencia Legendaria (3 usos): puede negar hasta 3 efectos negativos o tiradas de salvación fallidas.',
      'Ira de Dios: esfera radiante de 30 pies (Salvación de Constitución CD 10) que inflige daño radiante y derriba al objetivo si falla.',
    ],
    resistances: [],
    immunities: ['Veneno', 'Envenenado', 'Encantado'],
    defense: 11,
  },
  cryovain_boss: {
    passives: [
      'Ruge para ganar resistencia al daño y potencia de ataque durante varios turnos.',
      'Aliento de Niebla Gélida: puede helar hasta un cuarto de los PV del grupo en un solo aliento.',
      'Alterna mordiscos, zarpazos, pisotones y aliento según la fase en la que esté.',
    ],
    resistances: ['Rugido de escarcha: gana resistencia al daño mientras ruge'],
    defense: 20,
  },
  devorador_quitinoso: {
    passives: [
      'Fase 2 al caer por debajo de la mitad de PV: muda la coraza y se vuelve mucho más agresivo.',
      'Roba vida con sus colmillos mientras está desatado.',
    ],
    resistances: ['Definitivos 50 %'],
  },
  gorila_jungla: {
    passives: [
      'Cargas de Trueno: cada golpe de su maza eléctrica acumula 1 Carga de Trueno en el héroe (al llegar a 4 se dispara una Descarga Eléctrica).',
      'Aplastamientos sísmicos de temple maya y ondas de choque electromagnéticas que estremecen la jungla.',
    ],
    resistances: ['Rayo 30 %', 'Trueno 30 %'],
  },
  caballero_jungla_boss: {
    passives: [
      'Pasiva de Sobrecarga: cada turno que pasa sin recibir ataques acumula +1 carga; por cada 2 cargas obtiene 1 turno extra consecutivo.',
      'Cargas de Trueno: sus embestidas, relámpagos y tajos tormentosos acumulan Cargas de Trueno (0/4) que detonan al alcanzar 4.',
      'Alterna estocadas rúnicas de alabarda, relámpagos celestiales y tempestades de la jungla.',
    ],
    resistances: ['Rayo 50 %', 'Trueno 50 %'],
  },
  dragon_feerico: {
    passives: [
      'Polvo de Hada Áureo: su estoque cristalino y ráfagas prismáticas confunden y deslumbran a sus rivales.',
    ],
    resistances: ['Psíquico 30 %', 'Radiante 30 %'],
  },
  unicornio_feerico: {
    passives: [
      'Lanza de Cuarzo Astral: el lancero astado perfora defensas y ciega con destellos de luz feérica.',
    ],
    resistances: ['Radiante 40 %'],
  },
  grifo_feerico: {
    passives: [
      'Alabarda de Rosas: el paladín alado combina tajos sangrantes con descargas arcanas del Bosque Feérico.',
    ],
    resistances: ['Fuerza 30 %'],
  },
  caballero_feerico_boss: {
    passives: [
      'Armadura de Rosas y Runas Feéricas: alterna tajos de alabarda cristalina, hechizos ilusorios y el Juicio de las Alas de Midas.',
      'Velo Encantado: refuerza su coraza rúnica cuando conjura magia del Bosque Feérico.',
    ],
    resistances: ['Radiante 45 %', 'Psíquico 45 %'],
    defense: 25,
  },
  midas_poseida_boss: {
    passives: [
      'Núcleo Usurpador: la inteligencia mágica comprometida de la mazmorra drena el poder divino de Midas y canaliza lanzas de oro corrupto y cadenas planares.',
      'Égida del Núcleo: al invocar el mandala de guanteletes áureos refuerza su defensa contra ataques entrantes.',
      'Tres Fases (Break Bar): al agotar esta barra despierta el Coloso Áureo (Fase 2) y posteriormente su forma de Valquiria Áurea (Fase 3).',
    ],
    resistances: ['Psíquico 50 %', 'Fuerza 45 %'],
    defense: 30,
  },
  midas_poseida_boss_p2: {
    passives: [
      'Coloso del Semiplano Usurpado: estatua titánica de oro macizo que reduce a los héroes a una escala diminuta sobre la plataforma del santuario.',
      'Crisol de Soberanía: combina puñetazos sísmicos de oro, descargas del círculo mágico y blindaje rúnico permanente.',
      'Tercera Fase (Break Bar): al derrumbar el coloso dorado, Midas asciende con la armadura de Valquiria Áurea.',
    ],
    resistances: ['Psíquico 55 %', 'Fuerza 50 %', 'Contundente 35 %'],
    defense: 35,
  },
  midas_poseida_boss_p3: {
    passives: [
      'Espejo Áureo de Sanación: todo lo que el héroe se cure durante esta fase cura también a Midas por la mitad (50 % de la vida restaurada).',
      'Dominio Atmosférico de los Seis Capítulos: Midas no realiza ataques directos; en su lugar, la IA del Núcleo muta el escenario entre versiones de los Capítulos I–VI dañando con el clima de cada plano.',
      'Frenesí Planar Creciente: conforme avanza el combate o cae su vida, cambia de capítulo múltiples veces en un mismo turno cada vez más rápido.',
    ],
    resistances: ['Radiante 55 %', 'Psíquico 50 %', 'Fuerza 40 %'],
    defense: 25,
  },
  chaman_avalon: {
    passives: [
      'Artes Rúnicas de la Isla Viajera: alterna 3 ataques exclusivos de jefe — Pilar Glacial de Ávalon (reduce ataque), Maldición de Cráneos (daño necrótico y sangrado) y Tormenta de Astas y Bruma (quiebra defensa) — además de sus lanzas rituales y la Fisura de Ávalon.',
      'Coloso del Altar de la Escarcha: su presencia domina el altar congelado mientras canaliza el portal de Ávalon.',
    ],
    resistances: ['Frío 45 %', 'Necrótico 30 %'],
    defense: 22,
  },
  ash_zombie: {
    passives: [
      'Nube de Ceniza (D&D 5e): al recibir daño o golpear, libera ceniza sofocante (Salvación CON CD 10 o desventaja en ataques).',
      'Fortaleza de No Muerto: puede resistir un golpe letal y mantenerse en pie con 1 PV una vez por combate.',
    ],
    resistances: ['Fuego 25 %'],
    immunities: ['Veneno', 'Envenenado'],
    defense: 8,
  },
  alhoon: {
    passives: [
      'Liche Desuellamentes (D&D 5e · ND 10): domina Explosión Mental (Salvación INT CD 16 + Aturdimiento), Tentáculos psíquicos y Rayo Desintegrador necrótico.',
      'Resistencia Mágica: reduce el daño de conjuros elementales y psíquicos mientras protege su mente no muerta.',
    ],
    resistances: ['Frío 50 %', 'Relámpago 50 %', 'Necrótico 50 %'],
    immunities: ['Veneno', 'Encantado', 'Asustado', 'Paralizado'],
    defense: 17,
  },
  ostrava_boss: {
    passives: [
      'Hoja Mágica (D&D 5e · ND 10): su espada rúnica cuenta como arma mágica e inflige +2d6 de daño cortante/perforante adicional.',
      'Multiataque: encadena 2 golpes de Gran Espada, Golpe Mata Inmortales (37 perforante, lanza 20 pies y derriba boca abajo) y Hijo del Rey.',
      'Hijo del Rey (Presencia Intimidante): Salvación SAB CD 15 (con desventaja si estás derribado por Golpe Mata Inmortales) o quedas Asustado; superarla otorga inmunidad durante el combate.',
      'Protector del Corazón de Latria (CA 18): obligado por el rey Allant a custodiar el sello hasta caer.',
    ],
    resistances: ['Veneno 50 %', 'Armas no mágicas 25 %'],
    immunities: ['Asustado'],
    defense: 18,
  },
  ostrava_puppet_boss: {
    passives: [
      'Marioneta del Corazón de Latria: con los ojos y la médula espinal calcinados por la Ira de Represión Infernal de Raxxar, el Corazón mueve su cadáver a través de alambres arteriales con toda su vida restaurada.',
      'Hilos de Sangre: cada tajo de marioneta y estocada desgarra al objetivo provocando Sangrado continuo.',
      'Latido del Corazón · Multiataque: encadena dos tajos de marioneta, Estocada Mata Inmortales y un Pulso Macabro (Salvación SAB CD 15 o Asustado).',
      'Cadáver Sin Miedo ni Dolor (CA 18): inmune a Veneno, Asustado, Encantado y Aturdido.',
    ],
    resistances: ['Armas no mágicas 25 %'],
    immunities: ['Veneno', 'Asustado', 'Encantado', 'Aturdido'],
    defense: 18,
  },
  berbalang_boletaria: {
    passives: [
      'Aberración del Plano Astral (D&D 5e · ND 2): acecha cadáveres en el ala izquierda del Castillo de Boletaria y proyecta un Duplicado Espectral.',
      'Multiataque Espectral: combina Mordisco de Cadáver y Garras rápidas con energía necrótica.',
    ],
    resistances: ['Necrótico 35 %', 'Veneno 35 %'],
    immunities: ['Asustado'],
    defense: 14,
  },
  demonio_hueso_boletaria: {
    passives: [
      'Osyluth · Demonio de Hueso (D&D 5e · ND 9): vigila el ala derecha hacia el ascensor de la tercera planta con su Asta Ganchuda y cola de escorpión.',
      'Aguijón Venenoso: Salvación CON CD 14 o recibe daño de veneno y queda Envenenado con ataque reducido.',
      'Resistencia Mágica e Infernal: inmune a Fuego y Veneno; resiste Frío y daño físico no mágico.',
    ],
    resistances: ['Frío 50 %', 'Armas no mágicas 30 %'],
    immunities: ['Fuego', 'Veneno', 'Envenenado'],
    defense: 19,
  },
  viejo_rey_allant_boss: {
    passives: [
      'Multiataque: 3 ataques con Soulbrandt (+12 al golpear, 11 cortante + 5d6 necrótico a objetivos no malvados), seguidos de Corte de Viento (+12, 24 [6d6] necrótico a 30 pies) o Control de Agarre.',
      'Explosión de Alma (Recarga 5–6): concentra todo su poder en Soulbrandt en un radio de 40 pies; Salvación CON CD 20 o 5d6 de daño necrótico (mitad si supera).',
      'Acciones Legendarias (3 usos · recupera todos cada 10 turnos): Tajo Sprint (costo 1, doble velocidad sin ataques de oportunidad + Soulbrandt) y Succionador de Almas (costo 2, solo contra objetivo agarrado, CAR CD 19: 40 daño necrótico y pierde 1d6 × 1000 EXP; mitad de daño si supera).',
      'Resistencia Legendaria (3 usos): hasta 3 veces por combate, al fallar una tirada de salvación puede optar por tener éxito automático.',
    ],
    resistances: [
      'Armas no mágicas 35 %',
      'Ácido 35 %',
      'Frío 35 %',
      'Trueno 35 %',
      'Relámpago 35 %',
      'Fuego 35 %',
    ],
    immunities: ['Necrótico', 'Veneno', 'Encantado', 'Asustado'],
    defense: 15,
  },
  allant_mugre_boss: {
    passives: [
      'Verdadero Rey Allant · Amasijo de Mugre: consumido por el poder demoníaco del Nexo hasta quedar reducido a una criatura lenta y casi indefensa.',
      'Agonía del Monarca: sus ataques son débiles y torpes; derrotarlo pone fin a su sufrimiento y desbloquea La Marca de los Demonios.',
    ],
    resistances: [],
    immunities: ['Asustado'],
    defense: 8,
  },
};

const formatDamage = (damage: number | [number, number]): string => {
  if (Array.isArray(damage)) return `${damage[0]}–${damage[1]}`;
  return `${damage}`;
};

const averageDamage = (damage: number | [number, number]): number =>
  Array.isArray(damage) ? (damage[0] + damage[1]) / 2 : damage;

const buildSkill = (source: DossierSkillSource, label: string): DossierSkill => {
  const type = DAMAGE_TYPES[source.dndDamageType ?? ''] ?? FALLBACK_TYPE;
  const effect = source.condition
    ? `${source.condition.title ?? 'Efecto'}${source.condition.duration ? ` · ${source.condition.duration} turnos` : ''}${
        source.condition.stacks && source.condition.stacks > 1 ? ` · ×${source.condition.stacks}` : ''
      }`
    : undefined;
  return {
    label,
    name: source.name,
    desc: source.desc,
    damage: formatDamage(source.damage),
    typeLabel: type.label,
    typeIcon: type.icon,
    typeColor: type.color,
    effect,
  };
};

/**
 * Construye la ficha del enemigo a partir de su configuración de combate y de su vida actual.
 */
export const buildEnemyDossier = (source: EnemyDossierSource, hp: number): EnemyDossier => {
  const signature = SIGNATURE[source.id] ?? {};
  const skills = [
    buildSkill(source.normalSkill, 'Habilidad 1'),
    buildSkill(source.specialSkill, 'Habilidad 2'),
    buildSkill(source.ultimateSkill, 'Definitiva'),
  ];

  const passives = [...(signature.passives ?? [])];
  if (source.hasPhaseTwo && !passives.some((p) => p.toLowerCase().includes('fase 2'))) {
    passives.push('Segunda fase: al bajar de la mitad de PV cambia de patrón y se vuelve más peligroso.');
  }
  if (source.isMineral) {
    passives.push('Cuerpo mineral: masa pétrea sin puntos débiles, apenas siente los golpes.');
  }
  if (source.isBoss) {
    passives.push('Jefe de cámara: acumula orbes de definitiva y golpea más fuerte que la tropa.');
  } else if (source.isSemiboss) {
    passives.push('Semijefe de oleada: más resistente y con definitiva propia.');
  }
  const appliedEffects = skills.filter((s) => s.effect).map((s) => s.effect as string);
  if (appliedEffects.length > 0) {
    passives.push(`Aplica ${appliedEffects.join(' · ')}.`);
  }

  // Defensa: la reducción de daño que el combate le concede con sus propios buffos de coraza.
  const hasGuard = [source.normalSkill, source.specialSkill, source.ultimateSkill].some(
    (s) => s.condition?.type === 'def_buff'
  );
  const defense = Math.max(hasGuard ? 25 : 0, signature.defense ?? 0);

  const resistances = [...(signature.resistances ?? [])];
  if (hasGuard && resistances.length === 0) {
    resistances.push('Daño físico reducido mientras mantiene la coraza');
  }
  const role = source.isBoss ? 'Jefe' : source.isSemiboss ? 'Semijefe' : 'Enemigo';
  const badges = [
    { icon: source.isBoss ? '👑' : source.isSemiboss ? '🎖️' : '⚔️', label: role },
    ...skills.map((s) => ({ icon: s.typeIcon, label: s.name })),
  ];

  return {
    level: Math.max(1, Math.round(source.maxHp / 12)),
    attack: Math.round(
      averageDamage(source.ultimateSkill.damage) +
        (source.isBoss ? 12 : source.isSemiboss ? 6 : 0)
    ),
    defense,
    role,
    passives,
    resistances,
    immunities: signature.immunities ?? [],
    badges,
    skills,
  };
};
