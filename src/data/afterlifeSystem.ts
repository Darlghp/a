import type {
  DialogueNode,
  EndingId,
  LocationId,
  NpcId,
  TimePeriod,
  YandereExpression,
} from '../types/game';

export type AfterlifeCategory = 'romantic' | 'prison' | 'freedom';

export interface PrisonScheduleSlot {
  hour: string;
  label: string;
  period: TimePeriod;
  defaultLocation: LocationId;
  activityHint: string;
}

export interface SilentResistanceState {
  distanceAwaySec: number;
  offScheduleVisits: number;
  clueChecks: number;
  exitAttempts: number;
  backTurns: number;
  lastEventReaction?: string;
}

export interface AfterlifeEventLog {
  id: string;
  day: number;
  hour: string;
  title: string;
  detail: string;
  kind: 'routine' | 'special' | 'npc' | 'clue' | 'warning';
}

export interface SpecialEventDef {
  id: string;
  badge: string;
  title: string;
  isRain?: boolean;
  minDay?: number;
  categories: AfterlifeCategory[];
  buildText: (p: string, y: string, endingId: EndingId, highResistance: boolean) => {
    lines: { speaker: 'narrator' | 'yandere' | 'protagonist'; text: string; expr?: YandereExpression }[];
  };
}

export const AFTERLIFE_CATEGORY_BY_ENDING: Record<EndingId, AfterlifeCategory> = {
  // A) Finais Românticos / Obsessivos (interativo, com escolhas e atividades de casal)
  voce_tambem_ama: 'romantic',
  meu_mundo: 'romantic',
  segredo: 'romantic',
  // B) PRISÃO DE AMOR (rotina obrigatória sem escolhas)
  ate_a_morte: 'prison',
  obsessao: 'prison',
  desaparecido: 'prison',
  nunca_longe: 'prison',
  verdadeiro: 'prison',
  // C) Final da Liberdade
  liberdade: 'freedom',
};

export const CATEGORY_LABELS: Record<AfterlifeCategory, { badge: string; title: string; subtitle: string }> = {
  romantic: {
    badge: 'Vida a Dois',
    title: 'Relacionamento Obsessivo',
    subtitle: 'Interações românticas, rotina de casal e escolhas',
  },
  prison: {
    badge: 'PRISÃO DE AMOR',
    title: 'Rotina Sob o Controle Dela',
    subtitle: 'Sem escolhas · Eventos conduzidos por ela',
  },
  freedom: {
    badge: 'Liberdade',
    title: 'Recomeço em Sakura-no-Machi',
    subtitle: 'Exploração livre, NPCs e ecos do passado',
  },
};

export const PRISON_SCHEDULE: PrisonScheduleSlot[] = [
  { hour: '07:00', label: 'Acordar', period: 'morning', defaultLocation: 'yandere_home', activityHint: 'Ela já está olhando para você antes do despertador.' },
  { hour: '08:00', label: 'Café da manhã', period: 'morning', defaultLocation: 'yandere_home', activityHint: 'A mesa posta exatamente como ela planejou.' },
  { hour: '10:00', label: 'Atividade escolhida por ela', period: 'class', defaultLocation: 'yandere_home', activityHint: 'Ela decide o que vocês fazem pela manhã.' },
  { hour: '12:00', label: 'Almoço', period: 'lunch', defaultLocation: 'yandere_home', activityHint: 'Refeição em silêncio vigiado.' },
  { hour: '15:00', label: 'Tempo juntos', period: 'afternoon', defaultLocation: 'yandere_home', activityHint: 'Sem desculpas para sair de perto.' },
  { hour: '18:00', label: 'Passeio ou atividade', period: 'dusk', defaultLocation: 'park', activityHint: 'Sair só de mãos dadas sob o crepúsculo.' },
  { hour: '21:00', label: 'Conversa noturna', period: 'night', defaultLocation: 'yandere_home', activityHint: 'A casa inteira em silêncio absoluto.' },
  { hour: '23:00', label: 'Dormir', period: 'night', defaultLocation: 'yandere_home', activityHint: 'Luzes apagadas. Portas trancadas.' },
];

export const FREEDOM_LOCATIONS: LocationId[] = [
  'street',
  'player_home',
  'konbini',
  'park',
  'school_gate',
  'classroom',
  'library',
  'rooftop',
  'station',
];

export const FREEDOM_NPC_LOCATION: Partial<Record<LocationId, NpcId[]>> = {
  street: ['keiko', 'sato'],
  school_gate: ['kenji'],
  classroom: ['kenji', 'takahashi'],
  library: ['mei'],
  konbini: ['keiko'],
  park: ['sato'],
  station: ['sato'],
};

