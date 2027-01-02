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
    const modes = kind === 'chapter' || needsFirstRecall || !isMet(c) || !hasThirdMode(c)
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
  const chapter = decks.find(deck => deck.id === (daily.chapter ?? DEFAULT_CHAPTER));
  const complete = correct.size >= target;
  const percent = Math.min(100, 100 * correct.size / target);
  const goal = el('div', { class: `home-goal-ring${complete ? ' complete' : ''}`,
    style: `--goal-fill:${percent}%`, role: 'progressbar',
    'aria-label': 'Daily review goal', 'aria-valuemin': '0', 'aria-valuemax': target,
    'aria-valuenow': Math.min(correct.size, target), 'aria-valuetext': `${correct.size} of ${target} correct` },
    el('div', { class: 'home-goal-value', 'aria-hidden': 'true' },
      el('strong', {}, correct.size.toLocaleString()), el('span', {}, `of ${target}`)));
  const dailyAction = el('button', { class: 'btn home-review', type: 'button',
    onclick: () => startDailyReview(chapter?.id, complete ? 'extra' : 'today') },
    complete ? 'Review extra' : 'Continue today', el('span', { 'aria-hidden': 'true' }, '→'));
  root.append(el('section', { class: 'home-daily', 'aria-labelledby': 'home-daily-title' },
    el('div', { class: 'home-daily-top' },
      el('div', {}, el('h2', { id: 'home-daily-title' }, 'Today'),
        el('p', { class: 'home-goal-status' }, complete ? '✓ Daily goal complete' : 'Daily review goal'),
        el('p', { class: 'home-streak' }, el('span', { class: 'home-streak-dot', 'aria-hidden': 'true' }),
          `${streak}-day streak`)), goal), dailyAction));

  const media = el('div', { class: 'home-media-detail' });
  const vocabularyHeader = el('div', { class: 'home-section-header' }, el('h2', {}, 'Vocabulary'));
  if (!GERMAN_EDITION) {
    const details = el('dialog', { class: 'deck-dialog', 'aria-labelledby': 'home-media-title' },
      el('h2', { id: 'home-media-title' }, 'Media progress'), media,
      el('button', { class: 'btn ghost', type: 'button', onclick: () => details.close() }, 'Done'));
    vocabularyHeader.append(el('button', { class: 'home-text-action', type: 'button',
      onclick: () => details.showModal() }, 'Media progress'));
    renderStudyMediaStats(media);
    root.append(details);
  }
  root.append(el('section', { class: 'home-vocabulary', 'aria-label': 'Vocabulary progress' }, vocabularyHeader,
    el('div', { class: 'study-stats' }, studyStat('Words known', vocabulary.known),
      studyStat('Words mastered', vocabulary.mastered))));

  const chapterDialog = el('dialog', { class: 'deck-dialog', 'aria-labelledby': 'home-chapter-title' });
  const picker = el('select', { 'aria-label': 'Current chapter' }, el('option', { value: '' }, 'No chapter'));
  for (const deck of decks) picker.append(el('option', { value: deck.id }, deck.title));
  picker.value = chapter?.id || '';
  chapterDialog.append(el('h2', { id: 'home-chapter-title' }, 'Choose chapter'),
    el('form', { class: 'chapter-form', onsubmit: async event => {
      event.preventDefault();
      await DB.setMeta('currentChapter', picker.value);
      chapterDialog.close();
      await render();
    } }, picker, el('button', { class: 'btn primary', type: 'submit' }, 'Use chapter')),
    el('button', { class: 'btn ghost', type: 'button', onclick: () => chapterDialog.close() }, 'Cancel'));
  root.append(chapterDialog);

  const shortcuts = el('section', { class: 'home-practice', 'aria-labelledby': 'home-practice-title' },
    el('div', { class: 'home-section-header' }, el('h2', { id: 'home-practice-title' }, 'Practice'),
      decks.length ? el('button', { class: 'home-text-action', type: 'button', onclick: () => chapterDialog.showModal() },
        chapter ? 'Change chapter' : 'Choose chapter') : null));
  const shortcut = (icon, name, label, action) => el('button', { class: 'home-shortcut', type: 'button', onclick: action },
    el('span', { class: `home-shortcut-icon ${icon}`, 'aria-hidden': 'true' }),
    el('span', { class: 'home-shortcut-copy' }, el('strong', {}, name), el('small', {}, label)),
    el('span', { class: 'home-shortcut-arrow', 'aria-hidden': 'true' }, '›'));
  shortcuts.append(el('div', { class: 'home-shortcuts' },
    shortcut('chapter-mark', 'Study chapter', chapter?.title || 'Choose a current chapter',
      () => chapter ? startDailyReview(chapter.id, 'chapter') : decks.length ? chapterDialog.showModal() : app.go('chapter-import')),
    shortcut('decks-mark', 'Your decks', `${decks.length} active ${decks.length === 1 ? 'deck' : 'decks'}`, () => app.go('decks'))));
  root.append(shortcuts);
  return media;
}

