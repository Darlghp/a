import { X } from 'lucide-react';
import {
  BEHAVIOR_STAGES,
  FACIAL_CUES,
  type Obsession2State,
} from '../data/obsession2';

interface ObsessionDebugPanelProps {
  ob: Obsession2State;
  chapter: number;
  onClose: () => void;
}

const AXIS_LABELS: { key: keyof Obsession2State['axes']; label: string; color: string }[] = [
  { key: 'obsession', label: 'Obsessão', color: '#ff3b72' },
  { key: 'jealousy', label: 'Ciúme', color: '#ff9468' },
  { key: 'dependency', label: 'Dependência', color: '#ffd28a' },
  { key: 'control', label: 'Controle', color: '#d870ff' },
  { key: 'distrust', label: 'Desconfiança', color: '#8ab4f8' },
  { key: 'abandonmentFear', label: 'Medo de Abandono', color: '#b8b8ff' },
];

/** Painel interno de depuração — acessível APENAS via Ctrl+Shift+D. */
export function ObsessionDebugPanel({ ob, chapter, onClose }: ObsessionDebugPanelProps) {
  const stageMeta = BEHAVIOR_STAGES[ob.stage];
  const cueMeta = FACIAL_CUES[ob.activeCue];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 font-mono">
      <div className="w-full max-w-3xl max-h-[86vh] bg-[#0e0c14] border border-[#ff5d84]/45 rounded-2xl flex flex-col overflow-hidden text-xs text-[#e8e2ea]">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/12 bg-[#161220]">
          <div>
            <div className="text-[11px] text-[#ff8aa6] uppercase tracking-widest">
              DEV DEBUG · Sistema de Obsessão 2.0 (Ctrl+Shift+D)
            </div>
            <div className="text-sm font-semibold text-white">
              {stageMeta.name} · Capítulo {chapter}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#cbbcc4] hover:text-white cursor-pointer"
            aria-label="Fechar painel dev"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 6 indicadores emocionais */}
          <div className="space-y-2">
            <div className="text-[11px] text-[#ffd28a] font-semibold">Indicadores Emocionais (0–100)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AXIS_LABELS.map((item) => {
                const val = ob.axes[item.key];
                return (
                  <div key={item.key} className="p-2.5 bg-[#171321] border border-white/10 rounded-lg space-y-1">
                    <div className="flex justify-between">
                      <span>{item.label}</span>
                      <span className="tabular-nums font-semibold" style={{ color: item.color }}>
                        {val}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full"
                        style={{ width: `${val}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-[11px] text-[#bdaeb6]">
              Expressão ativa: <strong className="text-white">{cueMeta.label}</strong> ({cueMeta.bodyLanguage})
              {cueMeta.maskMismatch && ' · [MÁSCARA]'}
            </div>
            <div className="text-[11px] text-[#bdaeb6]">
              Promessas cumpridas: {ob.promisesKept} · Quebradas: {ob.promisesBroken} · Mensagens ignoradas: {ob.ignoredMessageCount}
            </div>
          </div>

          {/* Regras ativas */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#ffd28a] font-semibold">Regras Ativas ({ob.rules.length})</div>
            {ob.rules.length === 0 ? (
              <p className="text-[#8e828c]">Nenhuma regra dinâmica disparada ainda.</p>
            ) : (
              ob.rules.map((r, i) => (
                <div key={`${r.id}_${i}`} className="p-2 bg-[#171321] border border-white/10 rounded-lg flex justify-between gap-2">
                  <span>
                    Cap. {r.chapter} — {r.label} <span className="text-[#9e8f97]">({r.reason})</span>
                  </span>
                  <span className={r.status === 'broken' ? 'text-[#ff5d84]' : r.status === 'fulfilled' ? 'text-[#7ed3b2]' : 'text-[#ffd28a]'}>
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Eventos psicológicos desbloqueados */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#ffd28a] font-semibold">
              Eventos Psicológicos Desbloqueados ({ob.unlockedEvents.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ob.unlockedEvents.length === 0 ? (
                <span className="text-[#8e828c]">Nenhum ainda.</span>
              ) : (
                ob.unlockedEvents.map((ev) => (
                  <span key={ev} className="px-2 py-0.5 bg-[#2a1525] border border-[#ff7ea0]/35 rounded text-[10px]">
                    {ev}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Memórias registradas */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#ffd28a] font-semibold">
              Memórias Persistentes ({ob.memories.length})
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {ob.memories.slice(0, 20).map((m) => (
                <div key={m.id} className="p-2 bg-[#171321] border border-white/10 rounded">
                  <span className="text-[#ff9eb8]">[{m.kind}]</span> Cap. {m.chapter} — {m.summary}
                </div>
              ))}
            </div>
          </div>

          {/* Motivos de mudança */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#ffd28a] font-semibold">
              Log de Mudanças de Comportamento ({ob.reasonLog.length})
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto">
              {ob.reasonLog.slice(0, 15).map((r) => (
                <div key={r.id} className="p-2 bg-[#171321] border border-white/10 rounded flex justify-between gap-2">
                  <span>Cap. {r.chapter}: {r.summary}</span>
                  <span className="text-[#a99aa2] shrink-0">{r.deltaNote} → E{r.stageAfter}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
