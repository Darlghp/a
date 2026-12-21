import { useEffect, useState } from 'react';
import { Hand, KeyRound, Lock, X } from 'lucide-react';
import type { CharacterConfig } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';
import { soundEngine } from '../audio/soundEngine';

interface StruggleQteProps {
  yandere: CharacterConfig;
  caughtCount: number;
  onWin: () => void;
  onLose: () => void;
}

/**
 * Active frantic struggle minigame when the Yandere catches the player.
 * Press SPACE or click rapidly to break her grip before obsession overwhelms you.
 */
export function StruggleQteOverlay({
  yandere,
  caughtCount,
  onWin,
  onLose,
}: StruggleQteProps) {
  const [escapeProgress, setEscapeProgress] = useState(28);
  const [gripProgress, setGripProgress] = useState(14);
  const [shake, setShake] = useState(false);

  const gripRate = Math.min(26, 13.5 + caughtCount * 3.8);
  const tapPower = Math.max(8, 12.5 - caughtCount * 1.1);

  useEffect(() => {
    soundEngine.ensureInit();
    soundEngine.playHeartbeat(0.95);
    const id = window.setInterval(() => {
      setGripProgress((g) => {
        const next = g + gripRate * 0.08;
        if (next >= 100) {
          window.clearInterval(id);
          onLose();
          return 100;
        }
        return next;
      });
      setEscapeProgress((e) => Math.max(0, e - 1.1));
    }, 80);
    return () => window.clearInterval(id);
  }, [gripRate, onLose]);

  const handlePush = () => {
    soundEngine.playHeartbeat(0.75);
    setShake(true);
    window.setTimeout(() => setShake(false), 95);
    setEscapeProgress((e) => {
      const next = Math.min(100, e + tapPower);
      if (next >= 100) {
        onWin();
      }
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handlePush();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 transition-transform duration-75 ${
        shake ? 'translate-x-2 -translate-y-1' : ''
      }`}
      style={{
        background: 'radial-gradient(circle at center, rgba(70,6,22,0.84) 10%, rgba(4,0,4,0.96) 90%)',
      }}
    >
      <div className="max-w-md w-full text-center space-y-5 animate-fade-up">
        <div className="text-xs tracking-wide uppercase text-[#ff8aa6] font-semibold">
          Ela agarrou seu braço!
        </div>

        <div className="relative flex justify-center">
          <div className="animate-obsessed-breath">
            <CharacterPortrait
              config={yandere}
              expression="obsessed"
              isFemale={true}
              size={195}
              className="drop-shadow-[0_0_40px_rgba(224,40,73,0.75)]"
            />
          </div>
        </div>

        <p className="font-display text-2xl text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]">
          “Para onde você acha que vai correndo de mim?”
        </p>

        <div className="space-y-3 bg-[#120912]/92 border border-[#ff4d73]/35 rounded-2xl p-4 shadow-2xl">
          <div className="space-y-1 text-left">
            <div className="flex justify-between text-[11px] text-[#b4e8da]">
              <span>Sua força para soltar-se</span>
              <span className="tabular-nums font-semibold">{Math.round(escapeProgress)}%</span>
            </div>
            <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#3ba88d] to-[#8ce0cc] transition-all duration-75"
                style={{ width: `${escapeProgress}%` }}
              />
            </div>
          </div>

          <div className="space-y-1 text-left">
            <div className="flex justify-between text-[11px] text-[#ff9eb5]">
              <span>Aperto de {yandere.firstName}</span>
              <span className="tabular-nums font-semibold">{Math.round(gripProgress)}%</span>
            </div>
            <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#a81c38] to-[#ff3b63] transition-all duration-75"
                style={{ width: `${gripProgress}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handlePush}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#d92646] hover:bg-[#f0385e] active:scale-[0.97] text-white text-sm font-semibold rounded-xl shadow-xl cursor-pointer transition-transform"
          >
            <Hand className="w-4 h-4" />
            <span>SOLTAR-SE! (Espaço ou clique rápido)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface KeypadLockProps {
  title: string;
  targetCode: string;
  hint?: string;
  onUnlock: () => void;
  onClose: () => void;
}

/**
 * Interactive 4-digit lock keypad for secret drawers / doors (e.g., 0414).
 */
export function KeypadLockOverlay({
  title,
  targetCode,
  hint,
  onUnlock,
  onClose,
}: KeypadLockProps) {
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<'idle' | 'wrong' | 'ok'>('idle');

  const press = (d: string) => {
    if (status === 'ok') return;
    if (d === 'C') {
      setDigits('');
      setStatus('idle');
      soundEngine.playLockClick(false);
      return;
    }
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    soundEngine.playLockClick(false);
    if (next.length === 4) {
      if (next === targetCode) {
        setStatus('ok');
        soundEngine.playLockClick(true);
        window.setTimeout(onUnlock, 550);
      } else {
        setStatus('wrong');
        soundEngine.playPanicStatic(0.18);
        window.setTimeout(() => {
          setDigits('');
          setStatus('idle');
        }, 550);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4">
      <div className="w-full max-w-xs bg-[#140e18] border border-[#e0a2b4]/35 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-white">
            <KeyRound className="w-4 h-4 text-[#f0c878]" />
            <span>{title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#a89aa2] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`flex items-center justify-center gap-3 py-3 rounded-xl border text-2xl font-mono tracking-[0.4em] ${
            status === 'ok'
              ? 'bg-[#122e26] border-[#6ee0b8] text-[#9bf5d4]'
              : status === 'wrong'
              ? 'bg-[#360c18] border-[#ff4d73] text-[#ff9eb5]'
              : 'bg-[#0b080e] border-white/15 text-white'
          }`}
        >
          {status === 'ok' ? 'ABERTO' : digits.padEnd(4, '•')}
        </div>

        {hint && (
          <p className="text-[11px] text-[#c7b8c0] text-center leading-snug">{hint}</p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => (key === 'OK' ? press('C') : press(key))}
              className="py-2.5 bg-[#221a28] hover:bg-[#32263b] border border-white/10 rounded-lg text-sm font-medium text-white cursor-pointer"
            >
              {key === 'OK' ? <Lock className="w-3.5 h-3.5 mx-auto opacity-60" /> : key}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
