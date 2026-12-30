const FOCUS_CURRENT = 5;
const FOCUS_LESSONS = {
  5: [
    {
      title: 'Who gets to buy the house?', start: 0, end: 310000,
      words: [
        ['mv_62b46f24ae4020', 'Tā huì gěi wǒmen ____.', '他会给我们____。', 'He would ____ places to us. (recommend)'],
        ['mv_3ef9d19f9fd5b4', 'Tāmen huì shuō gē, jiě, lái ____ nǐ.', '他们会说哥、姐，来____你。', 'They use forms of address like brother or sister to ____ you. (show respect for)'],
        ['mv_0cfa09d980cbc1', 'Suǒyǐ dāngshí wǒ juéde hěn ____.', '所以当时我觉得很____。', 'So I felt very ____ at the time. (angry)'],
      ],
      checks: [
        ['What were the couple looking at buying?', 'A home', 'A car', 'Furniture'],
        ['Who did the salesperson hand the paper to?', 'Her husband', 'Her', 'A coworker'],
        ['How did her husband answer the pitch?', 'He said they didn’t need it', 'He asked for a discount', 'He agreed to buy it'],
        ['How did she feel about the salesperson’s assumption?', 'Angry', 'Relieved', 'Proud'],
        ['Who did her husband say makes the big decisions?', 'His wife', 'His friends', 'His parents'],
      ],
    },
    {
      title: 'Who gets greeted at dinner?', start: 310000, end: 620000,
      words: [
        ['mv_c31abccbf3a5c1', 'Tāmen de ____ yě měitiān hěn kāixīn.', '他们的____也每天很开心。', 'Their ____ are cheerful every day. (servers)'],
        ['mv_b025af812c08b6', 'Tā juéde tā de gē yào ____.', '她觉得她的哥要____。', 'She thought the man was going to ____. (pay)'],
        ['mv_fbb4e755bb2386', 'Ràng wǒmen juéde zhè shì ____ de.', '让我们觉得这是____的。', 'Make us feel that it’s ____. (fair)'],
      ],
      checks: [
        ['What kind of restaurant is the first example about?', 'Hot pot', 'A bakery', 'A coffee shop'],
        ['Why might a server focus on the man?', 'She assumes he’ll pay', 'He works there', 'He booked a party'],
        ['Who says she’s the one spending money in her household?', 'The woman telling the restaurant story', 'The server', 'The man at the restaurant'],
        ['How does she want staff to speak to a couple?', 'Speak to both people', 'Always speak to the person who pays', 'Wait until one of them asks'],
        ['How does the next speaker describe her experience?', 'A little different from the other two', 'Exactly the same as both others', 'Something she can’t remember'],
      ],
    },
    {
      title: 'Invisible at the table', start: 620000, end: 932000,
      words: [
        ['mv_70824562078a4e', 'Tā gěi wǒ de nánpéngyou ____.', '他给我的男朋友____。', 'He gave my boyfriend the ____. (menu)'],
        ['mv_70b208202ce59f', 'Wǒ de nǚpéngyou lái ____.', '我的女朋友来____。', 'My girlfriend will ____. (choose)'],
        ['mv_c31abccbf3a5c1', 'Nà ge ____ méiyǒu kàn wǒ.', '那个____没有看我。', 'That ____ didn’t look at me. (server)'],
      ],
      checks: [
        ['Where was the restaurant in this story?', 'Hong Kong', 'Beijing', 'Shenzhen'],
        ['What kind of restaurant did they go to?', 'A Michelin restaurant', 'A street food stall', 'A school cafeteria'],
        ['Who did the server keep asking questions?', 'Her boyfriend', 'Both of them', 'Her'],
        ['What bothered her about the server’s eye contact?', 'He never looked at her', 'He stared at her the whole time', 'He looked at both of them equally'],
        ['What did a friend suggest the boyfriend say?', 'My girlfriend will choose', 'Please bring the bill', 'We’ll come back tomorrow'],
      ],
    },
    {
      title: 'What would you do next?', start: 932000, end: 1243000,
      words: [
        ['mv_8a55e358bb6632', 'Wǒ bǎ càidān ná guòlái ____.', '我把菜单拿过来____。', 'I take the menu so I can ____. (order food)'],
        ['mv_b631a889f98c1b', 'Xià cì yě yào ____ dào bié de kèrén.', '下次也要____到别的客人。', 'Next time, pay attention to the other guests too. (take care of)'],
        ['mv_fbb4e755bb2386', 'Nǐ yīnggāi duì wǒmen shì ____ de.', '你应该对我们是____的。', 'You should treat us ____. (fairly)'],
      ],
      checks: [
        ['Where were the servers in the next example?', 'Bali', 'Hong Kong', 'Morocco'],
        ['What does one woman suggest doing with the menu?', 'Take it and order for herself', 'Put it down and leave', 'Hand it back without ordering'],
        ['Should a server treat the person paying better?', 'No, both guests should get service', 'Yes, if it’s a nice restaurant', 'Yes, if they pay in cash'],
        ['Why might one speaker choose not to explain the problem?', 'She doesn’t see herself as the server’s teacher', 'She wants the server to guess her order', 'She thinks nobody can hear her'],
        ['What can make her less upset?', 'The server includes her by asking her too', 'The server offers free food', 'Her boyfriend orders quickly'],
      ],
    },
    {
      title: 'Culture and speaking up', start: 1243000, end: 1546266,
      words: [
        ['mv_01cd829c5b7e45', 'Wǒ bú huì tài ____ zhè jiàn shìqing.', '我不会太____这件事情。', 'I wouldn’t ____ too much about this. (care)'],
        ['mv_6e82f8a4208339', 'Wǒmen yīnggāi zūnzhòng tāmen de ____.', '我们应该尊重他们的____。', 'We should respect their ____. (culture)'],
        ['mv_1375012f2db23b', 'Tā lái ____.', '她来____。', 'She’ll ____. (decide)'],
      ],
      checks: [
        ['Why is one speaker less inclined to take it personally abroad?', 'She’s in someone else’s country and considers local culture', 'She never eats out abroad', 'She sits at a separate table'],
        ['What can a partner say if a server only speaks to him?', 'Ask my wife', 'Bring us the bill', 'I’ll do all the talking'],
        ['How does one boyfriend help her feel included?', 'He lets her decide', 'He asks her to wait outside', 'He orders before the server arrives'],
        ['Who do they invite to share their own views?', 'The viewers', 'Only restaurant owners', 'Only their partners'],
        ['Why do they think speaking up can help?', 'Some people may not have thought about the issue', 'It makes dinner cheaper', 'It lets them skip the line'],
      ],
    },
  ],
  103: [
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
  ],
};