export function createInitialSilentResistance(): SilentResistanceState {
  return {
    distanceAwaySec: 0,
    offScheduleVisits: 0,
    clueChecks: 0,
    exitAttempts: 0,
    backTurns: 0,
  };
}

/** Silent internal score (0-100) — never shown raw in PRISÃO DE AMOR HUD. */
export function computeSilentResistanceScore(r?: SilentResistanceState): number {
  if (!r) return 0;
  const raw =
    Math.min(28, r.distanceAwaySec * 0.45) +
    Math.min(24, r.offScheduleVisits * 8) +
    Math.min(20, r.clueChecks * 5) +
    Math.min(20, r.exitAttempts * 7) +
    Math.min(12, r.backTurns * 3);
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/** Subtle narrative hint replacing raw numbers inside PRISÃO DE AMOR. */
export function describeSilentResistanceHint(r?: SilentResistanceState): string {
  const score = computeSilentResistanceScore(r);
  if (score >= 70) return 'O sorriso dela não pisca. Ela começou a trancar gavetas e contar seus passos.';
  if (score >= 45) return 'Ela percebe seu silêncio prolongado e caminha mais perto do que ontem.';
  if (score >= 22) return 'Há uma atenção calma nos olhos dela — cada desvio seu parece anotado.';
  return 'A casa está serena enquanto você acompanha a rotina que ela desenhou.';
}

export function isRainyDay(day: number, endingId: EndingId): boolean {
  if (endingId === 'desaparecido' && day % 2 === 1) return true;
  return day === 2 || day % 4 === 0;
}

export function getEndingPersonalityIntro(endingId: EndingId, p: string, y: string): {
  traitLabel: string;
  startingLocation: LocationId;
  allowedLocations: LocationId[];
  whisper: string;
} {
  switch (endingId) {
    case 'obsessao':
      return {
        traitLabel: 'Possessiva, controladora e carinhosa',
        startingLocation: 'yandere_home',
        allowedLocations: ['yandere_home', 'street', 'park', 'school_gate', 'rooftop'],
        whisper: `Eu cuido de tudo com carinho, ${p}. Você só precisa deixar as chaves comigo.`,
      };
    case 'meu_mundo':
      return {
        traitLabel: 'Dependente, protetora e avessa à distância',
        startingLocation: 'classroom',
        allowedLocations: ['classroom', 'school_gate', 'yandere_home', 'rooftop', 'park', 'street'],
        whisper: `Fica perto do meu ombro, ${p}. Qualquer passo longe demais me deixa sem ar.`,
      };
    case 'ate_a_morte':
      return {
        traitLabel: 'Devotada à promessa eterna',
        startingLocation: 'rooftop',
        allowedLocations: ['rooftop', 'school_gate', 'yandere_home', 'park', 'street'],
        whisper: `Nossa promessa atravessa qualquer estação, ${p}. Até o fim do tempo.`,
      };
    case 'voce_tambem_ama':
      return {
        traitLabel: 'Convencida de que conquistou seu amor',
        startingLocation: 'yandere_home',
        allowedLocations: ['yandere_home', 'park', 'street', 'school_gate', 'rooftop'],
        whisper: `É tão bom acordar sabendo que você finalmente me ama tanto quanto eu, ${p}!`,
      };
    case 'desaparecido':
      return {
        traitLabel: 'Reconstrói uma rotina após o sumiço',
        startingLocation: 'yandere_home',
        allowedLocations: ['yandere_home', 'player_home', 'street', 'park'],
        whisper: `Lá fora você não existe mais, ${p}. Aqui dentro eu inventei uma vida inteira nova para nós dois.`,
      };
    case 'segredo':
      return {
        traitLabel: 'Teme que descubram mais do passado',
        startingLocation: 'yandere_home',
        allowedLocations: ['yandere_home', 'library', 'school_gate', 'park', 'street'],
        whisper: `Você já sabe demais sobre Aoba, ${p}. Melhor continuarmos só nós dois, em voz baixa.`,
      };
    case 'nunca_longe':
      return {
        traitLabel: 'Observa e acompanha cada passo',
        startingLocation: 'player_home',
        allowedLocations: ['player_home', 'street', 'park', 'school_gate', 'rooftop'],
        whisper: `Mesmo na sua própria casa, eu sei exatamente que horas você acende a luz, ${p}.`,
      };
    case 'verdadeiro':
      return {
        traitLabel: 'Assume abertamente a origem da obsessão',
        startingLocation: 'yandere_home',
        allowedLocations: ['yandere_home', 'classroom', 'school_gate', 'park', 'street', 'rooftop'],
        whisper: `Agora que você sabe como tudo começou em 04/14, ${p}, não há mais máscara nem fuga.`,
      };
    case 'liberdade':
    default:
      return {
        traitLabel: 'Independente em Sakura-no-Machi',
        startingLocation: 'station',
        allowedLocations: FREEDOM_LOCATIONS,
        whisper: `O ar da manhã finalmente não carrega o peso daquele olhar... mas a cidade ainda guarda rastros.`,
      };
  }
}

export const SPECIAL_EVENTS: SpecialEventDef[] = [
  {
    id: 'evt_surprise_breakfast',
    badge: 'Café Inesperado',
    title: 'Café da manhã inesperado',
    minDay: 1,
    categories: ['romantic', 'prison'],
    buildText: (p, _y, endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text:
            endingId === 'desaparecido'
              ? 'Um prato quente aparece na mesa antes mesmo do sol iluminar a fresta da cortina — ela arrumou até um guardanapo dobrado em forma de flor.'
              : 'O cheiro de café recém-passado e torradas doces invade o quarto ainda silencioso.',
        },
        {
          speaker: 'yandere',
          expr: high ? 'cold' : 'happy',
          text: high
            ? `Você levantou olhando para a janela de novo, ${p}. Toma o café primeiro... depois a gente vê o quanto você está inquieto.`
            : `Fiz cedo para você não sentir falta de nada lá fora, ${p}. Come devagar enquanto ainda está quentinho.`,
        },
      ],
    }),
  },
  {
    id: 'evt_midnight_talk',
    badge: 'Madrugada',
    title: 'Conversa durante a madrugada',
    minDay: 2,
    categories: ['romantic', 'prison'],
    buildText: (p, _y, endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text: 'O relógio marca 02:17. O brilho frio da rua atravessa a cortina enquanto ela se senta imóvel na beirada do colchão.',
        },
        {
          speaker: 'yandere',
          expr: endingId === 'segredo' ? 'hollow' : 'obsessed',
          text:
            endingId === 'verdadeiro'
              ? `Às vezes na madrugada eu lembro exatamente da cor do céu naquele 04/14, ${p}. Foi quando decidi que ninguém mais teria o seu tempo.`
              : endingId === 'segredo'
              ? `Promete que você nunca vai escrever sobre o Colégio Aoba em nenhum caderno, ${p}? Mesmo dormindo você murmura nomes demais.`
              : high
              ? `Você vira demais de lado quando pensa em sair, ${p}. Não precisa fingir sono... eu ouço sua respiração acelerada.`
              : `Gosto de ouvir a chuva enquanto você descansa, ${p}. Parece que a noite inteira guarda a gente em segurança.`,
        },
      ],
    }),
  },
  {
    id: 'evt_room_letter',
    badge: 'Carta no Quarto',
    title: 'Carta deixada no quarto',
    minDay: 1,
    categories: ['romantic', 'prison', 'freedom'],
    buildText: (p, y, endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text:
            endingId === 'liberdade'
              ? 'Debaixo da porta do seu quarto aparece um envelope branco sem remetente. Dentro, apenas uma pétala seca e uma letra que você reconheceria em qualquer cidade.'
              : 'Sobre o travesseiro repousa um envelope perfumado dobrado com precisão cirúrgica.',
        },
        {
          speaker: endingId === 'liberdade' ? 'narrator' : 'yandere',
          expr: high ? 'jealous' : 'shy',
          text:
            endingId === 'liberdade'
              ? `“Parabéns por ter conseguido pegar o trem, ${p}. O mundo é grande... mas ainda não grande o bastante para eu esquecer o seu endereço.”`
              : high
              ? `Deixei escrito para você lembrar: cada tentativa silenciosa sua deixa o quarto mais frio. Não me faça trancar a segunda fechadura, ${p}.`
              : `Guardei esta carta para os dias em que você acordar quietinho demais. Eu ainda escolheria você em todas as versões dessa vida — ${y}.`,
        },
      ],
    }),
  },
  {
    id: 'evt_unexpected_gift',
    badge: 'Presente',
    title: 'Presente inesperado',
    minDay: 3,
    categories: ['romantic', 'prison'],
    buildText: (p, _y, endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text:
            endingId === 'nunca_longe'
              ? 'Um pequeno pacote com fita vermelha está sobre sua escrivaninha — mesmo com todas as janelas fechadas desde ontem.'
              : 'Ela estende uma caixinha simples amarrada com fita bordô e inclina a cabeça esperando sua reação.',
        },
        {
          speaker: 'yandere',
          expr: high ? 'obsessed' : 'cute',
          text:
            endingId === 'nunca_longe'
              ? `Eu vi você olhando esse relógio na vitrine da Rua Sakura na terça, ${p}. Agora você sempre vai saber a hora exata em que estou por perto.`
              : `É uma pulseira de prata com a data em que ficamos juntos. Não tira nem para tomar banho, tá?`,
        },
      ],
    }),
  },
  {
    id: 'evt_rainy_day',
    badge: 'Dia de Chuva',
    title: 'Dia de chuva fechada',
    isRain: true,
    categories: ['romantic', 'prison', 'freedom'],
    buildText: (p, y, endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text: 'A chuva bate forte nos vidros de Sakura-no-Machi, apagando o barulho das ruas distantes.',
        },
        {
          speaker: endingId === 'liberdade' ? 'narrator' : 'yandere',
          expr: high ? 'cold' : 'happy',
          text:
            endingId === 'liberdade'
              ? `A calçada brilha sob a chuva. Perto da esquina, um guarda-chuva vermelho idêntico ao de ${y} permanece parado sob o poste — mas some quando um carro passa.`
              : high
              ? `Hoje ninguém sai de casa, ${p}. Nem adianta olhar a porta: com chuva assim, ficar aqui dentro comigo é a única opção segura.`
              : `Adoro quando chove forte assim. Não precisa fingir que o mundo lá fora chama o seu nome.`,
        },
      ],
    }),
  },
  {
    id: 'evt_night_walk',
    badge: 'Passeio Noturno',
    title: 'Passeio noturno silencioso',
    minDay: 2,
    categories: ['romantic', 'prison'],
    buildText: (p, _y, endingId, _high) => ({
      lines: [
        {
          speaker: 'narrator',
          text: 'Sob os postes amarelados e as pétalas molhadas, as ruas vazias de Sakura-no-Machi ecoam apenas dois pares de passos.',
        },
        {
          speaker: 'yandere',
          expr: endingId === 'desaparecido' ? 'hollow' : 'obsessed',
          text:
            endingId === 'desaparecido'
              ? `Puxa o capuz mais para frente, ${p}. À noite é o único horário em que a gente pode respirar o ar da cidade sem ninguém reconhecer o seu rosto.`
              : `É tão bonito caminhar quando todo mundo já dormiu. A cidade inteira parece pertencer só à nossa história.`,
        },
      ],
    }),
  },
  {
    id: 'evt_anniversary',
    badge: 'Aniversário',
    title: 'Aniversário simbólico',
    minDay: 5,
    categories: ['romantic', 'prison'],
    buildText: (p, _y, _endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text: 'Um pequeno bolo branco iluminado por velas cor-de-rosa ilumina a sala. Na parede, o calendário tem o dia circulado várias vezes com tinta vermelha.',
        },
        {
          speaker: 'yandere',
          expr: high ? 'obsessed' : 'happy',
          text: high
            ? `Mais um marco desde que você ficou, ${p}... Mesmo que o seu olhar ainda procure as bordas do quarto, eu vou comemorar cada dia até você parar de contar.`
            : `Cinco dias... ou já parece um ano inteiro? Faz um pedido silencioso, ${p}. Eu já fiz o meu: que você nunca mais acorde longe de mim.`,
        },
      ],
    }),
  },
  {
    id: 'evt_main_memory',
    badge: 'Lembrança',
    title: 'Eco da história principal',
    minDay: 2,
    categories: ['romantic', 'prison', 'freedom'],
    buildText: (p, y, endingId, _high) => ({
      lines: [
        {
          speaker: 'narrator',
          text:
            endingId === 'liberdade'
              ? 'Ao passar pela Academia Hoshikawa, você vê um antigo bilhete esquecido perto do mural — ainda com o cheiro doce de flores de cerejeira.'
              : `Entre os objetos da casa, reaparece uma Polaroid antiga tirada ainda na semana do capítulo 1 em Hoshikawa.`,
        },
        {
          speaker: endingId === 'liberdade' ? 'narrator' : 'yandere',
          expr: 'shy',
          text:
            endingId === 'liberdade'
              ? `Kenji comentou que ${y} não apareceu na segunda chamada depois daquele dia... mas ninguém viu para onde ela foi.`
              : `Olha a cara assustada que você fazia antes de me conhecer de verdade, ${p}. Ainda bem que a gente chegou até aqui.`,
        },
      ],
    }),
  },
  {
    id: 'evt_behavior_shift',
    badge: 'Mudança',
    title: 'Mudança sutil no comportamento',
    minDay: 2,
    categories: ['prison'],
    buildText: (p, _y, _endingId, high) => ({
      lines: [
        {
          speaker: 'narrator',
          text: high
            ? 'Os passos dela estão mais silenciosos hoje. As xícaras foram trocadas de lugar, e seu casaco foi guardado no armário mais alto.'
            : 'Ela parece mais calma e falante do que nos primeiros dias, quase relaxando os ombros quando você permanece sentado na sala.',
        },
        {
          speaker: 'yandere',
          expr: high ? 'cold' : 'cute',
          text: high
            ? `Quando você evita olhar para mim por tanto tempo, ${p}, eu acabo precisando reorganizar a casa para lembrar o que ainda é nosso.`
            : `Viu como o tempo deixa tudo mais leve? Logo você nem vai lembrar de como era a vida antes da nossa rotina.`,
        },
      ],
    }),
  },
  {
    id: 'evt_high_resistance',
    badge: 'Alerta Silencioso',
    title: 'Cena exclusiva — Resistência percebida',
    minDay: 2,
    categories: ['prison'],
    buildText: (p, _y, endingId, _high) => ({
      lines: [
        {
          speaker: 'narrator',
          text: 'Você mal encosta a mão na maçaneta antes de sentir a presença fria atrás do seu ombro. Ela não levanta a voz — apenas sorri sem piscar.',
        },
        {
          speaker: 'yandere',
          expr: 'obsessed',
          text:
            endingId === 'verdadeiro'
              ? `Você ainda não aceitou que não existe volta desde o primeiro dia, ${p}? Eu contei cada vez que você se afastou do meu alcance esta semana.`
              : endingId === 'ate_a_morte'
              ? `Uma promessa eterna não tem porta de saída, ${p}. Toda vez que você olha para o corredor, meu peito aperta até lembrar que você jurou ficar comigo.`
              : endingId === 'obsessao'
              ? `Não adianta caminhar devagar quando eu passo, ${p}. Eu sou carinhosa porque você é meu — mas se continuar procurando frestas, não vai gostar da versão seguinte.`
              : `Eu reparei em cada corredor vazio que você entrou sozinho, ${p}. Não precisa dizer nada. A partir de amanhã, vamos caminhar ainda mais próximos.`,
        },
      ],
    }),
  },
];

