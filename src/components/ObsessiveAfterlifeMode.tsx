import type {
  CharacterConfig,
  DialogueChoice,
  DialogueNode,
  ClueNote,
  EndingId,
  GameSettings,
  GameState,
  LocationId,
  NpcId,
  PhoneCall,
  PhonePhoto,
} from '../types/game';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Aperture,
  Backpack,
  BookOpen,
  Calendar,
  Camera,
  Clock,
  CloudRain,
  Eye,
  Flashlight,
  Heart,
  History,
  Home,
  Lock,
  Mail,
  Map,
  MessageCircle,
  Music2,
  Palette,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { ITEMS_CATALOG, LOCATIONS, TIME_LABELS } from '../data/world';
import {
  AFTERLIFE_PROFILES,
  AFTERLIFE_PROPS,
  AFTERLIFE_TIME_ORDER,
  buildAfterlifeDialogue,
  buildAfterlifeMessageForDay,
  buildAfterlifeOutgoingCall,
  buildDailyObsessiveWhisper,
  createInitialAfterlifeState,
  type AfterlifeEffect,
  type AfterlifeState,
  type ObsessiveEndingId,
  OUTCOME_LABELS,
} from '../data/obsessiveAfterlife';
import {
  AFTERLIFE_CATEGORY_BY_ENDING,
  buildFreedomDailyEvent,
  buildFreedomNpcDialogue,
  buildPrisonSlotDialogue,
  CATEGORY_LABELS,
  computeSilentResistanceScore,
  createInitialSilentResistance,
  describeSilentResistanceHint,
  FREEDOM_LOCATIONS,
  getEndingPersonalityIntro,
  isRainyDay,
  pickSpecialEventForSlot,
  PRISON_SCHEDULE,
  type AfterlifeEventLog,
  type SilentResistanceState,
} from '../data/afterlifeSystem';
import {
  buildAfterlifePhoneDayUpdate,
  buildHouseObjectDialogue,
  buildMilestoneDialogue,
  buildYandereSpontaneousReaction,
  computeYandereEmotion,
  DECOR_OPTIONS,
  EMOTION_META,
  getCalendarInfo,
  getDefaultDecor,
  getForcedPrisonDecor,
  getHouseObjectsForLocation,
  MEMORY_CATEGORY_LABELS,
  resolveDecorColors,
  rollRareEvent,
  type DecorSlot,
  type HouseInteractable,
  type MemoryCategory,
  type MemoryRecord,
} from '../data/afterlifeExpansion';
import { SceneViewport, type InteractableTarget } from './SceneViewport';
import { DialogueOverlay } from './DialogueOverlay';
import { PhoneModal } from './PhoneModal';
import { ObsessionDebugPanel } from './ObsessionDebugPanel';
import { IntimateSceneModal } from './IntimateSceneModal';
import { ensureObsession2 } from '../data/obsession2';
import { soundEngine } from '../audio/soundEngine';

interface ObsessiveAfterlifeModeProps {
  endingId: EndingId;
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  settings: GameSettings;
  runState?: GameState;
  onReturnTitle: () => void;
  onOpenEndings: () => void;
}

const MEMORY_LABELS: Record<string, string> = {
  mem_meal: 'Primeira refeição preparada por ela',
  mem_rain: 'Assistindo à chuva em silêncio',
  mem_album: 'O mural de fotos atualizado',
  mem_cards: 'Jogo de cartas e segredos',
  mem_hair: 'Cuidado silencioso no cabelo dela',
  mem_tv: 'Televisão abraçados no sofá',
  mem_chores: 'Tarefas domésticas juntos',
  mem_hug: 'O abraço que nunca afrouxou',
  mem_phone: 'O celular sem contatos do passado',
  mem_park: 'Sentados sob as cerejeiras',
  mem_rooftop: 'Fitas vermelhas contra o vento',
  mem_kiss: 'Beijo lento na testa à meia-luz',
  mem_outcome_accept: 'Desfecho: você escolheu ficar',
  mem_outcome_break: 'Desfecho: você foi embora',
  mem_outcome_heal: 'Desfecho: um recomeço com ajuda',
  mem_whisper: 'Sussurros da madrugada no escuro',
  mem_heartbeat: 'Batidas aceleradas no silêncio',
  mem_mirror: 'O reflexo dos dois no espelho',
  mem_dance: 'Dançando em silêncio na sala vazia',
  mem_ribbon: 'Fita vermelha amarrada no pulso',
  mem_sleep: 'Dormindo no mesmo travesseiro até amanhecer',
  mem_confess: 'Admitindo que está se acostumando a ela',
  mem_intimate: 'Noite íntima e obsessiva a dois (anos depois)',
  mem_morning_after: 'O amanhecer sob o olhar dela',
  mem_candles: 'Velas aromáticas ao redor do futon',
  mem_vinyl: 'Valsa lenta na vitrola',
  mem_letters: 'Caixa de cartas desde o primeiro dia',
  mem_secret_diary: 'Diário secreto de tinta vermelha',
  mem_photostrip: 'Tira de fotos da câmera antiga',
  mem_day_1: 'Diário: Dia 1 — O choque da porta trancada',
  mem_day_2: 'Diário: Dia 2 — A rotina ganha forma',
  mem_day_3: 'Diário: Dia 3 — Ecos do mundo lá fora',
  mem_day_4: 'Diário: A eternidade a dois',
};

type ExtendedDialogueNode = DialogueNode & {
  afterlifeEffect?: AfterlifeEffect;
  moveTo?: LocationId;
  bondDelta?: number;
  defianceDelta?: number;
  emotion?: import('../types/game').YandereExpression;
  memTitle?: string;
  memCat?: MemoryCategory;
  silentResist?: number;
};

type AfterlifeRuntimeState = Omit<AfterlifeState, 'endingId'> & {
  endingId: EndingId;
};

function createFreshState(
  endingId: EndingId,
  protagName: string,
  yandereName: string,
  runState?: GameState
): AfterlifeRuntimeState {
  const personality = getEndingPersonalityIntro(endingId, protagName, yandereName);
  const initialInventory =
    runState && runState.inventory.length > 0
      ? runState.inventory
      : endingId === 'liberdade'
      ? ['train_ticket', 'notebook_page']
      : ['spare_button', 'old_photo'];

  if (endingId === 'liberdade') {
    return {
      endingId: 'liberdade',
      day: 1,
      timePeriod: 'morning',
      location: 'station',
      bond: 0,
      defiance: 0,
      expression: 'hollow',
      memoriesUnlocked: ['mem_freedom_start'],
      messages: [
        {
          id: 'fr_msg_1',
          senderId: 'kenji',
          senderName: 'Kenji Watanabe',
          text: `Você conseguiu mesmo, ${protagName}! Me encontra no portão da escola ou me liga quando quiser. Respira fundo.`,
          timestamp: '07:40',
          read: false,
          threadId: 'fr_kenji',
        },
        {
          id: 'fr_msg_unk',
          senderId: 'system',
          senderName: 'Número Desconhecido',
          text: `A vista da janela do trem estava bonita hoje? Guardei seu lugar mesmo assim.`,
          timestamp: '08:12',
          read: false,
          threadId: 'fr_unk',
        },
      ],
      scheduleSlot: 0,
      silentResistance: createInitialSilentResistance(),
      eventLog: [
        {
          id: 'ev_init_fr',
          day: 1,
          hour: '07:00',
          title: 'Recomeço em liberdade',
          detail: 'Você desembarcou em Sakura-no-Machi sem aquele olhar nas suas costas — ou quase.',
          kind: 'routine',
        },
      ],
      seenEvents: [],
      freedomSigns: [],
      inventory: initialInventory,
      decor: getDefaultDecor('liberdade'),
      memories: [
        {
          id: 'mem_init_fr',
          day: 1,
          hour: '07:00',
          category: 'data',
          title: 'Dia 1 — Liberdade recuperada',
          detail: 'Você desembarcou em Sakura-no-Machi pronto para reconstruir sua rotina.',
        },
      ],
      phoneCalls: [],
      receivedPhotos: [],
      phoneNotes: [],
      recentDialogues: [],
      houseVisits: [],
      milestonesSeen: [1],
      obsession2: runState ? ensureObsession2(runState) : undefined,
    };
  }

  const base = createInitialAfterlifeState(endingId as ObsessiveEndingId, protagName, yandereName, runState);
  const category = AFTERLIFE_CATEGORY_BY_ENDING[endingId];
  return {
    ...base,
    endingId,
    scheduleSlot: 0,
    silentResistance: createInitialSilentResistance(),
    eventLog: [
      {
        id: `ev_init_${endingId}`,
        day: 1,
        hour: '07:00',
        title: category === 'prison' ? 'Início da Prisão de Amor' : 'Início da Vida a Dois',
        detail: personality.whisper,
        kind: 'routine',
      },
    ],
    seenEvents: [],
    freedomSigns: [],
    inventory: initialInventory,
    decor: category === 'prison' ? getForcedPrisonDecor(endingId) : getDefaultDecor(endingId),
    memories: [
      {
        id: `mem_init_${endingId}`,
        day: 1,
        hour: '07:00',
        category: 'data',
        title: category === 'prison' ? 'Dia 1 — Início da Prisão de Amor' : 'Dia 1 — Início da Vida a Dois',
        detail: personality.whisper,
      },
    ],
    phoneCalls: [],
    receivedPhotos: [],
    phoneNotes: [],
    recentDialogues: [],
    houseVisits: [],
    milestonesSeen: [1],
    obsession2: runState ? ensureObsession2(runState) : undefined,
  };
}

