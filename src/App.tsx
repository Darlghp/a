import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Coins,
  Compass,
  Eye,
  FastForward,
  Flashlight,
  History,
  Home,
  Lightbulb,
  Map,
  MessageCircle,
  Radar,
  Save,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  ActiveDialogue,
  CharacterConfig,
  DialogueChoice,
  DialogueLogEntry,
  EndingId,
  GameSettings,
  GameState,
  LocationId,
  NpcId,
  RelationshipId,
  SaveSlot,
  StatEffects,
} from './types/game';
import {
  DEFAULT_PROTAGONIST,
  DEFAULT_YANDERE,
  getRelationship,
} from './data/customization';
import { LOCATIONS, NPC_PROFILES, TIME_LABELS, TIME_ORDER } from './data/world';
import {
  CHAPTERS,
  CLUE_NOTES_CATALOG,
  buildChapterOpeningScene,
  buildClueScene,
  buildLocationEventScene,
  buildNpcScene,
  buildYandereCatchScene,
  buildYandereInteractionScene,
  createChapterCall,
  createChapterMessage,
  createChapterPhoto,
  createInitialMessages,
  createInitialPhotos,
  createObjectiveReactionMessage,
  getChapterProgress,
} from './data/story';
import {
  deleteSaveSlot,
  getLatestSave,
  loadSaveSlots,
  loadSettings,
  loadUnlockedEndings,
  saveSettings,
  unlockEnding,
  writeSaveSlot,
} from './utils/storage';
import { soundEngine } from './audio/soundEngine';
import { TitleMenu } from './components/TitleMenu';
import { CharacterCreator } from './components/CharacterCreator';
import { SceneViewport, type InteractableTarget } from './components/SceneViewport';
import { DialogueOverlay } from './components/DialogueOverlay';
import { PhoneModal } from './components/PhoneModal';
import {
  EndingHintsModal,
  EndingsGalleryModal,
  HistoryModal,
  InventoryModal,
  JournalModal,
  MapModal,
  SaveLoadModal,
  SettingsModal,
} from './components/GameModals';
import { EndingScreen } from './components/EndingScreen';
import { KeypadLockOverlay, StruggleQteOverlay } from './components/GameplayMechanics';
import { OBSESSION_FLASH_PHRASES, getAmbientWhisperBank } from './data/expandedDialogues';
import { CASSETTE_TAPES, buildCassetteClueScene } from './data/deepLore';
import { buildOutgoingPhoneCall } from './data/yandereInteractions';
import { buildStageMessage, obsessionStage } from './data/obsession';
import {
  buildStage2PhoneMessage,
  ensureObsession2,
  evaluateDynamicRules,
  evaluatePsychologicalEvent,
  getContextualChaseLine2,
  getNpcReaction,
  recordYandereMemory,
} from './data/obsession2';
import { ObsessionDebugPanel } from './components/ObsessionDebugPanel';
import { describeConsequence } from './data/consequences';
import { STATION_SCENE_IDS, buildStationScene } from './data/station';
import type { AlertState } from './engine/stealth';
import { activeRule, buildGiftScene, chaseLine, note, pickRule } from './data/devotion';
import { SurvivalKit } from './components/SurvivalKit';
import { ProximityRadar } from './components/ProximityRadar';

type ModalId =
  | 'none'
  | 'phone'
  | 'inventory'
  | 'history'
  | 'settings'
  | 'save'
  | 'map'
  | 'endings'
  | 'journal'
  | 'hints';

function createInitialGameState(
  protagonist: CharacterConfig,
  yandere: CharacterConfig,
  relationship: RelationshipId
): GameState {
  const rel = getRelationship(relationship);
  const base: GameState = {
    phase: 'playing',
    protagonist,
    yandere,
    relationship,
    chapter: 1,
    day: 1,
    timePeriod: 'morning',
    location: 'school_gate',
    cameraMode: 'third_person',
    hidden: {
      obsession: rel.startingStats.obsession ?? 35,
      jealousy: rel.startingStats.jealousy ?? 25,
      distrust: rel.startingStats.distrust ?? 15,
      affectionIllusion: rel.startingStats.affectionIllusion ?? 20,
      isolationScore: 0,
      escapeReadiness: 0,
    },
    npcTrust: {
      kenji: 52,
      mei: 45,
      takahashi: 48,
      keiko: 50,
      sato: 45,
    },
    inventory: [],
    clues: [],
    flags: [],
    visitedLocations: ['school_gate'],
    talkedNpcs: [],
    messages: [],
    calls: [],
    photos: createInitialPhotos(),
    history: [],
    yandereExpression: 'cute',
    seenScenes: [],
    endingId: null,
    playerPos: [0, 0, 8.2],
    playerYaw: Math.PI,
    chapterObjective: CHAPTERS[0].objective,
    chapterStepsCompleted: [],
    sanity: 100,
    coins: 4,
    flashCharges: 3,
    phoneMuted: false,
    caughtCount: 0,
    unlockedLocks: [],
    achievements: [],
    capturedEvidencePhotos: 0,
  };
  base.messages = createInitialMessages(base);
  return base;
}

function clamp100(n: number): number {
  return Math.max(0, Math.min(100, n));
}

