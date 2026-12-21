import type {
  DialogueNode,
  EndingId,
  EndingWorldProp,
  GameState,
  LocationId,
  NpcId,
  TimePeriod,
} from '../types/game';

export interface CassetteTape {
  id: string;
  code: string;
  title: string;
  location: LocationId;
  pos: [number, number, number];
  minChapter: number;
  recordedAt: string;
  duration: string;
  transcript: (p: string, y: string) => { speaker: string; line: string }[];
  sanityEffect?: number;
}

export const CASSETTE_TAPES: CassetteTape[] = [
  {
    id: 'tape_01',
    code: 'FITA 01',
    title: 'Primeiro Dia na Rua Sakura',
    location: 'street',
    pos: [5.4, 0, -2.5],
    minChapter: 1,
    recordedAt: '03 de abril · 07:41',
    duration: '01:14',
    transcript: (p, y) => [
      { speaker: 'Ruído', line: '[som metálico de uma chave girando e passos leves no asfalto]' },
      { speaker: y, line: `Ele virou a esquina dois minutos mais cedo hoje. Que graça... o casaco dele está amassado no ombro esquerdo.` },
      { speaker: y, line: `Eu não devia falar ainda. Preciso parecer alguém gentil, igual às outras garotas de Hoshikawa. Mas só de saber o nome dele... ${p}.` },
      { speaker: 'Ruído', line: '[respiração curta e um clique seco encerrando a gravação]' },
    ],
  },
  {
    id: 'tape_02',
    code: 'FITA 02',
    title: 'O Garoto da Pulseira',
    location: 'park',
    pos: [1.5, 0, -6.4],
    minChapter: 2,
    recordedAt: '19 de setembro (ano passado)',
    duration: '02:02',
    transcript: (_p, y) => [
      { speaker: 'Voz abafada', line: 'Ei... por que você está me seguindo de novo até o lago? Eu já devolvi os seus cadernos!' },
      { speaker: y, line: 'Você disse que ia se mudar sem me avisar, Aoba. Pessoas que prometem ficar não compram malas.' },
      { speaker: 'Ruído', line: '[som de vidro estilhaçando e água agitada no lago]' },
      { speaker: y, line: 'Esquece. Você não era ele mesmo. Quando o verdadeiro aparecer, eu vou fazer direito.' },
    ],
    sanityEffect: -8,
  },
  {
    id: 'tape_03',
    code: 'FITA 03',
    title: 'Relatório da Clínica',
    location: 'library',
    pos: [-4.6, 0, 2.2],
    minChapter: 3,
    recordedAt: '14 de abril · 16:08',
    duration: '01:46',
    transcript: (_p, y) => [
      { speaker: 'Psiquiatra', line: `Paciente ${y}. Repita o código da porta de contenção para encerrarmos a sessão.` },
      { speaker: y, line: 'Zero, quatro, um, quatro. A data em que a gente se olhou pela primeira vez.' },
      { speaker: 'Psiquiatra', line: 'Ela sorri demais quando pronuncia esse número. Recomendo transferência imediata para outra cidade.' },
      { speaker: 'Ruído', line: '[página sendo rasgada lentamente perto do microfone]' },
    ],
    sanityEffect: -6,
  },
  {
    id: 'tape_04',
    code: 'FITA 04',
    title: 'Debaixo da Janela',
    location: 'player_home',
    pos: [-4.0, 0, 3.2],
    minChapter: 2,
    recordedAt: 'Ontem · 03:12',
    duration: '01:08',
    transcript: (p, y) => [
      { speaker: 'Ruído', line: '[grilos da madrugada e um estalo leve de madeira]' },
      { speaker: y, line: `Você respira tão calminho quando dorme, ${p}. Doze segundos entre cada suspiro fundo.` },
      { speaker: y, line: 'O trinco da varanda está frouxo de novo. Não se preocupa — eu só entro quando está frio.' },
      { speaker: y, line: 'Amanhã na escola eu vou perguntar se você dormiu bem... e vou sorrir.' },
    ],
    sanityEffect: -10,
  },
  {
    id: 'tape_05',
    code: 'FITA 05',
    title: 'Sala 2-B Após o Sino',
    location: 'classroom',
    pos: [-4.2, 0, -4.0],
    minChapter: 3,
    recordedAt: 'Terça-feira · 18:17',
    duration: '01:33',
    transcript: (p, y) => [
      { speaker: y, line: 'O Kenji fala demais perto dele. Preciso deixar claro, com delicadeza, que ele está atrapalhando.' },
      { speaker: 'Ruído', line: '[giz arranhando o quadro negro com força]' },
      { speaker: y, line: `Pronto. Escrevi "você é meu" bem no canto do quadro. Se ele apagar, eu escrevo na pele do meu caderno... mil vezes: ${p}.` },
    ],
  },
  {
    id: 'tape_06',
    code: 'FITA 06',
    title: 'Vento do Telhado',
    location: 'rooftop',
    pos: [5.4, 0, -5.2],
    minChapter: 4,
    recordedAt: 'Quinta-feira · 17:55',
    duration: '01:22',
    transcript: (p, y) => [
      { speaker: 'Ruído', line: '[vento forte batendo na tela de arame]' },
      { speaker: y, line: `Daqui de cima Sakura-no-Machi parece uma caixa de vidro minúscula. Dá para ver o trem das 05:12 indo embora.` },
      { speaker: y, line: `Se ${p} comprar um bilhete sem mim... eu juro que tranco o portão antes de o sol nascer.` },
    ],
    sanityEffect: -6,
  },
  {
    id: 'tape_07',
    code: 'FITA 07',
    title: 'O Recebimento do Konbini',
    location: 'konbini',
    pos: [3.2, 0, 0.8],
    minChapter: 4,
    recordedAt: 'Sexta-feira · 22:04',
    duration: '01:18',
    transcript: (p, y) => [
      { speaker: 'Dona Keiko', line: 'Mocinha, você está levando a quarta garrafa térmica desta semana e nem pegou açúcar...' },
      { speaker: y, line: `É para alguém que tem andado cansado demais, Dona Keiko. Ele precisa dormir fundo hoje.` },
      { speaker: y, line: `Se ele não descansar logo, ${p} pode acabar fazendo uma bobagem... tipo tentar ir embora.` },
    ],
  },
  {
    id: 'tape_08',
    code: 'FITA 08',
    title: 'Promessa Vermelha',
    location: 'yandere_home',
    pos: [3.5, 0, -3.8],
    minChapter: 5,
    recordedAt: 'Hoje · 02:48',
    duration: '02:15',
    transcript: (p, y) => [
      { speaker: y, line: `Se você está ouvindo esta fita dentro do meu quarto... parabéns, ${p}. Agora você conhece cada pedaço de mim.` },
      { speaker: y, line: 'Não foi doença. Não foi maldição. Foi só a certeza absoluta de que o mundo inteiro quer me tirar você.' },
      { speaker: y, line: 'As portas já estão com trancas novas. Mesmo que você tente sair desta cidade, meu olhar vai junto no seu bolso.' },
      { speaker: 'Ruído', line: '[uma risada doce e muito baixa logo atrás do microfone]' },
    ],
    sanityEffect: -14,
  },
];

