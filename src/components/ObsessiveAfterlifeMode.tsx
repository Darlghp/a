import type { GameState } from '../types/game';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Aperture,
  BookOpen,
  Calendar,
  Camera,
  Eye,
  Flashlight,
  Heart,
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
import type {
  CharacterConfig,
  DialogueChoice,
  DialogueNode,
  GameSettings,
  LocationId,
  NpcId,
  PhoneCall,
} from '../types/game';
import { LOCATIONS, TIME_LABELS } from '../data/world';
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
import { SceneViewport, type InteractableTarget } from './SceneViewport';
import { DialogueOverlay } from './DialogueOverlay';
import { PhoneModal } from './PhoneModal';
import { soundEngine } from '../audio/soundEngine';

interface ObsessiveAfterlifeModeProps {
  endingId: ObsessiveEndingId;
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

export function ObsessiveAfterlifeMode({
  endingId,
  protagonist,
  yandere,
  settings,
  runState,
  onReturnTitle,
  onOpenEndings,
}: ObsessiveAfterlifeModeProps) {
  const meta = AFTERLIFE_PROFILES[endingId];
  const storageKey = `mup_afterlife_v1_${endingId}`;
  const [state, setState] = useState<AfterlifeState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as AfterlifeState;
        if (parsed && parsed.endingId === endingId && parsed.location) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return createInitialAfterlifeState(endingId, protagonist.firstName, yandere.firstName, runState);
  });
  const [calls, setCalls] = useState<PhoneCall[]>([]);
  const [spawnPosOverride, setSpawnPosOverride] = useState<[number, number, number] | null>(null);
  const [cameraMode, setCameraMode] = useState<'first_person' | 'third_person'>('third_person');
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [lookBehind, setLookBehind] = useState(false);
  const [nearby, setNearby] = useState<InteractableTarget | null>(null);
  const [modal, setModal] = useState<'none' | 'phone' | 'map' | 'diary' | 'whisper'>('none');
  const [diaryTab, setDiaryTab] = useState<'memories' | 'photos'>('memories');
  const [toast, setToast] = useState<string | null>(null);
  const [fadeBlack, setFadeBlack] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [ambientMood, setAmbientMood] = useState<'calm' | 'intense'>('calm');
  const [visualFilter, setVisualFilter] = useState<'default' | 'crimson' | 'sepia'>('default');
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
  const [dialogue, setDialogue] = useState<{
    nodes: Record<string, DialogueNode & { afterlifeEffect?: AfterlifeEffect }>;
    currentNodeId: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(photosStorageKey, JSON.stringify(savedPhotos.slice(0, 12)));
    } catch {
      // ignore storage quota errors
    }
  }, [savedPhotos, photosStorageKey]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const applyAfterlifeEffect = useCallback(
    (eff?: AfterlifeEffect) => {
      if (!eff) return;
      setState((prev) => {
        let day = prev.day;
        let timePeriod = prev.timePeriod;
        let messages = prev.messages;
        if (eff.advanceTime) {
          const idx = AFTERLIFE_TIME_ORDER.indexOf(prev.timePeriod);
          const nextIdx = (idx + 1) % AFTERLIFE_TIME_ORDER.length;
          timePeriod = AFTERLIFE_TIME_ORDER[nextIdx];
          if (nextIdx === 0) {
            day = prev.day + 1;
            const dayMsg = buildAfterlifeMessageForDay(
              day,
              prev.endingId,
              protagonist.firstName,
              yandere.firstName
            );
            if (dayMsg && !messages.some((m) => m.id === dayMsg.id)) {
              messages = [...messages, dayMsg];
              soundEngine.playNotification();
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
        return {
          ...prev,
          day,
          timePeriod,
          location: eff.moveTo ?? prev.location,
          bond: Math.max(0, Math.min(100, prev.bond + (eff.bond ?? 0))),
          defiance: Math.max(0, Math.min(100, prev.defiance + (eff.defiance ?? 0))),
          expression: eff.expression ?? prev.expression,
          memoriesUnlocked,
          messages,
          lastActivity: eff.activityLabel ?? prev.lastActivity,
          outcome: eff.outcome ?? prev.outcome,
        };
      });
    },
    [protagonist.firstName, yandere.firstName, showToast]
  );

  const openAfterlifeScene = useCallback(
    (key: 'hub' | 'couple_hub' | 'surprise_hub' | 'meal' | 'rain' | 'album' | 'phone_check' | 'door' | 'bedside' | 'bench' | 'fence' = 'hub') => {
      const built = buildAfterlifeDialogue(
        state,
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
    [state, protagonist.firstName, yandere.firstName, applyAfterlifeEffect]
  );

  // Subtle ambient soundtrack + welcome whisper
  useEffect(() => {
    soundEngine.ensureInit();
    soundEngine.updateTension(0.32);
    showToast(`Pós-final iniciado · ${meta.modeTitle}`);
    const t = window.setTimeout(() => {
      openAfterlifeScene('hub');
    }, 900);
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
      } else if (e.code === 'KeyT' && !dialogue && modal === 'none') {
        openAfterlifeScene('hub');
      } else if (e.code === 'KeyP' && !dialogue) {
        setModal((m) => (m === 'phone' ? 'none' : 'phone'));
      } else if (e.code === 'KeyM' && !dialogue) {
        setModal((m) => (m === 'map' ? 'none' : 'map'));
      } else if (e.code === 'KeyJ' && !dialogue) {
        setModal((m) => (m === 'diary' ? 'none' : 'diary'));
      } else if (e.code === 'Escape') {
        setModal('none');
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
  }, [dialogue, modal, openAfterlifeScene]);

  const handleInteract = (target: InteractableTarget) => {
    if (dialogue || modal !== 'none') return;
    if (target.type === 'yandere') {
      openAfterlifeScene('hub');
      return;
    }
    if (target.type === 'endprop') {
      const prop = AFTERLIFE_PROPS.find((p) => p.id === target.id);
      if (prop) {
        soundEngine.playDoor();
        openAfterlifeScene(prop.sceneKey);
        return;
      }
    }
    if (target.type === 'door') {
      const door = LOCATIONS[state.location].doors.find((d) => d.id === target.id);
      if (door && meta.allowedLocations.includes(door.target)) {
        soundEngine.playDoor();
        setSpawnPosOverride(door.spawnAt);
        setState((prev) => ({ ...prev, location: door.target }));
        showToast(LOCATIONS[door.target].name);
      } else {
        openAfterlifeScene('door');
      }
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
      if (next.afterlifeEffect) applyAfterlifeEffect(next.afterlifeEffect);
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
        setFadeBlack(true);
        window.setTimeout(() => setFadeBlack(false), 1200);
      }
      if (next.afterlifeEffect) applyAfterlifeEffect(next.afterlifeEffect);
      setDialogue({ ...dialogue, currentNodeId: choice.nextNodeId });
    } else {
      setDialogue(null);
    }
  };

  const handleNextDay = () => {
    soundEngine.playNotification();
    applyAfterlifeEffect({ advanceTime: true });
    if (state.timePeriod === 'night') {
      showToast(`Amanheceu · Dia ${state.day + 1} juntos.`);
    } else {
      showToast('O tempo passou devagar dentro da rotina de vocês.');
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
    const label = `Dia ${state.day} · ${LOCATIONS[state.location].name}`;
    setSavedPhotos((prev) => [{ id: `ph_${Date.now()}`, url: dataUrl, label }, ...prev].slice(0, 12));
    showToast('Foto guardada no Diário!');
  };

  const dailyWhisper = buildDailyObsessiveWhisper(
    state.day,
    state.bond,
    state.defiance,
    protagonist.firstName
  );

  const locMeta = LOCATIONS[state.location];
  const unreadCount = state.messages.filter((m) => !m.read).length;
  const clockStr = TIME_LABELS[state.timePeriod].split('·')[1]?.trim() ?? '12:00';
  const dummyTrust: Record<NpcId, number> = { kenji: 45, mei: 20, takahashi: 20, keiko: 30, sato: 15 };

  const relationshipStage =
    state.bond >= 85
      ? 'Devoção Eterna'
      : state.bond >= 62
      ? 'Vínculo Sombrio'
      : state.bond >= 40
      ? 'Rotina Sufocante'
      : 'Choque Inicial';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a060e]">
      <SceneViewport
        location={state.location}
        timePeriod={state.timePeriod}
        cameraMode={cameraMode}
        protagonist={protagonist}
        yandere={yandere}
        yandereExpression={state.expression}
        chapter={5}
        hiddenTension={0.34}
        flashlightOn={flashlightOn}
        lookBehind={lookBehind}
        sanity={Math.max(25, 100 - state.defiance * 0.4)}
        flags={[]}
        settings={settings}
        spawnPos={spawnPosOverride ?? locMeta.spawn}
        interactionPaused={Boolean(dialogue) || modal !== 'none'}
        onNearbyTargetChange={setNearby}
        onTriggerInteract={handleInteract}
        capturePhotoRef={capturePhotoRef}
        obsessionLevel={82}
        peaceful
      />

      {/* Pure CSS cinematic color grading / mood vignette (zero backdrop-blur over WebGL) */}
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

      {/* Top-Left Post-Ending Relationship HUD */}
      <div className="fixed top-4 left-4 z-20 max-w-xs bg-[#120a15]/90 border border-[#ff6b8f]/30 rounded-xl px-4 py-3 text-white space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] text-[#ff8aa6] font-medium">
          <Heart className="w-3.5 h-3.5" />
          <span>{state.outcome ? `Desfecho: ${OUTCOME_LABELS[state.outcome]}` : meta.subtitle}</span>
        </div>
        <div className="text-sm font-semibold">{meta.modeTitle}</div>
        <div className="text-xs text-[#dfd1d8]">
          Dia {state.day} · {locMeta.name} · {TIME_LABELS[state.timePeriod]}
        </div>
        <div className="text-[11px] text-[#bdaeb6]">{meta.ambientHint}</div>
        <button
          type="button"
          onClick={() => setModal('whisper')}
          className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#ffccd9] bg-[#3d1124] hover:bg-[#5e1836] border border-[#ff7ea0]/35 rounded-lg px-2.5 py-1 cursor-pointer"
        >
          <Mail className="w-3 h-3" />
          <span>{dailyWhisper.title}</span>
        </button>
      </div>

      {/* Top-Right Relationship Meters (Vínculo & Resistência) */}
      {!dialogue && (
        <div className="fixed top-4 right-4 z-20 w-56 bg-[#120a15]/90 border border-white/14 rounded-xl px-3.5 py-2.5 space-y-2 shadow-xl">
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

      {/* Unified Bottom Control Dock */}
      {!dialogue && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2 py-1.5 bg-[#100b14]/92 border border-white/14 rounded-xl shadow-2xl max-w-[96vw] overflow-x-auto">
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
            onClick={() => openAfterlifeScene('surprise_hub')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#fce4a8] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#f0c878]" />
            <span>Surpresa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = ambientMood === 'calm' ? 'intense' : 'calm';
              setAmbientMood(next);
              soundEngine.updateTension(next === 'intense' ? 0.68 : 0.24);
              showToast(next === 'intense' ? 'Clima sonoro: Tensão obsessiva' : 'Clima sonoro: Noite calma');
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
            onClick={() => {
              const order: ('default' | 'crimson' | 'sepia')[] = ['default', 'crimson', 'sepia'];
              const next = order[(order.indexOf(visualFilter) + 1) % order.length];
              setVisualFilter(next);
              showToast(
                next === 'crimson'
                  ? 'Filtro visual: Carmesim'
                  : next === 'sepia'
                  ? 'Filtro visual: Sépia nostálgico'
                  : 'Filtro visual: Padrão'
              );
            }}
            title="Alternar atmosfera visual"
            className={`p-2 rounded-lg cursor-pointer shrink-0 ${
              visualFilter !== 'default' ? 'bg-[#4f162b] text-[#ffd1dc]' : 'text-[#ece5e9] hover:bg-white/10'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCapturePhoto}
            title="Tirar foto da cena e salvar no Diário"
            className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Aperture className="w-3.5 h-3.5 text-[#ff9eb8]" />
            <span>Foto</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('map')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Map className="w-3.5 h-3.5" />
            <span>Locais</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('phone')}
            className="relative flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#d98ca0]" />
            <span>Celular</span>
            {unreadCount > 0 && (
              <span className="text-[10px] font-semibold bg-[#b81d38] text-white rounded-full px-1.5 leading-tight tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setModal('diary')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#e6c28a]" />
            <span>Diário ({state.memoriesUnlocked.length})</span>
          </button>

          <button
            type="button"
            onClick={handleNextDay}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sun className="w-3.5 h-3.5 text-[#f0c878]" />
            <span>Avançar hora</span>
          </button>

          <button
            type="button"
            onClick={() => setCameraMode((m) => (m === 'first_person' ? 'third_person' : 'first_person'))}
            className="flex items-center gap-1.5 px-2.5 py-2 text-xs text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setFlashlightOn((f) => !f)}
            className={`p-2 rounded-lg cursor-pointer shrink-0 ${
              flashlightOn ? 'bg-[#e8a84a] text-[#141016]' : 'text-[#ece5e9] hover:bg-white/10'
            }`}
          >
            <Flashlight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onPointerDown={() => setLookBehind(true)}
            onPointerUp={() => setLookBehind(false)}
            onPointerLeave={() => setLookBehind(false)}
            className="p-2 text-[#ece5e9] hover:bg-white/10 rounded-lg cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenEndings}
            className="px-2.5 py-2 text-xs text-[#d8cbd1] hover:bg-white/10 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Galeria
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="flex items-center gap-1 px-2.5 py-2 text-xs text-[#ffb8c8] hover:bg-[#b81d38]/35 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
        </div>
      )}

      {dialogue && dialogue.nodes[dialogue.currentNodeId] && (
        <DialogueOverlay
          node={dialogue.nodes[dialogue.currentNodeId]}
          protagonist={protagonist}
          yandere={yandere}
          yandereExpression={state.expression}
          flags={[]}
          inventory={[]}
          settings={settings}
          onAdvance={handleAdvance}
          onChoose={handleChoose}
          onOpenHistory={() => setModal('diary')}
        />
      )}

      {modal === 'phone' && (
        <PhoneModal
          messages={state.messages}
          calls={calls}
          photos={[]}
          clues={[]}
          npcTrust={dummyTrust}
          yandereName={`${yandere.firstName} ${yandere.lastName}`}
          yandereStatusText={meta.moodLine(protagonist.firstName, yandere.firstName)}
          timeText={clockStr}
          flashlightOn={flashlightOn}
          onToggleFlashlight={() => setFlashlightOn((f) => !f)}
          onClose={() => setModal('none')}
          onMarkRead={(id) =>
            setState((prev) => ({
              ...prev,
              messages: prev.messages.map((m) => (m.id === id ? { ...m, read: true } : m)),
            }))
          }
          onReplyMessage={(msgId, optId) => {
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
                  timestamp: clockStr,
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
                        timestamp: clockStr,
                        read: true,
                        threadId: target.threadId,
                      },
                    ]
                  : []),
              ];
              return {
                ...prev,
                bond: Math.max(0, Math.min(100, prev.bond + (optId.includes('sweet') || optId.includes('b') ? 6 : -3))),
                defiance: Math.max(0, Math.min(100, prev.defiance + (optId.includes('sos') || optId.includes('cold') ? 8 : -2))),
                expression: opt.followUpExpression ?? prev.expression,
                messages: msgs,
              };
            });
          }}
          onAnswerCall={() => {}}
          onIgnoreCall={() => {}}
          onPlaceCall={(target) => {
            const c = buildAfterlifeOutgoingCall(target, state, protagonist.firstName, yandere.firstName);
            setCalls((prev) => [...prev, c]);
            return c;
          }}
        />
      )}

      {modal === 'map' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-[#120f18] border border-white/15 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-white">Locais da Vida a Dois</h2>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {meta.allowedLocations.map((locId: LocationId) => {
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
                    <div className="text-xs text-[#a99aa2]">
                      {active ? 'Local atual' : l.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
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
          <div className="w-full max-w-lg max-h-[82vh] bg-[#120f18] border border-white/15 rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <h2 className="font-display text-xl text-white">Diário do Relacionamento</h2>
              <button type="button" onClick={() => setModal('none')} className="text-[#cbbcc4] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-2 px-5 pt-3">
              <button
                type="button"
                onClick={() => setDiaryTab('memories')}
                className={`px-3 py-1.5 text-xs rounded-lg cursor-pointer ${
                  diaryTab === 'memories' ? 'bg-[#69132e] text-white' : 'bg-white/5 text-[#cbbcc4] hover:bg-white/10'
                }`}
              >
                Lembranças ({state.memoriesUnlocked.length})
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
                  const fresh = createInitialAfterlifeState(endingId, protagonist.firstName, yandere.firstName);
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
              <div className="p-3 bg-[#1c1322] border border-[#ff7ea0]/25 rounded-xl text-xs text-[#f2e8ec]">
                <strong>Dia {state.day}</strong> · Vínculo: {Math.round(state.bond)}% · Resistência: {Math.round(state.defiance)}%
              </div>
              {diaryTab === 'memories' ? (
                state.memoriesUnlocked.length === 0 ? (
                  <p className="text-xs text-[#9c8e96] text-center py-8">
                    Converse com ela, divida refeições e explore o local para desbloquear lembranças pós-final.
                  </p>
                ) : (
                  state.memoriesUnlocked.map((id) => (
                    <div key={id} className="p-3 bg-[#181420] border border-white/10 rounded-xl text-xs text-[#f0e6ec]">
                      {MEMORY_LABELS[id] ?? `Lembrança exclusiva (${meta.modeTitle})`}
                    </div>
                  ))
                )
              ) : savedPhotos.length === 0 ? (
                <p className="text-xs text-[#9c8e96] text-center py-8">
                  Use o botão <strong>Foto</strong> na barra inferior para registrar momentos da sua vida pós-final.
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
              )}
            </div>
          </div>
        </div>
      )}

      {fadeBlack && (
        <div className="fixed inset-0 z-50 bg-[#050208] transition-opacity duration-700 pointer-events-none flex items-center justify-center px-6 text-center">
          <span className="font-display italic text-xl text-[#ffb8cb]/90">
            Entre sussurros e promessas, o tempo silencia entre vocês dois...
          </span>
        </div>
      )}
    </div>
  );
}
