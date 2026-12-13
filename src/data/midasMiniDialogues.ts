import type { DialogueLine } from './storyDialogueData';
import { parseGoldRunLevelMissionId } from './goldRun';

/**
 * Mini diálogos de entrada y salida de las salas de la bóveda de Midas.
 *
 * Cada puerta tiene su propia escena escrita a mano: nada de plantillas que
 * repitan la misma frase. Los personajes hablan de lo que tienen delante (la
 * fauna real de cada tramo) y nunca de capítulos, salas ni reglas.
 */

export const MIDAS_MINI_INTRO_SUFFIX = '_mini_intro';
export const MIDAS_MINI_OUTRO_SUFFIX = '_mini_outro';
/** Solo reproduce la escena de entrada y vuelve al menú, sin combatir. */
export const MIDAS_MINI_SCENE_SUFFIX = '_mini_escena';

interface ChapterContext {
  chapter: number;
  theme: string;
  bg: string;
  overlay?: DialogueLine['bgOverlay'];
  midasPose: string;
  systemPose: string;
}

const CHAPTERS: Record<number, ChapterContext> = {
  1: {
    chapter: 1,
    theme: 'La bóveda de los bichos de oro',
    bg: '/assets/backgrounds/boveda_midas_veneno.webp',
    overlay: 'tense-shadow',
    midasPose: 'default',
    systemPose: 'alerta',
  },
  2: {
    chapter: 2,
    theme: 'La tundra que robó el oro',
    bg: '/assets/backgrounds/boveda_midas_tundra.webp',
    overlay: 'blizzard-frost',
    midasPose: 'mareada',
    systemPose: 'v2',
  },
  3: {
    chapter: 3,
    theme: 'Las dunas de Luxxor',
    bg: '/assets/backgrounds/boveda_midas_savana.webp',
    midasPose: 'sentada',
    systemPose: 'v3',
  },
  4: {
    chapter: 4,
    theme: 'La jungla de Kaanil',
    bg: '/assets/backgrounds/boveda_midas_jungla.webp',
    midasPose: 'aura_debil',
    systemPose: 'v4',
  },
  5: {
    chapter: 5,
    theme: 'El bosque de luz',
    bg: '/assets/backgrounds/boveda_midas_feerico.webp',
    midasPose: 'polvo_dorado',
    systemPose: 'feywild',
  },
  6: {
    chapter: 6,
    theme: 'El corazón del semiplano',
    bg: '/assets/backgrounds/boveda_midas_nucleo.webp',
    midasPose: 'flotando_oro',
    systemPose: 'nucleo',
  },
};

const BOSS_CONTEXT: Record<string, { chapter: number; name: string }> = {
  midas_dungeon_boss_mimico: { chapter: 1, name: 'el Mímico de la Bóveda' },
  midas_dungeon_boss_caballero: { chapter: 2, name: 'el Caballero de Escarcha' },
  midas_dungeon_boss_savana: { chapter: 3, name: 'el Anubis Áureo de Luxxor' },
  midas_dungeon_boss_jungla: { chapter: 4, name: 'el Caballero del Trueno de Kaanil' },
  midas_dungeon_boss_feerico: { chapter: 5, name: 'el Caballero Feérico' },
  midas_dungeon_boss_midas_poseida: { chapter: 6, name: 'Midas Poseída' },
};

const REMATCH_CHAPTER: Record<string, number> = {
  midas_dungeon_rematch_c2: 2,
  midas_dungeon_rematch_c3: 3,
  midas_dungeon_rematch_c4: 4,
  midas_dungeon_rematch_c5: 5,
};

export type MidasMiniKind = 'intro' | 'outro' | 'escena';

/** Quién dice la frase; la pose, emoción y sonido salen de aquí. */
type Who = 'midas' | 'pepe' | 'arlem' | 'magordito' | 'voz';
type Beat = [Who, string];
interface RoomScene {
  intro: Beat[];
  outro: Beat[];
}

const S: Record<
  Who,
  {
    id: DialogueLine['speakerId'];
    name: string;
    title: string;
    side: DialogueLine['speakerSide'];
    pose: string;
    sfx: DialogueLine['soundEffect'];
    outroEmotion: DialogueLine['emotion'];
  }
> = {
  midas: {
    id: 'midas',
    name: 'Midas',
    title: 'Diosa del Comercio',
    side: 'center',
    pose: 'default',
    sfx: 'whisper',
    outroEmotion: 'sparkle',
  },
  pepe: {
    id: 'pepe',
    name: 'Pepe Loux',
    title: 'Caldo de Dragón',
    side: 'left',
    pose: 'standing',
    sfx: 'slam',
    outroEmotion: 'laugh',
  },
  arlem: {
    id: 'arlem',
    name: 'Arlem Díaz',
    title: 'Caldo de Dragón',
    side: 'right',
    pose: 'crossed',
    sfx: 'click',
    outroEmotion: 'sweat',
  },
  magordito: {
    id: 'magordito',
    name: 'Magordito',
    title: 'Nigromante Oscuro',
    side: 'right',
    pose: 'cruado',
    sfx: 'whisper',
    outroEmotion: 'sparkle',
  },
  voz: {
    id: 'sistema_midas',
    name: 'La Voz del Oro',
    title: 'Lo que habita el semiplano',
    side: 'center',
    pose: 'alerta',
    sfx: 'roar',
    outroEmotion: 'angry',
  },
};