export type EndingYandereBehavior =
  | 'shadow'
  | 'blocking_door'
  | 'altar_keeper'
  | 'distant_watcher'
  | 'stalker'
  | 'vanishing';

export interface Ending3DConfig {
  endingId: EndingId;
  location: LocationId;
  timePeriod: TimePeriod;
  fogColor: string;
  fogDensity: number;
  ambientHex: string;
  sunHex: string;
  sunIntensity: number;
  exposure: number;
  isVictory: boolean;
  objective: string;
  subObjective: string;
  playerStart: [number, number, number];
  yandereStart: [number, number, number];
  yandereBehavior: EndingYandereBehavior;
  propsRequired: number;
  barsLocked: boolean;
  bloodMoon: boolean;
  redThreads: boolean;
  openingWhisper: (p: string, y: string) => string;
  props: EndingWorldProp[];
}

export const ENDING_3D_CONFIGS: Record<EndingId, Ending3DConfig> = {
  liberdade: {
    endingId: 'liberdade',
    location: 'street',
    timePeriod: 'night',
    fogColor: '#12192d',
    fogDensity: 0.02,
    ambientHex: '#6380b8',
    sunHex: '#ffe2ba',
    sunIntensity: 1.05,
    exposure: 1.04,
    isVictory: true,
    objective: 'Corra até o Portão da Estação (05:12) no fim da Rua Sakura',
    subObjective: 'Use Shift para correr e pressione B para olhar para trás.',
    playerStart: [0, 0, 11.8],
    yandereStart: [0, 0, 13.8],
    yandereBehavior: 'distant_watcher',
    propsRequired: 1,
    barsLocked: false,
    bloodMoon: false,
    redThreads: false,
    openingWhisper: () => 'O aviso do último trem ecoa ao longe. Corra antes que o amanhecer traga ela até aqui!',
    props: [
      {
        id: 'lib_phone_final',
        label: 'Celular caído no asfalto',
        sublabel: 'Examinar',
        pos: [-2.4, 0, 4.2],
        kind: 'phone',
        reaction: (_p, y) => `Uma última mensagem não lida de ${y}: "Vire à esquerda. Eu estou bem atrás do poste." Melhor não parar!`,
      },
      {
        id: 'lib_ribbon_floor',
        label: 'Fita vermelha partida',
        sublabel: 'Observar',
        pos: [2.8, 0, -3.5],
        kind: 'ribbon',
        reaction: () => 'A fita dela se rompeu na corrida. Pela primeira vez em semanas, você sente o ar frio encher o peito.',
      },
      {
        id: 'lib_train_gate',
        label: 'Portão da Estação (Trem 05:12)',
        sublabel: 'Embarcar e escapar!',
        pos: [0, 0, -13.2],
        kind: 'train_gate',
        reaction: (p, y) => `Você atravessa a catraca exatamente quando as portas do trem começam a fechar. Sakura-no-Machi fica para trás... mas por um instante você vê ${y} parada sob o último poste olhando para o vagão de ${p}.`,
      },
    ],
  },
  obsessao: {
    endingId: 'obsessao',
    location: 'yandere_home',
    timePeriod: 'night',
    fogColor: '#1e040c',
    fogDensity: 0.055,
    ambientHex: '#631426',
    sunHex: '#e02849',
    sunIntensity: 0.65,
    exposure: 0.92,
    isVictory: false,
    objective: 'Explore o quarto trancado — procure qualquer saída (3 locais)',
    subObjective: 'Use WASD para andar, E para examinar e Shift/F para ver no escuro.',
    playerStart: [0, 0, 3.6],
    yandereStart: [0, 0, 4.5],
    yandereBehavior: 'blocking_door',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: (p, y) => `A tranca metálica girou três vezes. “Finalmente só nós dois, ${p}.”`,
    props: [
      {
        id: 'obs_door',
        label: 'Porta trancada com corrente',
        sublabel: 'Forçar',
        pos: [0, 0, 4.8],
        kind: 'door',
        reaction: () => 'Uma corrente pesada atravessa a maçaneta. As chaves não estão em lugar nenhum deste lado.',
        yandereReply: (p) => `Não machuque suas mãos nessa porta, ${p}... eu cozinhei seu prato favorito lá embaixo.`,
        danger: 34,
      },
      {
        id: 'obs_window',
        label: 'Janela vedada com barras',
        sublabel: 'Checar',
        pos: [-5.1, 0, 0],
        kind: 'window',
        reaction: () => 'Tábuas novas foram pregadas por dentro e por fora. Nenhum fio de luz da rua consegue entrar.',
        yandereReply: () => 'A rua estava barulhenta demais. Agora ninguém vai nos interromper nunca.',
        danger: 30,
      },
      {
        id: 'obs_altar',
        label: 'Altar de velas e Polaroids',
        sublabel: 'Examinar',
        pos: [0, 0, -4.1],
        kind: 'altar',
        reaction: () => 'Centenas de fotos suas preenchem a parede, costuradas umas às outras por fios vermelhos ainda tensos.',
        yandereReply: (p) => `Eu guardei cada sorriso seu, ${p}. Agora você não vai precisar sair para que eu possa te ver.`,
        danger: 36,
      },
      {
        id: 'obs_phone',
        label: 'Seu celular sem chip',
        sublabel: 'Pegar',
        pos: [3.8, 0, -1.8],
        kind: 'phone',
        reaction: () => 'A gaveta do chip está vazia. Na tela só existe um contato salvo como: "MINHA ÚNICA PESSOA".',
        yandereReply: () => 'Você já falou tudo o que precisava com eles. Agora é só comigo.',
        danger: 28,
      },
    ],
  },
  segredo: {
    endingId: 'segredo',
    location: 'library',
    timePeriod: 'night',
    fogColor: '#120816',
    fogDensity: 0.052,
    ambientHex: '#3f1e3b',
    sunHex: '#d95472',
    sunIntensity: 0.58,
    exposure: 0.9,
    isVictory: false,
    objective: 'Investigue a biblioteca silenciosa enquanto ela ronda você (3 pistas)',
    subObjective: 'As estantes parecem mais altas no escuro. Examine as evidências finais.',
    playerStart: [0, 0, 4.2],
    yandereStart: [-4.5, 0, -1.5],
    yandereBehavior: 'stalker',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: (_p, y) => `Você descobriu o passado de ${y}... e as luzes da biblioteca acabaram de apagar.`,
    props: [
      {
        id: 'seg_door',
        label: 'Saída da biblioteca',
        sublabel: 'Testar',
        pos: [0, 0, 5.4],
        kind: 'door',
        reaction: () => 'Alguém travou a porta dupla pelo lado de fora usando uma barra de ferro.',
        yandereReply: () => 'Você já leu o bastante sobre quem eu era antes de você.',
        danger: 30,
      },
      {
        id: 'seg_archive',
        label: 'Dossiê manchado de vermelho',
        sublabel: 'Ler',
        pos: [4.8, 0, -3.5],
        kind: 'photo',
        reaction: () => 'Todos os nomes anteriores foram riscados com força até rasgar o papel. Só o seu nome sobrou limpo no final.',
        yandereReply: () => 'O passado era só um rascunho. Você é a única página que importa.',
        danger: 36,
      },
      {
        id: 'seg_tape',
        label: 'Gravador ainda girando',
        sublabel: 'Ouvir',
        pos: [-4.8, 0, -3.4],
        kind: 'tape',
        reaction: () => 'A fita toca a sua própria voz respirando fundo há dois minutos atrás.',
        yandereReply: (p) => `Agora que você sabe o meu segredo, ${p}... não dá mais para deixar você sair contando.`,
        danger: 34,
      },
      {
        id: 'seg_mirror',
        label: 'Espelho da vitrine antiga',
        sublabel: 'Olhar',
        pos: [0, 0, 0.2],
        kind: 'mirror',
        reaction: () => 'Você olha no vidro empoeirado. Os olhos dela brilham logo entre as frestas das estantes atrás de você.',
        danger: 30,
      },
    ],
  },
  verdadeiro: {
    endingId: 'verdadeiro',
    location: 'yandere_home',
    timePeriod: 'night',
    fogColor: '#1a020a',
    fogDensity: 0.058,
    ambientHex: '#590d22',
    sunHex: '#ff2b56',
    sunIntensity: 0.7,
    exposure: 0.9,
    isVictory: false,
    objective: 'Encare a verdade completa no santuário dela (3 revelações)',
    subObjective: 'Todas as fitas, fotos e memórias levam até aqui.',
    playerStart: [0, 0, 3.8],
    yandereStart: [0, 0, -2.5],
    yandereBehavior: 'altar_keeper',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: (_p, y) => `Nenhuma máscara restou no rosto de ${y}. Cada fio vermelho aponta para você.`,
    props: [
      {
        id: 'ver_altar',
        label: 'Diário original de 04/14',
        sublabel: 'Abrir',
        pos: [0, 0, -4.1],
        kind: 'altar',
        reaction: () => 'A primeira página foi escrita anos atrás: "Eu vou construir um mundo onde ele nunca conheça o abandono."',
        yandereReply: (p) => `Finalmente você entendeu por que eu sou assim, ${p}. Não existe cura para quem só existe por causa de você.`,
        danger: 36,
      },
      {
        id: 'ver_photo',
        label: 'Mural da origem da obsessão',
        sublabel: 'Examinar',
        pos: [-3.9, 0, -2.2],
        kind: 'photo',
        reaction: () => 'Bilhetes da antiga clínica, fotos da escola anterior e centenas de horários da sua vida formam uma espiral exata.',
        yandereReply: () => 'Cada detalhe foi planejado para nos trazer para esta noite.',
        danger: 34,
      },
      {
        id: 'ver_tape',
        label: 'Última fita da gaveta',
        sublabel: 'Ouvir',
        pos: [3.9, 0, -2.1],
        kind: 'tape',
        reaction: () => '“Eu tentei ser normal. Eu realmente tentei. Mas o silêncio só passa quando eu ouço você chamar meu nome.”',
        danger: 32,
      },
      {
        id: 'ver_door',
        label: 'Porta selada por fora',
        sublabel: 'Tocar',
        pos: [0, 0, 4.9],
        kind: 'door',
        reaction: () => 'A madeira está coberta de riscos de unhas. Não há esperança de destrancá-la sem ela.',
        danger: 28,
      },
    ],
  },
  desaparecido: {
    endingId: 'desaparecido',
    location: 'park',
    timePeriod: 'night',
    fogColor: '#0e0714',
    fogDensity: 0.068,
    ambientHex: '#2c1836',
    sunHex: '#a33a5b',
    sunIntensity: 0.5,
    exposure: 0.88,
    isVictory: false,
    objective: 'Procure seus pertences perdidos na névoa do parque (3 vestígios)',
    subObjective: 'As luzes somem uma por uma. Onde está a saída?',
    playerStart: [5.5, 0, 1.5],
    yandereStart: [-4.5, 0, -3.5],
    yandereBehavior: 'vanishing',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: () => 'No dia seguinte, cartazes com o seu rosto serão colados em cada poste de Sakura-no-Machi.',
    props: [
      {
        id: 'des_ribbon',
        label: 'Seu cachecol junto ao lago',
        sublabel: 'Recolher',
        pos: [-1.2, 0, 2.2],
        kind: 'ribbon',
        reaction: () => 'Alguém deixou seu cachecol molhado cuidadosamente dobrado sobre as pedras.',
        yandereReply: () => 'Vai parecer que você apenas sumiu sob as cerejeiras.',
        danger: 34,
      },
      {
        id: 'des_phone',
        label: 'Celular com a bateria removida',
        sublabel: 'Examinar',
        pos: [-3.3, 0, -3.9],
        kind: 'phone',
        reaction: () => 'Seu telefone está partido ao meio sob o banco do parque. Nenhuma localização será registrada nunca mais.',
        danger: 34,
      },
      {
        id: 'des_torii',
        label: 'Santuário coberto de névoa',
        sublabel: 'Aproximar-se',
        pos: [-7.2, 0, -6.2],
        kind: 'altar',
        reaction: () => 'Há um cartaz de "PROCURA-SE" com a sua foto já impresso... mas o rosto dela sorri colado por cima do seu nome.',
        yandereReply: (p) => `Agora ninguém mais vai procurar você, ${p}. Só eu sei onde guardei.`,
        danger: 38,
      },
      {
        id: 'des_exit',
        label: 'Portão bloqueado da Rua Sakura',
        sublabel: 'Tentar abrir',
        pos: [9.0, 0, 0],
        kind: 'door',
        reaction: () => 'A rua inteira parece engolida por uma neblina vermelha e espessa. Dar um passo fora dela não leva a lugar nenhum.',
        danger: 28,
      },
    ],
  },
  meu_mundo: {
    endingId: 'meu_mundo',
    location: 'classroom',
    timePeriod: 'night',
    fogColor: '#170610',
    fogDensity: 0.056,
    ambientHex: '#4f1224',
    sunHex: '#e63c5c',
    sunIntensity: 0.62,
    exposure: 0.9,
    isVictory: false,
    objective: 'Procure sinal dos seus amigos na sala 2-B vazia (3 locais)',
    subObjective: 'Todas as carteiras estão vazias — exceto a sua e a dela.',
    playerStart: [0, 0, 3.8],
    yandereStart: [3.2, 0, 0.2],
    yandereBehavior: 'stalker',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: (p) => `“Ninguém mais mandou mensagem, ${p}. Viu como fica mais silencioso sem eles?”`,
    props: [
      {
        id: 'mm_door',
        label: 'Porta da sala 2-B',
        sublabel: 'Empurrar',
        pos: [0, 0, 5.1],
        kind: 'door',
        reaction: () => 'Travada por dentro e por fora. Do corredor só vem o som lento do relógio.',
        yandereReply: () => 'Não precisa falar com mais ninguém. Eu sou a única voz que você merece ouvir.',
        danger: 32,
      },
      {
        id: 'mm_desk',
        label: 'Carteira vazia do Kenji',
        sublabel: 'Vasculhar',
        pos: [-3.3, 0, 1.8],
        kind: 'phone',
        reaction: () => 'Todos os livros dele sumiram. Há apenas um bilhete dobrado: "Esquece o meu número."',
        danger: 34,
      },
      {
        id: 'mm_board',
        label: 'Quadro negro riscado',
        sublabel: 'Ler',
        pos: [0, 0, -4.4],
        kind: 'photo',
        reaction: () => 'Todos os nomes da lista de chamada foram apagados com giz vermelho. Só restam dois.',
        yandereReply: (p) => `Meu mundo inteiro cabe nesta sala, ${p}.`,
        danger: 36,
      },
      {
        id: 'mm_window',
        label: 'Janela sem horizonte',
        sublabel: 'Olhar',
        pos: [-5.8, 0, 0],
        kind: 'window',
        reaction: () => 'O pátio lá fora está completamente escuro e vazio. Nenhuma bicicleta, nenhum aluno, nenhum carro.',
        danger: 28,
      },
    ],
  },
  nunca_longe: {
    endingId: 'nunca_longe',
    location: 'player_home',
    timePeriod: 'night',
    fogColor: '#120b1b',
    fogDensity: 0.048,
    ambientHex: '#352242',
    sunHex: '#b8506e',
    sunIntensity: 0.58,
    exposure: 0.9,
    isVictory: false,
    objective: 'Verifique a sua própria casa à noite (3 sinais)',
    subObjective: 'Você achou que tinha conseguido voltar para a segurança...',
    playerStart: [0, 0, 3.4],
    yandereStart: [-3.8, 0, 2.2],
    yandereBehavior: 'shadow',
    propsRequired: 3,
    barsLocked: false,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: () => 'Você trancou tudo ao chegar em casa. Mas o cheiro de perfume dela está bem perto do travesseiro.',
    props: [
      {
        id: 'nl_door',
        label: 'Porta da frente',
        sublabel: 'Conferir tranca',
        pos: [0, 0, 4.5],
        kind: 'door',
        reaction: () => 'A corrente está passada por dentro — mas há uma cópia brilhante da sua chave apoiada no tapete.',
        danger: 32,
      },
      {
        id: 'nl_photo',
        label: 'Câmera escondida no monitor',
        sublabel: 'Inspecionar',
        pos: [2.8, 0, -2.6],
        kind: 'photo',
        reaction: () => 'A luz vermelha do monitor não apagou. Está transmitindo ao vivo há mais de três semanas.',
        yandereReply: () => 'Eu nunca fico longe de você. Mesmo quando você acha que está sozinho.',
        danger: 36,
      },
      {
        id: 'nl_mirror',
        label: 'Espelho do quarto',
        sublabel: 'Olhar atrás',
        pos: [-3.2, 0, -1.6],
        kind: 'mirror',
        reaction: () => 'Sob a cama, o som abafado de uma respiração para no exato segundo em que você olha.',
        yandereReply: (p) => `Boa noite, ${p}. Não esquece de deixar a janela aberta.`,
        danger: 36,
      },
      {
        id: 'nl_phone',
        label: 'Celular vibrando na mesa',
        sublabel: 'Ver tela',
        pos: [0.3, 0, 0.5],
        kind: 'phone',
        reaction: () => 'Uma foto sua acabada de tirar apareceu na tela: exatamente do ângulo onde você está parado agora.',
        danger: 34,
      },
    ],
  },
  ate_a_morte: {
    endingId: 'ate_a_morte',
    location: 'rooftop',
    timePeriod: 'dusk',
    fogColor: '#260711',
    fogDensity: 0.044,
    ambientHex: '#69192b',
    sunHex: '#ff425e',
    sunIntensity: 0.85,
    exposure: 0.94,
    isVictory: false,
    objective: 'Procure a saída no telhado sob o céu vermelho (3 pontos)',
    subObjective: 'A tela metálica fecha todo o horizonte de Sakura-no-Machi.',
    playerStart: [0, 0, 5.2],
    yandereStart: [0, 0, -4.5],
    yandereBehavior: 'altar_keeper',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: (p) => `“O sol está indo embora, ${p}. Promete que vai segurar minha mão até o fim?”`,
    props: [
      {
        id: 'am_door',
        label: 'Alçapão do telhado',
        sublabel: 'Forçar',
        pos: [0, 0, 6.8],
        kind: 'door',
        reaction: () => 'Um cadeado novo prende a porta metálica. Ela jogou a chave por cima da cerca minutos atrás.',
        yandereReply: () => 'Lá embaixo só existem pessoas tentando separar a gente.',
        danger: 34,
      },
      {
        id: 'am_ribbon',
        label: 'Fitas vermelhas presas na cerca',
        sublabel: 'Tocar',
        pos: [0, 0, -7.1],
        kind: 'ribbon',
        reaction: () => 'Dezenas de laços vermelhos tremulam no vento, todos escritos com as iniciais de vocês dois.',
        yandereReply: (p) => `Até que a morte nos separe, ${p}... ou nem mesmo ela.`,
        danger: 36,
      },
      {
        id: 'am_altar',
        label: 'Caixa de promessas no banco',
        sublabel: 'Abrir',
        pos: [4.5, 0, -3.5],
        kind: 'altar',
        reaction: () => 'Duas alianças simples repousam dentro do estojo sobre um bilhete escrito em tinta vermelha escura.',
        danger: 34,
      },
      {
        id: 'am_photo',
        label: 'Fotografia rasgada no vento',
        sublabel: 'Pegar',
        pos: [-5.8, 0, -4.2],
        kind: 'photo',
        reaction: () => 'Você aparece ao lado dela com a mesma expressão vazia e sem saída.',
        danger: 30,
      },
    ],
  },
  voce_tambem_ama: {
    endingId: 'voce_tambem_ama',
    location: 'yandere_home',
    timePeriod: 'dusk',
    fogColor: '#240814',
    fogDensity: 0.048,
    ambientHex: '#75203b',
    sunHex: '#ff6e8f',
    sunIntensity: 0.8,
    exposure: 0.96,
    isVictory: false,
    objective: 'Percorra o quarto enquanto ela sorri sem parar (3 lembranças)',
    subObjective: 'Ela tem certeza absoluta de que você disse sim.',
    playerStart: [0, 0, 3.4],
    yandereStart: [2.6, 0, -0.5],
    yandereBehavior: 'shadow',
    propsRequired: 3,
    barsLocked: true,
    bloodMoon: true,
    redThreads: true,
    openingWhisper: (p) => `“Eu sabia que você me amava também, ${p}. Você só estava com vergonha de admitir.”`,
    props: [
      {
        id: 'vta_door',
        label: 'Porta decorada com laços',
        sublabel: 'Tentar girar',
        pos: [0, 0, 4.8],
        kind: 'door',
        reaction: () => 'Ela amarrou um laço de cetim sobre o ferrolho. Por trás do tecido fino há uma trava de aço.',
        yandereReply: () => 'Você não quer sair, bobinho. Acabou de prometer ficar para sempre.',
        danger: 32,
      },
      {
        id: 'vta_altar',
        label: 'Mesa posta para dois',
        sublabel: 'Olhar',
        pos: [0, 0, -3.9],
        kind: 'altar',
        reaction: () => 'Duas xícaras de chá ainda soltam vapor. Um guardanapo traz o seu nome bordado à mão em linha vermelha.',
        yandereReply: (p) => `Bebe um pouco comigo, ${p}. Nunca mais vamos precisar discutir.`,
        danger: 36,
      },
      {
        id: 'vta_photo',
        label: 'Álbum "Nosso Futuro"',
        sublabel: 'Folhear',
        pos: [-3.9, 0, -2.1],
        kind: 'photo',
        reaction: () => 'Todas as páginas em branco já têm datas escritas para os próximos cinquenta anos.',
        danger: 34,
      },
      {
        id: 'vta_mirror',
        label: 'Espelho da penteadeira',
        sublabel: 'Encarar',
        pos: [3.9, 0, -1.8],
        kind: 'mirror',
        reaction: () => 'Seu reflexo tenta gritar, mas o sorriso dela no vidro cobre a sua boca devagar.',
        yandereReply: () => 'Shhh... eu te amo. E você também me ama.',
        danger: 38,
      },
    ],
  },
};

