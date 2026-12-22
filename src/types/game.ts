export type RelationshipId =
  | 'childhood'
  | 'classmates'
  | 'admirer'
  | 'exes'
  | 'stranger';

export type LocationId =
  | 'street'
  | 'player_home'
  | 'konbini'
  | 'park'
  | 'school_gate'
  | 'classroom'
  | 'library'
  | 'rooftop'
  | 'yandere_home'
  | 'station';

export type TimePeriod =
  | 'morning'
  | 'class'
  | 'lunch'
  | 'afternoon'
  | 'dusk'
  | 'night';

export type CameraMode = 'first_person' | 'third_person';

export type HairStyleId =
  | 'short'
  | 'spiky'
  | 'messy'
  | 'bob'
  | 'long'
  | 'ponytail'
  | 'twintails'
  | 'wavy';

export type OutfitId =
  | 'uniform'
  | 'cardigan'
  | 'hoodie'
  | 'jacket'
  | 'coat';

export type AccessoryId =
  | 'none'
  | 'glasses'
  | 'ribbon'
  | 'scarf'
  | 'headphones'
  | 'hairpin'
  | 'necklace'
  | 'bandage';

export type VoiceProfileId =
  | 'soft'
  | 'warm'
  | 'bright'
  | 'calm'
  | 'deep'
  | 'whisper';

export type YandereExpression =
  | 'cute'
  | 'happy'
  | 'shy'
  | 'curious'
  | 'cold'
  | 'jealous'
  | 'obsessed'
  | 'hollow';

export interface CharacterConfig {
  firstName: string;
  lastName: string;
  hairColor: string;
  hairStyle: HairStyleId;
  eyeColor: string;
  skinTone: string;
  heightCm: number;
  outfit: OutfitId;
  outfitColor: string;
  accessory: AccessoryId;
  personality: string;
  voice: VoiceProfileId;
}

/**
 * Hidden Yandere meters — NEVER displayed directly in the UI.
 */
export interface HiddenStats {
  obsession: number; // 0-100
  jealousy: number;  // 0-100
  distrust: number;  // 0-100
  affectionIllusion: number; // How convinced she is that he loves her back
  isolationScore: number;    // How isolated from NPCs the player is
  escapeReadiness: number;   // Hidden preparation progress
}

export type NpcId = 'kenji' | 'mei' | 'takahashi' | 'keiko' | 'sato';

export interface NpcProfile {
  id: NpcId;
  name: string;
  role: string;
  hairColor: string;
  eyeColor: string;
  skinTone: string;
  outfitColor: string;
  hairStyle: HairStyleId;
  accessory: AccessoryId;
  schedule: Record<TimePeriod, LocationId>;
  posInLocation: Partial<Record<LocationId, [number, number, number]>>;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  category: 'evidence' | 'key' | 'tool' | 'personal';
  foundAt?: LocationId;
}

export interface ClueNote {
  id: string;
  title: string;
  summary: string;
  chapter: number;
  location: LocationId;
  timestamp: string;
}

export interface DialogueLogEntry {
  id: string;
  speaker: string;
  text: string;
  chapter: number;
  locationName: string;
  timestamp: string;
  isChoice?: boolean;
}

export interface PhoneMessage {
  id: string;
  senderId: 'yandere' | NpcId | 'system';
  senderName: string;
  text: string;
  timestamp: string;
  read: boolean;
  threadId: string;
  replyOptions?: {
    id: string;
    label: string;
    playerReply: string;
    followUp?: string;
    followUpExpression?: YandereExpression;
    effects?: StatEffects;
  }[];
  replied?: boolean;
}

export interface PhoneCall {
  id: string;
  callerId: 'yandere' | NpcId;
  callerName: string;
  title: string;
  transcript: {
    speaker: string;
    line: string;
  }[];
  answered: boolean;
  missed?: boolean;
  effectsOnAnswer?: StatEffects;
  effectsOnIgnore?: StatEffects;
}

export interface StatEffects {
  obsession?: number;
  jealousy?: number;
  distrust?: number;
  affectionIllusion?: number;
  isolationScore?: number;
  escapeReadiness?: number;
  npcTrust?: Partial<Record<NpcId, number>>;
  addItem?: string;
  addClue?: string;
  addFlag?: string;
  removeFlag?: string;
  setExpression?: YandereExpression;
}

export interface DialogueChoice {
  id: string;
  label: string;
  nextNodeId?: string;
  effects?: StatEffects;
  requireFlag?: string;
  requireItem?: string;
  advanceChapter?: boolean;
  advanceTime?: boolean;
  moveTo?: LocationId;
  triggerEnding?: EndingId;
  dynamicEndingCheck?: boolean;
}