const introEmotion: Record<Who, DialogueLine['emotion']> = {
  midas: 'sweat',
  pepe: 'surprise',
  arlem: 'angry',
  magordito: 'exclamation',
  voz: 'angry',
};

/** Una escena distinta por cada puerta de cada tramo (niveles 2–10). */
const ROOMS: Record<number, Record<number, RoomScene>> = {
  1: {
    2: {
      intro: [
        ['midas', 'El oro del suelo está tibio y las monedas se han pegado a mis botas. Esto no estaba así la última vez que bajé.'],
        ['pepe', 'A mí me acaba de morder una moneda. Que alguien me explique cómo se esquiva una moneda.'],
        ['voz', 'Todo lo que reluce en esta galería respira. Y tiene hambre.'],
      ],
      outro: [
        ['arlem', 'Monedas quietas, dedos enteros. Yo lo llamo un buen comienzo.'],
        ['midas', 'El veneno se ha retirado al fondo del pasillo, como si quisiera que lo siga yo sola.'],
      ],
    },
    3: {
      intro: [
        ['midas', 'Hay miel dorada chorreando de las vigas y un zumbido que no me gusta nada.'],
        ['arlem', 'Zumbido quiere decir aguijones. Aguijones quiere decir que voy delante.'],
        ['voz', 'La miel guarda lo que pica. Y yo guardo la miel.'],
      ],
      outro: [
        ['pepe', 'He mordido un panal y el panal no me ha devuelto el mordisco. Vamos bien.'],
        ['midas', 'El zumbido se aleja hacia arriba. No se ha asustado: ha ido a avisar.'],
      ],
    },
    4: {
      intro: [
        ['midas', 'El canal huele a vino pasado y a cobre. No piséis la línea brillante.'],
        ['pepe', 'Avisar ahora que casi meto el pie. Muy propio de una diosa.'],
        ['voz', 'Mi veneno es paciente. Yo también.'],
      ],
      outro: [
        ['arlem', 'El canal se ha secado de golpe. Hasta el olor se ha ido.'],
        ['midas', 'No se ha ido. Se ha escondido, y hay algo al otro lado que respira con mucha calma.'],
      ],
    },
    5: {
      intro: [
        ['midas', 'Esta cámara vibra como un arpa. Los bichos de joya están aquí y la reina no se deja ver.'],
        ['magordito', 'Si la reina no se deja ver, es que ya nos ha contado. Vigilad el techo.'],
        ['voz', 'Mi joyería está abierta. Entrad, entrad... que cada uno elija su sitio.'],
      ],
      outro: [
        ['magordito', 'La vibración ha parado. Las cuerdas se callan justo antes de romperse.'],
        ['midas', 'Se ha llevado su joya más grande. Y el hueco que ha dejado tiene forma de puerta.'],
      ],
    },
    6: {
      intro: [
        ['midas', 'Escarabajos de oro, miles, todos mirando hacia el mismo lado. Hacia mí.'],
        ['pepe', '¿Y si les tiramos monedas de verdad? A lo mejor se distraen y nos dejan pasar.'],
        ['voz', 'Guardan mi tesoro desde antes de que hubiera reyes. Sois comida nueva en una mesa muy vieja.'],
      ],
      outro: [
        ['pepe', 'Se han vuelto a su rincón. Juraría que uno me ha hecho una reverencia.'],
        ['midas', 'Las reverencias no se hacen con las mandíbulas abiertas, Pepe. Estaban midiéndonos.'],
      ],
    },
    7: {
      intro: [
        ['midas', 'Diez cofres, y solo uno contiene algo que no me llamará por mi nombre.'],
        ['arlem', 'Si me llama por el nombre de una deuda, lo abro yo. No discutáis.'],
        ['voz', 'Todos mis cofres están llenos. Ninguno de vosotros está en venta.'],
      ],
      outro: [
        ['arlem', 'Cofres abiertos y ninguno mordido. Casi me siento ignorado.'],
        ['midas', 'El que no me ha llamado era el vacío. La mazmorra ha gastado su trampa más honesta.'],
      ],
    },
    8: {
      intro: [
        ['midas', 'El puente está hecho de láminas de oro y debajo el veneno silba.'],
        ['pepe', 'Silba porque sabe que llevo oro encima. Maleducado.'],
        ['voz', 'El puente es mío. El silbido es mío. Pasad, si tenéis prisa por saber qué hay debajo.'],
      ],
      outro: [
        ['pepe', 'Mi puente no se ha caído. Quiero que conste que eso es una victoria.'],
        ['midas', 'Ha crujido en todas partes menos donde pisabas tú. Te estaba escuchando.'],
      ],
    },
    9: {
      intro: [
        ['midas', 'Insectos de joya, de moneda, de collar. Los tres a la vez, y no se pelean entre ellos.'],
        ['magordito', 'Los tres juntos huelen a contrato. Alguien los ha reunido a propósito.'],
        ['voz', 'Contrato, pacto, préstamo. Todo se cobra en esta galería.'],
      ],
      outro: [
        ['magordito', 'Se han marchado en fila y sin pelear. No huían de nosotros.'],
        ['midas', 'Iban a rendir cuentas a la puerta del fondo. Escuchad: ya han avisado.'],
      ],
    },
    10: {
      intro: [
        ['midas', 'Musgo de pantano sobre una puerta de oro. Mi oro no deja crecer musgo.'],
        ['pepe', 'Pues este ha firmado un contrato con la humedad.'],
        ['voz', 'Al otro lado hay una armadura que huele a mi veneno más antiguo.'],
      ],
      outro: [
        ['pepe', 'La puerta se ha abierto sola y huele peor que antes.'],
        ['midas', 'Porque lo que había detrás nunca estuvo encerrado.'],
      ],
    },
  },
  2: {
    2: {
      intro: [
        ['midas', 'El aire helado se me clava en la sien. Cada paso que doy, la mazmorra tira de un hilo dorado dentro de mí.'],
        ['pepe', 'Apóyate en el martillo, no en el hombro de Arlem, que luego presume.'],
        ['voz', 'Deja que te vacíe, diosa. Yo sabré qué hacer con lo que te sobre.'],
      ],
      outro: [
        ['arlem', 'El viento ha amainado. Que no os engañe: sigue ahí fuera, esperando.'],
        ['midas', 'Me tiembla la mano, pero el oro me reconoce un poco más. Algo es algo.'],
      ],
    },
    3: {
      intro: [
        ['midas', 'Un hechicero de escarcha y un lobo. El lobo lleva el frío en los ojos; el hechicero lo lleva en las manos.'],
        ['arlem', 'Al hechicero primero. Si cae él, el lobo se queda sin invierno.'],
        ['voz', 'Mis lobos no obedecen. Mis hechiceros no perdonan. Y yo no olvido.'],
      ],
      outro: [
        ['arlem', 'El hechicero ha caído de rodillas y el hielo ha dejado de crecer.'],
        ['midas', 'El lobo se ha ido sin aullar. Eso es lo que me preocupa.'],
      ],
    },
    4: {
      intro: [
        ['midas', 'Dos lobos de escarcha, uno a cada lado del camino. No atacan: esperan a que elijamos.'],
        ['pepe', 'Elijo el de la izquierda. Siempre he querido un perro grande.'],
        ['voz', 'No hay una elección correcta. Solo una más lenta.'],
      ],
      outro: [
        ['pepe', 'Uno ha huido y el otro se ha disuelto en nieve. Empate técnico.'],
        ['midas', 'La nieve se ha quedado donde estaba el lobo. Sigue teniendo forma de lobo.'],
      ],
    },
    5: {
      intro: [
        ['midas', 'Un vikingo de escarcha con el escudo lleno de muescas y un lobo que no le quita ojo a mi cuello.'],
        ['arlem', 'El vikingo aguanta. El lobo corre. Nosotros no podemos hacer las dos cosas.'],
        ['voz', 'Mi campeón ha enterrado a mejores que vosotros en esta nieve.'],
      ],
      outro: [
        ['arlem', 'El escudo ha caído y el lobo se ha llevado el frío con él.'],
        ['midas', 'Las muescas del escudo eran nombres. No he querido leerlos.'],
      ],
    },
    6: {
      intro: [
        ['midas', 'Un hechicero dibuja escarcha en el aire y un vikingo la convierte en lanza.'],
        ['magordito', 'Están compenetrados. Alguien les ha enseñado a luchar juntos.'],
        ['voz', 'Todo lo que veis aquí lo he ensayado con ellos. Y con vosotros.'],
      ],
      outro: [
        ['magordito', 'El hechicero ha muerto y el vikingo se ha quedado quieto, como si le faltara una orden.'],
        ['midas', 'Se le ha apagado la voz. No el frío.'],
      ],
    },
    7: {
      intro: [
        ['midas', 'Un vikingo y dos lobos. La nieve se ha abierto para dejarles sitio.'],
        ['pepe', 'Eso es trampa. La nieve no debería abrirse.'],
        ['voz', 'La nieve me pertenece. Como el frío que llevas en la sien, diosa.'],
      ],
      outro: [
        ['pepe', 'Los lobos han huido y el vikingo ha caído de cara. La nieve se ha cerrado detrás.'],
        ['midas', 'Se ha cerrado con ellos dentro. No quiero saber si aún respiran.'],
      ],
    },
    8: {
      intro: [
        ['midas', 'Dos lobos flanquean al hechicero y el hielo del suelo se ha vuelto espejo.'],
        ['arlem', 'No miréis el espejo. Mirad las manos del hechicero.'],
        ['voz', 'En el espejo os veo mejor que de frente.'],
      ],
      outro: [
        ['arlem', 'El espejo se ha roto al caer el hechicero. Los lobos han seguido el reflejo.'],
        ['midas', 'Y el reflejo se ha ido hacia el fondo. Algo los llama.'],
      ],
    },
    9: {
      intro: [
        ['midas', 'Dos vikingos y un lobo, hombro con hombro. Ya no son fieras: son una guarnición.'],
        ['pepe', 'Una guarnición con un perro. Muy intimidante.'],
        ['voz', 'Los míos no huyen. Los míos vuelven a casa con algo vuestro.'],
      ],
      outro: [
        ['pepe', 'La guarnición se ha deshecho. El lobo se ha llevado mi guantelete.'],
        ['midas', 'Te lo ha quitado sin que lo notaras. Ese es el aviso.'],
      ],
    },
    10: {
      intro: [
        ['midas', 'Los tres a la vez, y detrás de ellos una puerta de hielo que suda.'],
        ['arlem', 'Nada que no hayamos visto. Pero esta vez no hay nieve que nos cubra.'],
        ['voz', 'Mi caballero espera al otro lado. Él no suda.'],
      ],
      outro: [
        ['arlem', 'Los tres han caído y la puerta se ha abierto con un chasquido.'],
        ['midas', 'El hielo de dentro está limpio. Demasiado limpio para una puerta que lleva siglos cerrada.'],
      ],
    },
  },
  3: {
    2: {
      intro: [
        ['midas', 'Las dunas se mueven y el oro de la superficie se ha vuelto escamas. Esta tierra arde desde abajo.'],
        ['arlem', 'Calor sin sol. Eso es magia trabajando.'],
        ['voz', 'Mi forja nunca se apaga. Vosotros, en cambio, sois de leña verde.'],
      ],
      outro: [
        ['arlem', 'La arena está quieta. Una duna quieta en esta comarca es una duna que respira.'],
        ['midas', 'He vuelto a oír la voz. Hoy contaba dinero.'],
      ],
    },
    3: {
      intro: [
        ['midas', 'Un brujo, un león solar, un arquero y un guardia. La sabana se ha vestido de gala para recibirnos.'],
        ['pepe', 'Yo me he vestido con el delantal. Cada uno con lo que tiene.'],
        ['voz', 'Mi león no duerme. Mi brujo no reza. Mi arquero no falla.'],
      ],
      outro: [
        ['pepe', 'El león ha huido hacia el sol. Que alguien le diga que ya es de tarde.'],
        ['midas', 'No huía del calor. Iba a avisar a su dueño.'],
      ],
    },
    4: {
      intro: [
        ['midas', 'Un sacerdote de oro y un guardia con el escudo incandescente. La arena les lame los pies.'],
        ['arlem', 'El sacerdote cura. Al guardia primero, al sacerdote después.'],
        ['voz', 'Reza mientras puedas, guardián. Yo escucho.'],
      ],
      outro: [
        ['arlem', 'El sacerdote ha callado y el guardia se ha arrodillado sobre su escudo.'],
        ['midas', 'No rezaba por él. Rezaba por lo que viene detrás de la puerta.'],
      ],
    },
    5: {
      intro: [
        ['midas', 'Dos arqueros en lo alto de una duna y un guardia abajo, con el escudo como una pared.'],
        ['pepe', 'Arriba flechas, abajo pared. Qué ganas de complicarse.'],
        ['voz', 'Mis arqueros no fallan. Preguntadle a cualquier rey que enterré.'],
      ],
      outro: [
        ['pepe', 'Las flechas han caído antes que los arqueros. El guardia no se ha movido.'],
        ['midas', 'Porque no le han dado la orden. Está esperando a que nos acerquemos.'],
      ],
    },
    6: {
      intro: [
        ['midas', 'Humo dorado en el aire y tres figuras que no dejan de susurrarse.'],
        ['magordito', 'El brujo y el sacerdote están compartiendo algo. Y no es una plegaria.'],
        ['voz', 'Se reparten lo que os van a quitar. Sed generosos.'],
      ],
      outro: [
        ['magordito', 'El humo se ha disipado y han dejado de susurrar.'],
        ['midas', 'Se han repartido mi aura. Magordito, ¿puedes sentir cuánto me queda?'],
      ],
    },
    7: {
      intro: [
        ['midas', 'El sol de la sabana se ha partido en tres, uno por cada figura que nos espera.'],
        ['arlem', 'El de en medio lleva un escudo. Los otros dos no.'],
        ['voz', 'El que no lleva escudo es porque ya no le sirve.'],
      ],
      outro: [
        ['arlem', 'Los tres han caído con el sol a la espalda.'],
        ['midas', 'Y el sol se ha vuelto a juntar encima de la puerta. No le ha gustado perder.'],
      ],
    },
    8: {
      intro: [
        ['midas', 'Dos guardias, un brujo y un arquero. La formación está pensada para que uno de nosotros no salga.'],
        ['pepe', 'Pues salimos todos y luego discutimos.'],
        ['voz', 'No contéis salidas. No las hay.'],
      ],
      outro: [
        ['pepe', 'La formación se ha roto por el centro. Como debe ser.'],
        ['midas', 'El brujo no ha muerto: se ha deshecho en arena roja. Y la arena se ha ido hacia el trono.'],
      ],
    },
    9: {
      intro: [
        ['midas', 'El león ha vuelto, esta vez con un sacerdote detrás que le susurra al oído.'],
        ['magordito', 'Le está dando instrucciones. El león entiende.'],
        ['voz', 'Mi león obedece porque le he prometido un dios. Vosotros no tenéis nada que ofrecerme.'],
      ],
      outro: [
        ['magordito', 'El sacerdote ha caído y el león se ha quedado mirándonos, sin dueño.'],
        ['midas', 'Ha elegido no atacarnos. Que alguien lo recuerde cuando lleguemos al trono.'],
      ],
    },
    10: {
      intro: [
        ['midas', 'La puerta de bronce con cabeza de chacal. Delante, cuatro sombras que no se mueven.'],
        ['arlem', 'No se mueven porque no les hace falta. Nosotros vamos hacia ellos.'],
        ['voz', 'Mi guardián más fiel está detrás. Él sí entendió para qué sirve una diosa.'],
      ],
      outro: [
        ['arlem', 'Las cuatro sombras se han apartado a la vez. La puerta está abierta.'],
        ['midas', 'Y detrás se oye una risa que no es de nadie que tenga cuerpo.'],
      ],
    },
  },
  4: {
    2: {
      intro: [
        ['midas', 'La lluvia cae en vertical y no moja. Algo la sostiene sobre nuestras cabezas.'],
        ['arlem', 'Jungla que no se moja es jungla que está de acuerdo con quien la habita.'],
        ['voz', 'Os dejo llegar seco. Quiero veros bien antes de enterraros.'],
      ],
      outro: [
        ['arlem', 'La lluvia ha caído de golpe y ahora huele a tierra removida.'],
        ['midas', 'Mi aura apenas alcanza para secarme. Aun así, el oro de mis manos sigue ahí.'],
      ],
    },
    3: {
      intro: [
        ['midas', 'Dos raptores emplumados, quietos entre los helechos. No parpadean.'],
        ['pepe', 'Que no parpadeen no significa que no duerman. Lo digo por experiencia.'],
        ['voz', 'Mis raptores no duermen. No conocen otra cosa.'],
      ],
      outro: [
        ['pepe', 'Se han ido sin dejar huella. Un bicho que no deja huella no quería pelear.'],
        ['midas', 'Nos han medido y han decidido que aún no valemos la pena.'],
      ],
    },
    4: {
      intro: [
        ['midas', 'Un guerrero de obsidiana y un raptor que le rodea las piernas como un perro.'],
        ['arlem', 'El raptor abre camino, el guerrero cierra. Nosotros nos quedamos en medio.'],
        ['voz', 'Mi guerrero no teme a la muerte. Su raptor se la come.'],
      ],
      outro: [
        ['arlem', 'El raptor ha huido y el guerrero ha caído de rodillas, sin soltar el macuahuitl.'],
        ['midas', 'La obsidiana está caliente. Alguien la ha forjado hace poco.'],
      ],
    },
    5: {
      intro: [
        ['midas', 'La jungla se ha puesto en fila: primero el raptor, luego el guerrero.'],
        ['pepe', 'Les gusta el orden. A mí también, cuando es para pelear.'],
        ['voz', 'Los que van primero son los que ya no cuentan. El último siempre es mío.'],
      ],
      outro: [
        ['pepe', 'El raptor ha caído y el guerrero se ha quedado solo. No ha retrocedido.'],
        ['midas', 'Ha dado un paso hacia nosotros. Eso es lo que hace un hombre que ya está muerto.'],
      ],
    },
    6: {
      intro: [
        ['midas', 'Dos guerreros de obsidiana, uno con el pecho abierto y otro sin una sola marca. El de las marcas manda.'],
        ['magordito', 'El que está entero no ha peleado nunca. Eso lo hace peor.'],
        ['voz', 'Mis soldados se rompen para aprender. El que no se ha roto aún no ha empezado.'],
      ],
      outro: [
        ['magordito', 'El guerrero intacto ha caído primero. La jungla se ha reído.'],
        ['midas', 'Y el roto ha tardado más en morir. La mazmorra premia a los que aguantan.'],
      ],
    },
    7: {
      intro: [
        ['midas', 'Un guerrero y dos raptores, todos mirando al mismo árbol hueco.'],
        ['arlem', 'Ese árbol no es un árbol. Es una puerta disfrazada.'],
        ['voz', 'La jungla tiene puertas. Ninguna se abre para vosotros.'],
      ],
      outro: [
        ['arlem', 'El árbol se ha cerrado cuando han caído. No hemos llegado a ver qué había dentro.'],
        ['midas', 'Mejor. Ya lo veremos cuando no haya nadie que lo defienda.'],
      ],
    },
    8: {
      intro: [
        ['midas', 'Dos raptores arriba, en las ramas, y un guerrero abajo que no levanta la vista.'],
        ['pepe', 'Arriba plumas, abajo piedra. Me quedo con el del medio: yo.'],
        ['voz', 'Mi guerrero no necesita mirar. Sabe dónde estáis.'],
      ],
      outro: [
        ['pepe', 'Los raptores han caído de las ramas y el guerrero ha dejado el macuahuitl.'],
        ['midas', 'Lo ha dejado con cuidado. Eso no es rendirse: es dejar algo para el siguiente.'],
      ],
    },
    9: {
      intro: [
        ['midas', 'Dos guerreros de obsidiana y un raptor que corre entre ellos como si jugara.'],
        ['magordito', 'Están practicando. Con nosotros.'],
        ['voz', 'La jungla no aprende. Yo ya lo sabía todo de vosotros.'],
      ],
      outro: [
        ['magordito', 'El raptor ha caído y los guerreros han muerto de pie.'],
        ['midas', 'La jungla se ha quedado en silencio. Ese silencio tiene hambre.'],
      ],
    },
    10: {
      intro: [
        ['midas', 'Dos guerreros y dos raptores, en cruz, delante de una alabarda clavada en la tierra.'],
        ['arlem', 'La alabarda no es de ellos. Es de lo que espera detrás.'],
        ['voz', 'Mi caballero del trueno os espera. Ha afilado su arma con vuestros nombres.'],
      ],
      outro: [
        ['arlem', 'La alabarda ha empezado a vibrar. No es el viento.'],
        ['midas', 'Es él. Y viene con la tormenta puesta.'],
      ],
    },
  },
  5: {
    2: {
      intro: [
        ['midas', 'El aire brilla y me cuesta saber dónde acaban mis dedos y empieza la luz.'],
        ['pepe', 'A mí me acaba de hablar una seta. No pienso responderle.'],
        ['voz', 'Aquí todo es amable hasta que dejas de ser útil.'],
      ],
      outro: [
        ['pepe', 'La seta se ha callado al ver tu martillo. Buena seta.'],
        ['midas', 'He dejado un rastro de polvo dorado al caminar. Ya no puedo evitarlo.'],
      ],
    },
    3: {
      intro: [
        ['midas', 'Un dragón feérico y un unicornio de cuerno de cristal. Ninguno de los dos pisa el suelo.'],
        ['arlem', 'El unicornio no ataca si no lo miras. El dragón ataca si dejas de mirarlo.'],
        ['voz', 'La pureza también muerde cuando la obligas a elegir.'],
      ],
      outro: [
        ['arlem', 'El unicornio se ha ido sin dejar de mirarnos. Es lo más educado que ha pasado hoy.'],
        ['midas', 'El dragón no se ha ido. Se ha hecho pequeño y se ha metido en las flores.'],
      ],
    },
    4: {
      intro: [
        ['midas', 'Un grifo dorado sobrevolando el claro. Las plumas suenan como monedas.'],
        ['pepe', 'Todo en este bosque suena a dinero. Empiezo a sospechar.'],
        ['voz', 'Mis grifos cobran el peaje en carne. No acepto otra moneda.'],
      ],
      outro: [
        ['pepe', 'Nadie ha pagado peaje. Estoy orgulloso y un poco mareado.'],
        ['midas', 'Ha dejado plumas en el suelo formando un camino. Es una invitación.'],
      ],
    },
    5: {
      intro: [
        ['midas', 'El dragón y el grifo se turnan para rodearnos. Nunca están los dos del mismo lado.'],
        ['magordito', 'Están cazando. Y nosotros somos la pieza que se mueve.'],
        ['voz', 'No os matarán rápido. En este bosque la carne se guarda para las fiestas.'],
      ],
      outro: [
        ['magordito', 'El grifo ha caído y el dragón ha huido hacia la luz.'],
        ['midas', 'La luz se ha vuelto más densa donde ha pasado. Está creciendo.'],
      ],
    },
    6: {
      intro: [
        ['midas', 'Un unicornio y un grifo, uno a cada lado de un arroyo que corre hacia arriba.'],
        ['pepe', 'El agua va hacia arriba. Eso no es normal ni en mi cocina.'],
        ['voz', 'Mi arroyo lleva lo que robo. Hoy lleva prisa.'],
      ],
      outro: [
        ['pepe', 'El arroyo se ha parado cuando han caído. Ahora huele a oro mojado.'],
        ['midas', 'Y el olor sube hacia el árbol grande. Todo sube hacia el árbol grande.'],
      ],
    },
    7: {
      intro: [
        ['midas', 'Dos dragones feéricos enroscados en las ramas y un unicornio que no levanta la cabeza.'],
        ['arlem', 'El unicornio está triste. Eso lo hace más peligroso.'],
        ['voz', 'Hasta la tristeza obedece aquí, si sabes qué prometerle.'],
      ],
      outro: [
        ['arlem', 'Los dragones han caído como fruta madura. El unicornio ni ha mirado.'],
        ['midas', 'Ha desaparecido en el sitio donde estaba. Sin ruido, sin luz, sin nada.'],
      ],
    },
    8: {
      intro: [
        ['midas', 'Dos unicornios y un grifo. Los tres llevan mi mismo polvo en los cascos.'],
        ['magordito', 'Se están formando con tu aura, Midas. Cada vez que respiras, crecen.'],
        ['voz', 'Tu cuerpo ya no me sirve entero. Pero tu polvo es un ejército maravilloso.'],
      ],
      outro: [
        ['magordito', 'Los he dispersado. Vuelven a formarse más lejos, más rápido.'],
        ['midas', 'Cada vez que respiro les doy un poco más de mí. Tengo que dejar de respirar tan hondo.'],
      ],
    },
    9: {
      intro: [
        ['midas', 'Un dragón, un unicornio y un grifo, los tres quietos delante de un árbol de tronco dorado.'],
        ['pepe', 'Ese árbol tiene monedas en vez de hojas. ¿Quién riega eso?'],
        ['voz', 'Ese árbol soy yo. Lo planté con todo lo que te quité.'],
      ],
      outro: [
        ['pepe', 'El árbol ha perdido las hojas. Las monedas se han hundido en la tierra.'],
        ['midas', 'Está recogiendo lo que sembró. Quiere que llegue al final con las manos vacías.'],
      ],
    },
    10: {
      intro: [
        ['midas', 'Cuatro criaturas delante de una puerta de rosas doradas. Cada rosa tiene un ojo.'],
        ['arlem', 'Y todos nos miran a nosotros. No a la puerta.'],
        ['voz', 'El último de mis caballeros os espera con las alas abiertas.'],
      ],
      outro: [
        ['arlem', 'Las rosas se han cerrado cuando han caído. Ha sido lo más desagradable de la tarde.'],
        ['midas', 'Y detrás hay una escalera de luz. Está empezando a dolerme la ausencia de mí misma.'],
      ],
    },
  },
};

