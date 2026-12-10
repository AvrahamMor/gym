import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { shortDate } from '../utils/date';
import { Scale, Trophy, Activity, Plus, ArrowDown, ArrowUp, Award } from 'lucide-react';

export function ProgressTab() {
  const {
    currentProfile,
    currentUserId,
    workoutDays,
    getUserPRs,
    weightLogs,
    addWeightLog,
    workoutLogs,
    cardioLogs,
  } = useApp();
  const [newWeight, setNewWeight] = useState('');

  const heightMeters = currentProfile.height / 100;
  const bmi = (currentProfile.currentWeight / (heightMeters * heightMeters)).toFixed(1);

  const bmiLabel = (() => {
    const v = parseFloat(bmi);
    if (v < 18.5) return 'תת משקל';
    if (v < 25) return 'תקין';
    if (v < 30) return 'עודף קל';
    return 'מעל הטווח';
  })();

  const sorted = [...weightLogs].sort((a, b) => (a.date < b.date ? 1 : -1));
  const initialWeight = sorted[sorted.length - 1]?.weight ?? currentProfile.currentWeight;
  const totalChange = (currentProfile.currentWeight - initialWeight).toFixed(1);
  const toGoal = (currentProfile.currentWeight - currentProfile.targetWeight).toFixed(1);

  const userFinishedWorkouts = Object.entries(workoutLogs).filter(
    ([k, log]) => k.includes(`_${currentUserId}_day-`) && log.finished
  ).length;

  const userPRs = getUserPRs();
  const exerciseNameById = {};
  workoutDays.forEach((day) => {
    day.exercises.forEach((ex) => {
      exerciseNameById[ex.id] = { name: ex.name, dayCode: day.code };
    });
  });

  const prList = Object.entries(userPRs)
    .map(([exId, pr]) => ({
      id: exId,
      name: exerciseNameById[exId]?.name || exId,
      dayCode: exerciseNameById[exId]?.dayCode || '',
      ...pr,
    }))
    .sort((a, b) => b.weight - a.weight);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newWeight) return;
    addWeightLog(newWeight);
    setNewWeight('');
  };

  return (
    <div className="px-4 pt-4 space-y-4 animate-fadeIn">
      {/* משקל נוכחי ועדכון */}
      <div className="card p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 text-muted text-sm font-medium">
              <Scale className="w-4 h-4" />
              משקל נוכחי
            </div>
            <div className="text-4xl font-bold mt-1 tabular-nums">
              {currentProfile.currentWeight}
              <span className="text-xl text-muted font-medium"> ק״ג</span>
            </div>
            <p className="text-[15px] text-muted mt-1">
              יעד: {currentProfile.targetWeight} ק״ג ·{' '}
              {Number(toGoal) > 0 ? `עוד ${toGoal} ק״ג` : 'הגעת ליעד!'}
            </p>
          </div>
          <div className="text-left bg-surface-2 px-3.5 py-2 rounded-2xl">
            <div className="text-xs text-muted">BMI</div>
            <div className="text-xl font-bold tabular-nums">{bmi}</div>
            <div className="text-xs text-accent font-medium">{bmiLabel}</div>
          </div>
        </div>

        <form onSubmit={handleAdd} className="flex items-center gap-2 pt-2 border-t border-line">
          <input
            type="number"
            step="0.1"
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
            placeholder="משקל חדש (ק״ג)"
            className="flex-1 bg-surface-2 border border-line rounded-2xl px-4 py-3 text-base text-white placeholder-muted focus:outline-none focus:border-accent tabular-nums"
          />
          <button
            type="submit"
            disabled={!newWeight}
            className={`px-5 py-3 rounded-2xl text-base font-bold flex items-center gap-1.5 shrink-0 transition-transform active:scale-95 ${
              newWeight ? 'bg-accent text-on-accent' : 'bg-surface-2 text-muted cursor-not-allowed'
            }`}
          >
            <Plus className="w-5 h-5" />
            עדכן
          </button>
        </form>
      </div>

      {/* סיכום פעילות */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <Trophy className="w-5 h-5 text-accent mx-auto mb-1.5" />
          <div className="text-2xl font-bold tabular-nums">{userFinishedWorkouts}</div>
          <div className="text-xs text-muted mt-0.5">אימוני כוח</div>
        </div>
        <div className="card p-4 text-center">
          <Activity className="w-5 h-5 text-accent mx-auto mb-1.5" />
          <div className="text-2xl font-bold tabular-nums">{cardioLogs.length}</div>
          <div className="text-xs text-muted mt-0.5">אירובי</div>
        </div>
        <div className="card p-4 text-center">
          {Number(totalChange) <= 0 ? (
            <ArrowDown className="w-5 h-5 text-accent mx-auto mb-1.5" />
          ) : (
            <ArrowUp className="w-5 h-5 text-amber-400 mx-auto mb-1.5" />
          )}
          <div className="text-2xl font-bold tabular-nums">{Math.abs(totalChange)}</div>
          <div className="text-xs text-muted mt-0.5">ק״ג שינוי</div>
        </div>
      </div>

      {/* שיאים אישיים (PR) */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-lg font-bold">
            <Award className="w-5 h-5 text-accent" />
            שיאים אישיים
          </div>
          {prList.length > 0 && <span className="text-sm text-muted">{prList.length} תרגילים</span>}
        </div>

        {prList.length === 0 ? (
          <p className="text-[15px] text-muted py-3 text-center">
            סמנו סטים באימון כדי להתחיל לעקוב אחרי השיאים שלכם 🏆
          </p>
        ) : (
          <div className="space-y-2">
            {prList.map((pr) => (
              <div
                key={pr.id}
                className="bg-surface-2/60 px-4 py-3 rounded-2xl flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-bold truncate">{pr.name}</div>
                  <div className="text-xs text-muted mt-0.5">
                    {pr.dayCode ? `יום ${pr.dayCode} · ` : ''}
                    {shortDate(pr.date)}
                  </div>
                </div>
                <div className="text-left shrink-0 tabular-nums">
                  <div className="text-lg font-bold text-accent">{pr.weight} ק״ג</div>
                  {pr.reps && <div className="text-xs text-muted">{pr.reps} חז׳</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* היסטוריית שקילות */}
      <div className="card p-5 space-y-3">
        <h3 className="text-lg font-bold">היסטוריית שקילות</h3>
        {sorted.length === 0 ? (
          <p className="text-[15px] text-muted py-4 text-center">אין שקילות שמורות</p>
        ) : (
          <div className="space-y-2">
            {sorted.map((log, idx) => {
              const prev = sorted[idx + 1];
              const diff = prev ? (log.weight - prev.weight).toFixed(1) : null;
              return (
                <div
                  key={log.id}
                  className="bg-surface-2/60 px-4 py-3 rounded-2xl flex items-center justify-between"
                >
                  <div>
                    <span className="text-lg font-bold tabular-nums">{log.weight} ק״ג</span>
                    <span className="text-sm text-muted mr-3">{shortDate(log.date)}</span>
                  </div>
                  {diff !== null && (
                    <span
                      className={`text-[15px] font-semibold tabular-nums flex items-center gap-0.5 ${
                        Number(diff) <= 0 ? 'text-accent' : 'text-amber-400'
                      }`}
                    >
                      {Number(diff) <= 0 ? (
                        <ArrowDown className="w-4 h-4" />
                      ) : (
                        <ArrowUp className="w-4 h-4" />
                      )}
                      {Math.abs(diff)} ק״ג
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