export function pickSpecialEventForSlot(
  day: number,
  slotIdx: number,
  category: AfterlifeCategory,
  endingId: EndingId,
  highResistance: boolean,
  seenIds: string[]
): SpecialEventDef | null {
  if (category === 'prison' && highResistance && !seenIds.includes('evt_high_resistance') && slotIdx >= 5) {
    return SPECIAL_EVENTS.find((e) => e.id === 'evt_high_resistance') ?? null;
  }
  if (day === 5 && slotIdx === 6 && !seenIds.includes('evt_anniversary')) {
    return SPECIAL_EVENTS.find((e) => e.id === 'evt_anniversary') ?? null;
  }
  if (isRainyDay(day, endingId) && slotIdx === 2 && !seenIds.includes(`evt_rainy_d${day}`)) {
    return SPECIAL_EVENTS.find((e) => e.id === 'evt_rainy_day') ?? null;
  }
  const pool = SPECIAL_EVENTS.filter(
    (e) =>
      e.categories.includes(category) &&
      (!e.minDay || day >= e.minDay) &&
      (!e.isRain || isRainyDay(day, endingId)) &&
      e.id !== 'evt_high_resistance' &&
      e.id !== 'evt_anniversary'
  );
  if (pool.length === 0) return null;
  if (slotIdx === 0 || slotIdx === 6 || slotIdx === 7) {
    return pool[(day * 3 + slotIdx) % pool.length];
  }
  return null;
}

