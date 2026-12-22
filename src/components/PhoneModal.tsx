import { useState } from 'react';
import {
  Camera,
  FileText,
  Flashlight,
  MessageSquare,
  Phone,
  PhoneCall as PhoneCallIcon,
  PhoneOff,
  Users,
  X,
} from 'lucide-react';
import type {
  ClueNote,
  NpcId,
  PhoneCall,
  PhoneMessage,
  PhonePhoto,
  StatEffects,
} from '../types/game';
import { NPC_PROFILES } from '../data/world';
import { soundEngine } from '../audio/soundEngine';

interface PhoneModalProps {
  messages: PhoneMessage[];
  calls: PhoneCall[];
  photos: PhonePhoto[];
  clues: ClueNote[];
  npcTrust: Record<NpcId, number>;
  yandereName: string;
  yandereStatusText: string;
  timeText: string;
  flashlightOn: boolean;
  onToggleFlashlight: () => void;
  onClose: () => void;
  onMarkRead: (messageId: string) => void;
  onReplyMessage: (messageId: string, optionId: string, effects?: StatEffects) => void;
  onAnswerCall: (callId: string) => void;
  onIgnoreCall: (callId: string) => void;
  onPlaceCall?: (target: 'yandere' | 'kenji' | 'sato') => PhoneCall;
  disableReplies?: boolean;
  disableRepliesHint?: string;
  notificationBanner?: string | null;
}

type PhoneTab = 'messages' | 'calls' | 'gallery' | 'contacts' | 'notes';

function trustLabel(val: number): string {
  if (val >= 72) return 'Alta';
  if (val >= 48) return 'Média';
  if (val >= 30) return 'Cautelosa';
  return 'Distante';
}