const BOSS_INTROS: Record<string, Beat[]> = {
  midas_dungeon_boss_mimico: [
    ['midas', 'El musgo se aparta del oro como si tuviera miedo de tocarlo.'],
    ['pepe', 'Hay un cofre en el centro que me está mirando. Los cofres no miran.'],
    ['voz', 'Ese cofre guarda mi primer pacto. Y lleva siglos cobrando intereses.'],
  ],
  midas_dungeon_boss_caballero: [
    ['midas', 'Mi aliento se queda en el aire antes de salir. Este frío no es del invierno.'],
    ['arlem', 'La lanza está clavada en la nieve y la nieve no se derrite alrededor.'],
    ['voz', 'Él guarda la puerta que yo no me atreví a cruzar.'],
  ],
  midas_dungeon_boss_savana: [
    ['midas', 'Un trono de arena negra y, sentado, un dios con cabeza de chacal.'],
    ['pepe', 'Ese perro tiene mi altura y peor carácter.'],
    ['voz', 'Fue rey antes que yo. Ahora solo es el portero de mi forja.'],
  ],
  midas_dungeon_boss_jungla: [
    ['midas', 'La tormenta se ha parado justo encima de nosotros. Solo encima.'],
    ['magordito', 'La alabarda tiene runas que no reconozco. Eso no me había pasado nunca.'],
    ['voz', 'El trueno obedece a quien le da un nombre. Yo se lo di.'],
  ],
  midas_dungeon_boss_feerico: [
    ['midas', 'Las rosas se han abierto todas a la vez. Huele a miel y a tormenta.'],
    ['arlem', 'Las alas le brillan más que el oro del suelo. No es un hada: es un arma.'],
    ['voz', 'El último de mis caballeros. El único que me quiso sin pedirme nada.'],
  ],
};