const FOCUS_PASS = 4;
const FOCUS_QUESTION_COUNT = 5;
const focusKey = step => `focusVideo:${step}`;

async function renderFocusVideo(root, title, words, summaryOnly, segmentStart) {
  const segments = FOCUS_LESSONS[title.step];
  const progress = await DB.getMeta(focusKey(title.step)) || {};
  const passed = segment => (progress[segment.start]?.best ?? 0) >= FOCUS_PASS;
  const count = segments.filter(passed).length;
  const section = el('section', { class: 'focus-video deck', 'aria-label': 'Focus video' });
  root.append(section);
  section.append(el('span', { class: 'focus-kicker' }, 'Focus video'),
    el('h3', {}, title.title),
    el('div', { class: 'focus-track', 'aria-label': `${count} of ${segments.length} segments passed` },
      ...segments.map(segment => el('span', { class: passed(segment) ? 'passed' : '' }))),
    el('p', { class: 'sub' }, `${count} of ${segments.length} segments passed`));
  if (summaryOnly) {
    section.append(el('button', { class: 'btn primary', type: 'button', onclick: () => app.go('focus', { step: title.step }) },
      count === segments.length ? 'Revisit focus video' : 'Open focus video'));
    return;
  }

  const active = segments.find(segment => segment.start === segmentStart);
  if (!active) {
    const list = el('ul', { class: 'focus-segment-list' });
    for (const segment of segments) {
      const status = passed(segment) ? '✓ Passed' : 'Not passed yet';
      list.append(el('li', {}, el('button', {
        class: 'btn focus-segment-link', type: 'button',
        onclick: () => app.go('focus', { step: title.step, segmentStart: segment.start }),
      }, el('span', {}, el('strong', {}, segment.title),
        el('small', {}, `${captionTime(segment.start)}–${captionTime(segment.end)}`)),
      el('span', { class: `focus-status${passed(segment) ? ' passed' : ''}` }, status))));
    }
    section.append(list, el('button', { class: 'btn ghost focus-library-link', type: 'button',
      onclick: () => app.go('movie', { step: title.step }) }, 'Full vocabulary and transcript'));
    return;
  }

  renderSegment(active);

  function renderSegment(segment) {
    const saved = progress[segment.start] || {};
    const card = el('section', { class: 'focus-segment' });
    section.append(card);
    const status = el('span', { class: 'focus-status', 'aria-live': 'polite' });
    card.append(el('h4', {}, segment.title),
      el('p', { class: 'sub' }, `${captionTime(segment.start)}–${captionTime(segment.end)} · `, status));
    const actions = el('div', { class: 'focus-practice-actions' });
    const reading = el('section', { hidden: '' });
    const quiz = el('section', { hidden: '', class: 'focus-quiz' });
    const resumeTime = el('input', { type: 'text', inputmode: 'text', placeholder: 'm:ss', 'aria-label': 'Where you stopped in the video' });
    const resumeLabel = el('label', {}, 'Stopped at ', resumeTime);
    const watch = movieLink(title.video, 'Watch on YouTube');
    watch.classList.add('btn', 'primary', 'focus-watch');
    const detail = el('p', { class: 'sub', 'aria-live': 'polite' });
    const work = segment.words.flatMap(([id, promptPinyin, promptZh, promptEn]) => {
      const word = words.find(entry => entry.id === id);
      return word?.card ? [{ word, promptPinyin, promptZh, promptEn }] : [];
    });
    let saving = false;

    function refresh() {
      const complete = (saved.best ?? 0) >= FOCUS_PASS;
      status.textContent = complete ? '✓ Passed' : 'Not passed yet';
      status.classList.toggle('passed', complete);
      detail.textContent = `${saved.watches || 0} watched · ${saved.reads || 0} read`
        + (saved.attempts ? ` · First ${saved.first}/5 · Latest ${saved.latest}/5 · Best ${saved.best}/5` : '');
      const start = saved.resume ?? segment.start;
      const destination = setTimestampLink(watch, title.video, start);
      watch.textContent = `${saved.resume == null ? 'Watch' : 'Resume'} at ${captionTime(start)} in ${destination} ↗`;
    }

    async function save(update) {
      if (saving) return false;
      saving = true;
      try {
        Object.assign(progress, await DB.saveFocusSegment(title.step, segment.start, update));
        Object.assign(saved, progress[segment.start]);
        window.YukaSync?.scheduleBackup();
        refresh();
        const markers = section.querySelector('.focus-track');
        markers.setAttribute('aria-label', `${segments.filter(passed).length} of ${segments.length} segments passed`);
        [...markers.children].forEach((marker, i) => marker.classList.toggle('passed', passed(segments[i])));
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

    async function study() {
      const cards = await DB.cardsFor(MOVIE_DECK_ID);
      const byId = new Map(cards.map(card => [card.id, card]));
      const entries = work.map(({ word, ...prompt }) => {
        const c = { ...(byId.get(word.id) ?? word.card), ...prompt };
        ensureStates(c);
        return { c, unfamiliar: !word.known && !isMastered(c.zhEnState) && !isMastered(c.enZhState) };
      });
      const recognition = entries.filter(({ unfamiliar }) => unfamiliar).map(({ c }) => ({
        c, mode: 'zh2en', firstLook: c.zhEnState.reps === 0 && c.enZhState.reps === 0,
      }));
      const recall = entries.map(({ c }) => ({ c, mode: 'en2zh' }));
      const tones = entries.filter(({ c }) => cardHasTones(c) && !isMastered(c.toneState))
        .map(({ c }) => ({ c, mode: 'tone' }));
      return app.go('mixed', { staged: true, sessionTitle: 'Focus vocabulary',
        queue: [...recognition, ...recall, ...tones] });
    }

    const read = button('Read transcript', async () => {
      reading.hidden = !reading.hidden;
      read.textContent = reading.hidden ? 'Read transcript' : 'Hide transcript';
      if (!reading.hidden) quiz.hidden = true;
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
      const setCount = segment.checks.length / FOCUS_QUESTION_COUNT;
      const offset = (saved.attempts || 0) % setCount * FOCUS_QUESTION_COUNT;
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
        const didPass = score >= FOCUS_PASS;
        const resultHeading = el('h4', { tabindex: '-1' }, didPass ? 'Segment passed' : 'Listening check complete');
        const result = el('div', { class: `focus-result${didPass ? ' passed' : ''}` }, resultHeading,
          el('div', { class: 'focus-score' }, String(score), el('span', {}, ' / 5')),
          el('p', {}, `${score} of 5 correct`));
        const answersList = el('ol', { class: 'focus-answer-list' }, ...questions.map(([question, correct], index) => {
          const answer = answers.get(`q${index}`);
          return el('li', { class: answer === correct ? 'correct' : 'incorrect' },
            el('strong', {}, question),
            el('span', {}, answer === correct ? `✓ ${correct}` : `Your answer: ${answer}`),
            answer === correct ? null : el('span', {}, `Correct answer: ${correct}`));
        }));
        const nextSegment = segments[segments.indexOf(segment) + 1];
        const nextAction = didPass && nextSegment
          ? button('Next segment', () => openSegment(nextSegment), true) : null;
        quiz.replaceChildren(result,
          el('div', { class: 'focus-result-actions' }, nextAction, button('Try another check', startCheck)),
          el('h4', {}, 'Answer review'), answersList);
        resultHeading.focus();
        result.scrollIntoView({ block: 'start' });
      });
      quiz.replaceChildren(el('p', { class: 'hint' }, 'Listen without the transcript, then answer in English.'), form);
      form.querySelector('input').focus();
    }

    if (work.length) actions.append(button(`Study ${work.length} key words`, study));
    actions.append(read, check);
    const watchControls = el('div', { class: 'focus-watch-controls' }, watch, log);
    const position = el('div', { class: 'focus-resume' }, resumeLabel, resume);
    const index = segments.indexOf(segment);
    const previous = segments[index - 1];
    const next = segments[index + 1];
    function openSegment(destination) {
      return app.replace('focus', { step: title.step, segmentStart: destination.start });
    }
    const navigation = el('nav', { class: 'focus-segment-nav', 'aria-label': 'Segments' },
      previous ? button('Previous', () => openSegment(previous)) : el('span'),
      el('span', { class: 'sub' }, `${index + 1} of ${segments.length}`),
      next ? button('Next', () => openSegment(next)) : el('span'));
    card.prepend(navigation);
    card.append(detail, watchControls, position, el('h4', { class: 'focus-practice-heading' }, 'Practice'),
      actions, reading, quiz);
    refresh();
  }
}
