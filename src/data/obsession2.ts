import type {
  GameState,
  LocationId,
  NpcId,
  PhoneMessage,
  TimePeriod,
  YandereExpression,
} from '../types/game';

/**
 * SISTEMA DE OBSESSÃO 2.0
 * Seis indicadores emocionais independentes (0–100), cinco estágios
 * comportamentais (0–4), memória persistente, expressões/linguagem corporal,
 * regras dinâmicas e eventos psicológicos contextuais.
 */

export interface EmotionalAxes {
  obsession: number;       // Fixação emocional
  jealousy: number;        // Desconforto com atenção a outras pessoas
  dependency: number;      // Necessidade da presença e atenção dele
  control: number;         // Necessidade de determinar rotina e decisões
  distrust: number;        // Suspeitas de mentiras e segredos
  abandonmentFear: number; // Medo de perder o protagonista
}

export type BehaviorStage = 0 | 1 | 2 | 3 | 4;

export interface StageMeta {
  stage: BehaviorStage;
  name: string;
  shortDesc: string;
  color: string;
}

export const BEHAVIOR_STAGES: Record<BehaviorStage, StageMeta> = {
  0: { stage: 0, name: 'Estágio 0 — Afeto Normal', shortDesc: 'Gentil, tranquila, conversas naturais e discretas.', color: '#9fd8cb' },
  1: { stage: 1, name: 'Estágio 1 — Apego', shortDesc: 'Procura mais encontros, lembra detalhes e envia mensagens frequentes.', color: '#ffd28a' },
  2: { stage: 2, name: 'Estágio 2 — Ciúme', shortDesc: 'Reage a NPCs, questiona lugares visitados e muda sutilmente de expressão.', color: '#ff9468' },
  3: { stage: 3, name: 'Estágio 3 — Controle', shortDesc: 'Impõe regras, reage a promessas quebradas e persegue com mais persistência.', color: '#ff5d84' },
  4: { stage: 4, name: 'Estágio 4 — Obsessão Extrema', shortDesc: 'Diálogos exclusivos, reações intensas e comportamento imprevisível.', color: '#ff244f' },
};

export type MemoryEntryKind =
  | 'promise_made'
  | 'promise_broken'
  | 'lie_caught'
  | 'gift_accepted'
  | 'gift_rejected'
  | 'talk_important'
  | 'npc_kenji'
  | 'npc_mei'
  | 'npc_other'
  | 'distancing'
  | 'location'
  | 'event'
  | 'trust'
  | 'argument'
  | 'chase';

export interface YandereMemoryEntry {
  id: string;
  kind: MemoryEntryKind;
  chapter: number;
  timePeriod: TimePeriod | string;
  summary: string;
  location?: LocationId;
  npcId?: NpcId;
  weight: number; // 1–5 importância emocional
  timestamp: string;
}

export type FacialCueId =
  | 'natural_smile'
  | 'forced_smile'
  | 'enamored_gaze'
  | 'suspicious_gaze'
  | 'jealous_glare'
  | 'sadness'
  | 'suppressed_anger'
  | 'awkward_silence'
  | 'shifting_eyes'
  | 'tense_posture';

export interface FacialCueMeta {
  id: FacialCueId;
  label: string;
  bodyLanguage: string;
  expression3D: YandereExpression;
  maskMismatch?: boolean; // diz algo gentil enquanto o corpo revela desconforto
}