/** En el Núcleo habla el Núcleo con el cuerpo de Midas, nunca la diosa. */
const REMATCH_INTROS: Record<string, Beat[]> = {
  midas_dungeon_rematch_c2: [
    ['voz', 'La nieve todavía recuerda vuestro olor. Aquí os vi beber medio frasco escondidos detrás de un témpano.'],
    ['voz', 'Mi Caballero de Escarcha fue piadoso. Yo no pienso serlo.'],
    ['arlem', 'No le contestéis. No es Midas; es lo que lleva su cara.'],
    ['voz', 'Vuestras prisas, vuestras curas, el turno en el que casi os quedáis sin nadie. Todo eso está aquí dentro, y todo eso os va a fallar.'],
  ],
  midas_dungeon_rematch_c3: [
    ['voz', 'Las dunas siguen ardiendo con vuestro sudor. En Luxxor os salvó un golpe de suerte; aquí no habrá suerte.'],
    ['voz', 'El Anubis de arena fue un ensayo. Ya sé cómo se mueve un héroe cuando no espera salir.'],
    ['pepe', 'Habla como si nos hubiera visto... Es que nos ha visto. Por eso da tanto asco.'],
    ['voz', 'Cada herida que os hice allí la llevo escrita en este cuerpo.'],
  ],
  midas_dungeon_rematch_c4: [
    ['voz', 'La jungla me contó que llegasteis con el alma sujeta con hilos. Aquí los hilos los corto yo.'],
    ['voz', 'Vuestro nigromante ató el aura de Midas con un nudo. Un nudo bonito. Lo llevo en este cuerpo como un adorno.'],
    ['magordito', 'Yo até ese nudo. Y sigue en pie, aunque ella diga lo contrario.'],
    ['voz', 'Los tambores de Kaanil ya no llaman a la lluvia. Ahora llaman a mi caballero.'],
  ],
  midas_dungeon_rematch_c5: [
    ['voz', 'El bosque de luz os vio creeros invencibles. Yo también lo vi, y me reí con vuestra voz.'],
    ['voz', 'Midas se deshacía en polvo entre vuestros brazos y aun así seguisteis. Eso me gustó: es más divertido cuando hay esperanza.'],
    ['pepe', 'No le habléis. Cada palabra que dice es para que nos quedemos quietos escuchando.'],
    ['voz', 'Quedaos quietos, pues. Solo un momento más.'],
  ],
};

