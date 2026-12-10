import React from 'react';
import { useApp } from '../context/AppContext';
import { greeting, hebrewDate } from '../utils/date';
import {
  Dumbbell,
  Flame,
  Activity,
  Utensils,
  Scale,
  MessageCircle,
  ChevronLeft,
  CheckCircle2,
  Users,
} from 'lucide-react';

function ProgressBar({ value, max, colorClass = 'bg-accent' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2.5 bg-surface-2 rounded-full overflow-hidden">
      <div className={`h-full ${colorClass} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function TodayTab() {
  const {
    currentProfile,
    currentUserId,
    workoutDays,
    nextDayId,
    todayFinished,
    getWorkoutLog,
    weekWorkoutsCount,
    weekCardioCount,
    getUserWeeklyStats,
    todayMeals,
    setActiveDayId,
    setCurrentTab,
  } = useApp();

  const name = currentUserId === 'babzi' ? 'באבזי' : 'אברהם';
  const day = workoutDays.find((d) => d.id === nextDayId) || workoutDays[0];
  const log = getWorkoutLog(day.id);
  const totalSets = day.exercises.reduce((s, e) => s + e.sets, 0);
  const doneSets = day.exercises.reduce((s, e) => s + (log.completedSets?.[e.id]?.length || 0), 0);
  const started = doneSets > 0 && !todayFinished;

  const calories = todayMeals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
  const protein = todayMeals.reduce((s, m) => s + (Number(m.protein) || 0), 0);
  const toGoal = (currentProfile.currentWeight - currentProfile.targetWeight).toFixed(1);

  const avrahamStats = getUserWeeklyStats('avraham');
  const babziStats = getUserWeeklyStats('babzi');
  const coupleTotalSessions =
    avrahamStats.workouts + avrahamStats.cardio + babziStats.workouts + babziStats.cardio;

  const openWorkout = () => {
    setActiveDayId(day.id);
    setCurrentTab('workout');
  };

  return (
    <div className="px-4 pt-5 space-y-4 animate-fadeIn">
      {/* ברכה */}
      <div>
        <p className="text-muted text-[15px]">{hebrewDate()}</p>
        <h1 className="text-[28px] font-bold leading-tight mt-0.5">
          {greeting()}, {name}
        </h1>
      </div>

      {/* האימון של היום */}
      <div className="card p-5">
        <div className="flex items-center gap-2 text-muted text-sm font-medium mb-3">
          <Dumbbell className="w-4 h-4" />
          {todayFinished ? 'האימון של היום' : started ? 'אימון בתהליך' : 'האימון הבא שלך'}
        </div>

        {todayFinished ? (
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-10 h-10 text-accent shrink-0" />
            <div>
              <div className="text-xl font-bold">כל הכבוד, סיימת!</div>
              <div className="text-muted text-[15px]">{day.name}</div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-accent text-on-accent text-xl font-bold flex items-center justify-center shrink-0">
                {day.code}
              </span>
              <div>
                <div className="text-xl font-bold">{day.shortName}</div>
                <div className="text-muted text-[15px]">
                  {day.exercises.length} תרגילים · {totalSets} סטים
                </div>
              </div>
            </div>

            {started && (
              <div className="mt-4 space-y-1.5">
                <ProgressBar value={doneSets} max={totalSets} />
                <div className="text-sm text-muted">
                  {doneSets} מתוך {totalSets} סטים
                </div>
              </div>
            )}

            <button
              onClick={openWorkout}
              className="mt-5 w-full py-4 rounded-2xl bg-accent text-on-accent text-lg font-bold active:scale-[0.98] transition-transform"
            >
              {started ? 'המשך אימון' : 'התחל אימון'}
            </button>
            <button
              onClick={() => setCurrentTab('warmup')}
              className="mt-2 w-full py-3 rounded-2xl bg-surface-2 text-[15px] font-semibold flex items-center justify-center gap-2"
            >
              <Flame className="w-5 h-5 text-amber-400" />
              חימום 10 דקות לפני
            </button>
          </>
        )}
      </div>

      {/* השבוע שלי */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setCurrentTab('workout')} className="card p-4 text-right">
          <div className="flex items-center gap-2 text-muted text-sm font-medium">
            <Dumbbell className="w-4 h-4" />
            אימוני כוח השבוע
          </div>
          <div className="text-3xl font-bold mt-2">
            {weekWorkoutsCount}
            <span className="text-lg text-muted font-medium"> / 3</span>
          </div>
        </button>
        <button onClick={() => setCurrentTab('warmup')} className="card p-4 text-right">
          <div className="flex items-center gap-2 text-muted text-sm font-medium">
            <Activity className="w-4 h-4" />
            אירובי השבוע
          </div>
          <div className="text-3xl font-bold mt-2">
            {weekCardioCount}
            <span className="text-lg text-muted font-medium"> / 3</span>
          </div>
        </button>
      </div>

      {/* סיכום זוגי שבועי - יחד השבוע */}
      <div className="card p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-muted text-sm font-medium">
            <Users className="w-4 h-4" />
            יחד השבוע
          </div>
          <span className="text-sm font-semibold text-accent">
            {coupleTotalSessions > 0 ? `${coupleTotalSessions} אימונים משותפים` : 'מתחילים שבוע חדש'}
          </span>
        </div>

        <div className="space-y-3">
          {/* אברהם */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[15px]">
              <span className="font-bold">אברהם</span>
              <span className="text-sm text-muted tabular-nums">
                כוח <b className="text-white">{avrahamStats.workouts}/3</b> · אירובי{' '}
                <b className="text-white">{avrahamStats.cardio}/3</b>
              </span>
            </div>
            <ProgressBar
              value={Math.min(3, avrahamStats.workouts) + Math.min(3, avrahamStats.cardio)}
              max={6}
              colorClass="bg-emerald-500"
            />
          </div>

          {/* באבזי */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[15px]">
              <span className="font-bold">באבזי ❤️</span>
              <span className="text-sm text-muted tabular-nums">
                כוח <b className="text-white">{babziStats.workouts}/3</b> · אירובי{' '}
                <b className="text-white">{babziStats.cardio}/3</b>
              </span>
            </div>
            <ProgressBar
              value={Math.min(3, babziStats.workouts) + Math.min(3, babziStats.cardio)}
              max={6}
              colorClass="bg-rose-500"
            />
          </div>
        </div>
      </div>

      {/* תזונה היום */}
      <button onClick={() => setCurrentTab('nutrition')} className="card p-5 w-full text-right block">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-muted text-sm font-medium">
            <Utensils className="w-4 h-4" />
            תזונה היום
          </div>
          <span className="text-accent text-[15px] font-semibold flex items-center">
            הוסף ארוחה
            <ChevronLeft className="w-4 h-4" />
          </span>
        </div>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-[15px] mb-1.5">
              <span>קלוריות</span>
              <span className="tabular-nums">
                <b>{calories}</b>
                <span className="text-muted"> / {currentProfile.targetCalories}</span>
              </span>
            </div>
            <ProgressBar value={calories} max={currentProfile.targetCalories} />
          </div>
          <div>
            <div className="flex justify-between text-[15px] mb-1.5">
              <span>חלבון</span>
              <span className="tabular-nums">
                <b>{protein}</b>
                <span className="text-muted"> / {currentProfile.targetProtein} ג׳</span>
              </span>
            </div>
            <ProgressBar value={protein} max={currentProfile.targetProtein} />
          </div>
        </div>
      </button>

      {/* משקל + מאמן */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setCurrentTab('progress')} className="card p-4 text-right">
          <div className="flex items-center gap-2 text-muted text-sm font-medium">
            <Scale className="w-4 h-4" />
            משקל
          </div>
          <div className="text-3xl font-bold mt-2 tabular-nums">
            {currentProfile.currentWeight}
            <span className="text-lg text-muted font-medium"> ק״ג</span>
          </div>
          <div className="text-sm text-muted mt-1">
            {Number(toGoal) > 0 ? `עוד ${toGoal} ק״ג ליעד` : 'הגעת ליעד! 🎉'}
          </div>
        </button>
        <button onClick={() => setCurrentTab('coach')} className="card p-4 text-right">
          <div className="flex items-center gap-2 text-muted text-sm font-medium">
            <MessageCircle className="w-4 h-4" />
            המאמן
          </div>
          <div className="text-lg font-bold mt-2 leading-snug">יש שאלה? דבר איתי</div>
          <div className="text-sm text-accent font-semibold mt-1">פתח צ׳אט</div>
        </button>
      </div>
    </div>
  );
}
