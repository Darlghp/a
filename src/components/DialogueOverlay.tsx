import { useEffect, useState } from 'react';
import { ChevronRight, History } from 'lucide-react';
import type {
  CharacterConfig,
  DialogueChoice,
  DialogueNode,
  GameSettings,
  YandereExpression,
} from '../types/game';
import { NPC_PROFILES } from '../data/world';
import { CharacterPortrait } from './CharacterPortrait';
import { soundEngine } from '../audio/soundEngine';

interface DialogueOverlayProps {
  node: DialogueNode;
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  yandereExpression: YandereExpression;
  flags: string[];
  inventory: string[];
  settings: GameSettings;
  onAdvance: () => void;
  onChoose: (choice: DialogueChoice) => void;
  onOpenHistory: () => void;
}

export function DialogueOverlay({
  node,
  protagonist,
  yandere,
  yandereExpression,
  flags,
  inventory,
  settings,
  onAdvance,
  onChoose,
  onOpenHistory,
}: DialogueOverlayProps) {
  const [displayedLen, setDisplayedLen] = useState(0);

  const speedMs = settings.textSpeed === 'fast' ? 10 : settings.textSpeed === 'slow' ? 38 : 22;
  const fullText = node.text;
  const isDone = displayedLen >= fullText.length;

  useEffect(() => {
    setDisplayedLen(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setDisplayedLen(idx);
      if (idx % 3 === 0 && node.speaker !== 'narrator') {
        const voice =
          node.speaker === 'yandere'
            ? yandere.voice
            : node.speaker === 'protagonist'
            ? protagonist.voice
            : 'calm';
        const isEerie =
          node.speaker === 'yandere' &&
          (yandereExpression === 'hollow' ||
            yandereExpression === 'obsessed' ||
            yandereExpression === 'cold');
        soundEngine.playVoiceBlip(voice, isEerie);
      }
      if (idx >= fullText.length) {
        window.clearInterval(timer);
      }
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [node.id, fullText, speedMs, node.speaker, yandere.voice, protagonist.voice, yandereExpression]);

  const speakerName =
    node.speakerOverride ??
    (node.speaker === 'narrator'
      ? ''
      : node.speaker === 'protagonist'
      ? protagonist.firstName
      : node.speaker === 'yandere'
      ? yandere.firstName
      : NPC_PROFILES[node.speaker]?.name ?? node.speaker);

  const availableChoices = (node.choices ?? []).filter((c) => {
    if (c.requireFlag && !flags.includes(c.requireFlag)) return false;
    if (c.requireItem && !inventory.includes(c.requireItem)) return false;
    return true;
  });

  const handleBoxClick = () => {
    if (!isDone) {
      setDisplayedLen(fullText.length);
      return;
    }
    if (availableChoices.length === 0) {
      onAdvance();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        if (!isDone) {
          setDisplayedLen(fullText.length);
        } else if (availableChoices.length === 0) {
          onAdvance();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isDone, availableChoices.length, fullText.length, onAdvance]);

  const activeExpr = node.expression ?? yandereExpression;
  const isScaryYandere =
    node.speaker === 'yandere' &&
    (activeExpr === 'obsessed' || activeExpr === 'hollow' || activeExpr === 'jealous');

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex flex-col items-center justify-end p-4 sm:p-6 pointer-events-none">
      {/* Live Portrait positioned cleanly above dialogue box */}
      {(node.speaker === 'yandere' || node.speaker === 'protagonist') && (
        <div className="w-full max-w-4xl flex justify-between px-4 mb-[-12px] pointer-events-none">
          <div className={node.speaker === 'protagonist' ? 'opacity-100' : 'opacity-0'}>
            {node.speaker === 'protagonist' && (
              <CharacterPortrait
                config={protagonist}
                expression="curious"
                isFemale={false}
                size={156}
                className="drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
              />
            )}
          </div>
          <div className={node.speaker === 'yandere' ? 'opacity-100' : 'opacity-0'}>
            {node.speaker === 'yandere' && (
              <div className={isScaryYandere ? 'animate-obsessed-breath relative' : ''}>
                {isScaryYandere && (
                  <div
                    className="pointer-events-none absolute -inset-4 rounded-full blur-2xl opacity-55"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(224,40,73,0.65) 0%, transparent 72%)',
                    }}
                  />
                )}
                <CharacterPortrait
                  config={yandere}
                  expression={activeExpr}
                  isFemale={true}
                  size={isScaryYandere ? 186 : 168}
                  className="relative drop-shadow-[0_14px_30px_rgba(0,0,0,0.82)]"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Choices list when text finishes */}
      {isDone && availableChoices.length > 0 && (
        <div className="w-full max-w-2xl mb-3 flex flex-col gap-2 pointer-events-auto animate-fade-up">
          {availableChoices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onChoose(choice)}
              className="w-full text-left px-5 py-3 bg-[#17131e]/96 hover:bg-[#b81d38] text-[#f2eef2] border border-white/14 hover:border-[#e69eb5] text-sm rounded-lg transition-colors cursor-pointer"
            >
              {choice.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Dialogue Panel (solid rgba, no backdrop-filter over WebGL) */}
      <div
        onClick={handleBoxClick}
        className={`w-full max-w-4xl bg-[#0f0c14]/95 rounded-xl px-6 py-5 shadow-2xl pointer-events-auto cursor-pointer border transition-colors ${
          isScaryYandere ? 'border-[#e02849]/55' : 'border-white/14'
        }`}
      >
        <div className="flex items-center justify-between gap-4 mb-2 min-h-[24px]">
          <div
            className={`font-display text-lg font-semibold ${
              isScaryYandere ? 'text-[#ff6b8a]' : 'text-[#e8a6b9]'
            }`}
          >
            {speakerName}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenHistory();
            }}
            className="flex items-center gap-1.5 text-xs text-[#b5a7af] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5" />
            <span>Histórico</span>
          </button>
        </div>

        <p
          className={`text-sm sm:text-base leading-relaxed min-h-[52px] ${
            node.speaker === 'narrator' ? 'italic text-[#dcd2d8]' : 'text-[#f4eff2]'
          }`}
        >
          {fullText.slice(0, displayedLen)}
        </p>

        {isDone && availableChoices.length === 0 && (
          <div className="flex items-center justify-end mt-1 text-xs text-[#d98ca0]">
            <span>Continuar</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        )}
      </div>
    </div>
  );
}