const REMATCH_OUTROS: Record<string, Beat[]> = {
  midas_dungeon_rematch_c2: [
    ['pepe', 'El caballero de la nieve ha caído. Y sigue hablando como si tuviera más.'],
    ['voz', 'Perder una copia no me duele. Me enseña cuánto aguantáis antes de romperos.'],
    ['voz', 'Caminad. Aún me quedan caras vuestras que imitar.'],
  ],
  midas_dungeon_rematch_c3: [
    ['arlem', 'La copia del desierto ha caído. El calor no se ha ido con ella.'],
    ['voz', 'Bien hecho. Habéis matado algo que ya sabía cómo ibais a matarlo.'],
  ],
  midas_dungeon_rematch_c4: [
    ['magordito', 'La copia del trueno se ha deshecho en ceniza. El nudo resiste.'],
    ['voz', 'Los nudos se deshacen, nigromante. Como todo lo que atáis.'],
  ],
  midas_dungeon_rematch_c5: [
    ['pepe', 'La copia del bosque está rota. Ya solo queda... lo que sea que esté al final.'],
    ['voz', 'Sí. Ya solo queda lo que os está hablando.'],
  ],
};

const AI_BOSS_INTRO: Beat[] = [
  ['voz', 'Os he visto crecer desde la primera puerta de mi bóveda. Vuestras pociones, vuestros orbes, la vez que casi os apagáis: todo está en mí.'],
  ['pepe', 'Midas... se mueve como un títere y sonríe como si nos conociera. Eso no es ella.'],
  ['voz', 'Midas ya no está en este cuerpo. Lo que queda es mío, y no pienso devolverlo. Lo único que falta sois vosotros.'],
  ['arlem', 'Entonces la sacaremos de ahí. ¡Caldo de Dragón, a por el Núcleo!'],
];