/**
 * Builds a strictly LINEAR, zero-choice automatic dialogue sequence for PRISÃO DE AMOR.
 * Every slot varies by ending personality, day number, and silent resistance level.
 */
export function buildPrisonSlotDialogue(
  endingId: EndingId,
  day: number,
  slotIdx: number,
  protagName: string,
  yandereName: string,
  resistance: SilentResistanceState,
  extraEvent?: SpecialEventDef | null
): {
  nodes: Record<string, DialogueNode & { moveTo?: LocationId; expression?: YandereExpression }>;
  startId: string;
  slot: PrisonScheduleSlot;
  title: string;
  targetLocation: LocationId;
} {
  const slot = PRISON_SCHEDULE[slotIdx % PRISON_SCHEDULE.length];
  const score = computeSilentResistanceScore(resistance);
  const high = score >= 45;
  const p = protagName;
  const y = yandereName;

  const targetLocation: LocationId =
    slotIdx === 5
      ? endingId === 'desaparecido'
        ? 'street'
        : endingId === 'verdadeiro'
        ? 'classroom'
        : endingId === 'ate_a_morte'
        ? 'rooftop'
        : endingId === 'obsessao'
        ? 'park'
        : 'park'
      : endingId === 'nunca_longe' && slotIdx <= 4
      ? 'player_home'
      : slot.defaultLocation;

  const slotTextsByEnding: Record<string, string[]> = {
    ate_a_morte: [
      `Bom dia, meu voto eterno. Enquanto houver fôlego em mim, nenhum amanhecer seu vai começar sem o meu olhar primeiro.`,
      `Beba o chá quentinho, ${p}. Mesmo se o mundo inteiro acabar lá fora, a nossa mesa continua posta do mesmo jeito.`,
      `Separei a fita vermelha para conferir se o nó ainda está firme. É só um lembrete de que nem o tempo separa nós dois.`,
      `Senta comigo para o almoço. Quero gravar cada expressão sua na memória — não vou perder nem um segundo da eternidade.`,
      `Fica perto do espelho comigo, ${p}. Olha como os nossos nomes ficam certos quando aparecem sempre juntos.`,
      `Vamos subir ao terraço sentir o vento frio. Foi ali que prometemos que nada — nem a própria morte — ia desfazer a gente.`,
      `À noite eu gosto de encostar o ouvido no seu peito e contar as batidas. Cada uma delas me confirma que você continua aqui comigo.`,
      `Fecha os olhos nos meus braços, ${p}. Se amanhã o céu cair, acordamos juntos no mesmo lugar de novo.`,
    ],
    obsessao: [
      `Acordou bem, amor? Eu deixei suas roupas dobradas e a porta conferida três vezes — só quero cuidar de você do jeito certo.`,
      `Tome o café todo, ${p}. Gosto de cuidar de cada detalhe da sua manhã para que você não precise pensar em mais nada além de mim.`,
      `Hoje eu escolhi o que vamos fazer juntos. Não precisa franzir a testa — eu sei exatamente o que deixa a gente mais unido.`,
      `Almoce comigo sem mexer no celular. Ninguém lá fora precisa saber que hora você come ou o que faz quando está em casa.`,
      `Você fica tão calmo quando para de resistir e aceita o meu carinho. Eu só te prendo assim porque ninguém mais te ama desse jeito.`,
      `Vamos caminhar pelo parque no fim da tarde, de mãos dadas e sem soltar. Assim todo mundo vê quem já tem dono.`,
      `Gosto de falar baixinho com você à noite enquanto acaricio seu cabelo. É doce... mas eu não vou deixar você se afastar nunca.`,
      `Boa noite, ${p}. Amanhã a nossa rotina vai começar exatamente às sete — comigo decidindo cada passo com carinho.`,
    ],
    desaparecido: [
      `Acorda devagar, ${p}. O mundo lá fora já esqueceu até da sua voz... mas o seu lugar aqui continua quentinho.`,
      `Fiz seu café sem açúcar, do jeito que você tomava antes de sumir do mapa. Não olha para os jornais — não sobrou nada de útil lá.`,
      `Hoje eu escolhi arrumar a caixa de fotografias com você. Enquanto eu tiver suas risadas novas, o passado não faz falta.`,
      `Senta na mesa. O arroz esfria rápido quando você fica olhando para a fechadura.`,
      `Fica perto da janela comigo. Mas afasta um pouco a cortina — o Oficial Sato às vezes vira a esquina devagar.`,
      `Põe o casaco escuro. A gente vai andar só onde as lâmpadas estão mais baixas.`,
      `À noite eu quase esqueço que um dia você pediu ajuda pelo celular. Nossa rotina ficou tão quieta...`,
      `Fecha os olhos, ${p}. Se alguém perguntar por você amanhã, você simplesmente nunca esteve lá.`,
    ],
    nunca_longe: [
      `Bom dia, ${p}. Eu já estava na sua varanda antes das sete — a fechadura da sala ainda gira bem macio.`,
      `Comprei seu pão preferido no Konbini da esquina. A Dona Keiko perguntou por você, mas eu respondi por nós dois.`,
      `Hoje vou te acompanhar na arrumação do seu quarto. Deixei suas camisas dobradas por cor para você não esquecer de mim.`,
      `Mesmo quando você acha que comeu sozinho, eu escolhi o horário em que a gente sentaria na mesma mesa.`,
      `Seu celular vibrou duas vezes ontem à noite. Não precisa responder — já vi quem era.`,
      `Vamos dar a volta no parque sob o pôr do sol. Lembra do banco onde você tentou se esconder de mim?`,
      `Você mora na sua própria casa, ${p}, mas cada lâmpada acesa só existe para eu ver você respirar.`,
      `Pode apagar o abajur. Eu vou ficar logo ali perto até o seu primeiro suspiro de manhã.`,
    ],
    verdadeiro: [
      `Mais um amanhecer desde 04/14, ${p}. Não tem mais segredo entre a gente — só o plano que finalmente se completou.`,
      `Eu sabia cada detalhe da sua manhã anos antes de você notar que eu estava na mesma rua.`,
      `Hoje vamos rever a nossa linha do tempo. Cada encontro “casual” que você achou sorte... fui eu costurando para nós.`,
      `Almoce comigo sem desviar o olhar. Agora você entende por que eu nunca ia aceitar uma resposta negativa.`,
      `O que mais me fascina é que mesmo sabendo da verdade inteira, você ainda está respirando aqui na minha frente.`,
      `Vamos passar pela sala 2-B ao entardecer. Quero mostrar onde tudo começou de verdade.`,
      `Não existe mais versão doce nem máscara fria — existe só a garota que dedicou a vida inteira para ficar com você.`,
      `Durma bem, ${p}. Toda a história de Sakura-no-Machi terminou exatamente onde eu escrevi.`,
    ],
  };

  const bank = slotTextsByEnding[endingId] ?? slotTextsByEnding.desaparecido;
  const variationPrefixes = [
    '',
    `Dia ${day} da nossa rotina — `,
    `Ontem foi tão silencioso... hoje, `,
  ];
  const prefix = variationPrefixes[day % variationPrefixes.length];
  const mainLine = `${prefix}${bank[slotIdx % bank.length]}`;

  const resistanceLine = high
    ? `Percebi como você tentou se afastar de mim hoje, ${p}. Mesmo sem dizer uma palavra, seus olhos gritam por distância — então vou apertar um pouquinho mais a nossa rotina.`
    : score >= 25
    ? `Você andou quieto pelos cantos hoje, ${p}. Eu reparo em tudo, até nos segundos em que você demora a olhar para trás.`
    : '';

  const sequence: { speaker: 'narrator' | 'yandere'; text: string; expr?: YandereExpression }[] = [
    {
      speaker: 'narrator',
      text: `${slot.hour} — ${slot.label}. ${y} conduz o momento sem pedir sua opinião. ${slot.activityHint}`,
    },
    {
      speaker: 'yandere',
      expr: high ? 'cold' : slotIdx === 6 ? 'obsessed' : 'happy',
      text: mainLine,
    },
  ];

  if (resistanceLine) {
    sequence.push({ speaker: 'yandere', expr: high ? 'obsessed' : 'hollow', text: resistanceLine });
  }
  if (extraEvent) {
    const built = extraEvent.buildText(p, y, endingId, high);
    for (const ln of built.lines) {
      sequence.push({
        speaker: ln.speaker === 'yandere' ? 'yandere' : 'narrator',
        text: ln.text,
        expr: ln.expr,
      });
    }
  }

  const nodes: Record<string, DialogueNode & { moveTo?: LocationId; expression?: YandereExpression }> = {};
  sequence.forEach((item, idx) => {
    const id = `pr_${day}_${slotIdx}_${idx}`;
    const nextId = idx < sequence.length - 1 ? `pr_${day}_${slotIdx}_${idx + 1}` : undefined;
    nodes[id] = {
      id,
      speaker: item.speaker,
      expression: item.expr,
      text: item.text,
      nextNodeId: nextId,
      moveTo: idx === 0 ? targetLocation : undefined,
      // Explicitly NO choices array — total loss of control!
    };
  });

  return {
    nodes,
    startId: `pr_${day}_${slotIdx}_0`,
    slot,
    title: extraEvent ? `${slot.label} · ${extraEvent.title}` : slot.label,
    targetLocation,
  };
}

