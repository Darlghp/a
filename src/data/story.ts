import img_ending_eternal_rooftop from '../assets/images/ending_eternal_rooftop_1797816147135.jpg';
import img_ending_freedom_train from '../assets/images/ending_freedom_train_1797814101273.jpg';
import img_ending_missing_park from '../assets/images/ending_missing_park_1797816145402.jpg';
import img_ending_obsessed_closeup from '../assets/images/ending_obsessed_closeup_1797816146472.jpg';
import img_ending_obsession_room from '../assets/images/ending_obsession_room_1797814101778.jpg';
import img_ending_watched_window from '../assets/images/ending_watched_window_1797816146174.jpg';
import img_location_rooftop_dusk from '../assets/images/location_rooftop_dusk_1797814102328.jpg';
import img_title_sakura_street from '../assets/images/title_sakura_street_1797814100712.jpg';
import type {
  ChapterGoal,
  ClueNote,
  DialogueNode,
  EndingDefinition,
  EndingId,
  GameState,
  LocationId,
  NpcId,
  PhoneCall,
  PhoneMessage,
  PhonePhoto,
  RelationshipId,
} from '../types/game';
import { getRelationship } from './customization';
import { buildExpandedYandereScene, buildExtraClueScene } from './expandedDialogues';
import { buildObsessionMonologueScene, getNpcFearReaction } from './deepLore';
import { buildObsessionNodes, obsessionStage, rememberedLine } from './obsession';
import { buildYandereActionHubNodes } from './yandereInteractions';

export interface ChapterMeta {
  number: number;
  title: string;
  objective: string;
  summary: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    number: 1,
    title: 'Uma vida normal',
    objective: 'Entre na sala 2-B, examine o armário ou a carteira da janela e converse com Kenji.',
    summary: 'As pétalas caem sobre Sakura-no-Machi como em qualquer manhã tranquila — ou quase.',
  },
  {
    number: 2,
    title: 'Uma amizade estranha',
    objective: 'Verifique sua casa, encontre uma pista e responda a uma mensagem dela no celular.',
    summary: 'Pequenas coincidências deixam de parecer acasos quando se repetem todos os dias.',
  },
  {
    number: 3,
    title: 'Você é só meu',
    objective: 'Revise sua mochila em casa, visite a biblioteca e suba ao telhado.',
    summary: 'Ela sorri para todos na Academia Hoshikawa, mas o olhar dela nunca deixa suas costas.',
  },
  {
    number: 4,
    title: 'Segredos escondidos',
    objective: 'Leia o arquivo do Colégio Aoba, fale com Mei ou Oficial Sato e compre a passagem no Konbini.',
    summary: 'Por trás da garota educada existe uma transferência abrupta e um passado apagado.',
  },
  {
    number: 5,
    title: 'Não vá embora',
    objective: 'Entre na Casa Dela pela Rua Sakura, inspecione o mural e recupere o pendrive.',
    summary: 'Quando ela percebe que você sabe demais, o sorriso doce começa a rachar.',
  },
  {
    number: 6,
    title: 'Sem saída',
    objective: 'Reúna Kenji ou Oficial Sato, veja o aviso no celular e confira o Parque ou Telhado.',
    summary: 'A chuva cai sobre Sakura-no-Machi. Cada esquina ecoa passos que param quando você se vira.',
  },
  {
    number: 7,
    title: 'Meu para sempre',
    objective: 'A decisão final chegou. Escapar inteiro — ou pertencer a ela.',
    summary: 'Não existe final feliz. Existe apenas fugir dela ou afundar no olhar dela.',
  },
];

export const CHAPTER_GOALS: Record<number, ChapterGoal[]> = {
  1: [
    {
      id: 'g1_classroom',
      label: 'Entrar na Sala de Aula 2-B',
      hint: 'Pátio da Escola → Sala 2-B',
      isComplete: (s) => s.visitedLocations.includes('classroom'),
    },
    {
      id: 'g1_first_clue',
      label: 'Examinar o armário ou a carteira',
      hint: 'Pátio (armário) ou Sala 2-B (janela)',
      isComplete: (s) =>
        s.flags.includes('found_spare_button') || s.flags.includes('found_notebook_page'),
    },
    {
      id: 'g1_kenji',
      label: 'Conversar com Kenji Watanabe',
      hint: 'No pátio ou na sala',
      isComplete: (s) => s.talkedNpcs.includes('kenji'),
    },
  ],
  2: [
    {
      id: 'g2_home',
      label: 'Verificar a Sua Casa',
      hint: 'Rua Sakura → Sua Casa',
      isComplete: (s) =>
        s.visitedLocations.includes('player_home') || s.flags.includes('found_thermos'),
    },
    {
      id: 'g2_clue',
      label: 'Achar uma pista nova',
      hint: 'Casa (térmica), Rua (poste) ou Parque (banco)',
      isComplete: (s) =>
        s.flags.includes('found_thermos') ||
        s.flags.includes('found_street_note') ||
        s.flags.includes('found_old_photo'),
    },
    {
      id: 'g2_reply',
      label: 'Responder uma mensagem dela',
      hint: 'Abra o celular (P)',
      isComplete: (s) => s.messages.some((m) => m.senderId === 'yandere' && m.replied),
    },
  ],
  3: [
    {
      id: 'g3_tracker',
      label: 'Revistar sua mochila em casa',
      hint: 'Sua Casa → mochila escolar',
      isComplete: (s) => s.flags.includes('found_tracker'),
    },
    {
      id: 'g3_library',
      label: 'Visitar a Biblioteca',
      hint: 'Pátio da Escola → Biblioteca',
      isComplete: (s) => s.visitedLocations.includes('library'),
    },
    {
      id: 'g3_rooftop',
      label: 'Subir ao Telhado da Escola',
      hint: 'Pátio da Escola → Telhado',
      isComplete: (s) =>
        s.visitedLocations.includes('rooftop') || s.flags.includes('found_diary_key'),
    },
  ],
  4: [
    {
      id: 'g4_record',
      label: 'Ler o arquivo do Colégio Aoba',
      hint: 'Biblioteca → estante do fundo',
      isComplete: (s) => s.flags.includes('found_library_record'),
    },
    {
      id: 'g4_ally',
      label: 'Falar com Mei ou Oficial Sato',
      hint: 'Biblioteca ou Rua Sakura',
      isComplete: (s) => s.talkedNpcs.includes('mei') || s.talkedNpcs.includes('sato'),
    },
    {
      id: 'g4_ticket',
      label: 'Comprar a passagem das 05:12',
      hint: 'Konbini → guichê discreto',
      isComplete: (s) => s.flags.includes('has_train_ticket'),
    },
  ],
  5: [
    {
      id: 'g5_enter',
      label: 'Entrar na Casa Dela',
      hint: 'Rua Sakura → portão leste',
      isComplete: (s) => s.visitedLocations.includes('yandere_home'),
    },
    {
      id: 'g5_corkboard',
      label: 'Inspecionar o mural de fotos',
      hint: 'Parede escura da Casa Dela',
      isComplete: (s) => s.flags.includes('found_corkboard'),
    },
    {
      id: 'g5_usb',
      label: 'Recuperar o pendrive da gaveta',
      hint: 'Escrivaninha da Casa Dela',
      isComplete: (s) => s.flags.includes('found_usb'),
    },
  ],
  6: [
    {
      id: 'g6_brief',
      label: 'Confirmar plano com Kenji ou Sato',
      hint: 'Converse com um deles agora',
      isComplete: (s) => s.flags.includes('ch6_briefed'),
    },
    {
      id: 'g6_phone',
      label: 'Checar o aviso ou chamada no celular',
      hint: 'Abra o celular (P)',
      isComplete: (s) =>
        s.calls.some((c) => c.answered || c.missed) ||
        s.messages.some((m) => m.id === 'msg_ch6_6' && m.read),
    },
    {
      id: 'g6_scout',
      label: 'Atravessar o Parque ou Telhado à noite',
      hint: 'Observe a cidade sob a chuva',
      isComplete: (s) => s.flags.includes('ch6_scouted'),
    },
  ],
  7: [
    {
      id: 'g7_final',
      label: 'Encarar a Decisão Final',
      hint: 'Fale com ela ou use o botão Decisão Final',
      isComplete: (s) => s.phase === 'ending',
    },
  ],
};

export function getChapterProgress(state: GameState): {
  goals: ChapterGoal[];
  completedIds: string[];
  allDone: boolean;
  doneCount: number;
  totalCount: number;
} {
  const goals = CHAPTER_GOALS[state.chapter] ?? [];
  const completedIds = goals.filter((g) => g.isComplete(state)).map((g) => g.id);
  return {
    goals,
    completedIds,
    allDone: goals.length > 0 && completedIds.length === goals.length,
    doneCount: completedIds.length,
    totalCount: goals.length,
  };
}

export function createObjectiveReactionMessage(
  goalId: string,
  state: GameState
): PhoneMessage | null {
  const y = state.yandere.firstName;
  const p = state.protagonist.firstName;
  const time = state.chapter >= 6 ? '22:14' : state.chapter >= 4 ? '16:48' : '11:36';
  const reactions: Record<string, string> = {
    g1_first_clue: `Você abriu seu armário mais rápido que ontem, ${p}. Deixou cair alguma coisa?`,
    g2_clue: `Não precisa andar olhando embaixo dos bancos do parque. Se quiser fotos suas, eu tenho várias.`,
    g3_tracker: `Sua mochila ficou mais leve agora... ou você só tirou o que não queria que eu visse?`,
    g3_library: `Vi você saindo da biblioteca. Os livros de lá são tão cheios de poeira... prefira conversar comigo.`,
    g4_record: `Não acredite no que escreveram sobre o Colégio Aoba. Ele só sumiu porque não me ouviu.`,
    g4_ticket: `Você passou muito tempo na frente do terminal do Konbini, ${p}. Está planejando viajar sem mim?`,
    g5_corkboard: `Gostou da parede? Passei meses deixando cada fio vermelho perfeitamente reto.`,
    g5_usb: `A gaveta estava trancada por um motivo. Agora que ouviu minha voz, vai parar de fingir que não me escuta?`,
  };
  const text = reactions[goalId];
  if (!text) return null;
  return {
    id: `react_${goalId}`,
    senderId: 'yandere',
    senderName: y,
    text,
    timestamp: time,
    read: false,
    threadId: 'yandere',
  };
}