export const parseMidasMiniId = (
  missionId: string | null | undefined
): { baseId: string; kind: MidasMiniKind } | null => {
  if (!missionId) return null;
  if (missionId.endsWith(MIDAS_MINI_INTRO_SUFFIX)) {
    return { baseId: missionId.slice(0, -MIDAS_MINI_INTRO_SUFFIX.length), kind: 'intro' };
  }
  if (missionId.endsWith(MIDAS_MINI_OUTRO_SUFFIX)) {
    return { baseId: missionId.slice(0, -MIDAS_MINI_OUTRO_SUFFIX.length), kind: 'outro' };
  }
  if (missionId.endsWith(MIDAS_MINI_SCENE_SUFFIX)) {
    return { baseId: missionId.slice(0, -MIDAS_MINI_SCENE_SUFFIX.length), kind: 'escena' };
  }
  return null;
};

/** Misión base de una sala que puede tener mini diálogo (null si ya tiene cinemática propia). */
const miniBaseInfo = (
  missionId: string
): { chapter: number; level: number | null; boss?: string } | null => {
  const level = parseGoldRunLevelMissionId(missionId);
  if (level) {
    // La primera puerta de cada tramo ya tiene su cinemática de introducción propia.
    if (level.level === 1) return null;
    return { chapter: level.chapter, level: level.level };
  }
  if (BOSS_CONTEXT[missionId]) {
    return { chapter: BOSS_CONTEXT[missionId].chapter, level: null, boss: missionId };
  }
  if (REMATCH_CHAPTER[missionId]) {
    return { chapter: REMATCH_CHAPTER[missionId], level: null, boss: missionId };
  }
  return null;
};