export function buildFreedomNpcDialogue(
  npcId: NpcId,
  day: number,
  protagName: string,
  yandereName: string
): { nodes: Record<string, DialogueNode>; startId: string; logTitle: string; discoveredSign?: string } {
  const p = protagName;
  const y = yandereName;
  const lines: Record<NpcId, { text: string; reply: string; sign?: string; log: string }> = {
    kenji: {
      text: `Ei, ${p}! Cara, que alívio ver você andando tranquilo pela rua no Dia ${day}. Eu ainda olho para trás na esquina às vezes, mas parece que acabou mesmo.`,
      reply: `Mas só por precaução: hoje cedo achei uma pétala presa dentro do meu armário sem janela aberta. A gente continua de olhos abertos, beleza?`,
      sign: 'Kenji achou uma pétala inexplicável no armário.',
      log: 'Conversou com Kenji Watanabe',
    },
    mei: {
      text: `Você voltou para a Biblioteca por vontade própria, ${p}. Isso é raro. Os arquivos antigos de Aoba continuam arquivados — desta vez em lugar seguro.`,
      reply: `Só estranhei um livro de registros retirado e devolvido no mesmo minuto ontem à tarde... com assinatura parecida com a de ${y}.`,
      sign: 'Alguém consultou o registro de Aoba na Biblioteca.',
      log: 'Conversou com Mei Fujii',
    },
    takahashi: {
      text: `Bom vê-lo por aqui, ${p}. A turma da sala 2-B parece finalmente respirar normal depois de toda aquela tensão.`,
      reply: `A transferência de ${y} nunca foi confirmada por outro colégio. Se notar qualquer movimento estranho, procure a diretoria ou a polícia.`,
      sign: 'Nenhuma escola confirmou a transferência dela.',
      log: 'Conversou com Prof. Takahashi',
    },
    keiko: {
      text: `Opa, ${p}! Voltou para o chá verde normal? Fazia dias que eu não via você sorrindo calmo assim na loja.`,
      reply: `Ah, uma moça com uniforme de Hoshikawa deixou o dinheiro certo de duas latas ontem e perguntou a que horas você costumava passar.`,
      sign: 'Dona Keiko viu alguém perguntando sua rotina.',
      log: 'Conversou com Dona Keiko',
    },
    sato: {
      text: `Siga com sua rotina, ${p}. A patrulha na Estação e no Parque continua reforçada até encerrarmos todos os registros.`,
      reply: `Mas se encontrar bilhetes sem remetente ou fitas vermelhas no caminho, guarde tudo e avise imediatamente. Ela ainda não deu sinal claro de encerrar.`,
      sign: 'Oficial Sato mantém vigilância discreta na estação.',
      log: 'Conversou com Oficial Sato',
    },
  };
  const data = lines[npcId];
  return {
    startId: 'fr_n1',
    logTitle: data.log,
    discoveredSign: data.sign,
    nodes: {
      fr_n1: {
        id: 'fr_n1',
        speaker: npcId,
        text: data.text,
        nextNodeId: 'fr_n2',
      },
      fr_n2: {
        id: 'fr_n2',
        speaker: npcId,
        text: data.reply,
      },
    },
  };
}

