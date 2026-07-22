import { useMemo } from 'react';
import './StatsPanel.css';

function getDateKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().slice(0, 10);
}

function getDayLabel(offset) {
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Yest';
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toLocaleDateString('en', { weekday: 'short' });
}

export default function StatsPanel({ history }) {
  // Build 7-day chart data
  const chartData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const key = getDateKey(6 - i);
      const count = history[key] || 0;
      return { label: getDayLabel(6 - i), count, key };
    });
  }, [history]);

  const maxCount = Math.max(...chartData.map(d => d.count), 4);

  const totalPomodoros = Object.values(history).reduce((a, b) => a + b, 0);
  const totalMinutes = totalPomodoros * 25;
  const todayCount = history[getDateKey(0)] || 0;
  const streak = useMemo(() => {
    let s = 0;
    for (let i = 0; i < 30; i++) {
      if ((history[getDateKey(i)] || 0) > 0) s++;
      else break;
    }
    return s;
  }, [history]);

  return (
    <div className="stats-panel">
      {/* Stat cards row */}
      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-value">{todayCount}</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{totalPomodoros}</div>
          <div className="stat-label">Total 🍅</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</div>
          <div className="stat-label">Focus Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">🔥 {streak}</div>
          <div className="stat-label">Day Streak</div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="chart-section">
        <div className="chart-title">Last 7 Days</div>
        <div className="bar-chart">
          {chartData.map(({ label, count }) => (
            <div key={label} className="bar-col">
              <div className="bar-count">{count > 0 ? count : ''}</div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ height: `${maxCount > 0 ? (count / maxCount) * 100 : 0}%` }}
                />
              </div>
              <div className="bar-label">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Motivational quote */}
      <div className="quote-section">
        <blockquote>
          "The secret of getting ahead is getting started."
          <footer>— Mark Twain</footer>
        </blockquote>
      </div>
    </div>
  );
}