export const midasMiniIntroId = (missionId: string | null | undefined): string | null =>
  missionId && miniBaseInfo(missionId) ? `${missionId}${MIDAS_MINI_INTRO_SUFFIX}` : null;

/** Id de la escena de entrada vista sola, sin combate. */
export const midasMiniSceneId = (missionId: string | null | undefined): string | null =>
  missionId && miniBaseInfo(missionId) ? `${missionId}${MIDAS_MINI_SCENE_SUFFIX}` : null;

export const midasMiniOutroId = (missionId: string | null | undefined): string | null => {
  if (!missionId) return null;
  const base = miniBaseInfo(missionId);
  if (!base) return null;
  // Los jefes de cada tramo ya tienen su epílogo propio; las copias del Núcleo no.
  if (base.boss && BOSS_CONTEXT[base.boss]) return null;
  return `${missionId}${MIDAS_MINI_OUTRO_SUFFIX}`;
};

const line = (
  id: string,
  who: Who,
  text: string,
  ctx: ChapterContext,
  kind: 'intro' | 'outro',
  index: number,
  possessed: boolean
): DialogueLine => {
  const meta = S[who];
  // En el corazón del semiplano la voz ya tiene cuerpo: el de Midas.
  const possessedVoice = who === 'voz' && possessed;
  const pose = possessedVoice
    ? 'idle'
    : who === 'midas'
      ? ctx.midasPose
      : who === 'voz'
        ? ctx.systemPose
        : meta.pose;
  return {
    id,
    act: 1,
    actTitle: ctx.theme,
    speakerId: possessedVoice ? 'midas_poseida' : meta.id,
    speakerName: possessedVoice ? 'Midas Poseída' : meta.name,
    speakerTitle: possessedVoice
      ? 'Núcleo Encarnado // Corazón del Semiplano'
      : meta.title,
    speakerSide: meta.side,
    pose,
    emotion: kind === 'intro' ? introEmotion[who] : meta.outroEmotion,
    text,
    background: ctx.bg,
    ...(ctx.overlay ? { bgOverlay: ctx.overlay } : {}),
    soundEffect: who === 'pepe' && kind === 'outro' ? 'laugh' : meta.sfx,
    ...(who === 'voz' && kind === 'intro' && index === 0 ? { shakeScreen: true } : {}),
  };
};

