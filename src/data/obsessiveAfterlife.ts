import type {
  ClueNote,
  DialogueChoice,
  DialogueNode,
  EndingId,
  GameState,
  LocationId,
  PhoneCall,
  PhoneMessage,
  PhonePhoto,
  TimePeriod,
  YandereExpression,
} from '../types/game';
import type { AfterlifeEventLog, SilentResistanceState } from './afterlifeSystem';
import type { DecorState, MemoryRecord } from './afterlifeExpansion';

export type ObsessiveEndingId = Exclude<EndingId, 'liberdade'>;

export interface AfterlifeMeta {
  endingId: ObsessiveEndingId;
  modeTitle: string;
  subtitle: string;
  startingLocation: LocationId;
  allowedLocations: LocationId[];
  initialBond: number;
  initialDefiance: number;
  defaultExpression: YandereExpression;
  ambientHint: string;
  moodLine: (p: string, y: string) => string;
  uniqueTopicTitle: string;
  uniqueTopicLines: (p: string, y: string) => { text: string; expr: YandereExpression }[];
  doorResponse: (p: string, y: string) => string;
  outsideWorldResponse: (p: string, y: string) => string;
}

export type AfterlifeOutcome = 'accept' | 'break' | 'heal';

export const OUTCOME_LABELS: Record<AfterlifeOutcome, string> = {
  accept: 'Ficar',
  break: 'Partir',
  heal: 'Recomeçar com ajuda',
};

export interface AfterlifeState {
  endingId: ObsessiveEndingId;
  day: number;
  timePeriod: TimePeriod;
  location: LocationId;
  bond: number;      // 0-100: aceitação / vínculo no relacionamento
  defiance: number;  // 0-100: resistência silenciosa / vontade de fugir
  expression: YandereExpression;
  memoriesUnlocked: string[];
  messages: PhoneMessage[];
  lastActivity?: string;
  outcome?: AfterlifeOutcome;
  scheduleSlot?: number;
  silentResistance?: SilentResistanceState;
  eventLog?: AfterlifeEventLog[];
  seenEvents?: string[];
  freedomSigns?: string[];
  inventory?: string[];
  decor?: DecorState;
  memories?: MemoryRecord[];
  phoneCalls?: PhoneCall[];
  receivedPhotos?: PhonePhoto[];
  phoneNotes?: ClueNote[];
  recentDialogues?: string[];
  houseVisits?: string[];
  milestonesSeen?: number[];
  obsession2?: import('./obsession2').Obsession2State;
}

export interface AfterlifeProp {
  id: string;
  location: LocationId;
  label: string;
  sublabel: string;
  pos: [number, number, number];
  kind: 'door' | 'window' | 'mirror' | 'altar' | 'photo' | 'phone' | 'tape' | 'ribbon';
  sceneKey: 'meal' | 'rain' | 'album' | 'phone_check' | 'door' | 'bedside' | 'bench' | 'fence';
}