export const CLUE_NOTES_CATALOG: Record<string, Omit<ClueNote, 'chapter' | 'timestamp'>> = {
  clue_locker_button: {
    id: 'clue_locker_button',
    title: 'Botão caído no armário',
    summary: 'Um botão escuro preso a um fio de cabelo idêntico ao dela foi deixado dentro do seu armário trancado.',
    location: 'school_gate',
  },
  clue_notebook_page: {
    id: 'clue_notebook_page',
    title: 'Cronograma em tinta vermelha',
    summary: 'Seus últimos sete dias anotados minuto a minuto, incluindo quando você apagou a luz do quarto.',
    location: 'classroom',
  },
  clue_street_note: {
    id: 'clue_street_note',
    title: 'Bilhete no poste da Rua Sakura',
    summary: 'Dizia apenas: "Não demore na volta. Você sabe que fico ansiosa quando muda o caminho."',
    location: 'street',
  },
  clue_thermos: {
    id: 'clue_thermos',
    title: 'Garrafa térmica morna',
    summary: 'Você deixou a casa vazia e trancada. Mesmo assim, o chá ainda soltava vapor sobre a sua escrivaninha.',
    location: 'player_home',
  },
  clue_park_photo: {
    id: 'clue_park_photo',
    title: 'Polaroid atrás do banco',
    summary: 'Uma foto sua tirada meses atrás por trás de um poste, com a frase "Desde sempre" no verso.',
    location: 'park',
  },
  clue_backpack_tracker: {
    id: 'clue_backpack_tracker',
    title: 'Micro-rastreador GPS',
    summary: 'Escondido no forro da sua mochila escolar. Explica como ela sempre surgia antes de você.',
    location: 'player_home',
  },
  clue_library_record: {
    id: 'clue_library_record',
    title: 'Arquivo do Colégio Aoba',
    summary: 'Antes de vir para Hoshikawa, ela foi transferida após um colega desaparecer por nove dias.',
    location: 'library',
  },
  clue_timetable: {
    id: 'clue_timetable',
    title: 'Trem das 05:12',
    summary: 'O primeiro trem da manhã está circulado em vermelho no quadro da estação.',
    location: 'station',
  },
  clue_rooftop_key: {
    id: 'clue_rooftop_key',
    title: 'Chave pequena de latão',
    summary: 'Escondida atrás da caixa d’água no telhado. Abre a gaveta trancada da escrivaninha dela.',
    location: 'rooftop',
  },
  clue_shrine_wish: {
    id: 'clue_shrine_wish',
    title: 'Fita vermelha no santuário',
    summary: 'Uma placa gravada com força até lascar a madeira: "Que nunca olhe para mais ninguém."',
    location: 'park',
  },
  clue_corkboard: {
    id: 'clue_corkboard',
    title: 'Mural de fotografias',
    summary: 'Dezenas de fotos suas ligadas por fios vermelhos formando uma teia até a planta do seu quarto.',
    location: 'yandere_home',
  },
  clue_usb_drive: {
    id: 'clue_usb_drive',
    title: 'Pendrive com gravações',
    summary: 'Áudios gravados fora da sua janela e reservas de duas passagens para uma cidade distante.',
    location: 'yandere_home',
  },
  clue_train_ticket: {
    id: 'clue_train_ticket',
    title: 'Passagem das 05:12',
    summary: 'Um bilhete de trem guardado em segredo para deixar Sakura-no-Machi antes do amanhecer.',
    location: 'konbini',
  },
  duplicate_key: {
    id: 'duplicate_key',
    title: 'Cópia da chave da sua casa',
    summary: 'Encontrada ainda morna na rua com uma fita vermelha. Ela tem livre acesso à sua porta.',
    location: 'street',
  },
  sleep_polaroid: {
    id: 'sleep_polaroid',
    title: 'Polaroid do seu sono',
    summary: 'Fotografada dentro do seu quarto às 03:14 da manhã enquanto você dormia.',
    location: 'player_home',
  },
  hospital_note: {
    id: 'hospital_note',
    title: 'Prontuário rasgado (0414)',
    summary: 'Relatório clínico antigo sobre fixação patológica. Traz o código 0414 rabiscado no canto.',
    location: 'library',
  },
  broken_bracelet: {
    id: 'broken_bracelet',
    title: 'Pulseira quebrada de Aoba',
    summary: 'Encontrada junto ao lago com o nome do colégio anterior e iniciais arranhadas.',
    location: 'park',
  },
};

export const ENDINGS: Record<EndingId, EndingDefinition> = {
  liberdade: {
    id: 'liberdade',
    number: 1,
    title: 'Final da Liberdade',
    subtitle: 'A única vitória possível',
    isVictory: true,
    image: img_ending_freedom_train,
    obsessiveLevel: 0,
    accentColor: '#d9b58c',
    conditionHint: 'Reúna provas suficientes, ache o rastreador, compre a passagem e conquiste aliados.',
    whispers: ({ protag, yandere }) => [
      '05:12 — O primeiro trem corta a névoa fria.',
      'O rastreador ficou para trás, sobre o banco vazio.',
      `Por uma última vez, ${protag} não olhou para trás.`,
      `Mas em Sakura-no-Machi, ${yandere} ainda espera...`,
    ],
    epilogue: () => [],
  },
  obsessao: {
    id: 'obsessao',
    number: 2,
    title: 'Final da Obsessão',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_obsessed_closeup,
    obsessiveLevel: 3,
    accentColor: '#e02849',
    conditionHint: 'Deixe a obsessão dela crescer sem preparar uma rota de fuga.',
    whispers: ({ protag }) => [
      'Tranquei as cortinas para ninguém olhar para você.',
      'Você não precisa mais do celular. Eu já respondi por você.',
      `Só eu respiro perto de você agora, ${protag}.`,
      'Meu. Meu. Só meu para sempre.',
    ],
    epilogue: () => [],
  },
  segredo: {
    id: 'segredo',
    number: 3,
    title: 'Final do Segredo',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_obsession_room,
    obsessiveLevel: 2,
    accentColor: '#cc2947',
    conditionHint: 'Descubra o passado dela, mas tente confrontá-la sozinho.',
    whispers: () => [
      'Você achou o arquivo antigo... que corajoso.',
      'Que alívio não precisar mais fingir ser boazinha.',
      'Agora que sabe tudo... nunca mais vai sair daqui.',
    ],
    epilogue: () => [],
  },
  verdadeiro: {
    id: 'verdadeiro',
    number: 4,
    title: 'Final Verdadeiro',
    subtitle: 'Vitória da Yandere · Origem Revelada',
    isVictory: false,
    image: img_ending_obsessed_closeup,
    obsessiveLevel: 3,
    accentColor: '#e63956',
    conditionHint: 'Descubra o mural, o pendrive e o arquivo da biblioteca antes do Capítulo 7.',
    whispers: ({ protag }) => [
      'Não começou esta semana. Nunca começou esta semana.',
      `Cada escolha minha desde o Colégio Aoba levou até ${protag}.`,
      'Eu não sou obcecada. Eu simplesmente não existo sem você.',
      'Olhe só para mim. Nada além de mim.',
    ],
    epilogue: () => [],
  },
  desaparecido: {
    id: 'desaparecido',
    number: 5,
    title: 'Final Desaparecido',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_missing_park,
    obsessiveLevel: 2,
    accentColor: '#a65c78',
    conditionHint: 'Desperte desconfiança extrema ou ignore ligações nos capítulos finais.',
    whispers: ({ protag }) => [
      `A mochila de ${protag} amanheceu seca no banco do parque.`,
      'Eu chorei mais alto do que todos quando colaram os cartazes.',
      'Ninguém procurou dentro do meu quarto trancado.',
    ],
    epilogue: () => [],
  },
  meu_mundo: {
    id: 'meu_mundo',
    number: 6,
    title: 'Meu Mundo Inteiro',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_obsessed_closeup,
    obsessiveLevel: 3,
    accentColor: '#d9264a',
    conditionHint: 'Afaste-se dos aliados até sobrar apenas ela.',
    whispers: () => [
      'O Kenji não atende mais. A biblioteca fechou para você.',
      'Eu tirei um por um do caminho com tanta delicadeza.',
      'Não olhe para fora. Eu sou o seu mundo inteiro agora.',
    ],
    epilogue: () => [],
  },
  nunca_longe: {
    id: 'nunca_longe',
    number: 7,
    title: 'Nunca Estou Longe',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_watched_window,
    obsessiveLevel: 2,
    accentColor: '#d4526e',
    conditionHint: 'Tente fugir sem desativar o rastreador ou sem provas suficientes.',
    whispers: () => [
      'Você achou mesmo que trocar de cidade mudaria alguma coisa?',
      'A chuva está linda em frente à sua nova janela.',
      'O apartamento combina com você. Abrirei sua porta amanhã.',
    ],
    epilogue: () => [],
  },
  ate_a_morte: {
    id: 'ate_a_morte',
    number: 8,
    title: 'Até que a Morte nos Separe',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_eternal_rooftop,
    obsessiveLevel: 3,
    accentColor: '#e8233e',
    conditionHint: 'Leve os ciúmes dela ao extremo antes do confronto.',
    whispers: () => [
      'Eu jurei que nenhuma outra pessoa tocaria no que é meu.',
      'Se este mundo não deixar você ficar comigo...',
      '...então eu paro o tempo bem aqui.',
    ],
    epilogue: () => [],
  },
  voce_tambem_ama: {
    id: 'voce_tambem_ama',
    number: 9,
    title: 'Você Também Me Ama',
    subtitle: 'Vitória da Yandere',
    isVictory: false,
    image: img_ending_obsessed_closeup,
    obsessiveLevel: 3,
    accentColor: '#eb4d6d',
    conditionHint: 'Ceda às escolhas dela até ela acreditar na ilusão perfeita.',
    whispers: ({ protag }) => [
      `Você sorriu de volta, ${protag}. Você finalmente escolheu ficar.`,
      'Meu coração bate tão rápido que dói. Você ouve?',
      'Diga de novo que nunca vai me deixar. Diga mil vezes.',
    ],
    epilogue: () => [],
  },
};

export const ENDINGS_ORDER: EndingId[] = [
  'liberdade',
  'obsessao',
  'segredo',
  'verdadeiro',
  'desaparecido',
  'meu_mundo',
  'nunca_longe',
  'ate_a_morte',
  'voce_tambem_ama',
];

export function evaluateEnding(
  state: GameState,
  finalChoice: 'escape' | 'confront' | 'submit' | 'truth'
): EndingId {
  const { hidden, npcTrust, inventory, flags } = state;
  const evidenceCount = inventory.filter((id) =>
    ['notebook_page', 'old_photo', 'library_record', 'usb_drive', 'tracker_bug'].includes(id)
  ).length;
  const avgTrust =
    (npcTrust.kenji + npcTrust.mei + npcTrust.takahashi + npcTrust.keiko + npcTrust.sato) / 5;
  const hasAlly = npcTrust.sato >= 60 || npcTrust.kenji >= 65;
  const knowsFullOrigin =
    flags.includes('found_corkboard') &&
    flags.includes('found_usb') &&
    flags.includes('found_library_record');

  if (
    finalChoice === 'escape' &&
    evidenceCount >= 3 &&
    flags.includes('has_train_ticket') &&
    flags.includes('found_tracker') &&
    hasAlly &&
    hidden.distrust < 85 &&
    (state.obsession2?.axes.control ?? 0) < 92
  ) {
    return 'liberdade';
  }
  if ((finalChoice === 'truth' || finalChoice === 'confront') && knowsFullOrigin) {
    return 'verdadeiro';
  }
  if (
    (hidden.jealousy >= 76 || (state.obsession2?.axes.abandonmentFear ?? 0) >= 82) &&
    finalChoice !== 'submit'
  ) {
    return 'ate_a_morte';
  }
  if (finalChoice === 'escape') {
    return 'nunca_longe';
  }
  if (
    finalChoice === 'submit' &&
    (hidden.affectionIllusion >= 55 || (state.obsession2?.axes.dependency ?? 0) >= 72)
  ) {
    return 'voce_tambem_ama';
  }
  if (
    finalChoice === 'confront' &&
    (flags.includes('found_library_record') || flags.includes('found_old_photo'))
  ) {
    return 'segredo';
  }
  if (
    hidden.distrust >= 72 ||
    flags.includes('ignored_warning_call') ||
    (state.obsession2?.ignoredMessageCount ?? 0) >= 3
  ) {
    return 'desaparecido';
  }
  if (
    avgTrust < 38 ||
    hidden.isolationScore >= 38 ||
    (state.obsession2?.axes.dependency ?? 0) >= 80
  ) {
    return 'meu_mundo';
  }
  return 'obsessao';
}

const REL_MEMORY_CH1: Record<RelationshipId, (p: string, y: string) => string> = {
  childhood: (p) =>
    `Lembra quando a gente tinha oito anos e você disse que ia morar na mesma rua que eu para sempre, ${p}? Eu ainda guardo aquele desenho amassado na minha escrivaninha.`,
  classmates: (p) =>
    `Eu pedi para o professor não trocar o mapa de lugares este semestre. Ficar bem atrás da sua carteira me ajuda a perceber quando você está cansado, ${p}.`,
  admirer: (p) =>
    `Você finalmente parou para falar comigo sem pressa... eu ensaiei esta frase dezenas de vezes ontem em frente ao espelho, só para não gaguejar perto de você, ${p}.`,
  exes: (p) =>
    `Ainda uso o mesmo perfume que você dizia gostar quando voltávamos do parque. Você terminou comigo, ${p}, mas não apagou nada da nossa história da minha cabeça.`,
  stranger: (p) =>
    `É engraçado... cheguei em Sakura-no-Machi faz só três dias e já parece que conheço cada curva do seu sorriso, ${p}. Quase como se eu tivesse vindo só por sua causa.`,
};

