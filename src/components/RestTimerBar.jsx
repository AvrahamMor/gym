import React from 'react';
import { useApp } from '../context/AppContext';
import { Timer, X, Plus } from 'lucide-react';

// פס טיימר מנוחה צף מעל התפריט התחתון
export function RestTimerBar() {
  const { timerActive, timerRemaining, timerTotal, stopRestTimer, startRestTimer } = useApp();

  if (!timerActive || !timerRemaining) return null;

  const mins = Math.floor(timerRemaining / 60);
  const secs = String(timerRemaining % 60).padStart(2, '0');
  const pct = timerTotal ? (timerRemaining / timerTotal) * 100 : 0;

  return (
    <div
      className="fixed inset-x-0 z-40 px-4 animate-fadeIn"
      style={{ bottom: 'calc(var(--nav-h) + 10px)' }}
    >
      <div className="max-w-xl mx-auto bg-surface-2 border border-line rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Timer className="w-6 h-6 text-accent" />
            <div>
              <div className="text-sm text-muted">מנוחה</div>
              <div className="text-2xl font-bold tabular-nums leading-none">
                {mins}:{secs}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => startRestTimer(timerRemaining + 30)}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-surface text-[15px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              30 ש׳
            </button>
            <button
              onClick={stopRestTimer}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-accent text-on-accent text-[15px] font-semibold"
            >
              <X className="w-4 h-4" />
              דלג
            </button>
          </div>
        </div>
        <div className="h-1 bg-surface">
          <div className="h-full bg-accent transition-all duration-1000 ease-linear" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