export const FACIAL_CUES: Record<FacialCueId, FacialCueMeta> = {
  natural_smile: { id: 'natural_smile', label: 'Sorriso natural', bodyLanguage: 'Ombros relaxados, olhos macios e voz leve.', expression3D: 'happy' },
  forced_smile: { id: 'forced_smile', label: 'Sorriso forçado', bodyLanguage: 'Os lábios sobem, mas os olhos permanecem imóveis.', expression3D: 'cold', maskMismatch: true },
  enamored_gaze: { id: 'enamored_gaze', label: 'Olhar apaixonado', bodyLanguage: 'Inclina levemente a cabeça e não desvia o olhar.', expression3D: 'obsessed' },
  suspicious_gaze: { id: 'suspicious_gaze', label: 'Olhar desconfiado', bodyLanguage: 'Pálpebras semicerradas medindo cada detalhe.', expression3D: 'curious', maskMismatch: true },
  jealous_glare: { id: 'jealous_glare', label: 'Expressão de ciúme', bodyLanguage: 'Aperta os dedos na saia e observa o lado oposto.', expression3D: 'jealous', maskMismatch: true },
  sadness: { id: 'sadness', label: 'Tristeza', bodyLanguage: 'Queixo baixo e respiração longa na direção da janela.', expression3D: 'hollow' },
  suppressed_anger: { id: 'suppressed_anger', label: 'Irritação contida', bodyLanguage: 'Mandíbula firme e voz excessivamente educada.', expression3D: 'cold', maskMismatch: true },
  awkward_silence: { id: 'awkward_silence', label: 'Silêncio desconfortável', bodyLanguage: 'Pausa longa demais antes de responder com calma.', expression3D: 'hollow' },
  shifting_eyes: { id: 'shifting_eyes', label: 'Mudança sutil no olhar', bodyLanguage: 'Olha rapidamente para a porta ou para o celular.', expression3D: 'curious', maskMismatch: true },
  tense_posture: { id: 'tense_posture', label: 'Alteração de postura', bodyLanguage: 'Erge o tronco de repente e encurta a distância.', expression3D: 'obsessed' },
};

export interface DynamicRuleState {
  id: string;
  label: string;
  chapter: number;
  status: 'active' | 'fulfilled' | 'broken';
  reason: string;
}

export interface BehaviorReasonEntry {
  id: string;
  chapter: number;
  summary: string;
  stageAfter: BehaviorStage;
  deltaNote: string;
}

export interface Obsession2State {
  axes: EmotionalAxes;
  stage: BehaviorStage;
  activeCue: FacialCueId;
  memories: YandereMemoryEntry[];
  rules: DynamicRuleState[];
  unlockedEvents: string[];
  reasonLog: BehaviorReasonEntry[];
  ignoredMessageCount: number;
  promisesKept: number;
  promisesBroken: number;
  lastNpcMentioned?: NpcId;
}

const clamp = (v: number): number => Math.max(0, Math.min(100, Math.round(v)));

/** Migração segura para salvamentos antigos (deriva valores iniciais coerentes). */
export function ensureObsession2(state: Pick<GameState, 'hidden' | 'flags' | 'chapter' | 'timePeriod' | 'talkedNpcs' | 'caughtCount' | 'obsession2'>): Obsession2State {
  const existing = state.obsession2;
  const baseObs = clamp(state.hidden.obsession);
  const baseJea = clamp(state.hidden.jealousy);
  const baseDis = clamp(state.hidden.distrust);

  if (existing && existing.axes) {
    // Mantém os 3 eixos legados sincronizados com state.hidden
    const synced: EmotionalAxes = {
      obsession: baseObs,
      jealousy: baseJea,
      distrust: baseDis,
      dependency: clamp(existing.axes.dependency),
      control: clamp(existing.axes.control),
      abandonmentFear: clamp(existing.axes.abandonmentFear),
    };
    const stage = computeBehaviorStage(synced);
    return {
      ...existing,
      axes: synced,
      stage,
      activeCue: existing.activeCue ?? computeFacialCue(synced, stage),
      memories: Array.isArray(existing.memories) ? existing.memories : [],
      rules: Array.isArray(existing.rules) ? existing.rules : [],
      unlockedEvents: Array.isArray(existing.unlockedEvents) ? existing.unlockedEvents : [],
      reasonLog: Array.isArray(existing.reasonLog) ? existing.reasonLog : [],
      ignoredMessageCount: existing.ignoredMessageCount ?? 0,
      promisesKept: existing.promisesKept ?? 0,
      promisesBroken: existing.promisesBroken ?? 0,
    };
  }

  const dependency = clamp(state.hidden.affectionIllusion * 0.65 + state.hidden.isolationScore * 0.35 + baseObs * 0.2);
  const control = clamp(baseObs * 0.55 + baseDis * 0.25 + (state.caughtCount ?? 0) * 10);
  const abandonmentFear = clamp(state.hidden.isolationScore * 0.4 + baseDis * 0.3 + baseJea * 0.25 + (state.flags.includes('ob_promise_broken') ? 18 : 0));

  const axes: EmotionalAxes = {
    obsession: baseObs,
    jealousy: baseJea,
    dependency,
    control,
    distrust: baseDis,
    abandonmentFear,
  };
  const stage = computeBehaviorStage(axes);

  const migratedMemories: YandereMemoryEntry[] = [];
  if (state.flags.includes('ob_promise_broken')) {
    migratedMemories.push({
      id: 'mig_prom_brk',
      kind: 'promise_broken',
      chapter: state.chapter,
      timePeriod: state.timePeriod,
      summary: 'Quebrou uma promessa de encontro marcada com ela.',
      weight: 5,
      timestamp: 'legado',
    });
  } else if (state.flags.includes('ob_promise')) {
    migratedMemories.push({
      id: 'mig_prom_ok',
      kind: 'promise_made',
      chapter: state.chapter,
      timePeriod: state.timePeriod,
      summary: 'Prometeu encontrá-la mais tarde.',
      weight: 4,
      timestamp: 'legado',
    });
  }
  for (const npc of state.talkedNpcs.slice(-4)) {
    migratedMemories.push({
      id: `mig_npc_${npc}`,
      kind: npc === 'kenji' ? 'npc_kenji' : npc === 'mei' ? 'npc_mei' : 'npc_other',
      chapter: state.chapter,
      timePeriod: state.timePeriod,
      summary: `Conversou com ${npc}.`,
      npcId: npc,
      weight: 2,
      timestamp: 'legado',
    });
  }

  return {
    axes,
    stage,
    activeCue: computeFacialCue(axes, stage),
    memories: migratedMemories,
    rules: [],
    unlockedEvents: [],
    reasonLog: [
      {
        id: 'init_ob2',
        chapter: state.chapter,
        summary: 'Perfil emocional inicializado a partir do histórico da campanha.',
        stageAfter: stage,
        deltaNote: `Estágio ${stage}`,
      },
    ],
    ignoredMessageCount: state.flags.includes('ignored_warning_call') ? 1 : 0,
    promisesKept: 0,
    promisesBroken: state.flags.includes('ob_promise_broken') ? 1 : 0,
  };
}

