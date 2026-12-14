export const sessions = [
  {"id": "plan", "moment": "Waking", "name": "Plan", "time": "Future", "reflection": "From the ultimate aim of Godhood, what matters this year, today and in the next hour?", "output": "One priority and a first move."},
  {"id": "see-clearly", "moment": "Midmorning", "name": "See Clearly", "time": "Present", "reflection": "What is happening within me and around me? Which assumption could be wrong?", "output": "One fact to test before continuing."},
  {"id": "master-yourself", "moment": "Midday", "name": "Learn from Everything", "time": "Past", "reflection": "What did a success, mistake, rival, stranger or observation of nature teach me today?", "output": "One lesson and a way to test it."},
  {"id": "act", "moment": "Late afternoon", "name": "Act", "time": "Present", "reflection": "What is the best move available now? Which impulse is getting in the way?", "output": "Begin that move in the final minute."},
  {"id": "review", "moment": "Before sleep", "name": "Review", "time": "Past", "reflection": "What did I expect, what happened, and what should I repeat or change tomorrow?", "output": "One rule to test tomorrow."}
] as const;

export const phases = [
  {"name": "Data", "duration": "1 minute", "start": 0, "prompt": "Notice a fact from the world and a signal from within. Separate observation from interpretation."},
  {"name": "Compute", "duration": "2 minutes", "start": 60000, "prompt": "Think it through. Compare the expected and actual outcome. What else might explain it?"},
  {"name": "Algorithm", "duration": "1 minute", "start": 180000, "prompt": "Keep, revise or test one principle. When this happens, what will I do?"},
  {"name": "Act", "duration": "1 minute", "start": 240000, "prompt": "Start the next move or give it an exact time. Choose a result you can check."}
] as const;

const sessionLength = 300000;
/** Suggested local windows. Overnight belongs to the previous evening until waking at 05:00. */
export function suggestedSession(date: Date) {
  const hour = date.getHours();
  if (hour < 5 || hour >= 21) return sessions[4];
  if (hour < 9) return sessions[0];
  if (hour < 12) return sessions[1];
  return hour < 16 ? sessions[2] : sessions[3];
}

const timerKey = 'solism.practice.timer.v1';
type SessionId = typeof sessions[number]['id'];
type TimerStatus = 'ready' | 'running' | 'paused' | 'complete';
type Snapshot = { id: SessionId; status: TimerStatus; elapsed: number; savedAt: number };
type TabStore = Pick<Storage, 'getItem' | 'setItem'>;

export function readTimer(store: TabStore | null): Snapshot | null {
  try {
    const record = JSON.parse(store?.getItem(timerKey) ?? 'null');
    if (!record || !sessions.some(s => s.id === record.id) ||
        !['ready', 'running', 'paused', 'complete'].includes(record.status) ||
        !Number.isFinite(record.elapsed) || record.elapsed < 0 || record.elapsed > sessionLength ||
        !Number.isFinite(record.savedAt) || record.savedAt < 0) return null;
    return record;
  } catch { return null; }
}

export function saveTimer(store: TabStore | null, record: Snapshot) {
  try { store?.setItem(timerKey, JSON.stringify(record)); } catch { /* Timer remains usable in memory. */ }
}

export function phaseAt(elapsed: number) {
  return phases.reduce((current, phase) => elapsed >= phase.start ? phase : current, phases[0] as typeof phases[number]);
}

export class SessionTimer {
  status: TimerStatus = 'ready';
  private elapsedBeforeStart = 0;
  private startedAt = 0;
  elapsed(now: number) {
    const delta = this.status === 'running' ? Math.max(0, now - this.startedAt) : 0;
    return Math.min(sessionLength, this.elapsedBeforeStart + delta);
  }
  sample(now: number) {
    const elapsed = this.elapsed(now);
    if (elapsed >= sessionLength) {
      this.elapsedBeforeStart = sessionLength;
      this.status = 'complete';
    }
    return { elapsed, secondsLeft: Math.ceil((sessionLength - elapsed) / 1000), phase: phaseAt(elapsed) };
  }
  start(now: number) {
    if (this.status !== 'ready' && this.status !== 'paused') return;
    this.startedAt = now;
    this.status = 'running';
  }
  pause(now: number) {
    if (this.status !== 'running') return;
    this.elapsedBeforeStart = this.sample(now).elapsed;
    if (this.elapsedBeforeStart < sessionLength) this.status = 'paused';
  }
  restore(record: Snapshot, now: number, wallTime: number) {
    // During a visit, count monotonic time. Across page loads use the saved elapsed time
    // plus the time spent away, clamping backwards clock adjustments to zero.
    const timeAway = record.status === 'running' ? Math.max(0, wallTime - record.savedAt) : 0;
    this.elapsedBeforeStart = Math.min(sessionLength, record.elapsed + timeAway);
    this.startedAt = now;
    this.status = this.elapsedBeforeStart >= sessionLength ? 'complete' : record.status;
  }
  reset() {
    this.elapsedBeforeStart = 0;
    this.status = 'ready';
  }
}

export function localDay(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export const markKey = 'solism.practice.checkmarks.v1';
type LocalStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function readMarks(store: LocalStore | null, day: string): Set<string> | null {
  try {
    if (!store) return null;
    let raw = store.getItem(markKey);
    // Another tab may have replaced a damaged or expired record during cleanup.
    // Read its replacement before merging local edits. Defer a write if storage keeps changing.
    for (let attempt = 0; attempt < 2; attempt++) {
      if (raw === null) return new Set();
      let entry;
      try { entry = JSON.parse(raw); } catch { /* Discard a damaged entry below. */ }
      if (entry?.day === day && Array.isArray(entry.ids)) {
        return new Set(entry.ids.filter((id: unknown) => sessions.some(session => session.id === id)));
      }
      const latest = store.getItem(markKey);
      if (latest === raw) {
        store.removeItem(markKey);
        return new Set();
      }
      raw = latest;
    }
    return null;
  } catch { return null; }
}

export function saveMarks(store: LocalStore | null, day: string, ids: Set<string>) {
  try {
    if (!store) return false;
    if (ids.size) store.setItem(markKey, JSON.stringify({ day, ids: [...ids] }));
    else store.removeItem(markKey);
    return true;
  } catch { return false; }
}
