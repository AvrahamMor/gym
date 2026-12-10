import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { INITIAL_PROFILES, WORKOUT_DAYS, WARMUP_PLAN } from '../data/initialData';
import {
  fetchCloudState,
  syncStateToCloud,
  listenToCloudSync,
  isFirebaseActive,
  saveFirebaseConfig,
} from '../services/firebase';
import { dateKey, startOfWeekKey, timeLabel } from '../utils/date';
import confetti from 'canvas-confetti';

const AppContext = createContext();

const STORAGE_KEY = 'fitcouple_data_v1';
const TIMERS_KEY = 'fitcouple_timers_v1';
const DEFAULT_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

const TOTAL_WARMUP_SEC = WARMUP_PLAN.phases.reduce((s, p) => s + p.durationSec, 0);
const TOTAL_CARDIO_SEC = 25 * 60;

const ACCENTS = {
  avraham: { accent: '#10b981', onAccent: '#04130d' },
  babzi: { accent: '#f43f5e', onAccent: '#ffffff' },
};

const EMPTY_LOG = { completedSets: {}, weights: {}, reps: {}, finished: false };

const DEFAULT_TIMERS = {
  rest: { endAt: null, total: null },
  warmup: { running: false, endAt: null, pausedRemaining: TOTAL_WARMUP_SEC },
  cardio: { running: false, endAt: null, pausedRemaining: TOTAL_CARDIO_SEC },
};

function loadInitialTimers() {
  try {
    const saved = localStorage.getItem(TIMERS_KEY);
    if (saved) {
      const p = JSON.parse(saved);
      return {
        rest: { ...DEFAULT_TIMERS.rest, ...p.rest },
        warmup: { ...DEFAULT_TIMERS.warmup, ...p.warmup },
        cardio: { ...DEFAULT_TIMERS.cardio, ...p.cardio },
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_TIMERS;
}

function getWarmupBreakdown(totalRemainingSec) {
  const clamped = Math.max(0, Math.min(TOTAL_WARMUP_SEC, totalRemainingSec));
  if (clamped === 0) {
    return { phaseIdx: WARMUP_PLAN.phases.length - 1, phaseSecs: 0 };
  }
  let suffixSum = 0;
  for (let i = WARMUP_PLAN.phases.length - 1; i >= 0; i--) {
    const dur = WARMUP_PLAN.phases[i].durationSec;
    if (clamped <= suffixSum + dur) {
      return { phaseIdx: i, phaseSecs: clamped - suffixSum };
    }
    suffixSum += dur;
  }
  return { phaseIdx: 0, phaseSecs: WARMUP_PLAN.phases[0].durationSec };
}

function getWarmupPhaseStartRemaining(phaseIdx) {
  let sum = 0;
  for (let i = phaseIdx; i < WARMUP_PLAN.phases.length; i++) {
    sum += WARMUP_PLAN.phases[i].durationSec;
  }
  return sum;
}

let sharedAudioCtx = null;

function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
  } catch {
    // ignore audio unlock errors
  }
}

function playAlertBeep(freq = 880) {
  try {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    const osc = sharedAudioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, sharedAudioCtx.currentTime);
    osc.connect(sharedAudioCtx.destination);
    osc.start();
    osc.stop(sharedAudioCtx.currentTime + 0.35);
  } catch {
    // ignore audio error
  }
}

function extractSyncPayload(source, fallback = {}) {
  return {
    profiles: source?.profiles ?? fallback.profiles,
    workoutDays: source?.workoutDays ?? fallback.workoutDays ?? WORKOUT_DAYS,
    workoutLogs: source?.workoutLogs ?? fallback.workoutLogs,
    nutritionLogs: source?.nutritionLogs ?? fallback.nutritionLogs,
    weightLogs: source?.weightLogs ?? fallback.weightLogs,
    cardioLogs: source?.cardioLogs ?? fallback.cardioLogs,
    chatMessages: source?.chatMessages ?? fallback.chatMessages,
  };
}

