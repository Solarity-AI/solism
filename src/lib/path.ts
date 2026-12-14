// The five stages of the Solist path, shared by the homepage journey and the Principles page.
export const path = [
  { title: 'Self-preservation', text: 'Protect the life through which everything else can be experienced.', art: 'shelter' },
  { title: 'Knowledge', text: 'Look closely enough to see where a belief needs to change.', art: 'eye' },
  { title: 'Power', text: 'Turn understanding into the ability to act with purpose.', art: 'peak' },
  { title: 'Freedom', text: 'Gain room to choose what you will make of your power.', art: 'flight' },
  { title: 'Lasting joy', text: 'Create and play, with no one left to suffer for it.', art: 'sun' },
] as const;

export const commitment = 'Solism teaches complete acceptance of master morality and complete rejection of slave morality.';

/** The approved pairings, in order. Solism’s own categories for how values are formed. */
export const moralities = [
  ['Self-love', 'Self-denial'],
  ['Independent judgment', 'Blind obedience'],
  ['Self-mastery', 'Submission to impulses'],
  ['Courage', 'Surrender to fear'],
  ['Excellence', 'Resentment of excellence'],
  ['Personal responsibility', 'Dependence on approval'],
  ['Creation of values', 'Unquestioned inherited values'],
] as const;