export const AFTERLIFE_PROFILES: Record<ObsessiveEndingId, AfterlifeMeta> = {
  obsessao: {
    endingId: 'obsessao',
    modeTitle: 'Vida sob as Chaves',
    subtitle: 'Pós-final · Final da Obsessão',
    startingLocation: 'yandere_home',
    allowedLocations: ['yandere_home', 'street', 'park', 'school_gate', 'rooftop'],
    initialBond: 42,
    initialDefiance: 58,
    defaultExpression: 'obsessed',
    ambientHint: 'A porta agora abre só quando ela segura a sua mão.',
    moodLine: (p, _y) => `Bom dia, ${p}. Você dormiu tão bem com a corrente trancada...`,
    uniqueTopicTitle: 'Por que você não me deixa ficar sozinho nem por dez minutos?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Porque dez minutos são tempo suficiente para você sentir saudades de uma rua que nunca te protegeu como eu, ${p}.`,
        expr: 'obsessed',
      },
      {
        text: 'Antes você vivia correndo, sempre cansado e desconfiado. Agora eu faço o seu café, escolho a sua camisa e fico aqui até você parar de tremer.',
        expr: 'happy',
      },
    ],
    doorResponse: (p, _y) =>
      `A tranca faz um clique suave — ela segura seu pulso com delicadeza. “Tudo bem dar uma volta lá fora, ${p}, mas só se eu caminhar bem colada em você.”`,
    outsideWorldResponse: (_p, _y) =>
      '“O Kenji já parou de passar na sua rua. Eu devolvi o caderno dele e expliquei que você precisava descansar longe do barulho da escola.”',
  },
  segredo: {
    endingId: 'segredo',
    modeTitle: 'O Segredo Compartilhado',
    subtitle: 'Pós-final · Final do Segredo',
    startingLocation: 'yandere_home',
    allowedLocations: ['yandere_home', 'library', 'school_gate', 'park', 'street'],
    initialBond: 38,
    initialDefiance: 62,
    defaultExpression: 'hollow',
    ambientHint: 'Você sabe o que houve em Aoba — e por isso ela nunca pode deixá-lo ir.',
    moodLine: (p, _y) => `Ninguém mais sabe do passado além de nós dois, ${p}. Isso deixa tudo mais íntimo.`,
    uniqueTopicTitle: 'O que acontece se eu contar sobre o Colégio Aoba?',
    uniqueTopicLines: (_p, _y) => [
      {
        text: 'Você realmente acha que depois de morar aqui, usar as minhas chaves e assinar o seu nome no meu diário, alguém ainda ia acreditar só na sua versão?',
        expr: 'cold',
      },
      {
        text: 'Relaxa. Eu não guardo rancor por você ter fuçado a Biblioteca. Na verdade... eu adoro que você conheça o meu lado mais feio e continue acordando aqui.',
        expr: 'obsessed',
      },
    ],
    doorResponse: (_p, _y) =>
      '“Pode descer até o pátio ou a rua se quiser — desde que não esqueça quem conhece cada segredo seu.”',
    outsideWorldResponse: (_p, _y) =>
      '“A Mei pediu transferência de turno na Biblioteca. Ela é inteligente. Soube a hora exata de parar de fazer perguntas.”',
  },
  verdadeiro: {
    endingId: 'verdadeiro',
    modeTitle: 'Desde o Primeiro Dia',
    subtitle: 'Pós-final · Final Verdadeiro',
    startingLocation: 'yandere_home',
    allowedLocations: ['yandere_home', 'classroom', 'school_gate', 'park', 'street', 'rooftop'],
    initialBond: 56,
    initialDefiance: 44,
    defaultExpression: 'obsessed',
    ambientHint: 'Agora que toda a verdade veio à tona, o passado e o presente viraram um só.',
    moodLine: (p, _y) => `Não tem mais mentira entre nós dois, ${p}. Agora você finalmente me entende inteira.`,
    uniqueTopicTitle: 'Como você conseguiu planejar cada encontro desde o começo?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Eu anotei até a música que tocava na farmácia quando você passou por mim no dia 04/14, ${p}. Cada "coincidência" foi uma costura bem feita.`,
        expr: 'happy',
      },
      {
        text: 'E o mais bonito de tudo? Você tentou escapar com todas as forças... e mesmo assim olhou para mim até o último segundo. Isso é amor verdadeiro.',
        expr: 'obsessed',
      },
    ],
    doorResponse: (p, _y) =>
      `“Pode abrir, ${p}. Sério. A cidade inteira agora parece vazia comparada à nossa sala — vai voltar correndo antes de esfriar o chá.”`,
    outsideWorldResponse: (_p, _y) =>
      '“Eu guardei uma caixa com todas as fotos antigas. Um dia a gente mostra para o tempo o quanto ninguém poderia ter impedido a gente de ficar junto.”',
  },
  desaparecido: {
    endingId: 'desaparecido',
    modeTitle: 'Sem Registro no Mapa',
    subtitle: 'Pós-final · Final Desaparecido',
    startingLocation: 'yandere_home',
    allowedLocations: ['yandere_home', 'player_home', 'street', 'park'],
    initialBond: 34,
    initialDefiance: 70,
    defaultExpression: 'hollow',
    ambientHint: 'Lá fora, você é apenas um cartaz cinza colado em um poste sob a chuva.',
    moodLine: (p, _y) => `Shhh... mais baixo, ${p}. O mundo acha que você sumiu, e isso protege a gente.`,
    uniqueTopicTitle: 'Você viu os cartazes com a minha foto na rua?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Vi sim. Tinha um perto da estação com uma foto antiga onde você nem sorria direito. Eu arranquei e trouxe uma bem melhor para o nosso mural.`,
        expr: 'cute',
      },
      {
        text: `Não fica triste, ${p}. Agora ninguém cobra provas, ninguém briga com você... você só existe para mim.`,
        expr: 'obsessed',
      },
    ],
    doorResponse: (_p, _y) =>
      'Ela suspira baixinho e entrega um casaco com capuz: “Só saia de noite e de braços dados comigo. Aqui fora você é meu fantasma favorito.”',
    outsideWorldResponse: (_p, _y) =>
      '“O Oficial Sato ainda passa devagar às nove da noite. Eu aceno para ele da janela com um sorriso doce. Ele nunca imaginou que o seu prato está posto na nossa mesa.”',
  },
  meu_mundo: {
    endingId: 'meu_mundo',
    modeTitle: 'Só Nós Dois no Mundo',
    subtitle: 'Pós-final · Meu Mundo Inteiro',
    startingLocation: 'classroom',
    allowedLocations: ['classroom', 'school_gate', 'yandere_home', 'rooftop', 'park', 'street'],
    initialBond: 60,
    initialDefiance: 40,
    defaultExpression: 'happy',
    ambientHint: 'Ela apagou todos os outros contatos para caber apenas vocês dois.',
    moodLine: (p, _y) => `É tão silencioso quando ninguém interrompe a gente, né, ${p}?`,
    uniqueTopicTitle: 'Por que você afastou até as pessoas mais gentis da minha vida?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Pessoas demais fazem barulho, ${p}. Elas te puxam para longe, te fazem rir de piadas que eu não contei e roubam o meu lugar ao seu lado.`,
        expr: 'jealous',
      },
      {
        text: 'Agora o seu celular só tem o meu nome, o seu caderno só tem a minha letra e o seu sorriso só precisa existir quando eu entro no quarto.',
        expr: 'happy',
      },
    ],
    doorResponse: (_p, _y) =>
      '“Pode descer comigo para o pátio ou para casa. Não faz diferença o lugar — o corredor inteiro está vazio para nós dois.”',
    outsideWorldResponse: (_p, _y) =>
      '“Ninguém mais mandou mensagem esta semana. Viu? Só eu realmente fiquei quando as luzes diminuíram.”',
  },
  nunca_longe: {
    endingId: 'nunca_longe',
    modeTitle: 'A Sombra no Seu Quarto',
    subtitle: 'Pós-final · Nunca Estou Longe',
    startingLocation: 'player_home',
    allowedLocations: ['player_home', 'street', 'park', 'school_gate', 'rooftop'],
    initialBond: 48,
    initialDefiance: 55,
    defaultExpression: 'cold',
    ambientHint: 'Você mora na própria casa — mas nunca mais ficou sozinho de verdade.',
    moodLine: (p, _y) => `Voltei pela varanda de novo, ${p}. Trouxe o seu pão favorito antes de você acordar.`,
    uniqueTopicTitle: 'Onde exatamente você fica quando diz que foi embora?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Longe o bastante para você fingir que é livre... e perto o bastante para eu acender o abajur se você tiver pesadelos às três da manhã.`,
        expr: 'obsessed',
      },
      {
        text: 'Ah, você deixou a camisa azul em cima da cama ontem. Eu dobrei e tirei uma foto antes de descer a escada. Ficava com cheiro de chuva.',
        expr: 'cute',
      },
    ],
    doorResponse: (p, _y) =>
      `A porta abre fácil — mas quando você dá três passos na calçada, o celular vibra: “Para onde você está indo tão rápido, ${p}? Olha para o poste da esquina.”`,
    outsideWorldResponse: (_p, _y) =>
      '“Eu deixei você almoçar com seus colegas uma vez na semana passada. Mas eu sentei na mesa atrás do vidro e contei cada vez que você riu.”',
  },
  ate_a_morte: {
    endingId: 'ate_a_morte',
    modeTitle: 'Promessa Eterna',
    subtitle: 'Pós-final · Até que a Morte nos Separe',
    startingLocation: 'rooftop',
    allowedLocations: ['rooftop', 'school_gate', 'yandere_home', 'park', 'street'],
    initialBond: 64,
    initialDefiance: 38,
    defaultExpression: 'obsessed',
    ambientHint: 'Duas alianças idênticas brilham frias contra o vento de Sakura-no-Machi.',
    moodLine: (p, _y) => `Olha para a aliança no seu dedo, ${p}. Ainda cabe perfeitamente em você.`,
    uniqueTopicTitle: 'Você ainda lembra do juramento que me obrigou a fazer no telhado?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Obrigou? Não fala assim, meu amor. Você segurou a minha mão no meio do vento vermelho e ficou comigo quando ninguém mais teve coragem.`,
        expr: 'obsessed',
      },
      {
        text: 'Mesmo quando nossos cabelos ficarem brancos, eu vou continuar amarrando as fitas vermelhas na cerca para lembrar o mundo de que pertencemos um ao outro.',
        expr: 'happy',
      },
    ],
    doorResponse: (_p, _y) =>
      'Ela destranca o cadeado do telhado devagar e estende a mão: “Quer descer agora? Claro... mas a gente desce de dedos entrelaçados. Pode escolher o lugar.”',
    outsideWorldResponse: (_p, _y) =>
      '“O mundo inteiro é passageiro. Promessas eternas não precisam de plateia — só de duas pessoas que nunca soltam.”',
  },
  voce_tambem_ama: {
    endingId: 'voce_tambem_ama',
    modeTitle: 'O Sonho que Ela Criou',
    subtitle: 'Pós-final · Você Também Me Ama',
    startingLocation: 'yandere_home',
    allowedLocations: ['yandere_home', 'park', 'street', 'school_gate', 'rooftop'],
    initialBond: 72,
    initialDefiance: 30,
    defaultExpression: 'happy',
    ambientHint: 'Ela sorri o dia inteiro, convencida de que cada suspiro seu é declaração de amor.',
    moodLine: (p, _y) => `Eu sabia que você ia acordar me olhando com esse carinho, ${p}!`,
    uniqueTopicTitle: 'Você nunca duvidou de que eu realmente queria isso?',
    uniqueTopicLines: (p, _y) => [
      {
        text: `Como eu poderia duvidar? Você ainda mora aqui, ainda come o meu bolo, ainda diz “bom dia” quando eu encosto a testa na sua!`,
        expr: 'happy',
      },
      {
        text: 'Às vezes o seu rosto parece um pouco cansado, mas eu sei que é só timidez. Um dia você vai dizer “eu te amo” em voz alta... eu espero o tempo que precisar.',
        expr: 'obsessed',
      },
    ],
    doorResponse: (p, _y) =>
      `“Vai dar uma volta para respirar ar puro, querido? Tudo bem, mas me dá um beijo na bochecha antes — senão eu vou achar que você está triste comigo.”`,
    outsideWorldResponse: (_p, _y) =>
      '“Todo mundo na rua fala que formamos o casal mais lindo de Sakura-no-Machi. Eu não preciso nem perguntar o que eles realmente pensam.”',
  },
};

