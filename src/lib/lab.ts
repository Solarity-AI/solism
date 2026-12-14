// Shared by the public method pages, their interactive trials and the local results viewer.
export const protocols = {
  psychic: {
    title: 'Psychic Experiments', path: '/lab/psychic/', version: 'Binary prediction 1.0',
    question: 'Can you predict a random symbol before it exists?',
    outcome: 'Count correct predictions in 40 trials. Test only for more hits than chance.',
    duration: '40 predictions', hue: 'sky',
  },
  consciousness: {
    title: 'Consciousness Experiments', path: '/lab/consciousness/', version: 'Paired attention 1.0',
    question: 'Does following your breath change your focus more than listening to the room?',
    outcome: 'Compare the change in reported focus after breathing and listening, paired within each round.',
    duration: '4 × 30 seconds', hue: 'meadow',
  },
  cognitive: {
    title: 'Cognitive Experiments', path: '/lab/cognitive/', version: 'Word interference 1.0',
    question: 'Does an interfering word slow your choice of ink color?',
    outcome: 'Compare accuracy and median correct response time for matching and conflicting words.',
    duration: '4 practice · 24 scored', hue: 'solar',
  },
} as const;
export type ProtocolId = keyof typeof protocols;

// Reduce uniformly distributed bytes without favoring a remainder in an incomplete group.
function draw(limit: number) {
  let byte: number;
  do { byte = crypto.getRandomValues(new Uint8Array(1))[0]; } while (byte >= 256 - (256 % limit));
  return byte % limit;
}

export const symbols = ['Sun', 'Moon'] as const;
type SymbolName = typeof symbols[number];
export class Predictions {
  #locked = false;
  #trials: { choice: SymbolName; target: SymbolName }[] = [];
  get count() { return this.#trials.length; }
  choose(index: number, choice: SymbolName) {
    if (this.#locked || index !== this.count || index >= 40 || !symbols.includes(choice)) return false;
    // A failed draw also leaves this run locked. A second click cannot reroll the target.
    this.#locked = true;
    const target = symbols[draw(2)];
    this.#trials.push({ choice, target });
    this.#locked = false;
    return true;
  }
  result() {
    if (this.count !== 40) return null;
    const hits = this.#trials.filter(t => t.choice === t.target).length;
    return { hits, trials: this.#trials.slice(), ...binomial(hits) };
  }
}

// With 40 flips every binomial coefficient and the tail sum are safe integers.
// The tail is exact. The two-sided 95% Wilson interval describes uncertainty in the hit rate.
export function binomial(hits: number) {
  if (!Number.isInteger(hits) || hits < 0 || hits > 40) throw new RangeError('Invalid hit count');
  let combinations = 1, tail = 0;
  for (let k = 0; k <= 40; k++) {
    if (k >= hits) tail += combinations;
    combinations = combinations * (40 - k) / (k + 1);
  }
  const z = 1.959963984540054, p = hits / 40, denominator = 1 + z ** 2 / 40;
  const center = (p + z ** 2 / 80) / denominator;
  const radius = z * Math.sqrt((p * (1 - p) + z ** 2 / 160) / 40) / denominator;
  return { tail, probability: tail / 2 ** 40, low: Math.max(0, center - radius), high: Math.min(1, center + radius) };
}

export type Condition = 'Breath' | 'Sound';
export interface Rating { condition: Condition; before: number; after: number; milliseconds: number; interruptions: number }
export function attentionOrder(): Condition[] {
  return draw(2) ? ['Breath', 'Sound', 'Sound', 'Breath'] : ['Sound', 'Breath', 'Breath', 'Sound'];
}

export function attentionSummary(rows: Rating[]) {
  if (rows.length !== 4) throw new RangeError('Finish both rounds before comparing changes');
  const deltas = (condition: Condition) => rows.filter(r => r.condition === condition).map(r => r.after - r.before);
  const breath = deltas('Breath'), sound = deltas('Sound');
  const pairs = breath.map((delta, index) => delta - sound[index]);
  return { breath, sound, pairs, mean: (pairs[0] + pairs[1]) / 2 };
}

export const colors = ['Blue', 'Yellow'] as const;
export type Ink = typeof colors[number];
export interface Stimulus { word: Ink; ink: Ink }
export interface Response extends Stimulus { answer: Ink; milliseconds: number; hidden: boolean }
export function stimuli(practice = false) {
  const pairs = colors.flatMap(ink => colors.map(word => ({ ink, word })));
  const deck = Array.from({ length: practice ? 1 : 6 }, () => pairs).flat();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function performanceByCondition(rows: Response[], matching: boolean) {
  const group = rows.filter(row => (row.word === row.ink) === matching);
  const correct = group.filter(row => row.answer === row.ink);
  const times = correct.filter(row => !row.hidden && row.milliseconds >= 150 && row.milliseconds <= 5000)
    .map(row => row.milliseconds).sort((a, b) => a - b);
  const middle = Math.floor(times.length / 2);
  const median = times.length ? (times[middle] + times[Math.floor((times.length - 1) / 2)]) / 2 : null;
  return { correct: correct.length, total: group.length, timed: times.length, median };
}

export type LabRecord = {
  id: string; protocol: ProtocolId; version: string; outcome: string; started: string;
  attempt: number; complete: boolean; summary: string; notes: string[];
};
export const labKey = 'solism.lab.results.v1';
type Device = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function valid(record: LabRecord) {
  return record && Object.hasOwn(protocols, record.protocol) &&
    record.version === protocols[record.protocol].version && record.outcome === protocols[record.protocol].outcome &&
    typeof record.id === 'string' && record.id.length > 0 && Number.isSafeInteger(record.attempt) && record.attempt > 0 &&
    typeof record.started === 'string' && Number.isFinite(Date.parse(record.started)) &&
    typeof record.complete === 'boolean' && typeof record.summary === 'string' &&
    Array.isArray(record.notes) && record.notes.every(line => typeof line === 'string');
}

// Get the device store lazily. Even accessing window.localStorage can throw in private browsing.
export function readRecords(device: Device = window.localStorage): LabRecord[] {
  const rows = JSON.parse(device.getItem(labKey) ?? '[]');
  if (!Array.isArray(rows) || !rows.every(valid)) throw new Error('Unreadable Lab data');
  return rows;
}

export function saveRecord(record: LabRecord, updating: boolean, device: Device = window.localStorage) {
  if (!valid(record)) throw new Error('A version and planned outcome are required');
  const rows = readRecords(device);
  const index = rows.findIndex(row => row.id === record.id);
  if (updating !== (index >= 0) || rows[index]?.complete) throw new Error('Record changed in another tab');
  if (updating) rows[index] = record;
  else rows.unshift(record);
  device.setItem(labKey, JSON.stringify(rows));
}

export function deleteRecords(id: string | null, device: Device = window.localStorage) {
  const kept = id === null ? [] : readRecords(device).filter(row => row.id !== id);
  if (kept.length) device.setItem(labKey, JSON.stringify(kept));
  else device.removeItem(labKey);
}