export interface DialogueNode {
  id: string;
  speaker: 'narrator' | 'protagonist' | 'yandere' | NpcId;
  speakerOverride?: string;
  text: string;
  expression?: YandereExpression;
  choices?: DialogueChoice[];
  nextNodeId?: string;
  effectsOnEnter?: StatEffects;
  advanceChapter?: boolean;
  advanceTime?: boolean;
  moveTo?: LocationId;
  triggerEnding?: EndingId;
  dynamicEndingCheck?: boolean;
  sendMessageId?: string;
  triggerCallId?: string;
}

export interface ActiveDialogue {
  sceneId: string;
  nodes: Record<string, DialogueNode>;
  currentNodeId: string;
  onComplete?: () => void;
}

export type EndingId =
  | 'liberdade'
  | 'obsessao'
  | 'segredo'
  | 'verdadeiro'
  | 'desaparecido'
  | 'meu_mundo'
  | 'nunca_longe'
  | 'ate_a_morte'
  | 'voce_tambem_ama';

export interface EndingDefinition {
  id: EndingId;
  number: number;
  title: string;
  subtitle: string;
  isVictory: boolean;
  image: string;
  obsessiveLevel: 0 | 1 | 2 | 3; // Controls visual intensity of Yandere obsession graphics
  accentColor: string;
  conditionHint: string;
  whispers: (ctx: { protag: string; yandere: string; relLabel: string }) => string[];
  epilogue: (ctx: { protag: string; yandere: string; relLabel: string }) => string[];
}

export interface PhonePhoto {
  id: string;
  title: string;
  caption: string;
  timestamp: string;
  image: string;
  suspicious: boolean;
}

export interface GameSettings {
  masterVolume: number; // 0-1
  musicVolume: number;  // 0-1
  sfxVolume: number;    // 0-1
  textSpeed: 'slow' | 'normal' | 'fast';
  mouseSensitivity: number; // 0.5-2
  invertY: boolean;
  showControlsHint: boolean;
  graphicsQuality: 'low' | 'medium' | 'high';
  brightness: number; // 0.7-1.5
  fovOffset: number; // graus somados ao campo de visão
  showFps: boolean;
}

export interface ChapterGoal {
  id: string;
  label: string;
  hint?: string;
  isComplete: (state: GameState) => boolean;
}

export interface GameState {
  phase: 'title' | 'creator' | 'playing' | 'ending';
  protagonist: CharacterConfig;
  yandere: CharacterConfig;
  relationship: RelationshipId;
  chapter: number; // 1-7
  day: number;
  timePeriod: TimePeriod;
  location: LocationId;
  cameraMode: CameraMode;
  hidden: HiddenStats;
  npcTrust: Record<NpcId, number>; // 0-100
  inventory: string[];
  clues: ClueNote[];
  flags: string[];
  visitedLocations: LocationId[];
  talkedNpcs: NpcId[];
  messages: PhoneMessage[];
  calls: PhoneCall[];
  photos: PhonePhoto[];
  history: DialogueLogEntry[];
  yandereExpression: YandereExpression;
  seenScenes: string[];
  endingId: EndingId | null;
  playerPos: [number, number, number];
  playerYaw: number;
  chapterObjective: string;
  chapterStepsCompleted: string[];
  sanity: number; // 0-100 composure/calma
  coins: number; // distraction coins for stealth luring
  flashCharges: number; // flashlight strobe stuns remaining
  phoneMuted: boolean; // silent mode reduces tracking
  caughtCount: number; // tracks escalating ambush count
  unlockedLocks: string[]; // keypad / lockpick doors unlocked
  achievements: string[]; // dynamic milestones earned
  capturedEvidencePhotos: number; // live 3D photos snapped
  tapesFound?: string[]; // hidden cassette tapes uncovered across Sakura-no-Machi
  obsession2?: import('../data/obsession2').Obsession2State;
}

export interface EndingWorldProp {
  id: string;
  label: string;
  sublabel?: string;
  pos: [number, number, number];
  kind: 'door' | 'window' | 'mirror' | 'altar' | 'photo' | 'phone' | 'train_gate' | 'tape' | 'ribbon';
  reaction: (p: string, y: string) => string;
  yandereReply?: (p: string, y: string) => string;
  danger?: number;
}

export interface SaveSlot {
  slotId: number; // 0 = autosave, 1-3 = manual
  label: string;
  savedAt: string;
  chapter: number;
  location: LocationId;
  protagonistName: string;
  yandereName: string;
  state: GameState;
}
