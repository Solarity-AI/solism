export const questions = [
  {
    title: 'If concealing a rival’s discovery benefits a leader permanently, does self-interest override truth and merit?',
    doctrine: 'A leader owes the brotherhood complete transparency in office. Truth outranks loyalty. Yet the teaching also judges an action by its lasting benefit to the person who acts.',
    challenge: 'Imagine a leader who can claim a rival’s discovery and keep the credit forever. Saying that dishonesty will eventually cost him simply removes the hardest part of the example.',
    test: 'The teaching needs a rule for cases in which honesty and personal advantage really do diverge. A public record could settle who made the discovery. It could not settle which value has priority.',
    chapter: 'self-love-loyalty-and-justice',
  },
  {
    title: 'Who governs when nobody leads every metric?',
    leadershipExample: true,
    doctrine: 'The proposed leader must surpass every challenger on every measure, and each challenger may keep developing.',
    challenge: 'Judgment, execution, and integrity can belong in different proportions to different people. Perfectly agreed scores can still leave the office vacant.',
    test: 'An agreed rule for vacancies, ties, or trade-offs would decide the appointment. The comparison below tests three rules against identical evidence. Only the first is the Codex’s strict requirement.',
    chapter: 'brotherhood-and-leadership',
  },
  {
    title: 'When does retaliation provoke another round of harm?',
    doctrine: 'Solism treats revenge for injury as justified and necessary for deterrence, while allowing restraint when loved ones or the future would be endangered.',
    challenge: 'Both parties may sincerely describe the other as the aggressor. Each new loss can become the next person’s reason to respond. A deterrent claim must count the injuries it provokes, too.',
    test: 'Compare further harm after different forms of lawful accountability, including independent fact-finding and arrangements that protect those at risk. Distinguish what would likely have happened anyway from the effects of a response.',
    chapter: 'self-love-loyalty-and-justice',
  },
  {
    title: 'Can full disclosure inhibit honest dissent?',
    doctrine: 'A leader owes complete transparency in office so that anyone can challenge a decision and its reasons.',
    challenge: 'Suppose an apprentice sees a defect and privately reports it. Publishing the report with her name could expose her to the superior whose judgment she challenged. The next apprentice might stay silent.',
    test: 'Could decisions, evidence, and reasoning be public while the identity of a witness stays protected? This editorial possibility would qualify the strict rule. Compare the accuracy of reports and the safety of people who speak.',
    chapter: 'brotherhood-and-leadership',
  },
  {
    title: 'Can universal opportunity survive restricted access to leadership and accumulated power?',
    doctrine: 'Anyone may pursue godhood. Rank is earned and reversible. The proposed brotherhood, however, reserves membership for men, and higher rank brings greater discretion.',
    challenge: 'A gifted outsider could meet every published standard and still lack access to the instruction or authority available inside. An incumbent who controls resources may also help set tomorrow’s contest.',
    test: 'Follow who can enter, learn, appeal a judgment, and displace an incumbent. Even perfectly fair scoring inside the brotherhood leaves the exclusion at its door unresolved.',
    chapter: 'brotherhood-and-leadership',
  },
  {
    title: 'How would common upbringing guarantee stable, responsive care for each child?',
    doctrine: 'The proposed empire replaces the family institution with common upbringing to give children equal starting conditions.',
    challenge: 'Equal supplies do not tell a frightened child who will return tomorrow, remember the meaning of a gesture, or notice a quiet change. Who answers when a particular child is overlooked?',
    test: 'A proposal would need named responsibility for each child, continuity of care, and a way for children to be heard independently. Test those promises against each child’s experience. The Codex supplies no guarantee.',
    chapter: 'the-empire-and-the-economy',
  },
  {
    title: 'How can personal certainty survive a convincing false memory?',
    doctrine: 'First-person experience is the beginning of inquiry. The soul includes memory and continuity of experience.',
    challenge: 'Imagine vividly remembering a blue door. A dated photograph shows it was red. You can be certain that the image now appears blue in memory while being mistaken about the door.',
    test: 'Compare records, independent witnesses, and the possibility that the photograph itself is misleading. A correction can preserve the fact that you had an experience while changing what you think caused it.',
    chapter: 'solarity-and-knowledge',
  },
  {
    title: 'Can physical cost capture the value of an invention that saves energy?',
    doctrine: 'The proposed currency expresses physical energy costs, while rewards recognize contribution.',
    challenge: 'Two workshops each make 10 equivalent items. One uses 10 kWh and the other 6 kWh. Paying solely for energy spent pays the efficient workshop less, even though its method releases energy for other work.',
    test: 'The measured saving is 0.4 kWh per item, or 40%. Deciding how much of that saving belongs to an inventor, a workshop, or the community requires a reward rule. A meter alone cannot supply one.',
    chapter: 'the-empire-and-the-economy',
  },
  {
    title: 'Would a deterministic universe be predictable to a finite mind?',
    reference: {
      href: 'https://plato.stanford.edu/entries/determinism-causal/#Int',
      title: 'Causal Determinism, Stanford Encyclopedia of Philosophy',
    },
    doctrine: 'Solism asks people to understand causes and act deliberately. It leaves determinism open.',
    challenge: 'Imagine a sealed machine with fixed rules and a hidden initial setting. The rules might produce exactly one outcome while someone outside still lacks the information needed to predict it.',
    test: 'Separate the metaphysical question of whether events are fixed from the practical one of what an observer can measure and calculate before acting. Accurate predictions in one setting would settle only that limited test.',
    chapter: 'clarity-self-mastery-and-execution',
  },
  {
    title: 'What evidence would distinguish cosmic purpose from unguided evolution, or establish that supreme knowledge must belong to a single individual?',
    doctrine: 'Solism imagines existence learning toward freedom, with a possible pantheon and one supreme individual at its summit.',
    challenge: 'A gain in understanding fits both an unfolding purpose and a universe with no such purpose. Even if mastery became complete, several minds might hold the same understanding or share it between them.',
    test: 'Name an observation the two accounts predict differently and say what would count against purpose. Separately, show why equal or distributed mastery is impossible. Both claims remain open without such a test or argument.',
    chapter: 'godhood-and-eternal-play',
  },
];

export const candidates = [
  { name: 'A', judgment: 98, execution: 84, integrity: 88 },
  { name: 'B', judgment: 89, execution: 97, integrity: 93 },
  { name: 'C', judgment: 88, execution: 90, integrity: 99 },
];
export const rules = [
  { id: 'strict', name: 'Lead every metric', outcome: 'Nobody qualifies.', reason: 'A leads judgment (98), B leads execution (97), and C leads integrity (99). No candidate leads all three.' },
  { id: 'equal', name: 'Equal weights', outcome: 'Candidate B wins with 93.0.', reason: 'Give each measure one third of the total. A averages 90.0, B averages 93.0, and C averages 92.3.' },
  { id: 'judgment', name: 'Judgment first, minimum 80', outcome: 'Candidate A wins.', reason: 'All three reach 80 on every measure. Among those who qualify, A has the highest judgment score, 98.' },
] as const;
