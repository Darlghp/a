import type { LocationId } from '../types/game';
import { LOCATIONS } from '../data/world';
import { CASSETTE_TAPES } from '../data/deepLore';

interface ProximityRadarProps {
  location: LocationId;
  chapter: number;
  flags: string[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  yanderePos: { x: number; z: number } | null;
  blackoutActive: boolean;
  obsession: number;
}

/**
 * Compact circular proximity radar (no backdrop-blur over WebGL).
 * Shows relative nearby clues (amber), hidden cassette tapes (pink),
 * hiding spots (teal), and a jittering crimson signal when the Yandere
 * is within range.
 */
export function ProximityRadar({
  location,
  chapter,
  flags,
  playerX,
  playerZ,
  playerYaw,
  yanderePos,
  blackoutActive,
  obsession,
}: ProximityRadarProps) {
  const loc = LOCATIONS[location];
  const RANGE = 16; // meters covered by radar radius
  const SIZE = 112;
  const C = SIZE / 2;
  const R = SIZE / 2 - 8;

  // Transform world delta into player-facing radar coordinates
  const toRadar = (wx: number, wz: number) => {
    const dx = wx - playerX;
    const dz = wz - playerZ;
    // Rotate so player's forward vector points UP on the radar
    const cos = Math.cos(playerYaw);
    const sin = Math.sin(playerYaw);
    const rx = dx * cos - dz * sin;
    const ry = -(dx * sin + dz * cos);
    const dist = Math.hypot(rx, ry);
    const scale = dist > RANGE ? (R - 4) / dist : (R - 4) / RANGE;
    return {
      x: C + rx * scale,
      y: C + ry * scale,
      dist,
      clamped: dist > RANGE,
    };
  };

  const clues = loc.clues.filter(
    (cl) =>
      chapter >= cl.minChapter &&
      (!cl.requireFlag || flags.includes(cl.requireFlag)) &&
      (!cl.hideIfFlag || !flags.includes(cl.hideIfFlag))
  );

  const tapes = CASSETTE_TAPES.filter(
    (t) =>
      t.location === location &&
      chapter >= t.minChapter &&
      !flags.includes(`found_${t.id}`)
  );

  const hides = loc.hidingSpots ?? [];

  const yanBlip = yanderePos ? toRadar(yanderePos.x, yanderePos.z) : null;
  const yanNear = yanBlip ? yanBlip.dist < 9.5 : false;
  const glitchJitter = blackoutActive || (yanNear && obsession >= 70);

  // Subtle deterministic visual jitter for the pulse ring
  const jx = glitchJitter ? Math.sin(playerX * 7 + playerZ * 11) * 2.2 : 0;
  const jy = glitchJitter ? Math.cos(playerZ * 9 + playerX * 5) * 2.2 : 0;

  return (
    <div
      className={`rounded-full bg-[#0e0a14]/92 border p-1 shadow-xl transition-colors ${
        yanNear
          ? 'border-[#ff3d63]/75 shadow-[0_0_20px_rgba(255,40,85,0.35)]'
          : blackoutActive
          ? 'border-[#ff5d84]/50'
          : 'border-white/14'
      }`}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block">
        <circle cx={C} cy={C} r={R} fill="#140f1c" stroke="rgba(255,255,255,0.10)" />
        <circle cx={C} cy={C} r={R * 0.62} fill="none" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
        <circle cx={C} cy={C} r={R * 0.3} fill="none" stroke="rgba(255,255,255,0.05)" />
        <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="rgba(255,255,255,0.05)" />
        <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="rgba(255,255,255,0.05)" />

        {/* Hiding spots (teal squares) */}
        {hides.map((h) => {
          const p = toRadar(h.pos[0], h.pos[2]);
          return (
            <rect
              key={h.id}
              x={p.x - 2.6}
              y={p.y - 2.6}
              width={5.2}
              height={5.2}
              rx={1}
              fill="#5ad1b8"
              opacity={p.clamped ? 0.5 : 0.92}
            />
          );
        })}

        {/* Clues (amber diamonds) */}
        {clues.map((cl) => {
          const p = toRadar(cl.pos[0], cl.pos[2]);
          return (
            <polygon
              key={cl.id}
              points={`${p.x},${p.y - 3.6} ${p.x + 3.6},${p.y} ${p.x},${p.y + 3.6} ${p.x - 3.6},${p.y}`}
              fill="#f3c96b"
              opacity={p.clamped ? 0.55 : 0.95}
            />
          );
        })}

        {/* Cassette tapes (pink dots) */}
        {tapes.map((t) => {
          const p = toRadar(t.pos[0], t.pos[2]);
          return (
            <circle
              key={t.id}
              cx={p.x}
              cy={p.y}
              r={3}
              fill="#ff7eb0"
              opacity={p.clamped ? 0.6 : 0.95}
            />
          );
        })}

        {/* Yandere pulsing crimson signal */}
        {yanBlip && (obsession >= 32 || yanNear || blackoutActive) && (
          <g transform={`translate(${yanBlip.x + jx}, ${yanBlip.y + jy})`}>
            <circle
              r={yanNear ? 9 : 6}
              fill="#ff2b56"
              opacity={yanNear ? 0.28 : 0.16}
              className="animate-pulse"
            />
            <circle
              r={yanNear ? 4.2 : 3.2}
              fill={blackoutActive ? '#ff6b8f' : '#e61f47'}
              opacity={yanBlip.clamped ? 0.72 : 0.98}
            />
          </g>
        )}

        {/* Center player arrow pointing UP */}
        <polygon
          points={`${C},${C - 6} ${C + 4},${C + 4} ${C},${C + 1.8} ${C - 4},${C + 4}`}
          fill="#ffffff"
        />
      </svg>
    </div>
  );
}
