const item = (id, stage, topic, title, scene, ask, wait, offset = 0, slope = 1.15) =>
  ({ id, stage, topic, title, scene, options: [ask, wait], offset, slope });

export const QUESTIONS = [
  item('plans-early', -1, 'reciprocity', 'Who makes the next plan?', 'You’ve been seeing someone for a few weeks. They’re warm in person, but you’ve made the last three plans.', 'Ask whether they’d like to plan the next date.', 'Leave it with them and see if they suggest something.'),
  item('plans-later', 1, 'reciprocity', 'Six months in', 'You’ve been together for six months. They’re warm in person, but you’ve made the last three plans.', 'Ask how they feel about sharing the planning.', 'Leave it with them and see if the balance returns.'),
  item('quiet-early', -1, 'timing', 'A quieter week', 'After two good dates, their replies are slower. They mentioned a busy week, and you still have plans on Saturday.', 'Check in about the change in pace before Saturday.', 'Wait until Saturday and see how it feels in person.', -0.5),
  item('quiet-later', 1, 'timing', 'A change in rhythm', 'You’ve been dating for several months. They’re replying less this week, and you know work is hectic.', 'Ask about the change when you next speak.', 'Give them until the busy week ends.', -0.3),
  item('weekend-early', -1, 'practical', 'Keep Saturday free?', 'Someone you’ve been on three dates with floated a day trip. You need to make other plans by tomorrow.', 'Ask today whether the trip is happening.', 'Set a deadline for yourself and make other plans if needed.', 0.9),
  item('weekend-later', 1, 'practical', 'A weekend on hold', 'Your partner mentioned a weekend away, but the plan is still tentative. A friend needs your answer on another invitation tomorrow.', 'Ask your partner to decide together today.', 'Make your own plans if you haven’t heard back tomorrow.', 0.7),
  item('joke-early', -1, 'awkward', 'A joke that lingers', 'On a second date, they make a joke that lands badly. The rest of the night is good, and they may not have noticed.', 'Say what felt off while the moment is still fresh.', 'See if it was a one-off before bringing it up.', -0.25),
  item('joke-later', 1, 'awkward', 'A familiar joke', 'Your partner makes a joke at your expense that stings. The rest of the evening is warm.', 'Tell them how it landed when you have a quiet moment.', 'Sleep on it and bring it up if it still bothers you.', 0.15),
  item('label-early', -1, 'awkward', 'What are we looking for?', 'You’re enjoying getting to know someone. A friend asks what you’re both looking for, and you realize you haven’t talked about it.', 'Bring it up on your next date.', 'Let another couple of dates happen before asking.', -0.3),
  item('label-later', 1, 'awkward', 'Two versions of the future', 'You’ve been together for months. A casual comment makes you wonder if you’re picturing different next steps.', 'Set aside time to ask how they see things.', 'Think it through first and wait for a natural opening.', 0.25),
  item('reschedule-early', -1, 'reciprocity', 'The second rain check', 'They’ve rescheduled twice with real-sounding reasons. Each time, you offered the new date.', 'Ask if they want to pick a time that works.', 'Leave the invitation open and let them reach out.', 0.15),
  item('reschedule-later', 1, 'reciprocity', 'A pattern of rain checks', 'Your partner has rescheduled your usual evening together twice. You know they’re stretched for time.', 'Ask if you should find a rhythm that suits both of you.', 'Give them time and see if they restart the routine.', 0.3),
  item('message-early', -1, 'timing', 'A short reply', 'You send an enthusiastic message after a third date. Their reply is friendly but brief, and you can read it two ways.', 'Ask what they thought of the evening when you next talk.', 'Leave the message alone and see how the next date goes.', -0.6),
  item('message-later', 1, 'timing', 'A message you can read two ways', 'Your partner’s reply to a plan sounds a little flat. You don’t know whether it’s about the plan or their day.', 'Ask whether something about the plan is bothering them.', 'Let the evening unfold and check in if it still feels off.', -0.35),
  item('budget-early', -1, 'practical', 'Different budgets', 'Someone you’ve just started seeing suggests a night out that’s above what you want to spend.', 'Tell them your budget and suggest a different plan.', 'Offer a cheaper idea and explain only if they ask why.', 0.75),
  item('budget-later', 1, 'practical', 'Booking together', 'You and your partner disagree quietly about what a trip should cost. You have a week before booking.', 'Set a budget together before looking at more options.', 'Look at options separately and compare once you have examples.', 0.45),
  item('friends-early', -1, 'awkward', 'An invitation to meet friends', 'A few dates in, they invite you to join their friends. You can’t tell whether it’s casual or a meaningful step.', 'Ask what the invitation means to them.', 'Take the invitation at face value and see how it goes.', -0.6),
  item('friends-later', 1, 'awkward', 'Different assumptions', 'Your partner tells friends you’ll both attend something you hadn’t discussed. You’d rather decide together next time.', 'Bring up the assumption and say how you’d prefer to decide.', 'Wait for it to come up again, then set the expectation.', 0.45),
  item('stress-early', -1, 'timing', 'Bad timing', 'There’s something small you want to clear up. They text that they’ve had a rough day and can’t wait to go home.', 'Ask when they’d have a good moment to talk.', 'Leave it for another day when they seem more settled.', -0.5),
  item('stress-later', 1, 'timing', 'An unfinished conversation', 'You and your partner ended a mildly tense conversation without resolving it. They’ve had a difficult day since.', 'Ask to pick a time to finish talking.', 'Let things settle until you’re both ready to revisit it.', -0.2),
];

