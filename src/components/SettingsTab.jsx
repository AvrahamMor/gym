import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  getFirebaseConfig,
  removeFirebaseConfig,
  PERMANENT_FIRESTORE_RULES,
} from '../services/firebase';
import {
  Key,
  User,
  Save,
  RotateCcw,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

function ProfileForm({ currentProfile, currentUserId, updateProfile }) {
  const [name, setName] = useState(currentProfile.name);
  const [nickname, setNickname] = useState(currentProfile.nickname);
  const [height, setHeight] = useState(currentProfile.height);
  const [targetWeight, setTargetWeight] = useState(currentProfile.targetWeight);
  const [targetCalories, setTargetCalories] = useState(currentProfile.targetCalories);
  const [targetProtein, setTargetProtein] = useState(currentProfile.targetProtein);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updateProfile(currentUserId, {
      name,
      nickname,
      height: Number(height),
      targetWeight: Number(targetWeight),
      targetCalories: Number(targetCalories),
      targetProtein: Number(targetProtein),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-2 text-lg font-bold">
        <User className="w-5 h-5 text-accent" />
        פרטים ויעדים · {currentProfile.nickname}
      </div>

      <form onSubmit={handleSave} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-sm text-muted">שם מלא</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-muted">כינוי</span>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:border-accent"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-sm text-muted">גובה (ס״מ)</span>
            <input
              type="number"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-muted">משקל יעד (ק״ג)</span>
            <input
              type="number"
              step="0.5"
              value={targetWeight}
              onChange={(e) => setTargetWeight(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-muted">יעד קלוריות</span>
            <input
              type="number"
              value={targetCalories}
              onChange={(e) => setTargetCalories(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-muted">יעד חלבון (ג׳)</span>
            <input
              type="number"
              value={targetProtein}
              onChange={(e) => setTargetProtein(e.target.value)}
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 text-base tabular-nums focus:outline-none focus:border-accent"
            />
          </label>
        </div>

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-accent text-on-accent text-base font-bold flex items-center justify-center gap-2 active:scale-[0.98]"
        >
          <Save className="w-5 h-5" />
          שמור נתונים
        </button>

        {saved && <p className="text-sm text-accent font-semibold text-center">הנתונים נשמרו!</p>}
      </form>
    </div>
  );
}

export function SettingsTab() {
  const {
    apiKey,
    setApiKey,
    currentProfile,
    currentUserId,
    updateProfile,
    isCloudActive,
    lastSyncTime,
    cloudError,
    updateCloudConfig,
    prevTab,
    setCurrentTab,
  } = useApp();

  const [keyInput, setKeyInput] = useState(apiKey || '');
  const [keySaved, setKeySaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const currentFb = getFirebaseConfig() || {};
  const [fbApiKey, setFbApiKey] = useState(currentFb.apiKey || '');
  const [fbProjectId, setFbProjectId] = useState(currentFb.projectId || '');
  const [fbAuthDomain, setFbAuthDomain] = useState(currentFb.authDomain || '');
  const [fbAppId, setFbAppId] = useState(currentFb.appId || '');
  const [rawSnippet, setRawSnippet] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [rulesCopied, setRulesCopied] = useState(false);

  const handleSaveKey = (e) => {
    e.preventDefault();
    setApiKey(keyInput);
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 3000);
  };

  const handleParseSnippet = (snippet) => {
    setRawSnippet(snippet);
    try {
      const apiKeyMatch = snippet.match(/apiKey:\s*["']([^"']+)["']/);
      const projIdMatch = snippet.match(/projectId:\s*["']([^"']+)["']/);
      const authDomainMatch = snippet.match(/authDomain:\s*["']([^"']+)["']/);
      const appIdMatch = snippet.match(/appId:\s*["']([^"']+)["']/);

      if (apiKeyMatch) setFbApiKey(apiKeyMatch[1]);
      if (projIdMatch) setFbProjectId(projIdMatch[1]);
      if (authDomainMatch) setFbAuthDomain(authDomainMatch[1]);
      if (appIdMatch) setFbAppId(appIdMatch[1]);
    } catch {
      // ignore parse error
    }
  };

  const handleSaveFirebase = (e) => {
    e.preventDefault();
    if (!fbProjectId || !fbApiKey) return;
    updateCloudConfig({
      apiKey: fbApiKey.trim(),
      projectId: fbProjectId.trim(),
      authDomain: fbAuthDomain.trim() || `${fbProjectId.trim()}.firebaseapp.com`,
      storageBucket: `${fbProjectId.trim()}.firebasestorage.app`,
      messagingSenderId: '',
      appId: fbAppId.trim(),
    });
  };

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(PERMANENT_FIRESTORE_RULES);
      setRulesCopied(true);
      setTimeout(() => setRulesCopied(false), 3000);
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    if (window.confirm('לאפס את כל האימונים, הארוחות והשקילות לברירת המחדל?')) {
      localStorage.removeItem('fitcouple_data_v1');
      window.location.reload();
    }
  };

  return (
    <div className="px-4 pt-4 space-y-4 animate-fadeIn">
      <button
        onClick={() => setCurrentTab(prevTab === 'settings' ? 'today' : prevTab)}
        className="flex items-center gap-1.5 text-[15px] text-muted hover:text-white"
      >
        <ArrowRight className="w-4 h-4" />
        חזור
      </button>

      {/* פרופיל */}
      <ProfileForm
        key={currentUserId}
        currentProfile={currentProfile}
        currentUserId={currentUserId}
        updateProfile={updateProfile}
      />

      {/* סנכרון ענן */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-lg font-bold">
            <Cloud className="w-5 h-5 text-accent" />
            סנכרון ענן (Firebase)
          </div>
          <span className={`text-sm font-semibold ${isCloudActive ? 'text-accent' : 'text-muted'}`}>
            {isCloudActive ? 'מחובר' : 'מקומי'}
          </span>
        </div>

        {cloudError && (
          <div className="bg-red-950/40 border border-red-500/40 rounded-2xl p-3.5 text-sm text-red-200 flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <span>שגיאת סנכרון ({cloudError})</span>
          </div>
        )}

        {isCloudActive ? (
          <div className="space-y-2 text-[15px]">
            <div className="flex items-center gap-2 text-accent font-medium">
              <CheckCircle2 className="w-5 h-5" />
              הנתונים מסונכרנים בין האייפונים בזמן אמת
            </div>
            {lastSyncTime && <div className="text-sm text-muted">סנכרון אחרון: {lastSyncTime}</div>}
            <button
              onClick={() => {
                if (window.confirm('להתנתק מ-Firebase?')) {
                  removeFirebaseConfig();
                  window.location.reload();
                }
              }}
              className="text-sm text-red-400 underline pt-1"
            >
              נתק סנכרון מקומי
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveFirebase} className="space-y-3">
            <textarea
              rows="2"
              value={rawSnippet}
              onChange={(e) => handleParseSnippet(e.target.value)}
              placeholder="הדבק כאן את firebaseConfig..."
              className="w-full bg-surface-2 border border-line rounded-xl p-3 text-base focus:outline-none focus:border-accent"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={fbProjectId}
                onChange={(e) => setFbProjectId(e.target.value)}
                placeholder="Project ID"
                className="bg-surface-2 border border-line rounded-xl px-3 py-2.5 text-base focus:outline-none focus:border-accent"
              />
              <input
                type="text"
                value={fbApiKey}
                onChange={(e) => setFbApiKey(e.target.value)}
                placeholder="Firebase API Key"
                className="bg-surface-2 border border-line rounded-xl px-3 py-2.5 text-base focus:outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-accent text-on-accent text-base font-bold"
            >
              חבר ענן
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={() => setShowRules(!showRules)}
          className="flex items-center gap-1.5 text-sm text-muted pt-1"
        >
          <span>קוד Rules קבוע (ללא הגבלת 30 יום)</span>
          {showRules ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showRules && (
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleCopyRules}
              className="flex items-center gap-1.5 text-sm font-semibold bg-surface-2 px-3 py-2 rounded-xl"
            >
              {rulesCopied ? <Check className="w-4 h-4 text-accent" /> : <Copy className="w-4 h-4" />}
              {rulesCopied ? 'הועתק!' : 'העתק קוד Rules'}
            </button>
            <pre
              dir="ltr"
              className="text-xs text-slate-300 bg-black/40 border border-line rounded-xl p-3 overflow-x-auto"
            >
              {PERMANENT_FIRESTORE_RULES}
            </pre>
          </div>
        )}
      </div>

      {/* מפתח AI */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center gap-2 text-lg font-bold">
          <Key className="w-5 h-5 text-accent" />
          מפתח Google AI Studio
        </div>
        <form onSubmit={handleSaveKey} className="space-y-2.5">
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="הדבק מפתח API..."
              className="w-full bg-surface-2 border border-line rounded-xl px-3.5 py-2.5 pl-14 text-base focus:outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute left-3 top-2.5 text-sm text-muted"
            >
              {showKey ? 'הסתר' : 'הצג'}
            </button>
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-surface-2 text-base font-bold active:scale-[0.98]"
          >
            שמור מפתח
          </button>
          {keySaved && <p className="text-sm text-accent font-semibold text-center">המפתח נשמר!</p>}
        </form>
      </div>

      {/* איפוס */}
      <button
        onClick={handleReset}
        className="w-full py-3.5 rounded-2xl border border-red-500/30 text-red-400 text-[15px] font-semibold flex items-center justify-center gap-2"
      >
        <RotateCcw className="w-4 h-4" />
        איפוס נתוני אימונים
      </button>
    </div>
  );
}
