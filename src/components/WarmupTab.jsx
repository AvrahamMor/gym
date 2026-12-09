import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { WARMUP_PLAN } from '../data/initialData';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Flame,
  Activity,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function WarmupTab() {
  const {
    weekCardioCount,
    addCardioLog,
    setCurrentTab,
    warmupPhaseIdx,
    warmupPhaseSecs,
    warmupRunning,
    toggleWarmup,
    selectWarmupPhase,
    nextWarmupPhase,
    resetWarmup,
    cardioSecs,
    cardioRunning,
    toggleCardio,
    resetCardio,
  } = useApp();

  const [mode, setMode] = useState(() => (cardioRunning && !warmupRunning ? 'cardio' : 'warmup'));
  const [cardioNotes, setCardioNotes] = useState('הליכון במכון');
  const [cardioLogged, setCardioLogged] = useState(false);

  const activePhase = WARMUP_PLAN.phases[warmupPhaseIdx] || WARMUP_PLAN.phases[0];

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleLogCardio = () => {
    addCardioLog(25, cardioNotes);
    setCardioLogged(true);
    confetti({ particleCount: 70, spread: 50 });
  };

  return (
    <div className="px-4 pt-4 space-y-4 animate-fadeIn">
      {/* חזרה לאימון */}
      <button
        onClick={() => setCurrentTab('workout')}
        className="flex items-center gap-1.5 text-[15px] text-muted hover:text-white"
      >
        <ArrowRight className="w-4 h-4" />
        חזור לאימון
      </button>

      {/* בורר מצב */}
      <div className="grid grid-cols-2 gap-2 bg-surface border border-line p-1.5 rounded-2xl">
        <button
          onClick={() => setMode('warmup')}
          className={`py-3 rounded-xl text-base font-bold flex items-center justify-center gap-2 transition-colors ${
            mode === 'warmup' ? 'bg-accent text-on-accent' : 'text-muted'
          }`}
        >
          <Flame className="w-5 h-5" />
          חימום 10 דק׳
        </button>
        <button
          onClick={() => setMode('cardio')}
          className={`py-3 rounded-xl text-base font-bold flex items-center justify-center gap-2 transition-colors ${
            mode === 'cardio' ? 'bg-accent text-on-accent' : 'text-muted'
          }`}
        >
          <Activity className="w-5 h-5" />
          אירובי 25 דק׳
        </button>
      </div>

      {mode === 'warmup' ? (
        <div className="card p-5 space-y-5">
          <div>
            <h2 className="text-xl font-bold">חימום יומי של המאמן</h2>
            <p className="text-[15px] text-muted mt-0.5">שלב {warmupPhaseIdx + 1} מתוך 3</p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {WARMUP_PLAN.phases.map((p, idx) => {
              const current = idx === warmupPhaseIdx;
              const done = idx < warmupPhaseIdx || (current && warmupPhaseSecs === 0);
              return (
                <button
                  key={p.id}
                  onClick={() => selectWarmupPhase(idx)}
                  className={`p-3 rounded-2xl border text-center transition-colors ${
                    current
                      ? 'bg-accent/15 border-accent text-white'
                      : done
                      ? 'bg-surface-2/60 border-accent/30 text-accent'
                      : 'bg-surface-2/40 border-transparent text-muted'
                  }`}
                >
                  <div className="text-sm font-bold">{p.title}</div>
                  <div className="text-sm font-semibold mt-1">קצב {p.speed}</div>
                  <div className="text-xs opacity-80 mt-0.5">{Math.round(p.durationSec / 60)} דק׳</div>
                </button>
              );
            })}
          </div>

          <div className="bg-surface-2/50 rounded-2xl p-6 text-center space-y-3">
            <div className="text-base font-bold text-accent">
              {activePhase.title} · קצב {activePhase.speed}
            </div>
            <div className="text-6xl font-bold tabular-nums tracking-wider py-2">
              {formatTime(warmupPhaseSecs)}
            </div>
            <p className="text-[15px] text-muted">{activePhase.notes}</p>

            <div className="flex items-center justify-center gap-3 pt-3">
              <button
                onClick={toggleWarmup}
                className="flex items-center gap-2 bg-accent text-on-accent font-bold px-7 py-3.5 rounded-2xl text-base active:scale-95 transition-transform"
              >
                {warmupRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {warmupRunning ? 'השהה' : 'התחל חימום'}
              </button>
              <button
                onClick={nextWarmupPhase}
                className="p-3.5 bg-surface border border-line rounded-2xl"
                aria-label="שלב הבא"
              >
                <SkipForward className="w-5 h-5" />
              </button>
              <button
                onClick={resetWarmup}
                className="p-3.5 bg-surface border border-line rounded-2xl"
                aria-label="איפוס"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="card p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">אירובי שבועי · 25 דקות</h2>
              <p className="text-[15px] text-muted mt-0.5">יעד: 3 פעמים בשבוע</p>
            </div>
            <div className="text-xl font-bold tabular-nums">
              {weekCardioCount}
              <span className="text-base text-muted font-medium"> / 3</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((n) => {
              const done = n <= weekCardioCount;
              return (
                <div
                  key={n}
                  className={`p-3 rounded-2xl border flex items-center justify-center gap-1.5 text-sm font-bold ${
                    done
                      ? 'bg-accent/15 border-accent/40 text-accent'
                      : 'bg-surface-2/40 border-transparent text-muted'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  אימון {n}
                </div>
              );
            })}
          </div>

          <div className="bg-surface-2/50 rounded-2xl p-6 text-center space-y-4">
            <div className="text-6xl font-bold tabular-nums tracking-wider py-1">
              {formatTime(cardioSecs)}
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={toggleCardio}
                className="flex items-center gap-2 bg-accent text-on-accent font-bold px-7 py-3.5 rounded-2xl text-base active:scale-95 transition-transform"
              >
                {cardioRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {cardioRunning ? 'השהה' : 'התחל אירובי'}
              </button>
              <button
                onClick={resetCardio}
                className="p-3.5 bg-surface border border-line rounded-2xl"
                aria-label="איפוס טיימר"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>

            <div className="pt-4 border-t border-line space-y-2.5">
              <input
                type="text"
                value={cardioNotes}
                onChange={(e) => setCardioNotes(e.target.value)}
                placeholder="סוג אירובי (הליכון בשיפוע, אופניים, ריצה)"
                className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-base placeholder-muted focus:outline-none focus:border-accent"
              />
              <button
                onClick={handleLogCardio}
                className="w-full py-3.5 rounded-2xl bg-surface border border-line text-accent font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <CheckCircle2 className="w-5 h-5" />
                רשום 25 דק׳ שהושלמו
              </button>
              {cardioLogged && (
                <p className="text-sm text-accent font-semibold">אימון האירובי נרשם בהצלחה!</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
