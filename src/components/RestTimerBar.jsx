import React from 'react';
import { useApp } from '../context/AppContext';
import { Timer, X, Plus, Flame, Activity } from 'lucide-react';

function fmt(secs) {
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

// פס טיימרים צף מעל התפריט התחתון (מנוחה / חימום / אירובי)
export function RestTimerBar() {
  const {
    currentTab,
    setCurrentTab,
    timerActive,
    timerRemaining,
    timerTotal,
    stopRestTimer,
    extendRestTimer,
    warmupRunning,
    warmupPhaseSecs,
    cardioRunning,
    cardioSecs,
  } = useApp();

  const showWarmupPill = warmupRunning && currentTab !== 'warmup';
  const showCardioPill = cardioRunning && currentTab !== 'warmup';

  if (!timerActive && !showWarmupPill && !showCardioPill) return null;

  const pct = timerTotal && timerRemaining ? (timerRemaining / timerTotal) * 100 : 0;

  return (
    <div
      className="fixed inset-x-0 z-40 px-4 space-y-2 animate-fadeIn pointer-events-none"
      style={{ bottom: 'calc(var(--nav-h) + 10px)' }}
    >
      <div className="max-w-xl mx-auto space-y-2 pointer-events-auto">
        {/* חימום / אירובי פעילים ברקע כשנמצאים בלשונית אחרת */}
        {(showWarmupPill || showCardioPill) && (
          <div className="flex gap-2">
            {showWarmupPill && (
              <button
                onClick={() => setCurrentTab('warmup')}
                className="flex-1 bg-surface-2 border border-line rounded-2xl px-4 py-2.5 shadow-xl flex items-center justify-between"
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Flame className="w-4 h-4 text-amber-400" />
                  חימום פעיל
                </span>
                <span className="text-lg font-bold tabular-nums text-accent">{fmt(warmupPhaseSecs)}</span>
              </button>
            )}
            {showCardioPill && (
              <button
                onClick={() => setCurrentTab('warmup')}
                className="flex-1 bg-surface-2 border border-line rounded-2xl px-4 py-2.5 shadow-xl flex items-center justify-between"
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <Activity className="w-4 h-4 text-accent" />
                  אירובי פעיל
                </span>
                <span className="text-lg font-bold tabular-nums text-accent">{fmt(cardioSecs)}</span>
              </button>
            )}
          </div>
        )}

        {/* טיימר מנוחה */}
        {timerActive && timerRemaining > 0 && (
          <div className="bg-surface-2 border border-line rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <Timer className="w-6 h-6 text-accent" />
                <div>
                  <div className="text-sm text-muted">מנוחה</div>
                  <div className="text-2xl font-bold tabular-nums leading-none">{fmt(timerRemaining)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => extendRestTimer(30)}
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
              <div className="h-full bg-accent transition-all duration-500 ease-linear" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
