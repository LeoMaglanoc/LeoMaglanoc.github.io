import { REASONS, ROUND_COUNT, createBelief, pickQuestion, summarize, update } from './model.mjs';

const screen = document.querySelector('#screen');
let belief, history, choice, worker, workerTimer, confirmedReason;
const stageName = q => q.stage < 0 ? 'Early dating' : 'Established relationship';

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function button(label, style, onClick) {
  const node = element('button', label, style);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function view(title, kicker, focus = true) {
  screen.classList.remove('enter');
  screen.replaceChildren();
  if (kicker) screen.append(element('p', kicker, 'kicker'));
  const heading = element('h1', title);
  heading.id = 'heading';
  heading.tabIndex = -1;
  screen.append(heading);
  if (focus) heading.focus({ preventScroll: true });
  screen.scrollIntoView({ block: 'nearest' });
  requestAnimationFrame(() => screen.classList.add('enter'));
  return heading;
}

function actions(...buttons) {
  const row = element('div', null, 'actions');
  row.append(...buttons);
  return row;
}

function intro(focus = false) {
  stopEncoder();
  belief = createBelief();
  history = [];
  confirmedReason = null;
  view('How do you read mixed signals?', null, focus);
  screen.append(
    element('p', 'Seven dating situations. The next question can change with your choices, and your result shows the answers behind it.', 'lead'),
    actions(button('Start the quiz', 'primary', () => renderQuestion())),
    element('p', 'About 2 minutes · Answers stay in this tab.', 'mini'),
  );
}

function renderQuestion(probe = null) {
  const question = pickQuestion(belief, history, probe);
  if (!question) return results();
  choice = null;
  const heading = view(question.title, 'Situation ' + (history.length + 1) + ' of ' + ROUND_COUNT + ' · ' + stageName(question));
  const progress = element('div', null, 'signal');
  progress.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < ROUND_COUNT; i++) {
    progress.append(element('span', null, i < history.length ? 'active' : i === history.length ? 'current' : ''));
  }
  heading.before(progress);
  screen.append(element('p', question.scene, 'lead'));
  if (probe) screen.append(element('p', REASONS.find(r => r.id === probe).probe, 'mini'));
  const options = element('div', null, 'options');
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', 'Responses');
  const advance = button('Continue', 'primary', () => commit(question, choice));
  advance.disabled = true;
  const order = history.length % 2 ? [1, 0] : [0, 1];
  const buttons = order.map((index, position) => {
    const answer = question.options[index];
    const option = button(null, 'option', () => {
      choice = index;
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === position)));
      advance.disabled = false;
    });
    const key = element('span', String.fromCharCode(65 + position), 'key');
    key.setAttribute('aria-hidden', 'true');
    option.append(key, element('span', answer));
    option.setAttribute('aria-pressed', 'false');
    return option;
  });
  options.append(...buttons);
  screen.append(options, actions(advance, button('Neither fits · skip', 'quiet', () => commit(question, null))));
}

function commit(question, answer) {
  history.push({ question, choice: answer });
  belief = update(belief, question, answer);
  if (history.length === 3 && answer !== null) reflection(question, answer);
  else renderQuestion();
}

function stopEncoder() {
  clearTimeout(workerTimer);
  worker?.terminate();
  worker = null;
}

