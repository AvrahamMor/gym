import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { analyzeMealWithGemini } from '../services/geminiService';
import { Sparkles, Plus, Trash2, Utensils } from 'lucide-react';

const MEAL_TYPES = ['בוקר', 'צהריים', 'ערב', 'נשנוש'];

function MacroBar({ label, value, target, unit = '' }) {
  const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const left = Math.max(0, target - value);
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[15px]">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          <b>{value}</b>
          <span className="text-muted">
            {' '}
            / {target} {unit}
          </span>
        </span>
      </div>
      <div className="h-2.5 bg-surface-2 rounded-full overflow-hidden">
        <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-sm text-muted">
        נותרו {left} {unit}
      </div>
    </div>
  );
}

export function NutritionTab() {
  const { currentProfile, apiKey, todayMeals, addMealLog, deleteMealLog } = useApp();

  const totalCalories = todayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
  const totalProtein = todayMeals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0);

  const [mealLabel, setMealLabel] = useState('צהריים');
  const [mealText, setMealText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  const mealType = `ארוחת ${mealLabel}`;

  const handleAnalyze = async () => {
    if (!mealText.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    setResult(null);
    try {
      const res = await analyzeMealWithGemini({
        apiKey,
        profile: currentProfile,
        mealText,
        mealType,
      });
      setResult(res);
    } catch (err) {
      console.error('Meal analysis error:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    addMealLog({
      type: mealType,
      description: mealText,
      calories: result.estimatedCalories,
      protein: result.estimatedProtein,
      carbs: result.estimatedCarbs,
      fat: result.estimatedFat,
      score: result.healthScore,
      coachTip: result.tips,
    });
    setMealText('');
    setResult(null);
  };

  return (
    <div className="px-4 pt-4 space-y-4 animate-fadeIn">
      {/* סיכום יומי */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2 text-muted text-sm font-medium">
          <Utensils className="w-4 h-4" />
          יעדים יומיים
        </div>
        <MacroBar label="קלוריות" value={totalCalories} target={currentProfile.targetCalories} unit="קק״ל" />
        <MacroBar label="חלבון" value={totalProtein} target={currentProfile.targetProtein} unit="ג׳" />
      </div>

      {/* הוספת ארוחה */}
      <div className="card p-5 space-y-4">
        <h2 className="text-xl font-bold">מה אכלת?</h2>

        <div className="grid grid-cols-4 gap-2">
          {MEAL_TYPES.map((label) => {
            const active = mealLabel === label;
            return (
              <button
                key={label}
                onClick={() => setMealLabel(label)}
                className={`py-2.5 rounded-xl text-[15px] font-semibold transition-colors ${
                  active ? 'bg-accent text-on-accent' : 'bg-surface-2 text-muted'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <textarea
          rows="3"
          value={mealText}
          onChange={(e) => setMealText(e.target.value)}
          placeholder="לדוגמה: 2 ביצים, פרוסת לחם מלא, חצי קוטג׳ וסלט..."
          className="w-full bg-surface-2 border border-line rounded-2xl p-3.5 text-base text-white placeholder-muted focus:outline-none focus:border-accent resize-none"
        />

        <button
          onClick={handleAnalyze}
          disabled={isAnalyzing || !mealText.trim()}
          className={`w-full py-3.5 rounded-2xl text-base font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] ${
            isAnalyzing || !mealText.trim()
              ? 'bg-surface-2 text-muted cursor-not-allowed'
              : 'bg-accent text-on-accent'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          {isAnalyzing ? 'המאמן מנתח...' : 'נתח עם המאמן'}
        </button>

        {result && (
          <div className="bg-surface-2/60 border border-accent/40 rounded-2xl p-4 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between text-[15px]">
              <span className="font-bold text-accent">ציון: {result.healthScore}/10</span>
              <span className="text-muted">{mealType}</span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-surface p-2.5 rounded-xl">
                <div className="text-xs text-muted">קלוריות</div>
                <div className="text-lg font-bold tabular-nums">{result.estimatedCalories}</div>
              </div>
              <div className="bg-surface p-2.5 rounded-xl">
                <div className="text-xs text-muted">חלבון</div>
                <div className="text-lg font-bold text-accent tabular-nums">{result.estimatedProtein}ג׳</div>
              </div>
              <div className="bg-surface p-2.5 rounded-xl">
                <div className="text-xs text-muted">פחמימה</div>
                <div className="text-lg font-bold tabular-nums">{result.estimatedCarbs || 0}ג׳</div>
              </div>
              <div className="bg-surface p-2.5 rounded-xl">
                <div className="text-xs text-muted">שומן</div>
                <div className="text-lg font-bold tabular-nums">{result.estimatedFat || 0}ג׳</div>
              </div>
            </div>

            {result.tips && (
              <p className="text-[15px] leading-relaxed text-slate-200">{result.tips}</p>
            )}

            <button
              onClick={handleSave}
              className="w-full py-3.5 rounded-2xl bg-accent text-on-accent font-bold text-base flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Plus className="w-5 h-5" />
              שמור לארוחות היום
            </button>
          </div>
        )}
      </div>

      {/* ארוחות היום */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">ארוחות היום ({todayMeals.length})</h3>
          {todayMeals.length > 0 && (
            <span className="text-sm text-muted tabular-nums">
              {totalCalories} קק״ל · {totalProtein}ג׳ חלבון
            </span>
          )}
        </div>

        {todayMeals.length === 0 ? (
          <p className="text-[15px] text-muted py-4 text-center">עדיין לא נרשמו ארוחות היום</p>
        ) : (
          <div className="space-y-2.5">
            {todayMeals.map((meal) => (
              <div
                key={meal.id}
                className="bg-surface-2/60 p-3.5 rounded-2xl flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-bold">{meal.type}</span>
                    <span className="text-muted tabular-nums">{meal.time}</span>
                  </div>
                  <p className="text-[15px] text-slate-200 leading-relaxed">{meal.description}</p>
                  {meal.coachTip && <p className="text-sm text-muted">{meal.coachTip}</p>}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="text-left tabular-nums">
                    <div className="text-[15px] font-bold">{meal.calories} קק״ל</div>
                    <div className="text-sm text-accent font-semibold">{meal.protein}ג׳ חלבון</div>
                  </div>
                  <button
                    onClick={() => deleteMealLog(meal.id)}
                    className="text-muted hover:text-red-400 p-1"
                    aria-label="מחק ארוחה"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
