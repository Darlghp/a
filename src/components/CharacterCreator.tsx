import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Shuffle } from 'lucide-react';
import type { CharacterConfig, RelationshipId } from '../types/game';
import {
  ACCESSORIES,
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFITS,
  OUTFIT_COLORS,
  PROTAGONIST_NAME_SUGGESTIONS,
  PROTAGONIST_PERSONALITIES,
  RELATIONSHIPS,
  SKIN_TONES,
  SURNAME_SUGGESTIONS,
  VOICE_PROFILES,
  YANDERE_NAME_SUGGESTIONS,
  YANDERE_PERSONALITIES,
} from '../data/customization';
import { CharacterPortrait } from './CharacterPortrait';
import { soundEngine } from '../audio/soundEngine';

interface CharacterCreatorProps {
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  relationship: RelationshipId;
  onChangeProtagonist: (c: CharacterConfig) => void;
  onChangeYandere: (c: CharacterConfig) => void;
  onChangeRelationship: (r: RelationshipId) => void;
  onBack: () => void;
  onStartGame: () => void;
}

type CreatorStep = 'yandere' | 'protagonist' | 'relationship';

export function CharacterCreator({
  protagonist,
  yandere,
  relationship,
  onChangeProtagonist,
  onChangeYandere,
  onChangeRelationship,
  onBack,
  onStartGame,
}: CharacterCreatorProps) {
  const [step, setStep] = useState<CreatorStep>('yandere');

  const isYandere = step === 'yandere';
  const activeChar = isYandere ? yandere : protagonist;
  const setActiveChar = isYandere ? onChangeYandere : onChangeProtagonist;
  const nameSuggestions = isYandere ? YANDERE_NAME_SUGGESTIONS : PROTAGONIST_NAME_SUGGESTIONS;
  const personalities = isYandere ? YANDERE_PERSONALITIES : PROTAGONIST_PERSONALITIES;

  const randomizeCurrent = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setActiveChar({
      ...activeChar,
      firstName: pick(nameSuggestions),
      lastName: pick(SURNAME_SUGGESTIONS),
      hairColor: pick(HAIR_COLORS).value,
      hairStyle: pick(HAIR_STYLES).id,
      eyeColor: pick(EYE_COLORS).value,
      skinTone: pick(SKIN_TONES).value,
      outfit: pick(OUTFITS).id,
      outfitColor: pick(OUTFIT_COLORS).value,
      accessory: pick(ACCESSORIES).id,
      personality: pick(personalities),
      voice: pick(VOICE_PROFILES).id,
    });
  };

  return (
    <div className="w-full h-full bg-[#0e0c12] text-[#f2eef2] flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between gap-6 px-6 sm:px-10 py-4 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-[#c9bcc3] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <nav className="flex items-center gap-1 p-1 bg-[#181420] rounded-lg">
          {(
            [
              { id: 'yandere', label: '1. Garota (Yandere)' },
              { id: 'protagonist', label: '2. Protagonista' },
              { id: 'relationship', label: '3. Relacionamento' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStep(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                step === tab.id
                  ? 'bg-[#b81d38] text-white'
                  : 'text-[#bfb2b9] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="text-xs text-[#9c8e96] hidden sm:block whitespace-nowrap shrink-0">
          Criação de personagens
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-y-auto game-scroll">
        {step !== 'relationship' ? (
          <div className="max-w-6xl mx-auto px-6 sm:px-10 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Live Portrait Column */}
            <div className="lg:col-span-4 lg:sticky lg:top-4 flex flex-col items-center gap-4 bg-[#15121c] border border-white/10 rounded-xl p-6">
              <CharacterPortrait
                config={activeChar}
                expression={isYandere ? 'cute' : 'curious'}
                isFemale={isYandere}
                size={240}
                className="w-full max-w-[260px] h-auto"
              />
              <div className="text-center space-y-1">
                <h2 className="font-display text-2xl font-semibold text-white">
                  {activeChar.firstName} {activeChar.lastName}
                </h2>
                <p className="text-xs text-[#c7b8c0]">
                  {isYandere ? 'A perseguidora' : 'Personagem controlado'}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeChar.heightCm} cm</span>
                </p>
              </div>
              <button
                type="button"
                onClick={randomizeCurrent}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#211c2b] hover:bg-[#2c2538] text-[#ece5e9] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Sortear aparência</span>
              </button>
            </div>

            {/* Customization Controls Column */}
            <div className="lg:col-span-8 space-y-6 pb-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#cbbcc4]">Nome</label>
                  <input
                    type="text"
                    value={activeChar.firstName}
                    onChange={(e) => setActiveChar({ ...activeChar, firstName: e.target.value.slice(0, 18) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#16131d] border border-white/12 rounded-lg text-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {nameSuggestions.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setActiveChar({ ...activeChar, firstName: n })}
                        className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                          activeChar.firstName === n
                            ? 'bg-[#b81d38] text-white'
                            : 'bg-[#1c1824] text-[#bfb2b9] hover:text-white'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#cbbcc4]">Sobrenome</label>
                  <input
                    type="text"
                    value={activeChar.lastName}
                    onChange={(e) => setActiveChar({ ...activeChar, lastName: e.target.value.slice(0, 18) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#16131d] border border-white/12 rounded-lg text-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {SURNAME_SUGGESTIONS.slice(0, 6).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setActiveChar({ ...activeChar, lastName: s })}
                        className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                          activeChar.lastName === s
                            ? 'bg-[#b81d38] text-white'
                            : 'bg-[#1c1824] text-[#bfb2b9] hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hair Style & Color */}
              <div className="space-y-3 pt-2 border-t border-white/8">
                <label className="block text-xs font-medium text-[#cbbcc4]">Penteado</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => setActiveChar({ ...activeChar, hairStyle: hs.id })}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap truncate ${
                        activeChar.hairStyle === hs.id
                          ? 'bg-[#b81d38]/20 border-[#d98ca0] text-white'
                          : 'bg-[#15121c] border-white/10 text-[#bfb2b9] hover:text-white'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-[#9c8e96] mr-1">Cor do cabelo:</span>
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.label}
                      onClick={() => setActiveChar({ ...activeChar, hairColor: c.value })}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        activeChar.hairColor === c.value ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </div>

              {/* Eye Color & Skin Tone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-white/8">
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#cbbcc4]">Cor dos olhos</span>
                  <div className="flex flex-wrap gap-2">
                    {EYE_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setActiveChar({ ...activeChar, eyeColor: c.value })}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          activeChar.eyeColor === c.value ? 'border-white scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#cbbcc4]">Tom de pele</span>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setActiveChar({ ...activeChar, skinTone: c.value })}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          activeChar.skinTone === c.value ? 'border-white scale-110' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Height */}
              <div className="space-y-2 pt-2 border-t border-white/8">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#cbbcc4]">Altura</span>
                  <span className="text-[#f2eef2] tabular-nums">{activeChar.heightCm} cm</span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={192}
                  value={activeChar.heightCm}
                  onChange={(e) => setActiveChar({ ...activeChar, heightCm: Number(e.target.value) })}
                  className="w-full accent-[#b81d38] cursor-pointer"
                />
              </div>

              {/* Outfit & Color */}
              <div className="space-y-3 pt-2 border-t border-white/8">
                <span className="block text-xs font-medium text-[#cbbcc4]">Roupas</span>
                <div className="flex flex-wrap gap-2">
                  {OUTFITS.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setActiveChar({ ...activeChar, outfit: o.id })}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        activeChar.outfit === o.id
                          ? 'bg-[#b81d38]/20 border-[#d98ca0] text-white'
                          : 'bg-[#15121c] border-white/10 text-[#bfb2b9] hover:text-white'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-[#9c8e96] mr-1">Cor:</span>
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.label}
                      onClick={() => setActiveChar({ ...activeChar, outfitColor: c.value })}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        activeChar.outfitColor === c.value ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </div>

              {/* Accessory */}
              <div className="space-y-2 pt-2 border-t border-white/8">
                <span className="block text-xs font-medium text-[#cbbcc4]">Acessórios</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setActiveChar({ ...activeChar, accessory: acc.id })}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap truncate ${
                        activeChar.accessory === acc.id
                          ? 'bg-[#b81d38]/20 border-[#d98ca0] text-white'
                          : 'bg-[#15121c] border-white/10 text-[#bfb2b9] hover:text-white'
                      }`}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Personality & Voice */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/8">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#cbbcc4]">Personalidade</label>
                  <select
                    value={activeChar.personality}
                    onChange={(e) => setActiveChar({ ...activeChar, personality: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#16131d] border border-white/12 rounded-lg text-white"
                  >
                    {personalities.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#cbbcc4]">Voz</label>
                  <select
                    value={activeChar.voice}
                    onChange={(e) => {
                      const voice = e.target.value as CharacterConfig['voice'];
                      setActiveChar({ ...activeChar, voice });
                      soundEngine.ensureInit();
                      soundEngine.playVoiceBlip(voice);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#16131d] border border-white/12 rounded-lg text-white"
                  >
                    {VOICE_PROFILES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto px-6 sm:px-10 py-8 space-y-6">
            <div className="space-y-2">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                Como vocês se conheceram?
              </h2>
              <p className="text-sm text-[#c7b8c0] max-w-2xl">
                Essa escolha altera os diálogos iniciais, as primeiras mensagens no celular e o ponto
                de partida da obsessão de {yandere.firstName}.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {RELATIONSHIPS.map((rel, idx) => {
                const selected = relationship === rel.id;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onChangeRelationship(rel.id)}
                    className={`text-left p-5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                      selected
                        ? 'bg-[#21151e] border-[#d98ca0]'
                        : 'bg-[#15121c] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xl font-semibold text-white">
                        {idx + 1}. {rel.title}
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#d98ca0] shrink-0" />}
                    </div>
                    <p className="text-xs text-[#e0b8c5]">{rel.shortDesc}</p>
                    <p className="text-xs text-[#b5a7af] leading-relaxed">{rel.detail}</p>
                  </button>
                );
              })}
            </div>

            {/* Both Characters Summary Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-[#15121c] border border-white/10 rounded-xl">
              <div className="flex items-center gap-4">
                <CharacterPortrait config={protagonist} isFemale={false} size={64} />
                <div>
                  <div className="text-sm font-medium text-white">
                    {protagonist.firstName} {protagonist.lastName}
                  </div>
                  <div className="text-xs text-[#a99aa2]">Você</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-sm font-medium text-white">
                    {yandere.firstName} {yandere.lastName}
                  </div>
                  <div className="text-xs text-[#d98ca0]">Observando você</div>
                </div>
                <CharacterPortrait config={yandere} expression="cute" isFemale={true} size={64} />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Action Footer */}
      <footer className="flex items-center justify-between px-6 sm:px-10 py-4 border-t border-white/10 bg-[#120f18] shrink-0">
        <button
          type="button"
          onClick={() => {
            if (step === 'yandere') onBack();
            else if (step === 'protagonist') setStep('yandere');
            else setStep('protagonist');
          }}
          className="px-4 py-2 text-xs font-medium text-[#d4c8ce] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          Anterior
        </button>

        {step !== 'relationship' ? (
          <button
            type="button"
            onClick={() => setStep(step === 'yandere' ? 'protagonist' : 'relationship')}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#b81d38] hover:bg-[#cf2442] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Continuar</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              soundEngine.ensureInit();
              onStartGame();
            }}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#b81d38] hover:bg-[#cf2442] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Iniciar história</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </footer>
    </div>
  );
}