/** Calcula o estágio comportamental (0–4) a partir do conjunto dos 6 indicadores. */
export function computeBehaviorStage(axes: EmotionalAxes): BehaviorStage {
  const weighted =
    axes.obsession * 0.3 +
    axes.control * 0.22 +
    axes.jealousy * 0.16 +
    axes.dependency * 0.14 +
    axes.distrust * 0.1 +
    axes.abandonmentFear * 0.08;

  if (
    weighted >= 78 ||
    (axes.obsession >= 84 && (axes.control >= 68 || axes.jealousy >= 72 || axes.abandonmentFear >= 75))
  ) {
    return 4;
  }
  if (weighted >= 58 || axes.control >= 68 || (axes.obsession >= 68 && axes.distrust >= 58)) {
    return 3;
  }
  if (weighted >= 38 || axes.jealousy >= 54 || (axes.abandonmentFear >= 60 && axes.jealousy >= 35)) {
    return 2;
  }
  if (weighted >= 20 || axes.dependency >= 42 || axes.obsession >= 28) {
    return 1;
  }
  return 0;
}

/** Determina a expressão e linguagem corporal a partir dos 6 indicadores. */
export function computeFacialCue(axes: EmotionalAxes, stage: BehaviorStage): FacialCueId {
  if (axes.distrust >= 72 && axes.jealousy >= 55) return 'suppressed_anger';
  if (axes.jealousy >= 62) return 'jealous_glare';
  if (axes.distrust >= 60) return 'suspicious_gaze';
  if (axes.abandonmentFear >= 68 && axes.control < 55) return 'sadness';
  if (stage >= 4) return 'enamored_gaze';
  if (axes.control >= 60 && axes.obsession >= 50) return 'tense_posture';
  if (axes.abandonmentFear >= 48 && axes.jealousy >= 35) return 'forced_smile';
  if (axes.distrust >= 38) return 'shifting_eyes';
  if (axes.dependency >= 52) return 'enamored_gaze';
  if (stage === 0 && axes.distrust < 25) return 'natural_smile';
  return 'awkward_silence';
}

