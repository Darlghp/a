import type { StatEffects } from '../types/game';

/** Aviso curto após uma escolha, sem revelar os medidores ocultos. */
export function describeConsequence(e?: StatEffects): string | null {
  if (!e) return null;
  if ((e.jealousy ?? 0) >= 8) return 'Ela não vai esquecer isso. O olhar dela fica mais atento.';
  if ((e.distrust ?? 0) >= 8) return 'Ela desconfiou. Cada passo seu vai ser ouvido.';
  if ((e.obsession ?? 0) >= 8) return 'Algo mudou nela. Ela quer ficar ainda mais perto.';
  if ((e.affectionIllusion ?? 0) >= 8) return 'Ela acredita que você sente o mesmo.';
  if ((e.isolationScore ?? 0) >= 6) return 'Você ficou um pouco mais sozinho.';
  if ((e.escapeReadiness ?? 0) >= 8) return 'Sua saída parece um pouco mais possível.';
  if (Object.values(e.npcTrust ?? {}).some((v) => (v ?? 0) >= 8)) return 'Alguém passou a confiar mais em você.';
  return null;
}
