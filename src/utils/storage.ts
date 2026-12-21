import type { EndingId, GameSettings, GameState, SaveSlot } from '../types/game';

const SAVES_KEY = 'minha_unica_pessoa_saves_v1';
const ENDINGS_KEY = 'minha_unica_pessoa_endings_v1';
const SETTINGS_KEY = 'minha_unica_pessoa_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.72,
  musicVolume: 0.5,
  sfxVolume: 0.75,
  textSpeed: 'normal',
  mouseSensitivity: 1.0,
  invertY: false,
  showControlsHint: true,
  graphicsQuality: 'high',
  brightness: 1,
  fovOffset: 0,
  showFps: false,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadUnlockedEndings(): EndingId[] {
  try {
    const raw = localStorage.getItem(ENDINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function unlockEnding(endingId: EndingId): EndingId[] {
  const current = loadUnlockedEndings();
  if (!current.includes(endingId)) {
    const updated = [...current, endingId];
    try {
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }
  return current;
}

export function loadSaveSlots(): SaveSlot[] {
  try {
    const raw = localStorage.getItem(SAVES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSaveSlot(slotId: number, label: string, state: GameState): SaveSlot[] {
  const slots = loadSaveSlots().filter((s) => s.slotId !== slotId);
  const newSlot: SaveSlot = {
    slotId,
    label,
    savedAt: new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
    chapter: state.chapter,
    location: state.location,
    protagonistName: `${state.protagonist.firstName} ${state.protagonist.lastName}`,
    yandereName: `${state.yandere.firstName} ${state.yandere.lastName}`,
    state,
  };
  const updated = [...slots, newSlot].sort((a, b) => a.slotId - b.slotId);
  try {
    localStorage.setItem(SAVES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function deleteSaveSlot(slotId: number): SaveSlot[] {
  const updated = loadSaveSlots().filter((s) => s.slotId !== slotId);
  try {
    localStorage.setItem(SAVES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function getLatestSave(): SaveSlot | null {
  const slots = loadSaveSlots();
  if (slots.length === 0) return null;
  return slots.sort((a, b) => (b.slotId === 0 ? 1 : -1) - (a.slotId === 0 ? 1 : -1))[0] ?? slots[0];
}
