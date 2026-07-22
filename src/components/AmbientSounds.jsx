import { useState } from 'react';
import './AmbientSounds.css';

let ctx = null;
let activeNodes = {};

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function generateBrownNoise(audioCtx, bufSize) {
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufSize; i++) {
    const w = Math.random() * 2 - 1;
    data[i] = (last + 0.02 * w) / 1.02;
    last = data[i];
    data[i] *= 3.5;
  }
  return buf;
}

function generateWhiteNoise(audioCtx, bufSize) {
  const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startSound(id, volume) {
  const audioCtx = getCtx();
  const bufSize = audioCtx.sampleRate * 2;
  const gain = audioCtx.createGain();
  gain.gain.value = volume;
  gain.connect(audioCtx.destination);

  let source = audioCtx.createBufferSource();

  if (id === 'brown') {
    source.buffer = generateBrownNoise(audioCtx, bufSize);
    source.loop = true;
    source.connect(gain);
  } else if (id === 'rain') {
    const whiteBuf = generateWhiteNoise(audioCtx, bufSize);
    source.buffer = whiteBuf;
    source.loop = true;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.5;
    source.connect(filter);
    filter.connect(gain);
  } else if (id === 'white') {
    source.buffer = generateWhiteNoise(audioCtx, bufSize);
    source.loop = true;
    source.connect(gain);
  } else if (id === 'wind') {
    const whiteBuf = generateWhiteNoise(audioCtx, bufSize);
    source.buffer = whiteBuf;
    source.loop = true;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 80;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();
    source.connect(lp);
    lp.connect(gain);
    activeNodes[id] = { source, gain, lfo };
    source.start();
    return;
  }

  source.start();
  activeNodes[id] = { source, gain };
}

function stopSound(id) {
  if (activeNodes[id]) {
    try { activeNodes[id].source.stop(); } catch (e) {}
    try { activeNodes[id].lfo?.stop(); } catch (e) {}
    delete activeNodes[id];
  }
}

function setGain(id, vol) {
  if (activeNodes[id]) activeNodes[id].gain.gain.value = vol;
}

const SOUNDS = [
  { id: 'brown', label: 'Deep Focus', description: 'Brown noise', icon: '🌊' },
  { id: 'rain',  label: 'Rain',       description: 'Rainfall ambience', icon: '🌧️' },
  { id: 'white', label: 'White Noise', description: 'Crisp white noise', icon: '📻' },
  { id: 'wind',  label: 'Gentle Wind', description: 'Slow wind sweep', icon: '🍃' },
];

export default function AmbientSounds() {
  const [active, setActive] = useState({});
  const [volumes, setVolumes] = useState({ brown: 0.3, rain: 0.25, white: 0.2, wind: 0.2 });

  const toggle = (id) => {
    if (active[id]) {
      stopSound(id);
      setActive(prev => { const n = {...prev}; delete n[id]; return n; });
    } else {
      startSound(id, volumes[id]);
      setActive(prev => ({ ...prev, [id]: true }));
    }
  };

  const handleVolume = (id, val) => {
    const vol = parseFloat(val);
    setVolumes(prev => ({ ...prev, [id]: vol }));
    if (active[id]) setGain(id, vol);
  };

  return (
    <div className="ambient-panel">
      <p className="ambient-tagline">Layer sounds to build your perfect focus environment</p>
      <div className="sound-grid">
        {SOUNDS.map(s => (
          <div key={s.id} className={`sound-card ${active[s.id] ? 'sound-on' : ''}`}>
            <div className="sound-card-top">
              <span className="sound-icon">{s.icon}</span>
              <div className="sound-info">
                <div className="sound-label">{s.label}</div>
                <div className="sound-desc">{s.description}</div>
              </div>
              <button
                className={`sound-toggle ${active[s.id] ? 'on' : ''}`}
                onClick={() => toggle(s.id)}
              >
                {active[s.id] ? (
                  <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
                )}
              </button>
            </div>
            <div className="sound-volume">
              <svg className="vol-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
              </svg>
              <input
                type="range" min="0" max="0.8" step="0.01"
                value={volumes[s.id]}
                onChange={e => handleVolume(s.id, e.target.value)}
                className="vol-slider"
                style={{ '--vol-color': active[s.id] ? '#c8a97e' : 'rgba(255,255,255,0.2)' }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