const REL_MEMORY_CH2: Record<RelationshipId, (p: string) => string> = {
  childhood: (p) =>
    `Você sempre deixa a janela entreaberta nas manhãs quentes. Desde pequeno foi assim, ${p}. Por isso eu ainda olho para cima antes de ir dormir.`,
  classmates: (p) =>
    `Hoje alguém perguntou se você ia voltar sozinho. Respondi na hora que você ia comigo. Não precisava desperdiçar seu fôlego negando.`,
  admirer: (p) =>
    `Eu sei o sabor de chá que você pega na máquina do corredor e o segundo exato em que você boceja na terceira aula. É feio guardar tudo isso só para mim?`,
  exes: (p) =>
    `Joguei fora as desculpas que você me deu quando terminou. Na minha gaveta ainda estão os dois ingressos do festival, prontos para o dia em que você admitir o erro.`,
  stranger: (p) =>
    `Antes da transferência eu ouvi o nome desta cidade num único lugar... e decidi que não pararia até parar exatamente na sua frente, ${p}.`,
};

const REL_MEMORY_CH5: Record<RelationshipId, (p: string) => string> = {
  childhood: (p) =>
    `Nós crescemos dividindo o mesmo muro. Como você pôde sequer cogitar ir embora de Sakura-no-Machi e me deixar falando sozinha com a sua janela vazia, ${p}?`,
  classmates: (p) =>
    `Você achou que eu era só a garota gentil da carteira do lado? Cada vez que você emprestava um lápis, eu guardava a marca do seu dedo.`,
  admirer: (p) =>
    `Passei meses inteiros esperando nas sombras do parque, atrás dos postes, no fundo da biblioteca. Agora que você me viu de verdade, não vai me empurrar para longe.`,
  exes: (p) =>
    `Eu te avisei que quando você escolhesse me amar uma vez, não haveria botão de desligar. O término nunca existiu, ${p}. Foi apenas um pesadelo nosso.`,
  stranger: (p) =>
    `Mentira que te conheci semana passada. Eu te observei muito antes do primeiro dia de aula. Eu só esperei a hora perfeita para sorrir no portão.`,
};

