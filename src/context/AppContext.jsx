import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { INITIAL_PROFILES, WORKOUT_DAYS } from '../data/initialData';
import {
  fetchCloudState,
  syncStateToCloud,
  listenToCloudSync,
  isFirebaseActive,
  saveFirebaseConfig,
} from '../services/firebase';
import { dateKey, startOfWeekKey, timeLabel } from '../utils/date';

const AppContext = createContext();

const STORAGE_KEY = 'fitcouple_data_v1';
const DEFAULT_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

const ACCENTS = {
  avraham: { accent: '#10b981', onAccent: '#04130d' },
  babzi: { accent: '#f43f5e', onAccent: '#ffffff' },
};

const EMPTY_LOG = { completedSets: {}, weights: {}, reps: {}, finished: false };

function extractSyncPayload(source, fallback = {}) {
  return {
    profiles: source?.profiles ?? fallback.profiles,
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

  // טיימר מנוחה גלובלי
  const [timerRemaining, setTimerRemaining] = useState(null);
  const [timerTotal, setTimerTotal] = useState(null);
  const [timerActive, setTimerActive] = useState(false);

  const [isCloudActive] = useState(() => isFirebaseActive());
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [cloudError, setCloudError] = useState(null);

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

  // שעון עצר למנוחה
  useEffect(() => {
    if (!timerActive) return undefined;
    const interval = setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          try {
            if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, audioCtx.currentTime);
            osc.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.35);
          } catch {
            // ignore audio error
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive]);

  const currentProfile = data.profiles[userId] || INITIAL_PROFILES.avraham;

  // ---------- עזרי אימון ----------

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

  // האימון הבא בתור לפי סבב A ➔ B ➔ C
  const nextDayId = (() => {
    if (todayFinished) return todayFinished.dayId;
    if (!lastFinished) return WORKOUT_DAYS[0].id;
    const idx = WORKOUT_DAYS.findIndex((d) => d.id === lastFinished.dayId);
    return WORKOUT_DAYS[(idx + 1) % WORKOUT_DAYS.length].id;
  })();

  const selectedDayId = activeDayId || nextDayId;

  const weekStart = startOfWeekKey();
  const weekWorkoutsCount = finishedWorkouts.filter((w) => w.date >= weekStart).length;
  const userCardioLogs = data.cardioLogs.filter((c) => c.userId === userId);
  const weekCardioCount = userCardioLogs.filter((c) => c.date >= weekStart).length;

  const getWorkoutLog = (dayId) => data.workoutLogs[logKey(dayId)] || EMPTY_LOG;
  const currentWorkoutLog = getWorkoutLog(selectedDayId);

  // הביצוע האחרון של תרגיל (מאימון קודם) - כדי לזכור משקלים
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

  const startRestTimer = (seconds = 90) => {
    setTimerTotal(seconds);
    setTimerRemaining(seconds);
    setTimerActive(true);
  };

  const stopRestTimer = () => {
    setTimerActive(false);
    setTimerRemaining(null);
  };

  const toggleSet = (dayId, exerciseId, setIndex, weight, reps, restSec = 90) => {
    const current = getWorkoutLog(dayId);
    const isCompleted = (current.completedSets[exerciseId] || []).includes(setIndex);
    const k = `${exerciseId}_${setIndex}`;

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

  // עדכון משקל לסט - ומעדכן גם את הסטים הבאים שעוד לא נגעו בהם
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
        nextDayId,
        todayFinished,
        lastFinished,
        weekWorkoutsCount,
        weekCardioCount,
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
        stopRestTimer,

        switchUser,
        updateProfile,
        setApiKey,
        toggleSet,
        updateSetWeight,
        updateSetReps,
        finishWorkout,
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