export const ROUND_COUNT = 7;

export const REASONS = [
  { id: 'reciprocity', label: 'I want to see whether they take initiative.', probe: 'Does who takes the lead change your response?', example: 'I want to see if they take the initiative or make an effort without me asking.' },
  { id: 'timing', label: 'I want to give the situation a little time.', probe: 'Does giving it time still feel right when the context changes?', example: 'I would give it time because they might be busy or stressed and I want to wait for a better moment.' },
  { id: 'awkward', label: 'I’m weighing how awkward it might feel to ask.', probe: 'Do the stakes of an awkward conversation change what you do?', example: 'I feel awkward bringing this up because I could put pressure on them or make things uncomfortable.' },
  { id: 'practical', label: 'I need clarity to make a practical decision.', probe: 'Does a real deadline make you more likely to ask?', example: 'I need an answer now to decide what to do, make plans, or settle a practical issue.' },
];

const logistic = n => 1 / (1 + Math.exp(-n));
const probability = (h, q) => 0.08 + 0.84 * logistic(q.slope * (h.base + q.stage * h.shift) + q.offset);
const entropy = p => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p));

export function createBelief() {
  const hypotheses = [];
  for (let b = -10; b <= 10; b++) {
    for (let d = -10; d <= 10; d++) {
      const base = b / 4;
      const shift = d / 4;
      hypotheses.push({ base, shift, mass: Math.exp(-(base ** 2 + shift ** 2) / 3) });
    }
  }
  return normalize(hypotheses);
}

function normalize(hypotheses) {
  const total = hypotheses.reduce((sum, h) => sum + h.mass, 0);
  return hypotheses.map(h => ({ ...h, mass: h.mass / total }));
}

export function update(belief, question, choice) {
  if (choice === null) return belief;
  return normalize(belief.map(h => {
    const p = probability(h, question);
    return { ...h, mass: h.mass * (choice === 0 ? p : 1 - p) };
  }));
}

export function informationGain(belief, question) {
  let predicted = 0;
  let noise = 0;
  for (const h of belief) {
    const p = probability(h, question);
    predicted += h.mass * p;
    noise += h.mass * entropy(p);
  }
  return entropy(predicted) - noise;
}