export function buildChapterOpeningScene(state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const rel = getRelationship(state.relationship);

  if (state.chapter === 1) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Capítulo 1 — Uma vida normal. As cerejeiras de Sakura-no-Machi derramam pétalas úmidas sobre o pátio. O sino da Academia Hoshikawa ainda não tocou, mas alguém já está parada bem no meio do seu caminho.',
        nextNodeId: 'y_greet',
      },
      y_greet: {
        id: 'y_greet',
        speaker: 'yandere',
        expression: 'cute',
        text: rel.openingLine(p, y),
        nextNodeId: 'y_rel_mem',
      },
      y_rel_mem: {
        id: 'y_rel_mem',
        speaker: 'yandere',
        expression: 'shy',
        text: REL_MEMORY_CH1[state.relationship](p, y),
        nextNodeId: 'y_greet2',
      },
      y_greet2: {
        id: 'y_greet2',
        speaker: 'yandere',
        expression: 'happy',
        text: `Aliás, você trouxe o guarda-chuva dobrável? Eu li a previsão ontem à noite... pensei que você ia esquecer de novo.`,
        choices: [
          {
            id: 'c1_warm',
            label: 'Sorrir e agradecer por ela sempre lembrar desses detalhes.',
            nextNodeId: 'r_warm',
            effects: { obsession: 7, affectionIllusion: 12, setExpression: 'happy' },
          },
          {
            id: 'c1_polite',
            label: 'Agradecer com educação, mas acelerar o passo para a sala.',
            nextNodeId: 'r_polite',
            effects: { distrust: 6, setExpression: 'curious' },
          },
          {
            id: 'c1_cold',
            label: 'Perguntar por que ela presta tanta atenção em cada hábito meu.',
            nextNodeId: 'r_cold',
            effects: { distrust: 14, jealousy: 7, setExpression: 'cold' },
          },
        ],
      },
      r_warm: {
        id: 'r_warm',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `Sabia que você diria isso, ${p}. Você sempre fica mais calmo quando deixa eu cuidar de tudo.`,
        nextNodeId: 'r_warm2',
      },
      r_warm2: {
        id: 'r_warm2',
        speaker: 'yandere',
        expression: 'cute',
        text: 'Digo... haha, só estou animada para mais um dia! Nos vemos na sala 2-B.',
        nextNodeId: 'p_think',
      },
      r_polite: {
        id: 'r_polite',
        speaker: 'yandere',
        expression: 'shy',
        text: 'Oh... você está com pressa? Tudo bem. Mas não suma sem me avisar, está bem?',
        nextNodeId: 'p_think',
      },
      r_cold: {
        id: 'r_cold',
        speaker: 'yandere',
        expression: 'cold',
        text: 'Que pergunta estranha. Quando alguém significa tudo para você, lembrar não é esforço — é instinto.',
        nextNodeId: 'r_cold2',
      },
      r_cold2: {
        id: 'r_cold2',
        speaker: 'protagonist',
        text: '(Por um instante, o sorriso dela pareceu colado no rosto enquanto os olhos não piscavam.)',
        nextNodeId: 'p_think',
      },
      p_think: {
        id: 'p_think',
        speaker: 'protagonist',
        text: '(Preciso checar meu armário no pátio, falar com o Kenji e entrar na sala 2-B antes que o sinal toque.)',
        nextNodeId: 'end_intro',
      },
      end_intro: {
        id: 'end_intro',
        speaker: 'narrator',
        text: 'Controles: WASD andar · Shift correr · C agachar · B olhar atrás · F lanterna · V câmera · P celular · J diário.',
      },
    };
  }

  if (state.chapter === 2) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Capítulo 2 — Uma amizade estranha. Pela terceira manhã seguida, ela estava exatamente na esquina do Konbini antes mesmo de você sair de casa.',
        nextNodeId: 'ch2_1',
      },
      ch2_1: {
        id: 'ch2_1',
        speaker: 'yandere',
        expression: 'cute',
        text: `${p}, você demorou dois minutos a mais ontem no parque. Parou perto do lago para olhar as cerejeiras... ou estava conversando com alguém?`,
        nextNodeId: 'ch2_mem',
      },
      ch2_mem: {
        id: 'ch2_mem',
        speaker: 'yandere',
        expression: 'curious',
        text: REL_MEMORY_CH2[state.relationship](p),
        nextNodeId: 'ch2_2',
      },
      ch2_2: {
        id: 'ch2_2',
        speaker: 'protagonist',
        text: '(Dois minutos? Como ela poderia saber exatamente o tempo que levei no caminho de volta?)',
        choices: [
          {
            id: 'ch2_honest',
            label: 'Dizer que falou rapidamente com o Kenji.',
            nextNodeId: 'ch2_jealous',
            effects: { jealousy: 16, npcTrust: { kenji: 5 }, setExpression: 'jealous' },
          },
          {
            id: 'ch2_evade',
            label: 'Perguntar diretamente se ela está me cronometrando.',
            nextNodeId: 'ch2_evade_r',
            effects: { distrust: 14, setExpression: 'cold' },
          },
          {
            id: 'ch2_soothe',
            label: 'Mentir dizendo que estava comprando algo pensando nela.',
            nextNodeId: 'ch2_soothe_r',
            effects: { obsession: 11, affectionIllusion: 16, isolationScore: 8, setExpression: 'obsessed' },
          },
        ],
      },
      ch2_jealous: {
        id: 'ch2_jealous',
        speaker: 'yandere',
        expression: 'jealous',
        text: 'O Kenji... de novo. Ele sempre tenta roubar o tempo que você devia guardar para mim.',
        nextNodeId: 'ch2_jealous2',
      },
      ch2_jealous2: {
        id: 'ch2_jealous2',
        speaker: 'yandere',
        expression: 'cute',
        text: 'Desculpa! Não quis soar chata. Só tome cuidado com quem fica perto demais, tá?',
        nextNodeId: 'ch2_end',
      },
      ch2_evade_r: {
        id: 'ch2_evade_r',
        speaker: 'yandere',
        expression: 'hollow',
        text: 'Cronometrando? Não. É que quando você atrasa, minha cabeça imagina coisas ruins... e eu odeio imaginar alguém perto de você.',
        nextNodeId: 'ch2_end',
      },
      ch2_soothe_r: {
        id: 'ch2_soothe_r',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `Sério, ${p}? Não brinque com isso... se você mentir para mim um dia, eu vou descobrir em segundos.`,
        nextNodeId: 'ch2_end',
      },
      ch2_end: {
        id: 'ch2_end',
        speaker: 'narrator',
        text: 'Antes de seguir para a escola, cheque sua casa, procure pistas na rua ou no parque e responda a mensagem dela no celular.',
      },
    };
  }

  if (state.chapter === 3) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Capítulo 3 — Você é só meu. O ar da escola ficou mais frio. Seu celular vibrou sozinho durante a aula e agora há uma foto estranha na galeria.',
        nextNodeId: 'ch3_phone',
      },
      ch3_phone: {
        id: 'ch3_phone',
        speaker: 'protagonist',
        text: '(Uma foto do telhado tirada às 02:19 da manhã. Mas eu nunca deixei ninguém mexer no meu celular.)',
        nextNodeId: 'ch3_1',
      },
      ch3_1: {
        id: 'ch3_1',
        speaker: 'yandere',
        expression: 'curious',
        text: `Notei que você anda indo à biblioteca e ao telhado sozinho. Está procurando alguma coisa sobre mim, ${p}?`,
        nextNodeId: 'ch3_2',
      },
      ch3_2: {
        id: 'ch3_2',
        speaker: 'yandere',
        expression: 'cold',
        text: 'Porque se estiver... basta perguntar. Eu odeio quando você esconde coisas de quem mais te ama neste mundo.',
        choices: [
          {
            id: 'ch3_deny',
            label: 'Negar com calma e mudar de assunto.',
            nextNodeId: 'ch3_deny_r',
            effects: { distrust: 10, escapeReadiness: 8, setExpression: 'curious' },
          },
          {
            id: 'ch3_face',
            label: 'Encará-la: "Eu sei que tem alguém mexendo nas minhas coisas."',
            nextNodeId: 'ch3_face_r',
            effects: { obsession: 9, distrust: 18, jealousy: 10, setExpression: 'hollow' },
          },
          {
            id: 'ch3_lie_soft',
            label: 'Convidá-la para sentar comigo mais tarde para despistar.',
            nextNodeId: 'ch3_soft_r',
            effects: { obsession: 12, affectionIllusion: 15, isolationScore: 10, setExpression: 'obsessed' },
          },
        ],
      },
      ch3_deny_r: {
        id: 'ch3_deny_r',
        speaker: 'yandere',
        expression: 'cute',
        text: 'Que bom. Você fica bem mais seguro quando continua sendo o garoto honesto que eu conheço.',
        nextNodeId: 'ch3_end',
      },
      ch3_face_r: {
        id: 'ch3_face_r',
        speaker: 'yandere',
        expression: 'hollow',
        text: `...Mexendo? Eu só organizei sua mochila porque ela estava bagunçada. Você parece assustado, ${p}. Não tenha medo de mim.`,
        nextNodeId: 'ch3_end',
      },
      ch3_soft_r: {
        id: 'ch3_soft_r',
        speaker: 'yandere',
        expression: 'obsessed',
        text: 'Só nós dois na sala vazia? Ótimo. Eu tranco a janela e a porta para nenhum intruso olhar.',
        nextNodeId: 'ch3_end',
      },
      ch3_end: {
        id: 'ch3_end',
        speaker: 'protagonist',
        text: '(Ela mencionou minha mochila... Preciso revistá-la em casa hoje mesmo, ir à biblioteca e conferir o telhado.)',
      },
    };
  }

  if (state.chapter === 4) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Capítulo 4 — Segredos escondidos. A bibliotecária Mei mencionou em voz baixa um nome antigo que ninguém repete na Academia Hoshikawa: Colégio Aoba.',
        nextNodeId: 'ch4_1',
      },
      ch4_1: {
        id: 'ch4_1',
        speaker: 'protagonist',
        text: '(Por que uma escola tão rígida apagou o registro de transferência dela? E por que a Dona Keiko disse que viu alguém encarando o terminal de passagens?)',
        nextNodeId: 'ch4_2',
      },
      ch4_2: {
        id: 'ch4_2',
        speaker: 'protagonist',
        text: 'Não foi coincidência ela vir parar aqui. Preciso do arquivo da biblioteca, do apoio de Mei ou do Oficial Sato e de uma passagem só de ida no Konbini antes que ela perceba.',
        nextNodeId: 'ch4_3',
      },
      ch4_3: {
        id: 'ch4_3',
        speaker: 'narrator',
        text: 'Ao guardar o caderno, você tem a nítida sensação de ouvir um passo leve recuar para o lado de fora da porta. Um fio de cabelo escuro ficou preso na maçaneta.',
      },
    };
  }

  if (state.chapter === 5) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Capítulo 5 — Não vá embora. Uma única luz vermelha acendeu no andar de cima da Casa Dela na Rua Sakura. O portão finalmente destrancou.',
        nextNodeId: 'ch5_1',
      },
      ch5_1: {
        id: 'ch5_1',
        speaker: 'yandere',
        expression: 'hollow',
        text: `${p}... por que você está procurando o horário dos trens da madrugada?`,
        nextNodeId: 'ch5_mem',
      },
      ch5_mem: {
        id: 'ch5_mem',
        speaker: 'yandere',
        expression: 'obsessed',
        text: REL_MEMORY_CH5[state.relationship](p),
        nextNodeId: 'ch5_2',
      },
      ch5_2: {
        id: 'ch5_2',
        speaker: 'yandere',
        expression: 'obsessed',
        text: 'Venha até a minha casa hoje. Quero mostrar o quarto inteiro que eu preparei enquanto você achava que estava dormindo.',
        choices: [
          {
            id: 'ch5_agree',
            label: 'Fingir que vai passar lá mais tarde.',
            nextNodeId: 'ch5_a',
            effects: { obsession: 8, affectionIllusion: 8, addFlag: 'agreed_visit', setExpression: 'obsessed' },
          },
          {
            id: 'ch5_refuse',
            label: 'Recusar e dizer que precisa ficar em casa.',
            nextNodeId: 'ch5_r',
            effects: { distrust: 18, jealousy: 14, setExpression: 'cold' },
          },
          {
            id: 'ch5_truth',
            label: 'Perguntar diretamente sobre o garoto do Colégio Aoba.',
            nextNodeId: 'ch5_t',
            effects: { distrust: 22, obsession: 10, setExpression: 'hollow' },
          },
        ],
      },
      ch5_a: {
        id: 'ch5_a',
        speaker: 'yandere',
        expression: 'obsessed',
        text: 'Vou acender as velas e deixar o chá pronto. Não me deixe esperando.',
      },
      ch5_r: {
        id: 'ch5_r',
        speaker: 'yandere',
        expression: 'cold',
        text: 'Ah... em casa. Eu também tenho a chave reserva da sua porta. Se não vier, eu entro devagarinho.',
      },
      ch5_t: {
        id: 'ch5_t',
        speaker: 'yandere',
        expression: 'hollow',
        text: '...Aoba? Aquele menino não sabia ser grato. Ele nunca foi importante como você. Esqueça o nome dele.',
      },
    };
  }

  if (state.chapter === 6) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Capítulo 6 — Sem saída. A chuva fria cai sobre Sakura-no-Machi e os postes piscam devagar sobre as pétalas escuras no asfalto.',
        nextNodeId: 'ch6_1',
      },
      ch6_1: {
        id: 'ch6_1',
        speaker: 'protagonist',
        text: 'Agora ela nem tenta mais disfarçar o olhar quando se aproxima. Meu celular acabou de vibrar com um aviso do Oficial Sato.',
        nextNodeId: 'ch6_2',
      },
      ch6_2: {
        id: 'ch6_2',
        speaker: 'protagonist',
        text: 'Preciso confirmar o plano com Kenji ou Sato, verificar o celular e dar uma última olhada no Parque ou Telhado antes da madrugada. Use a lanterna (F) e agache (C) se ouvir passos.',
        nextNodeId: 'ch6_3',
      },
      ch6_3: {
        id: 'ch6_3',
        speaker: 'yandere',
        expression: 'hollow',
        text: `(${p}... a chuva não abafa o som da sua respiração. Onde você acha que vai?)`,
      },
    };
  }

  return {
    start: {
      id: 'start',
      speaker: 'narrator',
      text: 'Capítulo 7 — Meu para sempre. O vento gélido agita as cerejeiras sob o céu violeta-carmesim. Diante de você, a máscara dela finalmente cai por inteiro.',
      nextNodeId: 'ch7_0',
    },
    ch7_0: {
      id: 'ch7_0',
      speaker: 'narrator',
      text: 'Não há mais colegas, não há mais sinal de celular, não há mais mentiras educadas. Só a chuva, o brilho do olhar dela e o relógio correndo rumo às 05:12.',
      nextNodeId: 'ch7_1',
    },
    ch7_1: {
      id: 'ch7_1',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `${p}... olhe só para mim. Não olhe para o portão, não olhe para o celular, não olhe para mais ninguém.`,
      nextNodeId: 'ch7_2',
    },
    ch7_2: {
      id: 'ch7_2',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Eu abri mão de uma vida inteira para que este segundo fosse só nosso. Agora me diga: o que você escolhe?',
      choices: [
        {
          id: 'fin_escape',
          label: 'Executar o plano de fuga pela estação das 05:12.',
          nextNodeId: 'fin_escape_go',
          effects: { escapeReadiness: 20 },
        },
        {
          id: 'fin_truth',
          label: 'Exigir toda a verdade sobre o passado dela.',
          nextNodeId: 'fin_truth_go',
        },
        {
          id: 'fin_confront',
          label: 'Confrontá-la com tudo o que você encontrou.',
          nextNodeId: 'fin_confront_go',
        },
        {
          id: 'fin_submit',
          label: 'Segurar a mão dela e prometer ficar.',
          nextNodeId: 'fin_submit_go',
          effects: { obsession: 18, affectionIllusion: 24 },
        },
      ],
    },
    fin_escape_go: {
      id: 'fin_escape_go',
      speaker: 'narrator',
      text: 'Você dispara pela Rua Sakura rumo à estação enquanto a respiração dela ecoa logo atrás...',
      triggerEnding: evaluateEnding(state, 'escape'),
    },
    fin_truth_go: {
      id: 'fin_truth_go',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Você quer ver o fundo da minha cabeça...? Então não desvie o olhar.',
      triggerEnding: evaluateEnding(state, 'truth'),
    },
    fin_confront_go: {
      id: 'fin_confront_go',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Você achou mesmo que enfrentar a mim ia te salvar?',
      triggerEnding: evaluateEnding(state, 'confront'),
    },
    fin_submit_go: {
      id: 'fin_submit_go',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Eu sabia... você sempre foi só meu, ${p}.`,
      triggerEnding: evaluateEnding(state, 'submit'),
    },
  };
}

export function buildYandereCatchScene(state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const c1 = state.flags.includes('caught_1');
  const c2 = state.flags.includes('caught_2');
  const timesCaught = (c1 ? 1 : 0) + (c2 ? 1 : 0) + (state.flags.includes('caught_3') ? 1 : 0);
  const nextCatchFlag = !c1 ? 'caught_1' : !c2 ? 'caught_2' : 'caught_3';

  if (timesCaught >= 2 && (state.chapter >= 4 || state.hidden.obsession >= 72)) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Dessa vez não houve aviso. O ar some quando ela fecha o pulso ao redor do seu braço com uma força absurda. As luzes parecem mais vermelhas.',
        effectsOnEnter: { addFlag: nextCatchFlag, obsession: 10, setExpression: 'obsessed' },
        nextNodeId: 'yc3_1',
      },
      yc3_1: {
        id: 'yc3_1',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `Três vezes, ${p}. Você correu de mim três vezes. Me diz... como eu devo punir alguém que tenta escapar do único lugar onde está seguro?`,
        nextNodeId: 'yc3_2',
      },
      yc3_2: {
        id: 'yc3_2',
        speaker: 'yandere',
        expression: 'hollow',
        text: 'Minha casa está vazia agora. A tranca nova só abre por fora. Você vem andando comigo... ou prefere que eu apague a luz primeiro?',
        choices: [
          {
            id: 'yc3_plead',
            label: 'Sussurrar devagar: "Olha pra mim... eu não vou correr agora."',
            nextNodeId: 'yc3_ok',
            effects: { obsession: 12, affectionIllusion: 18, distrust: -10, setExpression: 'obsessed' },
          },
          {
            id: 'yc3_resist',
            label: 'Tentar empurrá-la e correr para a saída.',
            nextNodeId: 'yc3_fail',
            effects: { obsession: 18, distrust: 22, jealousy: 16, setExpression: 'obsessed' },
          },
          {
            id: 'yc3_givein',
            label: 'Parar de resistir e segurar a mão fria dela.',
            nextNodeId: 'yc3_trap',
            effects: { obsession: 24, affectionIllusion: 24, setExpression: 'obsessed' },
          },
        ],
      },
      yc3_ok: {
        id: 'yc3_ok',
        speaker: 'yandere',
        expression: 'obsessed',
        text: '...Respira. Seu coração está batendo tão rápido contra a minha mão. Eu deixo você andar mais um pouco... mas só porque estou contando cada passo seu.',
      },
      yc3_fail: {
        id: 'yc3_fail',
        speaker: 'yandere',
        expression: 'obsessed',
        text: 'Que pena. Eu avisei que não ia deixar você escapar de novo. Chega de rua. Chega de escola. Agora você fica trancado comigo para sempre.',
        triggerEnding: 'obsessao',
      },
      yc3_trap: {
        id: 'yc3_trap',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `Finalmente... finalmente você entendeu, ${p}. Não existe saída. Não existe mais ninguém. Só nós dois, para sempre.`,
        triggerEnding: state.hidden.affectionIllusion >= 55 ? 'voce_tambem_ama' : 'obsessao',
      },
    };
  }

  if (timesCaught === 1) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Passos apressados cortam o silêncio atrás de você. Antes de alcançar a saída, a sombra dela envolve suas costas e os dedos frios seguram a gola do seu uniforme.',
        effectsOnEnter: { addFlag: nextCatchFlag, obsession: 7, setExpression: 'hollow' },
        nextNodeId: 'yc2_1',
      },
      yc2_1: {
        id: 'yc2_1',
        speaker: 'yandere',
        expression: 'hollow',
        text: `De novo tentando fugir, ${p}? Eu estava parada na sombra o tempo inteiro... ouvindo você fingir que não me via.`,
        nextNodeId: 'yc2_2',
      },
      yc2_2: {
        id: 'yc2_2',
        speaker: 'yandere',
        expression: 'obsessed',
        text: 'Olha nos meus olhos. Você prefere o meu sorriso doce... ou quer descobrir o que acontece se me deixar com raiva de verdade?',
        choices: [
          {
            id: 'yc2_calm',
            label: 'Falar baixo: "Eu não estava fugindo, só precisava de ar."',
            nextNodeId: 'yc2_r1',
            effects: { distrust: -8, affectionIllusion: 12, obsession: 6, setExpression: 'obsessed' },
          },
          {
            id: 'yc2_push',
            label: 'Arrancar o braço e dar um passo brusco para trás.',
            nextNodeId: 'yc2_r2',
            effects: { distrust: 18, jealousy: 12, setExpression: 'cold' },
          },
          {
            id: 'yc2_stare',
            label: 'Encará-la de volta sem piscar.',
            nextNodeId: 'yc2_r3',
            effects: { obsession: 10, setExpression: 'obsessed' },
          },
        ],
      },
      yc2_r1: {
        id: 'yc2_r1',
        speaker: 'yandere',
        expression: 'obsessed',
        text: 'Então respire o mesmo ar que eu. Da próxima vez que virar as costas, eu não vou só segurar o seu ombro.',
      },
      yc2_r2: {
        id: 'yc2_r2',
        speaker: 'yandere',
        expression: 'cold',
        text: 'Você machucou meu sentimento. Na próxima vez... eu tranco a porta antes de você perceber que entrou.',
      },
      yc2_r3: {
        id: 'yc2_r3',
        speaker: 'yandere',
        expression: 'obsessed',
        text: `É exatamente isso que eu quero ver: medo misturado com a certeza de que você não consegue desviar o olhar de mim, ${p}.`,
      },
    };
  }

  return {
    start: {
      id: 'start',
      speaker: 'narrator',
      text: 'Uma mão gélida fecha-se subitamente sobre o seu ombro. O cheiro de chá doce invade o ar enquanto ela encosta o rosto perto demais da sua orelha.',
      effectsOnEnter: { addFlag: nextCatchFlag, obsession: 5, setExpression: 'obsessed' },
      nextNodeId: 'yc_2',
    },
    yc_2: {
      id: 'yc_2',
      speaker: 'yandere',
      expression: state.hidden.jealousy > 60 ? 'jealous' : 'obsessed',
      text: `Por que está andando tão rápido, ${p}? Consigo ouvir seu coração batendo daqui... você está tentando se esconder de mim?`,
      choices: [
        {
          id: 'yc_soft',
          label: 'Mentir com voz calma: "Só me assustei porque estava distraído."',
          nextNodeId: 'yc_r1',
          effects: { distrust: -6, affectionIllusion: 10, obsession: 6, setExpression: 'happy' },
        },
        {
          id: 'yc_pull',
          label: 'Se soltar rapidamente e recuar dois passos.',
          nextNodeId: 'yc_r2',
          effects: { distrust: 16, jealousy: 12, setExpression: 'cold' },
        },
        {
          id: 'yc_question',
          label: 'Perguntar por que ela está respirando tão perto.',
          nextNodeId: 'yc_r3',
          effects: { distrust: 10, obsession: 8, setExpression: 'hollow' },
        },
      ],
    },
    yc_r1: {
      id: 'yc_r1',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Que alívio... eu nunca machucaria você. Só não suma mais do meu alcance, ou eu vou ficar desesperada.',
    },
    yc_r2: {
      id: 'yc_r2',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Entendi. Você não gosta que eu toque em você... vou me lembrar disso quando trancarmos o quarto só para nós dois.',
    },
    yc_r3: {
      id: 'yc_r3',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Porque se eu tirar os olhos de você por um único segundo, parece que você vai desaparecer. Nunca me obrigue a perder você.',
    },
  };
}

export function buildLocationEventScene(
  loc: LocationId,
  state: GameState
): Record<string, DialogueNode> | null {
  const y = state.yandere.firstName;
  const p = state.protagonist.firstName;

  if (loc === 'school_gate' && state.chapter >= 2 && !state.flags.includes('ev_gate_petal')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'As cerejeiras do portão estão calmas demais. No poste de entrada há um pequeno adesivo vermelho marcando exatamente a altura dos seus olhos.',
        effectsOnEnter: { addFlag: 'ev_gate_petal', obsession: 3 },
      },
    };
  }
  if (loc === 'street' && state.chapter >= 2 && !state.flags.includes('ev_street_shadow')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: `Os fios elétricos acima da Rua Sakura zumbem baixinho. Por um segundo você jura ver a silhueta de ${y} imóvel sob uma lanterna distante — mas quando pisca, ela sumiu.`,
        effectsOnEnter: { addFlag: 'ev_street_shadow', distrust: 3 },
      },
    };
  }
  if (loc === 'player_home' && !state.flags.includes('ev_home_enter')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Seu quarto deveria parecer seguro, mas a cortina foi dobrada num ângulo diferente do que você deixou de manhã. Alguém esteve aqui.',
        effectsOnEnter: { addFlag: 'ev_home_enter', distrust: 4 },
      },
    };
  }
  if (loc === 'konbini' && !state.flags.includes('ev_konbini_enter')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'As lanternas de papel brilham sobre o vidro molhado. Dona Keiko lança um olhar rápido para fora antes de murmurar que já sabe por que você veio.',
        effectsOnEnter: { addFlag: 'ev_konbini_enter' },
      },
    };
  }
  if (loc === 'park' && state.chapter >= 2 && !state.flags.includes('ev_park_pond')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: `A superfície do lago está perfeitamente imóvel. Refletido na água escura há um único nome arranhado na beira de madeira: "${p}".`,
        effectsOnEnter: { addFlag: 'ev_park_pond', obsession: 4 },
      },
    };
  }
  if (loc === 'classroom' && state.chapter >= 2 && !state.flags.includes('ev_desk_hairpin')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'Ao puxar sua cadeira na sala 2-B, você vê um bilhete dobrado sob o tampo: "Hoje você sorriu três vezes na aula. Duas não foram para mim."',
        effectsOnEnter: { addFlag: 'ev_desk_hairpin', obsession: 4 },
      },
    };
  }
  if (loc === 'library' && state.chapter >= 3 && !state.flags.includes('ev_lib_whisper')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'A lâmpada acima da prateleira do fundo pisca duas vezes. Entre os livros, um marcador de cetim vermelho cai exatamente aos seus pés.',
        effectsOnEnter: { addFlag: 'ev_lib_whisper', distrust: 4 },
      },
    };
  }
  if (loc === 'rooftop' && state.chapter >= 3 && !state.flags.includes('ev_roof_gate')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: `A porta de ferro do telhado bate sozinha com o vento. Alguém amarrou uma fita fina idêntica à de ${y} na grade — exatamente onde você costuma parar.`,
        effectsOnEnter: { addFlag: 'ev_roof_gate', jealousy: 4 },
      },
    };
  }
  if (loc === 'yandere_home' && !state.flags.includes('ev_yh_enter')) {
    return {
      start: {
        id: 'start',
        speaker: 'narrator',
        text: 'A casa cheira a chá doce e papel velho. Fitas vermelhas atravessam o teto escuro convergindo diretamente para o mural de fotografias no fundo.',
        effectsOnEnter: { addFlag: 'ev_yh_enter', obsession: 6, distrust: 8 },
      },
    };
  }
  return null;
}

export function buildClueScene(sceneId: string, state: GameState): Record<string, DialogueNode> {
  const extra = buildExtraClueScene(sceneId, state);
  if (extra) return extra;
  const y = state.yandere.firstName;
  const p = state.protagonist.firstName;
  switch (sceneId) {
    case 'clue_locker_button':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: `Ao abrir seu armário de sapatos, um botão escuro rola para o chão. Preso ao furo há um fio longo de cabelo da cor exata do de ${y}.`,
          effectsOnEnter: {
            addItem: 'spare_button',
            addClue: 'clue_locker_button',
            addFlag: 'found_spare_button',
            escapeReadiness: 6,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'Esse armário estava trancado ontem... como ela conseguiu colocar isso aqui dentro?',
          nextNodeId: 'n3',
        },
        n3: {
          id: 'n3',
          speaker: 'narrator',
          text: 'Por um breve instante, você sente o cheiro suave de chá doce saindo do fundo da fileira de armários.',
        },
      };
    case 'clue_notebook_page':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'Escondida sob a carteira da janela há uma folha dobrada em quatro, escrita em tinta vermelha escura com simetria impecável.',
          effectsOnEnter: {
            addItem: 'notebook_page',
            addClue: 'clue_notebook_page',
            addFlag: 'found_notebook_page',
            escapeReadiness: 14,
            distrust: 8,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: '"18:14 — Konbini. 18:27 — poste. 23:42 — luz do quarto." Isso não é carinho. É vigilância.',
          nextNodeId: 'n3',
        },
        n3: {
          id: 'n3',
          speaker: 'narrator',
          text: 'No rodapé da folha há uma única frase repetida quatro vezes: "Ele ainda não percebeu que pertence a mim."',
        },
      };
    case 'clue_street_note':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'Preso com fita adesiva no poste há um papel dobrado: "Não mude o trajeto. Você sabe que fico mal quando não te vejo passar."',
          effectsOnEnter: {
            addClue: 'clue_street_note',
            addFlag: 'found_street_note',
            escapeReadiness: 8,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'A tinta ainda está fresca. Ela passou por aqui há poucos minutos.',
        },
      };
    case 'clue_thermos':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: `Sobre sua escrivaninha há uma garrafa térmica ainda morna. O bilhete diz: "Beba tudo — ${y}." O cheiro doce esconde um amargo estranho.`,
          effectsOnEnter: {
            addItem: 'thermos_tea',
            addClue: 'clue_thermos',
            addFlag: 'found_thermos',
            distrust: 10,
          },
          choices: [
            {
              id: 'th_keep',
              label: 'Guardar sem beber como prova.',
              nextNodeId: 'th_k',
              effects: { escapeReadiness: 12 },
            },
            {
              id: 'th_dump',
              label: 'Despejar na pia imediatamente.',
              nextNodeId: 'th_d',
              effects: { distrust: 6 },
            },
          ],
        },
        th_k: {
          id: 'th_k',
          speaker: 'protagonist',
          text: 'O Oficial Sato precisa ver isso. Eu definitivamente tranquei a porta hoje de manhã...',
        },
        th_d: {
          id: 'th_d',
          speaker: 'protagonist',
          text: 'Não quero nem imaginar o que ela colocou aqui. A água da pia escureceu levemente.',
        },
      };
    case 'clue_park_photo':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'Debaixo do banco você encontra uma polaroid sua voltando para casa meses atrás — tirada do meio dos arbustos. No verso: "Desde sempre."',
          effectsOnEnter: {
            addItem: 'old_photo',
            addClue: 'clue_park_photo',
            addFlag: 'found_old_photo',
            escapeReadiness: 14,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'A data no canto é de quatro meses antes... muito antes de eu notar que ela existia.',
        },
      };
    case 'clue_backpack_tracker':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'Dentro da costura do forro da sua mochila cai um pequeno disco preto ainda morno: um micro-rastreador GPS.',
          effectsOnEnter: {
            addItem: 'tracker_bug',
            addClue: 'clue_backpack_tracker',
            addFlag: 'found_tracker',
            escapeReadiness: 22,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'A luz minúscula pisca em vermelho bem devagar. É assim que ela sempre sabia cada rua em que eu parava.',
          nextNodeId: 'n3',
        },
        n3: {
          id: 'n3',
          speaker: 'protagonist',
          text: 'Vou deixá-lo desativado só na hora de embarcar no trem das 05:12.',
        },
      };
    case 'clue_library_record':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: `O documento transferido do Colégio Aoba relata "perseguição persistente e desaparecimento de um colega por nove dias" antes da transferência de ${y}.`,
          effectsOnEnter: {
            addItem: 'library_record',
            addClue: 'clue_library_record',
            addFlag: 'found_library_record',
            escapeReadiness: 18,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'O caso foi abafado pela família dela. O nome do outro aluno foi riscado... e substituído pela minha data de nascimento na margem.',
        },
      };
    case 'clue_rooftop_key':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'Atrás da caixa d’água no telhado há uma pequena chave de latão presa por uma fita vermelha.',
          effectsOnEnter: {
            addItem: 'diary_key',
            addClue: 'clue_rooftop_key',
            addFlag: 'found_diary_key',
            escapeReadiness: 10,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'Tem uma etiqueta minúscula gravada: "Gaveta do quarto". Deve abrir algo na casa dela.',
        },
      };
    case 'clue_buy_ticket':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'No terminal discreto do Konbini, você emite uma passagem só de ida das 05:12 para longe de Sakura-no-Machi.',
          effectsOnEnter: {
            addItem: 'train_ticket',
            addClue: 'clue_train_ticket',
            addFlag: 'has_train_ticket',
            escapeReadiness: 22,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'Se eu conseguir juntar as provas e o apoio de Sato ou Kenji, esta é a minha única chance de sair vivo dessa cidade.',
        },
      };
    case 'clue_shrine_wish':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: `A placa de madeira no santuário tem o nome dos dois arranhado com força: "${p} e ${y}. Quem se aproximar vai se arrepender."`,
          effectsOnEnter: {
            addClue: 'clue_shrine_wish',
            addFlag: 'found_shrine_ribbon',
            jealousy: 6,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'Os sulcos na madeira são tão fundos que parecem feitos com uma tesoura.',
        },
      };
    case 'clue_corkboard':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'O mural ocupa toda a parede escura. Fios vermelhos ligam dezenas de fotos suas até a planta exata do seu quarto — com horários em tinta escura.',
          effectsOnEnter: {
            addClue: 'clue_corkboard',
            addFlag: 'found_corkboard',
            obsession: 10,
            distrust: 10,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'Há fotos minhas dormindo, caminhando na chuva, comendo ramen... e todos os outros rostos ao meu redor foram riscados com caneta preta.',
        },
      };
    case 'clue_usb_drive':
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: state.flags.includes('found_diary_key')
            ? 'A chave do telhado abre a gaveta sem ruído. Lá dentro há um pendrive preto repleto de gravações feitas fora da sua janela.'
            : 'Você força a fresta da gaveta e recupera um pendrive preto sem rótulo.',
          effectsOnEnter: {
            addItem: 'usb_drive',
            addClue: 'clue_usb_drive',
            addFlag: 'found_usb',
            escapeReadiness: 20,
            distrust: 12,
          },
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: 'Além dos áudios, há duas reservas de hotel em outra província — com a minha assinatura falsificada.',
        },
      };
    case 'rest_advance':
    default:
      return {
        start: {
          id: 'start',
          speaker: 'narrator',
          text: 'As sombras avançam devagar sobre as cortinas do seu quarto.',
          choices: [
            { id: 'rest_time', label: 'Avançar o período do dia.', advanceTime: true, nextNodeId: 'rest_done' },
            ...(state.chapter < 7
              ? [{ id: 'rest_chap', label: `Avançar para o Capítulo ${state.chapter + 1}.`, advanceChapter: true }]
              : []),
            { id: 'rest_cancel', label: 'Continuar explorando agora.' },
          ],
        },
        rest_done: {
          id: 'rest_done',
          speaker: 'protagonist',
          text: 'O relógio corre, mas a sensação de estar sendo observado não vai embora.',
        },
      };
  }
}

export function buildNpcScene(npcId: NpcId, state: GameState): Record<string, DialogueNode> {
  const y = state.yandere.firstName;
  const p = state.protagonist.firstName;
  const trust = state.npcTrust[npcId];
  const ch6Flag = state.chapter >= 6 ? { addFlag: 'ch6_briefed' } : {};
  const fearLine = getNpcFearReaction(npcId, state);

  if (fearLine && state.chapter >= 4 && state.chapter < 6 && !state.flags.includes(`npc_fear_${npcId}_${state.chapter}`)) {
    return {
      start: {
        id: 'start',
        speaker: npcId,
        effectsOnEnter: { addFlag: `npc_fear_${npcId}_${state.chapter}` },
        text: fearLine,
        choices: [
          {
            id: 'fear_ack',
            label: 'Agradecer pelo aviso em voz baixa.',
            nextNodeId: 'fear_end',
            effects: { npcTrust: { [npcId]: 8 }, escapeReadiness: 6, isolationScore: -4 },
          },
          {
            id: 'fear_deny',
            label: 'Dizer que deve ser só impressão.',
            nextNodeId: 'fear_end2',
            effects: { npcTrust: { [npcId]: -4 }, isolationScore: 5 },
          },
        ],
      },
      fear_end: {
        id: 'fear_end',
        speaker: npcId,
        text: 'Toma cuidado mesmo. Ela não parece mais a mesma pessoa de antes.',
      },
      fear_end2: {
        id: 'fear_end2',
        speaker: npcId,
        text: 'Espero estar errado... mas mantém os olhos abertos.',
      },
    };
  }

  if (npcId === 'kenji') {
    if (state.chapter >= 6) {
      return {
        start: {
          id: 'start',
          speaker: 'kenji',
          effectsOnEnter: ch6Flag,
          text: `Cara, ela passou aqui debaixo da chuva perguntando se eu te vi. Os olhos dela estavam completamente vazios... você precisa sair dessa cidade esta noite.`,
          nextNodeId: 'k6_2',
        },
        k6_2: {
          id: 'k6_2',
          speaker: 'kenji',
          text:
            trust >= 55
              ? 'Eu levo minha bicicleta até a esquina da estação antes das 05:12. Se você aparecer com a passagem e o Oficial Sato, eu travo o caminho dela por um minuto inteiro.'
              : 'Mesmo com medo, não vou fingir que não vi nada. Se precisar fugir, não olhe para trás.',
          choices: [
            {
              id: 'k6_ok',
              label: 'Agradecer e combinar o sinal às 05:00.',
              nextNodeId: 'k6_r1',
              effects: { npcTrust: { kenji: 15 }, escapeReadiness: 14, isolationScore: -10 },
            },
            {
              id: 'k6_solo',
              label: 'Dizer para ele ficar em casa e se proteger.',
              nextNodeId: 'k6_r2',
              effects: { npcTrust: { kenji: -6 }, isolationScore: 8 },
            },
          ],
        },
        k6_r1: {
          id: 'k6_r1',
          speaker: 'kenji',
          text: `Boa sorte, ${p}. Não deixa ela levar você.`,
        },
        k6_r2: {
          id: 'k6_r2',
          speaker: 'kenji',
          text: 'Certo... mas meu celular fica ligado até o sol nascer.',
        },
      };
    }

    return {
      start: {
        id: 'start',
        speaker: 'kenji',
        text:
          state.chapter <= 2
            ? `Ei, reparei numa coisa bizarra. Toda vez que a gente conversa no pátio, a ${y} para no fim do corredor e fica olhando sem piscar.`
            : trust >= 55
            ? `Cara, ontem às onze da noite vi alguém parado debaixo do poste da sua casa. Era ela. Ficou lá em silêncio por quase uma hora.`
            : `Você sumiu, cara. Ela disse na aula que você pediu para todo mundo te deixar em paz.`,
        nextNodeId: 'k_mid',
      },
      k_mid: {
        id: 'k_mid',
        speaker: 'kenji',
        text:
          state.chapter <= 2
            ? 'Sei que ela parece super doce com os professores, mas quando alguém te chama, o sorriso dela desaparece por meio segundo.'
            : 'Se for fugir no trem das 05:12, me manda sinal antes.',
        choices: [
          {
            id: 'k_trust',
            label: 'Contar tudo e pedir que ele fique alerta.',
            nextNodeId: 'k_r1',
            effects: { npcTrust: { kenji: 20 }, jealousy: 12, escapeReadiness: 10, isolationScore: -10 },
          },
          {
            id: 'k_push',
            label: 'Me afastar para não colocá-lo em risco.',
            nextNodeId: 'k_r2',
            effects: { npcTrust: { kenji: -16 }, isolationScore: 14, obsession: 6 },
          },
        ],
      },
      k_r1: {
        id: 'k_r1',
        speaker: 'kenji',
        text: 'Fechado. Junte as provas, fale com o Oficial Sato e pegue a passagem no Konbini.',
      },
      k_r2: {
        id: 'k_r2',
        speaker: 'kenji',
        text: 'Certo... se precisar de alguém antes de amanhecer, não hesite.',
      },
    };
  }

  if (npcId === 'mei') {
    return {
      start: {
        id: 'start',
        speaker: 'mei',
        text:
          state.chapter >= 4
            ? `Fale bem baixo. O arquivo antigo do Colégio Aoba prova que a ${y} já perseguiu outro aluno antes de vir para cá.`
            : 'Aqui na biblioteca quase ninguém entra à tarde... mas reparei que ela sempre devolve livros sobre rotina humana e leitura de expressões.',
        nextNodeId: 'm_mid',
      },
      m_mid: {
        id: 'm_mid',
        speaker: 'mei',
        text:
          state.chapter >= 4
            ? 'As páginas sobre o desaparecimento foram arrancadas, menos uma ficha na estante da direita. Leve antes que alguém perceba.'
            : 'Ontem ela pediu o mapa completo da planta do seu prédio escolar. Achei estranho demais para ignorar.',
        choices: [
          {
            id: 'm_ask',
            label: 'Pedir ajuda para reunir todas as informações.',
            nextNodeId: 'm_r1',
            effects: { npcTrust: { mei: 20 }, escapeReadiness: 10, isolationScore: -8 },
          },
          {
            id: 'm_leave',
            label: 'Agradecer rapidamente e sair sem fazer barulho.',
            nextNodeId: 'm_r2',
            effects: { npcTrust: { mei: -8 }, isolationScore: 8 },
          },
        ],
      },
      m_r1: {
        id: 'm_r1',
        speaker: 'mei',
        text: 'Fique perto da luz e nunca suba ao telhado sozinho depois do crepúsculo.',
      },
      m_r2: {
        id: 'm_r2',
        speaker: 'mei',
        text: 'Por favor, não fique sozinho na escola depois que escurecer.',
      },
    };
  }

  if (npcId === 'takahashi') {
    return {
      start: {
        id: 'start',
        speaker: 'takahashi',
        text:
          state.chapter >= 4
            ? 'Você está ainda mais pálido que no início da semana. Aquela aluna pediu novamente para sentar ao seu lado em todas as aulas.'
            : 'Você está pálido desde o começo da semana. Parece que não tem dormido direito.',
        choices: [
          {
            id: 't_pass',
            label: 'Pedir uma autorização de saída discreta.',
            nextNodeId: 't_r1',
            effects: { npcTrust: { takahashi: 16 }, addItem: 'school_pass', escapeReadiness: 10 },
          },
          {
            id: 't_silent',
            label: 'Dizer que é apenas cansaço da prova.',
            nextNodeId: 't_r2',
            effects: { npcTrust: { takahashi: -8 }, isolationScore: 6 },
          },
        ],
      },
      t_r1: {
        id: 't_r1',
        speaker: 'takahashi',
        text: 'Aqui está. Se perceber alguém seguindo você fora da escola, vá direto ao Oficial Sato.',
      },
      t_r2: {
        id: 't_r2',
        speaker: 'takahashi',
        text: 'Certo. Mas não guarde problemas desse tipo só para você.',
      },
    };
  }

  if (npcId === 'keiko') {
    return {
      start: {
        id: 'start',
        speaker: 'keiko',
        text: 'Querido, aquela garota educada esteve aqui outra vez perguntando o que você comprou e para que lado você saiu.',
        nextNodeId: 'ke_mid',
      },
      ke_mid: {
        id: 'ke_mid',
        speaker: 'keiko',
        text:
          state.chapter >= 4
            ? 'Ela olhou diretamente para o guichê de passagens por cinco minutos inteiros sem dizer uma palavra. Se for comprar o bilhete, guarde bem fundo.'
            : 'Na câmera de segurança eu vi ela contando quantas vezes você entrou aqui este mês.',
        choices: [
          {
            id: 'ke_ask',
            label: 'Perguntar que horas ela costuma passar por aqui.',
            nextNodeId: 'ke_r1',
            effects: { npcTrust: { keiko: 16 }, escapeReadiness: 6 },
          },
          {
            id: 'ke_buy',
            label: 'Agradecer pelo aviso discreto.',
            nextNodeId: 'ke_r2',
            effects: { npcTrust: { keiko: 8 } },
          },
        ],
      },
      ke_r1: {
        id: 'ke_r1',
        speaker: 'keiko',
        text: 'Exatamente dez minutos depois que você sai da escola. Sempre no mesmo ponto da calçada.',
      },
      ke_r2: {
        id: 'ke_r2',
        speaker: 'keiko',
        text: 'Pode ficar aqui perto das câmeras sempre que precisar.',
      },
    };
  }

  const evCount = state.inventory.filter((id) =>
    ['notebook_page', 'old_photo', 'library_record', 'usb_drive', 'tracker_bug'].includes(id)
  ).length;
  return {
    start: {
      id: 'start',
      speaker: 'sato',
      effectsOnEnter: ch6Flag,
      text:
        evCount >= 2
          ? 'Essas provas mudam tudo. Com o rastreador fora da mochila e sua passagem das 05:12, eu escolto você até o trem.'
          : 'Boa noite. Se tiver provas concretas de perseguição em Sakura-no-Machi, traga até mim imediatamente.',
      nextNodeId: 's_mid',
    },
    s_mid: {
      id: 's_mid',
      speaker: 'sato',
      text:
        state.chapter >= 6
          ? 'A chuva desta noite favorece uma saída silenciosa. Assim que você decidir agir, não recue.'
          : 'Já recebi um telefonema antigo do Colégio Aoba sobre uma ocorrência parecida. Não subestime essa garota.',
      choices: [
        {
          id: 's_report',
          label: 'Entregar o relato e pedir o gravador de bolso.',
          nextNodeId: 's_r1',
          effects: { npcTrust: { sato: 22 }, addItem: 'voice_recorder', escapeReadiness: 18, isolationScore: -12 },
        },
        {
          id: 's_back',
          label: 'Recuar e dizer que foi engano.',
          nextNodeId: 's_r2',
          effects: { npcTrust: { sato: -14 }, isolationScore: 10 },
        },
      ],
    },
    s_r1: {
      id: 's_r1',
      speaker: 'sato',
      text:
        evCount >= 2
          ? 'Leve este gravador. No Capítulo 7, execute o plano de fuga pela estação.'
          : 'Junte pelo menos três provas concretas e volte antes da noite final.',
    },
    s_r2: {
      id: 's_r2',
      speaker: 'sato',
      text: 'Meu rádio fica aberto a noite inteira.',
    },
  };
}

export function buildYandereInteractionScene(state: GameState): Record<string, DialogueNode> {
  const p = state.protagonist.firstName;
  const h = state.hidden;
  const expr =
    h.jealousy > 66
      ? 'jealous'
      : h.distrust > 58
      ? 'cold'
      : h.obsession > 66
      ? 'obsessed'
      : 'cute';

  const opener =
    state.chapter >= 7
      ? `Acabou a brincadeira de esconde-esconde, ${p}. Você está bem diante de mim agora. Não sobrou mais ninguém.`
      : h.jealousy > 66
      ? `${p}, você sorriu para outra pessoa hoje. Não gostei. Por que divide algo que deveria ser só meu?`
      : h.distrust > 58
      ? `Você está escondendo alguma coisa no bolso. Dá para sentir o cheiro do medo quando você mente para mim, ${p}.`
      : h.obsession > 66
      ? 'Gosto tanto quando você vem falar comigo por vontade própria... faz meu peito doer de felicidade.'
      : `Estava esperando você olhar para mim, ${p}. O dia fica vazio quando eu não estou olhando para você.`;

  return {
    start: {
      id: 'start',
      speaker: 'yandere',
      expression: expr,
      text: state.chapter >= 7 || obsessionStage(h.obsession) === 0 ? opener : `${opener} ${rememberedLine(state)}`,
      choices: [
        { id: 'yi_interact', label: 'Interagir com ela.', nextNodeId: 'ob_hub' },
        {
          id: 'yi_calm',
          label: 'Acalmá-la com palavras doces e próximas.',
          nextNodeId: 'yi_r1',
          effects: { distrust: -8, jealousy: -6, affectionIllusion: 14, obsession: 7, setExpression: 'obsessed' },
        },
        {
          id: 'yi_dist',
          label: 'Inventar uma desculpa fria e tentar se afastar.',
          nextNodeId: 'yi_r2',
          effects: { distrust: 14, jealousy: 9, setExpression: 'cold' },
        },
        {
          id: 'yi_observe',
          label: 'Olhar bem fundo nos olhos dela em silêncio.',
          nextNodeId: 'yi_r3',
          effects: { obsession: 10, distrust: 4, setExpression: 'hollow' },
        },
        ...(state.flags.includes('found_tracker')
          ? [
              {
                id: 'yi_tracker',
                label: 'Mostrar o micro-rastreador encontrado na mochila.',
                nextNodeId: 'yi_tracker_r',
                effects: { obsession: 11, distrust: 16, setExpression: 'hollow' as const },
              },
            ]
          : []),
        ...(state.flags.includes('found_library_record')
          ? [
              {
                id: 'yi_aoba',
                label: 'Perguntar o que houve no Colégio Aoba.',
                nextNodeId: 'yi_aoba_r',
                effects: { obsession: 10, jealousy: 12, distrust: 18, setExpression: 'obsessed' as const },
              },
            ]
          : []),
        ...(state.chapter >= 7
          ? [{ id: 'yi_end', label: 'Encarar a decisão final agora.', nextNodeId: 'yi_final' }]
          : []),
        { id: 'yi_more', label: 'Outros assuntos...', nextNodeId: 'yi_more_menu' },
      ],
    },
    yi_more_menu: {
      id: 'yi_more_menu',
      speaker: 'yandere',
      expression: expr,
      text: 'Sobre o que você quer falar?',
      choices: [
        {
          id: 'yi_deep_loc',
          label: 'Conversar mais fundo sobre este lugar e vocês dois.',
          nextNodeId: 'deep_start',
          effects: { obsession: 4, setExpression: state.hidden.obsession >= 65 ? 'obsessed' : 'curious' },
        },
        {
          id: 'yi_obs_probe',
          label: 'Sondar o que realmente se passa na cabeça dela agora.',
          nextNodeId: 'obs_mono_start',
          effects: { obsession: 5, distrust: 4, setExpression: state.hidden.obsession >= 60 ? 'obsessed' : 'cold' },
        },
        {
          id: 'yi_hub_more',
          label: 'Mais opções: presente, encontro, provas, perguntas, Verdade/Consequência...',
          nextNodeId: 'hub_start',
          effects: { obsession: 3, setExpression: state.hidden.obsession >= 70 ? 'obsessed' : 'curious' },
        },
      ],
    },
    ...buildObsessionNodes(state),
    ...buildYandereActionHubNodes(state),
    ...(() => {
      const ext = buildExpandedYandereScene(state);
      return {
        deep_start: { ...ext.start, id: 'deep_start' },
        deep_2: ext.deep_2,
        deep_ra: ext.deep_ra,
        deep_rb: ext.deep_rb,
        deep_rel: ext.deep_rel,
        deep_end: ext.deep_end,
      };
    })(),
    ...(() => {
      const mono = buildObsessionMonologueScene(state);
      const out: Record<string, DialogueNode> = {};
      Object.entries(mono).forEach(([k, v]) => {
        const nk = k === 'start' ? 'obs_mono_start' : `obs_${k}`;
        out[nk] = {
          ...v,
          id: nk,
          nextNodeId: v.nextNodeId ? (v.nextNodeId === 'start' ? 'obs_mono_start' : `obs_${v.nextNodeId}`) : undefined,
          choices: v.choices?.map((c) => ({
            ...c,
            nextNodeId: c.nextNodeId ? (c.nextNodeId === 'start' ? 'obs_mono_start' : `obs_${c.nextNodeId}`) : undefined,
          })),
        };
      });
      return out;
    })(),
    yi_r1: {
      id: 'yi_r1',
      speaker: 'yandere',
      expression: 'obsessed',
      text: 'Meu coração bate tão rápido que chega a doer... prometa em voz alta que nunca vai me deixar sozinha.',
      nextNodeId: 'yi_r1b',
    },
    yi_r1b: {
      id: 'yi_r1b',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Se você quebrar essa promessa, ${p}, eu não respondo pelo que vou fazer para trazer você de volta.`,
    },
    yi_r2: {
      id: 'yi_r2',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Certo... pode andar na frente. Eu conto até três e vou atrás. Não importa para onde vá, eu encontro você.',
    },
    yi_r3: {
      id: 'yi_r3',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `Não desvie o olhar ainda, ${p}. Está vendo como as minhas pupilas tremem quando você me encara? Eu poderia ficar presa neste segundo com você para sempre.`,
    },
    yi_tracker_r: {
      id: 'yi_tracker_r',
      speaker: 'yandere',
      expression: 'hollow',
      text: 'Ah... você achou. Que pena, eu paguei caro por ele. Mas não faz mal: eu não preciso de GPS para saber quando você está respirando perto da janela.',
    },
    yi_aoba_r: {
      id: 'yi_aoba_r',
      speaker: 'yandere',
      expression: 'obsessed',
      text: `...Colégio Aoba? Você anda bisbilhotando o meu passado. Aquele garoto me olhava com medo no começo também... mas depois de nove dias trancado comigo, ele parou de gritar.`,
      nextNodeId: 'yi_aoba_r2',
    },
    yi_aoba_r2: {
      id: 'yi_aoba_r2',
      speaker: 'yandere',
      expression: 'cold',
      text: 'Só que com você é diferente. Eu nunca vou deixar você ir embora.',
    },
    ...(state.chapter >= 7
      ? {
          yi_final: {
            id: 'yi_final',
            speaker: 'narrator',
            text: 'A noite chegou ao fim. Escolha o desfecho.',
            choices: [
              { id: 'yif_escape', label: 'Executar a fuga para a estação.', triggerEnding: evaluateEnding(state, 'escape') },
              { id: 'yif_truth', label: 'Ouvir toda a verdade.', triggerEnding: evaluateEnding(state, 'truth') },
              { id: 'yif_confront', label: 'Confrontá-la diretamente.', triggerEnding: evaluateEnding(state, 'confront') },
              { id: 'yif_submit', label: 'Prometer ficar com ela.', triggerEnding: evaluateEnding(state, 'submit') },
            ],
          },
        }
      : {}),
  };
}

