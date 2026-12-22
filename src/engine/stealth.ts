/** Furtividade: visão, audição, perda de rastro e busca. */
export type AlertState = 'calm' | 'suspicious' | 'chasing' | 'searching';

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }

export interface StealthMemory {
  state: AlertState;
  suspicion: number; // 0-100
  lastSeen: { x: number; z: number } | null;
  lostTimer: number;
  searchTimer: number;
  sawHide: boolean; // ela viu o jogador entrar no esconderijo
}

export const createStealthMemory = (): StealthMemory => ({
  state: 'calm', suspicion: 0, lastSeen: null, lostTimer: 0, searchTimer: 0, sawHide: false,
});

/** Falso quando algum obstáculo corta o segmento entre os dois pontos. */
export function hasLineOfSight(ax: number, az: number, bx: number, bz: number, boxes: Box[]): boolean {
  return !boxes.some((box) => {
    let t0 = 0;
    let t1 = 1;
    for (const [start, delta, min, max] of [
      [ax, bx - ax, box.minX, box.maxX],
      [az, bz - az, box.minZ, box.maxZ],
    ]) {
      if (Math.abs(delta) < 1e-6) {
        if (start < min || start > max) return false;
        continue;
      }
      const a = (min - start) / delta;
      const b = (max - start) / delta;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
      if (t0 > t1) return false;
    }
    return true;
  });
}

export interface StealthInput {
  dt: number;
  player: { x: number; z: number };
  her: { x: number; z: number; facing: number };
  boxes: Box[];
  eligible: boolean; // pode iniciar perseguição neste capítulo
  hiding: boolean;
  crouching: boolean;
  sprinting: boolean;
  moving: boolean;
  flashlight: boolean;
  chapter: number;
  jealousy: number;
  distrust: number;
  control?: number;
  abandonmentFear?: number;
  muted: boolean;
  blackout: boolean;
}

export function updateStealth(m: StealthMemory, i: StealthInput): boolean {
  const dx = i.player.x - i.her.x;
  const dz = i.player.z - i.her.z;
  const dist = Math.hypot(dx, dz);
  const mute = i.muted ? 0.8 : 1;
  // Ciúme amplia a visão; desconfiança aguça a audição.
  const viewRange = (9 + (i.chapter >= 5 ? 3 : 0) + i.jealousy * 0.03) * mute * (i.blackout ? 0.7 : 1);
  const hearRange = (6 + i.distrust * 0.05) * mute;
  const clear = hasLineOfSight(i.her.x, i.her.z, i.player.x, i.player.z, i.boxes);
  const angle = Math.atan2(dx, dz) - i.her.facing;
  const inCone = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle))) < 1.22;
  const litUp = i.flashlight && dist < viewRange * 1.4;
  const sees = clear && (dist < 2 || (inCone && (dist < viewRange || litUp)));

  if (i.hiding) {
    // Esconder-se na frente dela não funciona.
    if (m.state === 'chasing' && clear && dist < 6 && m.lostTimer === 0) m.sawHide = true;
  } else {
    m.sawHide = false;
  }
  const visible = sees && (!i.hiding || m.sawHide);

  let gain = 0;
  if (visible) gain += (30 + 70 * Math.max(0, 1 - dist / viewRange)) * (i.crouching ? 0.4 : 1);
  if (!i.hiding && i.sprinting && i.moving && dist < hearRange * 1.5) gain += 45;
  else if (!i.hiding && i.moving && !i.crouching && dist < hearRange * 0.5) gain += 18;

  m.suspicion = Math.max(0, Math.min(100, m.suspicion + (gain > 0 ? gain : -18) * i.dt));

  if (m.state === 'chasing') {
    if (visible) {
      m.lastSeen = { ...i.player };
      m.lostTimer = 0;
    } else {
      m.lostTimer += i.dt;
      const patience = Math.max(2.2, 3.0 - (i.abandonmentFear ?? 0) * 0.008);
      if (m.lostTimer > patience) {
        m.state = 'searching';
        m.searchTimer = 6 + (i.control ?? 0) * 0.045;
      }
    }
  } else if (m.suspicion >= 100 && i.eligible) {
    m.state = 'chasing';
    m.lastSeen = { ...i.player };
    m.lostTimer = 0;
  } else if (m.state === 'searching') {
    m.searchTimer -= i.dt;
    if (m.searchTimer <= 0) {
      m.state = 'calm';
      m.lastSeen = null;
      m.suspicion = Math.min(m.suspicion, 30);
    }
  } else {
    if (gain > 0) m.lastSeen = { ...i.player };
    m.state = m.suspicion >= 40 ? 'suspicious' : 'calm';
  }
  return visible;
}

export interface LungeMemory { phase: 'ready' | 'windup' | 'dash' | 'rest'; timer: number }

export const createLunge = (): LungeMemory => ({ phase: 'ready', timer: 0 });

/** Investida: ela para por um instante (aviso) e dispara. Devolve o multiplicador de velocidade. */
export function updateLunge(l: LungeMemory, chasing: boolean, dist: number, obsession: number, dt: number): number {
  if (!chasing) {
    l.phase = 'ready';
    l.timer = 0;
    return 1;
  }
  l.timer -= dt;
  if (l.phase === 'ready' && obsession >= 45 && dist > 3 && dist < 8) {
    l.phase = 'windup';
    l.timer = 0.8;
  } else if (l.phase === 'windup' && l.timer <= 0) {
    l.phase = 'dash';
    l.timer = 0.9;
  } else if (l.phase === 'dash' && l.timer <= 0) {
    l.phase = 'rest';
    l.timer = 7;
  } else if (l.phase === 'rest' && l.timer <= 0) {
    l.phase = 'ready';
  }
  return l.phase === 'windup' ? 0.15 : l.phase === 'dash' ? 2.4 : 1;
}
