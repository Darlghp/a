import type {
  ClueNote,
  DialogueNode,
  EndingId,
  LocationId,
  PhoneCall,
  PhoneMessage,
  PhonePhoto,
  TimePeriod,
  YandereExpression,
} from '../types/game';
import { ENDINGS } from './story';
import { AFTERLIFE_CATEGORY_BY_ENDING, isRainyDay, type AfterlifeCategory } from './afterlifeSystem';

// ============================================================================
// 1. 9-STATE EMOTIONAL AI
// ============================================================================

export type YandereEmotionId =
  | 'carinhosa'
  | 'alegre'
  | 'tranquila'
  | 'insegura'
  | 'ciumenta'
  | 'fria'
  | 'triste'
  | 'irritada'
  | 'obsessiva';

export interface EmotionMeta {
  id: YandereEmotionId;
  label: string;
  color: string;
  expr: YandereExpression;
  bodyCue: string;
  toneHint: string;
}

export const EMOTION_META: Record<YandereEmotionId, EmotionMeta> = {
  carinhosa: {
    id: 'carinhosa',
    label: 'Carinhosa',
    color: '#ff9eb8',
    expr: 'happy',
    bodyCue: 'Inclina a cabeça com sorriso suave e aproxima as mãos.',
    toneHint: 'Voz doce e próxima.',
  },
  alegre: {
    id: 'alegre',
    label: 'Alegre',
    color: '#ffd28a',
    expr: 'happy',
    bodyCue: 'Balança levemente o corpo e mantém o olhar brilhante.',
    toneHint: 'Entusiasmo quase infantil.',
  },
  tranquila: {
    id: 'tranquila',
    label: 'Tranquila',
    color: '#9fd8cb',
    expr: 'happy',
    bodyCue: 'Postura relaxada, respiração lenta e olhar sereno.',
    toneHint: 'Calma cotidiana e silenciosa.',
  },
  insegura: {
    id: 'insegura',
    label: 'Insegura',
    color: '#b8b8ff',
    expr: 'hollow',
    bodyCue: 'Aperta a manga do uniforme e desvia os olhos por um segundo.',
    toneHint: 'Receio de perder o que construiu.',
  },
  ciumenta: {
    id: 'ciumenta',
    label: 'Ciumenta',
    color: '#ff8a65',
    expr: 'obsessed',
    bodyCue: 'Cruza os braços e observa o celular ou a porta sem piscar.',
    toneHint: 'Perguntas curtas com sorriso tenso.',
  },
  fria: {
    id: 'fria',
    label: 'Fria',
    color: '#a8c2d8',
    expr: 'cold',
    bodyCue: 'Imóvel, ombros rígidos e expressão difícil de ler.',
    toneHint: 'Frases breves e distantes.',
  },
  triste: {
    id: 'triste',
    label: 'Triste',
    color: '#9ba8cc',
    expr: 'hollow',
    bodyCue: 'Olhar baixo na direção das janelas molhadas.',
    toneHint: 'Melancolia silenciosa.',
  },
  irritada: {
    id: 'irritada',
    label: 'Irritada',
    color: '#ff5252',
    expr: 'cold',
    bodyCue: 'Sobrolho franzido e passos firmes pelo piso.',
    toneHint: 'Paciência curta e tom possessivo.',
  },
  obsessiva: {
    id: 'obsessiva',
    label: 'Obsessiva',
    color: '#ff3b72',
    expr: 'obsessed',
    bodyCue: 'Sorriso fixo, pupilas dilatadas, foco absoluto em você.',
    toneHint: 'Devoção intensa que não aceita distância.',
  },
};

export function computeYandereEmotion(params: {
  endingId: EndingId;
  category: AfterlifeCategory;
  day: number;
  timePeriod: TimePeriod;
  bond: number;
  defiance: number;
  resistanceScore: number;
  rainy: boolean;
  lastAction?: string;
}): YandereEmotionId {
  const { endingId, category, day, timePeriod, bond, defiance, resistanceScore, rainy, lastAction } = params;
  if (category === 'freedom') return 'obsessiva';
  if (category === 'prison') {
    if (resistanceScore >= 60) return 'irritada';
    if (resistanceScore >= 40) return 'ciumenta';
    if (resistanceScore >= 25) return 'fria';
    if (timePeriod === 'night' && endingId === 'ate_a_morte') return 'obsessiva';
    if (endingId === 'obsessao') return timePeriod === 'morning' ? 'carinhosa' : 'obsessiva';
    if (endingId === 'desaparecido') return rainy ? 'triste' : 'tranquila';
    if (endingId === 'nunca_longe') return 'obsessiva';
    if (endingId === 'verdadeiro') return day % 3 === 0 ? 'fria' : 'obsessiva';
    return 'obsessiva';
  }
  // Romantic / obsessive interactive
  if (lastAction?.includes('door') || lastAction?.includes('phone')) return 'ciumenta';
  if (defiance >= 70) return 'irritada';
  if (defiance >= 48) return 'insegura';
  if (endingId === 'segredo' && rainy) return 'insegura';
  if (endingId === 'meu_mundo' && timePeriod === 'night') return 'carinhosa';
  if (rainy) return bond >= 60 ? 'carinhosa' : 'triste';
  if (bond >= 80) return timePeriod === 'morning' ? 'alegre' : 'carinhosa';
  if (bond >= 58) return timePeriod === 'afternoon' ? 'tranquila' : 'carinhosa';
  return 'insegura';
}

export function buildYandereSpontaneousReaction(
  emotion: YandereEmotionId,
  endingId: EndingId,
  protagName: string,
  yandereName: string,
  recentLines: string[],
  trigger: 'distance' | 'idle' | 'memory' | 'object'
): { speaker: string; text: string; emotion: YandereEmotionId } {
  const p = protagName;
  const banks: Record<typeof trigger, string[]> = {
    distance: [
      `Você deu três passos para trás de novo, ${p}. Está me testando ou só gosta quando eu me aproximo mais rápido?`,
      `Não precisa ficar tão longe perto da parede. A sala inteira é nossa — mas eu prefiro quando você fica ao alcance da minha mão.`,
      `Reparei que você foi até o canto sem me chamar. Tudo bem... mas já estou atrás de você.`,
      `Lembra daquele dia na escola quando tentou virar a esquina? Eu ainda decoro o som dos seus sapatos.`,
    ],
    idle: [
      `Você fica bonito distraído assim, ${p}. Só não pensa demais em nada que não esteja dentro desta casa.`,
      `Estou olhando para você há dois minutos inteiros. É engraçado como seu peito sobe devagar quando o silêncio bate.`,
      `Se a chuva continuar assim, podemos ligar a vitrola e esquecer o calendário por um tempo.`,
      endingId === 'segredo'
        ? `Você nunca mais mencionou o nome do Colégio Aoba... obrigada por guardar isso entre nós.`
        : `Tudo o que a gente viveu desde 04/14 parece ter levado direto para este minuto.`,
    ],
    memory: [
      `Eu guardei até o papel da primeira bala que você recusou em Sakura-no-Machi. Cada detalhe seu virou coleção.`,
      `Às vezes ainda me lembro da primeira vez que você segurou a maçaneta tremendo. Agora já parece outra vida.`,
      `No seu Diário existem dias que você esqueceu, mas eu escrevi todos na minha própria letra.`,
    ],
    object: [
      `Se você gosta tanto de mexer nisso, eu compro outro igual amanhã só para ficar sempre com a sua marca.`,
      `Você sempre toca nas mesmas coisas primeiro... já sei até a ordem exata da sua curiosidade.`,
      `Cuidado para não derrubar nada — tudo aqui foi colocado no ângulo exato que eu gosto.`,
    ],
  };

  const pool = banks[trigger];
  const fresh = pool.filter((line) => !recentLines.includes(line));
  const chosen = (fresh.length > 0 ? fresh : pool)[Math.floor(Math.random() * (fresh.length > 0 ? fresh.length : pool.length))];
  return {
    speaker: yandereName,
    text: chosen,
    emotion,
  };
}

