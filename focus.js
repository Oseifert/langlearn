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
        ["Tāmen xiǎng mǎi shénme?", "Fángzi", "Chē", "Jiājù"],
        ["Mài fángzi de rén bǎ zhǐ gěi le shéi?", "Tā de lǎogōng", "Tā", "Yí ge tóngshì"],
        ["Tā lǎogōng zěnme shuō?", "Bú yòng le", "Néng piányi yìdiǎn ma?", "Wǒmen mǎi ba"],
        ["Tā dāngshí juéde zěnmeyàng?", "Hěn shēngqì", "Hěn fàngxīn", "Hěn zìháo"],
        ["Tā lǎogōng shuō, dàshì shéi shuō le suàn?", "Tā de lǎopo", "Tā de péngyou", "Tā de fùmǔ"],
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
        ["Tāmen shuō de dì yī jiā diàn mài shénme?", "Huǒguō", "Miànbāo", "Kāfēi"],
        ["Fúwùyuán wèishénme xiān gēn nán de shuōhuà?", "Tā juéde nán de huì fùqián", "Nán de zài nàli gōngzuò", "Nán de dìng le zhuōzi"],
        ["Shéi shuō zài tā jiā shì tā huā qián?", "Jiǎng chī huǒguō gùshi de nǚrén", "Fúwùyuán", "Chī huǒguō de nánrén"],
        ["Tā xīwàng fúwùyuán gēn shéi shuōhuà?", "Gēn liǎng ge rén dōu shuō", "Zhǐ gēn fùqián de rén shuō", "Děng tāmen xiān kāikǒu"],
        ["Xià yí ge rén juéde zìjǐ de gùshi zěnmeyàng?", "Gēn tāmen de yǒu diǎn bù yíyàng", "Gēn tāmen de wánquán yíyàng", "Tā bù jìde le"],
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
        ["Nà jiā cāntīng zài nǎli?", "Xiānggǎng", "Běijīng", "Shēnzhèn"],
        ["Tāmen qù le shénme yàng de cāntīng?", "Mǐqílín cāntīng", "Lùbiān de xiǎochī tān", "Xuéxiào shítáng"],
        ["Fúwùyuán yìzhí zài wèn shéi?", "Tā de nánpéngyou", "Tāmen liǎng ge rén", "Tā"],
        ["Fúwùyuán zěnme kàn tā?", "Yì cì yě méi kàn tā", "Yìzhí kàn zhe tā", "Liǎng ge rén dōu kàn"],
        ["Péngyou juéde tā nánpéngyou kěyǐ zěnme shuō?", "Wǒ de nǚpéngyou lái xuǎn", "Qǐng mǎidān", "Wǒmen míngtiān zài lái"],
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
        ["Xià yí ge gùshi lǐ de cāntīng zài nǎli?", "Bālí Dǎo", "Xiānggǎng", "Móluògē"],
        ["Yǒu rén jiànyì zěnme yòng càidān?", "Ná guòlái, zìjǐ diǎncài", "Fàng xià càidān, jiù zǒu", "Bǎ càidān huán gěi fúwùyuán"],
        ["Fúwùyuán yīnggāi duì fùqián de rén gèng hǎo ma?", "Bù, liǎng wèi kèrén dōu yào zhàogù", "Duì, rúguǒ shì hǎo cāntīng", "Duì, rúguǒ tā yòng xiànjīn"],
        ["Tā wèishénme kěnéng bù xiǎng shuō zhè ge wèntí?", "Tā bú shì fúwùyuán de lǎoshī", "Tā xiǎng ràng fúwùyuán cāi tā yào shénme", "Tā juéde méi rén tīng de jiàn"],
        ["Shénme huì ràng tā méi nàme shēngqì?", "Fúwùyuán yě wèn tā", "Fúwùyuán sòng tā yì dào cài", "Tā nánpéngyou hěn kuài jiù diǎn le cài"],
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
        ["Zài guówài, tā wèishénme méi nàme zàiyì?", "Tā zài biérén de guójiā, yě huì xiǎng dào tāmen de wénhuà", "Tā zài guówài cónglái bú chūqù chīfàn", "Tā zuò zài lìng yì zhāng zhuōzi pángbiān"],
        ["Rúguǒ fúwùyuán zhǐ gēn nán de shuōhuà, nán de kěyǐ zěnme shuō?", "Nǐ wènwen wǒ de lǎopo", "Qǐng mǎidān", "Wǒ lái shuō jiù hǎo"],
        ["Yǒu yí ge nánpéngyou zěnme bāng tā?", "Ràng tā lái juédìng", "Qǐng tā zài wàimiàn děng", "Fúwùyuán hái méi lái, tā jiù diǎn le cài"],
        ["Tāmen qǐng shéi shuōshuo zìjǐ de kànfǎ?", "Kàn shìpín de péngyoumen", "Zhǐ qǐng cāntīng lǎobǎn", "Zhǐ qǐng tāmen de nánpéngyou"],
        ["Wèishénme bǎ xiǎngfǎ shuō chūlái huì yǒu bāngzhù?", "Yǒuxiē rén kěnéng méi xiǎng guo zhè ge wèntí", "Kěyǐ shǎo huā qián", "Kěyǐ bú yòng páiduì"],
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
      ["Jiāqí zài nǎli zhù?", "Móluògē", "Běijīng", "Shànghǎi"],
      ["Tā shuì zài shénme shàng?", "Chuángdiàn", "Shāfā", "Yǐzi"],
      ["Tā wèishénme zhù zài nàli?", "Tā lǚxíng de shíhou méi shénme qián", "Tā xiǎng zhù de lí xuéxiào jìn yìdiǎn", "Tā zhǎo bú dào yàoshi le"],
      ["Tā zài nàli zuò shénme gōngzuò?", "Bāng tāmen gài fángzi", "Bāng tāmen zuò wǎnfàn", "Bāng tāmen dǎsǎo fángjiān"],
      ["Wǎnshang zài fángdǐng shàng, tā kàn de jiàn shénme?", "Hěn duō xīngxing", "Hěn duō chē", "Jiǔdiàn de dēng"],
      ["Nà ge fángzi shì yòng shénme zuò de?", "Tǔ", "Mùtou", "Bōli"],
      ["Biérén shuō nà ge fángzi xiàng shénme?", "Dòngwù zhù de dìfang", "Jiǔdiàn de fángjiān", "Xuéxiào"],
      ["Tā gōngzuò yǐhòu, tāmen gěi tā shénme?", "Zhù de dìfang hé fàn", "Yì zhāng fēijī piào", "Yí bù xīn shǒujī"],
      ["Tā bǎ shénme ná dào fángdǐng shàng?", "Chuángdiàn", "Zhuōzi", "Xíngli xiāng"],
      ["Wèishénme nàli yǒu diǎn xiàng bié de shìjiè?", "Tā bú huì shuō tāmen de yǔyán, yě bù tài liǎojiě tāmen de wénhuà", "Tā rènshi měi yí ge rén", "Nàli hěn xiàng tā de jiāxiāng"],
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
      ["Sàsà de fángjiān lǐ zhǐ yǒu shénme?", "Yì zhāng chuáng", "Yì zhāng zhuōzi", "Yì bǎ yǐzi"],
      ["Nà ge fángjiān zài nǎ ge chéngshì?", "Běijīng", "Shànghǎi", "Chóngqìng"],
      ["Biérén shuōhuà de shēngyīn tīng qǐlái yǒu duō jìn?", "Hǎoxiàng jiù zài ěrduo pángbiān", "Hǎoxiàng zài hěn yuǎn de jiē shàng", "Hǎoxiàng zài lóu shàng"],
      ["Biérén de chuáng zài nǎli?", "Jiù zài tā de chuáng pángbiān", "Zài duìmiàn", "Zài lìng yì céng lóu"],
      ["Tāmen shuō Sàsà yì tiān zuò sì wǔ cì shénme?", "Chīfàn", "Gěi jiālǐ dǎ diànhuà", "Shuì wǔjiào"],
      ["Sàsà yì kāi mén jiù néng zuò shénme?", "Shàng chuáng", "Kāi chuānghu", "Pào chá"],
      ["Nà zuò dà fángzi lǐ, dàjiā zěnme zhù?", "Hěn duō rén fēnkāi zhù zài xiǎo fángjiān lǐ", "Yì jiā rén zhù zhěng zuò fángzi", "Dàjiā dōu shuì zài yí ge fángjiān lǐ"],
      ["Sàsà zhù zài nǎ yì jiān?", "Zuì xiǎo de yì jiān", "Zuì dà de yì jiān", "Fángdǐng shàng de yì jiān"],
      ["Jiāqí kěyǐ zài nǎli shuìjiào?", "Fángdǐng shàng", "Chúfáng lǐ", "Gébì fángjiān"],
      ["Tā qù lǚxíng de shíhou bù xiǎng chī shénme?", "Píngshí zài jiā chī de dōngxi", "Cónglái méi chī guo de dōngxi", "Péngyou zuò de fàn"],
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
      ["Fànfàn de fángjiān zài nǎli?", "Dìxià", "Fángdǐng shàng", "Shāngdiàn lóu shàng"],
      ["Zuǒbian nà jiā rén zuò shénme lái mài?", "Zǎocān", "Yīfu", "Jiājù"],
      ["Tāmen dàgài jǐ diǎn qǐchuáng?", "Língchén sān diǎn", "Zǎoshang liù diǎn", "Zǎoshang jiǔ diǎn"],
      ["Nà ge fángjiān yí ge yuè duōshao qián?", "Chàbuduō liù bǎi kuài", "Chàbuduō liù shí kuài", "Chàbuduō yì qiān liù bǎi kuài"],
      ["Dàjiā juéde shéi de fángzi zuì bù hǎo?", "Fànfàn de", "Jiāqí de", "Sàsà de"],
      ["Fànfàn de fángjiān wèishénme nàme hēi?", "Méiyǒu chuānghu, yě méiyǒu yángguāng", "Qiáng shì hēisè de", "Dēng yǒu yì tiān huài le"],
      ["Shénme shíhou tài chǎo, ràng tā shuì bù zháo?", "Wǎnshang hé yì dà zǎo", "Zhǐ yǒu xiàwǔ", "Zhǐ yǒu zhōumò"],
      ["Tā zài nàli zhù le duō jiǔ?", "Chàbuduō bàn nián", "Chàbuduō liǎng ge xīngqī", "Chàbuduō liǎng nián"],
      ["Jiāqí wèishénme yuànyì huíqù zhù yì wǎn?", "Wèile kàn xīngxing", "Wèile jiàn yǐqián de línjū", "Wèile chī zǎocān"],
      ["Fànfàn wèishénme bù xiǎng huíqù?", "Tài chǎo le, tā shuì bù zháo", "Lí Běijīng tài yuǎn le", "Fángzū tài guì le"],
    ],
  },
  ],
};

