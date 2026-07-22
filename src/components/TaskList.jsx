import { useState } from 'react';
import './TaskList.css';

let nextId = 1;

function TaskItem({ task, onToggle, onDelete, onSelect, isActive }) {
  return (
    <div className={`task-item ${task.done ? 'done' : ''} ${isActive ? 'task-active' : ''}`}>
      <button className="task-check" onClick={() => onToggle(task.id)}>
        {task.done ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : null}
      </button>
      <span className="task-text">{task.text}</span>
      <div className="task-pomodoros">
        {Array.from({ length: task.estimated }).map((_, i) => (
          <span key={i} className={`pom-dot ${i < task.completed ? 'filled' : ''}`}>🍅</span>
        ))}
      </div>
      <button
        className="task-select-btn"
        onClick={() => onSelect(task.id)}
        title={isActive ? 'Active task' : 'Set as active task'}
      >
        {isActive ? (
          <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="5"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/></svg>
        )}
      </button>
      <button className="task-delete" onClick={() => onDelete(task.id)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}

export default function TaskList() {
  const [tasks, setTasks] = useState([
    { id: nextId++, text: 'Morning planning session', done: false, estimated: 2, completed: 0 },
    { id: nextId++, text: 'Deep work: main project', done: false, estimated: 4, completed: 1 },
    { id: nextId++, text: 'Review emails & messages', done: true,  estimated: 1, completed: 1 },
  ]);
  const [input, setInput] = useState('');
  const [estimated, setEstimated] = useState(1);
  const [activeTask, setActiveTask] = useState(null);
  const [filter, setFilter] = useState('all');

  const addTask = () => {
    if (!input.trim()) return;
    setTasks(prev => [...prev, { id: nextId++, text: input.trim(), done: false, estimated, completed: 0 }]);
    setInput('');
    setEstimated(1);
  };

  const toggleTask = id => setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const deleteTask = id => setTasks(prev => prev.filter(t => t.id !== id));
  const selectTask = id => setActiveTask(prev => prev === id ? null : id);

  const filtered = tasks.filter(t => {
    if (filter === 'active') return !t.done;
    if (filter === 'done') return t.done;
    return true;
  });

  return (
    <div className="task-panel">
      <div className="task-filters">
        {['all', 'active', 'done'].map(f => (
          <button key={f} className={`filter-btn ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
        <span className="task-count">{tasks.filter(t => !t.done).length} remaining</span>
      </div>

      <div className="task-list">
        {filtered.length === 0 && (
          <div className="task-empty">
            <span>✨</span>
            <p>No tasks here. Add one below.</p>
          </div>
        )}
        {filtered.map(task => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={toggleTask}
            onDelete={deleteTask}
            onSelect={selectTask}
            isActive={activeTask === task.id}
          />
        ))}
      </div>

      <div className="task-add-bar">
        <input
          className="task-input"
          type="text"
          placeholder="Add a task..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addTask()}
        />
        <div className="pom-estimate">
          <span>🍅</span>
          <input
            type="number"
            min="1"
            max="8"
            value={estimated}
            onChange={e => setEstimated(Number(e.target.value))}
            className="pom-count-input"
          />
        </div>
        <button className="add-btn" onClick={addTask}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
