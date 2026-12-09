import React from 'react';
import { useApp } from '../context/AppContext';
import { Settings, Cloud, CloudOff } from 'lucide-react';

export function Header() {
  const {
    currentUserId,
    switchUser,
    profiles,
    setCurrentTab,
    currentTab,
    prevTab,
    isCloudActive,
    cloudError,
  } = useApp();

  const users = [profiles.avraham, profiles.babzi];

  return (
    <header
      className="sticky top-0 z-40 bg-[#0b0f17]/90 backdrop-blur-xl border-b border-line px-4"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="max-w-xl mx-auto h-16 flex items-center justify-between gap-3">
        {/* בורר משתמש */}
        <div className="flex items-center bg-surface border border-line rounded-full p-1">
          {users.map((u) => {
            const active = currentUserId === u.id;
            return (
              <button
                key={u.id}
                onClick={() => !active && switchUser(u.id)}
                className={`px-4 py-2 rounded-full text-[15px] font-semibold transition-colors ${
                  active ? 'bg-accent text-on-accent' : 'text-muted'
                }`}
              >
                {u.id === 'babzi' ? 'באבזי' : 'אברהם'}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          {isCloudActive && (
            <button
              onClick={() => setCurrentTab('settings')}
              className={`p-2 ${cloudError ? 'text-red-400' : 'text-muted'}`}
              title={cloudError ? `שגיאת סנכרון: ${cloudError}` : 'מסונכרן לענן'}
              aria-label="סטטוס סנכרון"
            >
              {cloudError ? <CloudOff className="w-5 h-5" /> : <Cloud className="w-5 h-5" />}
            </button>
          )}
          <button
            onClick={() =>
              setCurrentTab(currentTab === 'settings' ? (prevTab === 'settings' ? 'today' : prevTab) : 'settings')
            }
            className={`p-2.5 rounded-full transition-colors ${
              currentTab === 'settings' ? 'bg-surface-2 text-white' : 'text-muted'
            }`}
            aria-label="הגדרות"
          >
            <Settings className="w-6 h-6" />
          </button>
        </div>
      </div>
    </header>
  );
}