const FOCUS_PASS = 4;
const FOCUS_QUESTION_COUNT = 5;
const focusKey = step => `focusVideo:${step}`;

function focusWordCounts(transcript, segment) {
  const counts = new Map();
  transcript.cues.forEach(([start], index) => {
    if (start < segment.start || start >= segment.end) return;
    for (const token of transcript.lines[index]) {
      if (!Number.isInteger(token)) continue;
      const id = transcript.wordIds[token];
      if (id) counts.set(id, (counts.get(id) || 0) + 1);
    }
  });
  return counts;
}

function focusWordExamples(transcript, segment, words, vocabulary) {
  const examples = new Map();
  const selected = new Set(words.map(word => word.id));
  const reading = new Map(vocabulary.map(word => [word.id, word.pinyin]));
  transcript.lines.forEach((tokens, index) => {
    const [start] = transcript.cues[index];
    if (start < segment.start || start >= segment.end || tokens.length < 3 || tokens.length > 18) return;
    const ids = tokens.filter(Number.isInteger).map(token => transcript.wordIds[token]);
    if (!ids.some(id => selected.has(id))) return;
    const parts = tokens.map(token => Number.isInteger(token) ? reading.get(transcript.wordIds[token]) : token);
    if (parts.some(part => !part || /\p{Script=Han}/u.test(part))) return;
    const text = parts.join(' ').replace(/ +([，。！？、,.!?])/g, '$1')
      .replaceAll('，', ',').replaceAll('。', '.').replaceAll('？', '?').replaceAll('！', '!');
    const endsSentence = /[.!?]$/.test(text);
    const rank = tokens.length + (endsSentence ? 0 : 20);
    for (const id of ids) {
      if (selected.has(id) && rank < (examples.get(id)?.rank ?? Infinity)) examples.set(id, { text, rank });
    }
  });
  return examples;
}