export function PhoneModal({
  messages,
  calls,
  photos,
  clues,
  npcTrust,
  yandereName,
  yandereStatusText,
  timeText,
  flashlightOn,
  onToggleFlashlight,
  onClose,
  onMarkRead,
  onReplyMessage,
  onAnswerCall,
  onIgnoreCall,
  onPlaceCall,
  disableReplies = false,
  disableRepliesHint,
  notificationBanner,
}: PhoneModalProps) {
  const [tab, setTab] = useState<PhoneTab>('messages');
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<PhonePhoto | null>(null);
  const [typingId, setTypingId] = useState<string | null>(null);

  const unreadCount = messages.filter((m) => !m.read).length;
  const activeCall = calls.find((c) => c.id === selectedCallId);

  const handleReplyWithTyping = (msgId: string, optId: string, effects?: StatEffects) => {
    setTypingId(msgId);
    soundEngine.playNotification();
    window.setTimeout(() => {
      onReplyMessage(msgId, optId, effects);
      setTypingId(null);
    }, 680);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      {/* Realistic Smartphone Frame */}
      <div className="w-full max-w-[390px] h-[min(700px,90vh)] bg-[#0f0c14] border-2 border-white/18 rounded-[30px] flex flex-col overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Status Bar */}
        <div className="flex items-center justify-between px-6 pt-3 pb-2 bg-[#16121e] text-[11px] text-[#cbbcc4]">
          <span className="font-mono tabular-nums">{timeText}</span>
          <div className="w-16 h-1.5 rounded-full bg-white/12" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFlashlight}
              title="Lanterna (F)"
              className={`p-1 rounded-md cursor-pointer ${
                flashlightOn ? 'bg-[#e8a84a] text-[#141016]' : 'text-[#cbbcc4] hover:text-white'
              }`}
            >
              <Flashlight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar celular"
              className="p-1 text-[#bfb2b9] hover:text-white rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* App Header */}
        <div className="px-5 py-2.5 border-b border-white/10 bg-[#16121e] flex items-center justify-between">
          <span className="text-xs font-semibold text-white">
            {tab === 'messages'
              ? 'Mensagens'
              : tab === 'calls'
              ? 'Ligações'
              : tab === 'gallery'
              ? 'Fotos suspeitas'
              : tab === 'contacts'
              ? 'Contatos'
              : 'Notas e pistas'}
          </span>
          <span className="text-[11px] text-[#d98ca0]">
            {flashlightOn ? 'Lanterna ligada' : 'Sakura Mobile'}
          </span>
        </div>

        {/* Screen Content */}
        {notificationBanner && (
          <div className="px-4 py-2 bg-[#3d1226] border-b border-[#ff7ea0]/35 text-[11px] text-[#ffe1eb] text-center">
            {notificationBanner}
          </div>
        )}
        <div className="flex-1 min-h-0 overflow-y-auto game-scroll p-4 space-y-3 bg-[#0e0b13]">
          {tab === 'messages' && (
            <>
              {messages.length === 0 ? (
                <p className="text-xs text-[#9c8e96] text-center py-12">Nenhuma mensagem.</p>
              ) : (
                messages
                  .slice()
                  .reverse()
                  .map((msg) => {
                    const isPlayer = msg.senderId === 'system';
                    return (
                      <div
                        key={msg.id}
                        onClick={() => !msg.read && onMarkRead(msg.id)}
                        className={`p-3.5 rounded-2xl border space-y-2 ${
                          isPlayer
                            ? 'bg-[#2a1d28] border-[#d98ca0]/30 ml-8'
                            : !msg.read
                            ? 'bg-[#24131e] border-[#d98ca0]/50 mr-2'
                            : 'bg-[#17131f] border-white/10 mr-2'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[#f5eff2]">{msg.senderName}</span>
                          <span className="text-[#9e8f97] tabular-nums">{msg.timestamp}</span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#e2d8dd] leading-relaxed">
                          {msg.text}
                        </p>

                        {typingId === msg.id && (
                          <div className="text-[11px] italic text-[#e094ab]">digitando...</div>
                        )}

                        {msg.replyOptions && !msg.replied && typingId !== msg.id && (
                          disableReplies ? (
                            <div className="pt-2 border-t border-white/10 text-[10px] italic text-[#f2a8bc]">
                              {disableRepliesHint ?? 'Respostas desativadas neste modo.'}
                            </div>
                          ) : (
                            <div className="pt-2 space-y-1.5 border-t border-white/10">
                              {msg.replyOptions.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleReplyWithTyping(msg.id, opt.id, opt.effects);
                                  }}
                                  className="w-full text-left px-3 py-2 text-[11px] bg-[#2a1f32] hover:bg-[#b81d38] text-[#f2eef2] rounded-xl transition-colors cursor-pointer"
                                >
                                  {opt.label}: “{opt.playerReply}”
                                </button>
                              ))}
                            </div>
                          )
                        )}
                      </div>
                    );
                  })
              )}
            </>
          )}

          {tab === 'calls' && (
            <>
              {activeCall ? (
                <div className="space-y-4 p-2">
                  <div className="text-center space-y-2 pb-4 border-b border-white/10">
                    <div className="font-display text-2xl text-white">{activeCall.callerName}</div>
                    <div className="text-xs text-[#e09ab0]">{activeCall.title}</div>
                    {/* Animated audio waveform bars */}
                    <div className="flex items-center justify-center gap-1 h-6 pt-1">
                      {[0, 0.12, 0.24, 0.36, 0.18, 0.3, 0.08].map((delay, i) => (
                        <span
                          key={i}
                          className="w-1 h-5 bg-[#d98ca0] rounded-full animate-wave-bar"
                          style={{ animationDelay: `${delay}s` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    {activeCall.transcript.map((entry, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <div className="text-[11px] font-medium text-[#d98ca0]">{entry.speaker}</div>
                        <p className="text-xs sm:text-sm text-[#f0e9ed] leading-relaxed">{entry.line}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCallId(null)}
                    className="w-full py-2.5 text-xs font-medium bg-[#211c2b] hover:bg-[#2c2538] text-white rounded-xl cursor-pointer"
                  >
                    Encerrar transcrição
                  </button>
                </div>
              ) : (
                <>
                  {onPlaceCall && (
                    <div className="p-3 bg-[#1a1322] border border-[#d98ca0]/25 rounded-2xl space-y-2">
                      <div className="text-[10px] uppercase tracking-wider text-[#e09ab0]">
                        Fazer ligação agora
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playRingtone();
                            const created = onPlaceCall('yandere');
                            setSelectedCallId(created.id);
                          }}
                          className="py-2 px-1.5 text-[10px] font-medium bg-[#4f1428] hover:bg-[#751d3a] text-[#ffe1e9] rounded-xl truncate cursor-pointer"
                        >
                          {yandereName.split(' ')[0]}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playRingtone();
                            const created = onPlaceCall('kenji');
                            setSelectedCallId(created.id);
                          }}
                          className="py-2 px-1.5 text-[10px] font-medium bg-[#1e2c3d] hover:bg-[#2a3f57] text-[#dceeff] rounded-xl truncate cursor-pointer"
                        >
                          Kenji
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playRingtone();
                            const created = onPlaceCall('sato');
                            setSelectedCallId(created.id);
                          }}
                          className="py-2 px-1.5 text-[10px] font-medium bg-[#1f332c] hover:bg-[#2a4a3f] text-[#daf5ec] rounded-xl truncate cursor-pointer"
                        >
                          Of. Sato
                        </button>
                      </div>
                    </div>
                  )}
                  {calls.length === 0 ? (
                    <p className="text-xs text-[#9c8e96] text-center py-8">Nenhuma chamada registrada ainda.</p>
                  ) : (
                    calls.slice().reverse().map((c) => (
                  <div
                    key={c.id}
                    className="p-4 bg-[#17131f] border border-white/10 rounded-2xl space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium text-white">{c.callerName}</div>
                        <div className="text-[11px] text-[#a99aa2]">{c.title}</div>
                      </div>
                      <span className="text-[11px] text-[#d98ca0]">
                        {c.answered ? 'Atendida' : c.missed ? 'Perdida' : 'Chamando'}
                      </span>
                    </div>
                    {!c.answered && !c.missed ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playRingtone();
                            onAnswerCall(c.id);
                            setSelectedCallId(c.id);
                          }}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium bg-[#2a6b4f] hover:bg-[#33805e] text-white rounded-xl cursor-pointer"
                        >
                          <PhoneCallIcon className="w-3.5 h-3.5" />
                          <span>Atender</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onIgnoreCall(c.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium bg-[#5e1e2b] hover:bg-[#782637] text-white rounded-xl cursor-pointer"
                        >
                          <PhoneOff className="w-3.5 h-3.5" />
                          <span>Recusar</span>
                        </button>
                      </div>
                    ) : c.answered ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCallId(c.id)}
                        className="w-full py-2 text-xs bg-[#261f31] hover:bg-[#342a44] text-white rounded-xl cursor-pointer"
                      >
                        Ouvir novamente
                      </button>
                    ) : null}
                  </div>
                    ))
                  )}
                </>
              )}
            </>
          )}

          {tab === 'gallery' && (
            <>
              {selectedPhoto ? (
                <div className="space-y-3">
                  <img
                    src={selectedPhoto.image}
                    alt={selectedPhoto.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover rounded-xl border border-white/12"
                  />
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-white">{selectedPhoto.title}</div>
                    <div className="text-[11px] text-[#d98ca0]">{selectedPhoto.timestamp}</div>
                    <p className="text-xs text-[#d8cbd1] leading-relaxed">{selectedPhoto.caption}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(null)}
                    className="w-full py-2 text-xs bg-[#211c2b] text-white rounded-xl cursor-pointer"
                  >
                    Voltar à galeria
                  </button>
                </div>
              ) : photos.length === 0 ? (
                <p className="text-xs text-[#9c8e96] text-center py-12">Nenhuma foto salva.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {photos.map((ph) => (
                    <button
                      key={ph.id}
                      type="button"
                      onClick={() => setSelectedPhoto(ph)}
                      className="text-left bg-[#17131f] border border-white/10 hover:border-[#d98ca0]/60 rounded-xl overflow-hidden cursor-pointer"
                    >
                      <img
                        src={ph.image}
                        alt={ph.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-24 object-cover"
                      />
                      <div className="p-2 space-y-0.5">
                        <div className="text-[11px] font-medium text-white truncate">{ph.title}</div>
                        <div className="text-[10px] text-[#d98ca0]">
                          {ph.suspicious ? 'Origem desconhecida' : ph.timestamp}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'contacts' && (
            <div className="space-y-2.5">
              {/* Yandere card — NO secret meters shown, only unsettling status message */}
              <div className="p-3.5 bg-[#1f121b] border border-[#d98ca0]/28 rounded-2xl flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{yandereName}</div>
                  <div className="text-[11px] italic text-[#e3a1b4] truncate">
                    “{yandereStatusText}”
                  </div>
                </div>
                <span className="text-[11px] text-[#d98ca0] shrink-0">Online</span>
              </div>

              {(Object.keys(NPC_PROFILES) as NpcId[]).map((id) => {
                const npc = NPC_PROFILES[id];
                const trust = npcTrust[id];
                return (
                  <div
                    key={id}
                    className="p-3.5 bg-[#17131f] border border-white/10 rounded-2xl flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{npc.name}</div>
                      <div className="text-[11px] text-[#a99aa2]">{npc.role}</div>
                    </div>
                    <div className="text-[11px] text-[#dcd2d8]">
                      Confiança: {trustLabel(trust)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'notes' && (
            <div className="space-y-2.5">
              {clues.length === 0 ? (
                <p className="text-xs text-[#9c8e96] text-center py-12">
                  Explore a escola, o parque e a rua para registrar pistas.
                </p>
              ) : (
                clues.map((clue) => (
                  <div
                    key={clue.id}
                    className="p-3.5 bg-[#17131f] border border-white/10 rounded-2xl space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#a99aa2]">
                      <span>Capítulo {clue.chapter}</span>
                      <span className="tabular-nums">{clue.timestamp}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#e8a6b9]">{clue.title}</div>
                    <p className="text-[11px] text-[#d4c8ce] leading-relaxed">{clue.summary}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Bottom Dock */}
        <div className="grid grid-cols-5 border-t border-white/10 bg-[#16121e] pb-2 pt-1">
          {(
            [
              { id: 'messages', label: 'Msgs', icon: MessageSquare, badge: unreadCount },
              {
                id: 'calls',
                label: 'Calls',
                icon: Phone,
                badge: calls.filter((c) => !c.answered && !c.missed).length,
              },
              {
                id: 'gallery',
                label: 'Fotos',
                icon: Camera,
                badge: photos.filter((p) => p.suspicious).length,
              },
              { id: 'contacts', label: 'Contatos', icon: Users, badge: 0 },
              { id: 'notes', label: 'Pistas', icon: FileText, badge: 0 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-2 flex flex-col items-center gap-1 text-[10px] transition-colors cursor-pointer ${
                  tab === item.id ? 'text-[#e8a6b9]' : 'text-[#9e8f97] hover:text-white'
                }`}
              >
                <span className="relative">
                  <Icon className="w-4 h-4" />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 text-[9px] font-semibold bg-[#b81d38] text-white rounded-full px-1 leading-tight tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
