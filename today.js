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

const DAILY_GROUPS = [
  ['zh2en', 'Recognition'],
  ['en2zh', 'Recall'],
  ['tone', 'Tones'],
];

function dailyMeaningMode(card) {
  if (card.recallFirst) return 'en2zh';
  const hasRecalled = card.enZhState.reps > 0 || (card.enZhState.lapses > 0 && card.zhEnState.reps > 0);
  return hasRecalled || card.zhEnState.reps >= 2 ? 'en2zh' : 'zh2en';
}

function planDailyReview(all, chapterId, kind, { target, correct, missed }, time = now()) {
  const limit = kind === 'chapter' ? Infinity : kind === 'extra' ? 20 : Math.max(0, target - correct.size);
  const groups = new Map(DAILY_GROUPS.map(([mode]) => [mode, []]));
  const selected = new Map();
  const retries = new Set(missed);
  for (const c of all) {
    if (c.retirement?.retired) continue;
    ensureStates(c);
    const inChapter = c.deckId === chapterId;
    if (!inChapter && !isMet(c)) continue;
    const meaning = dailyMeaningMode(c);
    const needsFirstRecall = c.recallFirst && !c.enZhState.reps;
    const modes = kind === 'chapter' || needsFirstRecall || !isMet(c) || !cardHasTones(c)
      ? [meaning] : [meaning, 'tone'];
    for (const mode of modes) {
      const key = reviewKey(c, mode);
      if (kind !== 'chapter' && correct.has(key)) continue;
      const state = stateForMode(c, mode);
      const retry = retries.has(key);
      if (kind !== 'chapter' && state.due > time && isMastered(state) && !retry) continue;
      groups.get(mode).push({ c, mode, inChapter, retry, due: state.due <= time });
    }
  }
  for (const items of groups.values()) {
    items.sort((a, b) => Number(b.retry) - Number(a.retry)
      || Number(b.inChapter) - Number(a.inChapter)
      || Number(b.due) - Number(a.due)
      || stateForMode(a.c, a.mode).due - stateForMode(b.c, b.mode).due);
  }
  function take(mode, count) {
    let added = 0;
    for (const item of groups.get(mode)) {
      if (added >= count || selected.size >= limit) break;
      if (selected.has(item.c.id)) continue;
      selected.set(item.c.id, item);
      added++;
    }
  }
  if (kind === 'today') {
    const small = Math.round(target / 5);
    const quotas = { zh2en: small, en2zh: target - 2 * small, tone: small };
    for (const key of correct) {
      const mode = key.slice(key.lastIndexOf(':') + 1);
      if (Object.hasOwn(quotas, mode)) quotas[mode]--;
    }
    // Keep the saved retries in the session even if the mix has changed.
    for (const mode of ['zh2en', 'en2zh', 'tone']) {
      const count = groups.get(mode).filter(item => item.retry && !selected.has(item.c.id)).length;
      const before = selected.size;
      take(mode, count);
      quotas[mode] -= selected.size - before;
    }
    // Reserve tone slots first. Meaning and tone can compete for the same card.
    for (const mode of ['tone', 'zh2en', 'en2zh']) take(mode, Math.max(0, quotas[mode]));
  }
  for (const mode of ['en2zh', 'zh2en', 'tone']) take(mode, Infinity);
  return DAILY_GROUPS.flatMap(([mode]) => [...selected.values()].filter(item => item.mode === mode)
    .sort((a, b) => Number(a.retry) - Number(b.retry)));
}

async function startDailyReview(chapterId, kind) {
  const daily = await dailySummary();
  const all = kind === 'chapter' ? await DB.cardsFor(chapterId) : await activeCards();
  const queue = planDailyReview(all, chapterId, kind, daily);
  await app.go('mixed', { queue, staged: true, sessionTitle: kind === 'chapter' ? 'Study chapter' : kind === 'extra' ? 'Extra review' : 'Today’s review' });
}