function reflection(question, answer) {
  view('What tipped your choice?', 'Optional follow-up');
  screen.append(element('p', 'You chose: ' + question.options[answer], 'lead'));
  const info = element('p', 'MiniLM downloads about 23 MB of model weights the first time and runs locally on your CPU. The model comes from external file hosts; your text stays here. Confirm a reason to use it for the next question.', 'mini');
  info.id = 'encoder-info';
  const label = element('label', 'Your reason');
  label.htmlFor = 'reason';
  const input = element('textarea');
  input.id = 'reason';
  input.rows = 3;
  input.maxLength = 400;
  input.setAttribute('aria-describedby', 'encoder-info');
  input.placeholder = 'I wanted to see if they’d make an effort first…';
  const status = element('p', null, 'status');
  status.setAttribute('role', 'status');
  const candidates = element('div', null, 'reason-list');
  const skip = button('Skip this', 'quiet', () => {
    stopEncoder();
    renderQuestion();
  });

  function showReasons(ids, suggestion, message) {
    stopEncoder();
    status.textContent = message;
    analyze.disabled = !input.value.trim();
    input.disabled = false;
    candidates.replaceChildren();
    for (const id of ids) {
      const match = REASONS.find(reason => reason.id === id);
      candidates.append(button((id === suggestion ? 'Suggested · ' : '') + match.label, 'secondary', () => {
        confirmedReason = match;
        renderQuestion(match.id);
      }));
    }
    candidates.querySelector('button')?.focus({ preventScroll: true });
  }

  function analyzeReason() {
    const reason = input.value.trim();
    if (!reason) return;
    analyze.disabled = true;
    input.disabled = true;
    candidates.replaceChildren();
    status.textContent = 'Loading or running MiniLM. You can skip while it works.';
    const failed = () => showReasons(REASONS.map(r => r.id), null, 'MiniLM couldn’t finish. You can choose a reason yourself or skip.');
    try {
      worker = new Worker(new URL('./encoder.mjs', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        if (data.error) { failed(); return; }
        showReasons(data.ids, data.suggested, data.suggested
          ? 'Does this interpretation fit? Choose the closest reason or skip.'
          : 'MiniLM found no close match. Choose a reason or skip.');
      };
      worker.onerror = failed;
      workerTimer = setTimeout(failed, 90000);
      worker.postMessage({ reason });
    } catch { failed(); }
  }

  const analyze = button('Interpret on this device', 'primary', analyzeReason);
  analyze.disabled = true;
  input.addEventListener('input', () => {
    analyze.disabled = !input.value.trim();
    candidates.replaceChildren();
    status.textContent = '';
  });
  screen.append(info, label, input, actions(analyze, skip), status, candidates);
}

const percent = n => Math.round(n * 100) + '%';

function range(label, stat) {
  const section = element('div', null, 'estimate');
  const scale = element('div', null, 'scale');
  scale.setAttribute('aria-hidden', 'true');
  const interval = element('span', null, 'interval');
  interval.style.left = percent(stat.low);
  interval.style.width = percent(stat.high - stat.low);
  const marker = element('span', null, 'point');
  marker.style.left = percent(stat.mean);
  scale.append(interval, marker);
  section.append(element('strong', label), scale,
    element('span', 'Estimate ' + percent(stat.mean) + ' · 80% model interval ' + percent(stat.low) + '–' + percent(stat.high), 'mini'));
  return section;
}

function results() {
  const result = summarize(belief, history);
  view(result.title, 'Your result · ' + result.answered + ' situations answered');
  screen.append(element('p', result.description, 'lead'));
  if (result.evidence.length) {
    screen.append(element('h2', 'What your answers showed', 'subsection'));
    const list = element('ul', null, 'trace');
    for (const { question, choice: answer } of result.evidence) {
      const li = element('li');
      li.append(element('strong', question.title + ' · ' + stageName(question)), element('span', question.options[answer]));
      list.append(li);
    }
    screen.append(list);
  }
  if (result.counter) {
    const { question, choice: answer } = result.counter;
    screen.append(element('p', 'One answer complicates the pattern. In “' + question.title + '” you chose: ' + question.options[answer]));
  }
  if (confirmedReason) screen.append(element('p', 'Your confirmed reason guided one follow-up: ' + confirmedReason.label, 'mini'));
  screen.append(element('p', result.limit, 'mini'));
  const model = element('details');
  model.append(
    element('summary', 'How it figured this out'),
    element('p', 'These estimates are for choosing to initiate clarity in a neutral scenario. The model updates after each answer and uses expected information gain to pick among eligible follow-ups. Its question parameters are hand-set.'),
    range('Early dating', result.early),
    range('Established relationship', result.established),
    element('p', 'The quiz reflects hypothetical choices and has no psychological validation. If you skip an answer, the model keeps its previous belief.', 'mini'),
  );
  screen.append(model, actions(button('Retake quiz', 'primary', () => intro(true))));
}

intro();
