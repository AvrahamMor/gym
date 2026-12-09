import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { RestTimerBar } from './components/RestTimerBar';
import { TodayTab } from './components/TodayTab';
import { WorkoutTab } from './components/WorkoutTab';
import { WarmupTab } from './components/WarmupTab';
import { NutritionTab } from './components/NutritionTab';
import { CoachChatTab } from './components/CoachChatTab';
import { ProgressTab } from './components/ProgressTab';
import { SettingsTab } from './components/SettingsTab';

function MainContent() {
  const { currentTab } = useApp();

  return (
    <main className={`flex-1 w-full max-w-xl mx-auto ${currentTab === 'coach' ? '' : 'pb-nav'}`}>
      {currentTab === 'today' && <TodayTab />}
      {currentTab === 'workout' && <WorkoutTab />}
      {currentTab === 'warmup' && <WarmupTab />}
      {currentTab === 'nutrition' && <NutritionTab />}
      {currentTab === 'coach' && <CoachChatTab />}
      {currentTab === 'progress' && <ProgressTab />}
      {currentTab === 'settings' && <SettingsTab />}
    </main>
  );
}

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col">
        <Header />
        <MainContent />
        <RestTimerBar />
        <Navigation />
      </div>
    </AppProvider>
  );
}
