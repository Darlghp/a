import img_title_sakura_street from '../assets/images/title_sakura_street_1797814100712.jpg';
import { BookOpen, Play, RotateCcw, Settings } from 'lucide-react';
import type { EndingId, SaveSlot } from '../types/game';
import { ENDINGS_ORDER } from '../data/story';

interface TitleMenuProps {
  latestSave: SaveSlot | null;
  unlockedEndings: EndingId[];
  onNewGame: () => void;
  onContinue: () => void;
  onOpenEndings: () => void;
  onOpenSettings: () => void;
}

const PETALS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${(i * 7.2 + 4) % 100}%`,
  size: 7 + (i % 4) * 3,
  duration: `${10 + (i % 5) * 3.2}s`,
  delay: `${-(i * 1.3)}s`,
}));

export function TitleMenu({
  latestSave,
  unlockedEndings,
  onNewGame,
  onContinue,
  onOpenEndings,
  onOpenSettings,
}: TitleMenuProps) {
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0a0e]">
      {/* Generated anime backdrop */}
      <img
        src={img_title_sakura_street}
        alt="Rua de Sakura-no-Machi ao crepúsculo sob cerejeiras"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />
      {/* Measured atmospheric scrim for crisp contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b0a0e]/92 via-[#0b0a0e]/62 to-[#0b0a0e]/28" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0a0e]/90 via-transparent to-[#0b0a0e]/40" />

      {/* Drifting sakura petals */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PETALS.map((p) => (
          <span
            key={p.id}
            className="sakura-petal absolute rounded-full bg-[#e69eb5]/70"
            style={{
              left: p.left,
              width: p.size,
              height: p.size * 0.62,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Main editorial menu column */}
      <div className="relative z-10 flex flex-col justify-between h-full px-8 sm:px-14 lg:px-20 py-12 max-w-2xl">
        <div className="text-xs tracking-wide text-[#e2c2cb]/80 flex items-center gap-2">
          <span>Sakura-no-Machi</span>
          <span aria-hidden="true">·</span>
          <span>Academia Hoshikawa</span>
        </div>

        <div className="space-y-6 animate-fade-up">
          <div className="space-y-3">
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-[#f7f2f4] leading-[1.06] text-balance">
              MINHA ÚNICA PESSOA
            </h1>
            <p className="text-sm sm:text-base text-[#d9ccd2] max-w-md leading-relaxed">
              Terror psicológico, suspense e obsessão em uma cidade aparentemente tranquila.
              Descubra os segredos dela — antes que não haja mais saída.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 pt-4 w-full max-w-xs">
            <button
              type="button"
              onClick={onNewGame}
              className="w-full flex items-center justify-between px-6 py-3.5 bg-[#b81d38] hover:bg-[#cf2442] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Novo jogo</span>
              <Play className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={!latestSave}
              onClick={onContinue}
              className="w-full flex items-center justify-between px-6 py-3 bg-[#1a1621]/90 hover:bg-[#251f2f] disabled:opacity-40 disabled:cursor-not-allowed text-[#f2eef2] border border-white/12 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {latestSave ? `Continuar (Cap. ${latestSave.chapter})` : 'Continuar'}
              </span>
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenEndings}
              className="w-full flex items-center justify-between px-6 py-3 bg-transparent hover:bg-white/8 text-[#e5dce0] border border-white/12 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Finais desbloqueados</span>
              <span className="flex items-center gap-2 text-xs text-[#d98ca0] tabular-nums">
                {unlockedEndings.length}/{ENDINGS_ORDER.length}
                <BookOpen className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full flex items-center justify-between px-6 py-3 bg-transparent hover:bg-white/8 text-[#d4c8ce] text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Configurações</span>
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="text-xs text-[#a99aa2] flex items-center gap-2">
          <span>7 capítulos</span>
          <span aria-hidden="true">·</span>
          <span>9 finais</span>
          <span aria-hidden="true">·</span>
          <span>5 relacionamentos iniciais</span>
        </div>
      </div>
    </div>
  );
}