/** Aplica deltas com influências contextuais entre os 6 eixos (sempre 0–100). */
export function applyEmotionalDeltas(
  current: EmotionalAxes,
  deltas: Partial<EmotionalAxes>
): EmotionalAxes {
  const next: EmotionalAxes = {
    obsession: current.obsession + (deltas.obsession ?? 0),
    jealousy: current.jealousy + (deltas.jealousy ?? 0),
    dependency: current.dependency + (deltas.dependency ?? 0),
    control: current.control + (deltas.control ?? 0),
    distrust: current.distrust + (deltas.distrust ?? 0),
    abandonmentFear: current.abandonmentFear + (deltas.abandonmentFear ?? 0),
  };

  // Influência contextual mútua (suave e realista)
  if ((deltas.abandonmentFear ?? 0) > 0) {
    next.dependency += (deltas.abandonmentFear ?? 0) * 0.35;
    next.control += (deltas.abandonmentFear ?? 0) * 0.25;
  }
  if ((deltas.distrust ?? 0) > 0) {
    next.control += (deltas.distrust ?? 0) * 0.3;
    next.jealousy += (deltas.distrust ?? 0) * 0.2;
  }
  if ((deltas.jealousy ?? 0) > 0) {
    next.obsession += (deltas.jealousy ?? 0) * 0.25;
    next.abandonmentFear += (deltas.jealousy ?? 0) * 0.2;
  }
  if ((deltas.dependency ?? 0) > 0 && (deltas.distrust ?? 0) <= 0) {
    next.obsession += (deltas.dependency ?? 0) * 0.2;
  }
  if ((deltas.control ?? 0) > 0) {
    next.obsession += (deltas.control ?? 0) * 0.15;
  }

  return {
    obsession: clamp(next.obsession),
    jealousy: clamp(next.jealousy),
    dependency: clamp(next.dependency),
    control: clamp(next.control),
    distrust: clamp(next.distrust),
    abandonmentFear: clamp(next.abandonmentFear),
  };
}

/** Registra uma memória persistente e recalcula estágio, expressão e motivo. */
export function recordYandereMemory(
  state: GameState,
  entry: Omit<YandereMemoryEntry, 'id' | 'timestamp' | 'chapter' | 'timePeriod'>,
  axisDelta?: Partial<EmotionalAxes>,
  reasonSummary?: string
): { hidden: GameState['hidden']; obsession2: Obsession2State; yandereExpression: YandereExpression } {
  const ob = ensureObsession2(state);
  const newAxes = axisDelta ? applyEmotionalDeltas(ob.axes, axisDelta) : ob.axes;
  const newStage = computeBehaviorStage(newAxes);
  const cue = computeFacialCue(newAxes, newStage);

  const mem: YandereMemoryEntry = {
    ...entry,
    id: `ym_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    chapter: state.chapter,
    timePeriod: state.timePeriod,
    timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };

  const memories = [mem, ...ob.memories].slice(0, 120);
  const deltaEntries = axisDelta
    ? Object.entries(axisDelta)
        .filter(([, v]) => typeof v === 'number' && v !== 0)
        .map(([k, v]) => `${k} ${(v ?? 0) > 0 ? '+' : ''}${v}`)
        .join(', ')
    : '';

  const reasonLog =
    reasonSummary || newStage !== ob.stage || deltaEntries
      ? [
          {
            id: `rs_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            chapter: state.chapter,
            summary: reasonSummary ?? entry.summary,
            stageAfter: newStage,
            deltaNote: deltaEntries || `Estágio ${newStage}`,
          },
          ...ob.reasonLog,
        ].slice(0, 60)
      : ob.reasonLog;

  const updated: Obsession2State = {
    ...ob,
    axes: newAxes,
    stage: newStage,
    activeCue: cue,
    memories,
    reasonLog,
    promisesKept: ob.promisesKept + (entry.kind === 'promise_made' ? 0 : entry.kind === 'trust' && entry.summary.includes('promessa') ? 1 : 0),
    promisesBroken: ob.promisesBroken + (entry.kind === 'promise_broken' ? 1 : 0),
    lastNpcMentioned: entry.npcId ?? ob.lastNpcMentioned,
  };

  return {
    hidden: {
      ...state.hidden,
      obsession: newAxes.obsession,
      jealousy: newAxes.jealousy,
      distrust: newAxes.distrust,
    },
    obsession2: updated,
    yandereExpression: FACIAL_CUES[cue].expression3D,
  };
}

