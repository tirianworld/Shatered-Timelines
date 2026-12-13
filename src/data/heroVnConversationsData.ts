import type { HeroVnConversation } from './heroAffinityData';

/**
 * Conversaciones de Novela Visual 100% particulares y escritas a medida
 * para TODOS los héroes del menú de héroes (sin plantillas modulares).
 */
export const HERO_VN_CONVERSATIONS_BY_ID: Record<string, HeroVnConversation[]> = {
  kairon: [
    {
      id: 'kairon_vn_1',
      topic: 'Cuernos rotos',
      prompt:
        'No eres la primera persona que se fija en mis cuernos rotos ni en esta gabardina agujereada. En Kaliria las cicatrices cuentan más verdades que los apellidos.',
      choices: [
        {
          id: 'a',
          label: '«Esas marcas demuestran que seguiste en pie cuando otros cayeron.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Bien visto. No me fío fácil de nadie, pero contigo no siento que tenga que vigilar mi espalda.',
        },
        {
          id: 'b',
          label: '«Si necesitas remendar la gabardina, en Icespear hay buen cuero.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Ja, gracias... aunque perdería su encanto de cazador errante si pareciera recién comprada.',
        },
        {
          id: 'c',
          label: '«La verdad, das un poco de miedo con esa pinta.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Mejor. Así las presas se lo piensan dos veces antes de desenfundar.',
        },
      ],
    },
    {
      id: 'kairon_vn_2',
      topic: 'Plomo y acero',
      prompt:
        'A veces me preguntan por qué cargo dos pistolas y además una espada larga. El plomo abre el camino... pero ¿sabes qué cierra el trato?',
      choices: [
        {
          id: 'a',
          label: '«El filo de tu Acero Astral dictando la sentencia final.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Exacto. Se nota que prestas atención cuando combato. Da gusto trabajar con alguien así.',
        },
        {
          id: 'b',
          label: '«Tener siempre un plan B cuando se acaban las balas.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Práctico y directo. En Kaliria eso te mantiene respirando un día más.',
        },
        {
          id: 'c',
          label: '«¿No es demasiado peso innecesario?»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Si te sobra peso, es que aún no has cazado nada lo bastante peligroso.',
        },
      ],
    },
    {
      id: 'kairon_vn_3',
      topic: 'Corte limpio',
      prompt:
        'Después de pasar días oliendo a pólvora y barro, agradezco algo que tenga precisión y calma en el plato... ¿sabes a qué me refiero?',
      choices: [
        {
          id: 'a',
          label: '«Un buen Sushi Nigiri de Salmón, corte limpio y sin adornos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Acertaste de lleno. Eres más observador de lo que aparentas. Invito yo la próxima ronda.',
        },
        {
          id: 'b',
          label: '«Algo ligero que no te quite reflejos al desenfundar.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Buen instinto. El estómago lleno pero la mente despejada.',
        },
        {
          id: 'c',
          label: '«Un buen estofado grasiento hasta reventar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Eso déjaselo a Pepe Loux. Yo necesito pulso firme.',
        },
      ],
    },
  ],

  el_baron: [
    {
      id: 'el_baron_vn_1',
      topic: 'Deudas y contratos',
      prompt:
        'Todo en Icespear tiene un precio: la información, el acero, las lealtades... Dime, ¿cuánto crees que vale nuestra alianza actual?',
      choices: [
        {
          id: 'a',
          label: '«Más que todo el oro del Mercado Negro: juntos ganamos todos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Heh... excelente respuesta. Ambición y visión a largo plazo. Me encanta invertir en socios como tú.',
        },
        {
          id: 'b',
          label: '«Lo justo para que ambos salgamos beneficiados de cada trato.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Un acuerdo equilibrado siempre dura más que una estafa. Aceptable.',
        },
        {
          id: 'c',
          label: '«No me fío de tus tratos oscuros ni un pelo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué aburrida prudencia... sin riesgo nunca poseerás nada importante.',
        },
      ],
    },
    {
      id: 'el_baron_vn_2',
      topic: 'Subastas clandestinas',
      prompt:
        'Esta noche hay movimientos interesantes tras la puerta secreta del fondo. Si te ofreciera el asiento de honor en mi subasta privada, ¿qué harías?',
      choices: [
        {
          id: 'a',
          label: '«Aceptaría encantado: quien controla la información controla la batalla.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Magnífico! Sabía que detrás de esa fachada heroica había una mente digna de mi mesa.',
        },
        {
          id: 'b',
          label: '«Iría solo para vigilar que no se venda nada peligroso.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Jeje, siempre el guardián responsable. Al menos sabes dónde mirar.',
        },
        {
          id: 'c',
          label: '«Denunciaría la subasta a la guardia de Icespear.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué ingenuidad tan entrañable... ¿quién crees que paga a la guardia?',
        },
      ],
    },
    {
      id: 'el_baron_vn_3',
      topic: 'Paladar de magnate',
      prompt:
        'Esta taberna tiene su encanto rústico, no lo niego, pero un caballero del Mercado Negro merece un plato a su altura. ¿Qué ordenarías para mí?',
      choices: [
        {
          id: 'a',
          label: '«Cangrejo Thermidor Gratinado, digno de la mesa más exclusiva.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Brillante! Por fin alguien con clase verdadera en este lugar. Te concederé un favor especial.',
        },
        {
          id: 'b',
          label: '«El vino más caro de la bodega y queso curado.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'No está nada mal. Tienes nociones decentes de etiqueta.',
        },
        {
          id: 'c',
          label: '«Un mendrugo de pan duro, que no hace falta tanto lujo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Insultar mi paladar es una forma muy torpe de hacer negocios.',
        },
      ],
    },
  ],

  pepe_loux: [
    {
      id: 'pepe_vn_1',
      topic: 'Orgullo de la Casa Loux',
      prompt:
        '¡Bwahaha! Mira este oro forjado de la Casa Loux. En mi linaje decimos que un arma buena refleja el alma de quien la empuña. ¿Qué ves en la mía?',
      choices: [
        {
          id: 'a',
          label: '«El corazón inquebrantable de un patriarca que jamás abandona a los suyos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JAJAJA! ¡Por las barbas de Erebor, qué gran halago! ¡Esta ronda la pago yo, hermano!',
        },
        {
          id: 'b',
          label: '«Una forja impecable que aguanta cualquier asedio.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Bien visto! Ningún enemigo rompe el acero de los Loux.',
        },
        {
          id: 'c',
          label: '«Un poco demasiado ostentosa con tanto oro, ¿no?»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Blasfemia! ¡El oro de la Casa Loux es honor puro, no adorno!',
        },
      ],
    },
    {
      id: 'pepe_vn_2',
      topic: 'Brindis en la barra',
      prompt:
        '¡Oye! La cerveza de Icespear está helada y la barra animada. ¿Con qué plato deberíamos acompañar estas jarras?',
      choices: [
        {
          id: 'a',
          label: '«¡Con un Steak & Chips Clásico jugoso y recién hecho!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡BWAHAHA! ¡Sabía que tenías paladar de campeón! ¡Que traigan dos raciones!',
        },
        {
          id: 'b',
          label: '«Con algo bien caliente recién salido del fogón.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Eso nunca falla! Un enano no pelea con el estómago vacío.',
        },
        {
          id: 'c',
          label: '«Mejor no comas mucho, que luego pesas demasiado.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Bah! Sin banquete no hay fuerza en el martillo.',
        },
      ],
    },
    {
      id: 'pepe_vn_3',
      topic: 'Égida Familiar',
      prompt:
        'Cuando entramos en combate siempre me planto delante para aguantar las embestidas. ¿Confías en mi Égida Familiar?',
      choices: [
        {
          id: 'a',
          label: '«Con los ojos cerrados: eres la muralla que sostiene a todo el grupo.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Esa es la respuesta que quería oír! ¡Ni un dragón pasará sobre mí mientras estés detrás!',
        },
        {
          id: 'b',
          label: '«Claro, pero avísame si necesitas refuerzos a tiempo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Trato hecho, comandante! Cuidaremos las espaldas unos de otros.',
        },
        {
          id: 'c',
          label: '«A veces creo que te lanzas sin mirar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Hmpf... ya te demostraré en la próxima pelea cómo resiste un Loux.',
        },
      ],
    },
  ],

  aeliana: [
    {
      id: 'aeliana_vn_1',
      topic: 'Lectura de constelaciones',
      prompt:
        'Anoche consulté las puertas astrales sobre nuestro futuro. Las estrellas rara vez se alinean con tanta claridad alrededor de alguien como tú...',
      choices: [
        {
          id: 'a',
          label: '«Si las estrellas nos guían juntos, no temo a ningún destino.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Qué serenidad tan hermosa... Incluso el cosmos parece sonreír cuando pronuncias esas palabras.',
        },
        {
          id: 'b',
          label: '«¿Y qué dicen las estrellas de nuestra próxima misión?»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Hablan de pruebas difíciles, pero también de una luz que no se apagará.',
        },
        {
          id: 'c',
          label: '«Yo no creo en astrología, prefiero la fuerza bruta.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué pena... el cielo guarda respuestas para quien se toma un instante para mirar arriba.',
        },
      ],
    },
    {
      id: 'aeliana_vn_2',
      topic: 'Distorsión temporal',
      prompt:
        'Cuando manipulo el tiempo en combate, un segundo puede sentirse como una eternidad silenciosa. ¿Qué harías si pudieras detener el reloj una hora aquí?',
      choices: [
        {
          id: 'a',
          label: '«La pasaría conversando contigo tranquilamente, sin guerras ni prisas.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Oh... me has dejado sin palabras. Ojalá pudiera concedernos ese instante eterno.',
        },
        {
          id: 'b',
          label: '«Aprovecharía para estudiar tus mapas astrales contigo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Sería un placer enseñarte los secretos de las constelaciones.',
        },
        {
          id: 'c',
          label: '«Me echaría una siesta larga, la verdad.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Vaya... un uso muy terrenal para un milagro arcano.',
        },
      ],
    },
    {
      id: 'aeliana_vn_3',
      topic: 'Calor en la noche',
      prompt:
        'Pasar horas observando el firmamento helado deja las manos frías. ¿Qué plato reconfortante compartirías conmigo bajo las estrellas?',
      choices: [
        {
          id: 'a',
          label: '«Una Fondue Suiza de Queso Fundido bien caliente para compartir.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Has leído mi mente como si fuera un cometa! Es mi debilidad absoluta.',
        },
        {
          id: 'b',
          label: '«Un caldo caliente recién servido de la chimenea.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Qué detalle tan dulce. Seguro que nos devuelve el calor enseguida.',
        },
        {
          id: 'c',
          label: '«Nada, mejor comer rápido y seguir marchando.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Incluso las estrellas descansan entre eclipse y eclipse...',
        },
      ],
    },
  ],

  prometeo: [
    {
      id: 'prometeo_vn_1',
      topic: 'Fuego verde',
      prompt:
        'La gente siempre se aparta cuando enciendo mi espada de fuego verde y huelen el rito de sangre. Dime la verdad, ¿te inquieta mi magia?',
      choices: [
        {
          id: 'a',
          label: '«Para nada: tus llamas verdes son la chispa que nos asegura la victoria.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JA! ¡Eso es hablar claro! Contigo puedo soltar todo mi fuego sin miedo a quemar a nadie del equipo.',
        },
        {
          id: 'b',
          label: '«Mientras apunte hacia los enemigos, por mí que arda todo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Trato hecho! Ninguna presa herida escapa a mis llamas.',
        },
        {
          id: 'c',
          label: '«Sí, la verdad es que podrías incendiar la taberna entera.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Eh! Solo ocurrió una vez... y aquella mesa ya estaba vieja.',
        },
      ],
    },
    {
      id: 'prometeo_vn_2',
      topic: 'Rito de sangre',
      prompt:
        'Como Cazador de Sangre, siento hervir el pulso cuando un enemigo sangra en batalla. ¿Cómo prefieres que remate a los jefes?',
      choices: [
        {
          id: 'a',
          label: '«Desata tu Bola de Fuego en el momento justo: confío en tu instinto de cazador.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Así me gusta! Prepárate para ver el espectáculo pirotécnico más brutal de Icespear.',
        },
        {
          id: 'b',
          label: '«Ve desgastándolos con Fire Bolt y remata cuando estén debilitados.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Buena táctica. Cuando huelan a ceniza sabrán que ya es tarde.',
        },
        {
          id: 'c',
          label: '«Mejor guarda tus hechizos y no llames la atención.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Un Genasi de fuego pasando desapercibido? ¡Qué aburrimiento!',
        },
      ],
    },
    {
      id: 'prometeo_vn_3',
      topic: 'Sabor ardiente',
      prompt:
        'Si vamos a cenar aquí, que no me traigan nada soso. ¡Quiero algo que pique como el aliento de un dragón!',
      choices: [
        {
          id: 'a',
          label: '«¡Un Wok Crujiente de Verduras Picantes con guindilla a fuego vivo!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡SÍII! ¡Justo eso! ¡Por fin alguien que entiende que la comida tiene que arder!',
        },
        {
          id: 'b',
          label: '«Le pediré al cocinero que le eche el doble de pimentón a tu plato.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Buen detalle! Cuanto más rojo salga el plato, mejor.',
        },
        {
          id: 'c',
          label: '«El picante sienta mal al estómago, come algo suave.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Mi sangre es literalmente fuego! Lo suave es lo que me sienta mal.',
        },
      ],
    },
  ],

  arlem_diaz: [
    {
      id: 'arlem_vn_1',
      topic: 'Nueva balada',
      prompt:
        'Estoy componiendo una nueva canción para levantar el ánimo del grupo antes de bajar a las mazmorras. ¿Qué tono crees que funcionará mejor?',
      choices: [
        {
          id: 'a',
          label: '«Una melodía épica que cuente cómo superamos cada derrota juntos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Sí! ¡Justo esa chispa me faltaba! Esta noche termino el estribillo en tu honor.',
        },
        {
          id: 'b',
          label: '«Algo alegre para cantar mientras brindamos en la taberna.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Me gusta! Con Pepe llevando el ritmo en la barra será un éxito seguro.',
        },
        {
          id: 'c',
          label: '«Mejor no toques nada, prefiero el silencio.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Ay... directo al corazón de un bardo. Qué público tan duro.',
        },
      ],
    },
    {
      id: 'arlem_vn_2',
      topic: 'Sombras del pasado',
      prompt:
        'A veces pienso en mi familia... nunca creyeron que saldría de mis vicios ni que llegaría lejos. ¿Crees que de verdad estoy cambiando?',
      choices: [
        {
          id: 'a',
          label: '«Cada vez que curas e inspiras al equipo demuestras cuánto vales.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Gracias... necesitaba escuchar eso. Contigo siento que por fin estoy escribiendo mi propia historia.',
        },
        {
          id: 'b',
          label: '«Lo importante no es de dónde vienes, sino hacia dónde vamos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Tienes razón. Mirar atrás solo desafina las cuerdas.',
        },
        {
          id: 'c',
          label: '«Mientras no falles tus curaciones, me da igual tu pasado.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Vaya... pensé que éramos algo más que compañeros de trabajo.',
        },
      ],
    },
    {
      id: 'arlem_vn_3',
      topic: 'Antojo de medianoche',
      prompt:
        'Después de tocar el laúd tres horas seguidas me muero de hambre. ¿Qué me recomendarías pedir en la cocina?',
      choices: [
        {
          id: 'a',
          label: '«Pan de Ajo Tostado al Horno, crujiente y recién salido.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Cómo me conoces! Ese aroma a ajo y mantequilla me devuelve la inspiración al instante.',
        },
        {
          id: 'b',
          label: '«Lo que sea que esté preparando el cocinero hoy.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Siempre es una buena sorpresa! Voy a asomarme al fogón.',
        },
        {
          id: 'c',
          label: '«Un vaso de agua y a dormir.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué crueldad... ¡un bardo no sobrevive solo a base de agua!',
        },
      ],
    },
  ],

  edacorn: [
    {
      id: 'edacorn_vn_1',
      topic: 'Sombras de Caldo de Dragón',
      prompt:
        'En Caldo de Dragón cada uno hace ruido a su manera, pero alguien tiene que moverse en silencio, abrir cerraduras y dar el golpe decisivo antes de que nos vean venir.',
      choices: [
        {
          id: 'a',
          label: '«Tu sigilo y tus golpes precisos nos han salvado el pellejo mil veces.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Ja... se agradece que alguien se fije en el trabajo silencioso. Mientras yo vigile las sombras, Caldo de Dragón no caerá.',
        },
        {
          id: 'b',
          label: '«Haces un contraste genial con lo ruidosos que son los demás.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Créeme, alguien tiene que compensar el escándalo que arman en cada misión.',
        },
        {
          id: 'c',
          label: '«Esconderse en las sombras es de cobardes.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Díselo al guardia que cayó antes de siquiera oír mis pasos.',
        },
      ],
    },
    {
      id: 'edacorn_vn_2',
      topic: 'Golpe furtivo',
      prompt:
        'He estado afilando mis hojas y estudiando las salidas de emergencia de esta taberna por pura costumbre de pícaro. ¿Qué valoras más al entrar en territorio enemigo?',
      choices: [
        {
          id: 'a',
          label: '«Ir un paso por delante: explorar contigo y golpear donde menos lo esperan.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Exacto. Inteligencia, velocidad y un corte limpio. Contigo da gusto planear un golpe.',
        },
        {
          id: 'b',
          label: '«Saber siempre por dónde salir si la cosa se tuerce.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Regla de oro de cualquier pícaro que quiera vivir para contarlo.',
        },
        {
          id: 'c',
          label: '«Entrar tirando la puerta abajo sin pensar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Uf... luego me toca a mí desarmar las trampas mientras todos gritan.',
        },
      ],
    },
    {
      id: 'edacorn_vn_3',
      topic: 'Botín en la mesa',
      prompt:
        'Después de colarme por tejados, esquivar trampas y pelear por Caldo de Dragón, necesito un buen plato caliente que me devuelva las fuerzas.',
      choices: [
        {
          id: 'a',
          label: '«Una Lasaña Boloñesa Gratinada recién salida del horno.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Has dado en el blanco! Por una lasaña así hasta te dejo quedarte la mitad del botín.',
        },
        {
          id: 'b',
          label: '«Algo sabroso y rápido antes de volver a las sombras.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Práctico y directo. Me gusta cómo piensas.',
        },
        {
          id: 'c',
          label: '«Un poco de pan duro, que un pícaro no necesita lujos.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Para qué arriesgamos el cuello si ni siquiera cenamos bien?',
        },
      ],
    },
  ],

  roxanne: [
    {
      id: 'roxanne_vn_1',
      topic: 'Compás de lira',
      prompt:
        '¿Sabes cuál es el secreto de mi Velada Encantadora? Hacer que el enemigo sonría justo antes de que mi rapier cierre el telón~ ¿Qué te parece mi estilo?',
      choices: [
        {
          id: 'a',
          label: '«Elegante, hipnótico y letal: nadie brilla en escena como tú.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Oh, qué encanto eres! Con halagos tan sinceros te ganarás un bis privado esta noche~',
        },
        {
          id: 'b',
          label: '«Es súper útil para distraer a los enemigos duros.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Jeje, utilidad y glamour siempre pueden ir de la mano.',
        },
        {
          id: 'c',
          label: '«Un poco teatral para mi gusto.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Qué falta de sensibilidad artística! Tendré que educar tu oído.',
        },
      ],
    },
    {
      id: 'roxanne_vn_2',
      topic: 'Cuerdas doradas',
      prompt:
        'He estado afinando mi lira dorada junto a la chimenea. Si te dedicara una pieza esta noche, ¿qué emoción querrías sentir?',
      choices: [
        {
          id: 'a',
          label: '«La alegría de saber que celebraremos cada victoria juntos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Qué dulce! Prometo componer una sonata rosada solo para nosotros dos.',
        },
        {
          id: 'b',
          label: '«Una melodía relajante para descansar tras la batalla.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Cierra los ojos un momento, dejaré que la lira haga su magia.',
        },
        {
          id: 'c',
          label: '«Me da igual, toca la más corta.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Hmpf... mis orejas vulpin acaban de escuchar una enorme grosería.',
        },
      ],
    },
    {
      id: 'roxanne_vn_3',
      topic: 'Capricho dulce',
      prompt:
        'Después de tanta música y esgrima me apetece darme un capricho especial en la taberna. ¿Adivinas qué me vuelve loca?',
      choices: [
        {
          id: 'a',
          label: '«Unas Tortitas Clásicas recién hechas, esponjosas y doradas.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡SÍII! ¡Me has leído el corazón! Sabía que tenías un gusto maravilloso.',
        },
        {
          id: 'b',
          label: '«Algo dulce con aroma a canela y miel.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Casi das en el blanco! Me conoces bastante bien.',
        },
        {
          id: 'c',
          label: '«Un trozo de carne curada seca.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Ay, cielo... eso no tiene nada de glamuroso.',
        },
      ],
    },
  ],

  ragnavaldr: [
    {
      id: 'ragnavaldr_vn_1',
      topic: 'Lanzas gemelas',
      prompt:
        '¡El viento del páramo aúlla afuera, pero aquí dentro el fuego ruge bien! Dime, ¿sientes también la llamada salvaje cuando empieza la caza?',
      choices: [
        {
          id: 'a',
          label: '«Cuando desatas tu Furia Druídica, todo el escuadrón ruge contigo.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JAJAJA! ¡Tienes espíritu de lobo en el pecho! ¡Cazaremos juntos hasta el fin del invierno!',
        },
        {
          id: 'b',
          label: '«Prefiero mantener la cabeza fría, pero admiro tu fuerza.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'El hielo y la furia se complementan bien. Eres un buen líder.',
        },
        {
          id: 'c',
          label: '«Solo quiero acabar la misión rápido e irme a dormir.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Bah... el páramo no respeta a los que pelean sin fuego en la sangre.',
        },
      ],
    },
    {
      id: 'ragnavaldr_vn_2',
      topic: 'Piel de escarcha',
      prompt:
        'Mis pelajes ceremoniales guardan el olor de las cumbres de Kaliria. Muchos creen que un bárbaro druida no entiende de lealtad, solo de furia...',
      choices: [
        {
          id: 'a',
          label: '«Sé que tu furia nace precisamente para proteger a tu manada.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Nadie fuera de mi clan había entendido eso tan rápido. Desde hoy eres parte de mi manada.',
        },
        {
          id: 'b',
          label: '«Has demostrado tu lealtad en cada combate sin fallar.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Los hechos hablan más fuerte que cualquier palabra. Gracias.',
        },
        {
          id: 'c',
          label: '«Bueno, mientras aplastes enemigos, lo demás da igual.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'No soy una bestia sin mente. Recuérdalo.',
        },
      ],
    },
    {
      id: 'ragnavaldr_vn_3',
      topic: 'Festín del norte',
      prompt:
        '¡Tengo hambre de oso tras cruzar la nieve! ¿Qué banquete digno de los clanes helados pondrías sobre esta mesa?',
      choices: [
        {
          id: 'a',
          label: '«¡Fish & Chips de Salmón bien crujiente y recién frito!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡POR LOS ESPÍRITUS DEL HIELO! ¡Salmón crujiente con patatas! ¡Eres un hermano de verdad!',
        },
        {
          id: 'b',
          label: '«Un buen asado recién sacado de las brasas.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Suena de maravilla! ¡Que no falte humo ni calor!',
        },
        {
          id: 'c',
          label: '«Una sopita aguada para entrar en calor.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Agua caliente? ¡Eso no llena ni a un cachorro!',
        },
      ],
    },
  ],

  magordito: [
    {
      id: 'magordito_vn_1',
      topic: 'El peso del vacío',
      prompt:
        'Muchos me temen por dominar la nigromancia... y otros se ríen de mi apodo hasta que ven mis rayos oscuros. Tú, ¿qué ves cuando me miras?',
      choices: [
        {
          id: 'a',
          label: '«Veo a un aliado formidable cuya voluntad domina hasta la oscuridad.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Bwahaha! Por eso me caes bien. Tienes el ojo de un verdadero comandante.',
        },
        {
          id: 'b',
          label: '«Veo a alguien con quien prefiero brindar antes que pelear.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Sabia elección. ¡Camarero, trae otra jarra bien llena!',
        },
        {
          id: 'c',
          label: '«La verdad, el apodo "Magordito" sigue teniendo gracia.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Tsk... ten cuidado o probarás un rayo necrótico en las botas.',
        },
      ],
    },
    {
      id: 'magordito_vn_2',
      topic: 'Banquete tras la batalla',
      prompt:
        'El fuego del horno está al rojo vivo. Después de doblegar enemigos toda la tarde, ¿qué crees que merece un nigromante colosal?',
      choices: [
        {
          id: 'a',
          label: '«Un buen Boeuf Bourguignon con setas bien caliente y contundente.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Has dado en el clavo! Solo de pensarlo ya siento cómo ruge mi apetito.',
        },
        {
          id: 'b',
          label: '«Una ronda de cerveza helada de Icespear para todo el equipo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡No me quejo! Una jarra fría siempre levanta la moral.',
        },
        {
          id: 'c',
          label: '«Una ensaladita ligera para cuidar la línea.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Me estás tomando el pelo? ¡Los huesos necesitan guiso de verdad!',
        },
      ],
    },
    {
      id: 'magordito_vn_3',
      topic: 'Estrategia oscura',
      prompt:
        'En el próximo combate puedo desatar todo el poder del Fragmento del Dios Oscuro de golpe, o reservarlo para proteger al escuadrón. ¿Qué prefieres?',
      choices: [
        {
          id: 'a',
          label: '«Confío en tu instinto: tú decides el momento exacto del golpe final.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Esa confianza vale más que cualquier grimorio. No te decepcionaré.',
        },
        {
          id: 'b',
          label: '«Guárdalo para el jefe final, así aseguramos la victoria.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Plan sólido. Me contendré hasta ver al enemigo más grande.',
        },
        {
          id: 'c',
          label: '«Mejor quédate atrás y no toques nada.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Dejar a un nigromante mirando? Qué desperdicio de poder...',
        },
      ],
    },
  ],

  smurph_draco: [
    {
      id: 'smurph_vn_1',
      topic: 'Aterrizaje heroico',
      prompt:
        '¡Admítelo! Cuando despliego mis alas azul cobalto y caigo en picado con mi Aterrizaje Heroico, ¡es la entrada más épica de todo el reino!',
      choices: [
        {
          id: 'a',
          label: '«¡Sin duda! Solo tu aterrizaje ya deja temblando a los enemigos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JAJAJA! ¡Así se habla! La sangre de los dragones antiguos siempre merece una entrada gloriosa.',
        },
        {
          id: 'b',
          label: '«Es espectacular, aunque levanta un buen polvo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡El polvo es parte del espectáculo dramático!',
        },
        {
          id: 'c',
          label: '«Podrías simplemente caminar como todos los demás.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Tener alas de dragón y caminar? ¡Jamás!',
        },
      ],
    },
    {
      id: 'smurph_vn_2',
      topic: 'Fuego y rayo',
      prompt:
        'Puedo lanzar bolas de fuego dracónicas o soltar mi Aliento de Rayo por las fauces. ¿Cuál te impresiona más en plena batalla?',
      choices: [
        {
          id: 'a',
          label: '«Tu Aliento de Rayo: ilumina todo el campo como una tormenta viva.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Chisporroteo de orgullo! La próxima vez lo reservaré para despejarte el camino entero.',
        },
        {
          id: 'b',
          label: '«La combinación de ambos te hace imparable.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Buena respuesta! Un hechicero dracónico siempre tiene sorpresas bajo las escamas.',
        },
        {
          id: 'c',
          label: '«Ambos hacen demasiado ruido.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Un dragón silencioso no impone respeto!',
        },
      ],
    },
    {
      id: 'smurph_vn_3',
      topic: 'Apetito dracónico',
      prompt:
        'Volar sobre las montañas heladas toda la mañana me ha dejado con un hambre capaz de devorar un rebaño entero. ¿Qué pedimos?',
      choices: [
        {
          id: 'a',
          label: '«¡Una Milanesa Empanada Tradicional enorme y súper crujiente!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡UUFF, ME ENCANTA! ¡Dorada y crujiente como un tesoro! ¡Eres el mejor!',
        },
        {
          id: 'b',
          label: '«Un buen plato doble de carne del fogón.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Si es ración doble, cuenta conmigo!',
        },
        {
          id: 'c',
          label: '«Un par de bayas para picar algo ligero.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Bayas para un hechicero dracónico? ¡Eso no me llega ni a una muela!',
        },
      ],
    },
  ],

  arthorius: [
    {
      id: 'arthorius_vn_1',
      topic: 'Honor de caballero',
      prompt:
        'Defendí el paso de Icespear cuando todos creían que caeríamos. Dime, comandante: ¿qué virtud consideras la más noble en un líder?',
      choices: [
        {
          id: 'a',
          label: '«Proteger a los indefensos y jamás dejar a un aliado atrás.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Palabras dignas de la corona. Es un verdadero privilegio servir bajo tu estandarte.',
        },
        {
          id: 'b',
          label: '«Tomar decisiones firmes incluso en el peor momento.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Cierto. La duda en el frente cuesta vidas.',
        },
        {
          id: 'c',
          label: '«Ganar a cualquier precio, aunque haya que romper reglas.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Una victoria sin honor deja una mancha difícil de limpiar.',
        },
      ],
    },
    {
      id: 'arthorius_vn_2',
      topic: 'Carga de caballería',
      prompt:
        'He estado puliendo mi escudo real toda la tarde. Cuando ordenes la Carga de la Caballería, ¿dónde me necesitas primero?',
      choices: [
        {
          id: 'a',
          label: '«En el corazón de la batalla, abriendo brecha con tu Bastión del Rey.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Por el honor del reino! Mi escudo será un muro infranqueable para ti.',
        },
        {
          id: 'b',
          label: '«Cubriendo a nuestros magos y curanderos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Una orden sabia. Nadie tocará a la retaguardia.',
        },
        {
          id: 'c',
          label: '«Donde menos estorbes.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Un caballero condecorado merece algo más de cortesía...',
        },
      ],
    },
    {
      id: 'arthorius_vn_3',
      topic: 'Mesa humilde',
      prompt:
        'Aunque serví en la corte, tras una larga campaña prefiero la comida honesta de taberna antes que los banquetes pomposos.',
      choices: [
        {
          id: 'a',
          label: '«Unos Huevos Rotos con Patatas y Pan rústico para mojar.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Qué acierto tan noble! Sencillo, cálido y perfecto para compartir en hermandad.',
        },
        {
          id: 'b',
          label: '«Un guiso casero caliente junto al fuego.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Nada reconforta más a un soldado después de la guardia.',
        },
        {
          id: 'c',
          label: '«Pues yo prefiero solo banquetes de lujo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Los lujos ablandan el espíritu si uno olvida la sencillez.',
        },
      ],
    },
  ],

  borroco: [
    {
      id: 'borroco_vn_1',
      topic: 'Vetas de hierro negro',
      prompt:
        '¡Ja! En las minas profundas de Icespear aprendí que hasta la roca más dura tiene una grieta. Solo hay que saber dónde dar con el pico.',
      choices: [
        {
          id: 'a',
          label: '«Con tu instinto de minero encuentras el punto débil de cualquier jefe.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Bwahaha, exacto! ¡Un buen golpe en la grieta y cae la montaña entera!',
        },
        {
          id: 'b',
          label: '«¿Y has encontrado algún mineral raro últimamente?»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Un par de vetas de hierro negro que harán llorar de alegría al herrero!',
        },
        {
          id: 'c',
          label: '«Cavar todo el día suena agotador y aburrido.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Aburrido dice! No sabes lo bien que suena el pico contra la piedra.',
        },
      ],
    },
    {
      id: 'borroco_vn_2',
      topic: 'Derrumbe de la cantera',
      prompt:
        'Tengo los brazos listos para provocar un Derrumbe de la Cantera en cuanto salgas de la taberna. ¿Me llevas en la próxima expedición?',
      choices: [
        {
          id: 'a',
          label: '«¡Por supuesto! Sin tu pico rompepiedras no vamos a ningún lado.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Así me gusta! ¡Afilo el pico y cargo las botas ahora mismo!',
        },
        {
          id: 'b',
          label: '«Si hay enemigos acorazados, serás el primero en la lista.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Cuanto más dura la coraza, más divertido es partirla!',
        },
        {
          id: 'c',
          label: '«Quizá en otra ocasión, ya tengo el equipo lleno.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Bah... pues me quedo picando piedra solo.',
        },
      ],
    },
    {
      id: 'borroco_vn_3',
      topic: 'Almuerzo de minero',
      prompt:
        'Después de picar piedra ocho horas seguidas, ¿qué plato crees que levanta a un enano minero al instante?',
      choices: [
        {
          id: 'a',
          label: '«¡Huevos Rotos con Patatas y Pan para mojar sin parar!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡SÍ SEÑOR! ¡Ese es el combustible oficial de las minas de Icespear!',
        },
        {
          id: 'b',
          label: '«Una buena jarra fría y carne asada.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Nunca le digo que no a una jarra fría!',
        },
        {
          id: 'c',
          label: '«Un plato pequeño para no llenarte demasiado.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Con platos pequeños no se excavan túneles!',
        },
      ],
    },
  ],

  chispo_deez: [
    {
      id: 'chispo_vn_1',
      topic: 'Llama celestial',
      prompt:
        '¡Que la luz bendiga esta mesa! Cuando alzo mi martillo de guerra y mi yelmo alado brilla, siento que la catedral entera vela por nosotros.',
      choices: [
        {
          id: 'a',
          label: '«Tu Luz Divina nos da esperanza incluso en las mazmorras más oscuras.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Benditas sean tus palabras! Mientras tú luches por el bien, mi martillo jamás vacilará.',
        },
        {
          id: 'b',
          label: '«Además tus curaciones nos han salvado más de una vez.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Para eso está un paladín enano: sanar a los justos y aplastar a los impíos!',
        },
        {
          id: 'c',
          label: '«Tu yelmo brilla tanto que a veces me deslumbra.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Es el resplandor de la fe! Deberías acostumbrar la vista a la luz.',
        },
      ],
    },
    {
      id: 'chispo_vn_2',
      topic: 'Juicio del martillo',
      prompt:
        'He estado rezando antes de la cena por todos los caídos del camino. ¿Te gustaría unirte a una breve plegaria antes de nuestra próxima batalla?',
      choices: [
        {
          id: 'a',
          label: '«Será un honor, Chispo. Juntos nuestra fe es inquebrantable.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Qué alma tan noble! Siento la bendición descendiendo sobre ambos ahora mismo.',
        },
        {
          id: 'b',
          label: '«No soy muy devoto, pero respeto tu fe y te acompaño en silencio.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'El respeto sincero ya es una forma de luz. Te lo agradezco de corazón.',
        },
        {
          id: 'c',
          label: '«Rezar no gana batallas, solo los golpes.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Mi martillo golpea fuerte precisamente porque lo guía la fe.',
        },
      ],
    },
    {
      id: 'chispo_vn_3',
      topic: 'Caldo reconfortante',
      prompt:
        'Tras un día largo impartiendo justicia y curando heridas, nada reconforta el cuerpo y el espíritu como un buen tazón humeante...',
      choices: [
        {
          id: 'a',
          label: '«¡Un Ramen Casero de Caldo Curado bien caliente!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡ALELUYA! ¡Ese caldo es una auténtica bendición celestial! ¡Gracias, amigo!',
        },
        {
          id: 'b',
          label: '«Una sopa caliente de la chimenea con pan.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Muy reconfortante! Ideal para templar el alma.',
        },
        {
          id: 'c',
          label: '«Mejor ayunar para fortalecer el espíritu.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Un paladín enano necesita sustento para levantar este martillo!',
        },
      ],
    },
  ],

  giovani: [
    {
      id: 'giovani_vn_1',
      topic: 'Plumas en la sombra',
      prompt:
        'Shhh... baja la voz. Desde esta mesa se escuchan los mejores rumores de toda Icespear. ¿Te cuento un secreto o prefieres mantener las manos limpias?',
      choices: [
        {
          id: 'a',
          label: '«Cuéntamelo todo: tus ojos y oídos valen oro para el escuadrón.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Jeje, sabía que eras listo! Quédate cerca de mi manto violeta y siempre iremos dos pasos por delante.',
        },
        {
          id: 'b',
          label: '«Solo si nos ayuda a evitar emboscadas en la próxima misión.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Oh, siempre ayuda... sobre todo cuando preparo una Treta del Bribón.',
        },
        {
          id: 'c',
          label: '«No me gustan los chismes ni el espionaje.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué aburrido... así te pierdes la mitad de la diversión nocturna.',
        },
      ],
    },
    {
      id: 'giovani_vn_2',
      topic: 'El Tomo Violeta',
      prompt:
        'Muchos subestiman a un bribón emplumado hasta que abro mi Tomo Violeta y les llueven plumas sombrías. ¿Qué es lo que más valoras de una buena emboscada?',
      choices: [
        {
          id: 'a',
          label: '«El factor sorpresa: golpear antes de que el rival entienda qué pasó.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Exacto! Elegancia, astucia y cero rasguños. Hacemos un dúo peligroso.',
        },
        {
          id: 'b',
          label: '«Tener siempre una ruta de escape planeada.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Un clásico indispensable. Yo siempre tengo al menos tres ventanas localizadas.',
        },
        {
          id: 'c',
          label: '«Prefiero los combates frontales, sin trucos.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Eso suena a trabajar el doble por la misma recompensa...',
        },
      ],
    },
    {
      id: 'giovani_vn_3',
      topic: 'Soborno culinario',
      prompt:
        'Si alguna vez quieres convencerme de hacer un trabajito arriesgado sin cobrar comisión, solo hay un plato capaz de comprarme...',
      choices: [
        {
          id: 'a',
          label: '«Una Quiche de Cangrejo y Huevo recién horneada.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Vaya, me has pillado mi punto débil! Por esa quiche te consigo hasta las llaves del castillo.',
        },
        {
          id: 'b',
          label: '«Algo sabroso con marisco de cueva.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Caliente, caliente... tienes buen olfato para los negocios.',
        },
        {
          id: 'c',
          label: '«Unas migajas de pan para el pico.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Migajas? ¡Cuidado o desaparecerá tu bolsa de monedas!',
        },
      ],
    },
  ],

  gromock: [
    {
      id: 'gromock_vn_1',
      topic: 'Trofeos de hueso',
      prompt:
        '¡GRAAH! Mira mis hombreras de hueso. Cada una fue un enemigo grande que pensó que podía vencer a Gromock. ¿Tú también eres fuerte?',
      choices: [
        {
          id: 'a',
          label: '«¡Juntos somos la tribu más temible de todo el páramo glacial!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡BWAHAHA! ¡Gromock respeta esa fuerza! ¡Aplastaremos a todos juntos!',
        },
        {
          id: 'b',
          label: '«Yo pongo la estrategia y tú pones el mandoblazo óseo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Trato bueno! Tú señalas, Gromock rompe.',
        },
        {
          id: 'c',
          label: '«Llevar huesos encima da un poco de grima...»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Hmpf! ¡Blandengue de ciudad!',
        },
      ],
    },
    {
      id: 'gromock_vn_2',
      topic: 'Grito de guerra',
      prompt:
        'Cuando Gromock lanza Grito de Guerra Tóxico, los cobardes salen corriendo antes del primer golpe. ¿Quieres practicar un grito de guerra?',
      choices: [
        {
          id: 'a',
          label: '«¡POR LA VICTORIA Y EL PÁRAMO! ¡RUGE CONMIGO, GROMOCK!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡WOOAAAH! ¡HA TEMBLADO HASTA LA BARRA! ¡ERES UN VERDADERO CACIQUE!',
        },
        {
          id: 'b',
          label: '«Mejor en campo abierto, que aquí nos echan de la taberna.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Je... tienes razón. Si nos echan no hay comida.',
        },
        {
          id: 'c',
          label: '«No pienso gritar, qué vergüenza.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Bah... sin rugido no hay gloria.',
        },
      ],
    },
    {
      id: 'gromock_vn_3',
      topic: 'Hambre de cacique',
      prompt:
        '¡Gromock tiene hambre grande! ¡Trae algo crujiente y lleno de carne!',
      choices: [
        {
          id: 'a',
          label: '«¡Milanesa Empanada Tradicional enorme y recién frita!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡CARNE CRUJIENTE! ¡GROMOCK TE PROTEGERÁ PARA SIEMPRE!',
        },
        {
          id: 'b',
          label: '«Un buen chuletón a la brasa.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Munch! ¡Carne buena!',
        },
        {
          id: 'c',
          label: '«Come verduras hervidas, te harán bien.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Gromock no come hierba de conejo!',
        },
      ],
    },
  ],

  widow: [
    {
      id: 'widow_vn_1',
      topic: 'Hilos en la oscuridad',
      prompt:
        'Las galerías subterráneas de Icespear son silenciosas, precisas y letales... muy parecidas a mis venenos. ¿No te pone nervioso hablar con una asesina drow?',
      choices: [
        {
          id: 'a',
          label: '«En absoluto: confío en que tus telarañas solo atrapan a nuestros enemigos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Hmm... qué respuesta tan serena. Quizá sí merezcas caminar sin miedo en mi oscuridad.',
        },
        {
          id: 'b',
          label: '«Un poco, pero prefiero tenerte en mi bando.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Al menos eres honesto. La honestidad te mantendrá a salvo de mis dardos.',
        },
        {
          id: 'c',
          label: '«No me fío de nadie que use venenos.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Entonces mantén la distancia y vigila dónde pisas.',
        },
      ],
    },
    {
      id: 'widow_vn_2',
      topic: 'Paciencia arácnida',
      prompt:
        'Tejer una emboscada perfecta requiere esperar en calma absoluta el instante exacto. ¿Cuál es tu mayor virtud en combate?',
      choices: [
        {
          id: 'a',
          label: '«Leer los movimientos del rival y golpear justo cuando baja la guardia.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Pensamos igual. Juntos convertiremos cada batalla en una obra de precisión.',
        },
        {
          id: 'b',
          label: '«Aprovechar tus parálisis para rematar a los objetivos clave.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Buena coordinación. Cuando mi telaraña los inmoviliza, son tuyos.',
        },
        {
          id: 'c',
          label: '«Entrar gritando y atacar a lo loco.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué falta de elegancia... así solo espantas a la presa.',
        },
      ],
    },
    {
      id: 'widow_vn_3',
      topic: 'Gusto afilado',
      prompt:
        'No suelo probar platos dulces ni blandos. Si vas a ofrecerme algo de esta cocina, que tenga carácter y un golpe picante.',
      choices: [
        {
          id: 'a',
          label: '«Ceviche Picante de Cangrejo de cueva, fresco y mordaz.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Impecable. Afilado, limpio y con el toque exacto de picante. Tienes mi aprobación.',
        },
        {
          id: 'b',
          label: '«Algo bien condimentado con especias de dragón.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Un sabor aceptable. Me sirve.',
        },
        {
          id: 'c',
          label: '«Unas tortitas dulces con azúcar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Demasiado empalagoso para mi paladar.',
        },
      ],
    },
  ],

  sven: [
    {
      id: 'sven_vn_1',
      topic: 'El yelmo invicto',
      prompt:
        '¡Por los ancestros! Las gemas celestes de mi yelmo jamás han tocado el suelo en derrota, ¡y no pienso empezar hoy!',
      choices: [
        {
          id: 'a',
          label: '«Con tu Martillazo Solar liderando la carga, seguiremos invictos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JAJAJA! ¡Esa es la luz del norte hablando por tu boca! ¡Salud, camarada!',
        },
        {
          id: 'b',
          label: '«Tienes un historial impresionante, Sven.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Y aún nos quedan muchas sagas por escribir juntos!',
        },
        {
          id: 'c',
          label: '«Algún día te tocará perder como a todos.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡No mientras el trueno responda a mi llamada!',
        },
      ],
    },
    {
      id: 'sven_vn_2',
      topic: 'Llamada del Trueno',
      prompt:
        'Cuando soplo el Cuerno Solar y retumba el trueno, siento a mis ancestros observando desde las nubes. ¿Por quién luchas tú?',
      choices: [
        {
          id: 'a',
          label: '«Por cada compañero que comparte esta mesa conmigo.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Respuesta de un verdadero jarl! Mis ancestros brindan por ti esta noche.',
        },
        {
          id: 'b',
          label: '«Por traer paz a las tierras de Icespear.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Una causa noble y digna de nuestro acero.',
        },
        {
          id: 'c',
          label: '«Solo por el botín y el oro.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'El oro se gasta, pero el honor permanece.',
        },
      ],
    },
    {
      id: 'sven_vn_3',
      topic: 'Banquete del norte',
      prompt:
        '¡Tras patrullar las cumbres heladas, un guerrero del norte necesita un plato de verdad sobre la mesa!',
      choices: [
        {
          id: 'a',
          label: '«¡Un Steak & Chips Clásico bien sellado y caliente!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡POR EL TRUENO! ¡Eso sí es un festín digno del Valhalla!',
        },
        {
          id: 'b',
          label: '«Carne asada y una buena jarra de cerveza.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Clásico y contundente! ¡A tu salud!',
        },
        {
          id: 'c',
          label: '«Un poco de pan seco del camino.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Eso es ración de emergencia, no cena de taberna!',
        },
      ],
    },
  ],

  onan: [
    {
      id: 'onan_vn_1',
      topic: 'Silencio de las cumbres',
      prompt:
        '...La mayoría habla demasiado. En las cumbres desoladas aprendes que la oscuridad no es un enemigo, sino una armadura contra el frío.',
      choices: [
        {
          id: 'a',
          label: '«No hace falta decir mucho para saber que siempre cubres nuestra espalda.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Gracias. Contigo el silencio resulta cómodo. Eso es raro.',
        },
        {
          id: 'b',
          label: '«Admiro tu calma en medio del caos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'La calma mantiene firme el muro.',
        },
        {
          id: 'c',
          label: '«Deberías sonreír un poco más, hombre.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '...No es mi estilo.',
        },
      ],
    },
    {
      id: 'onan_vn_2',
      topic: 'Muro de la Fortaleza',
      prompt:
        'Mi Maza de Sombras pesa, pero no tanto como la responsabilidad de no dejar caer a nadie. ¿Necesitas que resista en primera fila mañana?',
      choices: [
        {
          id: 'a',
          label: '«Sí, pero recuerda que también estamos nosotros para cuidar de ti.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Hacía años que nadie me decía eso. Estaré ahí, firme como la roca.',
        },
        {
          id: 'b',
          label: '«Tu Muro de la Fortaleza es clave para nuestra formación.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Cumpliré con mi deber.',
        },
        {
          id: 'c',
          label: '«Haz lo que veas, tú sabrás.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '...Entendido.',
        },
      ],
    },
    {
      id: 'onan_vn_3',
      topic: 'Guiso tranquilo',
      prompt:
        '...Hace frío fuera. Un plato espeso y caliente vendría bien antes de volver a montar guardia.',
      choices: [
        {
          id: 'a',
          label: '«Boeuf Bourguignon con setas, cocinado despacio.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Perfecto. Sabes exactamente lo que reconforta tras una larga vigilia.',
        },
        {
          id: 'b',
          label: '«Un caldo caliente junto al fuego.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Se agradece.',
        },
        {
          id: 'c',
          label: '«Mejor comer algo rápido y frío.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '...Ya tengo suficiente frío en las cumbres.',
        },
      ],
    },
  ],

  kurogame: [
    {
      id: 'kurogame_vn_1',
      topic: 'Manantiales termales',
      prompt:
        'La tierra recuerda cada paso que damos sobre ella. Yo custodiaba los manantiales termales antes de unirme a ti... ¿respetas el equilibrio de la naturaleza?',
      choices: [
        {
          id: 'a',
          label: '«Sí: luchamos precisamente para proteger estas tierras y sus manantiales.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Tus ojos no mienten. El espíritu del glaciar y mis garras responderán siempre a tu llamada.',
        },
        {
          id: 'b',
          label: '«Me gustaría visitar esos manantiales contigo algún día.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Cuando termine el conflicto, te guiaré hasta sus aguas cálidas.',
        },
        {
          id: 'c',
          label: '«Solo me importa lo que sirva para hacernos más fuertes.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Quien toma de la tierra sin respeto acaba siendo aplastado por su puño.',
        },
      ],
    },
    {
      id: 'kurogame_vn_2',
      topic: 'Furia Primitiva',
      prompt:
        'Mis ojos brillan cuando desato el Zarpazo de Glaciar. ¿Prefieres que contenga mi Furia Primitiva o que la libere al máximo?',
      choices: [
        {
          id: 'a',
          label: '«Libérala con toda tu nobleza de guardián Leonin: confío en tu control.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Rrrgh! ¡Honras mi linaje! Ningún enemigo quedará en pie ante nuestra fuerza.',
        },
        {
          id: 'b',
          label: '«Úsala contra los enemigos más duros para romper sus líneas.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Sabia estrategia. Mis zarpas abrirán camino.',
        },
        {
          id: 'c',
          label: '«Contenla siempre, pareces demasiado salvaje.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'No entiendes la diferencia entre furia primordial y descontrol.',
        },
      ],
    },
    {
      id: 'kurogame_vn_3',
      topic: 'Aroma de taberna',
      prompt:
        'El olor de pan tostado y marisco recién hecho ha despertado mi apetito de guardián. ¿Qué me sugieres probar?',
      choices: [
        {
          id: 'a',
          label: '«Un Crab Roll en Pan Tostado con mantequilla salada.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Mmm! ¡Ese bocado es glorioso! Mi rugido retumba de pura satisfacción.',
        },
        {
          id: 'b',
          label: '«Trucha fresca recién sacada del arroyo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Buena elección, sabe a agua pura de montaña.',
        },
        {
          id: 'c',
          label: '«Un plato lleno de especias que quemen la lengua.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Eso oculta el sabor natural de los ingredientes...',
        },
      ],
    },
  ],

  kaladin: [
    {
      id: 'kaladin_vn_1',
      topic: 'El juramento del viento',
      prompt:
        'La vida antes que la muerte. La fuerza antes que la debilidad. El viaje antes que el destino... ¿Sabes por qué repito ese juramento antes de cada tormenta?',
      choices: [
        {
          id: 'a',
          label: '«Para recordar que proteger a los que no pueden protegerse es nuestra verdadera fuerza.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Sí. Exactamente eso. Siento que el viento sopla con más fuerza cuando lucho a tu lado.',
        },
        {
          id: 'b',
          label: '«Porque te mantiene firme cuando el combate se vuelve oscuro.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Así es. Sin palabras que nos anclen, la tormenta nos arrastraría.',
        },
        {
          id: 'c',
          label: '«Suena un poco dramático para una simple pelea.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Nunca es una simple pelea cuando hay vidas en juego.',
        },
      ],
    },
    {
      id: 'kaladin_vn_2',
      topic: 'Ojo de la Tempestad',
      prompt:
        'Sobre las cumbres de Icespear el viento corta como una lanza, pero allí arriba también encuentro paz. ¿Alguna vez has deseado volar sobre la tormenta?',
      choices: [
        {
          id: 'a',
          label: '«Contigo guiando las corrientes de aire, me lanzaría sin dudarlo.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Ja... me has sacado una sonrisa de verdad. Te prometo que nunca dejaré que caigas.',
        },
        {
          id: 'b',
          label: '«Debe de ser increíble ver todo el valle desde arriba.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Lo es. Todo parece más claro cuando miras desde el cielo.',
        },
        {
          id: 'c',
          label: '«Ni loco, prefiero los pies bien pegados al suelo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Lo respeto... aunque te pierdes la mejor vista del mundo.',
        },
      ],
    },
    {
      id: 'kaladin_vn_3',
      topic: 'Calor tras la tormenta',
      prompt:
        'Cuando bajo de las cumbres heladas tras patrullar entre ventiscas, lo único que deseo es un tazón humeante entre las manos.',
      choices: [
        {
          id: 'a',
          label: '«Un Ramen Casero de Caldo Curado recién servido.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Justo eso! El vapor, el caldo, las verduras... me devuelve el alma al cuerpo.',
        },
        {
          id: 'b',
          label: '«Un guiso caliente junto a la chimenea.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Gracias. Cualquier plato caliente se agradece tras el viento helado.',
        },
        {
          id: 'c',
          label: '«Algo frío para no perder la costumbre de la nieve.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Créeme, ya paso bastante frío allá arriba...',
        },
      ],
    },
  ],

  alma_fellas: [
    {
      id: 'alma_vn_1',
      topic: 'Atajos en el hielo',
      prompt:
        '¡Oye, oye! He descubierto tres atajos nuevos entre las grietas heladas de Icespear esta mañana. ¿Te fías de mi instinto de exploradora para la próxima ruta?',
      choices: [
        {
          id: 'a',
          label: '«¡Al cien por cien! Rápida como la ventisca y astuta como el zorro.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JA! ¡Me encanta esa energía! Te prometo que llegaremos antes que nadie y sin un rasguño.',
        },
        {
          id: 'b',
          label: '«Claro, pero márcalos bien en el mapa para que no nos perdamos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Hecho! Aunque mi memoria nunca falla.',
        },
        {
          id: 'c',
          label: '«Mejor vamos por el camino principal, es más seguro.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Qué aburrimiento! El camino principal siempre está lleno de emboscadas.',
        },
      ],
    },
    {
      id: 'alma_vn_2',
      topic: 'Emboscada furtiva',
      prompt:
        'Cuando giro con mi Giro Espigado nadie ve de dónde vino el golpe. ¿Qué crees que es más importante al rastrear una presa?',
      choices: [
        {
          id: 'a',
          label: '«Pisar ligero, escuchar el viento y confiar en tu compañera.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡BINGO! ¡Así se habla! Eres el mejor compañero de expedición que he tenido.',
        },
        {
          id: 'b',
          label: '«Seguir las huellas frescas sin hacer ruido.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Buen ojo! Aprendes rápido.',
        },
        {
          id: 'c',
          label: '«Correr directo hacia el ruido más fuerte.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Así te vas a comer todas las trampas del bosque!',
        },
      ],
    },
    {
      id: 'alma_vn_3',
      topic: 'Bocado de exploradora',
      prompt:
        '¡No puedo quedarme quieta mucho rato! Dame algo riquísimo, crujiente y fácil de comer antes de volver a explorar.',
      choices: [
        {
          id: 'a',
          label: '«¡Un Crab Roll en Pan Tostado recién hecho!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡SÍII! ¡Crujiente, calentito y perfecto para el camino! ¡Eres un sol!',
        },
        {
          id: 'b',
          label: '«Unas tostas calientes de la cocina.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Genial! Rápido y sabroso.',
        },
        {
          id: 'c',
          label: '«Una sopa enorme que tarde una hora en enfriarse.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Uf, si espero tanto me quedo dormida en el taburete!',
        },
      ],
    },
  ],

  whisky: [
    {
      id: 'whisky_vn_1',
      topic: 'Biblioteca astral',
      prompt:
        '¡Fascinante! Estaba catalogando un grimorio antiguo de Icespear y encontré una mención a nuestras batallas. ¿Te interesa estudiar la historia arcana conmigo?',
      choices: [
        {
          id: 'a',
          label: '«Por supuesto: tu sabiduría del Códice Estelar siempre nos ilumina.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Oh, qué mente tan curiosa! Te reservaré los tomos más raros de mi archivo personal.',
        },
        {
          id: 'b',
          label: '«Si contiene alguna debilidad de nuestros enemigos, me apunto.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Un enfoque pragmático del conocimiento. Muy respetable.',
        },
        {
          id: 'c',
          label: '«Leer libros viejos me da sueño.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Ah, qué tragedia! Ignorar la sabiduría acumulada de los siglos...',
        },
      ],
    },
    {
      id: 'whisky_vn_2',
      topic: 'Destello de Sabiduría',
      prompt:
        'Entre plumas y pergaminos he comprobado que la magia más poderosa no nace de la ira, sino de la comprensión. ¿Estás de acuerdo?',
      choices: [
        {
          id: 'a',
          label: '«Totalmente: entender al enemigo y a tus aliados es la clave de todo.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Espléndido! Mereces una mención honorífica en mi próximo tratado estelar.',
        },
        {
          id: 'b',
          label: '«El conocimiento ayuda, aunque un buen hechizo rápido también.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Ciertamente, teoría y práctica deben avanzar en armonía.',
        },
        {
          id: 'c',
          label: '«No hace falta pensar tanto, solo atacar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Suspiro... tendré que seguir pensando por los dos.',
        },
      ],
    },
    {
      id: 'whisky_vn_3',
      topic: 'Pausa del erudito',
      prompt:
        'Incluso un archivero arakokra debe apartar la pluma un instante para cenar. ¿Qué delicia me recomendarías mientras debatimos filosofía?',
      choices: [
        {
          id: 'a',
          label: '«Una Fondue Suiza de Queso Fundido para disfrutar sin prisas.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Sublime! El buen queso fundido es sabiduría líquida. ¡Brindemos por el saber!',
        },
        {
          id: 'b',
          label: '«Pan recién horneado con queso curado.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Una elección sobria y deliciosa. Gracias.',
        },
        {
          id: 'c',
          label: '«Cualquier cosa que manche los pergaminos de grasa.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Por las estrellas, jamás acerques grasa a mis grimorios!',
        },
      ],
    },
  ],

  raxxar: [
    {
      id: 'raxxar_vn_1',
      topic: 'Cadenas rotas',
      prompt:
        'Aún siento el peso de los grilletes cuando cierro los ojos... pero ahora el acero del Pacto Hexblade solo obedece mi voluntad. ¿Sabes lo que significa ser libre?',
      choices: [
        {
          id: 'a',
          label: '«Elegir por quién luchar... y me honra que elijas luchar a mi lado.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Nadie me había hablado así en la arena. Mi filo es tuyo por elección propia, hermano.',
        },
        {
          id: 'b',
          label: '«Romper cualquier cadena que intente someterte.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Exacto. Nunca más volveré a arrodillarme ante ningún amo.',
        },
        {
          id: 'c',
          label: '«Ahora sigues mis órdenes, así que tampoco cambia tanto.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Cuidado con cómo pronuncias la palabra "órdenes" delante de un ex-gladiador.',
        },
      ],
    },
    {
      id: 'raxxar_vn_2',
      topic: 'Sangre en la arena',
      prompt:
        'Cuando invoco las Cadenas de la Arena y arde mi Ira de Represión Infernal, la gente se asusta de mi brutalidad. ¿Te preocupa que vaya demasiado lejos?',
      choices: [
        {
          id: 'a',
          label: '«Sé que peleas con todo para que nadie vuelva a encadenar a los nuestros.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Ja! Has mirado directo a mi alma. Contigo no tengo que esconder mi rabia ni mi fuerza.',
        },
        {
          id: 'b',
          label: '«Mientras arrases con los monstruos, desátate cuanto quieras.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Con gusto. Me sobra furia para todos ellos.',
        },
        {
          id: 'c',
          label: '«Sí, a veces das demasiado miedo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'En la arena el miedo es lo que te mantiene vivo.',
        },
      ],
    },
    {
      id: 'raxxar_vn_3',
      topic: 'Cena de campeón',
      prompt:
        'En la arena nos daban sobras frías. Ahora que soy libre, ¡quiero un plato digno de un campeón invicto!',
      choices: [
        {
          id: 'a',
          label: '«¡Un Mar y Montaña de Ternera y Cangrejo espectacular!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡BRUTAL! ¡Carne y cangrejo en el mismo plato! ¡Esto sí sabe a libertad!',
        },
        {
          id: 'b',
          label: '«El filete más grande que tenga el cocinero.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Me vale! Hoy ceno como un rey.',
        },
        {
          id: 'c',
          label: '«Un cuenco de gachas simples para no perder la costumbre.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Ni en broma vuelvo a probar las gachas de la arena.',
        },
      ],
    },
  ],

  barled: [
    {
      id: 'barled_vn_1',
      topic: 'Sonrisa del Destino',
      prompt:
        '¡Cara ganamos, cruz... también ganamos! La suerte premia a quien se mueve antes y canta después. ¿Te animas a una apuesta amistosa antes de la próxima misión?',
      choices: [
        {
          id: 'a',
          label: '«¡Hecho! Apuesto a que con tu Sonrisa del Destino arrasamos sin bajas.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JAJA! ¡Esa es una apuesta segura! ¡Brindemos por nuestra racha imparable!',
        },
        {
          id: 'b',
          label: '«Solo si el perdedor paga la próxima ronda en la taberna.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Trato cerrado! Ve preparando las monedas, porque hoy estoy inspirado.',
        },
        {
          id: 'c',
          label: '«Apostar es de insensatos, no me va el azar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Oh, vamos! Un poco de chispa hace que el viaje merezca la pena.',
        },
      ],
    },
    {
      id: 'barled_vn_2',
      topic: 'Danza de Sombras',
      prompt:
        'He visto ejércitos moribundos levantarse al escuchar un buen acorde en la frontera. ¿Qué prefieres de mí: el filo burlón o las canciones?',
      choices: [
        {
          id: 'a',
          label: '«Tu alegría contagiosa: mantienes viva la moral cuando todo se complica.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Eh, me vas a sonrojar! Con un líder así da gusto desenvainar y cantar a la vez.',
        },
        {
          id: 'b',
          label: '«Tu Danza de Sombras deja a los enemigos hechos un lío.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Todo está en el juego de pies y una buena sonrisa!',
        },
        {
          id: 'c',
          label: '«Menos bromas y más disciplina militar.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Uy, qué estricto... ¡si me quitas las bromas pierdo la afinación!',
        },
      ],
    },
    {
      id: 'barled_vn_3',
      topic: 'Toque atrevido',
      prompt:
        'Quiero cenar algo fresco, vibrante y con un punto picante que te despierte la sonrisa. ¿Qué me recomiendas?',
      choices: [
        {
          id: 'a',
          label: '«¡Ceviche Picante de Salmón, atrevido y con chispa como tú!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡CLAVADO! ¡Fresco, intenso y lleno de vida! ¡Tienes un don para esto!',
        },
        {
          id: 'b',
          label: '«Un plato con especias y pescado fresco.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Muy cerca! Suena delicioso.',
        },
        {
          id: 'c',
          label: '«Un trozo de pan soso sin nada.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Eso es un delito contra el buen humor!',
        },
      ],
    },
  ],

  midas_nina: [
    {
      id: 'midas_vn_1',
      topic: 'Alma áurea renacida',
      prompt:
        'A veces todavía me da un poquito de miedo tocar las cosas por si las convierto en oro sin querer... ¿tú no tienes miedo de darme la mano?',
      choices: [
        {
          id: 'a',
          label: '«Nunca: ahora tu alma dorada es pura y trae luz a todo el equipo.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Ji, ji! ¡Gracias! Cuando estoy contigo ya no tengo nada de miedo a mi pasado.',
        },
        {
          id: 'b',
          label: '«Si me conviertes un guante en oro, ¡nos hacemos ricos!»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Oye, qué bobo! Pero me has hecho reír mucho.',
        },
        {
          id: 'c',
          label: '«Bueno, mejor mantén las manos lejos de mi equipo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Oh... prometo tener mucho cuidado y no tocar nada...',
        },
      ],
    },
    {
      id: 'midas_vn_2',
      topic: 'Pequeña pero valiente',
      prompt:
        'Aunque ya no tenga todo el poder de una diosa gigante, ¡mi Espada Áurea y mi Polvo Dorado todavía pueden ayudaros muchísimo!',
      choices: [
        {
          id: 'a',
          label: '«¡Por supuesto! Eres nuestra compañera más valiente y brillante.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Yupi! ¡Me esforzaré el doble para protegerte siempre!',
        },
        {
          id: 'b',
          label: '«Tu Polvo Dorado nos ayuda un montón en combate.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Sí! ¡Brilla súper bonito cuando ataco!',
        },
        {
          id: 'c',
          label: '«Eres muy pequeña, mejor quédate mirando.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Eh! ¡No soy solo una niña, soy el alma de Midas!',
        },
      ],
    },
    {
      id: 'midas_vn_3',
      topic: 'Merienda dorada',
      prompt:
        '¡Mira, la cocina huele súper dulce! ¿Me ayudas a pedir mi merienda favorita del mundo entero?',
      choices: [
        {
          id: 'a',
          label: '«¡Tortitas Clásicas doradas y esponjosas!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡SÍII! ¡TORTITAS! ¡Son mil veces mejores que cualquier montaña de oro!',
        },
        {
          id: 'b',
          label: '«Un postre dulce recién salido del horno.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Mmm, qué rico! ¡Gracias!',
        },
        {
          id: 'c',
          label: '«Nada de dulces, come algo amargo.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Buaah, qué aguafiestas!',
        },
      ],
    },
  ],

  stariax: [
    {
      id: 'stariax_vn_1',
      topic: 'Dagas gemelas',
      prompt:
        'La gente se esconde detrás de escudos enormes pensando que están a salvo. Dos dagas, una pirueta y su armadura no sirve de nada. ¿No es emocionante?',
      choices: [
        {
          id: 'a',
          label: '«Tu velocidad y agresividad rompen cualquier defensa en segundos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Ja! Por fin alguien que aprecia el ataque puro sin rodeos. Contigo da gusto pelear.',
        },
        {
          id: 'b',
          label: '«Es genial para eliminar rápido a los tanques enemigos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Exacto. Cuanto más grande la coraza, más ruido hace al quebrarse.',
        },
        {
          id: 'c',
          label: '«Deberías jugar más a la defensiva.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Defenderse? Eso es para los que planean recibir golpes.',
        },
      ],
    },
    {
      id: 'stariax_vn_2',
      topic: 'Filo del Abismo',
      prompt:
        'A veces me dicen que mi estilo es demasiado salvaje —incluso con mi escupitajo corrosivo—, pero en una pelea a muerte todo vale para ganar.',
      choices: [
        {
          id: 'a',
          label: '«Me encanta tu determinación feroz: nunca te rindes ante nadie.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Heh... no me esperaba ese cumplido. Me guardo mi mejor pirueta para cubrirte.',
        },
        {
          id: 'b',
          label: '«Debilitar al rival antes de rematarlo es muy inteligente.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Claro que sí. No es solo fuerza, también es picardía.',
        },
        {
          id: 'c',
          label: '«La verdad es que lo del escupitajo da un poco de asco.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡Pues a los enemigos les hace menos gracia todavía!',
        },
      ],
    },
    {
      id: 'stariax_vn_3',
      topic: 'Sabor con mordida',
      prompt:
        'Si vamos a cenar aquí, quiero algo intenso, con ajo y picante que pegue fuerte desde el primer bocado.',
      choices: [
        {
          id: 'a',
          label: '«¡Cangrejo al Ajillo Picante bien chisporroteante!»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡SÍ! ¡Eso tiene exactamente la mordida que buscaba! Te has lucido.',
        },
        {
          id: 'b',
          label: '«Algo bien picante de la cocina.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'No está mal, mientras pique me sirve.',
        },
        {
          id: 'c',
          label: '«Un plato suave sin condimentos.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Uf, qué aburrido. Eso no sabe a nada.',
        },
      ],
    },
  ],

  perseo: [
    {
      id: 'perseo_vn_1',
      topic: 'El filo del hielo',
      prompt:
        'A veces siento que el frío que me rodea aleja a los demás en la taberna. ¿A ti no te incomoda sentarte tan cerca de la escarcha?',
      choices: [
        {
          id: 'a',
          label: '«Al contrario: tu calma me transmite paz antes de cada batalla.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '...Gracias. Pocas personas ven calma donde otros solo ven hielo. Me alegra tenerte a mi lado.',
        },
        {
          id: 'b',
          label: '«Un poco de frío se quita rápido acercándonos a la chimenea.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Es una solución práctica. Supongo que podemos compartir mesa junto al fuego un rato más.',
        },
        {
          id: 'c',
          label: '«La verdad es que me estás enfriando la cerveza...»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Hmpf... entonces quizá deberías sentarte al otro lado de la barra.',
        },
      ],
    },
    {
      id: 'perseo_vn_2',
      topic: 'Entrenamiento glacial',
      prompt:
        'Mañana al amanecer pienso practicar mis cortes de hielo y las 5 cargas glaciales en las afueras de Icespear. ¿Qué opinas de entrenar bajo la nieve?',
      choices: [
        {
          id: 'a',
          label: '«Iría contigo: si pulimos nuestra sincronía, nadie nos frenará.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¿En serio? Perfecto. No tendré piedad en el entrenamiento, pero sé que estarás a la altura.',
        },
        {
          id: 'b',
          label: '«Suena duro, pero admiro tu disciplina.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'La disciplina es lo único que separa una victoria limpia de una derrota.',
        },
        {
          id: 'c',
          label: '«Prefiero dormir hasta mediodía, gracias.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Ya veo... no todos comparten el mismo compromiso con el filo.',
        },
      ],
    },
    {
      id: 'perseo_vn_3',
      topic: 'Recuerdo del hogar',
      prompt:
        'Huele a trucha asada y pan recién tostado desde el horno... por un segundo me recordó a los arroyos helados de mi tierra.',
      choices: [
        {
          id: 'a',
          label: '«Cocinaré Tosta de Trucha y Queso para ti cuando volvamos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¿Lo dices en serio? ...Sería el mejor banquete que he probado en años. Te tomo la palabra.',
        },
        {
          id: 'b',
          label: '«Cuéntame cómo era tu tierra mientras cenamos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Era silenciosa, blanca e infinita... algún día te contaré toda la historia.',
        },
        {
          id: 'c',
          label: '«Bah, la comida de taberna sabe toda igual.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Qué pena que no sepas apreciar un buen recuerdo.',
        },
      ],
    },
  ],

  mongraal: [
    {
      id: 'mongraal_vn_1',
      topic: 'Muerto uno, muerto dos',
      prompt:
        'Cada baja hace mi pistola pesada más letal y mi piel más dura. Cuando entro en racha no hay quien me pare... ¿me dejas los remates en el próximo combate?',
      choices: [
        {
          id: 'a',
          label: '«¡Trato hecho! Debilitamos a los enemigos y tú te vuelves imparable.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡JAJA! ¡Eso es pensar como un campeón! Prepárate para ver números de daño absurdos.',
        },
        {
          id: 'b',
          label: '«Claro, cuanto antes acumules tu pasiva, mejor para todos.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Exacto! Dos o tres bajas y soy un tanque con cañón.',
        },
        {
          id: 'c',
          label: '«No hace falta acaparar todas las bajas.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Oye, ¡es mi especialidad! Si no remato no caliento motores.',
        },
      ],
    },
    {
      id: 'mongraal_vn_2',
      topic: 'Gran calibre',
      prompt:
        'Llevo media hora limpiando el cañón de mi pistola pesada. Algunos dicen que exagero con el calibre... ¿tú qué opinas?',
      choices: [
        {
          id: 'a',
          label: '«Que un disparo tuyo vale por diez flechas normales.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡BOOM! ¡Exactamente! ¡Por fin alguien que entiende la belleza del plomo pesado!',
        },
        {
          id: 'b',
          label: '«Mientras no falles el tiro, cuanto más grande mejor.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Con este retroceso controlado nunca fallo un blanco!',
        },
        {
          id: 'c',
          label: '«Hace demasiado escándalo en la batalla.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¡El estruendo es la mejor parte de apretar el gatillo!',
        },
      ],
    },
    {
      id: 'mongraal_vn_3',
      topic: 'Cena de pistolero',
      prompt:
        'Sostener esta pistola todo el día te deja los brazos pidiendo un buen plato contundente. ¿Qué me recomiendas pedir?',
      choices: [
        {
          id: 'a',
          label: '«Una Cazuela Mar y Bosque con Setas bien cargada.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡OH SÍ! ¡Carne, mar y setas! ¡Con eso me devuelve la puntería al instante!',
        },
        {
          id: 'b',
          label: '«Un buen plato caliente de carne con patatas.»',
          quality: 'good',
          bondGain: 150,
          reply:
            '¡Buena pinta! Perfecto para recargar energías.',
        },
        {
          id: 'c',
          label: '«Solo un vaso de leche tibia.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            '¿Leche tibia después de disparar pólvora todo el día? ¡Ni hablar!',
        },
      ],
    },
  ],

  lymeir: [
    {
      id: 'lymeir_vn_1',
      topic: 'Luz del farol',
      prompt:
        'Tres gemas sellan mi grimorio, pero es este farol dorado el que me recuerda por qué camino entre las sombras: para que nadie se pierda en ellas.',
      choices: [
        {
          id: 'a',
          label: '«Tu farol vigilante nos guía y nos sana cuando más lo necesitamos.»',
          quality: 'best',
          bondGain: 350,
          reply:
            'Tus palabras avivan la llama más que cualquier conjuro. Será un honor velar siempre por ti.',
        },
        {
          id: 'b',
          label: '«Es reconfortante tener a alguien tan sereno en el grupo.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'La serenidad permite ver las runas incluso en la noche más cerrada.',
        },
        {
          id: 'c',
          label: '«Un farol parece poco intimidante frente a monstruos gigantes.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Una sola chispa basta para disipar la oscuridad más profunda, amigo.',
        },
      ],
    },
    {
      id: 'lymeir_vn_2',
      topic: 'Grimorio de Tres Gemas',
      prompt:
        'Cada gema de mi grimorio canaliza un aspecto distinto del equilibrio arcano. Si pudieras dominar una magia para proteger al equipo, ¿cuál elegirías?',
      choices: [
        {
          id: 'a',
          label: '«La purificación y curación, para que todos regresen a salvo a la taberna.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Qué corazón tan luminoso! Compartimos exactamente el mismo propósito.',
        },
        {
          id: 'b',
          label: '«Saetas arcanas precisas para frenar el peligro antes de que golpee.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Una defensa preventiva sabia y elegante.',
        },
        {
          id: 'c',
          label: '«Destrucción pura sin preocuparme por lo demás.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'El poder sin templanza termina apagando su propia luz...',
        },
      ],
    },
    {
      id: 'lymeir_vn_3',
      topic: 'Aroma dorado',
      prompt:
        'Esta noche mi farol puede descansar sobre la mesa mientras cenamos. ¿Qué plato cálido y aromático compartirías conmigo?',
      choices: [
        {
          id: 'a',
          label: '«Un Arroz Frito de Cangrejo y Huevo recién salteado.»',
          quality: 'best',
          bondGain: 350,
          reply:
            '¡Oh, qué maravilla! Su aroma es tan brillante y acogedor como mi grimorio.',
        },
        {
          id: 'b',
          label: '«Un plato caliente de arroz con verduras.»',
          quality: 'good',
          bondGain: 150,
          reply:
            'Muy reconfortante y equilibrado. Muchas gracias.',
        },
        {
          id: 'c',
          label: '«Mejor saltémonos la cena y sigamos estudiando.»',
          quality: 'awkward',
          bondGain: 0,
          reply:
            'Incluso los ojos vigilantes necesitan reposo y buen alimento.',
        },
      ],
    },
  ],
};
