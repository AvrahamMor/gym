// שירות סנכרון ענן בזמן אמת מבוסס Firebase Firestore
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot, getDoc } from 'firebase/firestore';

const FIREBASE_STORAGE_CONFIG_KEY = 'fitcouple_firebase_config_v1';
const CLOUD_DOC_PATH = ['couples', 'avraham_and_babzi'];

export const PERMANENT_FIRESTORE_RULES = `rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    match /couples/avraham_and_babzi {
      allow get: if true;
      allow create, update: if request.resource.data.keys().hasAll([
        'profiles',
        'workoutLogs',
        'nutritionLogs',
        'weightLogs',
        'cardioLogs',
        'chatMessages'
      ]);
      allow delete: if false;
    }
  }
}`;

/**
 * קבלת הגדרות Firebase מ-Env או מ-localStorage
 */
export function getFirebaseConfig() {
  try {
    const saved = localStorage.getItem(FIREBASE_STORAGE_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.projectId && parsed.apiKey) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error reading saved firebase config', e);
  }

  const envConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  };

  if (envConfig.projectId && envConfig.apiKey) {
    return envConfig;
  }

  return null;
}

/**
 * שמירת קונפיגורציית Firebase
 */
export function saveFirebaseConfig(config) {
  try {
    localStorage.setItem(FIREBASE_STORAGE_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Failed to save firebase config', e);
  }
}

/**
 * מחיקת קונפיגורציית Firebase
 */
export function removeFirebaseConfig() {
  try {
    localStorage.removeItem(FIREBASE_STORAGE_CONFIG_KEY);
  } catch {
    // ignore storage error
  }
}

let dbInstance = null;

/**
 * אתחול חיבור ל-Firestore
 */
export function getFirebaseDb() {
  if (dbInstance) return dbInstance;

  const config = getFirebaseConfig();
  if (!config || !config.projectId) {
    return null;
  }

  try {
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    dbInstance = getFirestore(app);
    return dbInstance;
  } catch (err) {
    console.warn('Firebase init error:', err);
    return null;
  }
}

/**
 * האם Firebase מוגדר ופעיל כעת?
 */
export function isFirebaseActive() {
  return !!getFirebaseDb();
}

/**
 * ניקוי ערכי undefined לפני כתיבה ל-Firestore
 */
function sanitizeForFirestore(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * משיכה ראשונית של המצב מהענן
 */
export async function fetchCloudState() {
  const db = getFirebaseDb();
  if (!db) return { exists: false, data: null, error: null };

  try {
    const docRef = doc(db, CLOUD_DOC_PATH[0], CLOUD_DOC_PATH[1]);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { exists: true, data: snap.data(), error: null };
    }
    return { exists: false, data: null, error: null };
  } catch (err) {
    console.warn('Cloud fetch error:', err);
    return { exists: false, data: null, error: err.code || err.message || 'unknown' };
  }
}

/**
 * שמירת מצב האפליקציה ב-Firestore בענן (מעדכן את שני האייפונים במקביל)
 */
export async function syncStateToCloud(appData) {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: null };

  try {
    const docRef = doc(db, CLOUD_DOC_PATH[0], CLOUD_DOC_PATH[1]);
    const cleanData = sanitizeForFirestore({
      ...appData,
      lastSyncedAt: new Date().toISOString(),
    });
    await setDoc(docRef, cleanData, { merge: true });
    return { ok: true, error: null };
  } catch (err) {
    console.warn('Cloud sync write error:', err);
    return { ok: false, error: err.code || err.message || 'unknown' };
  }
}

/**
 * האזנה בזמן אמת לעדכונים מהענן
 */
export function listenToCloudSync(onDataReceived, onError) {
  const db = getFirebaseDb();
  if (!db) return () => {};

  try {
    const docRef = doc(db, CLOUD_DOC_PATH[0], CLOUD_DOC_PATH[1]);
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          onDataReceived(snapshot.data());
        }
      },
      (error) => {
        console.warn('Cloud sync listen error:', error);
        if (onError) onError(error.code || error.message || 'unknown');
      }
    );
    return unsubscribe;
  } catch (err) {
    console.warn('Failed to listen to cloud sync:', err);
    return () => {};
  }
}