export function buildFreedomDailyEvent(
  location: LocationId,
  day: number,
  protagName: string,
  yandereName: string
): { nodes: Record<string, DialogueNode>; startId: string; title: string; isSign: boolean } {
  const p = protagName;
  const y = yandereName;
  const signFound = day >= 2 && (location === 'station' || location === 'park' || location === 'player_home' || day % 2 === 0);
  if (signFound) {
    const signs: Partial<Record<LocationId, string>> = {
      station: `Perto do guarda-volumes 14 há um bilhete dobrado no mesmo vinco que ${y} fazia. “Um dia o trem para na hora certa, ${p}.”`,
      park: `Sob a cerejeira maior do parque, uma única fita vermelha nova balança amarrada ao banco — ainda com cheiro suave de baunilha.`,
      player_home: `No batente da janela do seu quarto há uma marca fresca de dedo no vidro úmido, virada de fora para dentro.`,
      school_gate: `No mural da entrada, alguém riscou bem pequenininho a data 04/14 no canto de um aviso antigo.`,
      street: `Por um segundo, na vitrine escura do outro lado da Rua Sakura, você vê uma silhueta imóvel — e quando pisca, só sobra o poste aceso.`,
    };
    return {
      startId: 'fr_ev',
      title: 'Sinal inquietante descoberto',
      isSign: true,
      nodes: {
        fr_ev: {
          id: 'fr_ev',
          speaker: 'narrator',
          text: signs[location] ?? `Um pequeno cartão em branco caiu próximo à calçada — com apenas um ponto vermelho desenhado no centro.`,
        },
      },
    };
  }
  return {
    startId: 'fr_ev',
    title: 'Momento cotidiano em liberdade',
    isSign: false,
    nodes: {
      fr_ev: {
        id: 'fr_ev',
        speaker: 'narrator',
        text: `Dia ${day}: O vento sopra tranquilo sobre ${location === 'park' ? 'as cerejeiras' : 'Sakura-no-Machi'}. Pela primeira vez em muito tempo, ${p} respira fundo sem sentir passos atrás de si.`,
      },
    },
  };
}
