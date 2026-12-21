import { AlarmClock, BatteryMedium, Coffee } from 'lucide-react';

interface Props {
  battery: number;
  teaLeft: number;
  alarmWait: number;
  onTea: () => void;
  onAlarm: () => void;
}

const BUTTON = 'flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg border border-white/12 text-[11px] text-[#f2e9ed] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer';

/** Painel de sobrevivência: bateria da lanterna, chá e alarme de distração. */
export function SurvivalKit({ battery, teaLeft, alarmWait, onTea, onAlarm }: Props) {
  return (
    <div className="fixed left-4 top-[172px] z-20 w-40 space-y-1.5 bg-[#0f0a12]/88 border border-white/12 rounded-xl p-2">
      <div className="px-1 space-y-1">
        <div className="flex items-center justify-between text-[11px] text-[#d4c8ce]">
          <span className="flex items-center gap-1.5">
            <BatteryMedium className="w-3.5 h-3.5" /> Lanterna
          </span>
          <span className="tabular-nums">{Math.round(battery)}%</span>
        </div>
        <div className="h-1 bg-white/12 rounded-full overflow-hidden">
          <div className="h-full" style={{ width: `${battery}%`, backgroundColor: battery < 25 ? '#ff4d73' : '#e6c28a' }} />
        </div>
      </div>
      <button type="button" onClick={onTea} disabled={teaLeft === 0} className={BUTTON}>
        <Coffee className="w-3.5 h-3.5" /> Chá (Y) · {teaLeft}
      </button>
      <button type="button" onClick={onAlarm} disabled={alarmWait > 0} className={BUTTON}>
        <AlarmClock className="w-3.5 h-3.5" /> Alarme (K){alarmWait > 0 ? ` · ${alarmWait}s` : ''}
      </button>
    </div>
  );
}
