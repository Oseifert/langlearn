'use strict';

const DEFAULT_DAILY_GOAL = 50;

function reviewDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, i) => String(part).padStart(i ? 2 : 4, '0')).join('-');
}

function reviewKey(card, mode) {
  return card.id + ':' + mode;
}

function mergeReviewDay(local, remote) {
  if (!local) return remote;
  const localAt = local.goalUpdatedAt || 0;
  const remoteAt = remote.goalUpdatedAt || 0;
  const goal = localAt === remoteAt ? Math.min(local.goal, remote.goal)
    : localAt > remoteAt ? local.goal : remote.goal;
  const result = { goal, goalUpdatedAt: Math.max(localAt, remoteAt) };
  if (!local.correct && !remote.correct) {
    return { ...result, reviews: [...new Set([...(local.reviews || []), ...(remote.reviews || [])])] };
  }
  const correct = new Set([...(local.correct || []), ...(remote.correct || [])]);
  const missed = new Set([...(local.missed || []), ...(remote.missed || [])]);
  return { ...result, correct: [...correct], missed: [...missed].filter(key => !correct.has(key)) };
}

async function dailySummary() {
  const date = new Date();
  const [goal, day, chapter] = await Promise.all([
    DB.getMeta('dailyGoal'),
    DB.getMeta('reviewDay:' + reviewDay(date)),
    DB.getMeta('currentChapter'),
  ]);
  const target = goal ?? DEFAULT_DAILY_GOAL;
  const correct = new Set(day?.correct || []);
  const missed = day?.missed || [];
  let streak = Number(correct.size >= target);
  date.setDate(date.getDate() - 1);
  for (;;) {
    const previous = await DB.getMeta('reviewDay:' + reviewDay(date));
    if (!previous || (previous.correct ?? previous.reviews ?? []).length < previous.goal) break;
    streak++;
    date.setDate(date.getDate() - 1);
  }
  return { target, correct, missed, streak, chapter };
}

async function startDailyReview(chapterId, kind) {
  const { target, correct, missed } = await dailySummary();
  const limit = kind === 'chapter' ? Infinity : kind === 'extra' ? 20 : Math.max(0, target - correct.size);
  if (!limit) return render();
  const all = kind === 'chapter' ? await DB.cardsFor(chapterId) : await activeCards();
  const time = now();
  const byId = new Map(all.map(card => [card.id, card]));
  const retries = new Map();
  if (kind === 'today') {
    for (const key of missed) {
      const separator = key.lastIndexOf(':');
      const c = byId.get(key.slice(0, separator));
      const mode = key.slice(separator + 1);
      if (!c || retries.has(c.id) || !modesFor(c).includes(mode)) continue;
      ensureStates(c);
      retries.set(c.id, { c, mode });
    }
  }
  const items = [];
  const fallback = [];
  for (const c of all) {
    ensureStates(c);
    const inChapter = c.deckId === chapterId;
    if (retries.has(c.id)) continue;
    if (!inChapter && !isMet(c)) continue;
    if (kind === 'today' && modesFor(c).some(mode => correct.has(reviewKey(c, mode)))) continue;
    const meaningModes = ['en2zh', 'zh2en'];
    const candidates = (kind === 'chapter' ? meaningModes : modesFor(c)).filter(mode =>
      kind === 'chapter' || !correct.has(reviewKey(c, mode)));
    const modes = candidates.sort((a, b) => {
      const first = stateForMode(c, a);
      const second = stateForMode(c, b);
      return Number(a === 'tone') - Number(b === 'tone')
        || Number(first.due > time) - Number(second.due > time)
        || Number(isMastered(first)) - Number(isMastered(second))
        || first.due - second.due;
    });
    const eligible = inChapter ? modes.filter(mode => mode !== 'tone')
      : modes.filter(mode => stateForMode(c, mode).due <= time);
    const mode = eligible[0];
    if (mode) items.push({ c, mode, inChapter });
    else if (modes[0] && !isMastered(stateForMode(c, modes[0]))) {
      fallback.push({ c, mode: modes[0], inChapter });
    }
  }
  items.sort((a, b) => Number(b.inChapter) - Number(a.inChapter)
    || Number(a.mode === 'tone') - Number(b.mode === 'tone')
    || Number(isMastered(stateForMode(a.c, a.mode))) - Number(isMastered(stateForMode(b.c, b.mode)))
    || stateForMode(a.c, a.mode).due - stateForMode(b.c, b.mode).due);
  const retryItems = [...retries.values()].slice(0, limit);
  const queue = [...[...items, ...fallback].slice(0, limit - retryItems.length), ...retryItems];
  await app.go('mixed', { queue, sessionTitle: kind === 'chapter' ? 'Study chapter' : kind === 'extra' ? 'Extra review' : 'Today’s review' });
}

