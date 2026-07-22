import { useState, useCallback, useEffect, Suspense, lazy } from 'react';
import PomodoroTimer from './components/PomodoroTimer';
import TaskList from './components/TaskList';
import AmbientSounds from './components/AmbientSounds';
import StatsPanel from './components/StatsPanel';
import './App.css';

// Lazy load FluidGlass (heavy 3D component)
const FluidGlass = lazy(() => import('./components/FluidGlass'));

const DEFAULT_SETTINGS = {
  pomodoro: 25,
  short: 5,
  long: 15,
};

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

const NAV_ITEMS = [
  { id: 'timer',   label: 'Timer',   icon: '⏱' },
  { id: 'tasks',   label: 'Tasks',   icon: '✅' },
  { id: 'sounds',  label: 'Sounds',  icon: '🎵' },
  { id: 'stats',   label: 'Stats',   icon: '📊' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('timer');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [showGlass, setShowGlass] = useState(false);
  const [glassMode, setGlassMode] = useState('lens');

  // Session history persisted to localStorage
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pom_history') || '{}');
    } catch { return {}; }
  });

  useEffect(() => {
    localStorage.setItem('pom_history', JSON.stringify(history));
  }, [history]);

  const handleSessionComplete = useCallback(() => {
    const today = getToday();
    setHistory(prev => ({ ...prev, [today]: (prev[today] || 0) + 1 }));
  }, []);

  return (
    <div className="app">
      {/* Ambient background orbs */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />
      <div className="bg-orb bg-orb-3" />

      {/* FluidGlass overlay */}
      {showGlass && (
        <div className="glass-overlay">
          <Suspense fallback={null}>
            <FluidGlass
              mode={glassMode}
              lensProps={{ scale: 0.25, ior: 1.15, thickness: 5, chromaticAberration: 0.08, anisotropy: 0.01 }}
            />
          </Suspense>
          <button className="glass-close" onClick={() => setShowGlass(false)}>✕ Close</button>
        </div>
      )}

      <div className="layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-dot" />
            <span className="brand-name">focus.</span>
          </div>

          <nav className="sidebar-nav">
            {NAV_ITEMS.map(item => (
              <button
                key={item.id}
                className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            {/* FluidGlass toggle */}
            <div className="glass-controls">
              <button
                className={`glass-toggle-btn ${showGlass ? 'glass-on' : ''}`}
                onClick={() => setShowGlass(v => !v)}
                title="Toggle FluidGlass effect"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 12a5 5 0 0 1 5-5M15 12a5 5 0 0 1-5 5"/></svg>
                FluidGlass
              </button>
              {showGlass && (
                <div className="glass-mode-btns">
                  {['lens','cube','bar'].map(m => (
                    <button
                      key={m}
                      className={`glass-mode-btn ${glassMode === m ? 'active' : ''}`}
                      onClick={() => setGlassMode(m)}
                    >{m}</button>
                  ))}
                </div>
              )}
            </div>

            <button className="settings-btn" onClick={() => setShowSettings(v => !v)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
              Settings
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          {/* Settings Panel */}
          {showSettings && (
            <div className="settings-panel">
              <div className="settings-header">
                <h2>Settings</h2>
                <button onClick={() => setShowSettings(false)}>✕</button>
              </div>
              <div className="settings-row">
                <label>Focus Duration</label>
                <div className="settings-control">
                  <input
                    type="range" min="1" max="60" value={settings.pomodoro}
                    onChange={e => setSettings(s => ({ ...s, pomodoro: Number(e.target.value) }))}
                  />
                  <span>{settings.pomodoro}m</span>
                </div>
              </div>
              <div className="settings-row">
                <label>Short Break</label>
                <div className="settings-control">
                  <input
                    type="range" min="1" max="30" value={settings.short}
                    onChange={e => setSettings(s => ({ ...s, short: Number(e.target.value) }))}
                  />
                  <span>{settings.short}m</span>
                </div>
              </div>
              <div className="settings-row">
                <label>Long Break</label>
                <div className="settings-control">
                  <input
                    type="range" min="1" max="60" value={settings.long}
                    onChange={e => setSettings(s => ({ ...s, long: Number(e.target.value) }))}
                  />
                  <span>{settings.long}m</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab Views */}
          <div className={`tab-view ${activeTab === 'timer' ? 'visible' : 'hidden'}`}>
            <div className="card glass-card">
              <PomodoroTimer settings={settings} onSessionComplete={handleSessionComplete} />
            </div>
          </div>

          <div className={`tab-view ${activeTab === 'tasks' ? 'visible' : 'hidden'}`}>
            <div className="card glass-card tasks-card">
              <div className="card-header">
                <h2>Task List</h2>
                <span className="card-subtitle">Plan your sessions</span>
              </div>
              <TaskList />
            </div>
          </div>

          <div className={`tab-view ${activeTab === 'sounds' ? 'visible' : 'hidden'}`}>
            <div className="card glass-card">
              <div className="card-header">
                <h2>Ambient Sounds</h2>
                <span className="card-subtitle">Pure Web Audio synthesis</span>
              </div>
              <AmbientSounds />
            </div>
          </div>

          <div className={`tab-view ${activeTab === 'stats' ? 'visible' : 'hidden'}`}>
            <div className="card glass-card">
              <div className="card-header">
                <h2>Statistics</h2>
                <span className="card-subtitle">Your focus journey</span>
              </div>
              <StatsPanel history={history} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