export const AFTERLIFE_TIME_ORDER: TimePeriod[] = [
  'morning',
  'lunch',
  'afternoon',
  'dusk',
  'night',
];

export const AFTERLIFE_PROPS: AfterlifeProp[] = [
  {
    id: 'af_meal',
    location: 'yandere_home',
    label: 'Mesa de café / jantar',
    sublabel: 'Refeição a dois',
    pos: [-2.4, 0, 1.4],
    kind: 'altar',
    sceneKey: 'meal',
  },
  {
    id: 'af_album',
    location: 'yandere_home',
    label: 'Mural de fotos atualizado',
    sublabel: 'Examinar juntos',
    pos: [0, 0, -4.3],
    kind: 'photo',
    sceneKey: 'album',
  },
  {
    id: 'af_door',
    location: 'yandere_home',
    label: 'Porta da frente trancada',
    sublabel: 'Testar a saída',
    pos: [0, 0, 4.9],
    kind: 'door',
    sceneKey: 'door',
  },
  {
    id: 'af_rain',
    location: 'player_home',
    label: 'Janela do quarto',
    sublabel: 'Observar a rua',
    pos: [-3.4, 0, -1.8],
    kind: 'window',
    sceneKey: 'rain',
  },
  {
    id: 'af_bedside',
    location: 'player_home',
    label: 'Celular na escrivaninha',
    sublabel: 'Checar mensagens',
    pos: [2.2, 0, -2.0],
    kind: 'phone',
    sceneKey: 'phone_check',
  },
  {
    id: 'af_bench',
    location: 'park',
    label: 'Banco sob as cerejeiras',
    sublabel: 'Sentar com ela',
    pos: [0, 0, 2.2],
    kind: 'ribbon',
    sceneKey: 'bench',
  },
  {
    id: 'af_fence',
    location: 'rooftop',
    label: 'Cerca com fitas vermelhas',
    sublabel: 'Observar a cidade',
    pos: [0, 0, -6.4],
    kind: 'ribbon',
    sceneKey: 'fence',
  },
  {
    id: 'af_class_desk',
    location: 'classroom',
    label: 'Carteiras encostadas',
    sublabel: 'Sentar ao lado dela',
    pos: [1.8, 0, 0.2],
    kind: 'photo',
    sceneKey: 'meal',
  },
];

export function createInitialAfterlifeState(
  endingId: ObsessiveEndingId,
  protagName: string,
  yandereName: string,
  run?: GameState
): AfterlifeState {
  const meta = AFTERLIFE_PROFILES[endingId];
  return {
    endingId,
    day: 1,
    timePeriod: 'morning',
    location: meta.startingLocation,
    // A partida anterior influencia o ponto de partida
    bond: Math.min(100, meta.initialBond + Math.round((run?.hidden.affectionIllusion ?? 0) / 8)),
    defiance: Math.min(100, meta.initialDefiance + Math.min(20, (run?.clues.length ?? 0) * 3)),
    expression: meta.defaultExpression,
    memoriesUnlocked: [],
    messages: [
      {
        id: 'af_msg_1',
        senderId: 'yandere',
        senderName: yandereName,
        text: `Bom dia, ${protagName}! Fiz panquecas com morango. Mesmo se você estiver dormindo no mesmo quarto que eu, adoro mandar mensagem para lembrar que você é só meu.`,
        timestamp: '08:04',
        read: false,
        threadId: 'af_yandere',
        replyOptions: [
          {
            id: 'af_r1_sweet',
            label: 'Responder com calma',
            playerReply: 'Obrigado pelo café. Eu já estou descendo.',
            followUp: 'Aiii que lindo! Estou colocando seu chá favorito na mesa agora.',
            followUpExpression: 'happy',
          },
          {
            id: 'af_r1_cold',
            label: 'Responder seco',
            playerReply: 'Você não precisa vigiar o meu sono.',
            followUp: 'Não vou embora mesmo assim. Mas desce logo antes que esfrie.',
            followUpExpression: 'cold',
          },
        ],
      },
      {
        id: 'af_msg_2',
        senderId: 'kenji',
        senderName: 'Kenji Watanabe',
        text: endingId === 'desaparecido'
          ? 'Cara, se alguém estiver lendo isso... todo mundo em Hoshikawa ainda tá procurando você. Responde qualquer sinal!'
          : 'Ei, você tá bem mesmo? Ela disse que você não ia mais almoçar com a gente essa semana...',
        timestamp: '10:22',
        read: false,
        threadId: 'af_kenji',
        replyOptions: [
          {
            id: 'af_k_lie',
            label: 'Fingir que está tudo ótimo',
            playerReply: 'Estou bem, Kenji. Só precisando de um tempo.',
            followUp: 'Beleza... mas se mudar de ideia, meu número é o mesmo.',
          },
          {
            id: 'af_k_sos',
            label: 'Tentar mandar um aviso discreto',
            playerReply: 'Não aparece aqui sozinho. Me ajuda se puder.',
            followUp: 'Pera... sério? Eu vou falar com o Oficial Sato agora!',
          },
        ],
      },
    ],
  };
}

export function buildAfterlifeMessageForDay(
  day: number,
  endingId: ObsessiveEndingId,
  protagName: string,
  yandereName: string
): PhoneMessage | null {
  if (day === 2) {
    return {
      id: `af_msg_d2_${endingId}`,
      senderId: 'yandere',
      senderName: yandereName,
      text: `Dia 2 com você, ${protagName}. Eu contei as suas respirações de madrugada de novo — doze segundos certinho. Você parecia até feliz sonhando comigo.`,
      timestamp: '07:50',
      read: false,
      threadId: 'af_yandere',
      replyOptions: [
        {
          id: 'af_d2_a',
          label: 'Dizer que se sente estranho',
          playerReply: 'Às vezes ainda parece difícil acreditar que essa é a nossa vida.',
          followUp: 'Você vai se acostumar antes do fim do mês. Prometo.',
          followUpExpression: 'obsessed',
        },
        {
          id: 'af_d2_b',
          label: 'Sorrir e entrar no jogo',
          playerReply: 'Eu dormi melhor do que ontem.',
          followUp: 'Sabia! Amanhã eu preparo uma surpresa só para nós dois.',
          followUpExpression: 'happy',
        },
      ],
    };
  }
  if (day === 3) {
    return {
      id: `af_msg_d3_${endingId}`,
      senderId: 'yandere',
      senderName: yandereName,
      text: `Achei uma foto antiga sua com o uniforme antigo na gaveta. Devo queimar ou recortar você bem pertinho de mim?`,
      timestamp: '16:14',
      read: false,
      threadId: 'af_yandere',
      replyOptions: [
        {
          id: 'af_d3_a',
          label: 'Pedir para ela guardar sem cortar',
          playerReply: 'Deixa inteira, por favor.',
          followUp: 'Só se você tirar uma nova comigo agora mesmo.',
          followUpExpression: 'cute',
        },
        {
          id: 'af_d3_b',
          label: 'Dizer para fazer como preferir',
          playerReply: 'Faz o que te deixar mais tranquila.',
          followUp: 'Você fica tão fofo quando para de lutar...',
          followUpExpression: 'obsessed',
        },
      ],
    };
  }
  return null;
}

