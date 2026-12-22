/** Exporta e importa o progresso (saves, finais e configurações) em um arquivo JSON. */
const KEYS = [
  'minha_unica_pessoa_saves_v1',
  'minha_unica_pessoa_endings_v1',
  'minha_unica_pessoa_settings_v1',
];

export function exportBackup(): void {
  const data: Record<string, unknown> = {};
  for (const key of KEYS) {
    const raw = localStorage.getItem(key);
    if (raw) data[key] = JSON.parse(raw);
  }
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && (k.startsWith('mup_afterlife_v1_') || k.startsWith('mup_afterlife_photos_v1_'))) {
      const raw = localStorage.getItem(k);
      if (raw) data[k] = JSON.parse(raw);
    }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'minha-unica-pessoa-backup.json';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Valida o arquivo antes de gravar. Lança erro se não for um backup do jogo. */
export function applyBackup(text: string): void {
  const data = JSON.parse(text) as Record<string, unknown>;
  const [saves, endings, settings] = KEYS.map((key) => data?.[key]);
  const validSaves =
    saves === undefined ||
    (Array.isArray(saves) && saves.every((s) => typeof s?.slotId === 'number' && s?.state?.protagonist && s?.state?.hidden));
  const validEndings = endings === undefined || (Array.isArray(endings) && endings.every((e) => typeof e === 'string'));
  const validSettings = settings === undefined || (typeof settings === 'object' && settings !== null && !Array.isArray(settings));
  const extraKeys = Object.keys(data ?? {}).filter(
    (k) => k.startsWith('mup_afterlife_v1_') || k.startsWith('mup_afterlife_photos_v1_')
  );
  if (!validSaves || !validEndings || !validSettings || ([saves, endings, settings].every((v) => v === undefined) && extraKeys.length === 0)) {
    throw new Error('Arquivo inválido');
  }
  for (const key of KEYS) {
    if (data[key] !== undefined) localStorage.setItem(key, JSON.stringify(data[key]));
  }
  for (const k of extraKeys) {
    localStorage.setItem(k, JSON.stringify(data[k]));
  }
}
