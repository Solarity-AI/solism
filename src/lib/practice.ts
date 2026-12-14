export const sessions = [
  { id: 'plan', moment: 'Waking', name: 'Plan', reflection: 'What would make today worthwhile? Reserve time and choose the first move.' },
  { id: 'see-clearly', moment: 'Midmorning', name: 'See clearly', reflection: 'Which assumption is guiding me? What observation would change my mind?' },
  { id: 'master-yourself', moment: 'Midday', name: 'Master yourself', reflection: 'What am I feeling? What signal does it carry? Choose a response I can defend tomorrow.' },
  { id: 'act', moment: 'Late afternoon', name: 'Act', reflection: 'What do I already know how to do but keep postponing? Start it in the final minute.' },
  { id: 'review', moment: 'Before sleep', name: 'Review', reflection: 'Where did I err? What went well? What did I leave undone? Choose tomorrow’s correction.' },
] as const;

export const phases = [
  { name: 'Settle', duration: '1 minute', start: 0, prompt: 'Let your breathing find its own pace. Feel where your body meets the ground.' },
  { name: 'Observe', duration: '1 minute', start: 60000, prompt: 'Notice a feeling, a thought, and one detail around you. What can you actually observe?' },
  { name: 'Reflect', duration: '2 minutes', start: 120000, prompt: 'Return to the chosen reflection. Let a particular moment from your day give it shape.' },
  { name: 'Commit', duration: '1 minute', start: 240000, prompt: 'Name one action and when you will take it. Carry that decision into the rest of your day.' },
] as const;

const sessionLength = 300000;
export function phaseAt(elapsed: number) {
  return phases.reduce((current, phase) => elapsed >= phase.start ? phase : current, phases[0] as typeof phases[number]);
}

export class SessionTimer {
  status: 'ready' | 'running' | 'paused' | 'complete' = 'ready';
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