export function buildCassetteClueScene(tape: CassetteTape, state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const lines = tape.transcript(p, y);
  const nodes: Record<string, DialogueNode> = {};

  nodes.start = {
    id: 'start',
    speaker: 'narrator',
    text: `Você encontra uma fita cassete antiga escondida com a etiqueta "${tape.code} — ${tape.title}".`,
    choices: [
      { id: 'play', label: 'Ouvir a gravação agora', nextNodeId: 't_0' },
      { id: 'keep', label: 'Guardar para ouvir depois no celular', effects: { addFlag: `found_${tape.id}`, escapeReadiness: 4 } },
    ],
  };

  lines.forEach((entry, idx) => {
    const isLast = idx === lines.length - 1;
    const id = `t_${idx}`;
    nodes[id] = {
      id,
      speaker: entry.speaker === y ? 'yandere' : 'narrator',
      speakerOverride: entry.speaker,
      text: entry.line,
      expression: entry.speaker === y ? 'obsessed' : undefined,
      nextNodeId: isLast ? undefined : `t_${idx + 1}`,
      effectsOnEnter: isLast
        ? {
            addFlag: `found_${tape.id}`,
            escapeReadiness: 6,
            obsession: 3,
            distrust: 4,
          }
        : undefined,
    };
  });

  return nodes;
}