function studyStat(label, value) {
  return el('div', { class: 'study-stat' }, el('strong', {}, value == null ? '–' : value.toLocaleString()),
    el('span', {}, label));
}

function renderStudyMediaStats(root, stats) {
  root.replaceChildren(el('p', { class: 'study-media-label' }, '90% vocabulary coverage'),
    el('div', { class: 'study-stats media-stats' }, studyStat('Videos', stats?.videos),
      studyStat('Films', stats?.films), studyStat('Songs', stats?.songs)),
    stats ? el('p', { class: 'study-media-label' }, `${stats.passed} Focus ${stats.passed === 1 ? 'video' : 'videos'} passed`) : null);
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
  if (GERMAN_EDITION) return renderGermanImport(root);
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

function parseGermanVocabulary(text) {
  const cards = [];
  const errors = [];
  const seen = new Set();
  text.split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const [kind, ...fields] = line.split('|').map(field => field.trim());
    const noun = kind.toLowerCase() === 'noun';
    const [article, term, meaning, example] = noun ? fields : ['', ...fields];
    if ((noun ? ![3, 4].includes(fields.length) || !['der', 'die', 'das'].includes(article) : kind.toLowerCase() !== 'word' || ![2, 3].includes(fields.length))
        || !term || !meaning || /^(der|die|das)\s/i.test(term)) {
      errors.push(`Line ${index + 1}: use “noun | der/die/das | noun | meaning” or “word | German | meaning”.`);
      return;
    }
    const front = noun ? `${article} ${term}` : term;
    const key = front.toLowerCase().normalize('NFC');
    if (seen.has(key)) return;
    seen.add(key);
    cards.push({ front, meaning, ...(noun && { article }), ...(example && { example }) });
  });
  return { cards, errors };
}

function renderGermanImport(root) {
  $('#title').textContent = 'Add vocabulary';
  const prompt = 'Turn my German vocabulary notes into plain text for Olingo, one entry per line. For a singular noun use: noun | der/die/das | Capitalized noun | English meaning. For other words and phrases use: word | German | English meaning. Add a short, beginner-friendly German example sentence after a final | on each line. Do not include headers or code fences. Ask me about ambiguous words or articles before producing the final list. My notes:';
  const title = el('input', { required: '', placeholder: 'e.g. Around the house' });
  const input = el('textarea', { id: 'german-vocab-input', rows: 7, required: '',
    placeholder: 'noun | der | Tisch | table\nword | heute | today' });
  const feedback = el('p', { class: 'hint', role: 'status' });
  const preview = el('section', { 'aria-label': 'Vocabulary preview', hidden: '' });
  const save = el('button', { class: 'btn primary', type: 'button' }, 'Save chapter');
  const form = el('form', { class: 'chapter-form' });
  form.append(el('label', {}, 'Chapter title', title), el('label', {}, 'Vocabulary', input),
    el('p', { class: 'hint' }, 'Use the noun format for singular nouns so they can be included in article practice.'),
    feedback, el('button', { class: 'btn', type: 'submit' }, 'Preview cards'), preview);
  form.addEventListener('input', () => {
    preview.hidden = true;
    feedback.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const name = title.value.trim();
    const { cards, errors } = parseGermanVocabulary(input.value);
    if (!name || !cards.length || errors.length) {
      preview.hidden = true;
      feedback.textContent = errors.join(' ') || 'Enter a chapter title and at least one entry.';
      return;
    }
    feedback.textContent = '';
    preview.replaceChildren(el('h2', {}, `${cards.length} ${cards.length === 1 ? 'card' : 'cards'}`),
      el('ul', {}, ...cards.map(card => el('li', {}, el('strong', { lang: 'de' }, card.front), ` — ${card.meaning}`))), save);
    preview.hidden = false;
    save.disabled = false;
    save.onclick = async () => {
      save.disabled = true;
      try {
        const deck = await importDeck({ title: name, source: 'Class vocabulary', cards }, false);
        await DB.setMeta('currentChapter', deck.id);
        toast('Chapter saved');
        await app.back();
      } catch {
        save.disabled = false;
        feedback.textContent = 'Could not save the chapter. Try again.';
      }
    };
  });
  root.append(el('div', { class: 'video-actions' },
    el('button', { class: 'btn ghost', type: 'button', onclick: async () => {
      try { await navigator.clipboard.writeText(prompt); toast('ChatGPT prompt copied'); }
      catch { feedback.textContent = prompt; }
    } }, 'Copy ChatGPT prompt'),
    el('button', { class: 'btn ghost', type: 'button', onclick: () => $('#fileInput').click() }, 'Open text file')), form);
}
