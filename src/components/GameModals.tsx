import { ExtraSettings } from './ExtraSettings';
import { useState } from 'react';
import { Award, CheckCircle2, Circle, Disc3, Lock, MapPin, Save, Trash2, X } from 'lucide-react';
import type {
  DialogueLogEntry,
  EndingId,
  GameSettings,
  GameState,
  LocationId,
  SaveSlot,
} from '../types/game';
import { ALL_LOCATIONS, ITEMS_CATALOG, LOCATIONS } from '../data/world';
import { CHAPTERS, ENDINGS, ENDINGS_ORDER, buildEndingGuideData, getChapterProgress } from '../data/story';
import { CASSETTE_TAPES } from '../data/deepLore';

function ModalFrame({
  title,
  onClose,
  children,
  maxWidth = 'max-w-xl',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div
        className={`w-full ${maxWidth} max-h-[85vh] bg-[#120f18] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="font-display text-2xl font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 text-[#bfb2b9] hover:text-white rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto game-scroll p-6">{children}</div>
      </div>
    </div>
  );
}

export function InventoryModal({
  inventory,
  onClose,
}: {
  inventory: string[];
  onClose: () => void;
}) {
  return (
    <ModalFrame title="Inventário" onClose={onClose}>
      {inventory.length === 0 ? (
        <p className="text-sm text-[#a99aa2] text-center py-8">
          Sua mochila está vazia por enquanto. Examine os locais marcados com um brilho discreto.
        </p>
      ) : (
        <div className="space-y-3">
          {inventory.map((id) => {
            const item = ITEMS_CATALOG[id];
            if (!item) return null;
            return (
              <div
                key={id}
                className="p-4 bg-[#181420] border border-white/10 rounded-xl space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{item.name}</span>
                  <span className="text-xs text-[#d98ca0]">
                    {item.category === 'evidence'
                      ? 'Prova'
                      : item.category === 'key'
                      ? 'Chave'
                      : item.category === 'tool'
                      ? 'Recurso'
                      : 'Pessoal'}
                  </span>
                </div>
                <p className="text-xs text-[#c7b8c0] leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      )}
    </ModalFrame>
  );
}

export function HistoryModal({
  history,
  onClose,
}: {
  history: DialogueLogEntry[];
  onClose: () => void;
}) {
  return (
    <ModalFrame title="Histórico de diálogos" onClose={onClose} maxWidth="max-w-2xl">
      {history.length === 0 ? (
        <p className="text-sm text-[#a99aa2] text-center py-8">Nenhum diálogo registrado ainda.</p>
      ) : (
        <div className="space-y-4">
          {history
            .slice()
            .reverse()
            .map((entry) => (
              <div key={entry.id} className="pb-3 border-b border-white/8 space-y-1">
                <div className="flex items-center justify-between text-xs text-[#a99aa2]">
                  <span className={entry.isChoice ? 'text-[#e8a6b9] font-medium' : 'font-medium text-[#d8cbd1]'}>
                    {entry.isChoice ? 'Sua escolha' : entry.speaker || 'Narração'}
                  </span>
                  <span>
                    Cap. {entry.chapter} · {entry.locationName} · {entry.timestamp}
                  </span>
                </div>
                <p className="text-sm text-[#ece5e9] leading-relaxed">{entry.text}</p>
              </div>
            ))}
        </div>
      )}
    </ModalFrame>
  );
}

export function SettingsModal({
  settings,
  onChange,
  onClose,
}: {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}) {
  return (
    <ModalFrame title="Configurações" onClose={onClose}>
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[#d4c8ce]">Volume geral</span>
            <span className="tabular-nums text-white">{Math.round(settings.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.masterVolume}
            onChange={(e) => onChange({ ...settings, masterVolume: Number(e.target.value) })}
            className="w-full accent-[#b81d38] cursor-pointer"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[#d4c8ce]">Música ambiente e suspense</span>
            <span className="tabular-nums text-white">{Math.round(settings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.musicVolume}
            onChange={(e) => onChange({ ...settings, musicVolume: Number(e.target.value) })}
            className="w-full accent-[#b81d38] cursor-pointer"
          />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[#d4c8ce]">Efeitos sonoros</span>
            <span className="tabular-nums text-white">{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) => onChange({ ...settings, sfxVolume: Number(e.target.value) })}
            className="w-full accent-[#b81d38] cursor-pointer"
          />
        </div>

        <div className="space-y-2 pt-2 border-t border-white/10">
          <span className="block text-xs text-[#d4c8ce]">Velocidade do texto</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'slow', label: 'Lenta' },
                { id: 'normal', label: 'Normal' },
                { id: 'fast', label: 'Rápida' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...settings, textSpeed: opt.id })}
                className={`py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  settings.textSpeed === opt.id
                    ? 'bg-[#b81d38] border-[#d98ca0] text-white'
                    : 'bg-[#181420] border-white/10 text-[#c7b8c0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[#d4c8ce]">Sensibilidade da câmera</span>
            <span className="tabular-nums text-white">{settings.mouseSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={settings.mouseSensitivity}
            onChange={(e) => onChange({ ...settings, mouseSensitivity: Number(e.target.value) })}
            className="w-full accent-[#b81d38] cursor-pointer"
          />
        </div>

        <label className="flex items-center justify-between text-sm text-[#e5dce0] cursor-pointer pt-2 border-t border-white/10">
          <span>Inverter eixo vertical da câmera</span>
          <input
            type="checkbox"
            checked={settings.invertY}
            onChange={(e) => onChange({ ...settings, invertY: e.target.checked })}
            className="accent-[#b81d38] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between text-sm text-[#e5dce0] cursor-pointer">
          <span>Mostrar dicas de controles</span>
          <input
            type="checkbox"
            checked={settings.showControlsHint}
            onChange={(e) => onChange({ ...settings, showControlsHint: e.target.checked })}
            className="accent-[#b81d38] w-4 h-4"
          />
        </label>
        <ExtraSettings settings={settings} onChange={onChange} />
      </div>
    </ModalFrame>
  );
}

export function SaveLoadModal({
  slots,
  onSave,
  onLoad,
  onDelete,
  onClose,
}: {
  slots: SaveSlot[];
  onSave: (slotId: number) => void;
  onLoad: (slot: SaveSlot) => void;
  onDelete: (slotId: number) => void;
  onClose: () => void;
}) {
  return (
    <ModalFrame title="Salvar e carregar" onClose={onClose}>
      <div className="space-y-3">
        {[1, 2, 3].map((slotId) => {
          const existing = slots.find((s) => s.slotId === slotId);
          return (
            <div
              key={slotId}
              className="p-4 bg-[#181420] border border-white/10 rounded-xl flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">
                  Espaço {slotId}
                </div>
                {existing ? (
                  <div className="text-xs text-[#bfb2b9] truncate">
                    Cap. {existing.chapter} · {LOCATIONS[existing.location].name} · {existing.savedAt}
                  </div>
                ) : (
                  <div className="text-xs text-[#8e8088]">Vazio</div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSave(slotId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#b81d38] hover:bg-[#cf2442] text-white rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar</span>
                </button>
                {existing && (
                  <>
                    <button
                      type="button"
                      onClick={() => onLoad(existing)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#272133] hover:bg-[#342c44] text-white rounded-lg cursor-pointer"
                    >
                      Carregar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(slotId)}
                      aria-label="Apagar salvamento"
                      className="p-1.5 text-[#a99aa2] hover:text-[#e87a8c] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {slots.find((s) => s.slotId === 0) && (
          <div className="pt-3 border-t border-white/10">
            {(() => {
              const auto = slots.find((s) => s.slotId === 0)!;
              return (
                <div className="p-4 bg-[#14111a] border border-white/10 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-[#d98ca0]">Salvamento automático</div>
                    <div className="text-xs text-[#a99aa2]">
                      Cap. {auto.chapter} · {LOCATIONS[auto.location].name} · {auto.savedAt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoad(auto)}
                    className="px-3 py-1.5 text-xs font-medium bg-[#272133] hover:bg-[#342c44] text-white rounded-lg cursor-pointer"
                  >
                    Carregar
                  </button>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </ModalFrame>
  );
}

export function MapModal({
  currentLocation,
  chapter,
  onTravel,
  onClose,
}: {
  currentLocation: LocationId;
  chapter: number;
  onTravel: (loc: LocationId) => void;
  onClose: () => void;
}) {
  return (
    <ModalFrame title="Mapa de Sakura-no-Machi" onClose={onClose}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ALL_LOCATIONS.map((locId) => {
          const loc = LOCATIONS[locId];
          const locked = locId === 'yandere_home' && chapter < 5;
          const isHere = currentLocation === locId;
          return (
            <button
              key={locId}
              type="button"
              disabled={locked || isHere}
              onClick={() => onTravel(locId)}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                isHere
                  ? 'bg-[#211520] border-[#d98ca0]'
                  : locked
                  ? 'bg-[#141118] border-white/5 opacity-55 cursor-not-allowed'
                  : 'bg-[#181420] border-white/10 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">{loc.name}</span>
                {locked ? (
                  <Lock className="w-3.5 h-3.5 text-[#a99aa2]" />
                ) : isHere ? (
                  <MapPin className="w-3.5 h-3.5 text-[#d98ca0]" />
                ) : null}
              </div>
              <div className="text-xs text-[#a99aa2] mt-0.5">
                {locked ? 'Trancado até o Capítulo 5' : isHere ? 'Local atual' : loc.subtitle}
              </div>
            </button>
          );
        })}
      </div>
    </ModalFrame>
  );
}

export function EndingsGalleryModal({
  unlockedEndings,
  onClose,
}: {
  unlockedEndings: EndingId[];
  onClose: () => void;
}) {
  return (
    <ModalFrame
      title={`Finais desbloqueados (${unlockedEndings.length}/${ENDINGS_ORDER.length})`}
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ENDINGS_ORDER.map((id) => {
          const def = ENDINGS[id];
          const unlocked = unlockedEndings.includes(id);
          return (
            <div
              key={id}
              className="bg-[#17131f] border border-white/10 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="relative h-28 bg-[#0c0a10] overflow-hidden">
                {unlocked ? (
                  <img
                    src={def.image}
                    alt={def.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#5c5059]">
                    <Lock className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div className="p-4 space-y-1.5 flex-1">
                <div className="text-xs text-[#d98ca0]">
                  Final {def.number}
                  {unlocked && ` · ${def.isVictory ? 'Vitória' : 'Derrota'}`}
                </div>
                <div className="font-display text-lg font-semibold text-white">
                  {unlocked ? def.title : 'Final bloqueado'}
                </div>
                <p className="text-xs text-[#a99aa2] leading-relaxed">
                  {def.conditionHint}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

export function JournalModal({
  state,
  unlockedEndings,
  onClose,
}: {
  state: GameState;
  unlockedEndings: EndingId[];
  onClose: () => void;
}) {
  const progress = getChapterProgress(state);
  const [openTapeId, setOpenTapeId] = useState<string | null>(null);
  const trustedCount = (Object.values(state.npcTrust) as number[]).filter((v) => v >= 60).length;
  const foundTapes = CASSETTE_TAPES.filter((t) => state.flags.includes(`found_${t.id}`));
  const evidenceCount = state.inventory.filter((id) =>
    ['notebook_page', 'old_photo', 'library_record', 'usb_drive', 'tracker_bug'].includes(id)
  ).length;

  const achievements = [
    {
      id: 'first_clue',
      title: 'Primeira Pista',
      desc: 'Registrou sua primeira pista no caderno.',
      done: state.clues.length >= 1,
    },
    {
      id: 'tracker',
      title: 'Rastreador Encontrado',
      desc: 'Descobriu o GPS escondido na sua mochila.',
      done: state.flags.includes('found_tracker'),
    },
    {
      id: 'aoba',
      title: 'Segredo do Colégio Aoba',
      desc: 'Leu o arquivo antigo da biblioteca.',
      done: state.flags.includes('found_library_record'),
    },
    {
      id: 'ticket',
      title: 'Bilhete das 05:12',
      desc: 'Comprou a passagem secreta no Konbini.',
      done: state.flags.includes('has_train_ticket'),
    },
    {
      id: 'allies',
      title: 'Rede de Aliados',
      desc: 'Conquistou confiança alta com 2 ou mais pessoas.',
      done: trustedCount >= 2,
    },
    {
      id: 'explorer',
      title: 'Andarilho de Sakura-no-Machi',
      desc: 'Visitou pelo menos 7 locais diferentes.',
      done: state.visitedLocations.length >= 7,
    },
    {
      id: 'survivor',
      title: 'Sobrevivente',
      desc: 'Desbloqueou o Final da Liberdade.',
      done: unlockedEndings.includes('liberdade'),
    },
    {
      id: 'collector',
      title: 'Colecionador de Finais',
      desc: 'Desbloqueou 3 ou mais finais diferentes.',
      done: unlockedEndings.length >= 3,
    },
    {
      id: 'truth_dare',
      title: 'Jogo Perigoso',
      desc: 'Jogou Verdade ou Consequência com ela.',
      done: state.flags.includes('played_truth_dare'),
    },
    {
      id: 'cursed_gift',
      title: 'Presente Maldito',
      desc: 'Entregou um presente ou devolveu um objeto pessoal a ela.',
      done: state.flags.includes('gave_yandere_gift'),
    },
    {
      id: 'tapes_3',
      title: 'Ouvinte das Sombras',
      desc: 'Encontrou 3 ou mais fitas cassete escondidas.',
      done: foundTapes.length >= 3,
    },
    {
      id: 'blackout_survivor',
      title: 'Sobrevivente do Apagão',
      desc: 'Resistiu a uma queda de energia sem ser capturado.',
      done: state.flags.includes('survived_blackout'),
    },
  ];

  const doneAch = achievements.filter((a) => a.done).length;

  return (
    <ModalFrame title="Diário e Conquistas" onClose={onClose} maxWidth="max-w-3xl">
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-[#181420] border border-white/10 rounded-xl text-center">
            <div className="text-xl font-semibold text-white tabular-nums">
              {state.clues.length}
            </div>
            <div className="text-[11px] text-[#a99aa2]">Pistas reunidas</div>
          </div>
          <div className="p-3 bg-[#181420] border border-white/10 rounded-xl text-center">
            <div className="text-xl font-semibold text-white tabular-nums">
              {evidenceCount}/5
            </div>
            <div className="text-[11px] text-[#a99aa2]">Provas concretas</div>
          </div>
          <div className="p-3 bg-[#181420] border border-white/10 rounded-xl text-center">
            <div className="text-xl font-semibold text-white tabular-nums">
              {state.visitedLocations.length}/{ALL_LOCATIONS.length}
            </div>
            <div className="text-[11px] text-[#a99aa2]">Locais visitados</div>
          </div>
        </div>

        <section className="space-y-2.5">
          <h3 className="text-xs uppercase tracking-wider text-[#d98ca0]">
            Objetivos do Capítulo {state.chapter} ({progress.doneCount}/{progress.totalCount})
          </h3>
          <div className="space-y-2">
            {progress.goals.map((g) => {
              const ok = progress.completedIds.includes(g.id);
              return (
                <div
                  key={g.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border ${
                    ok
                      ? 'bg-[#1c1622] border-[#d98ca0]/35'
                      : 'bg-[#16131c] border-white/8'
                  }`}
                >
                  {ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#e09ab0] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#70636c] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm ${
                        ok ? 'line-through text-[#b5a6ae]' : 'text-white font-medium'
                      }`}
                    >
                      {g.label}
                    </div>
                    {g.hint && (
                      <div className="text-xs text-[#9c8d96] mt-0.5">{g.hint}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs uppercase tracking-wider text-[#d98ca0]">
            Linha do Tempo
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHAPTERS.map((ch) => {
              const reached = state.chapter >= ch.number;
              const current = state.chapter === ch.number;
              return (
                <div
                  key={ch.number}
                  className={`p-3 rounded-xl border ${
                    current
                      ? 'bg-[#241622] border-[#d98ca0]/50'
                      : reached
                      ? 'bg-[#17131f] border-white/12'
                      : 'bg-[#120f17] border-white/5 opacity-50'
                  }`}
                >
                  <div className="text-[11px] text-[#d98ca0]">
                    Cap. {ch.number} {current ? '· Atual' : reached ? '· Concluído' : '· Bloqueado'}
                  </div>
                  <div className="text-sm font-medium text-white mt-0.5">{ch.title}</div>
                  {reached && (
                    <p className="text-xs text-[#a99aa2] mt-1 leading-relaxed">{ch.summary}</p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-wider text-[#d98ca0] flex items-center gap-1.5">
              <Disc3 className="w-3.5 h-3.5" />
              <span>Fitas Cassete Encontradas</span>
            </h3>
            <span className="text-xs text-[#bfb2b9] tabular-nums">
              {foundTapes.length}/{CASSETTE_TAPES.length}
            </span>
          </div>
          <div className="space-y-2">
            {CASSETTE_TAPES.map((tape) => {
              const unlocked = state.flags.includes(`found_${tape.id}`);
              const expanded = openTapeId === tape.id;
              return (
                <div
                  key={tape.id}
                  className={`rounded-xl border transition-colors ${
                    unlocked ? 'bg-[#1a121f] border-[#ff5d84]/30' : 'bg-[#131018] border-white/6 opacity-60'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setOpenTapeId(expanded ? null : tape.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left ${
                      unlocked ? 'cursor-pointer hover:bg-white/5' : 'cursor-default'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] text-[#e089a0]">
                        {tape.code} · {unlocked ? tape.recordedAt : `Escondida em ${LOCATIONS[tape.location].name}`}
                      </div>
                      <div className="text-sm font-medium text-white">
                        {unlocked ? tape.title : 'Gravação não descoberta'}
                      </div>
                    </div>
                    {unlocked && (
                      <span className="text-[11px] text-[#ff9eb5]">{expanded ? 'Ocultar' : 'Ler fita'}</span>
                    )}
                  </button>
                  {unlocked && expanded && (
                    <div className="px-3.5 pb-3.5 pt-1 border-t border-white/8 space-y-1.5 text-xs text-[#e6dbe0]">
                      {tape.transcript(state.protagonist.firstName, state.yandere.firstName).map((ln, idx) => (
                        <p key={idx} className="leading-relaxed">
                          <strong className="text-[#ff8aa6]">{ln.speaker}: </strong>
                          {ln.line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs uppercase tracking-wider text-[#d98ca0]">
              Conquistas da Investigação
            </h3>
            <span className="text-xs text-[#bfb2b9] tabular-nums">
              {doneAch}/{achievements.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                  a.done
                    ? 'bg-[#211520] border-[#e0a2b4]/40'
                    : 'bg-[#14111a] border-white/8 opacity-65'
                }`}
              >
                <Award
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    a.done ? 'text-[#f0c09a]' : 'text-[#665963]'
                  }`}
                />
                <div>
                  <div className="text-xs font-semibold text-white">{a.title}</div>
                  <div className="text-[11px] text-[#a99aa2] mt-0.5">{a.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ModalFrame>
  );
}

export function EndingHintsModal({
  state,
  targetEnding,
  unlockedEndings,
  onSelectTarget,
  onClose,
}: {
  state: GameState;
  targetEnding: EndingId;
  unlockedEndings: EndingId[];
  onSelectTarget: (id: EndingId) => void;
  onClose: () => void;
}) {
  const guide = buildEndingGuideData(state);
  const selected = guide.find((g) => g.id === targetEnding) ?? guide[0];
  const def = ENDINGS[selected.id];

  return (
    <ModalFrame title="Dicas para o Final Desejado" onClose={onClose} maxWidth="max-w-4xl">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
        <div className="md:col-span-2 space-y-2 max-h-[60vh] overflow-y-auto game-scroll pr-1">
          {guide.map((item) => {
            const ed = ENDINGS[item.id];
            const active = item.id === targetEnding;
            const unlocked = unlockedEndings.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTarget(item.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#261422] border-[#e69eb3]'
                    : 'bg-[#17131f] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white truncate">
                    {ed.number}. {ed.title}
                  </span>
                  <span className="tabular-nums text-[#e8a6b9] shrink-0">
                    {item.percent}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#a99aa2] mt-1">
                  <span>{ed.isVictory ? 'Vitória' : 'Final da Yandere'}</span>
                  {unlocked && <span className="text-[#f0c09a]">Desbloqueado</span>}
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${item.percent}%`,
                      background: ed.isVictory ? '#d9b58c' : '#d93b5a',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="md:col-span-3 bg-[#17131f] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="text-xs text-[#e8a6b9]">
                Final {def.number} · {def.subtitle}
              </div>
              <h3 className="font-display text-2xl font-semibold text-white">
                {def.title}
              </h3>
              <p className="text-xs text-[#d4c8ce] leading-relaxed pt-1">
                {selected.strategyTip}
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between text-xs text-[#e0a2b4]">
                <span>Progresso atual nesta partida</span>
                <span className="tabular-nums text-white font-semibold">{selected.percent}%</span>
              </div>
              <div className="space-y-2">
                {selected.checks.map((ck, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs ${
                      ck.ok
                        ? 'bg-[#1f1622] border-[#e09ab0]/40 text-[#f3e9ed]'
                        : 'bg-[#120f17] border-white/8 text-[#bfb2b9]'
                    }`}
                  >
                    {ck.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#e8a6b9] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#6d606a] shrink-0" />
                    )}
                    <span>{ck.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 bg-[#211520] border border-[#e0a2b4]/30 rounded-xl text-xs text-[#f2e8ec]">
            <span className="text-[#e8a6b9] font-semibold">Escolha final necessária: </span>
            {selected.finalChoiceLabel}
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}