function selectFocusWords(words, counts) {
  return words.filter(word => word.card && !word.known && !word.retired && counts.has(word.id))
    .sort((a, b) => counts.get(b.id) - counts.get(a.id))
    .slice(0, 10);
}

async function renderFocusVideo(root, title, words, summaryOnly, segmentStart, focusReading) {
  const generation = renderGeneration;
  const segments = FOCUS_LESSONS[title.step];
  const progress = await DB.getMeta(focusKey(title.step)) || {};
  if (generation !== renderGeneration) return;
  const passed = segment => (progress[segment.start]?.best ?? 0) >= FOCUS_PASS;
  const count = segments.filter(passed).length;
  if (summaryOnly) {
    const next = segments.find(segment => !passed(segment)) || segments[0];
    const video = movieLink(title.video, 'Watch');
    const destination = setTimestampLink(video, title.video, next.start);
    video.textContent = destination === 'Brave' ? 'Watch in Brave' : 'Watch on YouTube';
    video.classList.add('btn', 'watch-hero-link');
    const coverage = movieCoverage(words);
    const hero = el('section', { class: 'home-daily watch-hero', 'aria-labelledby': 'watch-focus-title' },
      el('p', { class: 'watch-hero-label' }, 'Focus video'),
      el('h2', { id: 'watch-focus-title' }, title.title),
      el('div', { class: 'focus-track', 'aria-hidden': 'true' },
        ...segments.map(segment => el('span', { class: passed(segment) ? 'passed' : '' }))),
      el('div', { class: 'watch-hero-stats' },
        el('span', {}, `${count} of ${segments.length} segments passed`),
        coverage == null ? null : el('span', {}, `${moviePercent(coverage)} vocabulary known`)),
      el('div', { class: 'watch-next' },
        el('small', {}, count === segments.length ? 'Revisit segment' : 'Next segment'), el('strong', {}, next.title)),
      el('button', { class: 'btn home-review', type: 'button',
        onclick: () => app.go('focus', { step: title.step, segmentStart: next.start }) },
      'Practice segment', el('span', { 'aria-hidden': 'true' }, '→')),
      el('div', { class: 'watch-hero-actions' }, video,
        el('button', { class: 'btn watch-hero-link', type: 'button',
          onclick: () => app.go('focus', { step: title.step }) }, 'All segments')));
    root.append(hero);
    return;
  }
  const section = el('section', { class: 'focus-video deck', 'aria-label': 'Focus video' });
  root.append(section);
  const active = segments.find(segment => segment.start === segmentStart);
  if (!active) section.append(
    el('h2', { class: 'focus-title' }, title.title),
    el('div', { class: 'focus-track', 'aria-label': `${count} of ${segments.length} segments passed` },
      ...segments.map(segment => el('span', { class: passed(segment) ? 'passed' : '' }))),
    el('p', { class: 'sub' }, `${count} of ${segments.length} segments passed`));

  function fullVideoButton() {
    const coverage = movieCoverage(words);
    return el('button', { class: 'btn list-action focus-library-link', type: 'button',
      onclick: () => app.go('movie', { step: title.step, fullTranscript: true }) },
    'Full transcript and progress',
    coverage == null ? null : el('small', { class: 'sub' }, `${moviePercent(coverage)} known`));
  }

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
    section.append(list, fullVideoButton());
    return;
  }

  return renderSegment(active);

  async function renderSegment(segment) {
    const saved = progress[segment.start] || {};
    const card = el('section', { class: 'focus-segment' });
    section.append(card);
    const status = el('span', { class: 'focus-status', 'aria-live': 'polite' });
    card.append(el('h2', { class: 'focus-title' }, segment.title),
      el('p', { class: 'sub' }, `${captionTime(segment.start)}–${captionTime(segment.end)} · `, status));
    const actions = el('div', { class: 'focus-practice-actions' });
    const quiz = el('section', { hidden: '', class: 'focus-quiz' });
    const watch = movieLink(title.video, 'Watch on YouTube');
    watch.classList.add('btn', 'primary', 'focus-watch');
    const logStatus = el('span', { class: 'sub', 'aria-live': 'polite' });
    const quizStatus = el('small', { class: 'sub' });
    const prompts = new Map(segment.words.map(([id, promptPinyin, promptZh, promptEn]) =>
      [id, { promptPinyin, promptZh, promptEn }]));
    let counts;
    let transcript;
    let saving = false;

    function refresh() {
      const complete = (saved.best ?? 0) >= FOCUS_PASS;
      status.textContent = complete ? '✓ Passed' : 'Not passed yet';
      status.classList.toggle('passed', complete);
      const watches = saved.watches || 0;
      logStatus.textContent = `${watches} ${watches === 1 ? 'watch' : 'watches'} logged`;
      quizStatus.textContent = saved.attempts ? `Best score: ${saved.best}/5` : '5 questions';

    }

    async function save(update) {
      if (saving) return false;
      saving = true;
      try {
        Object.assign(progress, await DB.saveFocusSegment(title.step, segment.start, update));
        Object.assign(saved, progress[segment.start]);
        window.YukaSync?.scheduleBackup();
        refresh();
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
    const log = button('Log watch', async () => {
      if (await save({ watches: (saved.watches || 0) + 1 })) toast('Watch logged');
    });
    const destination = setTimestampLink(watch, title.video, segment.start);
    watch.textContent = destination === 'Brave' ? 'Watch in Brave ↗' : 'Watch on YouTube ↗';

    async function study() {
      const [cards, path] = await Promise.all([DB.allCards(), loadMoviePath()]);
      const resolve = movieVocabulary(cards, path);
      const unfamiliar = selectFocusWords(title.words.map(resolve), counts);
      if (!unfamiliar.length) {
        showStudyChoice(unfamiliar);
        return;
      }
      const examples = focusWordExamples(transcript, segment, unfamiliar, title.words);
      const entries = unfamiliar.map(word => {
        const prompt = prompts.get(word.id);
        const c = { ...word.card, examplePinyin: prompt ? '' : examples.get(word.id)?.text || '',
          promptPinyin: '', promptZh: '', promptEn: '', ...prompt };
        ensureStates(c);
        return { c };
      });
      const recognition = entries.map(({ c }) => ({
        c, mode: 'zh2en', firstLook: c.zhEnState.reps === 0 && c.enZhState.reps === 0,
      }));
      const recall = entries.map(({ c }) => ({ c, mode: 'en2zh' }));
      const tones = entries.filter(({ c }) => hasThirdMode(c) && !isMastered(c.toneState))
        .map(({ c }) => ({ c, mode: 'tone' }));
      return app.go('mixed', { staged: true, retryAtEnd: true, sessionTitle: 'Focus vocabulary',
        queue: [...recognition, ...recall, ...tones] });
    }

    if (focusReading) {
      const passage = el('div');
      const status = el('span', { class: 'sub', role: 'status' });
      const refreshReads = () => {
        const reads = saved.reads || 0;
        status.textContent = `${reads} ${reads === 1 ? 'read' : 'reads'} logged`;
      };
      const logReading = button('Log reading', async () => {
        if (await save({ reads: (saved.reads || 0) + 1 })) refreshReads();
      });
      refreshReads();
      card.append(passage, el('div', { class: 'focus-log' }, status, logReading), fullVideoButton());
      return renderMovieReading(passage, title, words, study, segment);
    }

    const read = button('Read transcript', () => app.go('focus', {
      step: title.step, segmentStart: segment.start, reading: true,
    }));
    const check = button('Listening check', startCheck);
    function startCheck() {
      quiz.hidden = false;
      card.classList.add('checking');
      const setCount = segment.checks.length / FOCUS_QUESTION_COUNT;
      const offset = (saved.attempts || 0) % setCount * FOCUS_QUESTION_COUNT;
      const questions = segment.checks.slice(offset, offset + FOCUS_QUESTION_COUNT);
      const form = el('form');
      let current = 0;
      const position = el('p', { class: 'sub quiz-progress', role: 'status' });
      const controls = el('div', { class: 'quiz-controls' });
      const fields = questions.map(([question, correct, ...alternatives], index) => {
        const field = el('fieldset', {}, el('legend', { lang: 'zh-Latn', tabindex: '-1' }, question));
        for (const option of shuffle([correct, ...alternatives])) {
          field.append(el('label', { lang: 'zh-Latn' }, el('input', { type: 'radio', name: `q${index}`, value: option,
            onchange: () => { next.disabled = false; } }), option));
        }
        return field;
      });
      const previous = button('Previous question', () => showQuestion(current - 1));
      const next = el('button', { class: 'btn primary', type: 'submit' }, 'Next question');
      const close = button('Back to segment', () => {
        quiz.hidden = true;
        card.classList.remove('checking');
        check.focus();
      });
      function showQuestion(index) {
        current = index;
        fields.forEach((field, i) => { field.hidden = i !== index; });
        previous.hidden = index === 0;
        position.textContent = `Question ${index + 1} of ${questions.length}`;
        next.textContent = index === questions.length - 1 ? 'Score check' : 'Next question';
        next.disabled = !fields[index].querySelector(':checked');
        fields[index].querySelector('legend').focus();
      }
      controls.append(previous, next);
      form.append(position, ...fields, controls);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!fields[current].querySelector(':checked')) return;
        if (current < questions.length - 1) {
          showQuestion(current + 1);
          return;
        }
        const answers = new FormData(form);
        const score = questions.filter(([, correct], index) => answers.get(`q${index}`) === correct).length;
        next.disabled = true;
        if (!await save({ attempts: (saved.attempts || 0) + 1, first: saved.first ?? score,
          latest: score, best: Math.max(saved.best ?? 0, score) })) {
          next.disabled = false;
          return;
        }
        const didPass = score >= FOCUS_PASS;
        if (didPass && !matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(18);
        const resultHeading = el('h4', { tabindex: '-1' }, didPass ? 'Segment passed' : 'Listening check complete');
        const result = el('div', { class: `focus-result${didPass ? ' passed' : ''}` }, resultHeading,
          el('div', { class: 'focus-score' }, String(score), el('span', {}, ' / 5')),
          el('p', {}, `${score} of 5 correct`));
        const answersList = el('ol', { class: 'focus-answer-list' }, ...questions.map(([question, correct], index) => {
          const answer = answers.get(`q${index}`);
          return el('li', { class: answer === correct ? 'correct' : 'incorrect' },
            el('strong', { lang: 'zh-Latn' }, question),
            el('span', { lang: 'zh-Latn' }, answer === correct ? `✓ ${correct}` : `Nǐ de dá'àn: ${answer}`),
            answer === correct ? null : el('span', { lang: 'zh-Latn' }, `Zhèngquè dá'àn: ${correct}`));
        }));
        quiz.replaceChildren(result, el('h4', {}, 'Answer review'), answersList,
          el('div', { class: 'focus-result-actions' }, close, button('Try another check', startCheck)));
        resultHeading.focus();
        result.scrollIntoView({ block: 'start' });
      });
      quiz.replaceChildren(close, form);
      showQuestion(0);
    }

    const studyChoice = el('div', { class: 'focus-study-choice' });
    function showStudyChoice(unfamiliar) {
      if (!unfamiliar.length) {
        studyChoice.replaceChildren(el('p', { class: 'sub' }, 'No unfamiliar words to study in this segment.'));
        return;
      }
      const studyButton = button(`Study ${unfamiliar.length} unfamiliar ${unfamiliar.length === 1 ? 'word' : 'words'}`, async () => {
        studyButton.disabled = true;
        try { await study(); }
        catch { toast('Could not load vocabulary. Try again.'); }
        finally { studyButton.disabled = false; }
      });
      studyButton.append(el('span', { class: 'focus-row-arrow', 'aria-hidden': 'true' }, '›'));
      studyChoice.replaceChildren(studyButton);
    }
    check.append(quizStatus);
    actions.append(read, check);
    for (const action of actions.children) {
      action.append(el('span', { class: 'focus-row-arrow', 'aria-hidden': 'true' }, '›'));
    }
    const watchControls = el('div', { class: 'focus-watch-controls' }, watch,
      el('div', { class: 'focus-log' }, logStatus, log));
    const index = segments.indexOf(segment);
    const previous = segments[index - 1];
    const next = segments[index + 1];
    function openSegment(destination) {
      return app.replace('focus', { step: title.step, segmentStart: destination.start });
    }
    const navigation = el('nav', { class: 'focus-segment-nav', 'aria-label': 'Segments' },
      previous ? button('Previous segment', () => openSegment(previous)) : el('span'),
      el('span', { class: 'sub' }, `${index + 1} of ${segments.length}`),
      next ? button('Next segment', () => openSegment(next)) : el('span'));
    actions.prepend(studyChoice);
    card.append(watchControls, actions, fullVideoButton(), quiz, navigation);
    refresh();
    try {
      transcript = await loadMovieTranscript(title.step);
      counts = focusWordCounts(transcript, segment);
      showStudyChoice(selectFocusWords(words, counts));
    } catch {
      studyChoice.replaceChildren(el('p', { class: 'hint' }, 'Segment vocabulary is unavailable until the transcript loads.'));
    }
  }
}
