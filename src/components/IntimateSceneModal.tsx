import { useEffect, useState } from 'react';
import { ChevronRight, Heart, Lock, Pause, Sparkles, X } from 'lucide-react';
import type { CharacterConfig, EndingId } from '../types/game';
import type { AfterlifeCategory } from '../data/afterlifeSystem';
import {
  buildIntimateSequence,
  DYNAMIC_LABELS,
  INTIMATE_SPOTS,
  type IntimateSpotId,
  type IntimateStep,
} from '../data/intimateScenes';
import { CharacterPortrait } from './CharacterPortrait';

interface IntimateSceneModalProps {
  endingId: EndingId;
  category: AfterlifeCategory;
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  bond: number;
  defiance: number;
  onClose: () => void;
  onApplyDelta: (bondDelta: number, defianceDelta: number, note: string, silentResist?: boolean) => void;
  onMoveLocation: (loc: 'yandere_home' | 'rooftop') => void;
}

export function IntimateSceneModal({
  endingId,
  category,
  protagonist,
  yandere,
  bond,
  defiance,
  onClose,
  onApplyDelta,
  onMoveLocation,
}: IntimateSceneModalProps) {
  const isPrison = category === 'prison';
  const [selectedSpot, setSelectedSpot] = useState<IntimateSpotId | null>(null);
  const [phase, setPhase] = useState<'pick' | 'intro' | 'actions' | 'action_view' | 'aftercare' | 'paused'>('pick');
  const [stepIdx, setStepIdx] = useState(0);
  const [activeStep, setActiveStep] = useState<IntimateStep | null>(null);
  const [fadeActive, setFadeActive] = useState(false);
  const [fadeBeatIdx, setFadeBeatIdx] = useState(0);
  const [usedActions, setUsedActions] = useState<string[]>([]);

  const seq = selectedSpot
    ? buildIntimateSequence({
        spotId: selectedSpot,
        endingId,
        category,
        bond,
        defiance,
        protagName: protagonist.firstName,
        yandereName: yandere.firstName,
      })
    : null;

  useEffect(() => {
    if (phase === 'action_view' && activeStep?.isFadeToBlack && (activeStep.fadeBeats?.length || activeStep.fadeCaption)) {
      setFadeBeatIdx(0);
      setFadeActive(true);
    } else {
      setFadeActive(false);
    }
  }, [phase, activeStep]);

  const startSpot = (spotId: IntimateSpotId) => {
    const meta = INTIMATE_SPOTS.find((s) => s.id === spotId) ?? INTIMATE_SPOTS[0];
    setSelectedSpot(spotId);
    setStepIdx(0);
    setUsedActions([]);
    setPhase('intro');
    if (meta.location === 'rooftop' || meta.location === 'yandere_home') {
      onMoveLocation(meta.location);
    }
  };

  // Location Picker
  if (phase === 'pick' || !seq) {
    const forcedSpot: IntimateSpotId =
      endingId === 'ate_a_morte' ? 'rooftop' : endingId === 'obsessao' ? 'mirror' : endingId === 'nunca_longe' ? 'bath' : endingId === 'verdadeiro' ? 'vinyl' : 'futon';
    const forcedMeta = INTIMATE_SPOTS.find((s) => s.id === forcedSpot)!;
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060309]/88 p-4">
        <div className="w-full max-w-xl bg-[#140c16] border border-[#ff7ea0]/35 rounded-2xl p-6 space-y-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#ff9eb8]">
                {isPrison ? <Lock className="w-3.5 h-3.5" /> : <Heart className="w-3.5 h-3.5" />}
                <span>{isPrison ? 'Prisão de Amor · Ela decide' : 'Momento Íntimo · Anos Depois'}</span>
              </div>
              <h2 className="font-display text-2xl text-white mt-0.5">
                {isPrison ? `${yandere.firstName} já escolheu o lugar` : 'Escolha o local'}
              </h2>
              <p className="text-xs text-[#cbbcc4] mt-1">
                Clima romântico e obsessivo à meia-luz, com fita vermelha e aftercare obrigatório. Cenas íntimas não explícitas (fade-to-black).
              </p>
            </div>
            <button type="button" onClick={onClose} className="text-[#cbbcc4] hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {isPrison ? (
            <div className="space-y-3">
              <div className="p-4 bg-[#260e1c] border border-[#ff5d84]/40 rounded-xl space-y-1">
                <div className="text-sm font-semibold text-white">{forcedMeta.title}</div>
                <p className="text-xs text-[#ffdce6]">{forcedMeta.subtitle}</p>
                <p className="text-[11px] italic text-[#f2a8bc] pt-1">{forcedMeta.ribbonNote}</p>
              </div>
              <button
                type="button"
                onClick={() => startSpot(forcedSpot)}
                className="w-full py-2.5 bg-[#8f1a3d] hover:bg-[#b0204b] text-white text-xs font-semibold rounded-xl cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <span>Obedecer e acompanhá-la</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {INTIMATE_SPOTS.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => startSpot(spot.id)}
                  className="text-left p-3.5 bg-[#1d1221] hover:bg-[#2f182e] border border-white/12 hover:border-[#ff8aa6]/45 rounded-xl transition-colors cursor-pointer space-y-1"
                >
                  <div className="text-sm font-semibold text-white">{spot.title}</div>
                  <div className="text-[11px] text-[#cbbcc4]">{spot.subtitle}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const dynMeta = DYNAMIC_LABELS[seq.dynamic];
  const currentDisplayed: IntimateStep =
    phase === 'intro'
      ? seq.introSteps[stepIdx]
      : phase === 'aftercare'
      ? seq.aftercareSteps[stepIdx]
      : phase === 'paused'
      ? seq.pauseStep
      : activeStep ?? seq.introSteps[0];

  const handlePrisonNext = (resistSlightly = false) => {
    if (resistSlightly) {
      onApplyDelta(-2, 4, `Resistiu levemente em ${seq.spot.title}`, true);
    }
    if (phase === 'intro') {
      if (stepIdx < seq.introSteps.length - 1) {
        setStepIdx((i) => i + 1);
      } else {
        setStepIdx(0);
        setActiveStep(seq.actions[0].step);
        setPhase('action_view');
      }
      return;
    }
    if (phase === 'action_view') {
      if (stepIdx < seq.actions.length - 1) {
        const nextIdx = stepIdx + 1;
        setStepIdx(nextIdx);
        setActiveStep(seq.actions[nextIdx].step);
      } else {
        setStepIdx(0);
        setPhase('aftercare');
      }
      return;
    }
    if (phase === 'aftercare') {
      if (stepIdx < seq.aftercareSteps.length - 1) {
        setStepIdx((i) => i + 1);
      } else {
        onApplyDelta(4, 0, `Momento íntimo e aftercare (Prisão de Amor) — ${seq.spot.title}`);
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{
        background: `radial-gradient(circle at center, ${seq.spot.ambientHex}dd 0%, #09050d 78%)`,
      }}
    >
      {/* Fade-to-black intimate narrative overlay */}
      {fadeActive && (() => {
        const beats = activeStep?.fadeBeats && activeStep.fadeBeats.length > 0
          ? activeStep.fadeBeats
          : activeStep?.fadeCaption
          ? [activeStep.fadeCaption]
          : [];
        const currentBeat = beats[Math.min(fadeBeatIdx, Math.max(0, beats.length - 1))] ?? '';
        const isLastBeat = fadeBeatIdx >= beats.length - 1;
        return (
          <div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 py-10 text-center"
            style={{
              background: `radial-gradient(circle at center, ${seq.spot.ambientHex}55 0%, #050208 68%)`,
            }}
          >
            <div className="w-full max-w-xl space-y-6">
              <div className="flex items-center justify-center gap-2 text-[11px] font-semibold tracking-wider uppercase text-[#ff8aa6]/90">
                <span>{seq.spot.title}</span>
                <span>·</span>
                <span>{dynMeta.label}</span>
                {beats.length > 1 && (
                  <>
                    <span>·</span>
                    <span>{fadeBeatIdx + 1} / {beats.length}</span>
                  </>
                )}
              </div>

              <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-[#e02849] to-transparent" />

              <p
                key={fadeBeatIdx}
                className="font-display italic text-lg sm:text-xl text-[#ffe6ee] leading-relaxed min-h-[120px] flex items-center justify-center"
              >
                {currentBeat}
              </p>

              <div className="flex items-center justify-center gap-1.5">
                {beats.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === fadeBeatIdx ? 'w-6 bg-[#e02849]' : 'w-1.5 bg-white/25'
                    }`}
                  />
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isLastBeat) {
                      setFadeBeatIdx((i) => i + 1);
                    } else {
                      setFadeActive(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-[#8f1a3d] hover:bg-[#b0204b] border border-[#ff8aa6]/40 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                >
                  <span>{isLastBeat ? 'Voltar à meia-luz' : 'Continuar'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Subtle decorative crimson ribbon line */}
      <div className="relative w-full max-w-2xl bg-[#120b15]/94 border border-[#ff7ea0]/35 rounded-2xl overflow-hidden shadow-2xl">
        <div className="h-1 w-full bg-gradient-to-r from-[#5c0d24] via-[#e02849] to-[#5c0d24]" />

        <div className="p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <span style={{ color: dynMeta.color }}>{dynMeta.label}</span>
                <span className="text-white/30">·</span>
                <span className="text-[#ffd2df]">{seq.spot.title}</span>
                {phase === 'aftercare' && (
                  <span className="inline-flex items-center gap-1 text-[#ffe3a8]">
                    <Sparkles className="w-3 h-3" /> Aftercare obrigatório
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#bdaeb6] mt-0.5">{dynMeta.desc}</p>
            </div>
            {!isPrison && phase !== 'aftercare' && phase !== 'paused' && (
              <button
                type="button"
                onClick={() => {
                  setPhase('paused');
                  onApplyDelta(1, -2, `Pausou/acalmou em ${seq.spot.title}`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] bg-white/8 hover:bg-white/15 border border-white/15 text-[#ece2e6] rounded-lg cursor-pointer shrink-0"
              >
                <Pause className="w-3 h-3" />
                <span>Parar / Acalmar</span>
              </button>
            )}
          </div>

          {/* Portrait + Narrative */}
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="shrink-0">
              <CharacterPortrait
                config={yandere}
                expression={currentDisplayed.expression}
                isFemale={true}
                size={132}
                className="drop-shadow-[0_12px_28px_rgba(224,40,73,0.45)]"
              />
            </div>

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div
                className="text-xs font-semibold"
                style={{
                  color:
                    currentDisplayed.speaker === 'yandere'
                      ? '#ff6e96'
                      : currentDisplayed.speaker === 'protagonist'
                      ? '#9fd8cb'
                      : '#e6c28a',
                }}
              >
                {currentDisplayed.speaker === 'yandere'
                  ? yandere.firstName
                  : currentDisplayed.speaker === 'protagonist'
                  ? protagonist.firstName
                  : currentDisplayed.label}
              </div>
              <p className="text-sm sm:text-[15px] text-[#f6edf1] leading-relaxed">
                {currentDisplayed.text}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="border-t border-white/10 pt-4">
            {phase === 'paused' ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 bg-[#3d2536] hover:bg-[#523048] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Voltar ao quarto
                </button>
              </div>
            ) : isPrison ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {phase !== 'aftercare' && (
                  <button
                    type="button"
                    onClick={() => handlePrisonNext(true)}
                    className="px-4 py-2 bg-white/8 hover:bg-white/14 border border-white/15 text-[#ffdce6] text-xs rounded-xl cursor-pointer"
                  >
                    Resistir levemente
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handlePrisonNext(false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#8f1a3d] hover:bg-[#b0204b] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  <span>
                    {phase === 'aftercare' && stepIdx === seq.aftercareSteps.length - 1
                      ? 'Concluir aftercare'
                      : phase === 'aftercare'
                      ? 'Continuar aftercare'
                      : 'Obedecer / Continuar'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : phase === 'intro' ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (stepIdx < seq.introSteps.length - 1) {
                      setStepIdx((i) => i + 1);
                    } else {
                      setPhase('actions');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#8f1a3d] hover:bg-[#b0204b] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  <span>Continuar</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : phase === 'actions' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {seq.actions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        setActiveStep(act.step);
                        setUsedActions((prev) => (prev.includes(act.id) ? prev : [...prev, act.id]));
                        onApplyDelta(act.bondDelta, act.defianceDelta, `${act.label} — ${seq.spot.title}`);
                        setPhase('action_view');
                      }}
                      className="text-left px-3.5 py-2.5 bg-[#241326] hover:bg-[#4f1935] border border-[#ff7ea0]/30 text-[#ffe8ee] text-xs font-medium rounded-xl cursor-pointer flex items-center justify-between"
                    >
                      <span>{act.label}</span>
                      {usedActions.includes(act.id) && <span className="text-[10px] text-[#ffd28a]">✓</span>}
                    </button>
                  ))}
                </div>
                {usedActions.length > 0 && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStepIdx(0);
                        setPhase('aftercare');
                      }}
                      className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#5c1e38] hover:bg-[#7a284b] text-[#ffe8ee] text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>Ir para o Aftercare obrigatório</span>
                    </button>
                  </div>
                )}
              </div>
            ) : phase === 'action_view' ? (
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPhase('actions')}
                  className="px-4 py-2 bg-white/8 hover:bg-white/15 border border-white/15 text-[#ece2e6] text-xs rounded-xl cursor-pointer"
                >
                  Outro gesto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx(0);
                    setPhase('aftercare');
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#8f1a3d] hover:bg-[#b0204b] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>Aftercare obrigatório</span>
                </button>
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (stepIdx < seq.aftercareSteps.length - 1) {
                      setStepIdx((i) => i + 1);
                    } else {
                      onApplyDelta(5, -2, `Aftercare completo — ${seq.spot.title}`);
                      onClose();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#8f1a3d] hover:bg-[#b0204b] text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  <span>{stepIdx < seq.aftercareSteps.length - 1 ? 'Continuar aftercare' : 'Encerrar nos braços dela'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