export function ObsessiveAfterlifeMode({
  endingId,
  protagonist,
  yandere,
  settings,
  runState,
  onReturnTitle,
  onOpenEndings,
}: ObsessiveAfterlifeModeProps) {
  const category = AFTERLIFE_CATEGORY_BY_ENDING[endingId];
  const categoryMeta = CATEGORY_LABELS[category];
  const personality = getEndingPersonalityIntro(endingId, protagonist.firstName, yandere.firstName);
  const baseProfile = endingId === 'liberdade' ? null : AFTERLIFE_PROFILES[endingId as ObsessiveEndingId];
  const storageKey = `mup_afterlife_v1_${endingId}`;

  const [state, setState] = useState<AfterlifeRuntimeState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AfterlifeRuntimeState>;
        if (parsed && parsed.endingId === endingId && parsed.location) {
          // Backward-compatible migration for older saves
          const fresh = createFreshState(endingId, protagonist.firstName, yandere.firstName, runState);
          return {
            ...fresh,
            ...parsed,
            endingId,
            scheduleSlot: typeof parsed.scheduleSlot === 'number' ? parsed.scheduleSlot : 0,
            silentResistance: { ...createInitialSilentResistance(), ...(parsed.silentResistance ?? {}) },
            eventLog: Array.isArray(parsed.eventLog) && parsed.eventLog.length > 0 ? parsed.eventLog : fresh.eventLog,
            seenEvents: Array.isArray(parsed.seenEvents) ? parsed.seenEvents : [],
            freedomSigns: Array.isArray(parsed.freedomSigns) ? parsed.freedomSigns : [],
            inventory: Array.isArray(parsed.inventory) ? parsed.inventory : fresh.inventory,
            decor:
              category === 'prison'
                ? getForcedPrisonDecor(endingId)
                : parsed.decor
                ? { ...getDefaultDecor(endingId), ...parsed.decor }
                : fresh.decor,
            memories: Array.isArray(parsed.memories) ? parsed.memories : fresh.memories,
            phoneCalls: Array.isArray(parsed.phoneCalls) ? parsed.phoneCalls : [],
            receivedPhotos: Array.isArray(parsed.receivedPhotos) ? parsed.receivedPhotos : [],
            phoneNotes: Array.isArray(parsed.phoneNotes) ? parsed.phoneNotes : [],
            recentDialogues: Array.isArray(parsed.recentDialogues) ? parsed.recentDialogues : [],
            houseVisits: Array.isArray(parsed.houseVisits) ? parsed.houseVisits : [],
            milestonesSeen: Array.isArray(parsed.milestonesSeen) ? parsed.milestonesSeen : [1],
            obsession2: parsed.obsession2 ?? (runState ? ensureObsession2(runState) : undefined),
          };
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return createFreshState(endingId, protagonist.firstName, yandere.firstName, runState);
  });

  const [spawnPosOverride, setSpawnPosOverride] = useState<[number, number, number] | null>(null);
  const [cameraMode, setCameraMode] = useState<'first_person' | 'third_person'>('third_person');
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [lookBehind, setLookBehind] = useState(false);
  const [nearby, setNearby] = useState<InteractableTarget | null>(null);
  const [modal, setModal] = useState<'none' | 'phone' | 'map' | 'diary' | 'whisper' | 'inventory' | 'house' | 'decor' | 'intimate'>('none');
  const [devDebugOpen, setDevDebugOpen] = useState(false);
  const [diaryTab, setDiaryTab] = useState<'memories' | 'calendar' | 'history' | 'photos'>('memories');
  const [phoneNotice, setPhoneNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [fadeBlack, setFadeBlack] = useState(false);
  const [fadeMessage, setFadeMessage] = useState('Entre sussurros e promessas, o tempo silencia entre vocês dois...');
  const [shutterFlash, setShutterFlash] = useState(false);
  const [ambientMood, setAmbientMood] = useState<'calm' | 'intense'>(category === 'prison' ? 'intense' : 'calm');
  const [visualFilter, setVisualFilter] = useState<'default' | 'crimson' | 'sepia'>(
    category === 'prison' ? 'crimson' : 'default'
  );
  const [activeEventBanner, setActiveEventBanner] = useState<string | null>(null);

  const photosStorageKey = `mup_afterlife_photos_v1_${endingId}`;
  const [savedPhotos, setSavedPhotos] = useState<{ id: string; url: string; label: string }[]>(() => {
    try {
      const raw = localStorage.getItem(photosStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { id: string; url: string; label: string }[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [];
  });
  const capturePhotoRef = useRef<(() => string | null) | null>(null);
  const distanceAccumRef = useRef(0);
  const [dialogue, setDialogue] = useState<{
    nodes: Record<string, ExtendedDialogueNode>;
    currentNodeId: string;
  } | null>(null);

  const slotIdx = (state.scheduleSlot ?? 0) % PRISON_SCHEDULE.length;
  const currentSlot = PRISON_SCHEDULE[slotIdx];
  const calendarInfo = getCalendarInfo(state.day, endingId);
  const rainy = calendarInfo.isRainy;
  const resistanceScore = computeSilentResistanceScore(state.silentResistance);
  const allowedLocations = category === 'freedom' ? FREEDOM_LOCATIONS : personality.allowedLocations;
  const currentDecor =
    category === 'prison'
      ? getForcedPrisonDecor(endingId)
      : state.decor ?? getDefaultDecor(endingId);
  const resolvedDecor = resolveDecorColors(currentDecor);
  const currentHouseObjects = getHouseObjectsForLocation(state.location);
  const activeEmotionId = computeYandereEmotion({
    endingId,
    category,
    day: state.day,
    timePeriod: state.timePeriod,
    bond: state.bond,
    defiance: state.defiance,
    resistanceScore,
    rainy,
    lastAction: state.lastActivity,
  });
  const emotionMeta = EMOTION_META[activeEmotionId];
  const calls: PhoneCall[] = state.phoneCalls ?? [];

  // Save automatically to localStorage (preserving old key format!)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(photosStorageKey, JSON.stringify(savedPhotos.slice(0, 12)));
    } catch {
      // ignore quota errors
    }
  }, [savedPhotos, photosStorageKey]);

  // Auto-deliver daily phone messages, calls, received photos & notes across Days 1-30+
  useEffect(() => {
    const update = buildAfterlifePhoneDayUpdate({
      day: state.day,
      hour: currentSlot.hour,
      endingId,
      category,
      protagName: protagonist.firstName,
      yandereName: yandere.firstName,
      resistanceScore,
      existingMsgIds: state.messages.map((m) => m.id),
      existingCallIds: (state.phoneCalls ?? []).map((c) => c.id),
      existingPhotoIds: (state.receivedPhotos ?? []).map((p) => p.id),
    });
    if (
      update.newMessages.length === 0 &&
      update.newCalls.length === 0 &&
      update.newPhotos.length === 0 &&
      update.newNotes.length === 0
    ) {
      return;
    }
    setState((prev) => ({
      ...prev,
      messages: [
        ...prev.messages,
        ...update.newMessages.filter((m) => !prev.messages.some((e) => e.id === m.id)),
      ],
      phoneCalls: [
        ...(prev.phoneCalls ?? []),
        ...update.newCalls.filter((c) => !(prev.phoneCalls ?? []).some((e) => e.id === c.id)),
      ],
      receivedPhotos: [
        ...(prev.receivedPhotos ?? []),
        ...update.newPhotos.filter((p) => !(prev.receivedPhotos ?? []).some((e) => e.id === p.id)),
      ],
      phoneNotes: [
        ...(prev.phoneNotes ?? []),
        ...update.newNotes.filter((n) => !(prev.phoneNotes ?? []).some((e) => e.id === n.id)),
      ],
    }));
    if (update.newCalls.length > 0) {
      soundEngine.playRingtone();
      setPhoneNotice(`Chamada recebida: ${update.newCalls[0].callerName}`);
    } else if (update.newMessages.length > 0) {
      soundEngine.playNotification();
      setPhoneNotice(`Nova mensagem de ${update.newMessages[0].senderName}`);
    }
  }, [state.day, endingId, category, protagonist.firstName, yandere.firstName, resistanceScore]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  }, []);

  const appendEventLog = useCallback((entry: Omit<AfterlifeEventLog, 'id'>) => {
    setState((prev) => ({
      ...prev,
      eventLog: [{ ...entry, id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` }, ...(prev.eventLog ?? [])].slice(0, 60),
    }));
  }, []);

  const appendMemory = useCallback((entry: Omit<MemoryRecord, 'id'>) => {
    setState((prev) => {
      if ((prev.memories ?? []).some((m) => m.title === entry.title && m.day === entry.day)) return prev;
      return {
        ...prev,
        memories: [
          { ...entry, id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
          ...(prev.memories ?? []),
        ].slice(0, 120),
      };
    });
  }, []);

  const recordSilentBehavior = useCallback(
    (patch: Partial<SilentResistanceState>, note?: string) => {
      if (category !== 'prison') return;
      setState((prev) => {
        const cur = prev.silentResistance ?? createInitialSilentResistance();
        const updated: SilentResistanceState = {
          distanceAwaySec: cur.distanceAwaySec + (patch.distanceAwaySec ?? 0),
          offScheduleVisits: cur.offScheduleVisits + (patch.offScheduleVisits ?? 0),
          clueChecks: cur.clueChecks + (patch.clueChecks ?? 0),
          exitAttempts: cur.exitAttempts + (patch.exitAttempts ?? 0),
          backTurns: cur.backTurns + (patch.backTurns ?? 0),
          lastEventReaction: note ?? cur.lastEventReaction,
        };
        return {
          ...prev,
          silentResistance: updated,
          defiance: Math.min(100, Math.max(prev.defiance, computeSilentResistanceScore(updated))),
        };
      });
    },
    [category]
  );

  const applyAfterlifeEffect = useCallback(
    (eff?: AfterlifeEffect) => {
      if (!eff) return;
      setState((prev) => {
        let day = prev.day;
        let timePeriod = prev.timePeriod;
        let messages = prev.messages;
        let scheduleSlot = prev.scheduleSlot ?? 0;
        const eventLog = [...(prev.eventLog ?? [])];
        if (eff.advanceTime) {
          scheduleSlot = (scheduleSlot + 1) % PRISON_SCHEDULE.length;
          timePeriod = PRISON_SCHEDULE[scheduleSlot].period;
          if (scheduleSlot === 0) {
            day = prev.day + 1;
            if (prev.endingId !== 'liberdade') {
              const dayMsg = buildAfterlifeMessageForDay(
                day,
                prev.endingId as ObsessiveEndingId,
                protagonist.firstName,
                yandere.firstName
              );
              if (dayMsg && !messages.some((m) => m.id === dayMsg.id)) {
                messages = [...messages, dayMsg];
                soundEngine.playNotification();
              }
            }
          }
        }
        const memoriesUnlocked =
          eff.unlockMemory && !prev.memoriesUnlocked.includes(eff.unlockMemory)
            ? [...prev.memoriesUnlocked, eff.unlockMemory]
            : prev.memoriesUnlocked;
        if (eff.unlockMemory && !prev.memoriesUnlocked.includes(eff.unlockMemory)) {
          showToast('Nova lembrança registrada no Diário!');
        }
        if (eff.activityLabel) {
          eventLog.unshift({
            id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            day,
            hour: PRISON_SCHEDULE[scheduleSlot].hour,
            title: eff.activityLabel,
            detail: `Registrado em ${LOCATIONS[eff.moveTo ?? prev.location].name}.`,
            kind: 'routine',
          });
        }
        return {
          ...prev,
          day,
          timePeriod,
          scheduleSlot,
          location: eff.moveTo ?? prev.location,
          bond: Math.max(0, Math.min(100, prev.bond + (eff.bond ?? 0))),
          defiance: Math.max(0, Math.min(100, prev.defiance + (eff.defiance ?? 0))),
          expression: eff.expression ?? prev.expression,
          memoriesUnlocked,
          messages,
          eventLog: eventLog.slice(0, 40),
          lastActivity: eff.activityLabel ?? prev.lastActivity,
          outcome: eff.outcome ?? prev.outcome,
        };
      });
    },
    [protagonist.firstName, yandere.firstName, showToast]
  );

  // Trigger an automatic zero-choice mandatory slot scene for PRISÃO DE AMOR
  const openPrisonSlotScene = useCallback(
    (overrideSlotIdx?: number, overrideDay?: number) => {
      const targetSlot = (overrideSlotIdx ?? state.scheduleSlot ?? 0) % PRISON_SCHEDULE.length;
      const targetDay = overrideDay ?? state.day;
      const high = computeSilentResistanceScore(state.silentResistance) >= 45;
      const special = pickSpecialEventForSlot(
        targetDay,
        targetSlot,
        'prison',
        endingId,
        high,
        state.seenEvents ?? []
      );
      if (special) {
        setActiveEventBanner(special.title);
        window.setTimeout(() => setActiveEventBanner((c) => (c === special.title ? null : c)), 5500);
      }
      const built = buildPrisonSlotDialogue(
        endingId,
        targetDay,
        targetSlot,
        protagonist.firstName,
        yandere.firstName,
        state.silentResistance ?? createInitialSilentResistance(),
        special
      );
      setFadeMessage(`${built.slot.hour} · ${built.slot.label}`);
      setFadeBlack(true);
      window.setTimeout(() => setFadeBlack(false), 620);

      setState((prev) => ({
        ...prev,
        day: targetDay,
        scheduleSlot: targetSlot,
        timePeriod: built.slot.period,
        location: built.targetLocation,
        expression: high ? 'obsessed' : 'happy',
        seenEvents: special && !(prev.seenEvents ?? []).includes(special.id)
          ? [...(prev.seenEvents ?? []), special.id]
          : prev.seenEvents,
        eventLog: [
          {
            id: `pr_ev_${Date.now()}`,
            day: targetDay,
            hour: built.slot.hour,
            title: built.title,
            detail: special
              ? `Evento especial disparado durante ${built.slot.label}.`
              : `Rotina obrigatória conduzida por ${yandere.firstName}.`,
            kind: (special ? 'special' : 'routine') as AfterlifeEventLog['kind'],
          },
          ...(prev.eventLog ?? []),
        ].slice(0, 40),
      }));
      setSpawnPosOverride(LOCATIONS[built.targetLocation].spawn);
      setDialogue({ nodes: built.nodes, currentNodeId: built.startId });
    },
    [endingId, protagonist.firstName, yandere.firstName, state.day, state.scheduleSlot, state.silentResistance, state.seenEvents]
  );

  const openAfterlifeScene = useCallback(
    (
      key:
        | 'hub'
        | 'couple_hub'
        | 'surprise_hub'
        | 'meal'
        | 'rain'
        | 'album'
        | 'phone_check'
        | 'door'
        | 'bedside'
        | 'bench'
        | 'fence' = 'hub'
    ) => {
      if (category === 'prison') {
        openPrisonSlotScene();
        return;
      }
      if (category === 'freedom') {
        const ev = buildFreedomDailyEvent(state.location, state.day, protagonist.firstName, yandere.firstName);
        if (ev.isSign) {
          const text = ev.nodes[ev.startId].text;
          setState((prev) => ({
            ...prev,
            freedomSigns: (prev.freedomSigns ?? []).includes(text) ? prev.freedomSigns : [text, ...(prev.freedomSigns ?? [])],
          }));
          setActiveEventBanner('Sinal dela encontrado!');
          window.setTimeout(() => setActiveEventBanner(null), 4500);
        }
        appendEventLog({
          day: state.day,
          hour: currentSlot.hour,
          title: ev.title,
          detail: ev.isSign ? 'Um indício de que ela ainda procura você.' : `Dia tranquilo em ${LOCATIONS[state.location].name}.`,
          kind: ev.isSign ? 'clue' : 'routine',
        });
        setDialogue({ nodes: ev.nodes, currentNodeId: ev.startId });
        return;
      }
      const built = buildAfterlifeDialogue(
        state as AfterlifeState,
        protagonist.firstName,
        yandere.firstName,
        key === 'couple_hub' || key === 'surprise_hub' ? 'hub' : key
      );
      const targetStart = key === 'couple_hub' || key === 'surprise_hub' ? key : built.startId;
      const startNode = built.nodes[targetStart];
      if (startNode?.afterlifeEffect) {
        applyAfterlifeEffect(startNode.afterlifeEffect);
      }
      setDialogue({ nodes: built.nodes, currentNodeId: targetStart });
    },
    [
      category,
      openPrisonSlotScene,
      state,
      protagonist.firstName,
      yandere.firstName,
      applyAfterlifeEffect,
      appendEventLog,
      currentSlot.hour,
    ]
  );

  // Welcome ambient setup
  useEffect(() => {
    soundEngine.ensureInit();
    soundEngine.updateTension(category === 'freedom' ? 0.14 : category === 'prison' ? 0.56 : 0.3);
    showToast(`${categoryMeta.badge} · ${baseProfile ? baseProfile.modeTitle : 'Sakura-no-Machi'}`);
    const t = window.setTimeout(() => {
      if (category === 'prison') {
        openPrisonSlotScene(state.scheduleSlot ?? 0, state.day);
      } else {
        openAfterlifeScene('hub');
      }
    }, 850);
    return () => {
      window.clearTimeout(t);
      soundEngine.updateTension(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyV' && modal === 'none') {
        setCameraMode((m) => (m === 'first_person' ? 'third_person' : 'first_person'));
      } else if (e.code === 'KeyF' && !e.repeat) {
        setFlashlightOn((f) => !f);
      } else if (e.code === 'KeyB') {
        setLookBehind(true);
        recordSilentBehavior({ backTurns: 1 });
      } else if (e.code === 'KeyT' && !dialogue && modal === 'none') {
        openAfterlifeScene('hub');
      } else if ((e.code === 'KeyP' || e.code === 'Tab') && !dialogue) {
        e.preventDefault();
        setModal((m) => (m === 'phone' ? 'none' : 'phone'));
      } else if (e.code === 'KeyM' && !dialogue) {
        setModal((m) => (m === 'map' ? 'none' : 'map'));
      } else if (e.code === 'KeyI' && !dialogue) {
        setModal((m) => (m === 'inventory' ? 'none' : 'inventory'));
      } else if (e.code === 'KeyJ' && !dialogue) {
        setModal((m) => (m === 'diary' ? 'none' : 'diary'));
      } else if (e.code === 'KeyH' && !dialogue) {
        setModal((m) => (m === 'house' ? 'none' : 'house'));
      } else if (e.code === 'KeyD' && e.ctrlKey && e.shiftKey) {
        e.preventDefault();
        setDevDebugOpen((v) => !v);
      } else if (e.code === 'Escape') {
        setModal('none');
        setDevDebugOpen(false);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyB') setLookBehind(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [dialogue, modal, openAfterlifeScene, recordSilentBehavior]);

  // Silent distance tracker inside PRISÃO DE AMOR
  const handlePlayerMove = useCallback(
    (pos: [number, number, number], _yaw: number, yPos?: [number, number, number]) => {
      if (category !== 'prison' || !yPos || dialogue || modal !== 'none') return;
      const d = Math.hypot(pos[0] - yPos[0], pos[2] - yPos[2]);
      if (d > 4.2) {
        distanceAccumRef.current += 0.1;
        if (distanceAccumRef.current >= 3.0) {
          distanceAccumRef.current = 0;
          recordSilentBehavior({ distanceAwaySec: 3 });
        }
      }
    },
    [category, dialogue, modal, recordSilentBehavior]
  );

  const triggerHouseObject = useCallback(
    (obj: HouseInteractable) => {
      soundEngine.playDoor();
      const built = buildHouseObjectDialogue({
        obj,
        endingId,
        category,
        protagName: protagonist.firstName,
        yandereName: yandere.firstName,
        day: state.day,
        timePeriod: state.timePeriod,
        rainy,
        resistanceScore,
      });
      if (obj.id === 'bed' || obj.id === 'candles' || obj.id === 'turntable') {
        setFadeMessage(obj.animHint);
        setFadeBlack(true);
        window.setTimeout(() => setFadeBlack(false), 580);
      }
      setState((prev) => ({
        ...prev,
        houseVisits: (prev.houseVisits ?? []).includes(obj.id)
          ? prev.houseVisits
          : [...(prev.houseVisits ?? []), obj.id],
      }));
      setDialogue({ nodes: built.nodes as Record<string, ExtendedDialogueNode>, currentNodeId: built.startId });
    },
    [endingId, category, protagonist.firstName, yandere.firstName, state.day, state.timePeriod, rainy, resistanceScore]
  );

  const handleInteract = (target: InteractableTarget) => {
    if (dialogue || modal !== 'none') return;
    if (target.type === 'houseprop') {
      const obj = currentHouseObjects.find((h) => h.id === target.id);
      if (obj) triggerHouseObject(obj);
      return;
    }
    if (category === 'freedom' && target.type === 'npc') {
      const npcId = target.id as NpcId;
      const built = buildFreedomNpcDialogue(npcId, state.day, protagonist.firstName, yandere.firstName);
      if (built.discoveredSign) {
        setState((prev) => ({
          ...prev,
          freedomSigns: (prev.freedomSigns ?? []).includes(built.discoveredSign!)
            ? prev.freedomSigns
            : [built.discoveredSign!, ...(prev.freedomSigns ?? [])],
        }));
      }
      appendEventLog({
        day: state.day,
        hour: currentSlot.hour,
        title: built.logTitle,
        detail: built.discoveredSign ?? 'Conversa cotidiana em Sakura-no-Machi.',
        kind: 'npc',
      });
      appendMemory({
        day: state.day,
        hour: currentSlot.hour,
        category: 'conversa',
        title: built.logTitle,
        detail: built.discoveredSign ?? 'Conversa cotidiana em Sakura-no-Machi.',
      });
      setDialogue({ nodes: built.nodes, currentNodeId: built.startId });
      return;
    }
    if (target.type === 'yandere') {
      openAfterlifeScene('hub');
      return;
    }
    if (target.type === 'endprop') {
      const prop = AFTERLIFE_PROPS.find((p) => p.id === target.id);
      if (prop) {
        soundEngine.playDoor();
        if (category === 'prison') {
          recordSilentBehavior({ clueChecks: 1 });
          appendEventLog({
            day: state.day,
            hour: currentSlot.hour,
            title: `Observou: ${prop.label}`,
            detail: 'Ela notou o seu olhar demorado naquele objeto.',
            kind: 'warning',
          });
          setDialogue({
            nodes: {
              p_chk: {
                id: 'p_chk',
                speaker: 'yandere',
                expression: 'cold',
                text: `O que você está olhando com tanta atenção em "${prop.label}", ${protagonist.firstName}? Vem, já está quase na hora da próxima atividade.`,
              },
            },
            currentNodeId: 'p_chk',
          });
          return;
        }
        openAfterlifeScene(prop.sceneKey);
        return;
      }
    }
    if (target.type === 'door') {
      const door = LOCATIONS[state.location].doors.find((d) => d.id === target.id);
      if (category === 'prison') {
        recordSilentBehavior({ exitAttempts: 1, offScheduleVisits: door && door.target !== currentSlot.defaultLocation ? 1 : 0 });
        appendEventLog({
          day: state.day,
          hour: currentSlot.hour,
          title: 'Tentou abrir uma saída',
          detail: `A tranca não cedeu em ${LOCATIONS[state.location].name}.`,
          kind: 'warning',
        });
        soundEngine.playHeartbeat(0.75);
        setDialogue({
          nodes: {
            pr_lock: {
              id: 'pr_lock',
              speaker: 'yandere',
              expression: 'obsessed',
              text: `Essa porta não faz parte do nosso horário de ${currentSlot.hour}, ${protagonist.firstName}. Fica comigo até a hora que eu decidir.`,
            },
          },
          currentNodeId: 'pr_lock',
        });
        return;
      }
      if (door && allowedLocations.includes(door.target)) {
        soundEngine.playDoor();
        setSpawnPosOverride(door.spawnAt);
        setState((prev) => ({ ...prev, location: door.target }));
        showToast(LOCATIONS[door.target].name);
      } else {
        openAfterlifeScene('door');
      }
    }
  };

  const applyNodeSideEffects = (next: ExtendedDialogueNode) => {
    if (next.moveTo) {
      setSpawnPosOverride(LOCATIONS[next.moveTo].spawn);
      setState((prev) => ({ ...prev, location: next.moveTo! }));
    }
    if (next.afterlifeEffect) applyAfterlifeEffect(next.afterlifeEffect);
    if (next.bondDelta || next.defianceDelta || next.emotion) {
      setState((prev) => ({
        ...prev,
        bond: Math.max(0, Math.min(100, prev.bond + (next.bondDelta ?? 0))),
        defiance: Math.max(0, Math.min(100, prev.defiance + (next.defianceDelta ?? 0))),
        expression: next.emotion ?? prev.expression,
      }));
    }
    if (next.silentResist) {
      recordSilentBehavior({ clueChecks: next.silentResist });
    }
    if (next.memTitle && next.memCat) {
      appendMemory({
        day: state.day,
        hour: currentSlot.hour,
        category: next.memCat,
        title: next.memTitle,
        detail: next.text,
      });
      appendEventLog({
        day: state.day,
        hour: currentSlot.hour,
        title: next.memTitle,
        detail: next.text.slice(0, 110),
        kind: 'routine',
      });
    }
  };

  const handleAdvance = () => {
    if (!dialogue) return;
    const node = dialogue.nodes[dialogue.currentNodeId];
    if (!node) {
      setDialogue(null);
      return;
    }
    if (node.nextNodeId && dialogue.nodes[node.nextNodeId]) {
      const next = dialogue.nodes[node.nextNodeId];
      applyNodeSideEffects(next);
      setDialogue({ ...dialogue, currentNodeId: node.nextNodeId });
    } else {
      setDialogue(null);
    }
  };

  const handleChoose = (choice: DialogueChoice) => {
    if (!dialogue) return;
    if (choice.nextNodeId && dialogue.nodes[choice.nextNodeId]) {
      const next = dialogue.nodes[choice.nextNodeId];
      if (choice.nextNodeId === 'intimate_night' || choice.nextNodeId === 'couple_sleep') {
        setFadeMessage('Entre sussurros e promessas, o tempo silencia entre vocês dois...');
        setFadeBlack(true);
        window.setTimeout(() => setFadeBlack(false), 1200);
      }
      applyNodeSideEffects(next);
      setDialogue({ ...dialogue, currentNodeId: choice.nextNodeId });
    } else {
      setDialogue(null);
    }
  };

  const handleAdvanceClock = () => {
    soundEngine.playNotification();
    const nextSlot = ((state.scheduleSlot ?? 0) + 1) % PRISON_SCHEDULE.length;
    const nextDay = nextSlot === 0 ? state.day + 1 : state.day;

    if (category === 'prison') {
      openPrisonSlotScene(nextSlot, nextDay);
      return;
    }

    const nextSlotInfo = PRISON_SCHEDULE[nextSlot];
    setState((prev) => ({
      ...prev,
      day: nextDay,
      scheduleSlot: nextSlot,
      timePeriod: nextSlotInfo.period,
    }));

    // 1. Check 30-day milestone / holiday scenes first
    const milestone = !(state.milestonesSeen ?? []).includes(nextDay)
      ? buildMilestoneDialogue(nextDay, endingId, protagonist.firstName, yandere.firstName)
      : null;
    if (milestone) {
      setActiveEventBanner(milestone.title);
      window.setTimeout(() => setActiveEventBanner((c) => (c === milestone.title ? null : c)), 6000);
      const nodes: Record<string, ExtendedDialogueNode> = {};
      milestone.lines.forEach((ln, idx) => {
        nodes[`ms_${idx}`] = {
          id: `ms_${idx}`,
          speaker: ln.speaker,
          expression: ln.expr,
          text: ln.text,
          nextNodeId: idx < milestone.lines.length - 1 ? `ms_${idx + 1}` : undefined,
        };
      });
      setState((prev) => ({
        ...prev,
        milestonesSeen: [...(prev.milestonesSeen ?? []), nextDay],
      }));
      appendMemory({
        day: nextDay,
        hour: nextSlotInfo.hour,
        category: 'data',
        title: milestone.title,
        detail: milestone.lines[milestone.lines.length - 1].text,
      });
      appendEventLog({
        day: nextDay,
        hour: nextSlotInfo.hour,
        title: milestone.title,
        detail: `Marco alcançado em ${LOCATIONS[state.location].name}.`,
        kind: 'special',
      });
      setDialogue({ nodes, currentNodeId: 'ms_0' });
      return;
    }

    // 2. Check rare conditional events (blackout on rainy nights, distant knock)
    const rare = rollRareEvent(nextDay, nextSlotInfo.period, isRainyDay(nextDay, endingId), category, endingId, state.seenEvents ?? []);
    if (rare) {
      setActiveEventBanner(rare.title);
      window.setTimeout(() => setActiveEventBanner((c) => (c === rare.title ? null : c)), 5600);
      const nodes: Record<string, ExtendedDialogueNode> = {};
      rare.lines.forEach((ln, idx) => {
        nodes[`rr_${idx}`] = {
          id: `rr_${idx}`,
          speaker: ln.speaker,
          expression: ln.expr,
          text: ln.text,
          nextNodeId: idx < rare.lines.length - 1 ? `rr_${idx + 1}` : undefined,
        };
      });
      setState((prev) => ({
        ...prev,
        seenEvents: [...(prev.seenEvents ?? []), rare.id],
      }));
      appendMemory({
        day: nextDay,
        hour: nextSlotInfo.hour,
        category: rare.memoryCategory,
        title: rare.title,
        detail: rare.lines[rare.lines.length - 1].text,
      });
      appendEventLog({
        day: nextDay,
        hour: nextSlotInfo.hour,
        title: rare.title,
        detail: rare.badge,
        kind: 'special',
      });
      setDialogue({ nodes, currentNodeId: 'rr_0' });
      return;
    }

    // 3. Check standard special event on Romantic/Freedom clock advance
    const special = pickSpecialEventForSlot(
      nextDay,
      nextSlot,
      category,
      endingId,
      false,
      state.seenEvents ?? []
    );
    if (special) {
      setActiveEventBanner(special.title);
      window.setTimeout(() => setActiveEventBanner((c) => (c === special.title ? null : c)), 5500);
      const built = special.buildText(protagonist.firstName, yandere.firstName, endingId, false);
      const nodes: Record<string, ExtendedDialogueNode> = {};
      built.lines.forEach((ln, idx) => {
        nodes[`sp_${idx}`] = {
          id: `sp_${idx}`,
          speaker: ln.speaker,
          expression: ln.expr,
          text: ln.text,
          nextNodeId: idx < built.lines.length - 1 ? `sp_${idx + 1}` : undefined,
        };
      });
      setState((prev) => ({
        ...prev,
        seenEvents: (prev.seenEvents ?? []).includes(special.id) ? prev.seenEvents : [...(prev.seenEvents ?? []), special.id],
      }));
      appendMemory({
        day: nextDay,
        hour: nextSlotInfo.hour,
        category: 'evento',
        title: special.title,
        detail: `Evento especial em ${LOCATIONS[state.location].name}.`,
      });
      appendEventLog({
        day: nextDay,
        hour: nextSlotInfo.hour,
        title: special.title,
        detail: `Evento especial em ${LOCATIONS[state.location].name}.`,
        kind: 'special',
      });
      setDialogue({ nodes, currentNodeId: 'sp_0' });
    } else {
      showToast(nextSlot === 0 ? `Amanheceu · Dia ${nextDay}` : `${nextSlotInfo.hour} · ${nextSlotInfo.label}`);
    }
  };

  const handleCapturePhoto = () => {
    const dataUrl = capturePhotoRef.current?.();
    if (!dataUrl) {
      showToast('Não foi possível registrar a foto agora.');
      return;
    }
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 180);
    soundEngine.playNotification();
    const label = `Dia ${state.day} ${currentSlot.hour} · ${LOCATIONS[state.location].name}`;
    setSavedPhotos((prev) => [{ id: `ph_${Date.now()}`, url: dataUrl, label }, ...prev].slice(0, 12));
    appendMemory({
      day: state.day,
      hour: currentSlot.hour,
      category: 'foto',
      title: `Fotografia em ${LOCATIONS[state.location].name}`,
      detail: `Registrada em ${calendarInfo.dateLabel} às ${currentSlot.hour}.`,
    });
    showToast('Foto guardada no Álbum e no Celular!');
  };

  const dailyWhisper = buildDailyObsessiveWhisper(
    state.day,
    state.bond,
    state.defiance,
    protagonist.firstName
  );

  const locMeta = LOCATIONS[state.location];
  const unreadCount = state.messages.filter((m) => !m.read).length + calls.filter((c) => !c.answered && !c.missed).length;
  const dummyTrust: Record<NpcId, number> = { kenji: 72, mei: 62, takahashi: 55, keiko: 68, sato: 64 };
  const phoneGalleryPhotos: PhonePhoto[] = [
    ...savedPhotos.map((p) => ({
      id: p.id,
      title: p.label,
      image: p.url,
      timestamp: p.label,
      caption: 'Foto capturada diretamente no Modo Foto do Pós-Final.',
      suspicious: false,
    })),
    ...(state.receivedPhotos ?? []),
  ];
  const phoneClues: ClueNote[] = [
    ...(state.phoneNotes ?? []),
    ...(state.memories ?? []).slice(0, 8).map((m) => ({
      id: m.id,
      title: `[${MEMORY_CATEGORY_LABELS[m.category]}] ${m.title}`,
      summary: m.detail,
      chapter: 7,
      location: state.location,
      timestamp: `Dia ${m.day} · ${m.hour}`,
    })),
  ];

  const relationshipStage =
    state.bond >= 85
      ? 'Devoção Eterna'
      : state.bond >= 62
      ? 'Vínculo Sombrio'
      : state.bond >= 40
      ? 'Rotina Sufocante'
      : 'Choque Inicial';

  const calendarDays = Array.from({ length: Math.max(30, state.day) }, (_, i) => i + 1);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a060e]">
      <SceneViewport
        location={state.location}
        timePeriod={state.timePeriod}
        cameraMode={cameraMode}
        protagonist={protagonist}
        yandere={yandere}
        yandereExpression={category === 'freedom' ? 'hollow' : emotionMeta.expr}
        chapter={rainy ? 6 : 5}
        hiddenTension={category === 'prison' ? Math.min(0.85, 0.35 + resistanceScore * 0.005) : category === 'freedom' ? 0.08 : 0.3}
        flashlightOn={flashlightOn}
        lookBehind={lookBehind}
        sanity={category === 'freedom' ? 92 : Math.max(25, 100 - state.defiance * 0.4)}
        flags={[]}
        settings={settings}
        spawnPos={spawnPosOverride ?? locMeta.spawn}
        interactionPaused={Boolean(dialogue) || modal !== 'none'}
        onNearbyTargetChange={setNearby}
        onTriggerInteract={handleInteract}
        onPlayerMove={handlePlayerMove}
        capturePhotoRef={capturePhotoRef}
        obsessionLevel={category === 'freedom' ? 0 : category === 'prison' ? 90 : 78}
        peaceful
        hideYandere={category === 'freedom'}
        forceRain={rainy}
        decorConfig={resolvedDecor}
        houseObjects={currentHouseObjects.map((ho) => ({
          id: ho.id,
          label: ho.label,
          sublabel: ho.sublabel,
          pos: ho.pos,
        }))}
      />

      {/* Visual Grading Overlay (pure CSS, zero backdrop-blur over WebGL) */}
      {visualFilter === 'crimson' && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(160,18,48,0.06) 35%, rgba(92,8,28,0.42) 100%)',
            mixBlendMode: 'multiply',
          }}
        />
      )}
      {visualFilter === 'sepia' && (
        <div
          className="fixed inset-0 z-10 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(210,168,110,0.12) 35%, rgba(62,38,22,0.46) 100%)',
          }}
        />
      )}
      {shutterFlash && (
        <div className="fixed inset-0 z-50 bg-white/85 pointer-events-none transition-opacity duration-150" />
      )}

      {/* Top-Left Post-Ending Identity + Clock + Calendar Badge */}
      <div className="fixed top-4 left-4 z-20 max-w-xs bg-[#120a15]/90 border border-[#ff6b8f]/30 rounded-xl px-4 py-3 text-white space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[#ff9eb8]">
            {category === 'prison' ? (
              <Lock className="w-3.5 h-3.5 text-[#ff5c84]" />
            ) : category === 'freedom' ? (
              <Sun className="w-3.5 h-3.5 text-[#7ed3b2]" />
            ) : (
              <Heart className="w-3.5 h-3.5 text-[#ff8aa6]" />
            )}
            <span>{categoryMeta.badge}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#ffe3cc] bg-white/8 px-2 py-0.5 rounded">
            <Clock className="w-3 h-3" />
            {currentSlot.hour}
          </span>
        </div>

        <div className="text-sm font-semibold">
          {state.outcome ? OUTCOME_LABELS[state.outcome] : baseProfile ? baseProfile.modeTitle : 'Vida Após a Fuga'}
        </div>
        <div className="text-xs text-[#dfd1d8] flex items-center gap-1.5 flex-wrap">
          <span>Dia {state.day}{calendarInfo.isInfiniteMode ? ' · ∞' : '/30'}</span>
          <span>·</span>
          <span>{calendarInfo.weekday}</span>
          <span>·</span>
          <span>{calendarInfo.dateLabel}</span>
          {rainy && (
            <span className="inline-flex items-center gap-1 text-[10px] text-[#9ec9f5]">
              <CloudRain className="w-3 h-3" /> Chuva
            </span>
          )}
        </div>
        <div className="text-[11px] text-[#bdaeb6] flex items-center justify-between gap-2">
          <span>{locMeta.name}</span>
          {calendarInfo.specialLabel && (
            <span className="text-[10px] text-[#ffe1a6] truncate">{calendarInfo.specialLabel}</span>
          )}
        </div>
        {category !== 'freedom' && (
          <div className="flex items-center gap-1.5 pt-0.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: emotionMeta.color }}
            />
            <button
              type="button"
              onClick={() => {
                const react = buildYandereSpontaneousReaction(
                  activeEmotionId,
                  endingId,
                  protagonist.firstName,
                  yandere.firstName,
                  state.recentDialogues ?? [],
                  resistanceScore >= 35 ? 'distance' : 'idle'
                );
                setState((prev) => ({
                  ...prev,
                  recentDialogues: [react.text, ...(prev.recentDialogues ?? [])].slice(0, 10),
                }));
                setDialogue({
                  nodes: {
                    em_r: {
                      id: 'em_r',
                      speaker: 'yandere',
                      expression: emotionMeta.expr,
                      text: react.text,
                    },
                  },
                  currentNodeId: 'em_r',
                });
              }}
              className="text-[10px] hover:underline cursor-pointer truncate"
              style={{ color: emotionMeta.color }}
              title={emotionMeta.bodyCue}
            >
              Estado dela: <strong>{emotionMeta.label}</strong>
            </button>
          </div>
        )}

        {category === 'prison' && (
          <div className="pt-1 border-t border-white/10 text-[11px] text-[#ffccd9]">
            <strong>Agora:</strong> {currentSlot.label}
          </div>
        )}

        {activeEventBanner && (
          <div className="inline-flex items-center gap-1.5 text-[11px] bg-[#6e1a36] border border-[#ff8aa6]/50 text-[#ffe8ee] px-2.5 py-1 rounded-lg">
            <Sparkles className="w-3 h-3" />
            <span>Evento: {activeEventBanner}</span>
          </div>
        )}

        {category !== 'freedom' && (
          <button
            type="button"
            onClick={() => setModal('whisper')}
            className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#ffccd9] bg-[#3d1124] hover:bg-[#5e1836] border border-[#ff7ea0]/35 rounded-lg px-2.5 py-1 cursor-pointer"
          >
            <Mail className="w-3 h-3" />
            <span>{dailyWhisper.title}</span>
          </button>
        )}
      </div>

      {/* Top-Right Status Panel (varies cleanly by category!) */}
      {!dialogue && (
        <div className="fixed top-4 right-4 z-20 w-60 bg-[#120a15]/90 border border-white/14 rounded-xl px-3.5 py-2.5 space-y-2 shadow-xl">
          {category === 'romantic' && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-[#ff9eb8] font-medium">
                {relationshipStage}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#ff9eb8] font-medium">Vínculo / Aceitação</span>
                  <span className="tabular-nums text-white font-semibold">{Math.round(state.bond)}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${state.bond}%`, background: 'linear-gradient(90deg, #b81d3d, #ff6b93)' }}
                  />
                </div>
              </div>
              <div className="space-y-1 pt-1 border-t border-white/8">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#e6c28a] flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    Resistência silenciosa
                  </span>
                  <span className="tabular-nums text-white font-semibold">{Math.round(state.defiance)}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${state.defiance}%`, background: 'linear-gradient(90deg, #7d5c2a, #e6c28a)' }}
                  />
                </div>
              </div>
            </>
          )}

          {category === 'prison' && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-[#ff8aa6] font-medium flex items-center gap-1.5">
                <Lock className="w-3 h-3" /> Controle dela · Sem escolhas
              </div>
              <div className="text-[11px] text-[#e8dce2] leading-snug">
                {describeSilentResistanceHint(state.silentResistance)}
              </div>
              <div className="text-[10px] text-[#b9a6b0] pt-1 border-t border-white/10">
                Próximo: {PRISON_SCHEDULE[(slotIdx + 1) % PRISON_SCHEDULE.length].hour} —{' '}
                {PRISON_SCHEDULE[(slotIdx + 1) % PRISON_SCHEDULE.length].label}
              </div>
            </>
          )}

          {category === 'freedom' && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-[#7ed3b2] font-medium">
                Liberdade em Sakura-no-Machi
              </div>
              <div className="text-[11px] text-[#e8f0ec] leading-snug">
                Explore os 9 locais, converse com seus amigos e fique atento a sinais dela.
              </div>
              <div className="text-[10px] text-[#ffd1dc] pt-1 border-t border-white/10">
                Sinais encontrados: <strong>{(state.freedomSigns ?? []).length}</strong>
              </div>
            </>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-36 right-4 z-30 bg-[#1a1120]/95 border border-[#ff7ea0]/45 text-white text-xs font-medium px-4 py-2 rounded-lg shadow-lg animate-fade-up">
          {toast}
        </div>
      )}

      {!dialogue && modal === 'none' && nearby && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={() => handleInteract(nearby)}
            className="flex items-center gap-2.5 px-5 py-2.5 bg-[#160f1c]/95 hover:bg-[#b81d38] border border-[#ff9eb8]/50 text-white text-xs rounded-full shadow-xl cursor-pointer"
          >
            <span className="font-mono bg-white/15 px-1.5 py-0.5 rounded">E</span>
            <span>
              {nearby.sublabel}: <strong>{nearby.label}</strong>
            </span>
          </button>
        </div>
      )}

      {/* Unified Bottom Control Dock tailored to Category */}
      {!dialogue && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2 py-1.5 bg-[#100b14]/92 border border-white/14 rounded-xl shadow-2xl max-w-[96vw] overflow-x-auto">
          {category === 'romantic' && (
            <>
              <button
                type="button"
                onClick={() => openAfterlifeScene('hub')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffdce6] bg-[#69132e] hover:bg-[#8c1b3e] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Conversar</span>
              </button>
              <button
                type="button"
                onClick={() => openAfterlifeScene('couple_hub')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffe3ec] bg-[#521036] hover:bg-[#75184d] border border-[#ff7ea8]/30 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Heart className="w-3.5 h-3.5 text-[#ff8aa6]" />
                <span>Casal</span>
              </button>
              <button
                type="button"
                onClick={() => openAfterlifeScene('meal')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calendar className="w-3.5 h-3.5 text-[#ff8aa6]" />
                <span>Rotina</span>
              </button>
              <button
                type="button"
                onClick={() => setModal('intimate')}
                title="Momentos íntimos românticos e obsessivos (5 locais)"
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffe3ee] bg-[#6e1038] hover:bg-[#8f184a] border border-[#ff7aa8]/40 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Heart className="w-3.5 h-3.5 text-[#ff9cbc]" />
                <span>Íntimo</span>
              </button>
              <button
                type="button"
                onClick={() => openAfterlifeScene('surprise_hub')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#fce4a8] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#f0c878]" />
                <span>Surpresa</span>
              </button>
            </>
          )}

          {category === 'prison' && (
            <>
              <button
                type="button"
                onClick={() => openPrisonSlotScene()}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffdce6] bg-[#69132e] hover:bg-[#8c1b3e] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{currentSlot.label}</span>
              </button>
              <button
                type="button"
                onClick={() => setModal('intimate')}
                title="Momento íntimo imposto por ela (Prisão de Amor)"
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffdce6] bg-[#520c27] hover:bg-[#701235] border border-[#ff5d84]/40 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-[#ff8aa6]" />
                <span>Íntimo</span>
              </button>
              <button
                type="button"
                onClick={handleAdvanceClock}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffe5cc] bg-[#3f1626] hover:bg-[#5c2037] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Próximo horário</span>
              </button>
            </>
          )}

          {category === 'freedom' && (
            <button
              type="button"
              onClick={() => openAfterlifeScene('hub')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#e0fff4] bg-[#164b3c] hover:bg-[#1e6350] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Cotidiano / Sinais</span>
            </button>
          )}

          {category !== 'prison' && (
            <button
              type="button"
              onClick={handleAdvanceClock}
              className="flex items-center gap-1.5 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              title="Avançar horário"
            >
              <Clock className="w-3.5 h-3.5 text-[#f0c878]" />
              <span>{currentSlot.hour}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setModal('house')}
            title="Objetos interativos da casa (H)"
            className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5 text-[#ffd28a]" />
            <span className="hidden sm:inline">Casa</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('decor')}
            title="Decoração do ambiente"
            className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Palette className="w-3.5 h-3.5 text-[#c7a8ff]" />
            <span className="hidden sm:inline">Decor</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('map')}
            className="flex items-center gap-1.5 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Map className="w-3.5 h-3.5" />
            <span>{category === 'prison' ? 'Rotina' : 'Locais'}</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('inventory')}
            title="Inventário (I)"
            className="p-2 text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
          >
            <Backpack className="w-3.5 h-3.5 text-[#e6c28a]" />
          </button>

          <button
            type="button"
            onClick={() => setModal('phone')}
            title="Celular (P / Tab)"
            className="relative flex items-center gap-1 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#d98ca0]" />
            {unreadCount > 0 && (
              <span className="text-[10px] font-semibold bg-[#b81d38] text-white rounded-full px-1.5 leading-tight tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setDiaryTab('calendar');
              setModal('diary');
            }}
            title="Calendário e Diário"
            className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#e6c28a]" />
            <span>Diário</span>
          </button>

          <button
            type="button"
            onClick={handleCapturePhoto}
            title="Tirar foto da cena e salvar no Álbum"
            className="flex items-center gap-1 px-2 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Aperture className="w-3.5 h-3.5 text-[#ff9eb8]" />
          </button>

          <button
            type="button"
            onClick={() => {
              const order: ('default' | 'crimson' | 'sepia')[] = ['default', 'crimson', 'sepia'];
              const next = order[(order.indexOf(visualFilter) + 1) % order.length];
              setVisualFilter(next);
              showToast(next === 'crimson' ? 'Filtro: Carmesim' : next === 'sepia' ? 'Filtro: Sépia' : 'Filtro: Padrão');
            }}
            title="Alternar filtro visual"
            className={`p-2 rounded-lg cursor-pointer shrink-0 ${
              visualFilter !== 'default' ? 'bg-[#4f162b] text-[#ffd1dc]' : 'text-[#ece5e9] hover:bg-white/10'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = ambientMood === 'calm' ? 'intense' : 'calm';
              setAmbientMood(next);
              soundEngine.updateTension(next === 'intense' ? 0.68 : 0.22);
              showToast(next === 'intense' ? 'Som: Tensão obsessiva' : 'Som: Noite calma');
            }}
            title="Alternar clima sonoro"
            className={`p-2 rounded-lg cursor-pointer shrink-0 ${
              ambientMood === 'intense' ? 'bg-[#5c1026] text-[#ff8aa6]' : 'text-[#ece5e9] hover:bg-white/10'
            }`}
          >
            <Music2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setCameraMode((m) => (m === 'first_person' ? 'third_person' : 'first_person'))}
            className="p-2 text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
            title="Alternar câmera (V)"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setFlashlightOn((f) => !f)}
            className={`p-2 rounded-lg cursor-pointer shrink-0 ${
              flashlightOn ? 'bg-[#e8a84a] text-[#141016]' : 'text-[#ece5e9] hover:bg-white/10'
            }`}
            title="Lanterna (F)"
          >
            <Flashlight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onPointerDown={() => setLookBehind(true)}
            onPointerUp={() => setLookBehind(false)}
            onPointerLeave={() => setLookBehind(false)}
            className="p-2 text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
            title="Olhar trás (B)"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenEndings}
            className="px-2 py-2 text-xs text-[#d8cbd1] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Galeria
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="flex items-center gap-1 px-2 py-2 text-xs text-[#ffb8c8] hover:bg-[#b81d38]/35 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {dialogue && dialogue.nodes[dialogue.currentNodeId] && (
        <DialogueOverlay
          node={
            category === 'prison'
              ? { ...dialogue.nodes[dialogue.currentNodeId], choices: undefined }
              : dialogue.nodes[dialogue.currentNodeId]
          }
          protagonist={protagonist}
          yandere={yandere}
          yandereExpression={state.expression}
          flags={[]}
          inventory={state.inventory ?? []}
          settings={settings}
          onAdvance={handleAdvance}
          onChoose={handleChoose}
          onOpenHistory={() => {
            setDiaryTab('history');
            setModal('diary');
          }}
        />
      )}

      {modal === 'phone' && (
        <PhoneModal
          messages={state.messages}
          calls={calls}
          photos={phoneGalleryPhotos}
          clues={phoneClues}
          npcTrust={dummyTrust}
          yandereName={`${yandere.firstName} ${yandere.lastName}`}
          yandereStatusText={`${emotionMeta.label} — ${personality.whisper}`}
          timeText={`${calendarInfo.dateLabel} · ${currentSlot.hour}`}
          flashlightOn={flashlightOn}
          onToggleFlashlight={() => setFlashlightOn((f) => !f)}
          onClose={() => {
            setPhoneNotice(null);
            setModal('none');
          }}
          disableReplies={category === 'prison'}
          disableRepliesHint="Na Prisão de Amor, ela não permite que você responda mensagens livremente."
          notificationBanner={phoneNotice}
          onMarkRead={(id) =>
            setState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) => (m.id === id ? { ...m, read: true } : m)),
            }))
          }
          onReplyMessage={(msgId, optId) => {
            if (category === 'prison') return;
            setState((prev) => {
              const target = prev.messages.find((m) => m.id === msgId);
              const opt = target?.replyOptions?.find((o) => o.id === optId);
              if (!target || !opt) return prev;
              const msgs = [
                ...prev.messages.map((m) => (m.id === msgId ? { ...m, read: true, replied: true } : m)),
                {
                  id: `af_sent_${Date.now()}`,
                  senderId: 'system' as const,
                  senderName: 'Você',
                  text: opt.playerReply,
                  timestamp: currentSlot.hour,
                  read: true,
                  threadId: target.threadId,
                },
                ...(opt.followUp
                  ? [
                      {
                        id: `af_rep_${Date.now() + 1}`,
                        senderId: target.senderId,
                        senderName: target.senderName,
                        text: opt.followUp,
                        timestamp: currentSlot.hour,
                        read: true,
                        threadId: target.threadId,
                      },
                    ]
                  : []),
              ];
              return {
                ...prev,
                bond: Math.max(0, Math.min(100, prev.bond + (optId.includes('sweet') || optId.includes('b') || optId.includes('ok') ? 6 : -3))),
                defiance: Math.max(0, Math.min(100, prev.defiance + (optId.includes('sos') || optId.includes('cold') ? 8 : -2))),
                expression: opt.followUpExpression ?? prev.expression,
                messages: msgs,
              };
            });
            appendMemory({
              day: state.day,
              hour: currentSlot.hour,
              category: 'conversa',
              title: 'Resposta no celular',
              detail: 'Conversa registrada no histórico de mensagens.',
            });
          }}
          onAnswerCall={(callId) => {
            const target = calls.find((c) => c.id === callId);
            setState((prev) => ({
              ...prev,
              bond: Math.min(100, prev.bond + (category === 'romantic' ? 3 : 0)),
              phoneCalls: (prev.phoneCalls ?? []).map((c) =>
                c.id === callId ? { ...c, answered: true, missed: false } : c
              ),
            }));
            if (target) {
              appendMemory({
                day: state.day,
                hour: currentSlot.hour,
                category: 'conversa',
                title: `Chamada atendida: ${target.callerName}`,
                detail: target.title,
              });
              appendEventLog({
                day: state.day,
                hour: currentSlot.hour,
                title: `Atendeu chamada de ${target.callerName}`,
                detail: target.title,
                kind: 'npc',
              });
            }
          }}
          onIgnoreCall={(callId) => {
            const target = calls.find((c) => c.id === callId);
            setState((prev) => ({
              ...prev,
              defiance: Math.min(100, prev.defiance + (category === 'freedom' ? 0 : 4)),
              phoneCalls: (prev.phoneCalls ?? []).map((c) =>
                c.id === callId ? { ...c, answered: false, missed: true } : c
              ),
            }));
            if (category === 'prison') {
              recordSilentBehavior({ exitAttempts: 1 });
            }
            if (target) {
              appendEventLog({
                day: state.day,
                hour: currentSlot.hour,
                title: `Chamada perdida: ${target.callerName}`,
                detail: category === 'prison' ? 'Ela percebeu que você recusou a ligação.' : target.title,
                kind: 'warning',
              });
            }
          }}
          onPlaceCall={(target) => {
            if (category === 'prison' && target !== 'yandere') {
              recordSilentBehavior({ exitAttempts: 1 });
            }
            const c = buildAfterlifeOutgoingCall(
              target,
              state as AfterlifeState,
              protagonist.firstName,
              yandere.firstName
            );
            setState((prev) => ({
              ...prev,
              phoneCalls: [...(prev.phoneCalls ?? []), c],
            }));
            appendEventLog({
              day: state.day,
              hour: currentSlot.hour,
              title: `Ligação para ${c.callerName}`,
              detail: c.title,
              kind: category === 'prison' && target !== 'yandere' ? 'warning' : 'routine',
            });
            return c;
          }}
        />
      )}

      {modal === 'house' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl max-h-[84vh] bg-[#120f18] border border-white/15 rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl text-white">Casa Interativa · {locMeta.name}</h2>
                <p className="text-[11px] text-[#bdaeb6]">
                  {currentHouseObjects.length > 0
                    ? 'Aproxime-se no 3D e aperte [E], ou selecione diretamente abaixo.'
                    : 'Viaje para a casa para interagir com os 16 móveis e objetos.'}
                </p>
              </div>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto game-scroll p-5">
              {currentHouseObjects.length === 0 ? (
                <div className="text-center space-y-3 py-8">
                  <p className="text-xs text-[#a99aa2]">Você não está dentro da casa agora.</p>
                  <button
                    type="button"
                    onClick={() => {
                      const targetHome: LocationId = category === 'freedom' ? 'player_home' : 'yandere_home';
                      setSpawnPosOverride(LOCATIONS[targetHome].spawn);
                      setState((prev) => ({ ...prev, location: targetHome }));
                      setModal('none');
                    }}
                    className="px-4 py-2 bg-[#69132e] hover:bg-[#8c1b3e] text-white text-xs rounded-lg cursor-pointer"
                  >
                    Ir para a casa
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentHouseObjects.map((ho) => {
                    const visited = (state.houseVisits ?? []).includes(ho.id);
                    return (
                      <button
                        key={ho.id}
                        type="button"
                        onClick={() => {
                          setModal('none');
                          triggerHouseObject(ho);
                        }}
                        className="text-left p-3 bg-[#181320] hover:bg-[#2a1929] border border-white/10 rounded-xl transition-colors cursor-pointer space-y-0.5"
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-white">
                          <span>{ho.label}</span>
                          {visited && <span className="text-[10px] text-[#7ed3b2]">✓</span>}
                        </div>
                        <div className="text-[11px] text-[#d98ca0]">{ho.sublabel}</div>
                        <div className="text-[10px] text-[#9c8e96]">{ho.animHint}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {modal === 'decor' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl max-h-[84vh] bg-[#120f18] border border-white/15 rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl text-white">Decoração do Ambiente</h2>
                <p className="text-[11px] text-[#bdaeb6]">
                  {category === 'prison'
                    ? `Na Prisão de Amor, ${yandere.firstName} escolhe cada detalhe da casa — sem alterações permitidas.`
                    : 'Personalize em tempo real a iluminação, cortinas, tapetes e móveis da casa 3D.'}
                </p>
              </div>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto game-scroll p-5 space-y-4">
              {(Object.keys(DECOR_OPTIONS) as DecorSlot[]).map((slot) => {
                const meta = DECOR_OPTIONS[slot];
                const selectedId = currentDecor[slot];
                return (
                  <div key={slot} className="space-y-2">
                    <div className="text-xs font-semibold text-[#ffdce6]">{meta.title}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {meta.items.map((item) => {
                        const active = item.id === selectedId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={category === 'prison'}
                            onClick={() => {
                              setState((prev) => ({
                                ...prev,
                                decor: {
                                  ...(prev.decor ?? getDefaultDecor(endingId)),
                                  [slot]: item.id,
                                },
                              }));
                              appendMemory({
                                day: state.day,
                                hour: currentSlot.hour,
                                category: 'atividade',
                                title: `Decoração: ${item.label}`,
                                detail: `${meta.title} alterado em ${locMeta.name}.`,
                              });
                              showToast(`${meta.title}: ${item.label}`);
                            }}
                            className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                              active
                                ? 'bg-[#3b152a] border-[#ff8aa6]/60 text-white'
                                : 'bg-[#181320] border-white/10 text-[#d8cbd1]'
                            } ${category === 'prison' ? 'opacity-70 cursor-not-allowed' : 'hover:bg-[#2a1929] cursor-pointer'}`}
                          >
                            <span
                              className="w-6 h-6 rounded-md border border-white/25 shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">{item.label}</div>
                              <div className="text-[10px] text-[#9e8f97] truncate">{item.description}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {modal === 'inventory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-[#120f18] border border-white/15 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-white">Inventário</h2>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {(state.inventory ?? []).length === 0 ? (
              <p className="text-xs text-[#a99aa2] text-center py-6">Nenhum item carregado.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto game-scroll">
                {(state.inventory ?? []).map((id) => {
                  const item = ITEMS_CATALOG[id];
                  return (
                    <div key={id} className="p-3 bg-[#181320] border border-white/10 rounded-xl">
                      <div className="text-sm font-semibold text-white">{item?.name ?? id}</div>
                      <div className="text-xs text-[#b5a6af]">{item?.description ?? 'Objeto guardado da sua história em Sakura-no-Machi.'}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {modal === 'map' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-[#120f18] border border-white/15 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-white">
                {category === 'prison' ? 'Rotina Obrigatória do Dia' : category === 'freedom' ? 'Mapa de Sakura-no-Machi' : 'Locais da Vida a Dois'}
              </h2>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {category === 'prison' ? (
              <div className="space-y-2 max-h-[60vh] overflow-y-auto game-scroll">
                {PRISON_SCHEDULE.map((slot, idx) => (
                  <div
                    key={slot.hour}
                    className={`p-3 rounded-xl border ${
                      idx === slotIdx
                        ? 'bg-[#361124] border-[#ff7ea0]/65 text-white'
                        : 'bg-[#181320] border-white/10 text-[#b7a7b0]'
                    }`}
                  >
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{slot.hour} — {slot.label}</span>
                      {idx === slotIdx && <span className="text-[#ff9eb8]">Atual</span>}
                    </div>
                    <div className="text-[11px] opacity-85 mt-0.5">{slot.activityHint}</div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setModal('none');
                    handleAdvanceClock();
                  }}
                  className="w-full py-2.5 bg-[#69132e] hover:bg-[#8c1b3e] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Ir para o próximo horário obrigatório
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[60vh] overflow-y-auto game-scroll">
                {allowedLocations.map((locId: LocationId) => {
                  const l = LOCATIONS[locId];
                  const active = state.location === locId;
                  return (
                    <button
                      key={locId}
                      type="button"
                      disabled={active}
                      onClick={() => {
                        soundEngine.playDoor();
                        setSpawnPosOverride(LOCATIONS[locId].spawn);
                        setState((prev) => ({ ...prev, location: locId }));
                        setModal('none');
                        showToast(l.name);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2a1524] border-[#ff8aa6]/60 text-white'
                          : 'bg-[#181320] border-white/10 hover:border-white/30 text-[#e6dce0]'
                      }`}
                    >
                      <div className="text-sm font-semibold">{l.name}</div>
                      <div className="text-xs text-[#a99aa2]">{active ? 'Local atual' : l.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {modal === 'whisper' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-[#160e18] border border-[#ff8aa6]/35 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#ff9eb8]">
                <Mail className="w-4 h-4" />
                <h2 className="font-display text-lg text-white">{dailyWhisper.title}</h2>
              </div>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[#f2e4ea] italic">“{dailyWhisper.body}”</p>
            <div className="text-right text-[11px] text-[#c799ac]">— {yandere.firstName}</div>
            <button
              type="button"
              onClick={() => setModal('none')}
              className="w-full py-2 text-xs font-medium bg-[#69132e] hover:bg-[#8c1b3e] text-white rounded-xl cursor-pointer"
            >
              Guardar no bolso
            </button>
          </div>
        </div>
      )}

      {modal === 'diary' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl max-h-[84vh] bg-[#120f18] border border-white/15 rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl text-white">Diário · {categoryMeta.badge}</h2>
                <div className="text-[11px] text-[#bdaeb6]">
                  Dia {state.day} · {currentSlot.hour} · {TIME_LABELS[state.timePeriod]}
                </div>
              </div>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 px-5 pt-3">
              <button
                type="button"
                onClick={() => setDiaryTab('memories')}
                className={`px-3 py-1.5 text-xs rounded-lg cursor-pointer ${
                  diaryTab === 'memories' ? 'bg-[#69132e] text-white' : 'bg-white/5 text-[#cbbcc4] hover:bg-white/10'
                }`}
              >
                {category === 'freedom' ? `Sinais (${(state.freedomSigns ?? []).length})` : `Lembranças (${state.memoriesUnlocked.length})`}
              </button>
              <button
                type="button"
                onClick={() => setDiaryTab('calendar')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg cursor-pointer ${
                  diaryTab === 'calendar' ? 'bg-[#69132e] text-white' : 'bg-white/5 text-[#cbbcc4] hover:bg-white/10'
                }`}
              >
                <Calendar className="w-3 h-3" /> Calendário
              </button>
              <button
                type="button"
                onClick={() => setDiaryTab('history')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg cursor-pointer ${
                  diaryTab === 'history' ? 'bg-[#69132e] text-white' : 'bg-white/5 text-[#cbbcc4] hover:bg-white/10'
                }`}
              >
                <History className="w-3 h-3" /> Histórico ({(state.eventLog ?? []).length})
              </button>
              <button
                type="button"
                onClick={() => setDiaryTab('photos')}
                className={`px-3 py-1.5 text-xs rounded-lg cursor-pointer ${
                  diaryTab === 'photos' ? 'bg-[#69132e] text-white' : 'bg-white/5 text-[#cbbcc4] hover:bg-white/10'
                }`}
              >
                Álbum ({savedPhotos.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  const fresh = createFreshState(endingId, protagonist.firstName, yandere.firstName, runState);
                  setState(fresh);
                  setSpawnPosOverride(LOCATIONS[fresh.location].spawn);
                  setModal('none');
                  showToast('Pós-final reiniciado no Dia 1.');
                }}
                className="ml-auto px-2.5 py-1.5 text-[11px] text-[#ff9eb8] hover:bg-[#b81d38]/30 rounded-lg cursor-pointer"
              >
                Reiniciar rota
              </button>
            </div>
            <div className="flex-1 overflow-y-auto game-scroll p-5 space-y-3">
              {diaryTab === 'memories' && (
                <div className="space-y-3">
                  {category === 'freedom' && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-[#ff9eb8]">Sinais encontrados</div>
                      {(state.freedomSigns ?? []).length === 0 ? (
                        <p className="text-xs text-[#9c8e96]">Converse com Kenji, Mei, Keiko, Takahashi ou Oficial Sato para registrar sinais.</p>
                      ) : (
                        (state.freedomSigns ?? []).map((sign, i) => (
                          <div key={`${sign}_${i}`} className="p-3 bg-[#1d1420] border border-[#ff7ea0]/25 rounded-xl text-xs text-[#f6dce4]">
                            {sign}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {(state.memories ?? []).length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-[#ffd28a]">Memórias Persistentes ({(state.memories ?? []).length})</div>
                      {(state.memories ?? []).map((mem) => (
                        <div key={mem.id} className="p-3 bg-[#181420] border border-white/10 rounded-xl text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{mem.title}</span>
                            <span className="text-[10px] text-[#e6c28a] shrink-0">
                              {MEMORY_CATEGORY_LABELS[mem.category]} · Dia {mem.day}
                            </span>
                          </div>
                          <p className="text-[#cbbcc4]">{mem.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {state.memoriesUnlocked.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-[#ff9eb8]">Marcos Clássicos</div>
                      {state.memoriesUnlocked.map((id) => (
                        <div key={id} className="p-3 bg-[#181420] border border-white/10 rounded-xl text-xs text-[#f0e6ec]">
                          {MEMORY_LABELS[id] ?? `Lembrança exclusiva (${categoryMeta.badge})`}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {diaryTab === 'calendar' && (
                <div className="space-y-3">
                  <div className="text-xs text-[#cbbcc4]">
                    Progressão de 30 dias · Hoje: <strong className="text-white">Dia {state.day} ({calendarInfo.weekday}, {calendarInfo.dateLabel})</strong>
                    {calendarInfo.isInfiniteMode && ' · Modo Infinito Ativo'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {calendarDays.map((d) => {
                      const info = getCalendarInfo(d, endingId);
                      const count = (state.eventLog ?? []).filter((e) => e.day === d).length;
                      const reached = d <= state.day;
                      return (
                        <div
                          key={d}
                          className={`p-2.5 rounded-xl border text-[11px] ${
                            d === state.day
                              ? 'bg-[#46132b] border-[#ff8aa6]/70 text-white'
                              : info.isHoliday
                              ? 'bg-[#2a1d14] border-[#f0c878]/45 text-[#fff0cf]'
                              : reached
                              ? 'bg-[#1a1522] border-white/15 text-[#dfd2d8]'
                              : 'bg-[#120f17] border-white/6 text-[#776a72]'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>Dia {d}</span>
                            {info.isRainy && <CloudRain className="w-3 h-3 text-[#9ec9f5]" />}
                          </div>
                          <div className="text-[10px] opacity-80">{info.dateLabel} · {info.weekday.slice(0, 3)}</div>
                          <div className="text-[10px] mt-1 truncate">
                            {info.specialLabel ?? info.milestoneTitle?.split('—')[1]?.trim() ?? (reached ? `${count} reg.` : 'Por vir')}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {diaryTab === 'history' &&
                ((state.eventLog ?? []).length === 0 ? (
                  <p className="text-xs text-[#9c8e96] text-center py-8">Nenhum acontecimento registrado ainda.</p>
                ) : (
                  (state.eventLog ?? []).map((ev) => (
                    <div
                      key={ev.id}
                      className={`p-3 rounded-xl border text-xs ${
                        ev.kind === 'special'
                          ? 'bg-[#2c1528] border-[#f0c878]/40 text-[#fff1d4]'
                          : ev.kind === 'warning' || ev.kind === 'clue'
                          ? 'bg-[#29101a] border-[#ff5d84]/40 text-[#ffdde6]'
                          : 'bg-[#181420] border-white/10 text-[#ece2e6]'
                      }`}
                    >
                      <div className="flex justify-between font-semibold">
                        <span>{ev.title}</span>
                        <span className="font-mono text-[10px] opacity-80">Dia {ev.day} · {ev.hour}</span>
                      </div>
                      <p className="mt-1 opacity-85">{ev.detail}</p>
                    </div>
                  ))
                ))}

              {diaryTab === 'photos' &&
                (savedPhotos.length === 0 ? (
                  <p className="text-xs text-[#9c8e96] text-center py-8">
                    Use o ícone de câmera na barra inferior para salvar fotos reais da cena.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {savedPhotos.map((ph) => (
                      <div key={ph.id} className="bg-[#f3ece8] p-2 rounded-lg text-[#1d141b] shadow-md space-y-1.5">
                        <img src={ph.url} alt={ph.label} className="w-full h-28 object-cover rounded" />
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium truncate">{ph.label}</span>
                          <button
                            type="button"
                            onClick={() => setSavedPhotos((prev) => prev.filter((item) => item.id !== ph.id))}
                            className="text-[#8f2d43] hover:text-[#b81d38] cursor-pointer"
                            title="Excluir foto"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {fadeBlack && (
        <div className="fixed inset-0 z-50 bg-[#050208] transition-opacity duration-500 pointer-events-none flex items-center justify-center px-6 text-center">
          <span className="font-display italic text-xl text-[#ffb8cb]/90">{fadeMessage}</span>
        </div>
      )}
      {modal === 'intimate' && category !== 'freedom' && (
        <IntimateSceneModal
          endingId={endingId}
          category={category}
          protagonist={protagonist}
          yandere={yandere}
          bond={state.bond}
          defiance={state.defiance}
          onClose={() => setModal('none')}
          onApplyDelta={(bondDelta, defianceDelta, note, silentResist) => {
            setState((prev) => ({
              ...prev,
              bond: Math.max(0, Math.min(100, prev.bond + bondDelta)),
              defiance: Math.max(0, Math.min(100, prev.defiance + defianceDelta)),
            }));
            if (silentResist) {
              recordSilentBehavior({ clueChecks: 1 }, note);
            }
            appendMemory({
              day: state.day,
              hour: currentSlot.hour,
              category: 'evento',
              title: note,
              detail: 'Registrado após momento íntimo no Pós-Final.',
            });
            appendEventLog({
              day: state.day,
              hour: currentSlot.hour,
              title: note,
              detail: 'Momento íntimo e aftercare registrados.',
              kind: 'routine',
            });
          }}
          onMoveLocation={(loc) => {
            if (LOCATIONS[loc]) {
              setSpawnPosOverride(LOCATIONS[loc].spawn);
              setState((prev) => ({ ...prev, location: loc }));
            }
          }}
        />
      )}
      {devDebugOpen && state.obsession2 && (
        <ObsessionDebugPanel
          ob={state.obsession2}
          chapter={7}
          onClose={() => setDevDebugOpen(false)}
        />
      )}
    </div>
  );
}