export function pickQuestion(belief, history, reason = null) {
  if (history.length >= ROUND_COUNT) return null;
  if (!history.length) return QUESTIONS[0];
  const asked = new Set(history.map(h => h.question.id));
  const pending = QUESTIONS.filter(q => !asked.has(q.id));
  const opposite = history[0].question.stage * -1;
  let eligible = pending;
  if (history.length === 1) eligible = pending.filter(q => q.stage === opposite && q.topic === history[0].question.topic);
  else if (reason && pending.some(q => q.topic === reason)) eligible = pending.filter(q => q.topic === reason);
  return eligible.map(q => [q, informationGain(belief, q) - 0.012 * history.filter(h => h.question.topic === q.topic).length])
    .reduce((best, next) => next[1] > best[1] ? next : best)[0];
}

function estimate(belief, stage) {
  const points = belief.map(h => ({ value: probability(h, { stage, slope: 1.15, offset: 0 }), mass: h.mass }))
    .sort((a, b) => a.value - b.value);
  const quantile = threshold => {
    let mass = 0;
    return points.find(p => (mass += p.mass) >= threshold)?.value ?? points.at(-1).value;
  };
  return { mean: points.reduce((sum, p) => sum + p.mass * p.value, 0), low: quantile(0.1), high: quantile(0.9) };
}

const patterns = {
  later: ['You’re more likely to ask once a relationship is established.', 'Your choices leaned toward giving things time early on and talking sooner once there was more history.'],
  earlier: ['You’re more likely to ask early on.', 'Your choices leaned toward getting clarity early and giving things more time in an established relationship.'],
  ask: ['You tend to start the conversation.', 'Across the situations you answered, you leaned toward bringing up uncertainty directly.'],
  wait: ['You tend to give the situation time.', 'Across the situations you answered, you leaned toward seeing how things unfold before asking.'],
  unclear: ['Your choices leave room for more than one reading.', 'The model found no clear overall tendency across the situations you answered.'],
};

export function summarize(belief, history) {
  const early = estimate(belief, -1);
  const established = estimate(belief, 1);
  const answered = history.filter(h => h.choice !== null);
  const earlyCount = answered.filter(h => h.question.stage < 0).length;
  const lateCount = answered.length - earlyCount;
  const laterWeight = belief.reduce((sum, h) => sum + (h.shift > 0.25 ? h.mass : 0), 0);
  const earlierWeight = belief.reduce((sum, h) => sum + (h.shift < -0.25 ? h.mass : 0), 0);
  let kind = 'unclear';
  if (earlyCount >= 2 && lateCount >= 2 && laterWeight >= 0.67 && established.mean - early.mean >= 0.14) kind = 'later';
  else if (earlyCount >= 2 && lateCount >= 2 && earlierWeight >= 0.67 && early.mean - established.mean >= 0.14) kind = 'earlier';
  else if (answered.length >= 4 && earlyCount >= 2 && lateCount >= 2 && Math.min(early.mean, established.mean) >= 0.58) kind = 'ask';
  else if (answered.length >= 4 && earlyCount >= 2 && lateCount >= 2 && Math.max(early.mean, established.mean) <= 0.42) kind = 'wait';
  const rank = h => (h.choice === 0 ? 1 : -1) * (estimateMean(belief, h.question) - 0.5);
  const evidence = [...answered].sort((a, b) => rank(b) - rank(a));
  const first = evidence[0];
  const second = evidence.find(h => h.question.stage !== first?.question.stage) ?? evidence[1];
  const counter = evidence.find(h => h !== first && h !== second && rank(h) < -0.04);
  const [title, description] = patterns[kind];
  const limit = answered.length < 4
    ? 'You skipped several situations, leaving too little evidence for a firm read.'
    : 'Different stakes, people or wording could change your answer. The ranges reflect a hand-set model.';
  return { kind, title, description, early, established, evidence: [first, second].filter(Boolean), counter, limit, answered: answered.length };
}

function estimateMean(belief, question) {
  return belief.reduce((sum, h) => sum + probability(h, question) * h.mass, 0);
}
