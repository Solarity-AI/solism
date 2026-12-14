import {
  attentionOrder, attentionSummary, colors, deleteRecords, performanceByCondition, Predictions,
  protocols, readRecords, saveRecord, stimuli, symbols,
  type LabRecord, type ProtocolId, type Rating, type Response,
} from '../lib/lab';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function button(label: string, action: () => void, quiet = false) {
  const node = element('button', label);
  node.type = 'button';
  if (quiet) node.className = 'lab-quiet';
  node.addEventListener('click', event => {
    if (node.isConnected && !node.disabled && event.detail < 2) action();
  });
  node.addEventListener('keydown', event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
  return node;
}

function download(records: LabRecord[]) {
  const link = element('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' }));
  link.href = url;
  link.download = 'solism-lab-results.json';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function inspect(record: LabRecord) {
  const details = element('details');
  const list = element('ol');
  for (const line of record.notes) list.append(element('li', line));
  details.append(element('summary', 'Inspect attempt'), element('p', record.version),
    element('p', 'Planned outcome · ' + record.outcome), element('p', new Date(record.started).toLocaleString()), list);
  return details;
}

const unavailable = 'Browser storage is unavailable or could not be read. Check this browser’s site settings.';

function showHistory(root: HTMLElement) {
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const tools = root.querySelector<HTMLElement>('[data-tools]')!;
  const history = root.querySelector<HTMLElement>('[data-history]')!;
  function remove(id: string | null) {
    try {
      deleteRecords(id);
      refresh();
      status.tabIndex = -1;
      status.focus();
    } catch { status.textContent = 'Could not delete the record. ' + unavailable; }
  }
  function refresh() {
    history.replaceChildren();
    tools.replaceChildren();
    let rows: LabRecord[];
    try { rows = readRecords(); }
    catch { status.textContent = unavailable; return; }
    if (!rows.length) { status.textContent = 'No saved Lab attempts in this browser.'; return; }
    const complete = rows.filter(row => row.complete).length;
    status.textContent = `${complete} complete · ${rows.length - complete} incomplete`;
    tools.append(button('Export all', () => download(rows)), button('Clear all Lab results', () => {
      const confirm = button('Confirm deletion', () => remove(null));
      tools.replaceChildren(element('p', 'Remove every saved Lab attempt from this browser?'), confirm, button('Cancel', refresh, true));
      confirm.focus();
    }, true));
    for (const row of rows) {
      const article = element('article');
      const title = protocols[row.protocol].title;
      const actions = element('div');
      actions.className = 'lab-actions';
      actions.append(button('Export attempt', () => download([row])), button('Delete attempt', () => remove(row.id), true));
      article.append(element('h3', title), element('p', `${row.complete ? 'Complete' : 'Incomplete'} · Attempt ${row.attempt}`),
        element('p', row.summary), inspect(row), actions);
      history.append(article);
    }
  }
  refresh();
  window.addEventListener('storage', refresh);
  window.addEventListener('pageshow', refresh);
}