// ============================================================================
// 2. 30-DAY PROGRESSION & CALENDAR SYSTEM
// ============================================================================

const WEEKDAYS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MONTH_DAYS = [
  { month: 4, days: 30 },
  { month: 5, days: 31 },
  { month: 6, days: 30 },
  { month: 7, days: 31 },
  { month: 8, days: 31 },
  { month: 9, days: 30 },
  { month: 10, days: 31 },
  { month: 11, days: 30 },
  { month: 12, days: 31 },
  { month: 1, days: 31 },
  { month: 2, days: 28 },
  { month: 3, days: 31 },
];

export interface CalendarDayInfo {
  day: number;
  weekday: string;
  dateLabel: string;
  isRainy: boolean;
  isHoliday: boolean;
  specialLabel: string | null;
  milestoneTitle: string | null;
  milestoneSummary: string | null;
  unlockedTier: number; // 1, 3, 7, 10, 14, 20, 25, 30
  isInfiniteMode: boolean;
}

export function getCalendarInfo(day: number, endingId: EndingId): CalendarDayInfo {
  // Starts on 15/04 (Wednesday) right after 04/14 lore anchor
  const startWeekday = 3;
  const weekday = WEEKDAYS[(startWeekday + day - 1) % 7];

  let offset = 14 + day; // day 1 => 15/04
  let mIdx = 0;
  while (offset > MONTH_DAYS[mIdx].days) {
    offset -= MONTH_DAYS[mIdx].days;
    mIdx = (mIdx + 1) % MONTH_DAYS.length;
  }
  const monthNum = MONTH_DAYS[mIdx].month;
  const dateLabel = `${String(offset).padStart(2, '0')}/${String(monthNum).padStart(2, '0')}`;

  const rainy = isRainyDay(day, endingId);
  let specialLabel: string | null = null;
  let milestoneTitle: string | null = null;
  let milestoneSummary: string | null = null;
  let isHoliday = false;

  if (day === 1) {
    milestoneTitle = 'Dia 1 — Apresentação da rotina';
    milestoneSummary = endingId === 'liberdade' ? 'Primeiro dia longe daquele olhar.' : 'A vida depois do final começa agora.';
  } else if (day === 3) {
    milestoneTitle = 'Dia 3 — Novas atividades';
    milestoneSummary = 'Mais objetos da casa e momentos cotidianos ganham destaque.';
  } else if (day === 5) {
    specialLabel = 'Aniversário simbólico';
    isHoliday = true;
  } else if (day === 7) {
    specialLabel = '1 Semana · Evento especial';
    milestoneTitle = 'Dia 7 — Primeiro evento especial';
    milestoneSummary = 'Uma semana inteira desde o final — a rotina ganha memória própria.';
    isHoliday = true;
  } else if (day === 10) {
    milestoneTitle = 'Dia 10 — Novas interações';
    milestoneSummary = 'Novas conversas, chamadas e reações emocionais desbloqueadas.';
  } else if (day === 14) {
    specialLabel = '2 Semanas · Mudança na rotina';
    milestoneTitle = 'Dia 14 — Mudanças na rotina';
    milestoneSummary = 'O comportamento dela e o clima dentro da casa começam a evoluir.';
    isHoliday = true;
  } else if (day === 18) {
    specialLabel = 'Festival das Lanternas';
    isHoliday = true;
  } else if (day === 20) {
    specialLabel = 'Evento exclusivo do final';
    milestoneTitle = 'Dia 20 — Evento exclusivo do final';
    milestoneSummary = 'Uma cena única dedicada à identidade deste final.';
    isHoliday = true;
  } else if (day === 24) {
    specialLabel = 'Véspera de Natal';
    isHoliday = true;
  } else if (day === 25) {
    specialLabel = 'Natal · Novas lembranças';
    milestoneTitle = 'Dia 25 — Novas lembranças';
    milestoneSummary = 'Ecos profundos da história principal emergem sob as luzes quentes.';
    isHoliday = true;
  } else if (day === 30) {
    specialLabel = '1 Mês · Marco permanente';
    milestoneTitle = 'Dia 30 — Capítulo concluído (Modo infinito aberto)';
    milestoneSummary = 'Trinta dias registrados no Diário. Você pode continuar jogando indefinidamente.';
    isHoliday = true;
  } else if (day === 31) {
    specialLabel = 'Véspera de Ano-Novo';
    isHoliday = true;
  } else if (day === 32) {
    specialLabel = 'Ano-Novo';
    isHoliday = true;
  } else if (day > 30 && day % 15 === 0) {
    specialLabel = 'Aniversário mensal';
    isHoliday = true;
  }

  const unlockedTier =
    day >= 30 ? 30 : day >= 25 ? 25 : day >= 20 ? 20 : day >= 14 ? 14 : day >= 10 ? 10 : day >= 7 ? 7 : day >= 3 ? 3 : 1;

  return {
    day,
    weekday,
    dateLabel,
    isRainy: rainy,
    isHoliday,
    specialLabel,
    milestoneTitle,
    milestoneSummary,
    unlockedTier,
    isInfiniteMode: day > 30,
  };
}

