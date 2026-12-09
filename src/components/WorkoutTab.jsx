import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { WORKOUT_DAYS } from '../data/initialData';
import { shortDate } from '../utils/date';
import {
  Check,
  Info,
  Trophy,
  Flame,
  Plus,
  Minus,
  Timer,
  ChevronDown,
  ChevronUp,
  History,
  MessageCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export function WorkoutTab() {
  const {
    activeDayId,
    setActiveDayId,
    currentProfile,
    currentWorkoutLog,
    getPreviousPerformance,
    toggleSet,
    updateSetWeight,
    updateSetReps,
    finishWorkout,
    startRestTimer,
    setCurrentTab,
  } = useApp();

  const activeDay = WORKOUT_DAYS.find((d) => d.id === activeDayId) || WORKOUT_DAYS[0];

  // פתיחה אוטומטית של התרגיל הראשון שעדיין לא הושלם (מתאפס אוטומטית במעבר יום/משתמש)
  const [openExerciseId, setOpenExerciseId] = useState('auto');
  const [openTipId, setOpenTipId] = useState(null);
  const [showFinishedModal, setShowFinishedModal] = useState(false);

  const firstIncompleteId =
    activeDay.exercises.find((ex) => (currentWorkoutLog.completedSets?.[ex.id]?.length || 0) < ex.sets)?.id ||
    activeDay.exercises[0]?.id ||
    null;
  const isValidInDay = activeDay.exercises.some((ex) => ex.id === openExerciseId);
  const effectiveOpenId = openExerciseId === null ? null : isValidInDay ? openExerciseId : firstIncompleteId;

  const totalSets = activeDay.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const completedSetsCount = activeDay.exercises.reduce(
    (sum, ex) => sum + (currentWorkoutLog.completedSets?.[ex.id]?.length || 0),
    0
  );
  const progressPct = totalSets ? Math.round((completedSetsCount / totalSets) * 100) : 0;

  const handleSelectDay = (day) => {
    setActiveDayId(day.id);
    setOpenExerciseId('auto');
    setOpenTipId(null);
  };

  const handleFinish = () => {
    finishWorkout(activeDay.id);
    setShowFinishedModal(true);
    confetti({ particleCount: 120, spread: 75, origin: { y: 0.6 } });
  };

  return (
    <div className="px-4 pt-4 space-y-4 animate-fadeIn">
      {/* בורר יום אימון A / B / C */}
      <div className="grid grid-cols-3 gap-2 bg-surface border border-line p-1.5 rounded-2xl">
        {WORKOUT_DAYS.map((day) => {
          const selected = activeDay.id === day.id;
          return (
            <button
              key={day.id}
              onClick={() => handleSelectDay(day)}
              className={`py-2.5 px-2 rounded-xl transition-colors flex flex-col items-center justify-center ${
                selected ? 'bg-accent text-on-accent font-bold' : 'text-muted'
              }`}
            >
              <span className="text-base font-bold leading-tight">יום {day.code}</span>
              <span className={`text-xs mt-0.5 line-clamp-1 ${selected ? 'opacity-90' : ''}`}>
                {day.shortName}
              </span>
            </button>
          );
        })}
      </div>

      {/* כותרת והתקדמות האימון */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{activeDay.name}</h2>
            <p className="text-sm text-muted mt-0.5">{activeDay.focus}</p>
          </div>
          <div className="text-left shrink-0">
            <div className="text-xl font-bold tabular-nums">
              {completedSetsCount}/{totalSets}
            </div>
            <div className="text-xs text-muted">{progressPct}% הושלם</div>
          </div>
        </div>

        <div className="h-2.5 bg-surface-2 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          {currentWorkoutLog.finished ? (
            <span className="text-sm font-semibold text-accent flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              האימון סומן כהושלם להיום!
            </span>
          ) : (
            <span className="text-sm text-muted">מנוחה מומלצת: 60–90 שניות</span>
          )}

          <button
            onClick={() => setCurrentTab('warmup')}
            className="flex items-center gap-1.5 text-sm font-semibold text-amber-400 px-3 py-1.5 rounded-xl bg-surface-2"
          >
            <Flame className="w-4 h-4" />
            חימום / אירובי
          </button>
        </div>
      </div>

      {/* רשימת תרגילים (אקורדיון נקי) */}
      <div className="space-y-3">
        {activeDay.exercises.map((exercise, exIndex) => {
          const completedSets = currentWorkoutLog.completedSets?.[exercise.id] || [];
          const isAllDone = completedSets.length === exercise.sets;
          const isOpen = effectiveOpenId === exercise.id;
          const isTipOpen = openTipId === exercise.id;
          const prevPerf = getPreviousPerformance(exercise.id, activeDay.id);

          // משקל ברירת מחדל מהפעם הקודמת (אם קיים)
          const lastSetSummary = prevPerf?.sets?.[prevPerf.sets.length - 1];

          return (
            <div
              key={exercise.id}
              className={`card overflow-hidden transition-colors ${
                isAllDone ? 'border-accent/40' : ''
              }`}
            >
              {/* כותרת התרגיל */}
              <button
                onClick={() => setOpenExerciseId(isOpen ? null : exercise.id)}
                className="w-full p-4 flex items-center justify-between gap-3 text-right"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl text-base font-bold flex items-center justify-center shrink-0 ${
                      isAllDone
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface-2 text-slate-200'
                    }`}
                  >
                    {isAllDone ? <Check className="w-5 h-5" strokeWidth={3} /> : exIndex + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold leading-snug truncate">{exercise.name}</h3>
                    <div className="text-sm text-muted mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span>
                        {exercise.sets} × {exercise.reps}
                      </span>
                      <span>·</span>
                      <span>
                        {completedSets.length}/{exercise.sets} סטים
                      </span>
                      {lastSetSummary?.weight !== undefined && (
                        <>
                          <span>·</span>
                          <span className="text-accent font-medium">
                            פעם קודמת: {lastSetSummary.weight} ק״ג
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-muted shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-muted shrink-0" />
                )}
              </button>

              {/* גוף התרגיל (סטים) */}
              {isOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-line space-y-3">
                  {/* שורת מידע: ביצוע קודם + טיפ + טיימר מנוחה */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      onClick={() => setOpenTipId(isTipOpen ? null : exercise.id)}
                      className="flex items-center gap-1.5 text-sm text-muted hover:text-white"
                    >
                      <Info className="w-4 h-4 text-accent" />
                      <span>דגשי ביצוע</span>
                    </button>

                    <button
                      onClick={() => startRestTimer(exercise.restSec || 90)}
                      className="flex items-center gap-1.5 text-sm font-medium bg-surface-2 px-3 py-1.5 rounded-xl"
                    >
                      <Timer className="w-4 h-4 text-accent" />
                      <span>מנוחה {exercise.restSec || 90} ש׳</span>
                    </button>
                  </div>

                  {prevPerf && (
                    <div className="flex items-center gap-2 text-sm text-muted bg-surface-2/60 px-3 py-2 rounded-xl">
                      <History className="w-4 h-4 text-accent shrink-0" />
                      <span>
                        אימון קודם ({shortDate(prevPerf.date)}):{' '}
                        <b className="text-slate-200">
                          {prevPerf.sets.map((s) => `${s.weight ?? '-'}×${s.reps ?? exercise.reps}`).join(' · ')}
                        </b>
                      </span>
                    </div>
                  )}

                  {isTipOpen && exercise.tip && (
                    <div className="text-[15px] leading-relaxed text-slate-200 bg-surface-2 p-3.5 rounded-xl">
                      {exercise.tip}
                    </div>
                  )}

                  {/* סטים */}
                  <div className="space-y-2">
                    {Array.from({ length: exercise.sets }).map((_, setIdx) => {
                      const isDone = completedSets.includes(setIdx);
                      const weightKey = `${exercise.id}_${setIdx}`;
                      const repsKey = `${exercise.id}_${setIdx}`;

                      const prevSetWeight =
                        prevPerf?.sets?.[setIdx]?.weight ?? lastSetSummary?.weight ?? exercise.defaultWeight;
                      const prevSetReps = prevPerf?.sets?.[setIdx]?.reps ?? exercise.reps;

                      const currentWeight = currentWorkoutLog.weights?.[weightKey] ?? prevSetWeight;
                      const currentReps = currentWorkoutLog.reps?.[repsKey] ?? prevSetReps;

                      return (
                        <div
                          key={setIdx}
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-2xl border transition-colors ${
                            isDone
                              ? 'bg-accent/10 border-accent/40'
                              : 'bg-surface-2/50 border-transparent'
                          }`}
                        >
                          <span className="text-sm font-bold text-muted w-11 text-center shrink-0">
                            סט {setIdx + 1}
                          </span>

                          {/* משקל */}
                          <div className="flex items-center gap-1 bg-surface px-2 py-1.5 rounded-xl border border-line">
                            <button
                              onClick={() =>
                                updateSetWeight(
                                  activeDay.id,
                                  exercise.id,
                                  setIdx,
                                  Math.max(0, (Number(currentWeight) || 0) - 2.5),
                                  exercise.sets
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-surface-2 flex items-center justify-center active:scale-90"
                              aria-label="הפחת משקל"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <div className="flex items-baseline gap-0.5 px-1">
                              <input
                                type="number"
                                step="0.5"
                                value={currentWeight}
                                onChange={(e) =>
                                  updateSetWeight(
                                    activeDay.id,
                                    exercise.id,
                                    setIdx,
                                    parseFloat(e.target.value) || 0,
                                    exercise.sets
                                  )
                                }
                                className="w-11 text-center bg-transparent text-base font-bold tabular-nums focus:outline-none"
                              />
                              <span className="text-xs text-muted">ק״ג</span>
                            </div>
                            <button
                              onClick={() =>
                                updateSetWeight(
                                  activeDay.id,
                                  exercise.id,
                                  setIdx,
                                  (Number(currentWeight) || 0) + 2.5,
                                  exercise.sets
                                )
                              }
                              className="w-8 h-8 rounded-lg bg-surface-2 flex items-center justify-center active:scale-90"
                              aria-label="הוסף משקל"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>

                          {/* חזרות */}
                          <div className="flex items-center gap-1 bg-surface px-2.5 py-1.5 rounded-xl border border-line">
                            <input
                              type="text"
                              value={currentReps}
                              onChange={(e) =>
                                updateSetReps(activeDay.id, exercise.id, setIdx, e.target.value)
                              }
                              className="w-10 text-center bg-transparent text-base font-bold tabular-nums focus:outline-none"
                            />
                            <span className="text-xs text-muted">חז׳</span>
                          </div>

                          {/* סימון בוצע */}
                          <button
                            onClick={() =>
                              toggleSet(
                                activeDay.id,
                                exercise.id,
                                setIdx,
                                currentWeight,
                                currentReps,
                                exercise.restSec || 90
                              )
                            }
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-90 ${
                              isDone ? 'bg-accent text-on-accent' : 'bg-surface border border-line text-muted'
                            }`}
                            aria-label={isDone ? 'סומן כהושלם' : 'סמן כהושלם'}
                          >
                            <Check className="w-6 h-6" strokeWidth={isDone ? 3 : 2} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* כפתור סיום אימון */}
      <button
        onClick={handleFinish}
        className="w-full py-4 rounded-2xl bg-accent text-on-accent text-lg font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
      >
        <Trophy className="w-5 h-5" />
        <span>סיום אימון {activeDay.shortName}</span>
      </button>

      {/* חלונית חגיגה */}
      {showFinishedModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-sm w-full p-6 text-center space-y-4 animate-fadeIn">
            <div className="w-16 h-16 rounded-2xl bg-accent/15 text-accent mx-auto flex items-center justify-center">
              <Trophy className="w-9 h-9" />
            </div>
            <h3 className="text-2xl font-bold">כל הכבוד, {currentProfile.nickname}!</h3>
            <p className="text-[15px] text-muted leading-relaxed">
              סיימת את אימון {activeDay.shortName}. שתו מים והקפידו על ארוחה עשירה בחלבון להתאוששות.
            </p>
            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  setShowFinishedModal(false);
                  setCurrentTab('coach');
                }}
                className="w-full py-3.5 rounded-2xl bg-surface-2 text-[15px] font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-5 h-5 text-accent" />
                שאל את המאמן מה לאכול עכשיו
              </button>
              <button
                onClick={() => {
                  setShowFinishedModal(false);
                  setCurrentTab('today');
                }}
                className="w-full py-3.5 rounded-2xl bg-accent text-on-accent text-base font-bold"
              >
                חזור למסך היום
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