/** Regras dinâmicas baseadas nos 6 indicadores e histórico. */
export function evaluateDynamicRules(ob: Obsession2State, chapter: number): DynamicRuleState[] {
  const rules = [...ob.rules];
  const has = (id: string) => rules.some((r) => r.id === id && r.chapter === chapter);

  if (ob.ignoredMessageCount >= 1 && !has('no_ignore_msg')) {
    rules.push({
      id: 'no_ignore_msg',
      label: 'Não ignorar mensagens dela.',
      chapter,
      status: 'active',
      reason: 'Você deixou mensagens ou ligações sem resposta.',
    });
  }
  if (ob.axes.distrust >= 45 && !has('no_hide_info')) {
    rules.push({
      id: 'no_hide_info',
      label: 'Não esconder informações sobre onde esteve.',
      chapter,
      status: 'active',
      reason: 'Desconfiança elevada.',
    });
  }
  if (ob.promisesBroken >= 1 && !has('no_break_promise')) {
    rules.push({
      id: 'no_break_promise',
      label: 'Não quebrar promessas marcadas.',
      chapter,
      status: 'active',
      reason: 'Uma promessa anterior foi quebrada.',
    });
  }
  if (ob.axes.jealousy >= 52 && !has('limit_npcs')) {
    rules.push({
      id: 'limit_npcs',
      label: 'Evitar ficar tempo demais a sós com Kenji ou Mei.',
      chapter,
      status: 'active',
      reason: 'Ciúme acima do limite tolerável.',
    });
  }
  if (ob.axes.control >= 60 && !has('no_avoid_places')) {
    rules.push({
      id: 'no_avoid_places',
      label: 'Não evitar os locais combinados por ela.',
      chapter,
      status: 'active',
      reason: 'Necessidade de controle elevada.',
    });
  }
  return rules.slice(-16);
}

/** Frase contextual que demonstra memória real nas conversas. */
export function getMemoryCallout(ob: Obsession2State, protagName: string): string {
  const mem = ob.memories[0];
  if (!mem) {
    return `Hoje você pareceu mais calmo perto de mim, ${protagName}. Eu reparo em cada detalhe.`;
  }
  if (mem.kind === 'promise_broken') return `Você prometeu aparecer e não foi. Eu contei os minutos inteiros até o céu escurecer.`;
  if (mem.kind === 'lie_caught') return `Ainda lembro daquela história que você inventou... não precisa repetir agora, mas eu guardei.`;
  if (mem.kind === 'gift_rejected') return `Aquele presente que você recusou ainda está intacto no meu quarto. Talvez um dia você mude de ideia.`;
  if (mem.kind === 'gift_accepted') return `Você ainda guarda o que eu te dei? Saber disso me acalma mais do que qualquer palavra.`;
  if (mem.kind === 'npc_kenji') return `Você ficou conversando bastante com o Kenji, não foi? O que vocês tanto acham para rir sem mim?`;
  if (mem.kind === 'npc_mei') return `A Mei olha para você com calma demais... eu espero que seja só amizade.`;
  if (mem.kind === 'chase') return `Quando você correu daquele jeito, meu peito doeu. Não faz mais eu ter que correr atrás de você.`;
  if (mem.kind === 'trust') return `Obrigada por ter sido sincero antes. É quando eu mais consigo baixar a guarda.`;
  return `Eu não esqueci: ${mem.summary.toLowerCase()}`;
}