export function buildMilestoneDialogue(
  day: number,
  endingId: EndingId,
  protagName: string,
  yandereName: string
): { title: string; badge: string; lines: { speaker: 'narrator' | 'yandere' | 'protagonist'; text: string; expr?: YandereExpression }[] } | null {
  const category = AFTERLIFE_CATEGORY_BY_ENDING[endingId];
  const p = protagName;
  const y = yandereName;

  if (day === 7) {
    return {
      title: '1 Semana Depois',
      badge: 'Marco · Dia 7',
      lines: [
        { speaker: 'narrator', text: 'Sete páginas já foram marcadas no calendário desde o final em Sakura-no-Machi.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: `Sete dias livres... mas hoje vi uma fita vermelha amarrada exatamente no mesmo poste da estação.` }
          : {
              speaker: 'yandere',
              expr: category === 'prison' ? 'obsessed' : 'happy',
              text:
                category === 'prison'
                  ? `Uma semana inteira seguindo o meu horário, ${p}. Tá vendo como é mais fácil parar de brigar contra o relógio?`
                  : `Sete dias ao seu lado, ${p}. Preparo até seu café sem perguntar mais se vai com ou sem açúcar.`,
            },
      ],
    };
  }

  if (day === 14) {
    return {
      title: 'Duas Semanas — A Nova Rotina',
      badge: 'Marco · Dia 14',
      lines: [
        { speaker: 'narrator', text: 'A casa inteira parece já ter se adaptado ao ritmo dos dois. As luzes acendem mais cedo.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: 'Duas semanas. Kenji disse que alguém deixou um guarda-chuva vermelho igual ao dela perto da lanchonete.' }
          : {
              speaker: 'yandere',
              expr: 'obsessed',
              text: `Catorze dias... hoje eu mudei alguns detalhes pela casa para ficar ainda mais parecido com o que eu sonhava desde o começo.`,
            },
      ],
    };
  }

  if (day === 18) {
    return {
      title: 'Festival das Lanternas',
      badge: 'Data Especial · Dia 18',
      lines: [
        { speaker: 'narrator', text: 'O céu distante reflete lanternas alaranjadas subindo sobre os telhados de Sakura-no-Machi.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: 'O festival está acontecendo no parque. Talvez valha a pena ver de perto — sem deixar de olhar para trás.' }
          : {
              speaker: 'yandere',
              expr: 'happy',
              text: `Trouxe duas lanternas de papel só para nós. Eu já escrevi o meu desejo nas duas — você sabe qual é.`,
            },
      ],
    };
  }

  if (day === 20) {
    const exclusiveByEnding: Record<EndingId, string> = {
      liberdade: `Vinte dias fora. No fundo da mochila apareceu uma foto nova sua caminhando perto do Konbini — tirada hoje.`,
      voce_tambem_ama: `Vinte dias inteiros desde que você disse que também me amava, ${p}. Guardei a gravação dessa tarde em três lugares diferentes.`,
      meu_mundo: `Você é mesmo o meu mundo inteiro, ${p}. Vinte dias em que nenhuma voz externa conseguiu entrar entre nós.`,
      segredo: `Vinte dias guardando juntos o segredo de Aoba. O passado deixou de assombrar quando passou a pertencer aos dois.`,
      ate_a_morte: `Vinte dias do nosso voto eterno. Troquei a fita do pulso por um laço mais firme — para nunca desatar.`,
      obsessao: `Vinte dias sob o meu cuidado, ${p}. Você já quase não pergunta por que a porta continua trancada à noite.`,
      desaparecido: `Vinte dias depois do cartaz de desaparecido. Nem o vento traz mais seu nome pela rua.`,
      nunca_longe: `Vinte dias e eu nunca dormi longe da sua janela. Você aprendeu a sentir quando estou olhando.`,
      verdadeiro: `Vinte dias depois da verdade de 04/14. A máscara finalmente desapareceu para sempre entre nós.`,
    };
    return {
      title: 'Evento Exclusivo do Final',
      badge: 'Marco · Dia 20',
      lines: [
        { speaker: 'narrator', text: `O vigésimo dia traz o peso exato de ${ENDINGS[endingId].title}.` },
        category === 'freedom'
          ? { speaker: 'protagonist', text: exclusiveByEnding[endingId] }
          : { speaker: 'yandere', expr: 'obsessed', text: exclusiveByEnding[endingId] },
      ],
    };
  }

  if (day === 24 || day === 25) {
    return {
      title: day === 24 ? 'Véspera de Natal' : 'Natal em Sakura-no-Machi',
      badge: day === 24 ? 'Natal · Dia 24' : 'Natal · Dia 25',
      lines: [
        {
          speaker: 'narrator',
          text: 'Luzinhas quentes refletem no vidro frio da janela. Um pequeno pacote embrulhado com fita vermelha espera sobre a mesa.',
        },
        category === 'freedom'
          ? { speaker: 'protagonist', text: 'Feliz Natal... pelo menos este ano o presente não tem bilhete sem assinatura. Ou será que tem?' }
          : {
              speaker: 'yandere',
              expr: 'happy',
              text: `Feliz Natal, ${p}! Meu único pedido já está sentado na minha frente — então eu trouxe lembranças antigas para celebrarmos juntos.`,
            },
      ],
    };
  }

  if (day === 30) {
    return {
      title: 'Um Mês Completo',
      badge: 'Marco · Dia 30',
      lines: [
        { speaker: 'narrator', text: 'Trinta dias inteiros gravados no Diário. A partir de agora, o calendário continua aberto indefinidamente.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: `Trinta dias reconstruindo a própria vida. Ainda olho por cima do ombro às vezes... mas hoje a estação parece minha.` }
          : {
              speaker: 'yandere',
              expr: category === 'prison' ? 'obsessed' : 'happy',
              text:
                category === 'prison'
                  ? `Um mês perfeito, ${p}. Nenhum atraso, nenhuma fuga, nenhuma despedida. Vamos continuar para sempre.`
                  : `Um mês inteiro sendo só nós dois, ${p}. Eu nunca fui tão feliz em toda a minha vida — e só está começando.`,
            },
      ],
    };
  }

  if (day === 31 || day === 32) {
    return {
      title: day === 31 ? 'Véspera de Ano-Novo' : 'Ano-Novo',
      badge: `Festa · Dia ${day}`,
      lines: [
        { speaker: 'narrator', text: 'Os sinos do templo distante soam através da noite fria.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: 'Mais um ano começa. Quero escrever meu próprio caminho sem medo.' }
          : {
              speaker: 'yandere',
              expr: 'obsessed',
              text: `${y} encosta a testa na sua. “Mais um ano inteiro em que o primeiro nome que você vai ouvir é o meu, ${p}.”`,
            },
      ],
    };
  }

  return null;
}

// ============================================================================
// 3. INTERACTIVE HOUSE OBJECTS (16 REAL 3D OBJECTS)
// ============================================================================

export type HouseObjectId =
  | 'fridge'
  | 'stove'
  | 'tv'
  | 'sofa'
  | 'bed'
  | 'computer'
  | 'mirror'
  | 'wardrobe'
  | 'window'
  | 'door'
  | 'cabinet'
  | 'drawers'
  | 'turntable'
  | 'photos'
  | 'candles'
  | 'plants';

export interface HouseInteractable {
  id: HouseObjectId;
  location: LocationId;
  label: string;
  sublabel: string;
  pos: [number, number, number];
  category: 'kitchen' | 'living' | 'bedroom' | 'memory' | 'exit';
  animHint: string;
  memoryId?: string;
}

export const HOUSE_INTERACTABLES: HouseInteractable[] = [
  // YANDERE HOME (all 16 real interactive objects distributed across room bounds)
  { id: 'fridge', location: 'yandere_home', label: 'Geladeira', sublabel: 'Preparar / Conferir', pos: [-4.1, 0, -0.4], category: 'kitchen', animHint: 'Luz fria interna acende', memoryId: 'house_fridge' },
  { id: 'stove', location: 'yandere_home', label: 'Fogão', sublabel: 'Cozinhar / Café', pos: [-3.9, 0, -1.6], category: 'kitchen', animHint: 'Vapor quente sobe da panela', memoryId: 'house_stove' },
  { id: 'tv', location: 'yandere_home', label: 'Televisão', sublabel: 'Assistir juntos', pos: [-1.6, 0, -3.5], category: 'living', animHint: 'Brilho suave ilumina o tapete', memoryId: 'house_tv' },
  { id: 'sofa', location: 'yandere_home', label: 'Sofá', sublabel: 'Sentar / Filme', pos: [-1.6, 0, 1.5], category: 'living', animHint: 'Aconchego silencioso na sala', memoryId: 'house_sofa' },
  { id: 'bed', location: 'yandere_home', label: 'Cama / Futon', sublabel: 'Dormir / Descansar', pos: [3.4, 0, -2.0], category: 'bedroom', animHint: 'Penumbra quente e travesseiros', memoryId: 'house_bed' },
  { id: 'computer', location: 'yandere_home', label: 'Computador', sublabel: 'Usar / Verificar', pos: [-4.0, 0, -2.6], category: 'bedroom', animHint: 'Tela rubra pisca devagar', memoryId: 'house_pc' },
  { id: 'mirror', location: 'yandere_home', label: 'Espelho', sublabel: 'Encarar reflexo', pos: [4.4, 0, 0.35], category: 'memory', animHint: 'Reflexo duplo no vidro escuro', memoryId: 'house_mirror' },
  { id: 'wardrobe', location: 'yandere_home', label: 'Guarda-roupa', sublabel: 'Abrir / Organizar', pos: [4.2, 0, 2.2], category: 'bedroom', animHint: 'Roupas alinhadas por cor', memoryId: 'house_wardrobe' },
  { id: 'window', location: 'yandere_home', label: 'Janela', sublabel: 'Olhar lá fora', pos: [0.0, 0, -4.5], category: 'exit', animHint: 'Cortina balança com o ar', memoryId: 'house_window' },
  { id: 'door', location: 'yandere_home', label: 'Porta Principal', sublabel: 'Conferir tranca', pos: [0.0, 0, 4.9], category: 'exit', animHint: 'Som metálico da fechadura', memoryId: 'house_door' },
  { id: 'cabinet', location: 'yandere_home', label: 'Armários', sublabel: 'Abrir / Guardar', pos: [-2.7, 0, 3.3], category: 'kitchen', animHint: 'Xícaras alinhadas com cuidado', memoryId: 'house_cabinet' },
  { id: 'drawers', location: 'yandere_home', label: 'Gavetas', sublabel: 'Organizar / Procurar', pos: [2.5, 0, 3.3], category: 'memory', animHint: 'Cartas e fitas organizadas', memoryId: 'house_drawers' },
  { id: 'turntable', location: 'yandere_home', label: 'Vitrola', sublabel: 'Ouvir música / Dançar', pos: [-4.1, 0, 1.3], category: 'living', animHint: 'Disco gira em valsa lenta', memoryId: 'house_turntable' },
  { id: 'photos', location: 'yandere_home', label: 'Mural de Fotografias', sublabel: 'Ver lembranças', pos: [0.0, 0, -3.9], category: 'memory', animHint: 'Polaroids antigas e novas', memoryId: 'house_photos' },
  { id: 'candles', location: 'yandere_home', label: 'Velas', sublabel: 'Acender / Apagar', pos: [3.8, 0, -3.5], category: 'bedroom', animHint: 'Chama alaranjada tremula', memoryId: 'house_candles' },
  { id: 'plants', location: 'yandere_home', label: 'Plantas', sublabel: 'Regar / Cuidar', pos: [3.8, 0, 3.7], category: 'living', animHint: 'Folhas úmidas brilham sob a luz', memoryId: 'house_plants' },
];

export const PLAYER_HOME_INTERACTABLES: HouseInteractable[] = [
  { id: 'bed', location: 'player_home', label: 'Cama', sublabel: 'Dormir / Descansar', pos: [-3.2, 0, -2.0], category: 'bedroom', animHint: 'Noite tranquila no quarto', memoryId: 'house_bed' },
  { id: 'window', location: 'player_home', label: 'Janela do Quarto', sublabel: 'Observar a rua', pos: [-3.4, 0, -0.4], category: 'exit', animHint: 'Vento frio da rua', memoryId: 'house_window' },
  { id: 'computer', location: 'player_home', label: 'Escrivaninha / PC', sublabel: 'Usar / Escrever', pos: [2.2, 0, -2.0], category: 'bedroom', animHint: 'Luz azul da tela', memoryId: 'house_pc' },
  { id: 'wardrobe', location: 'player_home', label: 'Armário', sublabel: 'Abrir / Organizar', pos: [3.4, 0, 1.8], category: 'bedroom', animHint: 'Roupas dobradas', memoryId: 'house_wardrobe' },
  { id: 'mirror', location: 'player_home', label: 'Espelho', sublabel: 'Olhar reflexo', pos: [-1.2, 0, -3.2], category: 'memory', animHint: 'Silêncio no reflexo', memoryId: 'house_mirror' },
  { id: 'photos', location: 'player_home', label: 'Fotografias', sublabel: 'Lembranças', pos: [0.4, 0, -3.2], category: 'memory', animHint: 'Fotos guardadas', memoryId: 'house_photos' },
];

export function getHouseObjectsForLocation(loc: LocationId): HouseInteractable[] {
  if (loc === 'yandere_home') return HOUSE_INTERACTABLES;
  if (loc === 'player_home') return PLAYER_HOME_INTERACTABLES;
  return [];
}

export function buildHouseObjectDialogue(params: {
  obj: HouseInteractable;
  endingId: EndingId;
  category: AfterlifeCategory;
  protagName: string;
  yandereName: string;
  day: number;
  timePeriod: TimePeriod;
  rainy: boolean;
  resistanceScore: number;
}): {
  nodes: Record<string, DialogueNode & { bondDelta?: number; defianceDelta?: number; emotion?: YandereExpression; memTitle?: string; memCat?: MemoryCategory; silentResist?: number }>;
  startId: string;
} {
  const { obj, endingId, category, protagName: p, yandereName: y, day, rainy, resistanceScore } = params;

  const summaries: Record<HouseObjectId, { narrator: string; yandereRomantic: string; yanderePrison: string; freedom: string; optA: string; optB: string }> = {
    fridge: {
      narrator: 'A porta da geladeira abre com um sopro frio: frutas cortadas, chá gelado e marmitas etiquetadas com a data de hoje.',
      yandereRomantic: `Separei morangos frescos para você, ${p}. Quer fazer um lanche comigo ou prefere que eu prepare?`,
      yanderePrison: `Não precisa escolher o que beber, ${p}. Eu já separei o seu copo na temperatura certa.`,
      freedom: 'A geladeira está meio vazia, mas pela primeira vez tudo lá dentro foi comprado por você.',
      optA: 'Dividir as frutas com ela',
      optB: 'Pegar água e fechar devagar',
    },
    stove: {
      narrator: 'O fogão aquece rápido enquanto o aroma de café passado e missô se espalha pelo cômodo.',
      yandereRomantic: `Adoro cozinhar ao seu lado assim, ${p}. Segura a colher enquanto eu provo o tempero.`,
      yanderePrison: `Senta na mesa e espera — você não precisa mexer em nada quente sem eu decidir.`,
      freedom: 'Você prepara um café simples no silêncio da manhã. O cheiro traz uma calma rara.',
      optA: 'Cozinhar juntos com carinho',
      optB: 'Fazer apenas um café silencioso',
    },
    tv: {
      narrator: 'A televisão liga com um estalo baixo, projetando cores suaves sobre o tapete.',
      yandereRomantic: `Escolhi um filme antigo só para gente assistir abraçados no sofá, ${p}.`,
      yanderePrison: `Deixei no canal que eu gosto — as notícias lá fora só deixam a sua cabeça inquieta.`,
      freedom: 'O noticiário local fala do clima em Sakura-no-Machi. Nenhum nome conhecido na tela — por enquanto.',
      optA: 'Assistir ao filme abraçados',
      optB: 'Ficar em silêncio olhando a tela',
    },
    sofa: {
      narrator: 'O sofá macio afunda com o peso dos dois sob a meia-luz.',
      yandereRomantic: `Deita a cabeça no meu ombro, ${p}. Não precisa dizer nada — só fica aqui comigo.`,
      yanderePrison: `Senta exatamente ao meu lado. Quando você encosta na ponta, parece que quer fugir.`,
      freedom: 'Você descansa um instante. O silêncio parece mais leve quando é escolha sua.',
      optA: 'Abraçá-la com força',
      optB: 'Conversar sobre o dia',
    },
    bed: {
      narrator: 'Os travesseiros macios e a coberta escura convidam ao descanso no fim do dia.',
      yandereRomantic: `Adoro quando você dorme perto o bastante para eu ouvir seu coração, ${p}.`,
      yanderePrison: `Já está na hora de fechar os olhos, ${p}. Eu vou ficar olhando até você pegar no sono.`,
      freedom: 'A cama parece segura hoje. Mesmo assim, você confere a janela antes de deitar.',
      optA: 'Dormir abraçados até amanhecer',
      optB: 'Conversar antes de dormir',
    },
    computer: {
      narrator: 'O monitor acende mostrando pastas organizadas por data — fotos antigas, diários e músicas salvas.',
      yandereRomantic: `Só guardo nossas lembranças aqui, ${p}. Quer ver a pasta do primeiro dia em Sakura-no-Machi?`,
      yanderePrison: `A senha continua sendo a minha. Você não precisa mandar mensagem para ninguém lá fora.`,
      freedom: 'Seu e-mail está limpo... exceto por uma mensagem sem assunto com a data 04/14.',
      optA: 'Rever as fotos com ela',
      optB: 'Fechar a tela rapidamente',
    },
    mirror: {
      narrator: 'O espelho alto reflete o ambiente com nitidez fria, duplicando cada detalhe da luz.',
      yandereRomantic: `Olha como a gente combina até no reflexo, ${p}. Parece que sempre pertencemos à mesma cena.`,
      yanderePrison: `Não desvia o olhar do espelho. Quero que você veja quem cuida de você todos os dias.`,
      freedom: 'Seu rosto parece menos cansado hoje. Atrás de você no reflexo... há apenas a parede vazia.',
      optA: 'Sorrir para o reflexo junto dela',
      optB: 'Encarar em silêncio',
    },
    wardrobe: {
      narrator: 'As portas do guarda-roupa revelam casacos e camisas pendurados em ordem impecável.',
      yandereRomantic: `Organizei suas roupas favoritas junto com as minhas. Quer trocar de roupa antes do passeio?`,
      yanderePrison: `Eu já deixei separado o que você vai vestir hoje. Não precisa escolher nada.`,
      freedom: 'Pela primeira vez em semanas, você escolhe o próprio casaco sem ninguém opinar.',
      optA: 'Deixar ela escolher o casaco',
      optB: 'Arrumar as peças em silêncio',
    },
    window: {
      narrator: rainy
        ? 'Gotas contínuas escorrem pelo vidro embaçado enquanto a rua brilha abaixo.'
        : 'A luz do céu corta a cortina e desenha listras suaves no chão.',
      yandereRomantic: `É tão bom olhar o mundo lá fora com você seguro aqui dentro, ${p}.`,
      yanderePrison:
        resistanceScore >= 40
          ? `Você passa tempo demais nessa janela, ${p}. Fecha a cortina antes que eu resolva pregar a madeira.`
          : `Pode olhar pela cortina só um minuto — mas sempre ao meu lado.`,
      freedom: 'O vento entra livre pela janela aberta. Você respira fundo, aproveitando o silêncio.',
      optA: 'Observar a paisagem de mãos dadas',
      optB: 'Afastar um pouco a cortina',
    },
    door: {
      narrator: 'A porta principal permanece fechada, com o trinco brilhando sob a lâmpada do corredor.',
      yandereRomantic: `A gente só sai quando você quiser passear comigo, ${p}. Quer dar uma volta lá fora?`,
      yanderePrison: `Nem tenta girar a maçaneta agora. A chave fica no meu bolso — pelo seu próprio bem.`,
      freedom: 'A porta destranca com um clique suave. Você pode ir a qualquer lugar de Sakura-no-Machi.',
      optA: 'Pedir para passear juntos',
      optB: 'Testar o trinco devagar',
    },
    cabinet: {
      narrator: 'Dentro dos armários há xícaras de porcelana, chás aromáticos e um pequeno caderno com anotações de receitas.',
      yandereRomantic: `Escrevi todas as comidas que vi você elogiar algum dia. Qual quer que eu faça amanhã?`,
      yanderePrison: `Feche o armário — eu mesma decido quando e o que vamos comer.`,
      freedom: 'Tudo organizado no seu próprio ritmo. Um pacote de biscoito favorito traz leve conforto.',
      optA: 'Escolher um chá especial',
      optB: 'Fechar o armário com calma',
    },
    drawers: {
      narrator: 'Na gaveta há fitas vermelhas, cartas dobradas, fotos reveladas e um chaveiro antigo.',
      yandereRomantic: `Essas são todas as cartinhas que nunca tive coragem de entregar antes, ${p}. Quer ler uma?`,
      yanderePrison: `Você está mexendo onde não devia. Guarde as cartas no mesmo lugar em que estavam.`,
      freedom: 'Você encontra um bilhete antigo seu com uma lista de coisas que sempre quis fazer.',
      optA: 'Ler uma carta com carinho',
      optB: 'Fechar a gaveta depressa',
    },
    turntable: {
      narrator: 'A agulha desce sobre o vinil preto e uma melodia lenta preenche o ar com chiado nostálgico.',
      yandereRomantic: `Segura a minha mão, ${p}. Quero dançar essa música devagar até a sala ficar quente.`,
      yanderePrison: `Hoje vamos ouvir a valsa que eu escolhi. Acompanhe o meu passo sem discutir.`,
      freedom: 'Uma música suave ecoa sem pressa. Por alguns minutos o passado parece distante.',
      optA: 'Dançar colados ao som do vinil',
      optB: 'Ouvir sentado em silêncio',
    },
    photos: {
      narrator: 'O mural mistura fotos antigas da escola com Polaroids novas tiradas no pós-final.',
      yandereRomantic: `Cada foto aqui prova o quanto a nossa história cresceu, ${p}. Vamos tirar mais uma hoje?`,
      yanderePrison: `Não importa o quanto você olhe para as fotos velhas — agora só existem as que eu tirei aqui.`,
      freedom: 'Você guarda somente as fotos que trazem boas lembranças de Kenji e Mei.',
      optA: 'Tirar mais uma foto juntos',
      optB: 'Observar as datas nas fotos',
    },
    candles: {
      narrator: 'As velas aromáticas criam pequenas auréolas douradas ao redor do quarto.',
      yandereRomantic: `Esse cheiro de baunilha e chuva deixa tudo mais íntimo entre nós dois, ${p}.`,
      yanderePrison: `Deixo as velas acesas porque gosto de ver cada movimento seu à noite.`,
      freedom: 'Uma vela simples traz luz quente sem nenhum peso obsessivo.',
      optA: 'Acender todas as velas juntos',
      optB: 'Deixar apenas uma chama baixa',
    },
    plants: {
      narrator: 'Os vasos junto ao canto guardam pequenas folhas verdes e uma camélia vermelha recém-aberta.',
      yandereRomantic: `Cuidar dessas plantas com você faz a casa parecer viva de verdade, ${p}.`,
      yanderePrison: `Já reguei cedo. Tudo que fica aqui dentro cresce no ritmo que eu cuido.`,
      freedom: 'Você rega a pequena planta no parapeito. É bom ter algo crescendo em liberdade.',
      optA: 'Regar as plantas junto dela',
      optB: 'Observar a flor vermelha',
    },
  };

  const s = summaries[obj.id];
  const memCat: MemoryCategory =
    obj.category === 'memory' ? 'historia' : obj.id === 'photos' ? 'foto' : obj.id === 'drawers' ? 'carta' : 'atividade';

  if (category === 'freedom') {
    return {
      startId: 'n1',
      nodes: {
        n1: {
          id: 'n1',
          speaker: 'narrator',
          text: `${s.narrator} (${obj.animHint})`,
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'protagonist',
          text: s.freedom,
          memTitle: `${obj.label} (Dia ${day})`,
          memCat,
        },
      },
    };
  }

  if (category === 'prison') {
    const resistanceBump = obj.id === 'door' || obj.id === 'window' || obj.id === 'computer' || obj.id === 'drawers' ? 1 : 0;
    return {
      startId: 'n1',
      nodes: {
        n1: {
          id: 'n1',
          speaker: 'narrator',
          text: `${s.narrator} (${obj.animHint})`,
          nextNodeId: 'n2',
        },
        n2: {
          id: 'n2',
          speaker: 'yandere',
          text: s.yanderePrison,
          emotion: resistanceBump ? 'cold' : 'obsessed',
          silentResist: resistanceBump,
          memTitle: `${obj.label} — sob controle dela (Dia ${day})`,
          memCat,
        },
      },
    };
  }

  // Romantic / obsessive interactive
  return {
    startId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'narrator',
        text: `${s.narrator} (${obj.animHint})`,
        nextNodeId: 'n2',
      },
      n2: {
        id: 'n2',
        speaker: 'yandere',
        text: endingId === 'segredo' && obj.id === 'drawers'
          ? `Promete que aquelas cartas de Aoba vão ficar sempre aqui com a gente, ${p}?`
          : s.yandereRomantic,
        choices: [
          { id: 'c_a', label: s.optA, nextNodeId: 'n_a' },
          { id: 'c_b', label: s.optB, nextNodeId: 'n_b' },
        ],
      },
      n_a: {
        id: 'n_a',
        speaker: 'yandere',
        text: `Obrigada, ${p}... momentos assim fazem valer cada segundo que esperei por você.`,
        bondDelta: 6,
        defianceDelta: -3,
        emotion: 'happy',
        memTitle: `${obj.label} com ${y} (Dia ${day})`,
        memCat,
      },
      n_b: {
        id: 'n_b',
        speaker: 'yandere',
        text: `Tudo bem... mesmo quieto, eu gosto só de saber que você está logo aqui na minha frente.`,
        bondDelta: 1,
        defianceDelta: obj.id === 'door' || obj.id === 'window' ? 5 : 1,
        emotion: obj.id === 'door' || obj.id === 'window' ? 'hollow' : 'obsessed',
        memTitle: `${obj.label} em silêncio (Dia ${day})`,
        memCat,
      },
    },
  };
}

// ============================================================================
// 4. DECORATION SYSTEM (REAL 3D VISUAL EFFECTS)
// ============================================================================

export type DecorSlot = 'curtain' | 'rug' | 'lighting' | 'lamp' | 'painting' | 'furniture' | 'collectible';

export interface DecorState {
  curtain: string;
  rug: string;
  lighting: string;
  lamp: string;
  painting: string;
  furniture: string;
  collectible: string;
}

export interface DecorOption {
  id: string;
  label: string;
  color: string;
  secondary?: string;
  description: string;
}

export const DECOR_OPTIONS: Record<DecorSlot, { title: string; items: DecorOption[] }> = {
  curtain: {
    title: 'Cortinas',
    items: [
      { id: 'crimson_velvet', label: 'Veludo Carmesim', color: '#7a1632', description: 'Pesada e dramática.' },
      { id: 'ivory_lace', label: 'Renda Marfim', color: '#e6dce0', description: 'Deixa a luz suave atravessar.' },
      { id: 'midnight_silk', label: 'Seda Azul-Noite', color: '#243154', description: 'Aconchegante e silenciosa.' },
      { id: 'sakura_mist', label: 'Névoa Sakura', color: '#e8a8bd', description: 'Toque romântico suave.' },
    ],
  },
  rug: {
    title: 'Tapetes',
    items: [
      { id: 'deep_wine', label: 'Vinho Profundo', color: '#450d1d', description: 'Clássico do santuário.' },
      { id: 'warm_cream', label: 'Creme Macio', color: '#bfb2a4', description: 'Ilumina o centro da sala.' },
      { id: 'forest_moss', label: 'Verde Musgo', color: '#233b32', description: 'Calmo e natural.' },
      { id: 'obsidian_gold', label: 'Obsidiana & Ouro', color: '#221c29', description: 'Elegância sombria.' },
    ],
  },
  lighting: {
    title: 'Iluminação Ambiente',
    items: [
      { id: 'warm_amber', label: 'Âmbar Quente', color: '#ffb082', description: 'Aconchego doméstico.' },
      { id: 'crimson_pulse', label: 'Rubro Intenso', color: '#e02849', description: 'Atmosfera obsessiva.' },
      { id: 'moon_silver', label: 'Prata Lunar', color: '#b8cde8', description: 'Noite fria e silenciosa.' },
      { id: 'rose_glow', label: 'Brilho Rosado', color: '#ff8aa8', description: 'Clima romântico.' },
    ],
  },
  lamp: {
    title: 'Luminárias',
    items: [
      { id: 'paper_lantern', label: 'Lanterna de Papel', color: '#ffe0b8', description: 'Tradicional de Sakura-no-Machi.' },
      { id: 'stained_rose', label: 'Abajur Rosé', color: '#ff96b2', description: 'Brilho suave de cabeceira.' },
      { id: 'brass_vintage', label: 'Bronze Vintage', color: '#d8ad64', description: 'Clássica e nostálgica.' },
    ],
  },
  painting: {
    title: 'Quadros & Fotografias',
    items: [
      { id: 'sakura_canvas', label: 'Cerejeiras ao Entardecer', color: '#e38ca6', description: 'Paisagem serena.' },
      { id: 'couple_wall', label: 'Mural do Casal', color: '#9e2444', description: 'Polaroids em destaque.' },
      { id: 'rainy_window', label: 'Janela Chuvosa', color: '#5c7c9e', description: 'Arte melancólica.' },
    ],
  },
  furniture: {
    title: 'Móveis & Plantas',
    items: [
      { id: 'minimal_zen', label: 'Zen Minimalista', color: '#5d4a3a', description: 'Espaço leve e limpo.' },
      { id: 'cozy_plants', label: 'Canto Botânico', color: '#3b7352', description: 'Mais vasos e folhas verdes.' },
      { id: 'ribbon_shrine', label: 'Fitas & Velas', color: '#b81d38', description: 'Decoração marcada por ela.' },
    ],
  },
  collectible: {
    title: 'Colecionáveis',
    items: [
      { id: 'glass_chime', label: 'Sino de Vento', color: '#9fd8f0', description: 'Presente de verão.' },
      { id: 'red_ribbon_box', label: 'Caixa de Fitas', color: '#c42442', description: 'Lembrança do terraço.' },
      { id: 'star_jar', label: 'Pote de Estrelas', color: '#f2d38a', description: 'Dobraduras com desejos.' },
    ],
  },
};

export function getForcedPrisonDecor(endingId: EndingId): DecorState {
  if (endingId === 'ate_a_morte') {
    return {
      curtain: 'crimson_velvet',
      rug: 'deep_wine',
      lighting: 'crimson_pulse',
      lamp: 'stained_rose',
      painting: 'couple_wall',
      furniture: 'ribbon_shrine',
      collectible: 'red_ribbon_box',
    };
  }
  if (endingId === 'obsessao') {
    return {
      curtain: 'crimson_velvet',
      rug: 'obsidian_gold',
      lighting: 'rose_glow',
      lamp: 'stained_rose',
      painting: 'couple_wall',
      furniture: 'ribbon_shrine',
      collectible: 'red_ribbon_box',
    };
  }
  if (endingId === 'desaparecido') {
    return {
      curtain: 'midnight_silk',
      rug: 'deep_wine',
      lighting: 'moon_silver',
      lamp: 'paper_lantern',
      painting: 'rainy_window',
      furniture: 'minimal_zen',
      collectible: 'star_jar',
    };
  }
  if (endingId === 'nunca_longe') {
    return {
      curtain: 'midnight_silk',
      rug: 'obsidian_gold',
      lighting: 'crimson_pulse',
      lamp: 'brass_vintage',
      painting: 'couple_wall',
      furniture: 'ribbon_shrine',
      collectible: 'glass_chime',
    };
  }
  return {
    curtain: 'crimson_velvet',
    rug: 'deep_wine',
    lighting: 'crimson_pulse',
    lamp: 'brass_vintage',
    painting: 'couple_wall',
    furniture: 'ribbon_shrine',
    collectible: 'red_ribbon_box',
  };
}

export function getDefaultDecor(endingId: EndingId): DecorState {
  const cat = AFTERLIFE_CATEGORY_BY_ENDING[endingId];
  if (cat === 'prison') return getForcedPrisonDecor(endingId);
  if (cat === 'freedom') {
    return {
      curtain: 'ivory_lace',
      rug: 'forest_moss',
      lighting: 'warm_amber',
      lamp: 'paper_lantern',
      painting: 'sakura_canvas',
      furniture: 'cozy_plants',
      collectible: 'glass_chime',
    };
  }
  return {
    curtain: 'sakura_mist',
    rug: 'warm_cream',
    lighting: 'rose_glow',
    lamp: 'stained_rose',
    painting: 'sakura_canvas',
    furniture: 'cozy_plants',
    collectible: 'star_jar',
  };
}

export function resolveDecorColors(decor: DecorState): {
  curtainHex: string;
  rugHex: string;
  lightHex: string;
  lampHex: string;
  extraPlants: boolean;
  extraRibbons: boolean;
} {
  const find = (slot: DecorSlot, id: string) =>
    DECOR_OPTIONS[slot].items.find((i) => i.id === id) ?? DECOR_OPTIONS[slot].items[0];
  return {
    curtainHex: find('curtain', decor.curtain).color,
    rugHex: find('rug', decor.rug).color,
    lightHex: find('lighting', decor.lighting).color,
    lampHex: find('lamp', decor.lamp).color,
    extraPlants: decor.furniture === 'cozy_plants',
    extraRibbons: decor.furniture === 'ribbon_shrine',
  };
}

// ============================================================================
// 5. PERSISTENT MEMORIES SYSTEM
// ============================================================================

export type MemoryCategory =
  | 'foto'
  | 'carta'
  | 'presente'
  | 'conversa'
  | 'evento'
  | 'historia'
  | 'data'
  | 'atividade';

export interface MemoryRecord {
  id: string;
  day: number;
  hour: string;
  category: MemoryCategory;
  title: string;
  detail: string;
}

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  foto: 'Foto',
  carta: 'Carta',
  presente: 'Presente',
  conversa: 'Conversa',
  evento: 'Evento',
  historia: 'História',
  data: 'Data Especial',
  atividade: 'Atividade',
};

// ============================================================================
// 6. EXPANDED PHONE MESSAGES, CALLS, PHOTOS & NOTES FOR ALL 9 ENDINGS
// ============================================================================

export function buildAfterlifePhoneDayUpdate(params: {
  day: number;
  hour: string;
  endingId: EndingId;
  category: AfterlifeCategory;
  protagName: string;
  yandereName: string;
  resistanceScore: number;
  existingMsgIds: string[];
  existingCallIds: string[];
  existingPhotoIds: string[];
}): {
  newMessages: PhoneMessage[];
  newCalls: PhoneCall[];
  newPhotos: PhonePhoto[];
  newNotes: ClueNote[];
} {
  const { day, hour, endingId, category, protagName: p, yandereName: y, resistanceScore, existingMsgIds, existingCallIds, existingPhotoIds } = params;
  const newMessages: PhoneMessage[] = [];
  const newCalls: PhoneCall[] = [];
  const newPhotos: PhonePhoto[] = [];
  const newNotes: ClueNote[] = [];

  const msgId = `exp_msg_${endingId}_d${day}`;
  if (!existingMsgIds.includes(msgId)) {
    const endingMsgPool: Record<EndingId, string[]> = {
      liberdade: [
        `Ei ${p}, tá tudo tranquilo hoje? Passa na estação mais tarde se quiser conversar.`,
        `Desculpa incomodar, mas alguém deixou um guarda-chuva vermelho igual ao dela no Konbini.`,
        `A Mei mandou avisar que a Biblioteca fechou mais cedo hoje. Fica atento, beleza?`,
        `[Número Desconhecido] Você corta o cabelo mais bonito quando está sorrindo assim.`,
      ],
      voce_tambem_ama: [
        `Bom dia, meu amor! Guardei um docinho de morango no seu prato antes mesmo de você acordar.`,
        `Você disse “eu também te amo” ontem... ainda estou sorrindo só de lembrar.`,
        `Que tal assistirmos um filme hoje à noite ou dançar na vitrola?`,
      ],
      meu_mundo: [
        `Não consigo parar de pensar em você mesmo estando no mesmo quarto. Você é mesmo meu mundo inteiro.`,
        `Se você se sentir sozinho por um segundo, me chama — eu apareço na mesma hora.`,
        `Hoje o céu tá bonito, mas nada se compara a ficar dentro de casa com você.`,
      ],
      segredo: [
        `Você ainda pensa no que viu no arquivo de Aoba? Obrigada por não contar para ninguém.`,
        `Guardei uma foto antiga minha na gaveta — talvez hoje eu mostre mais um pedaço do passado.`,
        `A Mei não ligou mais esta semana. Acho que agora podemos respirar em paz juntos.`,
      ],
      ate_a_morte: [
        `Lembrete do dia: nem o tempo, nem a distância, nem a própria morte vão soltar as nossas mãos.`,
        `Conferi a fita vermelha do nosso voto hoje cedo. Continua intacta.`,
        `Preparei sua xícara preferida. Vem sentar comigo às 15:00 — sem atraso.`,
      ],
      obsessao: [
        `Bom dia, querido. Hoje já planejei toda a nossa rotina para você não precisar se preocupar.`,
        `Vi que você mexeu na tela do celular cedo. Quem poderia ser mais importante que nós dois?`,
        `A porta está trancada com carinho. Aproveita o café antes que esfrie.`,
      ],
      desaparecido: [
        `Os jornais pararam de falar da busca hoje. Viu como o mundo segue rápido quando ninguém lembra?`,
        `Mais um dia tranquilo longe daquela confusão. Seu quarto aqui está sempre arrumadinho.`,
        `Se alguém perguntar algum dia, você simplesmente nunca sumiu — só voltou para mim.`,
      ],
      nunca_longe: [
        `Gosto da camisa que você vestiu hoje. Ficou ótima na luz da janela.`,
        `Você esqueceu de apagar a luz da sala ontem à noite — não precisa se preocupar, eu cuido.`,
        `Mesmo quando você vai ao parque sozinho, nunca está realmente longe de mim.`,
      ],
      verdadeiro: [
        `Mais um dia desde 04/14. Ainda lembro cada rua onde te esperei naquele outono.`,
        `Agora que você conhece a origem de tudo, cada gesto meu faz mais sentido, não é?`,
        `Separei uma memória antiga no Diário para conversarmos esta noite.`,
      ],
    };

    const pool = endingMsgPool[endingId];
    const text = pool[(day - 1) % pool.length];
    const isKenji = endingId === 'liberdade' && day % 2 === 1;
    newMessages.push({
      id: msgId,
      senderId: isKenji ? 'kenji' : endingId === 'liberdade' ? 'system' : 'yandere',
      senderName: isKenji ? 'Kenji Watanabe' : endingId === 'liberdade' ? 'Número Desconhecido' : y,
      text: resistanceScore >= 50 && category === 'prison'
        ? `Você anda inquieto demais hoje, ${p}. Não precisa procurar ninguém — já apaguei as notificações desnecessárias.`
        : text,
      timestamp: hour,
      read: false,
      threadId: isKenji ? 'fr_kenji' : endingId === 'liberdade' ? 'fr_unk' : `af_${endingId}`,
      replyOptions:
        category === 'prison'
          ? undefined
          : isKenji
          ? [
              { id: 'r_ok', label: 'Agradecer', playerReply: 'Valeu, Kenji. Te aviso qualquer coisa.', followUp: 'Combinado! Qualquer sinal estranho, me liga.' },
              { id: 'r_meet', label: 'Marcar conversa', playerReply: 'Me encontra perto da estação amanhã.', followUp: 'Fechado. Não anda sozinho à noite.' },
            ]
          : endingId === 'liberdade'
          ? undefined
          : [
              { id: 'r_sweet', label: 'Responder com carinho', playerReply: 'Obrigado. Vou passar esse tempo com você.', followUp: 'Aiii... já estou com um sorriso enorme esperando você!' },
              { id: 'r_cold', label: 'Responder breve', playerReply: 'Entendi. Só preciso de alguns minutos.', followUp: 'Tudo bem... mas não me deixe esperando tempo demais.' },
            ],
    });
  }

  // Incoming / Missed calls on milestone days & high resistance
  const callTrigger = day === 2 || day === 7 || day === 10 || day === 14 || day === 20 || day === 25 || day === 30 || (category === 'prison' && resistanceScore >= 45);
  const callId = `exp_call_${endingId}_d${day}`;
  if (callTrigger && !existingCallIds.includes(callId)) {
    newCalls.push({
      id: callId,
      callerId: category === 'freedom' ? 'kenji' : 'yandere',
      callerName: category === 'freedom' ? 'Kenji Watanabe' : y,
      title: category === 'freedom' ? `Checagem · Dia ${day}` : resistanceScore >= 45 ? `Voz tensa · Dia ${day}` : `Chamada especial · Dia ${day}`,
      answered: false,
      missed: false,
      transcript:
        category === 'freedom'
          ? [
              { speaker: 'Kenji', line: `E aí ${p}! Só ligando para saber como você está neste Dia ${day}.` },
              { speaker: p, line: 'Estou respirando melhor. Obrigado por não sumir.' },
              { speaker: 'Kenji', line: 'A qualquer hora, parceiro. Se notar alguém te seguindo, vai direto pro Oficial Sato.' },
            ]
          : [
              { speaker: y, line: `Alô, ${p}... só queria ouvir você dizer que está perto de mim no Dia ${day}.` },
              { speaker: p, line: category === 'prison' ? '...' : 'Estou aqui.' },
              { speaker: y, line: category === 'prison' ? 'Não fica em silêncio — eu já sei exatamente em qual cômodo você está.' : 'Obrigada. Nunca mais vou precisar ligar para saber onde você está.' },
            ],
    });
  }

  // Received photo milestones using real existing ending artwork
  const photoId = `exp_ph_${endingId}_d${day}`;
  if ((day === 1 || day === 5 || day === 14 || day === 20 || day === 30) && !existingPhotoIds.includes(photoId)) {
    const def = ENDINGS[endingId];
    newPhotos.push({
      id: photoId,
      title: day === 1 ? def.title : `Registro · Dia ${day}`,
      image: def.image,
      timestamp: `Dia ${day} · ${hour}`,
      caption:
        category === 'freedom'
          ? day === 1
            ? 'Foto tirada da janela do trem quando você partiu de Sakura-no-Machi.'
            : 'Uma foto deixada sem remetente no seu celular — o ângulo parece vir do outro lado da rua.'
          : `Imagem salva na galeria oculta por ${y} para lembrar o Dia ${day}.`,
      suspicious: category === 'prison' || (category === 'freedom' && day > 1),
    });
  }

  if (day === 7 || day === 14 || day === 20 || day === 25 || day === 30) {
    const cal = getCalendarInfo(day, endingId);
    newNotes.push({
      id: `exp_note_${endingId}_d${day}`,
      title: cal.milestoneTitle ?? `Registro do Dia ${day}`,
      summary: cal.milestoneSummary ?? 'Um novo marco na vida após o final.',
      chapter: 7,
      location: category === 'freedom' ? 'station' : 'yandere_home',
      timestamp: `${cal.dateLabel} · ${hour}`,
    });
  }

  return { newMessages, newCalls, newPhotos, newNotes };
}

// ============================================================================
// 7. RARE CONDITIONAL EVENTS
// ============================================================================

export interface RareEventResult {
  id: string;
  badge: string;
  title: string;
  lines: { speaker: 'narrator' | 'yandere' | 'protagonist'; text: string; expr?: YandereExpression }[];
  memoryCategory: MemoryCategory;
}

export function rollRareEvent(
  day: number,
  timePeriod: TimePeriod,
  rainy: boolean,
  category: AfterlifeCategory,
  endingId: EndingId,
  seenIds: string[]
): RareEventResult | null {
  if (rainy && timePeriod === 'night' && !seenIds.includes(`rare_blackout_d${day}`)) {
    return {
      id: `rare_blackout_d${day}`,
      badge: 'Evento Raro · Queda de Luz',
      title: 'Apenas as velas acesas',
      memoryCategory: 'evento',
      lines: [
        { speaker: 'narrator', text: 'Um trovão sacode a vidraça e todas as lâmpadas apagam por alguns segundos. Só o brilho alaranjado das velas permanece.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: 'A luz piscou lá fora... durante o clarão do relâmpago, jurei ver uma silhueta sob a cerejeira.' }
          : {
              speaker: 'yandere',
              expr: 'obsessed',
              text: category === 'prison'
                ? 'Não se mexa no escuro. Eu já sei exatamente onde segurar o seu pulso até a energia voltar.'
                : 'Que bom que você está perto de mim quando a tempestade chega... eu acendi as velas antes mesmo de cair.',
            },
      ],
    };
  }
  if (day >= 4 && day % 6 === 0 && !seenIds.includes(`rare_knock_d${day}`)) {
    return {
      id: `rare_knock_d${day}`,
      badge: 'Evento Raro · Visita Inesperada',
      title: 'Três batidas na porta',
      memoryCategory: 'evento',
      lines: [
        { speaker: 'narrator', text: 'Três batidas calmas ecoam no corredor lá fora — ninguém anuncia o nome.' },
        category === 'freedom'
          ? { speaker: 'protagonist', text: 'Quando abro, só há um envelope com uma fita vermelha fina dobrada sobre o tapete.' }
          : {
              speaker: 'yandere',
              expr: 'cold',
              text: endingId === 'desaparecido'
                ? 'Shhh... não faz barulho. Deve ser apenas o Oficial Sato deixando outro folheto no bairro.'
                : 'Não atende. Hoje não é dia de receber visitas.',
            },
      ],
    };
  }
  return null;
}