function renderToday(root, daily, decks, vocabulary) {
  const { target, correct, streak } = daily;
  const chapter = decks.find(deck => deck.id === (daily.chapter ?? 'hw_20261229_everyday'));
  const complete = correct.size >= target;
  const progress = mediaProgress(Math.min(100, 100 * correct.size / target), 'Daily review progress');
  progress.classList.toggle('ready', complete);
  root.append(el('section', { class: 'deck home-section today-section' },
    el('div', { class: 'today-heading' }, el('h2', {}, 'Today'),
      el('span', { class: 'pill' }, `${streak}-day streak`)),
    el('p', { class: 'today-count' }, `${correct.size} / ${target} correct`, complete ? ' · Goal complete' : ''),
    progress));
  const media = el('section', { class: 'study-media-stats', 'aria-label': 'Media progress' });
  renderStudyMediaStats(media);
  root.append(el('section', { class: 'study-stats', 'aria-label': 'Vocabulary progress' },
    studyStat('Words known', vocabulary.known), studyStat('Words mastered', vocabulary.mastered)), media);

  const picker = el('select', { 'aria-label': 'Current chapter', onchange: async event => {
    await DB.setMeta('currentChapter', event.target.value);
    await render();
  } }, el('option', { value: '' }, 'Choose a chapter'));
  for (const deck of decks) picker.append(el('option', { value: deck.id }, deck.title));
  picker.value = chapter?.id || '';
  const classSection = el('section', { class: 'deck home-section' },
    el('label', { class: 'chapter-pick' }, 'Current chapter', picker),
    el('div', { class: 'class-actions' },
      el('button', { type: 'button', class: 'btn', disabled: chapter ? null : '', onclick: () => startDailyReview(chapter.id, 'chapter') }, 'Study chapter')));
  root.append(classSection, el('button', { class: 'btn list-action', type: 'button',
    onclick: () => app.go('decks') }, 'Your decks', el('span', { 'aria-hidden': 'true' }, '›')),
    el('div', { class: 'today-action' }, el('button', { class: 'btn primary', type: 'button',
      onclick: () => startDailyReview(chapter?.id, complete ? 'extra' : 'today') }, complete ? 'Review extra' : 'Continue today')));
  return media;
}

function studyStat(label, value) {
  return el('div', { class: 'study-stat' }, el('strong', {}, value == null ? '–' : value.toLocaleString()),
    el('span', {}, label));
}

function renderStudyMediaStats(root, stats) {
  root.replaceChildren(el('p', { class: 'study-media-label' }, '90% vocabulary coverage',
      stats?.passed ? el('span', {}, ` · ${stats.passed} Focus passed`) : null),
    el('div', { class: 'study-stats media-stats' }, studyStat('Videos', stats?.videos),
      studyStat('Films', stats?.films), studyStat('Songs', stats?.songs)));
}

function reviewGoalForm(target) {
  const goal = el('input', { type: 'number', min: 1, max: 500, value: target, required: '', inputmode: 'numeric' });
  return el('form', { class: 'goal-form', onsubmit: async event => {
    event.preventDefault();
    await DB.setDailyGoal(goal.valueAsNumber, reviewDay());
    window.YukaSync?.scheduleBackup();
    toast('Daily goal saved');
  } }, el('label', {}, 'Correct answers per day', goal), el('button', { class: 'btn', type: 'submit' }, 'Save goal'));
}

function renderChapterImport(root) {
  $('#title').textContent = 'Add vocabulary';
  const title = el('input', { required: '', placeholder: 'Chapter title' });
  root.append(el('button', { class: 'btn ghost import-file', type: 'button', onclick: () => $('#fileInput').click() }, 'Upload a vocabulary file'));
  const content = el('textarea', { required: '', rows: 10, placeholder: 'pinyin - English meaning' });
  const error = el('p', { class: 'hint', role: 'status' });
  const submit = el('button', { class: 'btn primary', type: 'submit' }, 'Save chapter');
  root.append(el('form', { class: 'chapter-form', onsubmit: async event => {
    event.preventDefault();
    const name = title.value.trim();
    const lines = content.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const cards = lines.map(line => parseTextUpload(line, name).cards[0]);
    const invalid = cards.findIndex(card => !card || /\p{Script=Han}/u.test(card.pinyin + card.meaning));
    if (!name || !cards.length || invalid >= 0) {
      error.textContent = invalid < 0 ? 'Enter a chapter title and at least one word.' : `Vocabulary entry ${invalid + 1} needs a pinyin - English pair.`;
      return;
    }
    submit.disabled = true;
    try {
      const deck = await importDeck({ title: name, source: 'Class vocabulary', cards }, false);
      await DB.setMeta('currentChapter', deck.id);
      await app.back();
    } catch (err) {
      error.textContent = 'Could not save the chapter. Try again.';
      submit.disabled = false;
    }
  } }, el('label', {}, 'Chapter title', title), el('label', {}, 'Vocabulary', content),
  el('p', { class: 'hint' }, 'Enter one pinyin - English pair per line.'), error, submit));
}