/** Reação contextual aos 5 NPCs — nem sempre negativa, depende dos indicadores! */
export function getNpcReaction(
  npcId: NpcId,
  ob: Obsession2State
): { line: string; delta: Partial<EmotionalAxes>; memKind: MemoryEntryKind; cue: FacialCueId } {
  if (npcId === 'kenji') {
    if (ob.axes.jealousy < 30 && ob.axes.control < 35) {
      return {
        line: 'O Kenji parece um bom amigo para você. Só... não esquece de falar comigo também.',
        delta: { dependency: 3 },
        memKind: 'npc_kenji',
        cue: 'natural_smile',
      };
    }
    return {
      line: 'Outra conversa longa com o Kenji? Engraçado como você sempre tem tempo livre quando é ele quem chama.',
      delta: { jealousy: 8, control: 4, abandonmentFear: 4 },
      memKind: 'npc_kenji',
      cue: ob.axes.jealousy >= 60 ? 'jealous_glare' : 'forced_smile',
    };
  }
  if (npcId === 'mei') {
    if (ob.axes.jealousy < 35 && ob.axes.distrust < 40) {
      return {
        line: 'Você conversou com a Mei? Ela é inteligente, né? Só espero que ela não tente atrapalhar o nosso ritmo.',
        delta: { jealousy: 4, dependency: 2 },
        memKind: 'npc_mei',
        cue: 'shifting_eyes',
      };
    }
    return {
      line: 'A Mei te olhou por tempo demais. Se ela estiver falando coisas sobre mim, me diga agora.',
      delta: { jealousy: 12, distrust: 8, obsession: 5 },
      memKind: 'npc_mei',
      cue: 'suppressed_anger',
    };
  }
  if (npcId === 'sato') {
    return {
      line: 'Você foi falar com o Oficial Sato... está procurando ajuda contra quem? Eu quero ouvir da sua boca.',
      delta: { distrust: 14, control: 9, abandonmentFear: 8 },
      memKind: 'npc_other',
      cue: 'suspicious_gaze',
    };
  }
  if (npcId === 'takahashi') {
    return {
      line: 'O Prof. Takahashi também reparou que você anda distraído? Eu prefiro quando só eu noto essas coisas.',
      delta: { jealousy: 3, distrust: 4 },
      memKind: 'npc_other',
      cue: 'awkward_silence',
    };
  }
  return {
    line: 'A Dona Keiko sorriu quando você saiu do Konbini. Ela nem imagina como a gente combina mais sozinhos.',
    delta: { obsession: 2, dependency: 2 },
    memKind: 'npc_other',
    cue: 'natural_smile',
  };
}

export interface PsychologicalEventDef {
  id: string;
  title: string;
  text: string;
  cue: FacialCueId;
  delta: Partial<EmotionalAxes>;
}

/** 8 eventos psicológicos condicionais (baseados em estado real, não sorte cega). */
export function evaluatePsychologicalEvent(state: GameState, ob: Obsession2State): PsychologicalEventDef | null {
  const seen = ob.unlockedEvents;

  if (ob.promisesBroken >= 1 && !seen.includes('psy_promise_recall')) {
    return {
      id: 'psy_promise_recall',
      title: 'Ela mencionou uma promessa antiga',
      text: 'Ela segura o relógio de pulso sem piscar. “Você disse que ia aparecer. Ainda lembra o que prometeu, ou só eu guardei?”',
      cue: 'sadness',
      delta: { abandonmentFear: 8, control: 5 },
    };
  }
  if (ob.axes.jealousy >= 55 && ob.lastNpcMentioned && !seen.includes('psy_interrupt')) {
    return {
      id: 'psy_interrupt',
      title: 'Ela interrompeu a conversa ao notar algo',
      text: `No meio do corredor, ela aparece bem atrás de você com um sorriso gelado: “Desculpa atrapalhar... mas já está na hora de irmos, não é?”`,
      cue: 'jealous_glare',
      delta: { jealousy: 6, control: 6 },
    };
  }
  if (ob.axes.abandonmentFear >= 62 && ob.axes.jealousy < 55 && !seen.includes('psy_sadness')) {
    return {
      id: 'psy_sadness',
      title: 'Tristeza sem explicação',
      text: 'Você a encontra parada perto da janela com os ombros caídos. Quando pergunta o que houve, ela apenas sussurra: “Nada... só não some agora.”',
      cue: 'sadness',
      delta: { dependency: 8, abandonmentFear: 4 },
    };
  }
  if (ob.axes.obsession >= 42 && ob.axes.dependency >= 45 && !seen.includes('psy_silent_watch')) {
    return {
      id: 'psy_silent_watch',
      title: 'Observação em silêncio',
      text: 'Por quase um minuto você sente o olhar dela cravado nas suas costas. Ao virar, ela apenas sorri sem dizer uma palavra.',
      cue: 'enamored_gaze',
      delta: { obsession: 4, control: 3 },
    };
  }
  if (ob.axes.control >= 52 && state.chapter >= 3 && !seen.includes('psy_appear')) {
    return {
      id: 'psy_appear',
      title: 'Aparição inesperada',
      text: 'Ela dobra a esquina exatamente quando você entra no local. “Que coincidência boa... eu quase achei que você tinha tentado me evitar.”',
      cue: 'tense_posture',
      delta: { control: 5, distrust: 4 },
    };
  }
  if (ob.memories.some((m) => m.kind === 'lie_caught' || m.kind === 'distancing') && !seen.includes('psy_behavior_shift')) {
    return {
      id: 'psy_behavior_shift',
      title: 'Ela percebeu sua mudança de comportamento',
      text: '“Você está respondendo mais curto desde ontem. Me diz o que mudou — ou eu mesma descubro.”',
      cue: 'suspicious_gaze',
      delta: { distrust: 6, control: 4 },
    };
  }
  if (ob.stage >= 1 && ob.axes.dependency >= 50 && !seen.includes('psy_meaning_gift')) {
    return {
      id: 'psy_meaning_gift',
      title: 'Presente com significado especial',
      text: 'Uma pequena dobradura de papel em formato de cerejeira está sobre o seu banco, com a frase: “Para você lembrar quem realmente olha por você.”',
      cue: 'enamored_gaze',
      delta: { dependency: 6, obsession: 4 },
    };
  }
  if (state.clues.length >= 3 && !seen.includes('psy_memory_react')) {
    return {
      id: 'psy_memory_react',
      title: 'Reação inesperada a uma lembrança',
      text: 'Ao ouvir a data 04/14, o sorriso dela desaparece por um segundo exato — depois volta ainda mais doce.',
      cue: 'forced_smile',
      delta: { distrust: 5, obsession: 6, abandonmentFear: 5 },
    };
  }

  return null;
}