/**
 * Obsession-tiered Yandere monologues that crack her cute mask wide open.
 */
export function buildObsessionMonologueScene(state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const obs = state.hidden.obsession;

  if (obs >= 80) {
    return {
      start: {
        id: 'start',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `Por que você ainda respira como se tivesse escolha, ${p}? Seu coração já bate no ritmo do meu.`,
        choices: [
          {
            id: 'a',
            label: 'Pedir para ela olhar nos seus olhos e parar.',
            nextNodeId: 'resp_a',
            effects: { obsession: 6, distrust: 8, setExpression: 'obsessed' },
          },
          {
            id: 'b',
            label: 'Fingir calma e dizer que está tudo bem.',
            nextNodeId: 'resp_b',
            effects: { affectionIllusion: 10, obsession: 4, setExpression: 'happy' },
          },
        ],
      },
      resp_a: {
        id: 'resp_a',
        speaker: 'yandere',
        expression: 'hollow',
        text: `Parar? Que palavra absurda. Você só diz isso porque ainda não viu o quarto que eu arrumei para nós.`,
      },
      resp_b: {
        id: 'resp_b',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `Você mente tão bonitinho... suas mãos estão geladas. Deixa eu esquentar elas aqui bem perto de mim.`,
      },
    };
  }

  if (obs >= 55) {
    return {
      start: {
        id: 'start',
        speaker: 'yandere',
        expression: 'cold',
        text: `Eu reparei que você mudou o caminho hoje, ${p}. Alguma coisa está te incomodando... ou alguém?`,
        choices: [
          {
            id: 'a',
            label: 'Dizer que só queria andar sozinho um pouco.',
            nextNodeId: 'resp_a',
            effects: { jealousy: 8, distrust: 7, setExpression: 'jealous' },
          },
          {
            id: 'b',
            label: 'Sorrir e dizer que estava só pensando em vocês.',
            nextNodeId: 'resp_b',
            effects: { affectionIllusion: 9, obsession: 5, setExpression: 'cute' },
          },
        ],
      },
      resp_a: {
        id: 'resp_a',
        speaker: 'yandere',
        expression: 'jealous',
        text: `Sozinho? Nunca diga isso de novo. Pessoas sozinhas acabam desaparecendo sem deixar rastro.`,
      },
      resp_b: {
        id: 'resp_b',
        speaker: 'yandere',
        expression: 'happy',
        text: `Eu sabia! Às vezes eu fico com medo que você esqueça... mas eu sempre dou um jeito de lembrar.`,
      },
    };
  }

  return {
    start: {
      id: 'start',
      speaker: 'yandere',
      expression: 'cute',
      text: `Ei, ${p}... se um dia todo mundo virasse as costas para você, você ainda lembraria que eu estou aqui?`,
      choices: [
        {
          id: 'a',
          label: 'Responder que não quer pensar nisso agora.',
          nextNodeId: 'resp_a',
          effects: { obsession: 4, distrust: 3, setExpression: 'curious' },
        },
        {
          id: 'b',
          label: 'Dizer gentilmente que agradece o cuidado.',
          nextNodeId: 'resp_b',
          effects: { affectionIllusion: 6, obsession: 3, setExpression: 'shy' },
        },
      ],
    },
    resp_a: {
      id: 'resp_a',
      speaker: 'yandere',
      expression: 'cold',
      text: `Não tem problema. Eu penso por nós dois. Eu sou muito boa em planejar essas coisas.`,
    },
    resp_b: {
      id: 'resp_b',
      speaker: 'yandere',
      expression: 'happy',
      text: `Que bom! Guarde essas palavras. Um dia eu vou cobrar cada sílaba com um sorriso.`,
    },
  };
}