export function createInitialMessages(state: GameState): PhoneMessage[] {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const rel = getRelationship(state.relationship);

  return [
    {
      id: 'msg_init_yandere',
      senderId: 'yandere',
      senderName: y,
      text: rel.firstMessage(p, y),
      timestamp: '07:38',
      read: false,
      threadId: 'yandere',
      replyOptions: [
        {
          id: 'rep_sweet',
          label: 'Responder com gentileza',
          playerReply: 'Obrigado por lembrar. A gente se vê na escola.',
          followUp: 'Estarei esperando. Não fale com ninguém antes de mim, tá?',
          followUpExpression: 'happy',
          effects: { obsession: 6, affectionIllusion: 10 },
        },
        {
          id: 'rep_cold',
          label: 'Perguntar como ela sabe',
          playerReply: 'Como você sabia exatamente a hora que apaguei a luz?',
          followUp: 'Eu apenas senti. Que bobeira desconfiar de mim...',
          followUpExpression: 'cold',
          effects: { distrust: 12, jealousy: 6 },
        },
      ],
    },
    {
      id: 'msg_init_kenji',
      senderId: 'kenji',
      senderName: 'Kenji Watanabe',
      text: `Ei ${p}, tá vindo pra Hoshikawa? Quero te contar algo estranho antes do sinal.`,
      timestamp: '07:41',
      read: false,
      threadId: 'kenji',
      replyOptions: [
        {
          id: 'rep_k_yes',
          label: 'Confirmar encontro',
          playerReply: 'Estou indo agora.',
          followUp: 'Beleza! Te espero lá.',
          effects: { npcTrust: { kenji: 8 }, jealousy: 6 },
        },
        {
          id: 'rep_k_no',
          label: 'Desmarcar',
          playerReply: 'Hoje vou direto para a sala.',
          followUp: 'Tá certo... cuidado.',
          effects: { npcTrust: { kenji: -8 }, isolationScore: 8 },
        },
      ],
    },
  ];
}

