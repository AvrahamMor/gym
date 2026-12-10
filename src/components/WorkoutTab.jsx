import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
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
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  X,
  Award,
} from 'lucide-react';
import confetti from 'canvas-confetti';

function ExerciseEditorModal({ exercise, dayName, onSave, onClose }) {
  const isNew = !exercise?.id;
  const [name, setName] = useState(exercise?.name || '');
  const [muscle, setMuscle] = useState(exercise?.muscle || '');
  const [sets, setSets] = useState(exercise?.sets || 4);
  const [reps, setReps] = useState(exercise?.reps || '10');
  const [restSec, setRestSec] = useState(exercise?.restSec || 90);
  const [defaultWeight, setDefaultWeight] = useState(exercise?.defaultWeight ?? 15);
  const [tip, setTip] = useState(exercise?.tip || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      muscle: muscle.trim() || 'כללי',
      sets: Math.max(1, Math.min(12, Number(sets) || 4)),
      reps: String(reps || '10').trim(),
      restSec: Number(restSec) || 90,
      defaultWeight: Math.max(0, Number(defaultWeight) || 0),
      tip: tip.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 max-h-[90dvh] overflow-y-auto space-y-4 animate-fadeIn">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold">{isNew ? 'הוספת תרגיל חדש' : 'עריכת תרגיל'}</h3>
            <p className="text-sm text-muted">{dayName}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-surface-2 text-muted" aria-label="סגור">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-sm text-muted">שם התרגיל *</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="לדוגמה: חתירה עם דמבל יד אחת"
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:border-accent"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-sm text-muted">קבוצת שריר</span>
            <input
              type="text"
              value={muscle}
              onChange={(e) => setMuscle(e.target.value)}
              placeholder="לדוגמה: גב עליון"
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:border-accent"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-sm text-muted">מספר סטים</span>
              <input
                type="number"
                min="1"
                max="12"
                value={sets}
                onChange={(e) => setSets(e.target.value)}
                className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-muted">טווח חזרות</span>
              <input
                type="text"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                placeholder="10 או 6-8"
                className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-muted">משקל התחלתי (ק״ג)</span>
              <input
                type="number"
                step="0.5"
                value={defaultWeight}
                onChange={(e) => setDefaultWeight(e.target.value)}
                className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-sm text-muted">מנוחה (שניות)</span>
              <select
                value={restSec}
                onChange={(e) => setRestSec(Number(e.target.value))}
                className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:border-accent"
              >
                <option value={45}>45 שניות</option>
                <option value={60}>60 שניות</option>
                <option value={90}>90 שניות</option>
                <option value={120}>120 שניות</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-sm text-muted">דגש / הערת מאמן</span>
            <textarea
              rows="2"
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              placeholder="טיפ לביצוע נכון..."
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:border-accent resize-none"
            />
          </label>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-2xl bg-surface-2 text-base font-semibold"
            >
              ביטול
            </button>
            <button
              type="submit"
              className="flex-1 py-3.5 rounded-2xl bg-accent text-on-accent text-base font-bold"
            >
              {isNew ? 'הוסף תרגיל' : 'שמור שינויים'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function WorkoutTab() {
  const {
    activeDayId,
    setActiveDayId,
    workoutDays,
    currentProfile,
    currentWorkoutLog,
    getPreviousPerformance,
    getUserPRs,
    latestPR,
    clearLatestPR,
    toggleSet,
    updateSetWeight,
    updateSetReps,
    finishWorkout,
    updateExercise,
    addExercise,
    deleteExercise,
    moveExercise,
    resetWorkoutPlan,
    startRestTimer,
    setCurrentTab,
  } = useApp();

  const activeDay = workoutDays.find((d) => d.id === activeDayId) || workoutDays[0];
  const userPRs = getUserPRs();

  // פתיחה אוטומטית של התרגיל הראשון שעדיין לא הושלם
  const [openExerciseId, setOpenExerciseId] = useState('auto');
  const [openTipId, setOpenTipId] = useState(null);
  const [showFinishedModal, setShowFinishedModal] = useState(false);

  // מצב עריכת תוכנית
  const [isEditing, setIsEditing] = useState(false);
  const [editorTarget, setEditorTarget] = useState(null); // null | { mode: 'new' } | { mode: 'edit', exercise }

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

  const handleSaveEditor = (fields) => {
    if (editorTarget?.mode === 'edit' && editorTarget.exercise) {
      updateExercise(activeDay.id, editorTarget.exercise.id, fields);
    } else {
      addExercise(activeDay.id, fields);
    }
    setEditorTarget(null);
  };

  return (
    <div className="px-4 pt-4 space-y-4 animate-fadeIn">
      {/* התראת שיא אישי חדש (PR) */}
      {latestPR && (
        <div className="card border-accent/60 bg-accent/15 p-4 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent text-on-accent flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-base font-bold text-white">שיא אישי חדש! 🏆</div>
              <div className="text-sm text-slate-200">
                {latestPR.exerciseName}: <b>{latestPR.weight} ק״ג</b>{' '}
                <span className="text-accent font-semibold">
                  (+{(latestPR.weight - latestPR.prevWeight).toFixed(1).replace(/\.0$/, '')} ק״ג)
                </span>
              </div>
            </div>
          </div>
          <button onClick={clearLatestPR} className="p-1.5 text-muted hover:text-white" aria-label="סגור">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* בורר יום אימון A / B / C */}
      <div className="grid grid-cols-3 gap-2 bg-surface border border-line p-1.5 rounded-2xl">
        {workoutDays.map((day) => {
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-xl transition-colors ${
              isEditing ? 'bg-accent text-on-accent' : 'bg-surface-2 text-slate-200'
            }`}
          >
            <Pencil className="w-4 h-4" />
            {isEditing ? 'סיום עריכה' : 'ערוך תוכנית'}
          </button>

          <button
            onClick={() => setCurrentTab('warmup')}
            className="flex items-center gap-1.5 text-sm font-semibold text-amber-400 px-3 py-1.5 rounded-xl bg-surface-2"
          >
            <Flame className="w-4 h-4" />
            חימום / אירובי
          </button>
        </div>

        {currentWorkoutLog.finished && !isEditing && (
          <div className="text-sm font-semibold text-accent flex items-center gap-1.5 pt-1">
            <Trophy className="w-4 h-4" />
            האימון סומן כהושלם להיום!
          </div>
        )}
      </div>

      {/* מצב עריכת תוכנית */}
      {isEditing ? (
        <div className="space-y-3">
          {activeDay.exercises.map((exercise, exIndex) => (
            <div key={exercise.id} className="card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => moveExercise(activeDay.id, exercise.id, -1)}
                    disabled={exIndex === 0}
                    className="p-1 rounded-lg bg-surface-2 disabled:opacity-30"
                    aria-label="הזז למעלה"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveExercise(activeDay.id, exercise.id, 1)}
                    disabled={exIndex === activeDay.exercises.length - 1}
                    className="p-1 rounded-lg bg-surface-2 disabled:opacity-30"
                    aria-label="הזז למטה"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="min-w-0 mr-1">
                  <div className="text-base font-bold truncate">{exercise.name}</div>
                  <div className="text-sm text-muted">
                    {exercise.sets} × {exercise.reps} · {exercise.defaultWeight} ק״ג · מנוחה {exercise.restSec || 90}ש׳
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setEditorTarget({ mode: 'edit', exercise })}
                  className="px-3 py-2 rounded-xl bg-surface-2 text-sm font-semibold"
                >
                  ערוך
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(`למחוק את "${exercise.name}" מהתוכנית?`)) {
                      deleteExercise(activeDay.id, exercise.id);
                    }
                  }}
                  className="p-2 rounded-xl bg-surface-2 text-red-400"
                  aria-label="מחק תרגיל"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          <button
            onClick={() => setEditorTarget({ mode: 'new' })}
            className="w-full py-4 rounded-2xl bg-accent text-on-accent text-base font-bold flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            הוסף תרגיל חדש ליום {activeDay.code}
          </button>

          <button
            onClick={() => {
              if (window.confirm('לשחזר את כל התוכנית לתוכנית המקורית של המאמן?')) {
                resetWorkoutPlan();
                setIsEditing(false);
              }
            }}
            className="w-full py-3 rounded-2xl border border-line text-muted text-sm font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            שחזר תוכנית מאמן מקורית
          </button>
        </div>
      ) : (
        <>
          {/* רשימת תרגילים (אקורדיון נקי) */}
          <div className="space-y-3">
            {activeDay.exercises.map((exercise, exIndex) => {
              const completedSets = currentWorkoutLog.completedSets?.[exercise.id] || [];
              const isAllDone = completedSets.length === exercise.sets;
              const isOpen = effectiveOpenId === exercise.id;
              const isTipOpen = openTipId === exercise.id;
              const prevPerf = getPreviousPerformance(exercise.id, activeDay.id);
              const pr = userPRs[exercise.id];
              const lastSetSummary = prevPerf?.sets?.[prevPerf.sets.length - 1];

              return (
                <div
                  key={exercise.id}
                  className={`card overflow-hidden transition-colors ${isAllDone ? 'border-accent/40' : ''}`}
                >
                  {/* כותרת התרגיל */}
                  <button
                    onClick={() => setOpenExerciseId(isOpen ? null : exercise.id)}
                    className="w-full p-4 flex items-center justify-between gap-3 text-right"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl text-base font-bold flex items-center justify-center shrink-0 ${
                          isAllDone ? 'bg-accent text-on-accent' : 'bg-surface-2 text-slate-200'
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
                          {pr?.weight > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-accent font-medium">שיא: {pr.weight} ק״ג</span>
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
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        {exercise.tip ? (
                          <button
                            onClick={() => setOpenTipId(isTipOpen ? null : exercise.id)}
                            className="flex items-center gap-1.5 text-sm text-muted hover:text-white"
                          >
                            <Info className="w-4 h-4 text-accent" />
                            <span>דגשי ביצוע</span>
                          </button>
                        ) : (
                          <span className="text-sm text-muted">{exercise.muscle}</span>
                        )}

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
                                isDone ? 'bg-accent/10 border-accent/40' : 'bg-surface-2/50 border-transparent'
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
                                  onChange={(e) => updateSetReps(activeDay.id, exercise.id, setIdx, e.target.value)}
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
        </>
      )}

      {/* מודאל עריכת/הוספת תרגיל */}
      {editorTarget && (
        <ExerciseEditorModal
          exercise={editorTarget.mode === 'edit' ? editorTarget.exercise : null}
          dayName={activeDay.name}
          onSave={handleSaveEditor}
          onClose={() => setEditorTarget(null)}
        />
      )}

      {/* חלונית חגיגת סיום אימון */}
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