export interface AfterlifeEffect {
  bond?: number;
  defiance?: number;
  expression?: YandereExpression;
  advanceTime?: boolean;
  unlockMemory?: string;
  moveTo?: LocationId;
  activityLabel?: string;
  outcome?: AfterlifeOutcome;
}

export function buildAfterlifeDialogue(
  afterlife: AfterlifeState,
  protagName: string,
  yandereName: string,
  startKey: 'hub' | 'meal' | 'rain' | 'album' | 'phone_check' | 'door' | 'bedside' | 'bench' | 'fence' = 'hub'
): { nodes: Record<string, DialogueNode & { afterlifeEffect?: AfterlifeEffect }>; startId: string } {
  const meta = AFTERLIFE_PROFILES[afterlife.endingId];
  const p = protagName;
  const y = yandereName;
  const isNight = afterlife.timePeriod === 'night';
  const isMorning = afterlife.timePeriod === 'morning';

  const mealText = isMorning
    ? `Ela coloca uma xícara fumegante de chá verde e torradas cortadas em coração na sua frente. “Coma tudo enquanto ainda está quente, ${p}. Eu fiquei acordada desde as cinco para fazer do jeitinho que você gosta.”`
    : isNight
    ? `À luz fraca do abajur, ela empurra devagar uma tigela de ramen caseiro em direção às suas mãos. “Não olha assim para a colher... eu não coloquei nada estranho hoje. Só quero que você durma em paz no meu colo.”`
    : `Ela senta quase encostada no seu ombro enquanto vocês comem em silêncio. Cada vez que você engole um pedaço, ela sorri satisfeita como se marcasse mais uma vitória silenciosa.`;

  const uniqueLines = meta.uniqueTopicLines(p, y);

  const nodes: Record<string, DialogueNode & { afterlifeEffect?: AfterlifeEffect }> = {
    decide: {
      id: 'decide',
      speaker: 'narrator',
      text: `Dias suficientes passaram para ${p} saber o que quer. As opções dependem do vínculo (${afterlife.bond}) e da resistência (${afterlife.defiance}).`,
      choices: [
        ...(afterlife.bond >= 70 ? [{ id: 'dc_accept', label: 'Ficar, por vontade própria (vínculo 70+)', nextNodeId: 'end_accept' }] : []),
        ...(afterlife.defiance >= 60 ? [{ id: 'dc_break', label: 'Ir embora de vez (resistência 60+)', nextNodeId: 'end_break' }] : []),
        ...(afterlife.bond >= 45 && afterlife.defiance >= 35 ? [{ id: 'dc_heal', label: 'Pedir que ela aceite ajuda (vínculo 45+ e resistência 35+)', nextNodeId: 'end_heal' }] : []),
        { id: 'dc_wait', label: 'Ainda não decidir', nextNodeId: 'hub' },
      ],
    },
    end_accept: {
      id: 'end_accept',
      speaker: 'yandere',
      expression: 'happy',
      text: `Você podia ter dito não... e ficou. Eu vou destrancar a porta, ${p}. Só para ver você escolher voltar.`,
      afterlifeEffect: { outcome: 'accept', unlockMemory: 'mem_outcome_accept' },
    },
    end_break: {
      id: 'end_break',
      speaker: 'narrator',
      text: `Enquanto ${y} dorme, ${p} liga para a oficial Sato, pega o casaco e sai. Desta vez há alguém esperando do lado de fora.`,
      afterlifeEffect: { outcome: 'break', unlockMemory: 'mem_outcome_break' },
    },
    end_heal: {
      id: 'end_heal',
      speaker: 'yandere',
      expression: 'shy',
      text: `“Ajuda...? E se descobrirem que tem algo errado comigo?” Ela demora muito. “Se você ligar para alguém, eu não vou impedir.” A porta fica aberta, e os dois vão precisar de tempo, separados.`,
      afterlifeEffect: { outcome: 'heal', unlockMemory: 'mem_outcome_heal' },
    },
    hub: {
      id: 'hub',
      speaker: 'yandere',
      expression: afterlife.bond >= 70 ? 'happy' : meta.defaultExpression,
      text:
        afterlife.bond >= 75
          ? `Dia ${afterlife.day} juntos, ${p}. Olha para você — já até parece que nasceu para morar dentro da minha vida. O que a gente faz agora?`
          : afterlife.defiance >= 70
          ? `Você está com aquele olhar quieto de novo, ${p}... está planejando alguma bobagem? Vem cá e conversa comigo direito.`
          : meta.moodLine(p, y),
      choices: [
        ...(afterlife.day >= 2 && !afterlife.outcome
          ? [{ id: 'af_decide', label: 'Decidir o rumo de vocês', nextNodeId: 'decide' }]
          : []),
        {
          id: 'af_act_meal',
          label: isMorning ? 'Tomar café da manhã feito por ela' : isNight ? 'Jantar à meia-luz com ela' : 'Almoçar / lanchar juntos',
          nextNodeId: 'meal',
        },
        {
          id: 'af_act_unique',
          label: meta.uniqueTopicTitle,
          nextNodeId: 'unique_1',
        },
        {
          id: 'af_act_couple',
          label: 'Interações de casal e obsessão (abraço, beijo, dançar, dormir, fita)',
          nextNodeId: 'couple_hub',
        },
        {
          id: 'af_act_routine',
          label: 'Atividades do dia (chuva, fotos, leitura, cabelo ou cartas)',
          nextNodeId: 'activities',
        },
        {
          id: 'af_act_surprise',
          label: 'Surpresas da casa (velas, vitrola, cartas antigas ou jantar especial)',
          nextNodeId: 'surprise_hub',
        },
        {
          id: 'af_act_outside',
          label: 'Perguntar sobre o mundo lá fora e seus amigos',
          nextNodeId: 'outside_r',
        },
        {
          id: 'af_act_door',
          label: 'Sair deste local / descer juntos para outro lugar',
          nextNodeId: 'door',
        },
        {
          id: 'af_act_talk_day',
          label: `Falar sobre o Dia ${afterlife.day} da vida de vocês`,
          nextNodeId: 'day_reflection',
        },
        { id: 'af_close', label: 'Voltar a andar pelo local em silêncio.' },
      ],
    },

    meal: {
      id: 'meal',
      speaker: 'narrator',
      text: mealText,
      choices: [
        {
          id: 'af_meal_praise',
          label: '“Está delicioso. Obrigado por preparar.”',
          nextNodeId: 'meal_sweet',
        },
        {
          id: 'af_meal_susp',
          label: '“Por que esse cheiro adocicado é igual ao da garrafa térmica?”',
          nextNodeId: 'meal_cold',
        },
      ],
    },
    meal_sweet: {
      id: 'meal_sweet',
      speaker: 'yandere',
      expression: 'happy',
      text: `Você elogiou a minha comida...! Vem, deixa eu limpar o canto da sua boca. Eu poderia viver mil anos só repetindo esse segundo com você, ${p}.`,
      afterlifeEffect: { bond: 9, defiance: -5, expression: 'happy', advanceTime: true, unlockMemory: 'mem_meal', activityLabel: 'Refeição compartilhada' },
      nextNodeId: 'hub',
    },
    meal_cold: {
      id: 'meal_cold',
      speaker: 'yandere',
      expression: 'cold',
      text: `Você ainda desconfia de mim depois de tudo? Só é erva-doce para você não acordar gritando de madrugada. Agora come — eu não gosto quando você deixa no prato.`,
      afterlifeEffect: { bond: -4, defiance: 8, expression: 'cold', advanceTime: true, activityLabel: 'Jantar tenso' },
      nextNodeId: 'hub',
    },

    unique_1: {
      id: 'unique_1',
      speaker: 'yandere',
      expression: uniqueLines[0].expr,
      text: uniqueLines[0].text,
      nextNodeId: 'unique_2',
    },
    unique_2: {
      id: 'unique_2',
      speaker: 'yandere',
      expression: uniqueLines[1]?.expr ?? 'obsessed',
      text: uniqueLines[1]?.text ?? `Você é meu para sempre, ${p}.`,
      afterlifeEffect: { bond: 5, unlockMemory: `mem_${afterlife.endingId}` },
      choices: [
        {
          id: 'af_uniq_accept',
          label: 'Ficar em silêncio e encostar a cabeça no ombro dela.',
          nextNodeId: 'hug_r',
        },
        {
          id: 'af_uniq_resist',
          label: '“Mesmo aqui dentro, isso não é o mesmo que ser escolhido.”',
          nextNodeId: 'resist_r',
        },
      ],
    },

    activities: {
      id: 'activities',
      speaker: 'yandere',
      expression: 'happy',
      text: `Oba! Quando você escolhe o que fazer comigo, o meu coração dispara igual no primeiro dia. O que você prefere agora, ${p}?`,
      choices: [
        {
          id: 'af_act_rain',
          label: 'Assistir à chuva pela janela juntos',
          nextNodeId: 'rain',
        },
        {
          id: 'af_act_album',
          label: 'Olhar o mural de fotos atualizado da sua rotina',
          nextNodeId: 'album',
        },
        {
          id: 'af_act_cards',
          label: 'Jogar cartas no tapete (quem perder conta um segredo)',
          nextNodeId: 'cards_r',
        },
        {
          id: 'af_act_hair',
          label: 'Pentear o cabelo dela em silêncio',
          nextNodeId: 'hair_r',
        },
        {
          id: 'af_act_tv',
          label: 'Assistir televisão abraçados no sofá',
          nextNodeId: 'watch_tv_r',
        },
        {
          id: 'af_act_chores',
          label: 'Fazer tarefas domésticas juntos (lavar louça / dobrar roupas)',
          nextNodeId: 'chores_r',
        },
        { id: 'af_act_back', label: 'Voltar.', nextNodeId: 'hub' },
      ],
    },
    watch_tv_r: {
      id: 'watch_tv_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `A novela que está passando nem importa, ${p}... Eu só fico olhando o reflexo da tela azul no seu rosto enquanto você descansa a cabeça perto de mim. Se aparecer alguém bonito na TV, eu troco de canal rapidinho.`,
      afterlifeEffect: { bond: 9, defiance: -5, expression: 'happy', advanceTime: true, unlockMemory: 'mem_tv', activityLabel: 'Televisão à meia-luz' },
      nextNodeId: 'hub',
    },
    chores_r: {
      id: 'chores_r',
      speaker: 'yandere',
      expression: 'cute',
      text: `Olha a gente dobrando as camisas lado a lado... quase parece uma casa de verdade! Deixa que eu guardo a sua jaqueta no meu lado do armário para pegar o mesmo perfume.`,
      afterlifeEffect: { bond: 8, defiance: -4, expression: 'cute', advanceTime: true, unlockMemory: 'mem_chores', activityLabel: 'Tarefas domésticas' },
      nextNodeId: 'hub',
    },

    rain: {
      id: 'rain',
      speaker: 'narrator',
      text: `A chuva desenha riscos frios no vidro lá fora. ${y} encosta o ombro no seu braço enquanto o mundo distante de Sakura-no-Machi borra até quase desaparecer.`,
      nextNodeId: 'rain_2',
    },
    rain_2: {
      id: 'rain_2',
      speaker: 'yandere',
      expression: 'shy',
      text: `Sabia que eu gosto mais quando chove? Todo mundo corre para dentro de casa com pressa — menos a gente. Aqui não tem para onde fugir mesmo.`,
      afterlifeEffect: { bond: 8, defiance: -4, expression: 'shy', advanceTime: true, unlockMemory: 'mem_rain', activityLabel: 'Chuva na janela' },
      nextNodeId: 'hub',
    },

    album: {
      id: 'album',
      speaker: 'narrator',
      text: 'O mural agora mistura fotos antigas da escola com Polaroids recentes de vocês dois na sala, dormindo, tomando chá. Quase todas as outras pessoas foram recortadas com tesoura.',
      nextNodeId: 'album_2',
    },
    album_2: {
      id: 'album_2',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Falta só um espaço no meio, ${p}. Você quer que eu tire a foto agora ou prefere esperar eu preparar o vestido vermelho?`,
      afterlifeEffect: { bond: 4, defiance: 4, expression: 'obsessed', unlockMemory: 'mem_album', activityLabel: 'Mural de fotos' },
      nextNodeId: 'hub',
    },

    cards_r: {
      id: 'cards_r',
      speaker: 'yandere',
      expression: 'cute',
      text: `Eu deixei você ganhar de propósito só para me obrigar a falar... meu segredo? Mesmo agora, se você tentar apagar meu nome do seu caderno, eu começo a chorar e não paro mais.`,
      afterlifeEffect: { bond: 7, expression: 'cute', advanceTime: true, unlockMemory: 'mem_cards', activityLabel: 'Jogo de cartas' },
      nextNodeId: 'hub',
    },

    hair_r: {
      id: 'hair_r',
      speaker: 'yandere',
      expression: 'shy',
      text: `Passa o pente mais devagar, ${p}... ninguém nunca tocou em mim com essa delicadeza sem ter medo. Se você continuar assim, eu juro que destranco a janela hoje só para você sentir o vento.`,
      afterlifeEffect: { bond: 12, defiance: -8, expression: 'shy', advanceTime: true, unlockMemory: 'mem_hair', activityLabel: 'Cuidado silencioso' },
      nextNodeId: 'hub',
    },

    hug_r: {
      id: 'hug_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Você está quentinho... ouvi o seu coração? Ainda bate rápido perto de mim. Nem me importa se ainda é um pouco de medo — é o meu som preferido no mundo.`,
      afterlifeEffect: { bond: 10, defiance: -6, expression: 'happy', unlockMemory: 'mem_hug', activityLabel: 'Abraço apertado' },
      nextNodeId: 'hub',
    },

    outside_r: {
      id: 'outside_r',
      speaker: 'yandere',
      expression: 'cold',
      text: meta.outsideWorldResponse(p, y),
      afterlifeEffect: { defiance: 5, expression: 'cold' },
      nextNodeId: 'hub',
    },

    couple_hub: {
      id: 'couple_hub',
      speaker: 'yandere',
      expression: afterlife.bond >= 65 ? 'shy' : 'obsessed',
      text: `Você quer ficar ainda mais perto de mim agora, ${p}? Não promete o que não vai aguentar... quando você chega assim, eu esqueço de soltar.`,
      choices: [
        { id: 'cp_hug', label: 'Abraço apertado por trás / encostar a testa na dela', nextNodeId: 'hug_r' },
        { id: 'cp_kiss', label: 'Dar um beijo devagar na testa ou no canto do rosto dela', nextNodeId: 'couple_kiss' },
        { id: 'cp_whisper', label: 'Pedir para ela sussurrar o que pensa de madrugada', nextNodeId: 'couple_whisper' },
        { id: 'cp_heartbeat', label: 'Encostar o ouvido no peito dela em silêncio', nextNodeId: 'couple_heartbeat' },
        { id: 'cp_mirror', label: 'Puxá-la para olhar vocês dois juntos no espelho', nextNodeId: 'couple_mirror' },
        { id: 'cp_dance', label: 'Dançar devagar à meia-luz em silêncio', nextNodeId: 'couple_dance' },
        { id: 'cp_ribbon', label: 'Deixar ela amarrar a fita vermelha no seu pulso', nextNodeId: 'couple_ribbon' },
        { id: 'cp_sleep', label: 'Dormir juntos no mesmo travesseiro (avança para o próximo horário)', nextNodeId: 'couple_sleep' },
        { id: 'cp_intimate', label: 'Noite íntima e obsessiva a dois (anos depois · fade-to-black)', nextNodeId: 'intimate_night' },
        { id: 'cp_confess', label: 'Admitir em voz baixa: “Estou me acostumando a ficar com você.”', nextNodeId: 'couple_confess' },
        { id: 'cp_jealous', label: 'Testar a possessividade dela sobre o passado', nextNodeId: 'couple_jealous' },
        { id: 'cp_back', label: 'Voltar.', nextNodeId: 'hub' },
      ],
    },
    couple_whisper: {
      id: 'couple_whisper',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `De madrugada eu fico tentando decorar cada segundo do seu rosto no escuro, ${p}... Se eu fechar os olhos por um minuto e abrir de novo, preciso ter certeza de que você ainda respira no mesmo travesseiro que eu. Não tem mais espaço no meu mundo para nenhum nome que não seja o seu.`,
      afterlifeEffect: { bond: 13, defiance: -6, expression: 'obsessed', unlockMemory: 'mem_whisper', activityLabel: 'Sussurros da madrugada' },
      nextNodeId: 'couple_hub',
    },
    couple_heartbeat: {
      id: 'couple_heartbeat',
      speaker: 'narrator',
      text: `O coração dela bate forte demais, quase desesperado. ${y} desliza os dedos pelos seus cabelos devagar, como quem tenta impedir que você se levante.`,
      nextNodeId: 'couple_heartbeat_2',
    },
    couple_heartbeat_2: {
      id: 'couple_heartbeat_2',
      speaker: 'yandere',
      expression: 'shy',
      text: `Ouviu...? Isso só acontece quando você está aqui dentro do meu abraço. Lá fora, eu fico fria e vazia. Nunca mais me obriga a sentir o silêncio de um quarto sem você, ${p}.`,
      afterlifeEffect: { bond: 14, defiance: -7, expression: 'shy', unlockMemory: 'mem_heartbeat', activityLabel: 'Batidas no silêncio' },
      nextNodeId: 'couple_hub',
    },
    couple_mirror: {
      id: 'couple_mirror',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Olha bem para o reflexo, ${p}. Não parece que a gente foi recortado da mesma fotografia? Seu rosto cansado encaixa perfeitamente do lado do meu sorriso. Agora nem o espelho deixa você fingir que está sozinho.`,
      afterlifeEffect: { bond: 10, defiance: 3, expression: 'obsessed', unlockMemory: 'mem_mirror', activityLabel: 'Reflexo a dois' },
      nextNodeId: 'couple_hub',
    },
    intimate_night: {
      id: 'intimate_night',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Faz tanto tempo desde os dias de Sakura-no-Machi, ${p}... Você nem tenta mais virar o rosto quando eu chego perto assim. Sente o meu pulso na sua mão? Apaga o abajur devagar. Eu quero que o único som desta noite seja a sua respiração presa no meu nome.`,
      nextNodeId: 'intimate_night_2',
    },
    intimate_night_2: {
      id: 'intimate_night_2',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `“Você já é meu, não é? Da voz até o último pensamento antes de dormir... Eu esperei anos para te ter inteiro assim, sem portas, sem relógio, sem ninguém para te chamar lá fora.”`,
      nextNodeId: 'intimate_night_3',
    },
    intimate_night_3: {
      id: 'intimate_night_3',
      speaker: 'narrator',
      text: `A luz quente das velas diminui até sobrar apenas o contorno calmo das cortinas e o silêncio denso do quarto. Entre promessas sussurradas no escuro e mãos entrelaçadas com firmeza possessiva, o tempo lá fora se apaga até o amanhecer.`,
      afterlifeEffect: { bond: 20, defiance: -12, expression: 'obsessed', advanceTime: true, unlockMemory: 'mem_intimate', activityLabel: 'Noite obsessiva a dois' },
      nextNodeId: 'morning_after',
    },
    morning_after: {
      id: 'morning_after',
      speaker: 'yandere',
      expression: 'happy',
      text: `Bom dia, meu amor... Eu quase não dormi, só fiquei passando o dedo no seu rosto enquanto o sol entrava devagar. Você murmurou o meu nome uma vez de madrugada. Prometo que nunca mais vou deixar o mundo tirar você de cima desse travesseiro.`,
      afterlifeEffect: { unlockMemory: 'mem_morning_after' },
      nextNodeId: 'hub',
    },
    surprise_hub: {
      id: 'surprise_hub',
      speaker: 'yandere',
      expression: 'happy',
      text: `Eu gosto quando você mexe nas coisas que eu deixei prontas para a gente! Qual surpresa você quer abrir agora, ${p}?`,
      choices: [
        { id: 'srp_candles', label: 'Acender as velas aromáticas ao redor do futon', nextNodeId: 'srp_candles_r' },
        { id: 'srp_vinyl', label: 'Colocar o disco antigo na vitrola da sala', nextNodeId: 'srp_vinyl_r' },
        { id: 'srp_letters', label: 'Abrir a caixa de cartas guardadas desde o primeiro dia', nextNodeId: 'srp_letters_r' },
        { id: 'srp_diary', label: 'Ler o caderno secreto embaixo do travesseiro dela', nextNodeId: 'srp_diary_r' },
        { id: 'srp_photostrip', label: 'Tirar uma sequência de fotos na câmera antiga', nextNodeId: 'srp_photostrip_r' },
        { id: 'srp_back', label: 'Voltar.', nextNodeId: 'hub' },
      ],
    },
    srp_candles_r: {
      id: 'srp_candles_r',
      speaker: 'yandere',
      expression: 'shy',
      text: `Baunilha e cerejeira... igual ao corredor naquela tarde em que você me emprestou a caneta. O quarto fica tão bonito quando o fogo reflete no seu olho.`,
      afterlifeEffect: { bond: 9, defiance: -5, expression: 'shy', unlockMemory: 'mem_candles', activityLabel: 'Velas no quarto' },
      nextNodeId: 'surprise_hub',
    },
    srp_vinyl_r: {
      id: 'srp_vinyl_r',
      speaker: 'narrator',
      text: 'Uma valsa lenta e chiada enche o silêncio. Ela apoia o queixo no seu peito, marcando o ritmo bem devagar com os dedos na sua camisa.',
      afterlifeEffect: { bond: 8, defiance: -4, expression: 'happy', unlockMemory: 'mem_vinyl', activityLabel: 'Música na vitrola' },
      nextNodeId: 'surprise_hub',
    },
    srp_letters_r: {
      id: 'srp_letters_r',
      speaker: 'narrator',
      text: `Dezenas de envelopes dobrados com precisão obsessiva: “Dia 1 em Hoshikawa”, “Dia 14”, “A primeira vez que ele sorriu para mim”. Cada página termina com a mesma frase: *um dia ele vai ficar.*`,
      afterlifeEffect: { bond: 6, defiance: 5, expression: 'obsessed', unlockMemory: 'mem_letters', activityLabel: 'Caixa de cartas antigas' },
      nextNodeId: 'surprise_hub',
    },
    srp_diary_r: {
      id: 'srp_diary_r',
      speaker: 'narrator',
      text: `As páginas mais recentes foram escritas com tinta vermelha. Ela anotou até o horário exato em que você virou de lado dormindo ontem — e desenhou pequenos corações ao redor da frase: “Ele finalmente parou de procurar as chaves.”`,
      afterlifeEffect: { bond: 5, defiance: 9, expression: 'obsessed', unlockMemory: 'mem_secret_diary', activityLabel: 'Diário de tinta vermelha' },
      nextNodeId: 'surprise_hub',
    },
    srp_photostrip_r: {
      id: 'srp_photostrip_r',
      speaker: 'yandere',
      expression: 'happy',
      text: `Três flashes rápidos! Olha só essa última: eu encostando a bochecha na sua e você piscando assustado... vai ficar bem no centro do espelho! (Dica: use o botão Foto na barra inferior para guardar fotos reais no Diário!)`,
      afterlifeEffect: { bond: 10, defiance: -4, expression: 'happy', unlockMemory: 'mem_photostrip', activityLabel: 'Tira de fotos antigas' },
      nextNodeId: 'surprise_hub',
    },
    couple_kiss: {
      id: 'couple_kiss',
      speaker: 'yandere',
      expression: 'shy',
      text: `...! Você... você não devia fazer isso sem avisar, ${p}. Minhas pernas quase perderam força... pode ficar assim só mais um segundo? Eu preciso guardar o calor da sua boca na memória.`,
      afterlifeEffect: { bond: 14, defiance: -8, expression: 'shy', unlockMemory: 'mem_kiss', activityLabel: 'Beijo silencioso' },
      nextNodeId: 'couple_hub',
    },
    couple_dance: {
      id: 'couple_dance',
      speaker: 'narrator',
      text: `Sem música nenhuma, vocês dois giram devagar sob a luz baixa. ${y} segura sua mão direita com firmeza contra o peito dela, acompanhando cada batida do seu coração.`,
      nextNodeId: 'couple_dance_2',
    },
    couple_dance_2: {
      id: 'couple_dance_2',
      speaker: 'yandere',
      expression: 'happy',
      text: `Nem precisamos de salão ou plateia, né, ${p}? Aqui a gente pode dançar até o sol nascer sem ninguém dizer que já é hora de voltar para casa.`,
      afterlifeEffect: { bond: 12, defiance: -6, expression: 'happy', advanceTime: true, unlockMemory: 'mem_dance', activityLabel: 'Dança à meia-luz' },
      nextNodeId: 'couple_hub',
    },
    couple_ribbon: {
      id: 'couple_ribbon',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Um nó para cada promessa que você não vai quebrar... Pronto. Agora quando você olhar para o seu pulso, vai lembrar que o meu olhar já alcança você em qualquer canto.`,
      afterlifeEffect: { bond: 11, defiance: -5, expression: 'obsessed', unlockMemory: 'mem_ribbon', activityLabel: 'Fita vermelha no pulso' },
      nextNodeId: 'couple_hub',
    },
    couple_sleep: {
      id: 'couple_sleep',
      speaker: 'narrator',
      text: `As cortinas se fecham devagar. ${y} puxa o cobertor até o seu queixo e adormece segurando a barra da sua camisa, sussurrando seu nome entre uma respiração e outra até amanhecer.`,
      afterlifeEffect: { bond: 15, defiance: -9, expression: 'shy', advanceTime: true, unlockMemory: 'mem_sleep', activityLabel: 'Noite a dois' },
      nextNodeId: 'hub',
    },
    couple_confess: {
      id: 'couple_confess',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Repete... por favor, repete mais uma vez! Eu sabia que quando as portas fechassem e o barulho sumisse, você ia finalmente entender que nunca existiu ninguém melhor para você do que eu!`,
      afterlifeEffect: { bond: 18, defiance: -12, expression: 'obsessed', unlockMemory: 'mem_confess', activityLabel: 'Confissão sombria' },
      nextNodeId: 'hub',
    },
    couple_jealous: {
      id: 'couple_jealous',
      speaker: 'yandere',
      expression: 'jealous',
      text: `Não fala como se ainda sentisse falta de alguém lá fora, ${p}. Eu sou educada, fofa e paciente... mas se você me fizer lembrar que outra pessoa te fez rir, eu tranco as janelas por mais uma semana.`,
      afterlifeEffect: { bond: -4, defiance: 10, expression: 'jealous', activityLabel: 'Crise de ciúmes' },
      nextNodeId: 'couple_hub',
    },

    door: {
      id: 'door',
      speaker: 'narrator',
      text: meta.doorResponse(p, y),
      choices: [
        ...(afterlife.location !== 'yandere_home'
          ? [
              {
                id: 'door_go_home',
                label: 'Ir juntos para a Casa Dela',
                nextNodeId: 'door_move_done',
              },
            ]
          : []),
        ...(afterlife.location !== 'park'
          ? [
              {
                id: 'door_go_park',
                label: 'Ir juntos para o Parque das Cerejeiras',
                nextNodeId: 'door_move_park',
              },
            ]
          : []),
        ...(afterlife.location !== 'street' && meta.allowedLocations.includes('street')
          ? [
              {
                id: 'door_go_street',
                label: 'Caminhar juntos pela Rua Sakura',
                nextNodeId: 'door_move_street',
              },
            ]
          : []),
        ...(afterlife.location !== 'school_gate' && meta.allowedLocations.includes('school_gate')
          ? [
              {
                id: 'door_go_gate',
                label: 'Descer para o Pátio da Escola',
                nextNodeId: 'door_move_gate',
              },
            ]
          : []),
        { id: 'door_stay', label: 'Ficar aqui por enquanto.', nextNodeId: 'hub' },
      ],
    },
    door_move_done: {
      id: 'door_move_done',
      speaker: 'yandere',
      expression: 'happy',
      text: `Vem, segura a minha mão... vamos para a nossa casa agora, ${p}.`,
      afterlifeEffect: { moveTo: 'yandere_home', bond: 4, defiance: -2, expression: 'happy' },
    },
    door_move_park: {
      id: 'door_move_park',
      speaker: 'yandere',
      expression: 'cute',
      text: `Tudo bem dar um passeio sob as cerejeiras... mas não solta o meu braço.`,
      afterlifeEffect: { moveTo: 'park', bond: 4, expression: 'cute' },
    },
    door_move_street: {
      id: 'door_move_street',
      speaker: 'yandere',
      expression: 'cute',
      text: `Vamos andar pela Rua Sakura lado a lado, ${p}.`,
      afterlifeEffect: { moveTo: 'street', bond: 3, expression: 'cute' },
    },
    door_move_gate: {
      id: 'door_move_gate',
      speaker: 'yandere',
      expression: 'happy',
      text: `Pronto, destranquei a saída! Vamos descer juntos para o pátio.`,
      afterlifeEffect: { moveTo: 'school_gate', bond: 2, defiance: -4, expression: 'happy' },
    },

    resist_r: {
      id: 'resist_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Não precisa dizer que foi escolhido hoje, ${p}. O tempo é todo meu. Daqui a um mês, quando você esquecer o som do despertador e a voz dos outros, vai me agradecer por não ter desistido de você.`,
      afterlifeEffect: { bond: -6, defiance: 11, expression: 'obsessed' },
      nextNodeId: 'hub',
    },

    phone_check: {
      id: 'phone_check',
      speaker: 'narrator',
      text: 'Seu celular vibra com a tela meio trincada. Quase todos os contatos foram apagados — mas ainda dá para ler mensagens novas no aplicativo do celular (tecla P).',
      afterlifeEffect: { defiance: 4, unlockMemory: 'mem_phone' },
    },

    bedside: {
      id: 'bedside',
      speaker: 'narrator',
      text: 'Sobre o criado-mudo repousa um pequeno bilhete perfumado: “Se você acordar antes de mim, não abra a porta. Apenas volte para o meu travesseiro.”',
    },

    bench: {
      id: 'bench',
      speaker: 'yandere',
      expression: 'happy',
      text: `Lembra quando você vinha para esse parque sozinho tentando fugir de mim? Que bom que as cerejeiras finalmente podem ver a gente sentados no mesmo banco, ${p}.`,
      afterlifeEffect: { bond: 8, defiance: -3, expression: 'happy', advanceTime: true, unlockMemory: 'mem_park' },
    },

    fence: {
      id: 'fence',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Todas essas fitas vermelhas balançando no vento... cada uma é um dia em que você continuou respirando do meu lado, ${p}. Ninguém lá embaixo entende isso.`,
      afterlifeEffect: { bond: 6, expression: 'obsessed', unlockMemory: 'mem_rooftop' },
    },

    day_reflection: {
      id: 'day_reflection',
      speaker: 'narrator',
      text:
        afterlife.day === 1
          ? `Dia 1: Tudo ainda tem cheiro de tinta fresca e choque. Cada tranca parece mais pesada, e cada sorriso doce dela parece uma promessa impossível de quebrar.`
          : afterlife.day === 2
          ? `Dia 2: A rotina começa a ganhar forma. Você já decorou o barulho dos passos dela no corredor e sabe exatamente quando ela está olhando para a porta.`
          : afterlife.day === 3
          ? `Dia 3: O mundo lá fora já parece um sonho distante em preto e branco. Até quando você tenta ficar bravo, percebe que ela memorizou cada mania sua.`
          : `Dia ${afterlife.day}: Não existem mais capítulos nem metas de fuga. Só o mesmo teto, o mesmo olhar apaixonado e o relacionamento eterno que ela construiu ao redor de vocês dois.`,
      afterlifeEffect: { unlockMemory: `mem_day_${Math.min(afterlife.day, 4)}` },
      nextNodeId: 'hub',
    },
  };

  return { nodes, startId: startKey };
}

export function buildAfterlifeOutgoingCall(
  target: 'yandere' | 'kenji' | 'sato',
  afterlife: AfterlifeState,
  protagName: string,
  yandereName: string
): PhoneCall {
  const id = `af_call_${target}_${Date.now()}`;
  if (target === 'yandere') {
    return {
      id,
      callerId: 'yandere',
      callerName: yandereName,
      title: `Ligação no Dia ${afterlife.day}`,
      answered: true,
      transcript: [
        { speaker: protagName, line: 'Só liguei para ouvir sua voz por um segundo.' },
        { speaker: yandereName, line: `Eu já estava olhando para você através da porta, bobo! Mas continua falando... eu amo quando você me chama assim.` },
        { speaker: 'Ruído', line: '[a respiração quente dela ecoa ao mesmo tempo pelo telefone e pelo corredor]' },
      ],
    };
  }
  if (target === 'kenji') {
    return {
      id,
      callerId: 'kenji',
      callerName: 'Kenji Watanabe',
      title: `Chamada secreta · Dia ${afterlife.day}`,
      answered: true,
      transcript: [
        { speaker: protagName, line: 'Kenji... fala baixo.' },
        { speaker: 'Kenji', line: 'A ligação tá falhando! Ela trocou seu número antigo? Se você conseguir sair, não olha para trás — ei, quem tá rindo no fundo?!' },
        { speaker: 'Ruído', line: '[a linha cai bruscamente enquanto passos suaves se aproximam atrás de você]' },
      ],
    };
  }
  return {
    id,
    callerId: 'sato',
    callerName: 'Oficial Sato',
    title: `Chamada interrompida · Dia ${afterlife.day}`,
    answered: true,
    transcript: [
      { speaker: protagName, line: 'Oficial Sato, eu estou—' },
      { speaker: 'Oficial Sato', line: 'Alô? Sua voz está cortando. Me diga o endereço exato!' },
      { speaker: yandereName, line: '[uma mão gelada pousa sobre o seu celular e encerra a ligação com um sorriso doce] “Shhh... não era nada importante, amor.”' },
    ],
  };
}

export function buildDailyObsessiveWhisper(
  day: number,
  bond: number,
  defiance: number,
  protagName: string
): { title: string; body: string } {
  if (defiance >= 68) {
    return {
      title: `Bilhete na porta · Dia ${day}`,
      body: `Eu percebi o jeito como você olhou para a fechadura hoje cedo, ${protagName}. Não me faz trocar o cadeado de novo... eu fico triste quando preciso ser dura com a minha única pessoa.`,
    };
  }
  if (bond >= 75) {
    return {
      title: `Carta perfumada · Dia ${day}`,
      body: `Você já não treme mais quando escuta os meus passos atrás de você, ${protagName}. Eu guardei cada flor seca das últimas manhãs só para provar que nossa vida ficou mais bonita depois que as portas fecharam.`,
    };
  }
  if (day % 2 === 0) {
    return {
      title: `Recado na xícara · Dia ${day}`,
      body: `Deixei seu casaco dobrado no mesmo canto onde você sempre esquece. Mesmo de olhos fechados eu ainda reconheço o som da sua respiração pela casa inteira.`,
    };
  }
  return {
    title: `Sussurro da manhã · Dia ${day}`,
    body: `Bom dia, ${protagName}. Enquanto a cidade inteira corre sem saber o que quer, eu só tenho uma certeza: hoje você acordou outra vez ao meu lado.`,
  };
}