export function createInitialPhotos(): PhonePhoto[] {
  return [
    {
      id: 'ph_street',
      title: 'Rua Sakura',
      caption: 'Foto tirada ontem à tarde antes de voltar para casa.',
      timestamp: 'Ontem · 17:42',
      image: img_title_sakura_street,
      suspicious: false,
    },
  ];
}

export function createChapterPhoto(chapter: number): PhonePhoto | null {
  if (chapter === 3) {
    return {
      id: 'ph_suspicious_rooftop',
      title: 'IMG_0414_OCULTA.jpg',
      caption: 'Você não tirou esta foto. Alguém enviou para sua galeria às 02:19.',
      timestamp: 'Hoje · 02:19',
      image: img_location_rooftop_dusk,
      suspicious: true,
    };
  }
  if (chapter === 5) {
    return {
      id: 'ph_suspicious_room',
      title: 'Quarto_2342.jpg',
      caption: 'Um quarto escuro com dezenas de fotos suas ligadas por fios vermelhos.',
      timestamp: 'Hoje · 23:42',
      image: img_ending_obsessed_closeup,
      suspicious: true,
    };
  }
  return null;
}

export function createChapterMessage(chapter: number, state: GameState): PhoneMessage | null {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  const byChapter: Record<number, PhoneMessage> = {
    2: {
      id: `msg_ch2_${chapter}`,
      senderId: 'yandere',
      senderName: y,
      text: 'Você deixou a janela aberta dois dedos ontem à noite. Só avisei para você não passar frio.',
      timestamp: '10:22',
      read: false,
      threadId: 'yandere',
      replyOptions: [
        {
          id: 'ch2_m1',
          label: 'Agradecer sem questionar',
          playerReply: 'Valeu pelo aviso.',
          followUp: 'Adoro quando você me obedece assim.',
          followUpExpression: 'obsessed',
          effects: { affectionIllusion: 10, obsession: 8 },
        },
        {
          id: 'ch2_m2',
          label: 'Pedir para parar de vigiar',
          playerReply: 'Para de olhar para o meu quarto.',
          followUp: 'Eu não vou parar. Eu preciso ter certeza de que você é só meu.',
          followUpExpression: 'hollow',
          effects: { distrust: 14, jealousy: 10 },
        },
      ],
    },
    3: {
      id: `msg_ch3_${chapter}`,
      senderId: 'yandere',
      senderName: y,
      text: 'Vire para trás quando sair da sala. Só quero te ver sorrir.',
      timestamp: '12:48',
      read: false,
      threadId: 'yandere',
      replyOptions: [
        {
          id: 'ch3_m1',
          label: 'Responder educadamente',
          playerReply: 'Estou indo para a biblioteca agora.',
          followUp: 'Eu sei. O corredor é tão silencioso a essa hora.',
          followUpExpression: 'curious',
          effects: { obsession: 6 },
        },
        {
          id: 'ch3_m2',
          label: 'Ignorar com firmeza',
          playerReply: 'Preciso ficar sozinho hoje.',
          followUp: 'Ninguém fica sozinho quando eu estou por perto.',
          followUpExpression: 'cold',
          effects: { distrust: 10, jealousy: 8 },
        },
      ],
    },
    4: {
      id: `msg_ch4_${chapter}`,
      senderId: 'mei',
      senderName: 'Mei Fujii',
      text: 'Não responda em voz alta. Achei o arquivo do Colégio Aoba na prateleira leste.',
      timestamp: '15:18',
      read: false,
      threadId: 'mei',
    },
    5: {
      id: `msg_ch5_${chapter}`,
      senderId: 'yandere',
      senderName: y,
      text: `Não vá embora de Sakura-no-Machi, ${p}. Você não faz ideia do que eu faria se você sumisse.`,
      timestamp: '18:04',
      read: false,
      threadId: 'yandere',
      replyOptions: [
        {
          id: 'ch5_m1',
          label: 'Dizer que não vai fugir',
          playerReply: 'Eu ainda estou aqui.',
          followUp: 'Bom menino. Venha ver o quarto que preparei para nós.',
          followUpExpression: 'obsessed',
          effects: { affectionIllusion: 12, obsession: 8 },
        },
        {
          id: 'ch5_m2',
          label: 'Confrontá-la sobre as mensagens',
          playerReply: 'Isso já passou dos limites.',
          followUp: 'Limites? O amor de verdade não tem porta de saída.',
          followUpExpression: 'hollow',
          effects: { distrust: 16, jealousy: 12 },
        },
      ],
    },
    6: {
      id: `msg_ch6_${chapter}`,
      senderId: 'sato',
      senderName: 'Oficial Sato',
      text: 'Se já tem as provas, o rastreador e o bilhete, encontro você antes do amanhecer.',
      timestamp: '21:11',
      read: false,
      threadId: 'sato',
    },
    7: {
      id: `msg_ch7_${chapter}`,
      senderId: 'yandere',
      senderName: y,
      text: 'Estou te vendo agora. Não sobrou mais ninguém além de nós dois.',
      timestamp: '22:00',
      read: false,
      threadId: 'yandere',
      replyOptions: [
        {
          id: 'ch7_m1',
          label: 'Responder com medo',
          playerReply: 'Onde você está?',
          followUp: 'Olha por cima do ombro.',
          followUpExpression: 'obsessed',
          effects: { obsession: 10 },
        },
      ],
    },
  };
  return byChapter[chapter] ?? null;
}