function experiment(root: HTMLElement, id: ProtocolId) {
  const find = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const protocol = protocols[id];
  const settings = find('settings'), trial = find('trial'), step = find('step');
  const stimulus = find('stimulus'), choices = find('choices'), report = find('report'), notice = find('notice');
  const start = find<HTMLButtonElement>('start'), stop = find<HTMLButtonElement>('stop');
  const save = find<HTMLInputElement>('save');
  save.checked = false;
  let record: LabRecord;
  let active = false, saved = false, autosave = false, starts = 0;
  let visibility: (() => void) | undefined;
  let timer: number | undefined;

  function store() {
    try {
      saveRecord(record, saved);
      saved = true;
      notice.textContent = 'Saved in this browser. Manage the copy in Personal Results.';
    } catch {
      autosave = false;
      notice.textContent = 'This update was not saved. ' + unavailable + ' You can still export this attempt here.';
    }
  }
  function checkpoint(progress: string) {
    record.summary = progress;
    if (autosave) store();
  }
  function resetStep() {
    visibility = undefined;
    window.clearInterval(timer);
    stimulus.replaceChildren();
    choices.replaceChildren();
  }
  function prompt(title: string, text: string) {
    resetStep();
    step.textContent = title;
    if (text) stimulus.append(element('p', text));
    step.focus();
  }
  function finish(summary?: string) {
    if (!active) return;
    active = false;
    resetStep();
    trial.hidden = true;
    record.complete = !!summary;
    if (summary) record.summary = summary;
    if (autosave) store();
    const heading = element('h3', summary ? 'Complete' : 'Incomplete');
    heading.tabIndex = -1;
    const actions = element('div');
    actions.className = 'lab-actions';
    if (!saved) {
      const keep = button('Save this attempt', () => {
        store();
        if (saved) keep.remove();
      });
      actions.append(keep);
    }
    actions.append(button('Export attempt', () => download([record]), true), button('Prepare another attempt', () => {
      report.replaceChildren();
      notice.textContent = '';
      save.checked = false;
      settings.hidden = false;
      start.focus();
    }, true));
    report.append(heading, element('p', record.summary),
      element('p', `Attempt ${record.attempt} · Count every repeat. Further comparisons are exploratory.`),
      inspect(record), actions);
    heading.focus();
  }

  function psychic() {
    const run = new Predictions();
    function next() {
      const index = run.count;
      prompt(`Prediction ${index + 1} of 40`, 'Choose the next symbol.');
      for (const symbol of symbols) {
        choices.append(button(symbol, () => {
          try { if (!run.choose(index, symbol)) return; }
          catch {
            record.summary = 'The random draw failed. This attempt ended without a score.';
            finish();
            return;
          }
          const result = run.result();
          if (!result) {
            checkpoint(`${run.count} of 40 predictions locked. No score for an unfinished run.`);
            prompt(`Prediction ${run.count} locked`, 'The target has been drawn.');
            choices.append(button('Next prediction', next));
            return;
          }
          record.notes = result.trials.map(t => `Chose ${t.choice} · target ${t.target} · ${t.choice === t.target ? 'hit' : 'miss'}`);
          const { hits, tail, low, high, probability } = result;
          const finding = probability < 0.05 ? 'Unusual under fair guessing. Seek independent replication.' : 'Within the planned chance threshold.';
          finish(`${hits}/40 hits · ${40 - hits} misses · 20/40 expected by chance. ` +
            `One-sided exact probability of at least ${hits} hits is ${tail} / ${2 ** 40} (p ≈ ${probability.toPrecision(4)}). ` +
            `95% Wilson interval for the hit rate is ${(low * 100).toFixed(1)}% to ${(high * 100).toFixed(1)}%. ` +
            finding + ' One result cannot establish precognition.');
        }));
      }
    }
    next();
  }

  function consciousness() {
    const order = attentionOrder();
    const rows: Rating[] = [];
    const scale = ['Very scattered', 'Often distracted', 'Mixed', 'Mostly steady', 'Fully focused'];
    function rate(when: 'Before' | 'After', submit: (value: number) => void) {
      prompt(`${when} · ${order[rows.length]} · ${rows.length + 1} of 4`, 'How focused do you feel?');
      scale.forEach((label, i) => choices.append(button(`${i + 1} · ${label}`, () => submit(i + 1))));
    }
    function next() {
      const condition = order[rows.length];
      rate('Before', before => {
        const instruction = condition === 'Breath' ? 'Follow your natural breath.' : 'Listen to the sounds around you.';
        prompt(`${condition} · ${rows.length + 1} of 4`, instruction + ' Gently return when attention wanders.');
        const remaining = element('p', '30 seconds');
        remaining.setAttribute('role', 'timer');
        const breaks = element('p', '0 interruptions');
        breaks.setAttribute('role', 'status');
        stimulus.append(remaining, breaks);
        let interruptions = 0;
        visibility = () => { breaks.textContent = `${++interruptions} interruption${interruptions === 1 ? '' : 's'}`; };
        choices.append(button('Mark interruption', visibility, true));
        const startTime = performance.now();
        timer = window.setInterval(() => {
          const ms = performance.now() - startTime;
          if (ms < 30000) {
            const seconds = Math.ceil((30000 - ms) / 1000);
            remaining.textContent = seconds === 1 ? '1 second' : `${seconds} seconds`;
            return;
          }
          rate('After', after => {
            rows.push({ condition, before, after, interruptions, milliseconds: Math.round(ms) });
            record.notes.push(`${condition} · ${before} → ${after} · ${(ms / 1000).toFixed(1)} seconds · interruptions ${interruptions}`);
            if (rows.length < 4) {
              checkpoint(`${rows.length} of 4 intervals completed. No paired estimate yet.`);
              next();
            } else {
              const { pairs, mean } = attentionSummary(rows);
              finish(`Breath change minus sound change · round 1 was ${pairs[0]}, round 2 was ${pairs[1]}. ` +
                `Average difference was ${mean} ${Math.abs(mean) === 1 ? 'point' : 'points'}. A positive difference favors breath, a negative one favors sound. ` +
                'These ratings describe your experience and may reflect expectation or carryover.');
            }
          });
        }, 100);
      });
    }
    next();
  }

  function cognitive() {
    const shapes = find<HTMLInputElement>('shapes').checked;
    const practice = stimuli(true), scored = stimuli(), rows: Response[] = [];
    const cue = (ink: string) => ink === 'Blue' ? 'circle' : 'square';
    record.notes.push(shapes ? 'Color with shape cues' : 'Color with spoken shape labels');
    function show(index: number, training: boolean) {
      const card = (training ? practice : scored)[index];
      prompt(training ? `Practice ${index + 1} of 4` : `Trial ${index + 1} of 24`, 'Choose the ink.');
      const word = element('p', card.word.toUpperCase());
      word.className = 'lab-word';
      word.id = 'lab-word';
      word.dataset.ink = card.ink;
      const shape = element('span', card.ink === 'Blue' ? ' ● Circle' : ' ■ Square');
      if (!shapes) shape.className = 'visually-hidden';
      word.append(shape);
      word.setAttribute('role', 'img');
      word.setAttribute('aria-label', `Word ${card.word}. Target shape ${cue(card.ink)}.`);
      stimulus.append(word);
      let hidden = document.hidden;
      visibility = () => { hidden = true; };
      let started: number;
      for (const answer of colors) {
        const label = shapes ? `${answer} · ${cue(answer)}` : answer;
        const choose = button(label, () => {
          const milliseconds = Math.round(performance.now() - started);
          if (training) {
            const feedback = answer === card.ink ? 'Correct' : 'That was the other ink';
            prompt(feedback, `The word was ${card.word}. The ink was ${card.ink}.`);
            choices.append(index === 3 ? button('Begin scored trials', () => show(0, false)) :
              button('Next practice', () => show(index + 1, true)));
            return;
          }
          rows.push({ ...card, answer, milliseconds, hidden });
          record.notes.push(`Word ${card.word} · ink ${card.ink} · chose ${answer} · ${milliseconds} ms${hidden ? ' · tab hidden' : ''}`);
          if (rows.length < 24) {
            checkpoint(`${rows.length} of 24 scored trials completed. No final comparison yet.`);
            prompt(`Trial ${rows.length} recorded`, 'Choose the next trial when ready.');
            choices.append(button('Next trial', () => show(index + 1, false)));
            return;
          }
          const line = (matching: boolean) => {
            const { correct, total, median, timed } = performanceByCondition(rows, matching);
            return `${matching ? 'Matching' : 'Conflicting'} · ${correct}/${total} correct · ` +
              (median === null ? 'no eligible times' : `median ${median} ms across ${timed} correct responses`) + '.';
          };
          finish(line(true) + ' ' + line(false) + ' Compare speed alongside accuracy. Device and input method affect both.');
        });
        choose.disabled = true;
        choose.setAttribute('aria-describedby', word.id);
        choices.append(choose);
      }
      // Start the response clock with the first displayed frame, after creating the controls.
      requestAnimationFrame(() => {
        if (!word.isConnected) return;
        started = performance.now();
        for (const control of choices.querySelectorAll('button')) control.disabled = false;
      });
    }
    show(0, true);
  }

  start.addEventListener('click', () => {
    if (active || settings.hidden) return;
    saved = false;
    autosave = save.checked;
    notice.textContent = '';
    if (autosave) {
      try { starts = Math.max(starts, ...readRecords().filter(r => r.protocol === id).map(r => r.attempt)); }
      catch { notice.textContent = unavailable; }
    }
    try {
      record = {
        id: crypto.randomUUID(), protocol: id, version: protocol.version, outcome: protocol.outcome,
        started: new Date().toISOString(), attempt: ++starts, complete: false, notes: [], summary: 'No completed trials.',
      };
      active = true;
      settings.hidden = true;
      trial.hidden = false;
      if (autosave) store();
      ({ psychic, consciousness, cognitive })[id]();
    } catch {
      active = false;
      settings.hidden = false;
      trial.hidden = true;
      notice.textContent = 'Secure randomness is unavailable. Open the secure site in a current browser and try again.';
    }
  });
  stop.addEventListener('click', () => finish());
  document.addEventListener('visibilitychange', () => { if (document.hidden) visibility?.(); });
  window.addEventListener('pagehide', () => {
    // A browser can keep this document in the back/forward cache after navigation.
    if (active) finish();
    report.replaceChildren();
    notice.textContent = '';
    save.checked = false;
    settings.hidden = false;
  });
  settings.hidden = false;
}

const lab = document.querySelector<HTMLElement>('[data-protocol]');
if (lab) experiment(lab, lab.dataset.protocol as ProtocolId);
const results = document.querySelector<HTMLElement>('[data-results]');
if (results) showHistory(results);
