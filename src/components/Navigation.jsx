import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, Dumbbell, Utensils, MessageCircle, TrendingUp } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'today', label: 'היום', icon: Home },
  { id: 'workout', label: 'אימון', icon: Dumbbell, also: ['warmup'] },
  { id: 'nutrition', label: 'תזונה', icon: Utensils },
  { id: 'coach', label: 'מאמן', icon: MessageCircle },
  { id: 'progress', label: 'מדדים', icon: TrendingUp },
];

export function Navigation() {
  const { currentTab, setCurrentTab } = useApp();

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-40 bg-[#0b0f17]/95 backdrop-blur-xl border-t border-line"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="max-w-xl mx-auto h-[68px] grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = currentTab === item.id || item.also?.includes(currentTab);
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-accent' : 'text-muted'
              }`}
            >
              <Icon className="w-6 h-6" strokeWidth={active ? 2.4 : 1.8} />
              <span className={`text-xs ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