function renderToday(root, daily, decks) {
  const { target, correct, streak } = daily;
  const chapter = decks.find(deck => deck.id === (daily.chapter ?? 'hw_20261210_class'));
  const complete = correct.size >= target;
  const goal = el('input', { type: 'number', min: 1, max: 500, value: target, required: '', inputmode: 'numeric', 'aria-label': 'Daily review goal' });
  const settings = el('details', { class: 'goal-settings' }, el('summary', {}, 'Change goal'),
    el('form', { class: 'goal-form', onsubmit: async event => {
      event.preventDefault();
      await DB.setDailyGoal(goal.valueAsNumber, reviewDay());
      window.YukaSync?.scheduleBackup();
      await render();
    } }, el('label', {}, 'Correct answers per day', goal), el('button', { class: 'btn', type: 'submit' }, 'Save')));
  const progress = mediaProgress(Math.min(100, 100 * correct.size / target), 'Daily review progress');
  progress.classList.toggle('ready', complete);
  root.append(el('section', { class: 'deck home-section today-section' },
    el('div', { class: 'today-heading' }, el('h2', {}, 'Today'),
      el('span', { class: 'pill' }, `${streak}-day streak`)),
    el('p', { class: 'today-count' }, `${correct.size} / ${target} correct`, complete ? ' · Goal complete' : ''),
    progress,
    el('button', { class: 'btn primary', type: 'button', onclick: () => startDailyReview(chapter?.id, complete ? 'extra' : 'today') },
      complete ? 'Review extra' : 'Continue today'),
    settings));

  const picker = el('select', { 'aria-label': 'Current chapter', onchange: async event => {
    await DB.setMeta('currentChapter', event.target.value);
    await render();
  } }, el('option', { value: '' }, 'Choose a chapter'));
  for (const deck of decks) picker.append(el('option', { value: deck.id }, deck.title));
  picker.value = chapter?.id || '';
  const classSection = el('section', { class: 'deck home-section' },
    el('h2', {}, 'Class'), el('label', { class: 'chapter-pick' }, 'Current chapter', picker),
    el('div', { class: 'class-actions' },
      el('button', { type: 'button', class: 'btn', disabled: chapter ? null : '', onclick: () => startDailyReview(chapter.id, 'chapter') }, 'Study chapter'),
      el('button', { type: 'button', class: 'btn', onclick: () => app.go('chapter-import') }, 'Add vocabulary')));
  root.append(classSection);
}

function renderChapterImport(root) {
  $('#title').textContent = 'Add vocabulary';
  const title = el('input', { required: '', placeholder: 'Chapter title' });
  const content = el('textarea', { required: '', rows: 10, placeholder: 'pinyin - English meaning' });
  const error = el('p', { class: 'hint', role: 'status' });
  const submit = el('button', { class: 'btn primary', type: 'submit' }, 'Save chapter');
  root.append(el('form', { class: 'chapter-form', onsubmit: async event => {
    event.preventDefault();
    const name = title.value.trim();
    const lines = content.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const cards = lines.map(line => parseTextUpload(line, name).cards[0]);
    if (!name || !cards.length || cards.some(card => !card || /\p{Script=Han}/u.test(card.pinyin + card.meaning))) {
      error.textContent = 'Enter a chapter title and one pinyin - English pair per line.';
      return;
    }
    submit.disabled = true;
    try {
      const deck = await importDeck({ title: name, cards }, false);
      await DB.setMeta('currentChapter', deck.id);
      await app.back();
    } catch (err) {
      error.textContent = 'Could not save the chapter. Try again.';
      submit.disabled = false;
    }
  } }, el('label', {}, 'Chapter title', title), el('label', {}, 'Vocabulary', content),
  el('p', { class: 'hint' }, 'Enter one pinyin - English pair per line.'), error, submit));
}