function applyEffectsToState(prev: GameState, effects?: StatEffects): GameState {
  if (!effects) return prev;
  const hidden = {
    obsession: clamp100(prev.hidden.obsession + (effects.obsession ?? 0)),
    jealousy: clamp100(prev.hidden.jealousy + (effects.jealousy ?? 0)),
    distrust: clamp100(prev.hidden.distrust + (effects.distrust ?? 0)),
    affectionIllusion: clamp100(prev.hidden.affectionIllusion + (effects.affectionIllusion ?? 0)),
    isolationScore: clamp100(prev.hidden.isolationScore + (effects.isolationScore ?? 0)),
    escapeReadiness: clamp100(prev.hidden.escapeReadiness + (effects.escapeReadiness ?? 0)),
  };

  const npcTrust = { ...prev.npcTrust };
  if (effects.npcTrust) {
    (Object.keys(effects.npcTrust) as NpcId[]).forEach((k) => {
      npcTrust[k] = clamp100(npcTrust[k] + (effects.npcTrust?.[k] ?? 0));
    });
  }

  let inventory = prev.inventory;
  if (effects.addItem && !inventory.includes(effects.addItem)) {
    inventory = [...inventory, effects.addItem];
    soundEngine.playClue();
  }

  let clues = prev.clues;
  if (effects.addClue && CLUE_NOTES_CATALOG[effects.addClue] && !clues.some((c) => c.id === effects.addClue)) {
    const template = CLUE_NOTES_CATALOG[effects.addClue];
    clues = [
      ...clues,
      {
        ...template,
        chapter: prev.chapter,
        timestamp: TIME_LABELS[prev.timePeriod].split('·')[1]?.trim() ?? '12:00',
      },
    ];
    soundEngine.playClue();
  }

  let flags = prev.flags;
  if (effects.addFlag && !flags.includes(effects.addFlag)) {
    flags = [...flags, effects.addFlag];
  }
  if (effects.removeFlag) {
    flags = flags.filter((f) => f !== effects.removeFlag);
  }

  const baseNext: GameState = {
    ...prev,
    hidden,
    npcTrust,
    inventory,
    clues,
    flags,
    yandereExpression: effects.setExpression ?? prev.yandereExpression,
  };

  // Obsessão 2.0: sincroniza 6 indicadores e registra memórias contextuais
  const obDelta: Record<string, number> = {};
  if (effects.obsession) obDelta.obsession = effects.obsession;
  if (effects.jealousy) obDelta.jealousy = effects.jealousy;
  if (effects.distrust) obDelta.distrust = effects.distrust;
  if (effects.affectionIllusion) obDelta.dependency = Math.round(effects.affectionIllusion * 0.6);
  if (effects.isolationScore) obDelta.control = Math.round(effects.isolationScore * 0.5);
  if (effects.escapeReadiness) obDelta.abandonmentFear = Math.round(effects.escapeReadiness * 0.55);

  let memKind: import('./data/obsession2').MemoryEntryKind | null = null;
  let memSummary = '';
  if (effects.addFlag === 'ob_promise') {
    memKind = 'promise_made';
    memSummary = 'Prometeu encontrá-la mais tarde.';
    obDelta.dependency = (obDelta.dependency ?? 0) + 5;
  } else if (effects.addFlag === 'ob_promise_broken') {
    memKind = 'promise_broken';
    memSummary = 'Quebrou uma promessa marcada com ela.';
    obDelta.abandonmentFear = (obDelta.abandonmentFear ?? 0) + 12;
    obDelta.control = (obDelta.control ?? 0) + 8;
  } else if (effects.addFlag?.startsWith('gift_kept:')) {
    memKind = 'gift_accepted';
    memSummary = 'Aceitou e guardou o presente dela.';
    obDelta.dependency = (obDelta.dependency ?? 0) + 7;
  } else if (effects.addFlag?.startsWith('gift_trash:') || effects.addFlag?.startsWith('gift_back:')) {
    memKind = 'gift_rejected';
    memSummary = 'Recusou ou descartou o presente dela.';
    obDelta.abandonmentFear = (obDelta.abandonmentFear ?? 0) + 9;
    obDelta.control = (obDelta.control ?? 0) + 6;
  } else if ((effects.distrust ?? 0) >= 8) {
    memKind = 'lie_caught';
    memSummary = 'Demonstrou desconfiança diante de uma resposta evasiva.';
  } else if ((effects.affectionIllusion ?? 0) >= 8 && (effects.distrust ?? 0) <= 0) {
    memKind = 'trust';
    memSummary = 'Demonstrou proximidade e acalmou ela.';
  }

  const obPrev = ensureObsession2(baseNext);
  if (memKind) {
    const res = recordYandereMemory(
      baseNext,
      { kind: memKind, summary: memSummary, weight: memKind === 'promise_broken' ? 5 : 3, location: baseNext.location },
      obDelta,
      memSummary
    );
    return {
      ...baseNext,
      hidden: res.hidden,
      obsession2: {
        ...res.obsession2,
        rules: evaluateDynamicRules(res.obsession2, baseNext.chapter),
      },
      yandereExpression: effects.setExpression ?? res.yandereExpression,
    };
  }
  const hasDelta = Object.keys(obDelta).length > 0;
  if (hasDelta) {
    const res = recordYandereMemory(
      baseNext,
      { kind: 'talk_important', summary: 'Mudança emocional após interação.', weight: 1, location: baseNext.location },
      obDelta
    );
    return {
      ...baseNext,
      hidden: res.hidden,
      obsession2: {
        ...res.obsession2,
        rules: evaluateDynamicRules(res.obsession2, baseNext.chapter),
      },
    };
  }
  return { ...baseNext, obsession2: obPrev };
}

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [saveSlots, setSaveSlots] = useState<SaveSlot[]>(() => loadSaveSlots());
  const [unlockedEndings, setUnlockedEndings] = useState<EndingId[]>(() => loadUnlockedEndings());
  const [modal, setModal] = useState<ModalId>('none');
  const [devDebugOpen, setDevDebugOpen] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<InteractableTarget | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogue | null>(null);
  const [spawnOverride, setSpawnOverride] = useState<[number, number, number] | null>(null);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [lookBehind, setLookBehind] = useState(false);
  const [stamina, setStamina] = useState(100);
  const [crouching, setCrouching] = useState(false);
  const [minimapOpen, setMinimapOpen] = useState(true);
  const [playerLivePos, setPlayerLivePos] = useState<{ x: number; z: number; yaw: number }>({
    x: 0,
    z: 8.2,
    yaw: Math.PI,
  });
  const [yandereLivePos, setYandereLivePos] = useState<{ x: number; z: number } | null>(null);
  const [targetEnding, setTargetEnding] = useState<EndingId>('liberdade');
  const [chaseState, setChaseState] = useState<{ chasing: boolean; dist: number }>({
    chasing: false,
    dist: 99,
  });
  const [struggleActive, setStruggleActive] = useState(false);
  const [keypadActive, setKeypadActive] = useState(false);
  const [throwCoinSignal, setThrowCoinSignal] = useState(0);
  const [flashStunSignal, setFlashStunSignal] = useState(0);
  const [isHiding, setIsHiding] = useState(false);
  const [battery, setBattery] = useState(100);
  const [alarmSignal, setAlarmSignal] = useState(0);
  const [alarmWait, setAlarmWait] = useState(0);
  const [alert, setAlert] = useState<{ state: AlertState; suspicion: number }>({ state: 'calm', suspicion: 0 });
  const [whisperText, setWhisperText] = useState<string | null>(null);
  const [flashPhrase, setFlashPhrase] = useState<string | null>(null);
  const [blackoutActive, setBlackoutActive] = useState(false);
  const [radarOpen, setRadarOpen] = useState(true);
  const [holdingBreath, setHoldingBreath] = useState(false);
  const [breathLevel, setBreathLevel] = useState(100);
  const capturePhotoRef = useRef<(() => string | null) | null>(null);

  const [draftProtag, setDraftProtag] = useState<CharacterConfig>(DEFAULT_PROTAGONIST);
  const [draftYandere, setDraftYandere] = useState<CharacterConfig>(DEFAULT_YANDERE);
  const [draftRel, setDraftRel] = useState<RelationshipId>('childhood');

  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState(DEFAULT_PROTAGONIST, DEFAULT_YANDERE, 'childhood')
  );
  const [phase, setPhase] = useState<'title' | 'creator' | 'playing' | 'ending'>('title');
  const toastTimerRef = useRef<number | null>(null);
  const autoAdvanceRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    soundEngine.applySettings(settings);
    saveSettings(settings);
  }, [settings]);

  const appendLog = useCallback(
    (speaker: string, text: string, state: GameState, isChoice = false): DialogueLogEntry => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      speaker,
      text,
      chapter: state.chapter,
      locationName: LOCATIONS[state.location].name,
      timestamp: TIME_LABELS[state.timePeriod].split('·')[1]?.trim() ?? '12:00',
      isChoice,
    }),
    []
  );

  const openScene = useCallback(
    (sceneId: string, nodes: ActiveDialogue['nodes'], startId = 'start') => {
      const first = nodes[startId];
      if (!first) return;
      setGameState((prev) => {
        const next = applyEffectsToState(prev, first.effectsOnEnter);
        const speakerLabel =
          first.speaker === 'narrator'
            ? ''
            : first.speaker === 'protagonist'
            ? next.protagonist.firstName
            : first.speaker === 'yandere'
            ? next.yandere.firstName
            : first.speaker;
        return {
          ...next,
          yandereExpression: first.expression ?? next.yandereExpression,
          history: [...next.history.slice(-160), appendLog(speakerLabel, first.text, next)],
        };
      });
      setActiveDialogue({ sceneId, nodes, currentNodeId: startId });
    },
    [appendLog]
  );

  const triggerEnding = useCallback((endingId: EndingId) => {
    setActiveDialogue(null);
    setModal('none');
    setFlashlightOn(false);
    setChaseState({ chasing: false, dist: 99 });
    const updated = unlockEnding(endingId);
    setUnlockedEndings(updated);
    setGameState((prev) => ({ ...prev, phase: 'ending', endingId }));
    setPhase('ending');
  }, []);

  const advanceChapter = useCallback(() => {
    setGameState((prev) => {
      if (prev.chapter >= 7) return prev;
      const obeyed = activeRule(prev);
      if (obeyed) {
        prev = {
          ...prev,
          hidden: {
            ...prev.hidden,
            affectionIllusion: Math.min(100, prev.hidden.affectionIllusion + 8),
            distrust: Math.max(0, prev.hidden.distrust - 6),
          },
          messages: [...prev.messages, note(prev, `ruleok_${prev.chapter}`, 'Você obedeceu. Eu sabia que você me amava do mesmo jeito.')],
        };
      }
      if (prev.flags.includes('ob_promise')) {
        prev = {
          ...prev,
          flags: [...prev.flags.filter((f) => f !== 'ob_promise'), 'ob_promise_broken'],
          hidden: {
            ...prev.hidden,
            distrust: Math.min(100, prev.hidden.distrust + 10),
            obsession: Math.min(100, prev.hidden.obsession + 6),
          },
        };
      }
      const nextChapter = prev.chapter + 1;
      const meta = CHAPTERS[nextChapter - 1];
      const nextTime =
        nextChapter === 2
          ? 'class'
          : nextChapter === 3
          ? 'lunch'
          : nextChapter === 4
          ? 'afternoon'
          : nextChapter === 5
          ? 'dusk'
          : 'night';

      let nextState: GameState = {
        ...prev,
        chapter: nextChapter,
        timePeriod: nextTime,
        chapterObjective: meta.objective,
        hidden: {
          ...prev.hidden,
          obsession: clamp100(prev.hidden.obsession + 7),
        },
      };

      const chMsg = createChapterMessage(nextChapter, nextState);
      if (chMsg && !nextState.messages.some((m) => m.id === chMsg.id)) {
        nextState = { ...nextState, messages: [...nextState.messages, chMsg] };
        soundEngine.playNotification();
      }
      const chCall = createChapterCall(nextChapter, nextState);
      if (chCall && !nextState.calls.some((c) => c.id === chCall.id)) {
        nextState = { ...nextState, calls: [...nextState.calls, chCall] };
        soundEngine.playRingtone();
      }
      const chPhoto = createChapterPhoto(nextChapter);
      if (chPhoto && !nextState.photos.some((ph) => ph.id === chPhoto.id)) {
        nextState = { ...nextState, photos: [...nextState.photos, chPhoto] };
      }

      const updatedSaves = writeSaveSlot(0, 'Automático', nextState);
      setSaveSlots(updatedSaves);

      window.setTimeout(() => {
        showToast(`Capítulo ${nextChapter} — ${meta.title}`);
        openScene(`ch_open_${nextChapter}`, buildChapterOpeningScene(nextState));
      }, 120);

      return nextState;
    });
  }, [openScene, showToast]);

  const advanceTime = useCallback(() => {
    setGameState((prev) => {
      const idx = TIME_ORDER.indexOf(prev.timePeriod);
      const nextIdx = (idx + 1) % TIME_ORDER.length;
      const nextPeriod = TIME_ORDER[nextIdx];
      showToast(`Horário: ${TIME_LABELS[nextPeriod]}`);
      return {
        ...prev,
        timePeriod: nextPeriod,
        day: nextIdx === 0 ? prev.day + 1 : prev.day,
      };
    });
  }, [showToast]);

  const handleStartNewGame = () => {
    setBattery(100);
    setAlarmWait(0);
    const fresh = createInitialGameState(draftProtag, draftYandere, draftRel);
    setGameState(fresh);
    setSpawnOverride(LOCATIONS[fresh.location].spawn);
    setFlashlightOn(false);
    setChaseState({ chasing: false, dist: 99 });
    setPhase('playing');
    setModal('none');
    const updatedSaves = writeSaveSlot(0, 'Automático', fresh);
    setSaveSlots(updatedSaves);
    soundEngine.playNotification();
    window.setTimeout(() => {
      openScene('ch_open_1', buildChapterOpeningScene(fresh));
    }, 260);
  };

  const handleContinue = () => {
    const latest = getLatestSave();
    if (!latest) return;
    setBattery(100);
    setAlarmWait(0);
    soundEngine.ensureInit();
    setGameState({
      ...latest.state,
      photos: latest.state.photos ?? createInitialPhotos(),
      visitedLocations: latest.state.visitedLocations ?? [latest.state.location],
      talkedNpcs: latest.state.talkedNpcs ?? [],
      sanity: latest.state.sanity ?? 100,
      coins: latest.state.coins ?? 4,
      flashCharges: latest.state.flashCharges ?? 3,
      phoneMuted: latest.state.phoneMuted ?? false,
      caughtCount: latest.state.caughtCount ?? 0,
      unlockedLocks: latest.state.unlockedLocks ?? [],
      achievements: latest.state.achievements ?? [],
      capturedEvidencePhotos: latest.state.capturedEvidencePhotos ?? 0,
    });
    setSpawnOverride(LOCATIONS[latest.state.location].spawn);
    setPlayerLivePos({
      x: LOCATIONS[latest.state.location].spawn[0],
      z: LOCATIONS[latest.state.location].spawn[2],
      yaw: Math.PI,
    });
    setPhase('playing');
    setModal('none');
    showToast(`Carregado: Capítulo ${latest.chapter}`);
  };

  const handleTravel = useCallback(
    (target: LocationId, customSpawn?: [number, number, number]) => {
      if (target === 'yandere_home' && gameState.chapter < 5) {
        showToast('O portão está trancado. Volte a partir do Capítulo 5.');
        return;
      }
      if (target === 'station' && gameState.chapter < 4) {
        showToast('A estação está fechada para obras. Volte no Capítulo 4.');
        return;
      }
      soundEngine.playDoor();
      const dest = customSpawn ?? LOCATIONS[target].spawn;
      setSpawnOverride(dest);
      setPlayerLivePos({ x: dest[0], z: dest[2], yaw: Math.PI });
      setGameState((prev) => {
        const visitedLocations = prev.visitedLocations.includes(target)
          ? prev.visitedLocations
          : [...prev.visitedLocations, target];
        let flags = prev.flags;
        if (prev.chapter >= 6 && (target === 'park' || target === 'rooftop') && !flags.includes('ch6_scouted')) {
          flags = [...flags, 'ch6_scouted'];
        }
        return {
          ...prev,
          location: target,
          playerPos: dest,
          visitedLocations,
          flags,
        };
      });
      setModal('none');
      showToast(LOCATIONS[target].name);

      // Trigger subtle atmospheric location event once
      const ev = buildLocationEventScene(target, gameState);
      if (ev) {
        window.setTimeout(() => {
          openScene(`loc_ev_${target}`, ev);
        }, 550);
      }
    },
    [gameState, openScene, showToast]
  );

  const handleInteract = useCallback(
    (target: InteractableTarget) => {
      soundEngine.ensureInit();
      if (target.type === 'door') {
        const door = LOCATIONS[gameState.location].doors.find((d) => d.id === target.id);
        if (!door) return;
        if (door.requireChapter && gameState.chapter < door.requireChapter) {
          showToast(door.lockedMessage ?? 'Trancado por enquanto.');
          return;
        }
        handleTravel(door.target, door.spawnAt);
      } else if (target.type === 'clue') {
        const clue = LOCATIONS[gameState.location].clues.find((c) => c.id === target.id);
        if (!clue) return;
        if (clue.id === 'yh_usb' && !gameState.unlockedLocks.includes('yh_drawer')) {
          setKeypadActive(true);
          return;
        }
        openScene(
          clue.sceneId,
          STATION_SCENE_IDS.includes(clue.sceneId)
            ? buildStationScene(clue.sceneId, gameState)
            : buildClueScene(clue.sceneId, gameState)
        );
      } else if (target.type === 'npc') {
        const npcId = target.id as NpcId;
        setGameState((prev) => {
          const ob = ensureObsession2(prev);
          const rx = getNpcReaction(npcId, ob);
          const updated = recordYandereMemory(
            prev,
            {
              kind: rx.memKind,
              summary: `Interação com ${npcId}: ${rx.line.slice(0, 72)}`,
              npcId,
              location: prev.location,
              weight: npcId === 'sato' ? 4 : 3,
            },
            rx.delta,
            `Reação após conversar com ${npcId}.`
          );
          return {
            ...prev,
            talkedNpcs: prev.talkedNpcs.includes(npcId) ? prev.talkedNpcs : [...prev.talkedNpcs, npcId],
            hidden: updated.hidden,
            obsession2: {
              ...updated.obsession2,
              rules: evaluateDynamicRules(updated.obsession2, prev.chapter),
            },
            yandereExpression: updated.yandereExpression,
          };
        });
        openScene(`npc_${target.id}`, buildNpcScene(npcId, gameState));
      } else if (target.type === 'yandere') {
        openScene('yandere_talk', buildYandereInteractionScene(gameState));
      } else if (target.type === 'tape') {
        const tape = CASSETTE_TAPES.find((t) => t.id === target.id);
        if (!tape) return;
        soundEngine.playPanicStatic(0.18);
        setGameState((prev) => ({
          ...prev,
          tapesFound: (prev.tapesFound ?? []).includes(tape.id)
            ? prev.tapesFound
            : [...(prev.tapesFound ?? []), tape.id],
          sanity: tape.sanityEffect ? Math.max(0, Math.min(100, prev.sanity + tape.sanityEffect)) : prev.sanity,
        }));
        openScene(`tape_${tape.id}`, buildCassetteClueScene(tape, gameState));
      }
    },
    [gameState, handleTravel, openScene, showToast]
  );

  const handleDirectTalkYandere = useCallback(() => {
    soundEngine.ensureInit();
    setModal('none');
    openScene('yandere_talk', buildYandereInteractionScene(gameState));
  }, [gameState, openScene]);

  const handleThrowCoin = useCallback(() => {
    if (gameState.coins <= 0) {
      showToast('Sem moedas de distração restantes.');
      return;
    }
    setGameState((prev) => ({ ...prev, coins: Math.max(0, prev.coins - 1) }));
    setThrowCoinSignal((n) => n + 1);
    showToast('Moeda lançada para distraí-la!');
  }, [gameState.coins, showToast]);

  const handleFlashStun = useCallback(() => {
    if (gameState.flashCharges <= 0) {
      showToast('Bateria do flash esgotada!');
      return;
    }
    setGameState((prev) => ({ ...prev, flashCharges: Math.max(0, prev.flashCharges - 1) }));
    setFlashStunSignal((n) => n + 1);
  }, [gameState.flashCharges, showToast]);

  const handleTakeEvidencePhoto = useCallback(() => {
    const dataUrl = capturePhotoRef.current?.();
    if (!dataUrl) {
      showToast('Não foi possível capturar a foto agora.');
      return;
    }
    soundEngine.playCameraShutter();
    const nowStr = TIME_LABELS[gameState.timePeriod].split('·')[1]?.trim() ?? '12:00';
    setGameState((prev) => ({
      ...prev,
      capturedEvidencePhotos: prev.capturedEvidencePhotos + 1,
      hidden: {
        ...prev.hidden,
        escapeReadiness: Math.min(100, prev.hidden.escapeReadiness + 4),
      },
      photos: [
        {
          id: `snap_${Date.now()}`,
          title: `Registro · ${LOCATIONS[prev.location].name}`,
          caption: 'Evidência fotografada ao vivo pelo seu celular.',
          timestamp: nowStr,
          image: dataUrl,
          suspicious: true,
        },
        ...prev.photos,
      ].slice(0, 18),
    }));
    showToast('Evidência salva na galeria do celular!');
  }, [gameState.timePeriod, showToast]);

  const handleToggleMute = useCallback(() => {
    setGameState((prev) => {
      const next = !prev.phoneMuted;
      showToast(next ? 'Celular em silêncio: menos rastreamento.' : 'Celular com som ativado.');
      return { ...prev, phoneMuted: next };
    });
  }, [showToast]);

  const handlePlaceCall = useCallback(
    (target: 'yandere' | 'kenji' | 'sato') => {
      const newCall = buildOutgoingPhoneCall(target, gameState);
      setGameState((prev) => {
        const next = applyEffectsToState(prev, newCall.effectsOnAnswer);
        return {
          ...next,
          calls: [...next.calls, newCall],
        };
      });
      return newCall;
    },
    [gameState]
  );

  const handleYandereCatch = useCallback(() => {
    soundEngine.playHeartbeat(0.95);
    setChaseState({ chasing: false, dist: 99 });
    setStruggleActive(true);
  }, []);

  const handleStruggleWin = useCallback(() => {
    setStruggleActive(false);
    setGameState((prev) => ({
      ...prev,
      sanity: Math.max(15, prev.sanity - 8),
      hidden: {
        ...prev.hidden,
        distrust: Math.min(100, prev.hidden.distrust + 8),
      },
    }));
    soundEngine.playDoor();
    showToast('Você conseguiu se soltar! Corra ou se esconda!');
  }, [showToast]);

  const handleStruggleLose = useCallback(() => {
    setStruggleActive(false);
    setGameState((prev) => {
      const updated = {
        ...prev,
        caughtCount: prev.caughtCount + 1,
        sanity: Math.max(0, prev.sanity - 18),
        hidden: { ...prev.hidden, obsession: Math.min(100, prev.hidden.obsession + 9) },
      };
      window.setTimeout(() => {
        openScene('yandere_catch', buildYandereCatchScene(updated));
      }, 60);
      return updated;
    });
  }, [openScene]);

  const handleSanityDrain = useCallback((delta: number) => {
    setGameState((prev) => {
      const nextSanity = Math.max(0, Math.min(100, prev.sanity + delta));
      if (nextSanity === 0 && prev.sanity > 0) {
        soundEngine.playPanicStatic(0.4);
        window.setTimeout(() => setStruggleActive(true), 120);
      }
      return { ...prev, sanity: nextSanity };
    });
  }, []);

  const handleChaseStateChange = useCallback((chasing: boolean, dist: number) => {
    setChaseState((prev) => {
      if (prev.chasing === chasing && Math.abs(prev.dist - dist) < 0.4) return prev;
      return { chasing, dist };
    });
  }, []);

  const handleDialogueAdvance = () => {
    if (!activeDialogue) return;
    const node = activeDialogue.nodes[activeDialogue.currentNodeId];
    if (!node) {
      setActiveDialogue(null);
      return;
    }
    if (node.triggerEnding) {
      triggerEnding(node.triggerEnding);
      return;
    }
    if (node.moveTo) handleTravel(node.moveTo);
    if (node.advanceTime) advanceTime();
    if (node.advanceChapter) {
      setActiveDialogue(null);
      advanceChapter();
      return;
    }
    if (node.nextNodeId && activeDialogue.nodes[node.nextNodeId]) {
      const nextNode = activeDialogue.nodes[node.nextNodeId];
      setGameState((prev) => {
        const updated = applyEffectsToState(prev, nextNode.effectsOnEnter);
        const speakerLabel =
          nextNode.speaker === 'narrator'
            ? ''
            : nextNode.speaker === 'protagonist'
            ? updated.protagonist.firstName
            : nextNode.speaker === 'yandere'
            ? updated.yandere.firstName
            : nextNode.speaker;
        return {
          ...updated,
          yandereExpression: nextNode.expression ?? updated.yandereExpression,
          history: [...updated.history.slice(-160), appendLog(speakerLabel, nextNode.text, updated)],
        };
      });
      setActiveDialogue({ ...activeDialogue, currentNodeId: node.nextNodeId });
    } else {
      setActiveDialogue(null);
    }
  };

  const handleDialogueChoice = (choice: DialogueChoice) => {
    if (!activeDialogue) return;
    setGameState((prev) => {
      const updated = applyEffectsToState(prev, choice.effects);
      const nextSanity =
        choice.id === 'drink_tea' ? Math.min(100, (updated.sanity ?? 100) + 35) : updated.sanity;
      return {
        ...updated,
        sanity: nextSanity,
        history: [...updated.history.slice(-160), appendLog(updated.protagonist.firstName, choice.label, updated, true)],
      };
    });
    if (choice.id === 'drink_tea') {
      showToast('Calma restaurada (+35%)');
    } else {
      const consequence = describeConsequence(choice.effects);
      if (consequence) showToast(consequence);
    }
    if (choice.id === 'lk_take') {
      setGameState((prev) => ({ ...prev, coins: prev.coins + 3 }));
    }

    if (choice.triggerEnding) {
      triggerEnding(choice.triggerEnding);
      return;
    }
    if (choice.moveTo) handleTravel(choice.moveTo);
    if (choice.advanceTime) advanceTime();
    if (choice.advanceChapter) {
      setActiveDialogue(null);
      advanceChapter();
      return;
    }
    if (choice.nextNodeId && activeDialogue.nodes[choice.nextNodeId]) {
      const nextNode = activeDialogue.nodes[choice.nextNodeId];
      setGameState((prev) => {
        const updated = applyEffectsToState(prev, nextNode.effectsOnEnter);
        const speakerLabel =
          nextNode.speaker === 'narrator'
            ? ''
            : nextNode.speaker === 'protagonist'
            ? updated.protagonist.firstName
            : nextNode.speaker === 'yandere'
            ? updated.yandere.firstName
            : nextNode.speaker;
        return {
          ...updated,
          yandereExpression: nextNode.expression ?? updated.yandereExpression,
          history: [...updated.history.slice(-160), appendLog(speakerLabel, nextNode.text, updated)],
        };
      });
      setActiveDialogue({ ...activeDialogue, currentNodeId: choice.nextNodeId });
    } else {
      setActiveDialogue(null);
    }
  };

  // Global keyboard shortcuts (V camera, P phone, I inventory, M map, F flashlight, B look-behind, Esc close)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyV' && modal === 'none') {
        setGameState((prev) => {
          const nextMode = prev.cameraMode === 'first_person' ? 'third_person' : 'first_person';
          showToast(nextMode === 'first_person' ? 'Câmera: Primeira pessoa' : 'Câmera: Terceira pessoa');
          return { ...prev, cameraMode: nextMode };
        });
      } else if (e.code === 'KeyF' && !e.repeat) {
        setFlashlightOn((on) => {
          showToast(!on ? 'Lanterna do celular ligada' : 'Lanterna desligada');
          return !on;
        });
      } else if (e.code === 'KeyB') {
        setLookBehind(true);
      } else if (e.code === 'KeyP' && !activeDialogue) {
        setModal((m) => (m === 'phone' ? 'none' : 'phone'));
      } else if (e.code === 'KeyI' && !activeDialogue) {
        setModal((m) => (m === 'inventory' ? 'none' : 'inventory'));
      } else if (e.code === 'KeyM' && !activeDialogue) {
        setModal((m) => (m === 'map' ? 'none' : 'map'));
      } else if (e.code === 'KeyJ' && !activeDialogue) {
        setModal((m) => (m === 'journal' ? 'none' : 'journal'));
      } else if (e.code === 'KeyH' && !activeDialogue) {
        setModal((m) => (m === 'hints' ? 'none' : 'hints'));
      } else if (e.code === 'KeyT' && !activeDialogue && modal === 'none') {
        handleDirectTalkYandere();
      } else if (e.code === 'KeyG' && !activeDialogue && modal === 'none') {
        handleThrowCoin();
      } else if (e.code === 'KeyU' && !activeDialogue && modal === 'none') {
        handleFlashStun();
      } else if (e.code === 'KeyZ' && !activeDialogue && modal === 'none') {
        handleToggleMute();
      } else if (e.code === 'KeyX' && !activeDialogue && modal === 'none') {
        handleTakeEvidencePhoto();
      } else if (e.code === 'KeyN' && !activeDialogue && modal === 'none') {
        setRadarOpen((v) => !v);
      } else if (e.code === 'Space' && isHiding && !activeDialogue && modal === 'none') {
        e.preventDefault();
        setHoldingBreath(true);
      } else if (e.code === 'KeyD' && e.ctrlKey && e.shiftKey) {
        e.preventDefault();
        setDevDebugOpen((v) => !v);
      } else if (e.code === 'Escape') {
        setModal('none');
        setDevDebugOpen(false);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyB') setLookBehind(false);
      if (e.code === 'Space') setHoldingBreath(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    phase,
    modal,
    activeDialogue,
    showToast,
    handleDirectTalkYandere,
    handleThrowCoin,
    handleFlashStun,
    handleToggleMute,
    handleTakeEvidencePhoto,
    isHiding,
  ]);

  // Dynamic ambient obsession whispers & occasional reality distortion flashes
  useEffect(() => {
    if (phase !== 'playing' || activeDialogue || modal !== 'none' || struggleActive) return;
    if (gameState.hidden.obsession < 45 && gameState.sanity > 65) return;
    const id = window.setInterval(() => {
      const bank = getAmbientWhisperBank(gameState);
      const line = bank[Math.floor(Math.random() * bank.length)];
      setWhisperText(line);
      soundEngine.playWhisperChime();
      window.setTimeout(() => setWhisperText(null), 4200);

      if (gameState.hidden.obsession >= 72 || gameState.sanity < 40) {
        const phrase = OBSESSION_FLASH_PHRASES[Math.floor(Math.random() * OBSESSION_FLASH_PHRASES.length)];
        setFlashPhrase(phrase);
        window.setTimeout(() => setFlashPhrase(null), 650);
      }
    }, Math.max(9500, 19500 - gameState.hidden.obsession * 85));
    return () => window.clearInterval(id);
  }, [phase, activeDialogue, modal, struggleActive, gameState.hidden.obsession, gameState.sanity, gameState.chapter, gameState.phoneMuted]);

  // Periodic indoor/night Power Blackout horror event when obsession or chapter escalates
  useEffect(() => {
    if (phase !== 'playing' || activeDialogue || modal !== 'none' || struggleActive) return;
    if (gameState.chapter < 4 && gameState.hidden.obsession < 70) {
      setBlackoutActive(false);
      return;
    }
    const id = window.setInterval(() => {
      if (Math.random() < 0.42) {
        setBlackoutActive(true);
        soundEngine.playPanicStatic(0.28);
        showToast('Queda de energia! Use a lanterna (F) ou esconda-se (E).');
        window.setTimeout(() => {
          setBlackoutActive(false);
          setGameState((prev) =>
            prev.flags.includes('survived_blackout')
              ? prev
              : { ...prev, flags: [...prev.flags, 'survived_blackout'] }
          );
        }, 7800);
      }
    }, 34000);
    return () => window.clearInterval(id);
  }, [phase, activeDialogue, modal, struggleActive, gameState.chapter, gameState.hidden.obsession, showToast]);

  // Tactile hiding breath-hold loop (Space while hiding restores calmness steadily)
  useEffect(() => {
    if (!isHiding) {
      setHoldingBreath(false);
      setBreathLevel(100);
      return;
    }
    const id = window.setInterval(() => {
      setBreathLevel((prev) => {
        if (holdingBreath) {
          if (prev <= 2) {
            setHoldingBreath(false);
            return 0;
          }
          setGameState((gs) => ({ ...gs, sanity: Math.min(100, gs.sanity + 0.45) }));
          return Math.max(0, prev - 4.2);
        }
        return Math.min(100, prev + 3.4);
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [isHiding, holdingBreath]);

  // Kit de sobrevivência: chá, alarme e bateria da lanterna
  const teaLeft = [1, 2].filter((n) => !gameState.flags.includes(`tea_${gameState.chapter}_${n}`)).length;

  const handleTea = useCallback(() => {
    if (teaLeft === 0) return;
    soundEngine.playClue();
    setGameState((prev) => ({
      ...prev,
      sanity: Math.min(100, prev.sanity + 30),
      flags: [...prev.flags, `tea_${prev.chapter}_${3 - teaLeft}`],
    }));
    showToast('Um gole de chá. Calma +30.');
  }, [teaLeft, showToast]);

  const handleAlarm = useCallback(() => {
    if (alarmWait > 0) return;
    setAlarmSignal((n) => n + 1);
    setAlarmWait(45);
    showToast('Alarme armado aqui. Saia de perto: toca em 4 segundos.');
  }, [alarmWait, showToast]);

  const paused = Boolean(activeDialogue) || modal !== 'none' || struggleActive;

  useEffect(() => {
    if (phase !== 'playing' || paused) return;
    const id = window.setInterval(() => {
      setAlarmWait((w) => Math.max(0, w - 1));
      setBattery((b) => Math.max(0, Math.min(100, b + (flashlightOn ? -1.5 : 0.7))));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, paused, flashlightOn]);

  useEffect(() => {
    if (battery === 0 && flashlightOn) {
      setFlashlightOn(false);
      showToast('A bateria da lanterna acabou. Desligada, ela recarrega aos poucos.');
    }
  }, [battery, flashlightOn, showToast]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || paused || e.target instanceof HTMLInputElement) return;
      if (e.code === 'KeyY') handleTea();
      if (e.code === 'KeyK') handleAlarm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, paused, handleTea, handleAlarm]);

  const focusId = !activeDialogue
    ? null
    : activeDialogue.sceneId.startsWith('npc_')
    ? activeDialogue.sceneId.slice(4)
    : activeDialogue.sceneId.startsWith('yandere')
    ? 'yandere'
    : null;

  // Regra dela: nasce uma por capítulo quando a obsessão é alta
  const rule = activeRule(gameState);
  const talkingTo = activeDialogue?.sceneId.startsWith('npc_') ? (activeDialogue.sceneId.slice(4) as NpcId) : null;

  useEffect(() => {
    if (phase !== 'playing' || activeDialogue) return;
    const next = pickRule(gameState);
    if (!next) return;
    soundEngine.playNotification();
    setGameState((prev) => ({
      ...prev,
      flags: [...prev.flags, `rule:${prev.chapter}:${next.id}`],
      messages: [...prev.messages, note(prev, `rule_${prev.chapter}`, `Uma regrinha, só entre nós: ${next.text} Promete?`)],
    }));
    showToast(`Regra dela: ${next.text}`);
  }, [phase, activeDialogue, gameState.chapter, gameState.hidden.obsession, gameState.flags, showToast]);

  useEffect(() => {
    if (phase !== 'playing' || !rule) return;
    if (!rule.broken({ location: gameState.location, muted: gameState.phoneMuted, talkingTo })) return;
    soundEngine.playPanicStatic(0.3);
    setGameState((prev) => ({
      ...prev,
      flags: [...prev.flags, `rulebroken:${prev.chapter}`],
      hidden: {
        ...prev.hidden,
        obsession: Math.min(100, prev.hidden.obsession + 10),
        jealousy: Math.min(100, prev.hidden.jealousy + 12),
        distrust: Math.min(100, prev.hidden.distrust + 8),
      },
      messages: [...prev.messages, note(prev, `rulebroken_${prev.chapter}`, 'Você quebrou a nossa regra. Tudo bem. Eu vou aí te ensinar de novo, com todo o carinho.')],
    }));
    showToast('Você quebrou a regra dela.');
  }, [phase, rule, gameState.location, gameState.phoneMuted, talkingTo, showToast]);

  // Presente dela: um por capítulo, depois de alguns segundos explorando
  useEffect(() => {
    if (phase !== 'playing' || activeDialogue || modal !== 'none' || struggleActive) return;
    if (gameState.hidden.obsession < 35 || gameState.chapter >= 7 || gameState.flags.includes(`gift:${gameState.chapter}`)) return;
    if (alert.state !== 'calm') return;
    const id = window.setTimeout(() => openScene('gift', buildGiftScene(gameState)), 25000);
    return () => window.clearTimeout(id);
  }, [phase, activeDialogue, modal, struggleActive, alert.state, gameState.location, gameState.chapter, gameState.hidden.obsession, gameState.flags, openScene]);

  // Falas dela durante a perseguição e a busca
  const [chaseText, setChaseText] = useState<string | null>(null);
  useEffect(() => {
    const hunting = alert.state === 'chasing' || alert.state === 'searching';
    if (phase !== 'playing' || !hunting || activeDialogue) {
      setChaseText(null);
      return;
    }
    const speak = () => {
      const ob = ensureObsession2(gameState);
      setChaseText(
        gameState.obsession2
          ? getContextualChaseLine2(ob, alert.state === 'searching')
          : chaseLine(gameState.hidden.obsession, alert.state === 'searching')
      );
    };
    speak();
    const id = window.setInterval(speak, 3800);
    return () => window.clearInterval(id);
  }, [phase, alert.state, activeDialogue, gameState.hidden.obsession, gameState.obsession2]);

  const handleChaseEvent = useCallback(
    (event: 'lunge' | 'found') => {
      soundEngine.playHeartbeat(1);
      if (event === 'found') {
        setGameState((prev) => {
          const updated = recordYandereMemory(
            prev,
            { kind: 'chase', summary: 'Encontrou você durante uma perseguição.', location: prev.location, weight: 4 },
            { control: 6, obsession: 4 },
            'Te encontrou após perseguição.'
          );
          return { ...prev, hidden: updated.hidden, obsession2: updated.obsession2 };
        });
      }
      showToast(event === 'lunge' ? 'Ela vai avançar! Saia da frente!' : '“Achei você.” Prenda a respiração da próxima vez.');
    },
    [showToast]
  );

  // Ela manda mensagem exclusiva quando o estágio comportamental sobe (Estágios 1–4)
  useEffect(() => {
    if (phase !== 'playing' || activeDialogue) return;
    const ob = ensureObsession2(gameState);
    if (ob.stage > 0 && !gameState.messages.some((m) => m.id === `ob2_stage_${ob.stage}`)) {
      soundEngine.playNotification();
      setGameState((prev) => ({
        ...prev,
        messages: [...prev.messages, buildStage2PhoneMessage(prev, ob.stage as 1 | 2 | 3 | 4)],
      }));
      return;
    }
    const legacyStage = obsessionStage(gameState.hidden.obsession);
    if (legacyStage === 0 || gameState.messages.some((m) => m.id === `ob_stage_${legacyStage}`)) return;
    soundEngine.playNotification();
    setGameState((prev) => ({ ...prev, messages: [...prev.messages, buildStageMessage(prev, legacyStage)] }));
  }, [phase, activeDialogue, gameState.hidden.obsession, gameState.obsession2, gameState.messages]);

  // Eventos psicológicos contextuais (baseados nos 6 eixos e memória real)
  useEffect(() => {
    if (phase !== 'playing' || activeDialogue || modal !== 'none' || gameState.chapter >= 7) return;
    const ob = ensureObsession2(gameState);
    const ev = evaluatePsychologicalEvent(gameState, ob);
    if (!ev) return;
    const updated = recordYandereMemory(
      gameState,
      { kind: 'event', summary: ev.title, location: gameState.location, weight: 4 },
      ev.delta,
      `Evento psicológico: ${ev.title}`
    );
    setGameState((prev) => ({
      ...prev,
      hidden: updated.hidden,
      obsession2: {
        ...updated.obsession2,
        unlockedEvents: [...updated.obsession2.unlockedEvents, ev.id],
      },
      yandereExpression: updated.yandereExpression,
    }));
    openScene(`psy_${ev.id}`, {
      start: {
        id: 'start',
        speaker: 'yandere',
        expression: updated.yandereExpression,
        text: ev.text,
      },
    });
  }, [phase, activeDialogue, modal, gameState.location, gameState.chapter, gameState.clues.length, gameState.talkedNpcs.length]);

  // Automatic chapter goal tracking + dynamic Yandere reaction messages + automatic chapter advance
  const chapterProgress = useMemo(() => getChapterProgress(gameState), [gameState]);

  useEffect(() => {
    if (phase !== 'playing' || gameState.chapter >= 7) return;
    const newlyDone = chapterProgress.completedIds.filter(
      (id) => !gameState.chapterStepsCompleted.includes(id)
    );
    if (newlyDone.length > 0) {
      const firstGoal = chapterProgress.goals.find((g) => g.id === newlyDone[0]);
      if (firstGoal) showToast(`Objetivo concluído: ${firstGoal.label}`);
      setGameState((prev) => {
        let messages = prev.messages;
        let sentReaction = false;
        for (const gid of newlyDone) {
          const rx = createObjectiveReactionMessage(gid, prev);
          if (rx && !messages.some((m) => m.id === rx.id)) {
            messages = [...messages, rx];
            sentReaction = true;
          }
        }
        if (sentReaction) soundEngine.playNotification();
        return {
          ...prev,
          messages,
          chapterStepsCompleted: Array.from(new Set([...prev.chapterStepsCompleted, ...newlyDone])),
        };
      });
    }
  }, [phase, gameState.chapter, gameState.chapterStepsCompleted, chapterProgress, showToast]);

  useEffect(() => {
    if (
      phase !== 'playing' ||
      gameState.chapter >= 7 ||
      !chapterProgress.allDone ||
      activeDialogue ||
      modal !== 'none'
    ) {
      if (autoAdvanceRef.current) {
        window.clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }
      return;
    }
    if (!autoAdvanceRef.current) {
      showToast(`Objetivos completos! Avançando para o Capítulo ${gameState.chapter + 1}...`);
      autoAdvanceRef.current = window.setTimeout(() => {
        autoAdvanceRef.current = null;
        advanceChapter();
      }, 1500);
    }
    return () => {
      if (autoAdvanceRef.current) {
        window.clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }
    };
  }, [phase, gameState.chapter, chapterProgress.allDone, activeDialogue, modal, advanceChapter, showToast]);

  const handlePlayerMove = useCallback(
    (pos: [number, number, number], yaw: number, yanPos?: [number, number, number]) => {
      setPlayerLivePos((prev) => {
        if (Math.hypot(prev.x - pos[0], prev.z - pos[2]) < 0.25 && Math.abs(prev.yaw - yaw) < 0.14) {
          return prev;
        }
        return { x: pos[0], z: pos[2], yaw };
      });
      if (yanPos) {
        setYandereLivePos((prev) => {
          if (prev && Math.hypot(prev.x - yanPos[0], prev.z - yanPos[2]) < 0.3) return prev;
          return { x: yanPos[0], z: yanPos[2] };
        });
      }
    },
    []
  );

  const hiddenTension = useMemo(() => {
    const h = gameState.hidden;
    return Math.min(
      1,
      ((h.obsession * 0.35 + h.jealousy * 0.32 + h.distrust * 0.33) / 100) * 0.65 +
        (gameState.chapter - 1) * 0.08
    );
  }, [gameState.hidden, gameState.chapter]);

  const yandereStatusText = useMemo(() => {
    const h = gameState.hidden;
    if (h.jealousy > 70) return 'por que falou com ele?';
    if (h.distrust > 65) return 'estou olhando para a sua rua';
    if (h.obsession > 72) return 'você é só meu';
    if (gameState.chapter >= 5) return 'não vá embora';
    return 'pensando em você';
  }, [gameState.hidden, gameState.chapter]);

  const unreadAlerts =
    gameState.messages.filter((m) => !m.read).length +
    gameState.calls.filter((c) => !c.answered && !c.missed).length +
    gameState.photos.filter((ph) => ph.suspicious).length;

  const latestSave = useMemo(() => getLatestSave(), [saveSlots]);

  if (phase === 'title') {
    return (
      <>
        <TitleMenu
          latestSave={latestSave}
          unlockedEndings={unlockedEndings}
          onNewGame={() => setPhase('creator')}
          onContinue={handleContinue}
          onOpenEndings={() => setModal('endings')}
          onOpenSettings={() => setModal('settings')}
        />
        {modal === 'settings' && (
          <SettingsModal settings={settings} onChange={setSettings} onClose={() => setModal('none')} />
        )}
        {modal === 'endings' && (
          <EndingsGalleryModal unlockedEndings={unlockedEndings} onClose={() => setModal('none')} />
        )}
      </>
    );
  }

  if (phase === 'creator') {
    return (
      <CharacterCreator
        protagonist={draftProtag}
        yandere={draftYandere}
        relationship={draftRel}
        onChangeProtagonist={setDraftProtag}
        onChangeYandere={setDraftYandere}
        onChangeRelationship={setDraftRel}
        onBack={() => setPhase('title')}
        onStartGame={handleStartNewGame}
      />
    );
  }

  if (phase === 'ending' && gameState.endingId) {
    return (
      <>
        <EndingScreen
          endingId={gameState.endingId}
          protagonist={gameState.protagonist}
          yandere={gameState.yandere}
          relationship={gameState.relationship}
          runState={gameState}
          settings={settings}
          unlockedCount={unlockedEndings.length}
          onReturnTitle={() => {
            setModal('none');
            setPhase('title');
          }}
          onOpenEndings={() => setModal('endings')}
        />
        {modal === 'endings' && (
          <EndingsGalleryModal unlockedEndings={unlockedEndings} onClose={() => setModal('none')} />
        )}
      </>
    );
  }

  const chapterMeta = CHAPTERS[gameState.chapter - 1] ?? CHAPTERS[0];
  const locMeta = LOCATIONS[gameState.location];
  const clockStr = TIME_LABELS[gameState.timePeriod].split('·')[1]?.trim() ?? '12:00';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0a0e]">
      {alert.state !== 'calm' && !activeDialogue && modal === 'none' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 w-44 text-center pointer-events-none bg-[#0f0a12]/90 border border-white/15 rounded-lg px-3 py-1.5">
          <div className="text-[11px] font-semibold text-[#ffd0da]">
            {alert.state === 'chasing' ? 'Ela viu você!' : alert.state === 'searching' ? 'Ela está procurando...' : 'Ela notou algo'}
          </div>
          <div className="mt-1 h-1 bg-white/15 rounded-full overflow-hidden">
            <div className="h-full bg-[#ff3d63]" style={{ width: `${alert.state === 'chasing' ? 100 : alert.suspicion}%` }} />
          </div>
        </div>
      )}
      {rule && !paused && (
        <div className="fixed left-4 top-[310px] z-20 w-40 bg-[#2a0a16]/90 border border-[#ff6b8f]/40 rounded-xl px-2.5 py-2 text-[11px] text-[#ffdbe4] pointer-events-none">
          <div className="font-semibold text-[#ff8aa6]">Regra dela</div>
          {rule.text}
        </div>
      )}
      {chaseText && !paused && (
        <p className="fixed top-36 left-1/2 -translate-x-1/2 z-20 w-[80vw] max-w-md text-center italic text-base text-[#ffc2d1] drop-shadow-[0_2px_6px_rgba(0,0,0,1)] pointer-events-none">
          “{chaseText}”
        </p>
      )}
      {!paused && (
        <SurvivalKit battery={battery} teaLeft={teaLeft} alarmWait={alarmWait} onTea={handleTea} onAlarm={handleAlarm} />
      )}
      <SceneViewport
        location={gameState.location}
        timePeriod={gameState.timePeriod}
        cameraMode={gameState.cameraMode}
        protagonist={gameState.protagonist}
        yandere={gameState.yandere}
        yandereExpression={gameState.yandereExpression}
        chapter={gameState.chapter}
        hiddenTension={hiddenTension}
        jealousy={gameState.hidden.jealousy}
        distrust={gameState.hidden.distrust}
        control={gameState.obsession2?.axes.control ?? 0}
        abandonmentFear={gameState.obsession2?.axes.abandonmentFear ?? 0}
        onAlertChange={(state, suspicion) =>
          setAlert((prev) => (prev.state === state && prev.suspicion === suspicion ? prev : { state, suspicion }))
        }
        flashlightOn={flashlightOn && battery > 0}
        focusId={focusId}
        alarmSignal={alarmSignal}
        obsession={gameState.hidden.obsession}
        holdingBreath={holdingBreath}
        onChaseEvent={handleChaseEvent}
        lookBehind={lookBehind}
        phoneMuted={gameState.phoneMuted}
        sanity={gameState.sanity}
        throwCoinSignal={throwCoinSignal}
        flashStunSignal={flashStunSignal}
        capturePhotoRef={capturePhotoRef}
        flags={gameState.flags}
        settings={settings}
        spawnPos={spawnOverride ?? locMeta.spawn}
        interactionPaused={Boolean(activeDialogue) || modal !== 'none' || struggleActive || keypadActive}
        onNearbyTargetChange={setNearbyTarget}
        onTriggerInteract={handleInteract}
        onYandereCatch={handleYandereCatch}
        onChaseStateChange={handleChaseStateChange}
        onSanityDrain={handleSanityDrain}
        onHidingChange={(h) => setIsHiding(h)}
        onStunFeedback={(hit) =>
          showToast(hit ? 'Flash acertou! Ela recuou atordoada!' : 'Flash disparado, mas longe demais.')
        }
        onStaminaChange={(st, cr) => {
          setStamina(st);
          setCrouching(cr);
        }}
        onPlayerMove={handlePlayerMove}
        obsessionLevel={gameState.hidden.obsession}
        blackoutActive={blackoutActive}
      />
      {blackoutActive && !activeDialogue && modal === 'none' && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-20 pointer-events-none px-4 py-1.5 rounded-full bg-[#360614]/92 border border-[#ff4d75]/55 text-xs text-[#ffd2de] font-medium">
          Apagão — ela está mais perto no escuro (F lanterna)
        </div>
      )}

      {/* Top-Left Chapter Overlay with live trackable objectives */}
      <div className="fixed top-4 left-4 z-20 pointer-events-none max-w-xs sm:max-w-sm bg-[#0f0c14]/90 border border-white/12 rounded-xl px-4 py-3 space-y-2 shadow-xl">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#e0a2b4] tracking-wide">
          <span>
            Capítulo {chapterMeta.number} · {chapterMeta.title}
          </span>
          {chapterProgress.totalCount > 0 && (
            <span className="tabular-nums text-[#f0c7d3]">
              {chapterProgress.doneCount}/{chapterProgress.totalCount}
            </span>
          )}
        </div>
        <div className="text-sm font-medium text-white">
          {locMeta.name}
          <span className="text-[#a99aa2] font-normal text-xs ml-2">
            {TIME_LABELS[gameState.timePeriod]}
          </span>
        </div>
        <ul className="space-y-1 pt-0.5 border-t border-white/8">
          {chapterProgress.goals.map((g) => {
            const ok = chapterProgress.completedIds.includes(g.id);
            return (
              <li key={g.id} className="flex items-start gap-1.5 text-[11px] leading-snug">
                {ok ? (
                  <Check className="w-3.5 h-3.5 text-[#e69eb3] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-3 h-3 text-[#7a6b75] shrink-0 mt-0.5" />
                )}
                <span className={ok ? 'line-through text-[#9c8d96]' : 'text-[#e8e0e4]'}>
                  {g.label}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Top-Right Obsession Bar + compact toggleable Mini-map */}
      {!activeDialogue && (
        <div className="fixed top-4 right-4 z-20 flex flex-col items-end gap-2">
          {(() => {
            const obs = Math.round(gameState.hidden.obsession);
            const stage =
              obs >= 85
                ? 'Total'
                : obs >= 65
                ? 'Obsessiva'
                : obs >= 45
                ? 'Fixação'
                : obs >= 25
                ? 'Apego'
                : 'Discreta';
            return (
              <div className="w-48 sm:w-52 bg-[#0f0c14]/90 border border-[#d98ca0]/25 rounded-xl px-3.5 py-2.5 shadow-xl space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#f0c7d3] font-medium">
                      Obsessão · {stage}
                    </span>
                    <span className="tabular-nums text-white font-semibold">{obs}%</span>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${obs}%`,
                        background:
                          obs >= 80
                            ? 'linear-gradient(90deg, #a81c38, #f0385e)'
                            : 'linear-gradient(90deg, #6e1c34, #d93b5a)',
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1 pt-1 border-t border-white/8">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#9de0cc]">Calma</span>
                    <span className="tabular-nums text-[#e8f5f0] font-semibold">
                      {Math.round(gameState.sanity)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.round(gameState.sanity)}%`,
                        background:
                          gameState.sanity < 35
                            ? 'linear-gradient(90deg, #b81d38, #ff5d78)'
                            : 'linear-gradient(90deg, #2e8a74, #7be0c4)',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {(stamina < 98 || crouching) && (
            <div className="pointer-events-none bg-[#0f0c14]/88 border border-white/10 rounded-lg px-3 py-1.5 flex items-center gap-2.5 text-[11px] text-[#e5dce0]">
              {crouching && <span className="text-[#d98ca0]">Silencioso</span>}
              {stamina < 98 && (
                <div className="w-20 h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#e6a8bc] transition-all duration-100"
                    style={{ width: `${stamina}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {modal === 'none' && (
            <div className="hidden sm:flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={() => setMinimapOpen((v) => !v)}
                className="flex items-center gap-1 px-2.5 py-1 bg-[#0f0c14]/88 hover:bg-[#1c1624] border border-white/12 rounded-lg text-[10px] text-[#d8cbd1] cursor-pointer"
              >
                <Compass className="w-3 h-3 text-[#d98ca0]" />
                <span>{minimapOpen ? 'Ocultar mapa' : 'Minimapa'}</span>
              </button>

              {minimapOpen &&
                (() => {
                  const b = locMeta.bounds;
                  const W = 132;
                  const H = 104;
                  const mapX = (x: number) =>
                    10 + ((x - b.minX) / Math.max(1, b.maxX - b.minX)) * (W - 20);
                  const mapY = (z: number) =>
                    10 + ((z - b.minZ) / Math.max(1, b.maxZ - b.minZ)) * (H - 20);
                  const px = mapX(playerLivePos.x);
                  const py = mapY(playerLivePos.z);
                  const activeNpcs = (Object.keys(NPC_PROFILES) as NpcId[]).filter(
                    (id) =>
                      NPC_PROFILES[id].schedule[gameState.timePeriod] === gameState.location &&
                      NPC_PROFILES[id].posInLocation[gameState.location]
                  );
                  const yanPos: [number, number, number] = yandereLivePos
                    ? [yandereLivePos.x, 0, yandereLivePos.z]
                    : gameState.chapter % 2 === 0
                    ? locMeta.yandereAltSpot
                    : locMeta.yandereSpot;
                  return (
                    <div className="bg-[#0f0c14]/88 border border-white/12 rounded-xl p-1.5 shadow-xl">
                      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block">
                        <rect
                          x={6}
                          y={6}
                          width={W - 12}
                          height={H - 12}
                          rx={8}
                          fill="#181320"
                          stroke="rgba(255,255,255,0.12)"
                        />
                        {locMeta.doors.map((d) => (
                          <rect
                            key={d.id}
                            x={mapX(d.pos[0]) - 3.5}
                            y={mapY(d.pos[2]) - 3.5}
                            width={7}
                            height={7}
                            rx={1.5}
                            fill="#8b7c9e"
                          />
                        ))}
                        {locMeta.clues.map((c) => {
                          const vis =
                            gameState.chapter >= c.minChapter &&
                            (!c.requireFlag || gameState.flags.includes(c.requireFlag)) &&
                            (!c.hideIfFlag || !gameState.flags.includes(c.hideIfFlag));
                          if (!vis) return null;
                          return (
                            <circle
                              key={c.id}
                              cx={mapX(c.pos[0])}
                              cy={mapY(c.pos[2])}
                              r={3}
                              fill="#f0c878"
                            />
                          );
                        })}
                        {activeNpcs.map((id) => {
                          const np = NPC_PROFILES[id].posInLocation[gameState.location]!;
                          return (
                            <circle
                              key={id}
                              cx={mapX(np[0])}
                              cy={mapY(np[2])}
                              r={3}
                              fill="#7cc2a5"
                            />
                          );
                        })}
                        {gameState.hidden.obsession >= 45 && (
                          <circle
                            cx={mapX(yanPos[0])}
                            cy={mapY(yanPos[2])}
                            r={3.5}
                            fill="#e02849"
                            opacity={0.75}
                          />
                        )}
                        <g transform={`translate(${px}, ${py})`}>
                          <line
                            x1={0}
                            y1={0}
                            x2={Math.sin(playerLivePos.yaw) * 8}
                            y2={Math.cos(playerLivePos.yaw) * 8}
                            stroke="#ffffff"
                            strokeWidth={1.6}
                          />
                          <circle r={3.6} fill="#ffffff" stroke="#181320" strokeWidth={1} />
                        </g>
                      </svg>
                    </div>
                  );
                })()}
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-36 right-4 z-30 bg-[#18131f]/95 border border-[#d98ca0]/45 text-[#f7eff2] text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg animate-fade-up max-w-xs">
          {toast}
        </div>
      )}

      {!activeDialogue && modal === 'none' && chaseState.chasing && chaseState.dist < 10 && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-[#240610]/94 border border-[#ff3d63]/70 text-[#ffd7e0] text-xs font-medium px-4 py-2 rounded-full shadow-2xl animate-pulse whitespace-nowrap">
          {gameState.yandere.firstName} está atrás de você ·{' '}
          <span className="tabular-nums font-semibold">{Math.max(1, Math.round(chaseState.dist))}m</span>
        </div>
      )}

      {!activeDialogue && modal === 'none' && nearbyTarget && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={() => handleInteract(nearbyTarget)}
            className="flex items-center gap-3 px-5 py-2.5 bg-[#120f18]/94 hover:bg-[#b81d38] border border-[#e0a2b4]/55 text-white text-sm rounded-full shadow-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="font-mono text-xs bg-white/15 px-1.5 py-0.5 rounded">E</span>
            <span>
              {nearbyTarget.sublabel}: <strong>{nearbyTarget.label}</strong>
            </span>
          </button>
        </div>
      )}

      {!activeDialogue && modal === 'none' && radarOpen && (
        <div className="fixed bottom-24 left-4 z-20 hidden sm:flex flex-col items-center gap-1 pointer-events-none">
          <ProximityRadar
            location={gameState.location}
            chapter={gameState.chapter}
            flags={gameState.flags}
            playerX={playerLivePos.x}
            playerZ={playerLivePos.z}
            playerYaw={playerLivePos.yaw}
            yanderePos={yandereLivePos}
            blackoutActive={blackoutActive}
            obsession={gameState.hidden.obsession}
          />
          <span className="text-[10px] text-[#e6d7df]/75 bg-[#0f0c14]/78 px-2 py-0.5 rounded-full border border-white/10">
            Radar (N)
          </span>
        </div>
      )}

      {!activeDialogue && modal === 'none' && settings.showControlsHint && !hudCollapsed && (
        <div className="fixed bottom-[82px] right-4 z-10 pointer-events-none hidden lg:block text-[11px] text-[#e6dce0]/75 bg-[#0f0c14]/72 px-3 py-1.5 rounded-lg border border-white/8">
          WASD mover · Shift correr · C agachar · B olhar trás · F lanterna · V câmera · T falar · N radar · G moeda · U flash · X foto · H dicas
        </div>
      )}

      {/* Collapsible Unified Bottom HUD Dock */}
      {!activeDialogue && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[96vw]">
          <button
            type="button"
            onClick={() => setHudCollapsed((c) => !c)}
            className="flex items-center gap-1 px-3 py-1 bg-[#120f18]/90 hover:bg-[#1e1828] border border-white/12 text-[11px] text-[#d4c8ce] rounded-t-lg rounded-b-sm cursor-pointer whitespace-nowrap"
          >
            {hudCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{hudCollapsed ? 'Mostrar barra' : 'Ocultar barra'}</span>
          </button>

          {!hudCollapsed && (
            <div className="flex items-center gap-1 px-2 py-1.5 bg-[#0f0c14]/92 border border-white/12 rounded-xl shadow-2xl overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() =>
                  setGameState((prev) => {
                    const next = prev.cameraMode === 'first_person' ? 'third_person' : 'first_person';
                    showToast(next === 'first_person' ? 'Primeira pessoa' : 'Terceira pessoa');
                    return { ...prev, cameraMode: next };
                  })
                }
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5 text-[#d98ca0]" />
                <span>{gameState.cameraMode === 'first_person' ? '1ª Pessoa' : '3ª Pessoa'}</span>
              </button>

              <button
                type="button"
                onClick={() => setFlashlightOn((f) => !f)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs rounded-lg cursor-pointer whitespace-nowrap shrink-0 ${
                  flashlightOn ? 'bg-[#e8a84a] text-[#141016]' : 'text-[#ece5e9] hover:bg-white/10'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5" />
                <span>Lanterna</span>
              </button>

              <button
                type="button"
                onClick={() => setModal('phone')}
                className="relative flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#d98ca0]" />
                <span>Celular</span>
                {unreadAlerts > 0 && (
                  <span className="ml-0.5 text-[10px] font-semibold bg-[#b81d38] text-white rounded-full px-1.5 leading-tight tabular-nums">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setModal('inventory')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Backpack className="w-3.5 h-3.5" />
                <span>Inventário</span>
              </button>

              <button
                type="button"
                onClick={() => setModal('map')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Map className="w-3.5 h-3.5" />
                <span>Mapa</span>
              </button>

              <button
                type="button"
                onClick={() => setModal('journal')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#d98ca0]" />
                <span>Diário</span>
              </button>

              <button
                type="button"
                onClick={handleDirectTalkYandere}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffd7e2] bg-[#5c1026]/80 hover:bg-[#8c1839] border border-[#e0587c]/35 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#ff8aa6]" />
                <span>Falar</span>
              </button>

              <button
                type="button"
                onClick={handleThrowCoin}
                title="Lançar moeda para distrair (G)"
                className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#ffe3a3] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Coins className="w-3.5 h-3.5" />
                <span className="tabular-nums">{gameState.coins}</span>
              </button>

              <button
                type="button"
                onClick={handleFlashStun}
                title="Flash atordoante (U)"
                className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#d6eaff] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Zap className="w-3.5 h-3.5" />
                <span className="tabular-nums">{gameState.flashCharges}</span>
              </button>

              <button
                type="button"
                onClick={handleTakeEvidencePhoto}
                title="Fotografar evidência (X)"
                className="p-2 text-[#e6dce0] hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                title="Silenciar celular (Z)"
                className={`p-2 rounded-lg cursor-pointer shrink-0 ${
                  gameState.phoneMuted ? 'bg-[#361b26] text-[#ff8aa6]' : 'text-[#d4c8ce] hover:bg-white/10'
                }`}
              >
                {gameState.phoneMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setRadarOpen((r) => !r)}
                title="Alternar mini-radar (N)"
                className={`p-2 rounded-lg cursor-pointer shrink-0 ${
                  radarOpen ? 'bg-[#2a1524] text-[#ff8aa6]' : 'text-[#d4c8ce] hover:bg-white/10'
                }`}
              >
                <Radar className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setModal('hints')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#f0c878]" />
                <span>Dicas</span>
              </button>

              <button
                type="button"
                onClick={() => setModal('history')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <History className="w-3.5 h-3.5" />
                <span>Histórico</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (gameState.chapter < 7) advanceChapter();
                  else openScene('ch_final', buildChapterOpeningScene(gameState));
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-xs bg-[#b81d38]/85 hover:bg-[#b81d38] text-white rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>{gameState.chapter < 7 ? 'Próx. Capítulo' : 'Decisão Final'}</span>
              </button>

              <button
                type="button"
                onClick={() => setModal('save')}
                aria-label="Salvar jogo"
                className="p-2 text-[#d4c8ce] hover:text-white hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setModal('settings')}
                aria-label="Configurações"
                className="p-2 text-[#d4c8ce] hover:text-white hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const updated = writeSaveSlot(0, 'Automático', gameState);
                  setSaveSlots(updated);
                  setPhase('title');
                }}
                aria-label="Voltar ao menu inicial"
                className="p-2 text-[#d4c8ce] hover:text-white hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
              >
                <Home className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {activeDialogue && activeDialogue.nodes[activeDialogue.currentNodeId] && (
        <DialogueOverlay
          node={activeDialogue.nodes[activeDialogue.currentNodeId]}
          protagonist={gameState.protagonist}
          yandere={gameState.yandere}
          yandereExpression={gameState.yandereExpression}
          flags={gameState.flags}
          inventory={gameState.inventory}
          settings={settings}
          onAdvance={handleDialogueAdvance}
          onChoose={handleDialogueChoice}
          onOpenHistory={() => setModal('history')}
        />
      )}

      {modal === 'phone' && (
        <PhoneModal
          messages={gameState.messages}
          calls={gameState.calls}
          photos={gameState.photos}
          clues={gameState.clues}
          npcTrust={gameState.npcTrust}
          yandereName={`${gameState.yandere.firstName} ${gameState.yandere.lastName}`}
          yandereStatusText={yandereStatusText}
          timeText={clockStr}
          flashlightOn={flashlightOn}
          onToggleFlashlight={() => setFlashlightOn((f) => !f)}
          onClose={() => setModal('none')}
          onMarkRead={(id) =>
            setGameState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) => (m.id === id ? { ...m, read: true } : m)),
            }))
          }
          onReplyMessage={(msgId, optId, effects) => {
            setGameState((prev) => {
              const target = prev.messages.find((m) => m.id === msgId);
              const opt = target?.replyOptions?.find((o) => o.id === optId);
              if (!target || !opt) return prev;
              let next = applyEffectsToState(prev, effects);
              const nowStr = TIME_LABELS[next.timePeriod].split('·')[1]?.trim() ?? '12:15';
              next = {
                ...next,
                yandereExpression: opt.followUpExpression ?? next.yandereExpression,
                messages: [
                  ...next.messages.map((m) =>
                    m.id === msgId ? { ...m, read: true, replied: true } : m
                  ),
                  {
                    id: `sent_${Date.now()}`,
                    senderId: 'system',
                    senderName: 'Você',
                    text: opt.playerReply,
                    timestamp: nowStr,
                    read: true,
                    threadId: target.threadId,
                  },
                ],
              };
              if (opt.followUp) {
                next = {
                  ...next,
                  messages: [
                    ...next.messages,
                    {
                      id: `reply_${Date.now() + 1}`,
                      senderId: target.senderId,
                      senderName: target.senderName,
                      text: opt.followUp,
                      timestamp: nowStr,
                      read: true,
                      threadId: target.threadId,
                    },
                  ],
                };
              }
              return next;
            });
          }}
          onAnswerCall={(callId) =>
            setGameState((prev) => {
              const call = prev.calls.find((c) => c.id === callId);
              let next = applyEffectsToState(prev, call?.effectsOnAnswer);
              next = {
                ...next,
                calls: next.calls.map((c) => (c.id === callId ? { ...c, answered: true } : c)),
              };
              return next;
            })
          }
          onIgnoreCall={(callId) =>
            setGameState((prev) => {
              const call = prev.calls.find((c) => c.id === callId);
              let next = applyEffectsToState(prev, call?.effectsOnIgnore);
              next = {
                ...next,
                calls: next.calls.map((c) => (c.id === callId ? { ...c, missed: true } : c)),
              };
              return next;
            })
          }
          onPlaceCall={handlePlaceCall}
        />
      )}

      {modal === 'inventory' && (
        <InventoryModal inventory={gameState.inventory} onClose={() => setModal('none')} />
      )}
      {modal === 'history' && (
        <HistoryModal history={gameState.history} onClose={() => setModal('none')} />
      )}
      {modal === 'settings' && (
        <SettingsModal settings={settings} onChange={setSettings} onClose={() => setModal('none')} />
      )}
      {modal === 'save' && (
        <SaveLoadModal
          slots={saveSlots}
          onSave={(slotId) => {
            const updated = writeSaveSlot(slotId, `Espaço ${slotId}`, gameState);
            setSaveSlots(updated);
            showToast(`Jogo salvo no Espaço ${slotId}`);
          }}
          onLoad={(slot) => {
            setGameState({
              ...slot.state,
              photos: slot.state.photos ?? createInitialPhotos(),
              visitedLocations: slot.state.visitedLocations ?? [slot.state.location],
              talkedNpcs: slot.state.talkedNpcs ?? [],
              sanity: slot.state.sanity ?? 100,
              coins: slot.state.coins ?? 4,
              flashCharges: slot.state.flashCharges ?? 3,
              phoneMuted: slot.state.phoneMuted ?? false,
              caughtCount: slot.state.caughtCount ?? 0,
              unlockedLocks: slot.state.unlockedLocks ?? [],
              achievements: slot.state.achievements ?? [],
              capturedEvidencePhotos: slot.state.capturedEvidencePhotos ?? 0,
            });
            setSpawnOverride(LOCATIONS[slot.state.location].spawn);
            setPlayerLivePos({
              x: LOCATIONS[slot.state.location].spawn[0],
              z: LOCATIONS[slot.state.location].spawn[2],
              yaw: Math.PI,
            });
            setModal('none');
            showToast(`Carregado: Capítulo ${slot.chapter}`);
          }}
          onDelete={(slotId) => setSaveSlots(deleteSaveSlot(slotId))}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'map' && (
        <MapModal
          currentLocation={gameState.location}
          chapter={gameState.chapter}
          onTravel={(loc) => handleTravel(loc)}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'journal' && (
        <JournalModal
          state={gameState}
          unlockedEndings={unlockedEndings}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'hints' && (
        <EndingHintsModal
          state={gameState}
          targetEnding={targetEnding}
          unlockedEndings={unlockedEndings}
          onSelectTarget={setTargetEnding}
          onClose={() => setModal('none')}
        />
      )}

      {/* Floating ambient horror whisper */}
      {whisperText && !activeDialogue && modal === 'none' && !struggleActive && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 pointer-events-none text-center px-4 py-1.5 bg-[#12040a]/72 border border-[#e02849]/25 rounded-full font-display italic text-sm sm:text-base text-[#f7c8d6] animate-fade-up max-w-md shadow-xl">
          {whisperText}
        </div>
      )}

      {/* Brief reality-distortion obsession flash */}
      {flashPhrase && !activeDialogue && !struggleActive && (
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center bg-[#28020d]/42">
          <div className="font-display text-5xl sm:text-7xl font-bold tracking-[0.2em] text-[#ff2b56]/85 drop-shadow-[0_0_28px_rgba(255,30,77,0.9)] select-none">
            {flashPhrase}
          </div>
        </div>
      )}

      {isHiding && !activeDialogue && !struggleActive && (
        <div className="fixed top-32 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#0a1a16]/92 border border-[#5cc4b0]/45 text-[#9de0cc] shadow-xl">
          <div className="text-[11px] font-medium">
            {holdingBreath ? 'Respiração presa · silêncio absoluto' : 'Modo Furtivo · Segure Espaço para prender a respiração'}
          </div>
          <div className="w-48 h-1.5 bg-white/12 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${Math.round(breathLevel)}%`,
                background:
                  breathLevel < 28
                    ? 'linear-gradient(90deg, #b81d38, #ff5d78)'
                    : 'linear-gradient(90deg, #2e8a74, #7be0c4)',
              }}
            />
          </div>
        </div>
      )}

      {struggleActive && (
        <StruggleQteOverlay
          yandere={gameState.yandere}
          caughtCount={gameState.caughtCount}
          onWin={handleStruggleWin}
          onLose={handleStruggleLose}
        />
      )}

      {keypadActive && (
        <KeypadLockOverlay
          title="Gaveta Trancada (4 dígitos)"
          targetCode="0414"
          hint={
            gameState.flags.includes('found_hospital_note')
              ? 'Dica encontrada no prontuário: 0414'
              : 'Procure o prontuário oculto na Biblioteca para descobrir a senha.'
          }
          onUnlock={() => {
            setKeypadActive(false);
            setGameState((prev) => ({
              ...prev,
              unlockedLocks: prev.unlockedLocks.includes('yh_drawer')
                ? prev.unlockedLocks
                : [...prev.unlockedLocks, 'yh_drawer'],
            }));
            showToast('Gaveta destrancada!');
            openScene('clue_usb_drive', buildClueScene('clue_usb_drive', gameState));
          }}
          onClose={() => setKeypadActive(false)}
        />
      )}
      {devDebugOpen && (
        <ObsessionDebugPanel
          ob={ensureObsession2(gameState)}
          chapter={gameState.chapter}
          onClose={() => setDevDebugOpen(false)}
        />
      )}
    </div>
  );
}
