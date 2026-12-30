const FOCUS_STEP = 103;
const FOCUS_SEGMENTS = [
  {
    title: 'A house in Morocco', start: 0, end: 350900,
    words: [
      ['mv_3252daa0e81927', 'Tā yǒu yí ge ____.', '它有一个____。', 'It has a ____. (mattress)'],
      ['mv_3d64d90b280182', 'Yě yǒu ____.', '也有____。', 'It also has a ____. (roof)'],
      ['mv_81619aa654bd93', 'Yīnwèi wǎnshang yǒu hěn duō de ____.', '因为晚上有很多的____。', 'Because there are lots of ____ at night. (stars)'],
      ['mv_cd99b225a08ea0', 'Wǒ bú huì shuō tāmen de ____.', '我不会说他们的____。', 'I can’t speak their ____. (language)'],
    ],
    checks: [
      ['Where did Jiaqi stay?', 'Morocco', 'Beijing', 'Shanghai'],
      ['What could she sleep on?', 'A mattress', 'A sofa', 'A chair'],
      ['Why did she stay somewhere so basic?', 'She had little money while traveling', 'She wanted to be near her school', 'She had lost her keys'],
      ['What work did she do there?', 'She helped build a house', 'She cooked dinner', 'She cleaned guest rooms'],
      ['What could she see at night from the roof?', 'Lots of stars', 'Cars going by', 'Lights from a hotel'],
      ['What was the house made of?', 'Earth', 'Wood', 'Glass'],
      ['What did the others compare the house to?', 'A place for animals', 'A hotel room', 'A school'],
      ['What did she get in exchange for work?', 'A place to stay and food', 'A plane ticket', 'A new phone'],
      ['What did she move up to the roof?', 'Her mattress', 'A table', 'Her suitcase'],
      ['What made the place feel like another world?', 'She didn’t speak the language or know much about the culture', 'She already knew everyone', 'It reminded her of her hometown'],
    ],
  },
  {
    title: 'A tiny room in Beijing', start: 350900, end: 621333,
    words: [
      ['mv_8268942825a46f', 'Érqiě hěn ____.', '而且很____。', 'And it was very ____. (noisy)'],
      ['mv_0ad4bf9a33a5ec', 'Tā jiù zài wǒ de ěrduo ____ shuōhuà.', '他就在我的耳朵____说话。', 'It felt like he was talking right ____ my ear. (next to)'],
      ['mv_92c1b6c8fd3f40', 'Rúguǒ wǒ qù ____…', '如果我去____……', 'If I go ____… (traveling)'],
    ],
    checks: [
      ['What was the only thing in Sasha’s room?', 'A bed', 'A desk', 'A chair'],
      ['Which city was the room in?', 'Beijing', 'Shanghai', 'Chongqing'],
      ['How close did the voices sound?', 'Right by her ear', 'Far down the street', 'Like they were upstairs'],
      ['Where were the beds in the next room?', 'Right beside her bed', 'Across the hall', 'On another floor'],
      ['What does someone tease Sasha about doing four or five times a day?', 'Eating meals', 'Calling home', 'Taking naps'],
      ['What could Sasha do as soon as she opened the door?', 'Get into bed', 'Open a window', 'Make tea'],
      ['How was the big house arranged?', 'Many people lived in small rooms', 'One family used the whole house', 'Everyone slept in one room'],
      ['Which room did Sasha have?', 'The smallest', 'The biggest', 'The one on the roof'],
      ['What could Jiaqi use as her bedroom?', 'The roof', 'The kitchen', 'The next room'],
      ['What does the speaker near the end want to avoid eating on trips?', 'The same food she eats at home', 'Anything she has never tried', 'Anything cooked by friends'],
    ],
  },
  {
    title: 'Life below ground', start: 621333, end: 882566,
    words: [
      ['mv_ced95f7fdf527c', 'Wǒ de fángzi zài ____.', '我的房子在____。', 'My place was ____. (underground)'],
      ['mv_cc13bb1556320f', 'Tāmen de gōngzuò shì zuò ____.', '他们的工作是做____。', 'Their job was making ____. (breakfast)'],
      ['mv_0177d9ff3d50d5', 'Hěn ____.', '很____。', 'It was very ____. (cheap)'],
      ['mv_1ebc6f41710493', 'Wǒ zhù le chàbuduō ____.', '我住了差不多____。', 'I lived there for about ____. (half a year)'],
    ],
    checks: [
      ['Where was Fanfan’s room?', 'Below ground', 'On the roof', 'Above a shop'],
      ['What did the neighbors on the left make to sell?', 'Breakfast', 'Clothes', 'Furniture'],
      ['Around what time did those neighbors get up?', 'Three in the morning', 'Six in the morning', 'Nine in the morning'],
      ['How much was the rent per month?', 'About 600 yuan', 'About 60 yuan', 'About 1,600 yuan'],
      ['Whose place do the others vote the worst?', 'Fanfan’s', 'Jiaqi’s', 'Sasha’s'],
      ['What made Fanfan’s room so dark?', 'It had no windows or sunlight', 'She painted it black', 'The light broke one night'],
      ['When did the noise keep her from sleeping?', 'At night and early in the morning', 'Only in the afternoon', 'Only on weekends'],
      ['How long did she live there?', 'About half a year', 'About two weeks', 'About two years'],
      ['What would bring Jiaqi back for one night?', 'Seeing the stars', 'Meeting old neighbors', 'Eating breakfast'],
      ['Why does Fanfan say she wouldn’t go back?', 'It was too loud to sleep', 'It was too far from Beijing', 'The rent was too high'],
    ],
  },
];