export function createChapterCall(chapter: number, state: GameState): PhoneCall | null {
  const p = state.protagonist.firstName;
  const y = state.yandere.firstName;
  if (chapter === 3) {
    return {
      id: 'call_ch3',
      callerId: 'yandere',
      callerName: y,
      title: 'Número oculto · Chamando',
      answered: false,
      transcript: [
        { speaker: y, line: `...${p}?` },
        { speaker: p, line: 'Quem está falando? Por que escondeu o número?' },
        { speaker: y, line: 'Só queria ouvir você respirar. Sua luz está acesa ainda.' },
        { speaker: y, line: 'Durma bem. Eu estou mais perto do que você imagina.' },
      ],
      effectsOnAnswer: { obsession: 7, distrust: 4 },
      effectsOnIgnore: { distrust: 14, addFlag: 'ignored_warning_call' },
    };
  }
  if (chapter === 5) {
    return {
      id: 'call_ch5',
      callerId: 'yandere',
      callerName: y,
      title: 'Chamada insistente · 21:44',
      answered: false,
      transcript: [
        { speaker: y, line: `Você mexeu no forro da mochila, não foi, ${p}?` },
        { speaker: p, line: 'Como você sabe disso?' },
        { speaker: y, line: 'Não fique bravo. Eu só preciso saber onde você está para não enlouquecer.' },
        { speaker: y, line: 'A porta da minha casa está aberta. Não me obrigue a ir buscar você.' },
      ],
      effectsOnAnswer: { obsession: 10, jealousy: 8 },
      effectsOnIgnore: { distrust: 18, addFlag: 'ignored_warning_call' },
    };
  }
  return null;
}

