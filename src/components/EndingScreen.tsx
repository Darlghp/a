import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronRight,
  Eye,
  Flashlight,
  Heart,
  Lock,
  RotateCcw,
  Sparkles,
  TrainFront,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CameraMode,
  CharacterConfig,
  EndingId,
  GameSettings,
  RelationshipId,
} from '../types/game';
import { buildEpilogue } from '../data/epilogues';
import type { GameState } from '../types/game';
import { ENDINGS, ENDINGS_ORDER } from '../data/story';
import { ENDING_3D_CONFIGS } from '../data/deepLore';
import { getRelationship } from '../data/customization';
import { SceneViewport, type InteractableTarget } from './SceneViewport';
import { CharacterPortrait } from './CharacterPortrait';
import { ObsessiveAfterlifeMode } from './ObsessiveAfterlifeMode';
import { AFTERLIFE_CATEGORY_BY_ENDING } from '../data/afterlifeSystem';
import { soundEngine } from '../audio/soundEngine';

interface EndingScreenProps {
  endingId: EndingId;
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  relationship: RelationshipId;
  runState: GameState;
  settings: GameSettings;
  unlockedCount: number;
  onReturnTitle: () => void;
  onOpenEndings: () => void;
}

export function EndingScreen({
  endingId,
  protagonist,
  yandere,
  relationship,
  runState,
  settings,
  unlockedCount,
  onReturnTitle,
  onOpenEndings,
}: EndingScreenProps) {
  const def = ENDINGS[endingId];
  const cfg = ENDING_3D_CONFIGS[endingId];
  const rel = getRelationship(relationship);
  const whispers = def.whispers({
    protag: protagonist.firstName,
    yandere: yandere.firstName,
    relLabel: rel.title,
  });

  const [cameraMode, setCameraMode] = useState<CameraMode>('first_person');
  const [flashlightOn, setFlashlightOn] = useState(true);
  const [lookBehind, setLookBehind] = useState(false);
  const [stamina, setStamina] = useState(100);
  const [nearby, setNearby] = useState<InteractableTarget | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [activeLine, setActiveLine] = useState<{ speaker: string; text: string; isYandere?: boolean } | null>({
    speaker: '',
    text: cfg.openingWhisper(protagonist.firstName, yandere.firstName),
  });
  const [climaxOpen, setClimaxOpen] = useState(false);
  const [whisperIdx, setWhisperIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [afterlifeOpen, setAfterlifeOpen] = useState(false);

  const afterlifeCategory = AFTERLIFE_CATEGORY_BY_ENDING[endingId];
  const afterlifeShortLabel =
    afterlifeCategory === 'freedom'
      ? 'Explorar liberdade'
      : afterlifeCategory === 'prison'
        ? 'Prisão de Amor'
        : 'Viver pós-final';
  const afterlifeFullLabel =
    afterlifeCategory === 'freedom'
      ? 'Continuar após a fuga (Pós-final)'
      : afterlifeCategory === 'prison'
        ? 'Entrar em Prisão de Amor (Pós-final)'
        : 'Viver a vida com ela (Pós-final)';
  const afterlifeBtnClass =
    afterlifeCategory === 'freedom'
      ? 'bg-[#1f5946]/95 hover:bg-[#2a735b] border-[#7ed3b2]/45 text-[#e6fff4]'
      : afterlifeCategory === 'prison'
        ? 'bg-[#4f1024]/95 hover:bg-[#6c1631] border-[#ff6b8b]/45 text-[#ffe1e8]'
        : 'bg-[#6e1532]/95 hover:bg-[#911d42] border-[#ff8aa6]/45 text-[#ffe3eb]';
  const afterlifeFullBtnClass =
    afterlifeCategory === 'freedom'
      ? 'bg-[#1f634c] hover:bg-[#2a7c60] border-[#7ed3b2]/50'
      : afterlifeCategory === 'prison'
        ? 'bg-[#5c1129] hover:bg-[#771735] border-[#ff6b8b]/50'
        : 'bg-[#9e1940] hover:bg-[#bd1f4e] border-[#ff8aa6]/50';

  // Sync audio & keyboard shortcuts (V camera, F flashlight, B look-behind)
  useEffect(() => {
    soundEngine.ensureInit();
    soundEngine.updateTension(cfg.isVictory ? 0.22 : 0.72);
    const beat = cfg.isVictory
      ? null
      : window.setInterval(() => {
          soundEngine.playHeartbeat(Math.min(1, 0.45 + checkedIds.length * 0.16));
        }, Math.max(580, 1180 - checkedIds.length * 140));
    return () => {
      if (beat) window.clearInterval(beat);
      soundEngine.updateTension(0);
    };
  }, [cfg.isVictory, checkedIds.length]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyV') {
        setCameraMode((m) => (m === 'first_person' ? 'third_person' : 'first_person'));
      } else if (e.code === 'KeyF' && !e.repeat) {
        setFlashlightOn((f) => !f);
      } else if (e.code === 'KeyB') {
        setLookBehind(true);
      } else if (e.code === 'KeyT' && !climaxOpen) {
        soundEngine.playHeartbeat(0.85);
        setActiveLine({
          speaker: yandere.firstName,
          isYandere: true,
          text: whispers[Math.floor(Math.random() * whispers.length)],
        });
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
  }, [climaxOpen, whispers, yandere.firstName]);

  const handleInteract = (target: InteractableTarget) => {
    if (climaxOpen) return;
    if (target.type === 'yandere') {
      soundEngine.playHeartbeat(0.95);
      soundEngine.playPanicStatic(0.14);
      setActiveLine({
        speaker: yandere.firstName,
        isYandere: true,
        text: cfg.isVictory
          ? `Não corra... não me deixe sozinha aqui em Sakura-no-Machi, ${protagonist.firstName}.`
          : whispers[Math.floor(Math.random() * whispers.length)],
      });
      return;
    }
    if (target.type === 'endprop') {
      const prop = cfg.props.find((p) => p.id === target.id);
      if (!prop) return;
      soundEngine.playDoor();
      const reaction = prop.reaction(protagonist.firstName, yandere.firstName);
      setActiveLine({ speaker: '', text: reaction });

      const nextChecked = checkedIds.includes(prop.id) ? checkedIds : [...checkedIds, prop.id];
      setCheckedIds(nextChecked);

      if (prop.yandereReply) {
        window.setTimeout(() => {
          soundEngine.playHeartbeat(0.9);
          setActiveLine({
            speaker: yandere.firstName,
            isYandere: true,
            text: prop.yandereReply!(protagonist.firstName, yandere.firstName),
          });
        }, 2800);
      }

      if (prop.kind === 'train_gate' || nextChecked.length >= cfg.propsRequired) {
        window.setTimeout(() => {
          setClimaxOpen(true);
        }, prop.kind === 'train_gate' ? 2400 : prop.yandereReply ? 4900 : 2800);
      }
    }
  };

  const progressText = cfg.isVictory
    ? checkedIds.includes('lib_train_gate')
      ? 'Escapou!'
      : 'Corra até o portão'
    : `${Math.min(checkedIds.length, cfg.propsRequired)}/${cfg.propsRequired} examinados`;

  if (afterlifeOpen) {
    return (
      <ObsessiveAfterlifeMode
        endingId={endingId}
        protagonist={protagonist}
        yandere={yandere}
        settings={settings}
        runState={runState}
        onReturnTitle={onReturnTitle}
        onOpenEndings={onOpenEndings}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060306]">
      {/* REAL FULL-GAMEPLAY 3D ENGINE — same controls, physics, camera & Yandere AI! */}
      <SceneViewport
        location={cfg.location}
        timePeriod={cfg.timePeriod}
        cameraMode={cameraMode}
        protagonist={protagonist}
        yandere={yandere}
        yandereExpression={cfg.isVictory ? 'hollow' : 'obsessed'}
        chapter={7}
        hiddenTension={cfg.isVictory ? 0.35 : Math.min(1, 0.72 + checkedIds.length * 0.08)}
        flashlightOn={flashlightOn}
        lookBehind={lookBehind}
        sanity={cfg.isVictory ? 82 : Math.max(15, 55 - checkedIds.length * 14)}
        flags={[]}
        settings={settings}
        spawnPos={cfg.playerStart}
        interactionPaused={climaxOpen}
        onNearbyTargetChange={setNearby}
        onTriggerInteract={handleInteract}
        onStaminaChange={(st) => setStamina(st)}
        endingId={endingId}
        endingCheckedIds={checkedIds}
      />

      {/* Minimal Top-Left Ending Objective HUD */}
      <div className="fixed top-4 left-4 z-20 max-w-sm bg-[#0f0a12]/88 border border-white/12 rounded-xl px-4 py-3 text-white pointer-events-none">
        <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: def.accentColor }}>
          {cfg.isVictory ? <TrainFront className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span>
            Final {def.number}/{ENDINGS_ORDER.length} · {def.title}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#f2e8ec] font-medium">{cfg.objective}</p>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#cbbdc4]">
          <span>{cfg.subObjective}</span>
          <span className="ml-2 font-semibold tabular-nums shrink-0" style={{ color: def.accentColor }}>
            {progressText}
          </span>
        </div>
      </div>

      {/* Top-Right Compact Controls (Stamina + Quick Finale Button) */}
      <div className="fixed top-4 right-4 z-20 flex flex-col items-end gap-2">
        <div className="w-40 bg-[#0f0a12]/88 border border-white/12 rounded-xl px-3 py-2">
          <div className="flex justify-between text-[10px] text-[#d4c8ce] mb-1">
            <span>Fôlego</span>
            <span className="tabular-nums">{Math.round(stamina)}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/12 rounded-full overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${stamina}%`,
                backgroundColor: cfg.isVictory ? '#7ed3b2' : '#e02849',
              }}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5 items-end">
          <button
            type="button"
            onClick={() => setAfterlifeOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-lg text-[11px] font-medium cursor-pointer shadow-lg ${afterlifeBtnClass}`}
          >
            {afterlifeCategory === 'freedom' ? (
              <TrainFront className="w-3.5 h-3.5" />
            ) : afterlifeCategory === 'prison' ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Heart className="w-3.5 h-3.5" />
            )}
            <span>{afterlifeShortLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setClimaxOpen(true)}
            className="px-3 py-1.5 bg-[#1b121c]/90 hover:bg-[#331624] border border-white/15 rounded-lg text-[11px] text-[#f2e4ea] cursor-pointer"
          >
            Ver epílogo
          </button>
        </div>
      </div>

      {/* Active Reaction / Spoken Subtitle */}
      {activeLine && !climaxOpen && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 max-w-2xl w-[92vw] bg-[#0e0911]/90 border border-white/14 rounded-xl px-4 py-3 text-center">
          {activeLine.speaker && (
            <div
              className="text-[11px] font-semibold mb-0.5"
              style={{ color: activeLine.isYandere ? '#ff5d84' : '#e6c28a' }}
            >
              {activeLine.speaker}
            </div>
          )}
          <p className={`text-sm ${activeLine.isYandere ? 'text-[#ffdbe4] italic' : 'text-[#f2e9ed]'}`}>
            {activeLine.text}
          </p>
        </div>
      )}

      {/* Nearby 3D Interact Prompt ([E]) */}
      {nearby && !climaxOpen && (
        <div className="fixed bottom-[174px] sm:bottom-[152px] left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={() => handleInteract(nearby)}
            className="flex items-center gap-2 px-4 py-2 bg-[#160f1c]/95 hover:bg-[#2a1728] border border-white/25 rounded-full text-xs text-white shadow-xl cursor-pointer"
          >
            <span className="px-1.5 py-0.5 bg-[#b81d38] rounded font-semibold">E</span>
            <span>
              {nearby.sublabel}: <strong>{nearby.label}</strong>
            </span>
          </button>
        </div>
      )}

      {/* Unified Compact Bottom Control Dock */}
      {!climaxOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-[#100b14]/92 border border-white/12 rounded-2xl px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => setCameraMode((m) => (m === 'first_person' ? 'third_person' : 'first_person'))}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece2e6] hover:bg-white/10 rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{cameraMode === 'first_person' ? '1ª Pessoa' : '3ª Pessoa'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFlashlightOn((f) => !f)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs rounded-xl cursor-pointer whitespace-nowrap ${
              flashlightOn ? 'bg-[#e6c28a]/25 text-[#f7e0b8]' : 'text-[#ece2e6] hover:bg-white/10'
            }`}
          >
            <Flashlight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lanterna</span>
          </button>
          <button
            type="button"
            onPointerDown={() => setLookBehind(true)}
            onPointerUp={() => setLookBehind(false)}
            onPointerLeave={() => setLookBehind(false)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece2e6] hover:bg-white/10 rounded-xl cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Olhar trás (B)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              soundEngine.applySettings({
                ...settings,
                masterVolume: next ? 0 : settings.masterVolume,
              });
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ece2e6] hover:bg-white/10 rounded-xl cursor-pointer whitespace-nowrap"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="flex items-center gap-1.5 px-3 py-2 text-xs text-[#ffb8c8] hover:bg-[#b81d38]/35 rounded-xl cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      )}

      {/* Full Epilogue Climax Overlay (can close and keep exploring 3D ending freely!) */}
      {climaxOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060208]/84 px-6 py-8 overflow-y-auto">
          <div className="max-w-xl w-full my-auto bg-[#120b14]/96 border border-white/14 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="space-y-1">
              <div className="text-xs tracking-wide" style={{ color: def.accentColor }}>
                Final {def.number} de {ENDINGS_ORDER.length} · {def.subtitle}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white">
                {def.title}
              </h1>
            </div>

            {!cfg.isVictory && (
              <div className="flex justify-center">
                <CharacterPortrait
                  config={yandere}
                  expression="obsessed"
                  isFemale={true}
                  size={145}
                  className="drop-shadow-[0_12px_32px_rgba(224,40,73,0.45)]"
                />
              </div>
            )}

            <p className="font-display text-lg sm:text-xl text-[#f7eff2] leading-relaxed">
              “{whispers[whisperIdx] ?? ''}”
            </p>

            {whisperIdx < whispers.length - 1 ? (
              <button
                type="button"
                onClick={() => setWhisperIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#b81d38] hover:bg-[#d12242] text-white text-xs font-semibold rounded-full cursor-pointer"
              >
                <span>Continuar ({whisperIdx + 1}/{whispers.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <>
              <div className="space-y-2 text-left text-sm text-[#e8dce2] border-t border-white/12 pt-4">
                {buildEpilogue(endingId, runState).map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setClimaxOpen(false);
                    setAfterlifeOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-5 py-2.5 border text-white text-xs font-semibold rounded-lg cursor-pointer shadow-lg ${afterlifeFullBtnClass}`}
                >
                  {afterlifeCategory === 'freedom' ? (
                    <TrainFront className="w-3.5 h-3.5" />
                  ) : afterlifeCategory === 'prison' ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Heart className="w-3.5 h-3.5" />
                  )}
                  <span>{afterlifeFullLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClimaxOpen(false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#261a2c] hover:bg-[#382340] border border-white/15 text-[#f2eaf2] text-xs font-medium rounded-lg cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Explorar cena final 3D</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenEndings}
                  className="px-5 py-2.5 bg-[#1a1420] hover:bg-[#2a1f32] border border-white/15 text-[#f2eef2] text-xs font-medium rounded-lg cursor-pointer"
                >
                  Galeria ({unlockedCount}/{ENDINGS_ORDER.length})
                </button>
                <button
                  type="button"
                  onClick={onReturnTitle}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#b81d38] hover:bg-[#cf2442] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Voltar ao menu</span>
                </button>
              </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