const FOCUS_PASS = 4;
const FOCUS_QUESTION_COUNT = 5;
const FOCUS_KEY = 'focusVideo:103';

async function renderFocusVideo(root, title, words, summaryOnly) {
  const progress = await DB.getMeta(FOCUS_KEY) || {};
  const passed = segment => (progress[segment.start]?.best ?? 0) >= FOCUS_PASS;
  const count = FOCUS_SEGMENTS.filter(passed).length;
  const section = el('section', { class: 'focus-video deck', 'aria-label': 'Focus video' });
  root.append(section);
  section.append(el('span', { class: 'focus-kicker' }, 'Focus video'),
    el('h3', {}, summaryOnly ? title.title : 'Your listening practice'),
    el('div', { class: 'focus-track', 'aria-label': `${count} of ${FOCUS_SEGMENTS.length} segments passed` },
      ...FOCUS_SEGMENTS.map(segment => el('span', { class: passed(segment) ? 'passed' : '' }))),
    el('p', { class: 'sub' }, `${count} of ${FOCUS_SEGMENTS.length} segments passed`));
  if (summaryOnly) {
    section.append(el('button', { class: 'btn primary', type: 'button', onclick: () => app.go('movie', { step: FOCUS_STEP }) },
      count === FOCUS_SEGMENTS.length ? 'Revisit focus video' : 'Open focus video'));
    return;
  }

  const next = FOCUS_SEGMENTS.find(segment => !passed(segment));
  for (const segment of FOCUS_SEGMENTS) {
    const saved = progress[segment.start] || {};
    const card = el('details', { class: 'focus-segment', open: segment === next ? '' : null });
    section.append(card);
    const status = el('span', { class: 'focus-status', 'aria-live': 'polite' });
    card.append(el('summary', {},
      el('span', {}, el('strong', {}, segment.title),
        el('small', {}, `${captionTime(segment.start)}–${captionTime(segment.end)}`)), status));
    const actions = el('div', { class: 'focus-actions' });
    const reading = el('section', { hidden: '' });
    const quiz = el('section', { hidden: '', class: 'focus-quiz' });
    const resumeTime = el('input', { type: 'text', inputmode: 'text', placeholder: 'm:ss', 'aria-label': 'Where you stopped in the video' });
    const resumeLabel = el('label', {}, 'Stopped at ', resumeTime);
    const watchUrl = new URL(title.video);
    const watch = movieLink(watchUrl.href, 'Watch on YouTube');
    const detail = el('p', { class: 'sub', 'aria-live': 'polite' });
    const work = segment.words.flatMap(([id, promptPinyin, promptZh, promptEn]) => {
      const word = words.find(entry => entry.id === id);
      return word?.card ? [{ word, promptPinyin, promptZh, promptEn }] : [];
    });
    let saving = false;

    function refresh() {
      const complete = (saved.best ?? 0) >= FOCUS_PASS;
      status.textContent = complete ? '✓ Passed' : saved.attempts ? `${saved.best}/5 best` : '4/5 to pass';
      status.classList.toggle('passed', complete);
      detail.textContent = `${saved.watches || 0} watched · ${saved.reads || 0} read`
        + (saved.attempts ? ` · First ${saved.first}/5 · Latest ${saved.latest}/5 · Best ${saved.best}/5` : '');
      const start = saved.resume ?? segment.start;
      watchUrl.searchParams.set('t', `${Math.floor(start / 1000)}s`);
      watch.href = watchUrl.href;
      watch.textContent = `${saved.resume == null ? 'Watch' : 'Resume'} at ${captionTime(start)} ↗`;
    }

    async function save(update) {
      if (saving) return false;
      saving = true;
      try {
        Object.assign(progress, await DB.saveFocusSegment(segment.start, update));
        Object.assign(saved, progress[segment.start]);
        window.YukaSync?.scheduleBackup();
        refresh();
        const markers = section.querySelector('.focus-track');
        markers.setAttribute('aria-label', `${FOCUS_SEGMENTS.filter(passed).length} of ${FOCUS_SEGMENTS.length} segments passed`);
        [...markers.children].forEach((marker, i) => marker.classList.toggle('passed', passed(FOCUS_SEGMENTS[i])));
        markers.nextElementSibling.textContent = markers.getAttribute('aria-label');
        return true;
      } catch {
        toast('Could not save your progress. Try again.');
        return false;
      } finally {
        saving = false;
      }
    }
    const button = (label, onclick, primary = false) => el('button', {
      class: primary ? 'btn primary' : 'btn ghost', type: 'button', onclick,
    }, label);
    const log = button('Log full watch', async () => {
      if (await save({ watches: (saved.watches || 0) + 1, resume: null })) {
        resumeTime.value = '';
        toast('Watch logged');
      }
    });
    const resume = button('Save position', async () => {
      const parts = /^(\d+):([0-5]\d)$/.exec(resumeTime.value.trim());
      const time = parts ? (Number(parts[1]) * 60 + Number(parts[2])) * 1000 : NaN;
      if (!(time >= segment.start && time < segment.end)) {
        toast('Enter a time within this segment, like 7:05.');
        return;
      }
      if (await save({ resume: time })) toast('Position saved');
    });
    if (saved.resume != null) resumeTime.value = captionTime(saved.resume);

    function study() {
      return app.go('mixed', { staged: true, sessionTitle: 'Focus vocabulary',
        queue: work.map(({ word, ...prompt }) => ({ c: { ...word.card, ...prompt }, mode: 'en2zh' })) });
    }

    const read = button('Read transcript', async () => {
      reading.hidden = !reading.hidden;
      read.textContent = reading.hidden ? 'Read transcript' : 'Hide transcript';
      if (!reading.hidden && !reading.childNodes.length) {
        const passage = el('div');
        reading.append(passage, button('Log reading', async () => {
          if (await save({ reads: (saved.reads || 0) + 1 })) toast('Reading logged');
        }));
        await renderMovieReading(passage, title, words, study, segment);
      }
    });
    const check = button('Start listening check', startCheck);
    function startCheck() {
      quiz.hidden = false;
      reading.hidden = true;
      read.textContent = 'Read transcript';
      const offset = (saved.attempts || 0) % 2 * FOCUS_QUESTION_COUNT;
      const questions = segment.checks.slice(offset, offset + FOCUS_QUESTION_COUNT);
      const form = el('form');
      const submit = el('button', { class: 'btn primary', type: 'submit' }, 'Score check');
      questions.forEach(([question, correct, ...alternatives], index) => {
        const field = el('fieldset', {}, el('legend', {}, question));
        for (const option of shuffle([correct, ...alternatives])) {
          field.append(el('label', {}, el('input', { type: 'radio', name: `q${index}`, value: option, required: '' }), option));
        }
        form.append(field);
      });
      form.append(submit);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const answers = new FormData(form);
        const score = questions.filter(([, correct], index) => answers.get(`q${index}`) === correct).length;
        submit.disabled = true;
        if (!await save({ attempts: (saved.attempts || 0) + 1, first: saved.first ?? score,
          latest: score, best: Math.max(saved.best ?? 0, score) })) {
          submit.disabled = false;
          return;
        }
        quiz.replaceChildren(el('h4', { tabindex: '-1' }, score >= FOCUS_PASS ? `${score}/5 · Segment passed` : `${score}/5 · Try another listen`),
          el('ul', {}, ...questions.map(([question, correct], index) =>
            el('li', {}, `${answers.get(`q${index}`) === correct ? '✓' : '○'} ${question} ${correct}.`))),
          button('Try another check', startCheck));
        quiz.querySelector('h4').focus();
      });
      quiz.replaceChildren(el('p', { class: 'hint' }, 'Listen without the transcript, then answer in English.'), form);
      form.querySelector('input').focus();
    }

    actions.append(watch, log, read);
    if (work.length) actions.append(button(`Study ${work.length} key words`, study, true));
    actions.append(check);
    card.append(detail, actions, el('div', { class: 'focus-resume' }, resumeLabel, resume), reading, quiz);
    refresh();
  }
  section.append(el('p', { class: 'hint' }, 'Watch in your preferred browser and log each full replay here.'));
}