export interface EndingGuideCheck {
  label: string;
  ok: boolean;
}

export interface EndingGuideItem {
  id: EndingId;
  finalChoiceLabel: string;
  strategyTip: string;
  checks: EndingGuideCheck[];
  percent: number;
}

export function buildEndingGuideData(state: GameState): EndingGuideItem[] {
  const { hidden, npcTrust, inventory, flags } = state;
  const evCount = inventory.filter((id) =>
    ['notebook_page', 'old_photo', 'library_record', 'usb_drive', 'tracker_bug'].includes(id)
  ).length;
  const avgTrust =
    (npcTrust.kenji + npcTrust.mei + npcTrust.takahashi + npcTrust.keiko + npcTrust.sato) / 5;
  const hasAlly = npcTrust.sato >= 60 || npcTrust.kenji >= 65;

  const make = (
    id: EndingId,
    finalChoiceLabel: string,
    strategyTip: string,
    checks: EndingGuideCheck[]
  ): EndingGuideItem => {
    const okCount = checks.filter((c) => c.ok).length;
    return {
      id,
      finalChoiceLabel,
      strategyTip,
      checks,
      percent: Math.round((okCount / Math.max(1, checks.length)) * 100),
    };
  };

  return [
    make(
      'liberdade',
      'No Cap. 7, escolha: Executar o plano de fuga (05:12)',
      'Junte provas sem irritar demais ela, desative o rastreador em casa, compre o bilhete no Konbini e conquiste Sato ou Kenji.',
      [
        { label: `Provas concretas (${evCount}/3)`, ok: evCount >= 3 },
        { label: 'Passagem das 05:12 (Konbini)', ok: flags.includes('has_train_ticket') },
        { label: 'Rastreador encontrado (Sua Casa)', ok: flags.includes('found_tracker') },
        { label: 'Aliado forte (Sato ≥60 ou Kenji ≥65)', ok: hasAlly },
        { label: 'Desconfiança sob controle (<85)', ok: hidden.distrust < 85 },
      ]
    ),
    make(
      'verdadeiro',
      'No Cap. 7, escolha: Exigir toda a verdade (ou Confrontá-la)',
      'Investigue tudo sobre o passado dela na biblioteca e na Casa Dela para destravar a revelação completa.',
      [
        { label: 'Arquivo do Colégio Aoba (Biblioteca)', ok: flags.includes('found_library_record') },
        { label: 'Mural de fotografias (Casa Dela)', ok: flags.includes('found_corkboard') },
        { label: 'Pendrive da gaveta (Casa Dela)', ok: flags.includes('found_usb') },
      ]
    ),
    make(
      'obsessao',
      'No Cap. 7, escolha: Prometer ficar (ou erre na 3ª emboscada)',
      'Deixe a obsessão crescer, não prepare fuga completa e seja capturado nas perseguições ou aceite ficar com ela.',
      [
        { label: `Obsessão alta (${Math.round(hidden.obsession)}/65+)`, ok: hidden.obsession >= 65 },
        { label: 'Não cumpriu rota de fuga', ok: !flags.includes('has_train_ticket') || !hasAlly },
      ]
    ),
    make(
      'voce_tambem_ama',
      'No Cap. 7, escolha: Segurar a mão dela e prometer ficar',
      'Responda sempre com carinho, acalme-a nas conversas e responda gentilmente às mensagens para alimentar a ilusão.',
      [
        { label: `Ilusão de afeto (${Math.round(hidden.affectionIllusion)}/55+)`, ok: hidden.affectionIllusion >= 55 },
        { label: `Obsessão elevada (${Math.round(hidden.obsession)}/55+)`, ok: hidden.obsession >= 55 },
      ]
    ),
    make(
      'ate_a_morte',
      'No Cap. 7, escolha: qualquer opção exceto Prometer ficar',
      'Provoque o ciúme falando sempre do Kenji, recusando convites e mencionando outras pessoas.',
      [
        { label: `Ciúmes no extremo (${Math.round(hidden.jealousy)}/76+)`, ok: hidden.jealousy >= 76 },
      ]
    ),
    make(
      'segredo',
      'No Cap. 7, escolha: Confrontá-la com o que encontrou',
      'Descubra o arquivo da biblioteca ou a polaroid do parque, mas não pegue todas as peças da Casa Dela.',
      [
        {
          label: 'Arquivo Aoba ou Polaroid do parque',
          ok: flags.includes('found_library_record') || flags.includes('found_old_photo'),
        },
        {
          label: 'Falta alguma prova da Casa Dela',
          ok: !(flags.includes('found_corkboard') && flags.includes('found_usb')),
        },
      ]
    ),
    make(
      'desaparecido',
      'No Cap. 7, escolha: Confrontar ou Ouvir a verdade',
      'Ignore ligações de aviso nos Capítulos 3 e 5 ou eleve bastante a desconfiança dela.',
      [
        {
          label: 'Desconfiança alta (≥72) ou ignorou ligação',
          ok: hidden.distrust >= 72 || flags.includes('ignored_warning_call'),
        },
      ]
    ),
    make(
      'meu_mundo',
      'No Cap. 7, escolha: Ficar ou Confrontar sem aliados',
      'Afaste-se do Kenji, Mei, Takahashi, Keiko e Sato nas conversas e mensagens até ficar isolado.',
      [
        {
          label: `Confiança média baixa (${Math.round(avgTrust)}/<38) ou isolamento alto`,
          ok: avgTrust < 38 || hidden.isolationScore >= 38,
        },
      ]
    ),
    make(
      'nunca_longe',
      'No Cap. 7, escolha: Executar o plano de fuga incompleto',
      'Tente fugir no trem sem o rastreador, sem a passagem, sem provas suficientes ou sem aliado.',
      [
        {
          label: 'Fuga ainda incompleta',
          ok: !(evCount >= 3 && flags.includes('has_train_ticket') && flags.includes('found_tracker') && hasAlly),
        },
      ]
    ),
  ];
}

