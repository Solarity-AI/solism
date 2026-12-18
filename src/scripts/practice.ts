import { replaceHistory } from '../lib/history';
import { SessionTimer, sessions, phases, localDay, readMarks, saveMarks, markKey, readTimer, saveTimer } from '../lib/practice';

const timer = new SessionTimer();
const select = document.querySelector<HTMLSelectElement>('#session')!;
const title = document.querySelector<HTMLElement>('#session-title')!;
const moment = document.querySelector<HTMLElement>('#session-moment')!;
const reflection = document.querySelector<HTMLElement>('#reflection')!;
const output = document.querySelector<HTMLElement>('#session-output')!;
const clock = document.querySelector<HTMLElement>('#clock')!;
const clockProgress = document.querySelector<HTMLProgressElement>('#clock-progress');
const phaseLabel = document.querySelector<HTMLElement>('#phase-name')!;
const phasePrompt = document.querySelector<HTMLElement>('#phase-prompt')!;
const toggle = document.querySelector<HTMLButtonElement>('#timer-toggle')!;
const reset = document.querySelector<HTMLButtonElement>('#timer-reset')!;
const mark = document.querySelector<HTMLInputElement>('#mark')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-marks')!;
const storageNote = document.querySelector<HTMLElement>('#storage-note')!;
const phaseItems = [...document.querySelectorAll<HTMLElement>('[data-phase]')];
const sessionMarks = [...document.querySelectorAll<HTMLElement>('[data-session-mark]')];
const requested = new URL(location.href).searchParams.get('session');
let tab: Storage | null = null;
try { tab = window.sessionStorage; } catch { /* Private or restricted storage. */ }
const saved = readTimer(tab);
const selectedId = requested ?? saved?.id;
let selected = sessions.find(s => s.id === selectedId) ?? sessions[0];
let store: Storage | null = null;
let today = localDay(new Date());
let marks = new Set<string>();
const pendingMarks = new Map<string, boolean>();
let pendingClear = false;
let interval: number | undefined;

function renderMarks() {
  mark.checked = marks.has(selected.id);
  if (marks.size === 0 && document.activeElement === clear) mark.focus();
  clear.disabled = marks.size === 0;
  for (const item of sessionMarks) item.hidden = !marks.has(item.dataset.sessionMark!);
}
function syncDay() {
  const day = localDay(new Date());
  if (day !== today) {
    today = day;
    marks.clear();
    pendingMarks.clear();
    pendingClear = false;
    syncMarks();
  }
}
function syncMarks(save = false) {
  try { store ??= window.localStorage; } catch { /* Retry on the next sync while keeping edits in memory. */ }
  const stored = readMarks(store, today);
  if (stored !== null) marks = stored;
  if (pendingClear) marks.clear();
  for (const [id, checked] of pendingMarks) {
    if (checked) marks.add(id);
    else marks.delete(id);
  }
  // Apply local edits on top of the latest readable snapshot before saving.
  if (save && stored !== null && saveMarks(store, today, marks)) {
    pendingMarks.clear();
    pendingClear = false;
  }
  setText(storageNote, stored === null || pendingClear || pendingMarks.size
    ? 'Storage is unavailable. Checkmarks last while this page is open.'
    : 'Optional checkmarks stay on this device for your local day.');
  renderMarks();
}
function setText(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}
function render() {
  syncDay();
  const state = timer.sample(performance.now());
  const complete = timer.status === 'complete';
  setText(clock, String(Math.floor(state.secondsLeft / 60)).padStart(2, '0') + ':' + String(state.secondsLeft % 60).padStart(2, '0'));
  if (clockProgress) clockProgress.value = Math.max(0, 300 - state.secondsLeft);
  const phaseNumber = phases.findIndex(phase => phase.name === state.phase.name) + 1;
  const phaseText = `Phase ${phaseNumber} of ${phases.length} · ${state.phase.name}`;
  const label = complete ? 'Session complete' : timer.status === 'paused' ? `Paused · ${phaseText}` : phaseText;
  setText(phaseLabel, label);
  setText(phasePrompt, complete ? selected.output : state.phase.prompt);
  for (const item of phaseItems) {
    const current = !complete && item.dataset.phase === state.phase.name;
    if (current && !item.hasAttribute('aria-current')) item.setAttribute('aria-current', 'step');
    if (!current) item.removeAttribute('aria-current');
  }
  setText(toggle, ({ready:'Start', running:'Pause', paused:'Resume', complete:'Start again'})[timer.status]);
  if (timer.status === 'ready' && document.activeElement === reset) toggle.focus();
  reset.disabled = timer.status === 'ready';
  if (complete && interval !== undefined) {
    window.clearInterval(interval);
    interval = undefined;
  }
}
function stopInterval() {
  window.clearInterval(interval);
  interval = undefined;
}
function checkpoint() {
  saveTimer(tab, { id: selected.id, status: timer.status, elapsed: timer.elapsed(performance.now()), savedAt: Date.now() });
}
function selectSession(restore = false) {
  select.value = selected.id;
  title.textContent = selected.name;
  moment.textContent = selected.moment + " · " + selected.time;
  reflection.textContent = selected.reflection;
  output.textContent = selected.output;
  timer.reset();
  stopInterval();
  if (restore && saved?.id === selected.id) {
    timer.restore(saved, performance.now(), Date.now());
    if (timer.status === 'running') interval = window.setInterval(render, 250);
  }
  render();
  renderMarks();
}
function chooseSession(id: string, fromList = false) {
  const next = sessions.find(candidate => candidate.id === id) ?? sessions[0];
  if (next !== selected) {
    selected = next;
    selectSession();
  }
  const url = new URL(location.href);
  url.searchParams.set('session', selected.id);
  if (fromList) url.hash = 'timer';
  replaceHistory(null, url);
  checkpoint();
}
select.addEventListener('change', () => chooseSession(select.value));
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-select-session]')) {
  button.addEventListener('click', () => {
    chooseSession(button.dataset.selectSession!, true);
    select.focus({ preventScroll: true });
    document.getElementById('timer')!.scrollIntoView();
  });
}
toggle.addEventListener('click', () => {
  const wasRunning = timer.status === 'running';
  timer.sample(performance.now());
  if (wasRunning && timer.status === 'complete') {
    render();
    return;
  }
  if (timer.status === 'running') {
    timer.pause(performance.now());
    stopInterval();
  } else {
    if (timer.status === 'complete') timer.reset();
    timer.start(performance.now());
    stopInterval();
    interval = window.setInterval(render, 250);
  }
  render();
  checkpoint();
});
reset.addEventListener('click', () => { timer.reset(); stopInterval(); render(); checkpoint(); });
mark.addEventListener('change', () => {
  const checked = mark.checked;
  syncDay();
  pendingMarks.set(selected.id, checked);
  syncMarks(true);
});
clear.addEventListener('click', () => {
  syncDay();
  pendingMarks.clear();
  pendingClear = true;
  syncMarks(true);
});
window.addEventListener('storage', event => {
  if (event.storageArea === store && (event.key === null || event.key === markKey)) {
    syncDay();
    syncMarks();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) checkpoint(); else render(); });
window.addEventListener('pagehide', checkpoint);
window.addEventListener('focus', render);
window.setInterval(syncDay, 1000);
syncMarks();
selectSession(true);
checkpoint();
document.querySelectorAll<HTMLElement>('[data-enhanced]').forEach(node => { node.hidden = false; });