function createInitialData() {
  const today = dateKey();
  return {
    profiles: INITIAL_PROFILES,
    currentUserId: 'avraham',
    apiKey: DEFAULT_API_KEY,
    workoutDays: WORKOUT_DAYS,
    workoutLogs: {},
    nutritionLogs: [],
    weightLogs: [
      { id: 'w1', userId: 'avraham', date: today, weight: INITIAL_PROFILES.avraham.currentWeight },
      { id: 'w2', userId: 'babzi', date: today, weight: INITIAL_PROFILES.babzi.currentWeight },
    ],
    cardioLogs: [],
    chatMessages: { avraham: [], babzi: [] },
  };
}

export function AppProvider({ children }) {
  // טעינת נתונים שמורים מ-localStorage
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.apiKey) parsed.apiKey = DEFAULT_API_KEY;
        return parsed;
      }
    } catch (e) {
      console.error('Failed to load storage:', e);
    }
    return createInitialData();
  });

  const [currentTab, setCurrentTabState] = useState('today');
  const [prevTab, setPrevTab] = useState('today');
  const [activeDayId, setActiveDayId] = useState(null);

  // שעונים מבוססי זמן אמת (ממשיכים לרוץ גם כשיוצאים מהאפליקציה או נועלים מסך)
  const [timers, setTimers] = useState(loadInitialTimers);
  const [now, setNow] = useState(() => Date.now());
  const timersRef = useRef(timers);
  const lastWarmupPhaseRef = useRef(0);

  const [isCloudActive] = useState(() => isFirebaseActive());
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [cloudError, setCloudError] = useState(null);
  const [latestPR, setLatestPR] = useState(null);

  const cloudReadyRef = useRef(false);
  const lastCloudJsonRef = useRef(null);
  const latestDataRef = useRef(data);

  const userId = data.currentUserId;
  const today = dateKey();

  // צבע אישי לפי המשתמש הפעיל
  useEffect(() => {
    const a = ACCENTS[userId] || ACCENTS.avraham;
    const root = document.documentElement;
    root.style.setProperty('--accent', a.accent);
    root.style.setProperty('--on-accent', a.onAccent);
  }, [userId]);

  // שמירת שעונים מקומית
  useEffect(() => {
    timersRef.current = timers;
    try {
      localStorage.setItem(TIMERS_KEY, JSON.stringify(timers));
    } catch {
      // ignore storage error
    }
  }, [timers]);

  // סנכרון השעונים לפי שעון המכשיר + רענון מיידי בחזרה לאפליקציה (visibilitychange / focus)
  const hasRunningTimer = Boolean(timers.rest.endAt || timers.warmup.running || timers.cardio.running);

  useEffect(() => {
    if (!hasRunningTimer) return undefined;

    let wakeLock = null;
    const requestWakeLock = async () => {
      try {
        if (document.visibilityState === 'visible' && navigator.wakeLock) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // ignore unsupported wake lock
      }
    };
    requestWakeLock();

    const syncClock = () => {
      const t = Date.now();
      setNow(t);
      const cur = timersRef.current;

      let nextRest = null;
      let nextWarmup = null;
      let nextCardio = null;

      if (cur.rest.endAt && cur.rest.endAt <= t) {
        playAlertBeep(880);
        nextRest = { endAt: null, total: null };
      }

      if (cur.warmup.running && cur.warmup.endAt) {
        const rem = Math.max(0, Math.ceil((cur.warmup.endAt - t) / 1000));
        const { phaseIdx } = getWarmupBreakdown(rem);
        if (rem <= 0) {
          playAlertBeep(660);
          confetti({ particleCount: 80, spread: 60 });
          nextWarmup = { running: false, endAt: null, pausedRemaining: 0 };
        } else if (phaseIdx > lastWarmupPhaseRef.current) {
          playAlertBeep(660);
        }
        lastWarmupPhaseRef.current = phaseIdx;
      }

      if (cur.cardio.running && cur.cardio.endAt && cur.cardio.endAt <= t) {
        playAlertBeep(660);
        confetti({ particleCount: 100, spread: 70 });
        nextCardio = { running: false, endAt: null, pausedRemaining: 0 };
      }

      if (nextRest || nextWarmup || nextCardio) {
        setTimers((prev) => ({
          rest: nextRest || prev.rest,
          warmup: nextWarmup || prev.warmup,
          cardio: nextCardio || prev.cardio,
        }));
      }
    };

    const handleVisibility = () => {
      syncClock();
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    const interval = setInterval(syncClock, 500);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncClock);
    window.addEventListener('pageshow', syncClock);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncClock);
      window.removeEventListener('pageshow', syncClock);
      try {
        wakeLock?.release?.();
      } catch {
        // ignore
      }
    };
  }, [hasRunningTimer]);

  // אתחול והאזנה לסנכרון ענן בזמן אמת מ-Firebase (ללא לולאת כתיבה)
  useEffect(() => {
    if (!isFirebaseActive()) return;

    let isMounted = true;
    let unsubscribe = () => {};

    async function initCloudSync() {
      const res = await fetchCloudState();
      if (!isMounted) return;

      if (res.error) {
        setCloudError(res.error);
      } else if (res.exists && res.data) {
        const cloudPayload = extractSyncPayload(res.data, latestDataRef.current);
        lastCloudJsonRef.current = JSON.stringify(cloudPayload);
        cloudReadyRef.current = true;
        setCloudError(null);
        setData((prev) => ({ ...prev, ...cloudPayload }));
        setLastSyncTime(timeLabel());
      } else {
        const initialPayload = extractSyncPayload(latestDataRef.current);
        lastCloudJsonRef.current = JSON.stringify(initialPayload);
        cloudReadyRef.current = true;
        const writeRes = await syncStateToCloud(initialPayload);
        if (!isMounted) return;
        if (!writeRes.ok && writeRes.error) {
          setCloudError(writeRes.error);
        } else {
          setCloudError(null);
          setLastSyncTime(timeLabel());
        }
      }

      unsubscribe = listenToCloudSync(
        (cloudData) => {
          if (!isMounted) return;
          const payload = extractSyncPayload(cloudData, latestDataRef.current);
          const json = JSON.stringify(payload);
          if (json !== lastCloudJsonRef.current) {
            lastCloudJsonRef.current = json;
            setData((prev) => ({ ...prev, ...payload }));
          }
          cloudReadyRef.current = true;
          setCloudError(null);
          setLastSyncTime(timeLabel());
        },
        (errCode) => {
          if (isMounted) setCloudError(errCode);
        }
      );
    }

    initCloudSync();
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // שמירה מקומית + סנכרון לענן רק כשיש שינוי אמיתי
  useEffect(() => {
    latestDataRef.current = data;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (!isFirebaseActive() || !cloudReadyRef.current) return;

      const localPayload = extractSyncPayload(data);
      const localJson = JSON.stringify(localPayload);
      if (localJson === lastCloudJsonRef.current) return;

      lastCloudJsonRef.current = localJson;
      syncStateToCloud(localPayload).then((res) => {
        if (res.ok) {
          setCloudError(null);
          setLastSyncTime(timeLabel());
        } else if (res.error) {
          setCloudError(res.error);
        }
      });
    } catch (e) {
      console.error('Failed to save/sync storage:', e);
    }
  }, [data]);

  const currentProfile = data.profiles[userId] || INITIAL_PROFILES.avraham;

  // ---------- חישובי שעונים נוכחיים ----------

  const timerRemaining = timers.rest.endAt
    ? Math.max(0, Math.ceil((timers.rest.endAt - now) / 1000))
    : null;
  const timerTotal = timers.rest.total;
  const timerActive = Boolean(timers.rest.endAt && timerRemaining > 0);

  const warmupTotalRemaining =
    timers.warmup.running && timers.warmup.endAt
      ? Math.max(0, Math.ceil((timers.warmup.endAt - now) / 1000))
      : timers.warmup.pausedRemaining;
  const warmupRunning = Boolean(timers.warmup.running && warmupTotalRemaining > 0);
  const { phaseIdx: warmupPhaseIdx, phaseSecs: warmupPhaseSecs } = getWarmupBreakdown(warmupTotalRemaining);

  const cardioSecs =
    timers.cardio.running && timers.cardio.endAt
      ? Math.max(0, Math.ceil((timers.cardio.endAt - now) / 1000))
      : timers.cardio.pausedRemaining;
  const cardioRunning = Boolean(timers.cardio.running && cardioSecs > 0);

  // ---------- פעולות שעונים ----------

  const startRestTimer = (seconds = 90) => {
    unlockAudio();
    const t = Date.now();
    setNow(t);
    setTimers((prev) => ({
      ...prev,
      rest: { endAt: t + seconds * 1000, total: seconds },
    }));
  };

  const extendRestTimer = (addSeconds = 30) => {
    unlockAudio();
    const t = Date.now();
    setNow(t);
    setTimers((prev) => {
      const rem = prev.rest.endAt ? Math.max(0, prev.rest.endAt - t) : 0;
      return {
        ...prev,
        rest: {
          endAt: t + rem + addSeconds * 1000,
          total: (prev.rest.total || 0) + addSeconds,
        },
      };
    });
  };

  const stopRestTimer = () => {
    setTimers((prev) => ({ ...prev, rest: { endAt: null, total: null } }));
  };

  const toggleWarmup = () => {
    unlockAudio();
    const t = Date.now();
    setNow(t);
    setTimers((prev) => {
      if (prev.warmup.running && prev.warmup.endAt) {
        const rem = Math.max(0, Math.ceil((prev.warmup.endAt - t) / 1000));
        return {
          ...prev,
          warmup: { running: false, endAt: null, pausedRemaining: rem },
        };
      }
      const rem = prev.warmup.pausedRemaining > 0 ? prev.warmup.pausedRemaining : TOTAL_WARMUP_SEC;
      lastWarmupPhaseRef.current = getWarmupBreakdown(rem).phaseIdx;
      return {
        ...prev,
        warmup: { running: true, endAt: t + rem * 1000, pausedRemaining: rem },
      };
    });
  };

  const selectWarmupPhase = (idx) => {
    const rem = getWarmupPhaseStartRemaining(idx);
    lastWarmupPhaseRef.current = idx;
    setTimers((prev) => ({
      ...prev,
      warmup: { running: false, endAt: null, pausedRemaining: rem },
    }));
  };

  const nextWarmupPhase = () => {
    const t = Date.now();
    setNow(t);
    setTimers((prev) => {
      const currentRem =
        prev.warmup.running && prev.warmup.endAt
          ? Math.max(0, Math.ceil((prev.warmup.endAt - t) / 1000))
          : prev.warmup.pausedRemaining;
      const { phaseIdx } = getWarmupBreakdown(currentRem);
      if (phaseIdx < WARMUP_PLAN.phases.length - 1) {
        const nextIdx = phaseIdx + 1;
        const rem = getWarmupPhaseStartRemaining(nextIdx);
        lastWarmupPhaseRef.current = nextIdx;
        return {
          ...prev,
          warmup: prev.warmup.running
            ? { running: true, endAt: t + rem * 1000, pausedRemaining: rem }
            : { running: false, endAt: null, pausedRemaining: rem },
        };
      }
      return {
        ...prev,
        warmup: { running: false, endAt: null, pausedRemaining: 0 },
      };
    });
  };

  const resetWarmup = () => {
    lastWarmupPhaseRef.current = 0;
    setTimers((prev) => ({
      ...prev,
      warmup: { running: false, endAt: null, pausedRemaining: TOTAL_WARMUP_SEC },
    }));
  };

  const toggleCardio = () => {
    unlockAudio();
    const t = Date.now();
    setNow(t);
    setTimers((prev) => {
      if (prev.cardio.running && prev.cardio.endAt) {
        const rem = Math.max(0, Math.ceil((prev.cardio.endAt - t) / 1000));
        return {
          ...prev,
          cardio: { running: false, endAt: null, pausedRemaining: rem },
        };
      }
      const rem = prev.cardio.pausedRemaining > 0 ? prev.cardio.pausedRemaining : TOTAL_CARDIO_SEC;
      return {
        ...prev,
        cardio: { running: true, endAt: t + rem * 1000, pausedRemaining: rem },
      };
    });
  };

  const resetCardio = () => {
    setTimers((prev) => ({
      ...prev,
      cardio: { running: false, endAt: null, pausedRemaining: TOTAL_CARDIO_SEC },
    }));
  };

  // ---------- עזרי אימון ----------

  const workoutDays = data.workoutDays || WORKOUT_DAYS;

  // הסתרה אוטומטית של הודעת שיא חדש אחרי 7 שניות
  useEffect(() => {
    if (!latestPR) return undefined;
    const id = setTimeout(() => setLatestPR(null), 7000);
    return () => clearTimeout(id);
  }, [latestPR]);

  const logKey = (dayId) => `${today}_${userId}_${dayId}`;

  const finishedWorkouts = Object.entries(data.workoutLogs)
    .filter(([k, log]) => k.includes(`_${userId}_day-`) && log.finished)
    .map(([k, log]) => ({
      key: k,
      date: k.slice(0, 10),
      dayId: k.split('_').slice(-1)[0],
      finishedAt: log.finishedAt || k.slice(0, 10),
    }))
    .sort((a, b) => (a.finishedAt < b.finishedAt ? 1 : -1));

  const lastFinished = finishedWorkouts[0] || null;
  const todayFinished = finishedWorkouts.find((w) => w.date === today) || null;

  const nextDayId = (() => {
    if (todayFinished) return todayFinished.dayId;
    if (!lastFinished) return workoutDays[0].id;
    const idx = workoutDays.findIndex((d) => d.id === lastFinished.dayId);
    return workoutDays[(idx + 1) % workoutDays.length].id;
  })();

  const selectedDayId = activeDayId || nextDayId;

  const weekStart = startOfWeekKey();
  const weekWorkoutsCount = finishedWorkouts.filter((w) => w.date >= weekStart).length;
  const userCardioLogs = data.cardioLogs.filter((c) => c.userId === userId);
  const weekCardioCount = userCardioLogs.filter((c) => c.date >= weekStart).length;

  const getUserWeeklyStats = (targetUserId) => {
    const workouts = Object.entries(data.workoutLogs).filter(([k, log]) => {
      if (!log?.finished) return false;
      const parts = k.split('_');
      return parts[1] === targetUserId && parts[0] >= weekStart;
    }).length;
    const cardio = data.cardioLogs.filter(
      (c) => c.userId === targetUserId && c.date >= weekStart
    ).length;
    return { workouts, cardio };
  };

  const getUserPRs = (targetUserId = userId) => {
    const prs = {};
    Object.entries(data.workoutLogs).forEach(([k, log]) => {
      const parts = k.split('_');
      if (parts[1] !== targetUserId) return;
      const logDate = parts[0];
      const completed = log.completedSets || {};
      Object.entries(completed).forEach(([exId, setIndices]) => {
        (setIndices || []).forEach((idx) => {
          const w = Number(log.weights?.[`${exId}_${idx}`]);
          const r = log.reps?.[`${exId}_${idx}`];
          if (!w || isNaN(w) || w <= 0) return;
          const cur = prs[exId];
          if (!cur || w > cur.weight || (w === cur.weight && logDate > cur.date)) {
            prs[exId] = { weight: w, reps: r, date: logDate };
          }
        });
      });
    });
    return prs;
  };

  const getWorkoutLog = (dayId) => data.workoutLogs[logKey(dayId)] || EMPTY_LOG;
  const currentWorkoutLog = getWorkoutLog(selectedDayId);

  const getPreviousPerformance = (exerciseId, dayId) => {
    const suffix = `_${userId}_${dayId}`;
    const keys = Object.keys(data.workoutLogs)
      .filter((k) => k.endsWith(suffix) && k.slice(0, 10) < today)
      .sort()
      .reverse();

    for (const k of keys) {
      const log = data.workoutLogs[k];
      const done = log.completedSets?.[exerciseId] || [];
      if (done.length) {
        const sets = [...done]
          .sort((a, b) => a - b)
          .map((i) => ({
            weight: log.weights?.[`${exerciseId}_${i}`],
            reps: log.reps?.[`${exerciseId}_${i}`],
          }));
        return { date: k.slice(0, 10), sets };
      }
    }
    return null;
  };

  const updateTodayLog = (dayId, updater) => {
    const key = logKey(dayId);
    setData((prev) => {
      const current = prev.workoutLogs[key] || EMPTY_LOG;
      return {
        ...prev,
        workoutLogs: { ...prev.workoutLogs, [key]: updater(current) },
      };
    });
  };

  // ---------- פעולות ----------

  const setCurrentTab = (tab) => {
    setPrevTab(currentTab);
    setCurrentTabState(tab);
    window.scrollTo({ top: 0 });
  };

  const switchUser = (id) => {
    setActiveDayId(null);
    setData((prev) => ({ ...prev, currentUserId: id }));
  };

  const updateProfile = (id, updatedFields) => {
    setData((prev) => ({
      ...prev,
      profiles: { ...prev.profiles, [id]: { ...prev.profiles[id], ...updatedFields } },
    }));
  };

  const setApiKey = (key) => {
    setData((prev) => ({ ...prev, apiKey: key.trim() }));
  };

  const toggleSet = (dayId, exerciseId, setIndex, weight, reps, restSec = 90) => {
    const current = getWorkoutLog(dayId);
    const isCompleted = (current.completedSets[exerciseId] || []).includes(setIndex);
    const k = `${exerciseId}_${setIndex}`;
    const numericWeight = Number(weight) || 0;

    if (!isCompleted && numericWeight > 0) {
      const prs = getUserPRs(userId);
      const prevBest = prs[exerciseId]?.weight ?? null;
      if (prevBest !== null && prevBest > 0 && numericWeight > prevBest) {
        const dayObj = workoutDays.find((d) => d.id === dayId);
        const exName = dayObj?.exercises.find((e) => e.id === exerciseId)?.name || 'תרגיל';
        setLatestPR({
          id: Date.now(),
          exerciseId,
          exerciseName: exName,
          weight: numericWeight,
          prevWeight: prevBest,
        });
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
      }
    }

    updateTodayLog(dayId, (log) => {
      const exSets = log.completedSets[exerciseId] || [];
      return {
        ...log,
        completedSets: {
          ...log.completedSets,
          [exerciseId]: isCompleted ? exSets.filter((i) => i !== setIndex) : [...exSets, setIndex],
        },
        weights: { ...log.weights, [k]: log.weights?.[k] ?? weight },
        reps: { ...log.reps, [k]: log.reps?.[k] ?? reps },
      };
    });

    if (!isCompleted) startRestTimer(restSec);
  };

  // ---------- עריכת תוכנית האימונים ----------

  const updateWorkoutDays = (updater) => {
    setData((prev) => ({
      ...prev,
      workoutDays: updater(prev.workoutDays || WORKOUT_DAYS),
    }));
  };

  const updateExercise = (dayId, exerciseId, updates) => {
    updateWorkoutDays((days) =>
      days.map((d) =>
        d.id !== dayId
          ? d
          : {
              ...d,
              exercises: d.exercises.map((ex) => (ex.id !== exerciseId ? ex : { ...ex, ...updates })),
            }
      )
    );
  };

  const addExercise = (dayId, exercise) => {
    const newEx = {
      id: 'ex_' + Date.now(),
      name: exercise.name.trim(),
      muscle: exercise.muscle?.trim() || 'כללי',
      sets: Math.max(1, Number(exercise.sets) || 4),
      reps: String(exercise.reps || '10').trim(),
      restSec: Number(exercise.restSec) || 90,
      defaultWeight: Number(exercise.defaultWeight) || 10,
      tip: exercise.tip?.trim() || '',
    };
    updateWorkoutDays((days) =>
      days.map((d) => (d.id !== dayId ? d : { ...d, exercises: [...d.exercises, newEx] }))
    );
  };

  const deleteExercise = (dayId, exerciseId) => {
    updateWorkoutDays((days) =>
      days.map((d) =>
        d.id !== dayId ? d : { ...d, exercises: d.exercises.filter((ex) => ex.id !== exerciseId) }
      )
    );
  };

  const moveExercise = (dayId, exerciseId, direction) => {
    updateWorkoutDays((days) =>
      days.map((d) => {
        if (d.id !== dayId) return d;
        const idx = d.exercises.findIndex((ex) => ex.id === exerciseId);
        const target = idx + direction;
        if (idx < 0 || target < 0 || target >= d.exercises.length) return d;
        const copy = [...d.exercises];
        const [item] = copy.splice(idx, 1);
        copy.splice(target, 0, item);
        return { ...d, exercises: copy };
      })
    );
  };

  const resetWorkoutPlan = () => {
    setData((prev) => ({ ...prev, workoutDays: WORKOUT_DAYS }));
  };

  const updateSetWeight = (dayId, exerciseId, setIndex, weight, totalSets = 1) => {
    updateTodayLog(dayId, (log) => {
      const weights = { ...log.weights, [`${exerciseId}_${setIndex}`]: weight };
      const done = log.completedSets[exerciseId] || [];
      for (let j = setIndex + 1; j < totalSets; j++) {
        const k = `${exerciseId}_${j}`;
        if (log.weights?.[k] === undefined && !done.includes(j)) weights[k] = weight;
      }
      return { ...log, weights };
    });
  };

  const updateSetReps = (dayId, exerciseId, setIndex, reps) => {
    updateTodayLog(dayId, (log) => ({
      ...log,
      reps: { ...log.reps, [`${exerciseId}_${setIndex}`]: reps },
    }));
  };

  const finishWorkout = (dayId) => {
    updateTodayLog(dayId, (log) => ({
      ...log,
      finished: true,
      finishedAt: new Date().toISOString(),
    }));
  };

  const addMealLog = (meal) => {
    const newLog = {
      id: 'meal_' + Date.now(),
      userId,
      date: dateKey(),
      time: timeLabel(),
      ...meal,
    };
    setData((prev) => ({ ...prev, nutritionLogs: [newLog, ...prev.nutritionLogs] }));
  };

  const deleteMealLog = (id) => {
    setData((prev) => ({ ...prev, nutritionLogs: prev.nutritionLogs.filter((m) => m.id !== id) }));
  };

  const addWeightLog = (weight) => {
    const parsedWeight = parseFloat(weight);
    if (!parsedWeight || isNaN(parsedWeight)) return;
    const newLog = { id: 'weight_' + Date.now(), userId, date: dateKey(), weight: parsedWeight };
    setData((prev) => ({
      ...prev,
      weightLogs: [newLog, ...prev.weightLogs],
      profiles: {
        ...prev.profiles,
        [userId]: { ...prev.profiles[userId], currentWeight: parsedWeight },
      },
    }));
  };

  const addCardioLog = (durationMin = 25, notes = '') => {
    const newLog = { id: 'cardio_' + Date.now(), userId, date: dateKey(), durationMin, notes };
    setData((prev) => ({ ...prev, cardioLogs: [newLog, ...prev.cardioLogs] }));
  };

  const addChatMessage = (role, text, tokens = null) => {
    const msg = { id: 'msg_' + Date.now(), role, text, tokens, timestamp: new Date().toISOString() };
    setData((prev) => ({
      ...prev,
      chatMessages: {
        ...prev.chatMessages,
        [userId]: [...(prev.chatMessages?.[userId] || []), msg],
      },
    }));
  };

  const clearChat = () => {
    setData((prev) => ({
      ...prev,
      chatMessages: { ...prev.chatMessages, [userId]: [] },
    }));
  };

  const updateCloudConfig = (config) => {
    saveFirebaseConfig(config);
    window.location.reload();
  };

  const nutritionLogs = data.nutritionLogs.filter((m) => m.userId === userId);
  const todayMeals = nutritionLogs.filter((m) => m.date === today);

  return (
    <AppContext.Provider
      value={{
        profiles: data.profiles,
        currentUserId: userId,
        currentProfile,
        apiKey: data.apiKey,
        isCloudActive,
        lastSyncTime,
        cloudError,
        updateCloudConfig,

        currentTab,
        prevTab,
        setCurrentTab,

        activeDayId: selectedDayId,
        setActiveDayId,
        workoutDays,
        nextDayId,
        todayFinished,
        lastFinished,
        weekWorkoutsCount,
        weekCardioCount,
        getUserWeeklyStats,
        getUserPRs,
        latestPR,
        clearLatestPR: () => setLatestPR(null),
        getWorkoutLog,
        getPreviousPerformance,
        currentWorkoutLog,
        workoutLogs: data.workoutLogs,

        nutritionLogs,
        todayMeals,
        weightLogs: data.weightLogs.filter((w) => w.userId === userId),
        cardioLogs: userCardioLogs,
        chatMessages: data.chatMessages?.[userId] || [],

        timerRemaining,
        timerTotal,
        timerActive,
        startRestTimer,
        extendRestTimer,
        stopRestTimer,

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

        switchUser,
        updateProfile,
        setApiKey,
        toggleSet,
        updateSetWeight,
        updateSetReps,
        finishWorkout,
        updateExercise,
        addExercise,
        deleteExercise,
        moveExercise,
        resetWorkoutPlan,
        addMealLog,
        deleteMealLog,
        addWeightLog,
        addCardioLog,
        addChatMessage,
        clearChat,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