export function getNpcFearReaction(npcId: NpcId, state: GameState): string | null {
  const y = state.yandere.firstName;
  if (state.hidden.obsession < 58 && state.chapter < 4) return null;

  const lines: Record<NpcId, string[]> = {
    kenji: [
      `Cara... hoje de manhã ${y} ficou parada na porta da minha casa antes do sol nascer. Só olhando. Não olha para ela agora.`,
      `Por que o meu armário cheira a fita vermelha? ${state.protagonist.firstName}, você precisa sair desta cidade logo.`,
    ],
    mei: [
      `Ela devolveu três livros que não eram dela — todas as páginas com o seu nome sublinhado em vermelho.`,
      `As gravações da antiga clínica sumiram da prateleira restrita. Se ela te convidar para a casa dela, NÃO vá sozinho.`,
    ],
    takahashi: [
      `Ela trocou as notas do conselho escolar sem pedir permissão. Disse que "ninguém deve atrapalhar o horário de vocês dois".`,
      `Fique perto das câmeras do pátio, rapaz. Não tenho certeza se posso garantir a sua segurança depois das seis.`,
    ],
    keiko: [
      `Aquela moça comprou pilhas, fita adesiva grossa e duas xícaras idênticas ontem à noite. Ela sorriu o tempo todo sem piscar.`,
      `Leve o bilhete das 05:12 no forro da jaqueta. Não deixa ela ver você aqui.`,
    ],
    sato: [
      `Um caso parecido aconteceu em outra escola há dois anos. Todos os registros foram abafados. Junta provas antes que suma.`,
      `Quando o céu escurecer, não confie em nenhum atalho. Eu ouvi passos no telhado ontem depois do expediente.`,
    ],
  };

  const bank = lines[npcId];
  return bank[Math.min(bank.length - 1, state.chapter >= 6 ? 1 : 0)];
}
