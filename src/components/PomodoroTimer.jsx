import { useState, useEffect, useRef, useCallback } from 'react';
import './PomodoroTimer.css';

// --- Audio Engine ---
function createAudioEngine() {
  let ctx = null;
  let noiseNode = null;
  let gainNode = null;
  let noiseType = 'brown';

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  function generateBrownNoise(audioCtx) {
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 3.5;
    }
    return buffer;
  }

  function generateWhiteNoise(audioCtx) {
    const bufferSize = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function startNoise(type = 'brown', volume = 0.3) {
    stopNoise();
    noiseType = type;
    const audioCtx = getCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const buffer = type === 'white' ? generateWhiteNoise(audioCtx) : generateBrownNoise(audioCtx);
    noiseNode = audioCtx.createBufferSource();
    noiseNode.buffer = buffer;
    noiseNode.loop = true;

    gainNode = audioCtx.createGain();
    gainNode.gain.value = volume;

    if (type === 'rain') {
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 600;
      noiseNode.connect(filter);
      filter.connect(gainNode);
    } else {
      noiseNode.connect(gainNode);
    }

    gainNode.connect(audioCtx.destination);
    noiseNode.start();
  }

  function stopNoise() {
    if (noiseNode) {
      try { noiseNode.stop(); } catch (e) {}
      noiseNode = null;
    }
  }

  function setVolume(vol) {
    if (gainNode) gainNode.gain.value = vol;
  }

  function playCompletionChime() {
    const audioCtx = getCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, audioCtx.currentTime + i * 0.18);
      gain.gain.linearRampToValueAtTime(0.25, audioCtx.currentTime + i * 0.18 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.18 + 1.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + i * 0.18);
      osc.stop(audioCtx.currentTime + i * 0.18 + 1.2);
    });
  }

  return { startNoise, stopNoise, setVolume, playCompletionChime };
}

const audioEngine = createAudioEngine();

// --- Timer Config ---
const MODES = {
  pomodoro: { label: 'Focus', defaultMinutes: 25, color: '#c8a97e' },
  short:    { label: 'Short Break', defaultMinutes: 5, color: '#7eb5c8' },
  long:     { label: 'Long Break', defaultMinutes: 15, color: '#a97ec8' },
};

const RADIUS = 120;
const STROKE = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function PomodoroTimer({ settings, onSessionComplete }) {
  const [mode, setMode] = useState('pomodoro');
  const [timeLeft, setTimeLeft] = useState(settings.pomodoro * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsToday, setSessionsToday] = useState(0);
  const intervalRef = useRef(null);
  const totalTime = useRef(settings.pomodoro * 60);

  useEffect(() => {
    const mins = mode === 'pomodoro' ? settings.pomodoro : mode === 'short' ? settings.short : settings.long;
    totalTime.current = mins * 60;
    setTimeLeft(mins * 60);
    setIsRunning(false);
    clearInterval(intervalRef.current);
  }, [mode, settings]);

  const handleComplete = useCallback(() => {
    setIsRunning(false);
    clearInterval(intervalRef.current);
    audioEngine.playCompletionChime();
    if (mode === 'pomodoro') {
      const next = sessionsToday + 1;
      setSessionsToday(next);
      onSessionComplete();
    }
  }, [mode, sessionsToday, onSessionComplete]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning, handleComplete]);

  const toggle = () => {
    if (typeof window !== 'undefined') {
      // Resume audio context on first user interaction
      try { window._pomodoroAudioCtx?.resume(); } catch (e) {}
    }
    setIsRunning(r => !r);
  };

  const reset = () => {
    setIsRunning(false);
    clearInterval(intervalRef.current);
    const mins = mode === 'pomodoro' ? settings.pomodoro : mode === 'short' ? settings.short : settings.long;
    setTimeLeft(mins * 60);
  };

  const skip = () => {
    const order = ['pomodoro', 'short', 'long'];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    setMode(next);
  };

  const progress = totalTime.current > 0 ? timeLeft / totalTime.current : 0;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const minutes = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const seconds = String(timeLeft % 60).padStart(2, '0');
  const modeColor = MODES[mode].color;

  return (
    <div className="timer-panel">
      {/* Mode tabs */}
      <div className="mode-tabs">
        {Object.entries(MODES).map(([key, { label }]) => (
          <button
            key={key}
            className={`mode-tab ${mode === key ? 'active' : ''}`}
            onClick={() => setMode(key)}
            style={mode === key ? { '--tab-color': MODES[key].color } : {}}
          >
            {label}
          </button>
        ))}
      </div>

      {/* SVG Ring Timer */}
      <div className="ring-wrapper">
        <svg viewBox="0 0 280 280" className="timer-svg">
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* Background ring */}
          <circle
            cx="140" cy="140" r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={STROKE}
          />
          {/* Progress arc */}
          <circle
            cx="140" cy="140" r={RADIUS}
            fill="none"
            stroke={modeColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 140 140)"
            filter="url(#glow)"
            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s ease' }}
          />
          {/* Pulse dot */}
          {isRunning && (
            <circle
              cx={140 + RADIUS * Math.cos((-90 + (1 - progress) * 360) * Math.PI / 180)}
              cy={140 + RADIUS * Math.sin((-90 + (1 - progress) * 360) * Math.PI / 180)}
              r="5"
              fill={modeColor}
              filter="url(#glow)"
            />
          )}
        </svg>

        <div className="timer-display">
          <div className="timer-time">{minutes}:{seconds}</div>
          <div className="timer-mode-label">{MODES[mode].label}</div>
          <div className="sessions-dot-row">
            {Array.from({ length: 4 }).map((_, i) => (
              <span
                key={i}
                className="session-dot"
                style={{ background: i < (sessionsToday % 4) ? modeColor : 'rgba(255,255,255,0.15)' }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="timer-controls">
        <button className="ctrl-btn secondary" onClick={reset} title="Reset">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 .49-3.61" />
          </svg>
        </button>

        <button
          className="ctrl-btn primary"
          onClick={toggle}
          style={{ '--btn-color': modeColor }}
        >
          {isRunning ? (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5,3 19,12 5,21" />
            </svg>
          )}
        </button>

        <button className="ctrl-btn secondary" onClick={skip} title="Skip">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polygon points="5,4 15,12 5,20" />
            <line x1="19" y1="5" x2="19" y2="19" />
          </svg>
        </button>
      </div>
    </div>
  );
}