/** Mensagem de celular exclusiva para cada estágio comportamental (1–4). */
export function buildStage2PhoneMessage(state: GameState, stage: 1 | 2 | 3 | 4): PhoneMessage {
  const ob = ensureObsession2(state);
  const callout = getMemoryCallout(ob, state.protagonist.firstName);
  const texts: Record<1 | 2 | 3 | 4, string> = {
    1: `Só passei para saber se você chegou bem. ${callout}`,
    2: `Quem estava perto de você agora há pouco? Eu odeio quando outra pessoa recebe o mesmo sorriso meu. ${callout}`,
    3: `A partir de hoje prefiro saber antes quando você mudar de lugar. ${callout}`,
    4: `Não desliga a tela. Mesmo sem responder, eu consigo sentir que você ainda está olhando para o meu nome. ${callout}`,
  };
  return {
    id: `ob2_stage_${stage}`,
    senderId: 'yandere',
    senderName: state.yandere.firstName,
    text: texts[stage],
    timestamp: 'agora',
    read: false,
    threadId: 'yandere',
    replyOptions: [
      {
        id: `ob2_m${stage}_warm`,
        label: 'Acalmá-la',
        playerReply: 'Eu ainda estou aqui. Não precisa ficar ansiosa.',
        followUp: 'Obrigada... você não imagina o quanto isso baixa o barulho na minha cabeça.',
        effects: { affectionIllusion: 6, distrust: -4 },
      },
      {
        id: `ob2_m${stage}_firm`,
        label: 'Impor limite',
        playerReply: 'Você precisa confiar mais em mim e me dar espaço.',
        followUp: 'Espaço... sempre a mesma palavra. Vou tentar fingir que não doeu.',
        effects: { distrust: 8, escapeReadiness: 4, jealousy: 5 },
      },
    ],
  };
}

/** Falas contextuais durante perseguição e busca. */
export function getContextualChaseLine2(ob: Obsession2State, searching: boolean): string {
  if (searching) {
    if (ob.axes.abandonmentFear >= 65) return 'Não se esconde assim... eu fico desesperada quando perco você de vista!';
    if (ob.axes.distrust >= 65) return 'Pode ficar calado aí atrás. Eu sei exatamente quando você está mentindo para mim.';
    if (ob.axes.control >= 65) return 'Aparece agora. Quanto mais você foge, mais firme vai ser a nossa rotina depois.';
    return 'Onde você foi...? Eu só queria conversar em paz.';
  }
  if (ob.stage === 4) return 'Não existe porta, rua ou promessa capaz de separar você de mim agora!';
  if (ob.stage === 3) return 'Eu disse para não quebrar as minhas regras! Volta aqui agora!';
  if (ob.stage === 2) return 'Por que você corre para longe de mim e sorri para todo mundo?!';
  return 'Espera! Por que você está fugindo de mim?';
}
