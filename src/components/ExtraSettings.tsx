import { useState } from 'react';
import type { GameSettings } from '../types/game';
import { applyBackup, exportBackup } from '../utils/backup';

const BUTTON = 'py-2 text-xs font-medium rounded-lg border cursor-pointer';
const IDLE = 'bg-[#181420] border-white/10 text-[#c7b8c0]';

export function ExtraSettings({ settings, onChange }: { settings: GameSettings; onChange: (next: GameSettings) => void }) {
  const [error, setError] = useState('');

  const slider = (label: string, key: 'brightness' | 'fovOffset', min: number, max: number, step: number, shown: string) => (
    <label className="block space-y-2">
      <span className="flex justify-between text-xs">
        <span className="text-[#d4c8ce]">{label}</span>
        <span className="tabular-nums text-white">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={settings[key]}
        onChange={(e) => onChange({ ...settings, [key]: Number(e.target.value) })}
        className="w-full accent-[#b81d38] cursor-pointer"
      />
    </label>
  );

  const toggleFullscreen = () => {
    const request = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
    if (!request) setError('Este navegador não permite tela cheia.');
    else request.catch(() => setError('Este navegador não permite tela cheia.'));
  };

  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      applyBackup(await file.text());
      window.location.reload();
    } catch {
      setError('Não consegui ler esse arquivo como backup do jogo.');
    }
  };

  return (
    <div className="space-y-4 pt-3 border-t border-white/10">
      <div className="space-y-2">
        <span className="block text-xs text-[#d4c8ce]">Qualidade gráfica</span>
        <div className="grid grid-cols-3 gap-2">
          {([['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onChange({ ...settings, graphicsQuality: id })}
              className={`${BUTTON} ${settings.graphicsQuality === id ? 'bg-[#b81d38] border-[#d98ca0] text-white' : IDLE}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {slider('Brilho', 'brightness', 0.7, 1.5, 0.05, `${Math.round(settings.brightness * 100)}%`)}
      {slider('Campo de visão', 'fovOffset', -8, 14, 1, `${62 + settings.fovOffset}°`)}
      <label className="flex items-center justify-between text-sm text-[#e5dce0] cursor-pointer">
        <span>Mostrar FPS</span>
        <input
          type="checkbox"
          checked={settings.showFps}
          onChange={(e) => onChange({ ...settings, showFps: e.target.checked })}
          className="accent-[#b81d38] w-4 h-4"
        />
      </label>
      <button type="button" onClick={toggleFullscreen} className={`${BUTTON} ${IDLE} w-full`}>
        Alternar tela cheia
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={exportBackup} className={`${BUTTON} ${IDLE}`}>
          Exportar progresso
        </button>
        <label className={`${BUTTON} ${IDLE} text-center`}>
          Importar progresso
          <input type="file" accept="application/json" className="hidden" onChange={(e) => importFile(e.target.files?.[0])} />
        </label>
      </div>
      <p className="text-[11px] text-[#bdaeb6]">Importar substitui os saves atuais.</p>
      {error && <p className="text-[11px] text-[#ff9eb5]">{error}</p>}
    </div>
  );
}