const beatsToLines = (
  baseId: string,
  beats: Beat[],
  ctx: ChapterContext,
  kind: 'intro' | 'outro',
  possessed: boolean
): DialogueLine[] =>
  beats.map(([who, text], i) =>
    line(`${baseId}_mini_${kind}_${i + 1}`, who, text, ctx, kind, i, possessed)
  );

/** Construye el mini diálogo de una sala; null si esa misión ya tiene cinemática propia. */
export const buildMidasMiniDialogue = (
  baseId: string,
  kind: MidasMiniKind
): DialogueLine[] | null => {
  const info = miniBaseInfo(baseId);
  if (!info) return null;
  const ctx = CHAPTERS[info.chapter] ?? CHAPTERS[1];
  const wantsIntro = kind === 'intro' || kind === 'escena';

  if (info.boss) {
    // Las copias del Núcleo hablan con el cuerpo de Midas; los jefes de tramo, no.
    const possessed =
      info.boss === 'midas_dungeon_boss_midas_poseida' || Boolean(REMATCH_CHAPTER[info.boss]);
    const beats = wantsIntro
      ? info.boss === 'midas_dungeon_boss_midas_poseida'
        ? AI_BOSS_INTRO
        : REMATCH_INTROS[info.boss] ?? BOSS_INTROS[info.boss]
      : REMATCH_OUTROS[info.boss];
    return beats
      ? beatsToLines(baseId, beats, ctx, wantsIntro ? 'intro' : 'outro', possessed)
      : null;
  }

  const scene = info.level ? ROOMS[info.chapter]?.[info.level] : undefined;
  if (!scene) return null;
  return beatsToLines(
    baseId,
    wantsIntro ? scene.intro : scene.outro,
    ctx,
    wantsIntro ? 'intro' : 'outro',
    false
  );
};
