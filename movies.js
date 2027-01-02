'use strict';

const MOVIE_DECK_ID = 'movie-vocabulary';
const MOVIE_READY = 90;
let moviePathPromise;
let songPathPromise;

function loadMoviePath() {
  moviePathPromise ||= fetch('./movie-path.json?v=137', { cache: 'no-cache' }).then(response => {
    if (!response.ok) throw new Error('Could not load the watchlist');
    return response.json();
  }).catch(error => {
    moviePathPromise = undefined;
    throw error;
  });
  return moviePathPromise;
}

function loadSongPath() {
  songPathPromise ||= fetch('./song-path.json?v=137', { cache: 'no-cache' }).then(response => {
    if (!response.ok) throw new Error('Could not load the songs');
    return response.json();
  }).catch(error => {
    songPathPromise = undefined;
    throw error;
  });
  return songPathPromise;
}

async function seedMovieCards() {
  const paths = await Promise.allSettled([loadMoviePath(), loadSongPath()]);
  const words = new Map(paths.reverse().flatMap(result => result.value || []).flatMap(title =>
    (title.words || []).map(word => [word.id, word])));

  if (!words.size) return;
  await DB.putDeck({ id: MOVIE_DECK_ID, title: 'Movie vocabulary' });
  await DB.addMissingCards([...words.values()].filter(word => word.meaning)
    .map(word => makeCardRecord({ ...word, front: word.pinyin }, MOVIE_DECK_ID)));
}

function moviePinyinKey(pinyin) {
  return (pinyin || '').normalize('NFC').toLowerCase().replace(/[\s'’·-]/g, '');
}

function movieVocabulary(cards, path) {
  const readings = new Map();
  const byHanzi = new Map();
  const byPinyin = new Map();
  for (const word of path.flatMap(title => title.words || [])) {
    const key = moviePinyinKey(word.pinyin);
    if (!readings.has(key)) readings.set(key, new Set());
    readings.get(key).add(word.hanzi);
  }
  for (const card of cards) {
    const hanzi = (card.hanzi || '').trim();
    const key = moviePinyinKey(card.pinyin || card.front);
    if (hanzi && key) {
      if (!readings.has(key)) readings.set(key, new Set());
      readings.get(key).add(hanzi);
    }
    const index = hanzi ? byHanzi : byPinyin;
    const identity = hanzi || key;
    if (!identity) continue;
    if (!index.has(identity)) index.set(identity, []);
    index.get(identity).push(card);
  }
  return word => {
    const key = moviePinyinKey(word.pinyin);
    const matches = [...(byHanzi.get(word.hanzi) || [])];
    if (readings.get(key)?.size === 1) matches.push(...(byPinyin.get(key) || []));
    const mastered = matches.some(card => isMastered(card.zhEnState || card.meaningState)
      || isMastered(card.enZhState || card.meaningState));
    const card = matches.find(card => card.deckId === MOVIE_DECK_ID && card.id === word.id);
    const retired = matches.some(match => match.retirement?.retired);
    return { ...word, mastered, retired, known: retired || (card?.movieKnowledge?.known ?? mastered), card };
  };
}

function movieCoverage(words) {
  const total = words.reduce((sum, word) => sum + word.count, 0);
  const known = words.reduce((sum, word) => sum + (word.known ? word.count : 0), 0);
  return total ? 100 * known / total : null;
}

function moviePercent(value) {
  return Math.floor(value * 10) / 10 + '%';
}

function mediaProgress(coverage, label) {
  if (coverage === null) return null;
  return el('progress', {
    class: coverage >= MOVIE_READY ? 'movie-progress ready' : 'movie-progress',
    max: 100,
    value: coverage,
    'aria-label': label,
  });
}

function renderMainTabs(view) {
  const section = view === 'songs' || view === 'song' || app.cur().params?.song ? 'songs'
    : view === 'movies' || view === 'movie' || app.cur().params?.movie ? 'movies' : 'home';
  const tabs = $('#mainTabs');
  tabs.hidden = !['home', 'movies', 'songs'].includes(view);
  for (const button of tabs.querySelectorAll('button')) {
    const current = button.dataset.view === section;
    button.setAttribute('aria-pressed', String(current));
  }
}

function isVideoEntry(title) {
  return title.collection === 'lower-intermediate' || title.step <= 6 || [9, 10].includes(title.step);
}

async function loadStudyMediaStats(cards) {
  const [videos, songs] = await Promise.all([loadMoviePath(), loadSongPath()]);
  const resolveWord = movieVocabulary(cards, [...videos, ...songs]);
  const ready = title => movieCoverage((title.words || []).map(resolveWord)) >= MOVIE_READY;
  const progress = await Promise.all(Object.keys(FOCUS_LESSONS).map(step => DB.getMeta(focusKey(step))));
  return {
    videos: videos.filter(title => isVideoEntry(title) && ready(title)).length,
    films: videos.filter(title => !isVideoEntry(title) && ready(title)).length,
    songs: songs.filter(ready).length,
    passed: Object.values(FOCUS_LESSONS).filter((segments, i) => segments.every(segment =>
      (progress[i]?.[segment.start]?.best ?? 0) >= FOCUS_PASS)).length,
  };
}

async function renderMovies(root, step, focusOnly, segmentStart, browseOnly, focusReading, fullTranscript) {
  $('#title').textContent = focusOnly ? (focusReading ? 'Transcript' : 'Focus video') : step ? 'Video library' : browseOnly ? 'Browse' : 'Watch';
  const generation = renderGeneration;
  let path, cards;
  try {
    [path, cards] = await Promise.all([loadMoviePath(), DB.allCards()]);
  } catch (error) {
    if (generation === renderGeneration) root.append(el('p', { class: 'hint' }, 'Could not load the watchlist. Try again when online.'));
    return;
  }
  if (generation !== renderGeneration) return;
  if (!path.length) {
    root.append(el('p', { class: 'empty' }, 'No videos yet.'));
    return;
  }
  const resolveWord = movieVocabulary(cards, path);
  if (step) {
    const title = path.find(entry => entry.step === step);
    if (title) {
      if (focusOnly && FOCUS_LESSONS[step]) {
        try { await renderFocusVideo(root, title, (title.words || []).map(resolveWord), false, segmentStart, focusReading); }
        catch { root.append(el('p', { class: 'hint' }, 'Could not load listening progress.')); }
      } else {
        const openFocus = FOCUS_LESSONS[step] && app.stack.at(-2)?.view !== 'focus';
        renderMovieDetail(root, title, resolveWord, openFocus, fullTranscript);
      }
    }
    return;
  }
  if (!browseOnly) {
    const guided = path.filter(title => FOCUS_LESSONS[title.step]);
    const preferred = await DB.getMeta('currentFocusVideo').catch(() => undefined);
    if (generation !== renderGeneration) return;
    const focus = guided.find(title => title.step === preferred)
      || guided.find(title => title.step === FOCUS_CURRENT);
    if (focus) {
      try { await renderFocusVideo(root, focus, (focus.words || []).map(resolveWord), true); }
      catch { if (generation === renderGeneration) root.append(el('p', { class: 'hint' }, 'Could not load listening progress.')); }
    }
    if (generation !== renderGeneration) return;

    const explore = el('section', { class: 'watch-explore', 'aria-labelledby': 'watch-explore-title' });
    const header = el('div', { class: 'home-section-header' }, el('h2', { id: 'watch-explore-title' }, 'Explore'));
    if (focus && guided.length > 1) {
      const dialog = el('dialog', { class: 'deck-dialog', 'aria-label': 'Change focus video' }, el('h2', {}, 'Change focus video'));
      for (const title of guided) {
        dialog.append(el('button', { class: 'btn ghost', type: 'button', disabled: title.step === focus.step ? '' : null,
          onclick: async () => {
            try {
              await DB.setMeta('currentFocusVideo', title.step);
              dialog.close();
              await render();
            } catch { toast('Could not change the focus video.'); }
          } }, title.title));
      }
      dialog.append(el('button', { class: 'btn ghost', type: 'button', onclick: () => dialog.close() }, 'Cancel'));
      root.append(dialog);
      header.append(el('button', { class: 'home-text-action', type: 'button', onclick: () => dialog.showModal() }, 'Change focus'));
    }
    explore.append(header);
    const suggestions = path.filter(title => title.step !== focus?.step && isVideoEntry(title) && title.words?.length)
      .map(title => ({ title, coverage: movieCoverage(title.words.map(resolveWord)) }))
      .sort((a, b) => b.coverage - a.coverage).slice(0, 2);
    for (const { title, coverage } of suggestions) {
      explore.append(el('button', { class: 'home-shortcut watch-suggestion', type: 'button',
        onclick: () => app.go('movie', { step: title.step }) },
        el('span', { class: 'watch-play-mark', 'aria-hidden': 'true' }),
        el('span', { class: 'home-shortcut-copy' }, el('strong', {}, title.title),
          el('small', {}, `${moviePercent(coverage)} vocabulary known`)),
        el('span', { class: 'home-shortcut-arrow', 'aria-hidden': 'true' }, '›')));
    }
    explore.append(el('button', { class: 'btn list-action', type: 'button',
      onclick: () => app.go('browse') }, 'Browse all videos and films', el('span', { 'aria-hidden': 'true' }, '›')));
    root.append(explore);
    return;
  }
  const sections = { Videos: [], Movies: [] };
  for (const title of path) {
    const section = isVideoEntry(title) ? sections.Videos : sections.Movies;
    section.push({ title, coverage: movieCoverage((title.words || []).map(resolveWord)) });
  }
  const selector = el('div', { class: 'movie-filters', role: 'group', 'aria-label': 'Media type' });
  const lists = new Map();
  function selectCategory(label) {
    for (const [name, list] of lists) list.hidden = name !== label;
    for (const button of selector.children) button.setAttribute('aria-pressed', String(button.dataset.category === label));
  }
  root.append(selector);
  for (const [label, entries] of Object.entries(sections)) {
    selector.append(el('button', { class: 'btn ghost', type: 'button', 'data-category': label,
      onclick: () => selectCategory(label) }, label === 'Movies' ? 'Films' : label));
    const list = el('ul', { class: 'movie-list' });
    entries.sort((a, b) => (b.coverage ?? -1) - (a.coverage ?? -1));
    for (const { title, coverage } of entries) {
      const status = coverage === null ? 'Coverage pending' : `${moviePercent(coverage)} known`;
      list.append(el('li', {},
        el('button', { class: 'deck movie-entry', type: 'button', onclick: () => app.go('movie', { step: title.step }) },
          el('span', { class: 'media-entry-copy' }, el('strong', {}, title.title),
            el('span', { class: 'sub' }, status, coverage >= MOVIE_READY ? ' · Ready to watch' : ''),
            mediaProgress(coverage, 'Estimated dialogue word coverage')))));
    }
    lists.set(label, list);
    root.append(list);
  }
  selectCategory('Videos');
  if (!GERMAN_EDITION) root.append(movieLink('https://hanzimatic.com/blog/posts/chinese-media-difficulty-and-learning-paths/', 'Original learning path'));
}

async function renderSongs(root, id) {
  $('#title').textContent = 'Songs';
  const frame = app.cur();
  let songs, cards;
  try {
    [songs, cards] = await Promise.all([loadSongPath(), DB.allCards()]);
  } catch (error) {
    if (app.cur() === frame) root.append(el('p', { class: 'hint' }, 'Could not load the songs. Try again when online.'));
    return;
  }
  if (app.cur() !== frame) return;
  if (!songs.length) {
    root.append(el('p', { class: 'empty' }, 'No songs yet.'));
    return;
  }
  const resolveWord = movieVocabulary(cards, songs);
  if (id) {
    const song = songs.find(entry => entry.id === id);
    if (song) renderMovieDetail(root, song, resolveWord);
    return;
  }
  const list = el('ul', { class: 'movie-list' });
  for (const song of songs) {
    const coverage = movieCoverage(song.words.map(resolveWord));
    list.append(el('li', {}, el('button', { class: 'deck movie-entry', type: 'button',
      onclick: () => app.go('song', { id: song.id }) },
    el('span', { class: 'media-entry-copy' }, el('strong', {}, song.title), el('span', { class: 'sub' }, `${song.artist} · ${moviePercent(coverage)} known`),
      mediaProgress(coverage, 'Estimated lyric word coverage')))));
  }
  root.append(list);
}

function movieLink(url, label) {
  return el('a', { class: 'movie-link', href: url, target: '_blank', rel: 'noopener noreferrer' }, label);
}

function setTimestampLink(link, video, milliseconds) {
  const url = new URL(video);
  url.searchParams.set('t', `${Math.floor(milliseconds / 1000)}s`);
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (appleMobile) {
    link.href = `brave://open-url?url=${encodeURIComponent(url.href)}`;
    link.removeAttribute('target');
  } else {
    link.href = url.href;
  }
  return appleMobile ? 'Brave' : 'YouTube';
}

function renderMovieDetail(root, title, resolveWord, openFocus, fullTranscript) {
  const isSong = !!title.artist;
  const words = (title.words || []).map(resolveWord);
  const coverage = movieCoverage(words);
  root.append(el('h2', { class: 'movie-title' }, title.title), el('p', { class: 'hint' }, isSong ? title.artist : title.collection === 'lower-intermediate' ? `${title.creator || 'Xiaogua Chinese'} · Lower intermediate` : `Step ${title.step} of 41`));
  const mediaActions = el('div', { class: 'video-actions' });
  if (title.video) {
    const link = movieLink(title.video, title.videoLabel || (isSong ? 'Listen on YouTube' : 'Open video ↗'));
    if (!isSong && ['www.youtube.com', 'youtube.com', 'youtu.be'].includes(new URL(title.video).hostname)) {
      const destination = setTimestampLink(link, title.video, 0);
      link.textContent = destination === 'Brave' ? 'Watch in Brave ↗' : 'Watch on YouTube ↗';
    }
    link.classList.add('btn', 'primary');
    mediaActions.append(link);
  }
  if (openFocus) {
    mediaActions.append(el('button', { class: 'btn ghost', type: 'button',
      onclick: () => app.go('focus', { step: title.step }) }, 'Focus segments'));
  }
  if (mediaActions.children.length) root.append(mediaActions);
  if (coverage === null) {
    root.append(el('p', { class: 'hint' }, 'Coverage pending. Word counts are needed for this title.'));
    return;
  }
  if (title.reading) {
    const vocabulary = el('section');
    const reading = el('section', { hidden: '' });
    const switcher = el('div', { class: 'movie-filters media-view-switch', role: 'group', 'aria-label': isSong ? 'Song view' : 'Video view' });
    const vocabularyButton = el('button', { class: 'btn ghost', type: 'button', 'aria-pressed': 'true',
      onclick: () => selectView(false) }, 'Vocabulary');
    const readingButton = el('button', { class: 'btn ghost', type: 'button', 'aria-pressed': 'false',
      onclick: () => selectView(true) }, isSong ? 'Lyrics' : 'Transcript');
    let reader;
    let refreshReader;
    function selectView(showReading) {
      if (!showReading) reading.querySelector(':popover-open')?.hidePopover();
      reading.hidden = !showReading;
      vocabulary.hidden = showReading;
      vocabularyButton.setAttribute('aria-pressed', String(!showReading));
      readingButton.setAttribute('aria-pressed', String(showReading));
      if (showReading && !reader) {
        reader = renderMovieReading(reading, title, words, startStudy).then(refresh => { refreshReader = refresh; });
      } else if (showReading) {
        refreshReader?.();
      }
    }
    switcher.append(vocabularyButton, readingButton);
    root.append(switcher, vocabulary, reading);
    if (isSong || fullTranscript) selectView(true);
    root = vocabulary;
  }
  const summary = el('div', { 'aria-live': 'polite' });
  const batchButton = el('button', { class: 'btn primary', type: 'button', onclick: () => {
    const batch = words.filter(word => !word.known && word.card).slice(0, 20);
    if (batch.length) startStudy(batch);
  } });
  const controls = el('div', { class: 'movie-filters' });
  const list = el('ul', { class: 'movie-list' });
  const undo = el('button', { class: 'movie-undo', type: 'button', disabled: '' }, 'Undo last mark');
  const pageSize = 24;
  let page = 0;
  let filter = 'All';
  const search = el('input', { type: 'search', placeholder: 'Find a word', 'aria-label': 'Search vocabulary',
    oninput: () => { page = 0; show(); } });
  const pager = el('nav', { class: 'reading-pages', 'aria-label': 'Vocabulary pages' });
  let lastMark;
  let saving = false;
  for (const label of ['All', 'To study', 'Known']) {
    const button = el('button', { class: 'btn ghost', type: 'button', onclick: () => {
      filter = label;
      page = 0;
      show();
    } }, label);
    controls.append(button);
  }
  undo.addEventListener('click', async () => {
    if (lastMark && !saving && await setKnowledge(lastMark.word, lastMark.previous)) lastMark = undefined;
    undo.disabled = !lastMark;
  });

  function startStudy(items) {
    if (saving) return;
    app.go('practice', { movie: true, song: isSong, dir: 'zh2en', queue: items.map(word => word.card),
      studyWords: isSong ? new Map(items.map(word => [word.id, word])) : undefined });
  }

  async function setKnowledge(word, known) {
    if (saving || !word.card) return false;
    saving = true;
    const movieKnowledge = { known, updatedAt: Math.max(now(), (word.card.movieKnowledge?.updatedAt || 0) + 1) };
    try {
      const card = { ...word.card, movieKnowledge };
      await DB.putCard(card);
      word.card = card;
      word.known = known ?? word.mastered;
      if (window.YukaSync) YukaSync.scheduleBackup();
      show(word.id);
      return true;
    } catch (error) {
      console.error(error);
      toast('Could not save word status.');
      return false;
    } finally {
      saving = false;
    }
  }

  async function mark(word, known) {
    if (word.known === known) return;
    const previous = word.card?.movieKnowledge?.known ?? null;
    if (await setKnowledge(word, known)) {
      lastMark = { word, previous };
      undo.disabled = false;
    }
  }

  function wordRow(word) {
    const detail = el('span', {}, el('strong', {}, word.pinyin),
      el('span', { class: 'sub' }, word.meaning || 'Definition pending'));
    const status = el('span', { class: word.known ? 'movie-known' : 'movie-status' },
      `${word.known ? 'Known' : 'To study'} · ${word.count}×`);
    const content = !word.known && word.card
      ? el('button', { class: 'movie-word-content', type: 'button', onclick: () => startStudy([word]) }, detail, status)
      : el('div', { class: 'movie-word-content' }, detail, status);
    const action = word.card && !word.retired && el('button', { class: 'movie-mark', type: 'button', 'data-word': word.id,
      'aria-label': `Mark ${word.pinyin} as ${word.known ? 'unfamiliar' : 'known'}`,
      onclick: () => mark(word, !word.known) }, word.known ? 'Mark unfamiliar' : 'Mark known');
    const row = el('li', { class: 'movie-word' }, content, action || null);
    if (word.card && !word.retired) {
      let start;
      row.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'mouse' && !event.target.closest('.movie-mark')) {
          start = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }
      });
      row.addEventListener('pointercancel', () => { start = undefined; });
      row.addEventListener('pointerup', event => {
        if (start?.id !== event.pointerId) return;
        const horizontal = event.clientX - start.x;
        const vertical = event.clientY - start.y;
        start = undefined;
        if (Math.abs(horizontal) < 55 || Math.abs(horizontal) < 1.5 * Math.abs(vertical)) return;
        row.addEventListener('click', click => click.stopImmediatePropagation(), { capture: true, once: true });
        mark(word, horizontal > 0);
      });
    }
    return row;
  }

  function show(focusId) {
    const coverage = movieCoverage(words);
    const unknown = words.filter(word => !word.known);
    const count = Math.min(20, unknown.filter(word => word.card).length);
    summary.replaceChildren(
      el('h3', {}, `${moviePercent(coverage)} known${!isSong && coverage >= MOVIE_READY ? ' · Ready to watch' : ''}`),
      mediaProgress(coverage, isSong ? 'Estimated lyric word coverage' : 'Estimated dialogue word coverage'),
      el('p', { class: 'hint' }, `${words.length - unknown.length} of ${words.length} distinct words known. Coverage counts repeated words.`));
    batchButton.hidden = !count;
    batchButton.textContent = `Study ${count} unfamiliar words`;
    for (const control of controls.children) control.setAttribute('aria-pressed', String(control.textContent === filter));
    const query = stripToneMarks(search.value.trim().toLowerCase());
    const filtered = filter === 'All' ? words : filter === 'Known' ? words.filter(word => word.known) : unknown;
    const items = query ? filtered.filter(word => [word.pinyin, word.meaning].some(value =>
      stripToneMarks((value || '').toLowerCase()).includes(query))) : filtered;
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    page = Math.min(page, pageCount - 1);
    const visible = items.slice(page * pageSize, (page + 1) * pageSize);
    pager.hidden = pageCount <= 1;
    function movePage(delta) {
      page += delta;
      show();
      list.firstElementChild?.querySelector('button')?.focus();
    }
    pager.replaceChildren(
      el('button', { class: 'btn ghost', type: 'button', disabled: page === 0 ? '' : null,
        onclick: () => movePage(-1) }, 'Previous'),
      el('span', { role: 'status' }, `${page + 1} of ${pageCount}`),
      el('button', { class: 'btn ghost', type: 'button', disabled: page + 1 >= pageCount ? '' : null,
        onclick: () => movePage(1) }, 'Next'));
    const focused = focusId && document.activeElement?.dataset.word === focusId;
    list.replaceChildren(...(visible.length ? visible.map(wordRow) : [el('li', { class: 'hint' }, 'No words in this view.')]));
    if (focused) list.querySelector(`[data-word="${focusId}"]`)?.focus({ preventScroll: true });
  }

  root.append(summary, batchButton, search, controls,
    el('div', { class: 'movie-mark-help' }, el('p', { class: 'hint' }, 'Swipe right for known, left for unfamiliar, or tap a mark button.'), undo),
    list, pager, title.transcriptSource ? movieLink(title.transcriptSource, 'Vocabulary source') : null);
  show();
}

function captionTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = String(seconds % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`;
}

function captionDetails(cue, video) {
  if (!cue) return null;
  const [start, end, quoted] = cue;
  let timestamp;
  if (Number.isFinite(start)) {
    const from = captionTime(start);
    const to = captionTime(end);
    const label = from === to ? from : `${from}–${to}`;
    const url = video && new URL(video);
    if (url && ['www.youtube.com', 'youtube.com', 'youtu.be'].includes(url.hostname)) {
      timestamp = movieLink(url.href, label);
      const destination = setTimestampLink(timestamp, url, start);
      timestamp.setAttribute('aria-label', `Open in ${destination} at ${from}`);
    } else {
      timestamp = el('span', {}, label);
    }
  }
  return el('div', { class: 'caption-details' }, timestamp, quoted ? el('span', {}, 'Contains quoted speech') : null);
}

const movieTranscriptLoads = new Map();
function loadMovieTranscript(step) {
  if (!movieTranscriptLoads.has(step)) {
    const request = fetch(`./reading/${step}.json?v=137`, { cache: 'no-cache' }).then(response => {
      if (!response.ok) throw new Error('Transcript unavailable');
      return response.json();
    }).catch(error => {
      movieTranscriptLoads.delete(step);
      throw error;
    });
    movieTranscriptLoads.set(step, request);
  }
  return movieTranscriptLoads.get(step);
}

async function renderMovieReading(root, title, words, startStudy, segment) {
  root.replaceChildren(el('p', { class: 'hint', role: 'status' }, 'Loading transcript…'));
  const isSong = !!title.artist;
  let data = isSong ? title.reading : null;
  try {
    if (!data) data = await loadMovieTranscript(title.step);
  } catch (error) {
    root.replaceChildren(
      el('p', { class: 'hint', role: 'status' }, 'Could not load the transcript.'),
      el('button', { class: 'btn', type: 'button', onclick: () => renderMovieReading(root, title, words, startStudy, segment) }, 'Try again'));
    return;
  }

  if (segment) {
    const indexes = data.cues.flatMap(([start], index) =>
      start >= segment.start && start < segment.end ? [index] : []);
    data = { ...data, lines: indexes.map(index => data.lines[index]), cues: indexes.map(index => data.cues[index]) };
  }
  const vocabulary = new Map(words.map(word => [word.id, word]));
  const byIndex = data.wordIds.map(id => vocabulary.get(id));
  const linesPerPage = isSong ? data.lines.length : 24;
  const pageCount = Math.ceil(data.lines.length / linesPerPage);
  const bookmarkKey = `readingBookmark:${title.step}${segment ? ':' + segment.start : ''}`;
  const savedPage = isSong ? undefined : await DB.getMeta(bookmarkKey).catch(() => undefined);
  let bookmark = Number.isInteger(savedPage) && savedPage >= 0 && savedPage < pageCount ? savedPage : null;
  let page = bookmark ?? 0;
  let savingBookmark = false;
  const heading = el('h3', { tabindex: '-1' }, isSong ? 'Pinyin lyrics' : 'Pinyin transcript');
  const passage = el('div', { class: 'reading-passage' });
  const top = el('nav', { class: 'reading-pages', 'aria-label': 'Transcript pages' });
  const bottom = el('nav', { class: 'reading-pages', 'aria-label': 'Transcript pages' });
  const definition = el('div', { class: 'reading-definition', popover: 'auto', role: 'status' });
  let anchorEvents;
  definition.addEventListener('beforetoggle', event => {
    if (event.newState === 'closed') anchorEvents?.abort();
  });

  function showDefinition(button, word) {
    if (definition.matches(':popover-open')) definition.hidePopover();
    definition.replaceChildren(
      el('div', {}, el('strong', { lang: 'zh-Latn' }, word.pinyin), el('div', {}, word.meaning || 'Definition unavailable')),
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close definition',
        onclick: () => definition.hidePopover() }, '×'));
    // Measure at a neutral origin. A previous left offset can otherwise
    // constrain the width of a fixed popover and change its wrapping.
    definition.style.left = '0px';
    definition.style.top = '0px';
    definition.showPopover();
    anchorEvents = new AbortController();
    const options = { passive: true, signal: anchorEvents.signal };
    const viewport = window.visualViewport;
    function positionDefinition() {
      if (!button.isConnected) {
        anchorEvents.abort();
        return;
      }
      const anchor = button.getBoundingClientRect();
      const margin = 8;
      const gap = 6;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportTop = viewport?.offsetTop ?? 0;
      const width = viewport?.width ?? document.documentElement.clientWidth;
      const height = viewport?.height ?? window.innerHeight;
      const viewportRight = viewportLeft + width;
      const viewportBottom = viewportTop + height;
      if (anchor.bottom < viewportTop || anchor.top > viewportBottom
          || anchor.right < viewportLeft || anchor.left > viewportRight) {
        definition.hidePopover();
        return;
      }
      definition.style.maxWidth = `min(20rem, ${width - 2 * margin}px)`;
      const box = definition.getBoundingClientRect();
      const left = Math.max(viewportLeft + margin, Math.min(anchor.left, viewportRight - box.width - margin));
      const below = viewportBottom - margin - anchor.bottom;
      const above = anchor.top - viewportTop - margin;
      const preferred = below >= box.height + gap || below >= above
        ? anchor.bottom + gap : anchor.top - gap - box.height;
      const top = Math.max(viewportTop + margin, Math.min(preferred, viewportBottom - margin - box.height));
      definition.style.left = `${left}px`;
      definition.style.top = `${top}px`;
    }
    positionDefinition();
    window.addEventListener('scroll', positionDefinition, { ...options, capture: true });
    window.addEventListener('resize', positionDefinition, options);
    viewport?.addEventListener('scroll', positionDefinition, options);
    viewport?.addEventListener('resize', positionDefinition, options);
  }

  function renderBookmarkControls() {
    return el('div', { class: 'reading-bookmark' },
      el('button', { class: 'btn ghost', type: 'button', disabled: page === bookmark || savingBookmark ? '' : null,
        onclick: async event => {
          if (savingBookmark) return;
          const currentPage = page;
          savingBookmark = true;
          event.currentTarget.disabled = true;
          try {
            await DB.setMeta(bookmarkKey, currentPage);
            bookmark = currentPage;
            toast(`Bookmarked page ${currentPage + 1}`);
          } catch (error) {
            toast('Could not save the bookmark.');
          } finally {
            savingBookmark = false;
            updatePageControls();
          }
        } }, page === bookmark ? 'Page bookmarked' : 'Bookmark page'),
      bookmark !== null && bookmark !== page
        ? el('button', { class: 'btn ghost', type: 'button', onclick: () => show(bookmark, true) },
          `Go to bookmark · page ${bookmark + 1}`)
        : null);
  }

  function updatePageControls() {
    if (isSong) return;
    for (const controls of [top, bottom]) {
      controls.replaceChildren(
        el('button', { class: 'btn ghost', type: 'button', disabled: page === 0 ? '' : null,
          onclick: () => show(page - 1, true) }, 'Previous'),
        el('span', { role: 'status' }, `Page ${page + 1} of ${pageCount}`),
        el('button', { class: 'btn ghost', type: 'button', disabled: page + 1 >= pageCount ? '' : null,
          onclick: () => show(page + 1, true) }, 'Next'),
        renderBookmarkControls());
    }
  }

  function show(next, moveFocus = false) {
    page = next;
    if (definition.matches(':popover-open')) definition.hidePopover();
    updatePageControls();
    const start = page * linesPerPage;
    passage.replaceChildren(...data.lines.slice(start, start + linesPerPage).map((tokens, offset) => {
      if (!tokens.length) return el('div', { class: 'lyric-break', 'aria-hidden': 'true' });
      const line = el('p', { lang: 'zh-Latn' });
      for (const token of tokens) {
        if (typeof token === 'string') {
          line.append(token, ' ');
          continue;
        }
        const word = byIndex[token];
        if (!word) continue;
        const button = el('button', { class: word.known ? 'reading-word' : 'reading-word unfamiliar',
          type: 'button', onclick: () => showDefinition(button, word) }, word.pinyin);
        line.append(button, ' ');
      }
      const details = captionDetails(data.cues?.[start + offset], title.video);
      return details ? el('div', { class: 'caption-row' }, details, line) : line;
    }));
    if (moveFocus) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
  }
  const instructions = el('p', { class: 'hint' }, 'Highlighted words are unfamiliar. Tap any word for its meaning.');
  const coverage = movieCoverage(words);
  const readingCoverage = el('p', { class: 'sub reading-coverage' }, `${moviePercent(coverage)} known`);
  const progress = mediaProgress(coverage, isSong ? 'Estimated lyric word coverage' : 'Estimated dialogue word coverage');
  if (isSong) {
    const studyCount = words.filter(word => !word.known && word.card).slice(0, 20).length;
    root.replaceChildren(heading, readingCoverage, progress, instructions, passage, definition);
    root.insertBefore(el('button', { class: 'btn primary song-study', type: 'button', hidden: studyCount ? null : '',
      onclick: () => {
        const batch = words.filter(word => !word.known && word.card).slice(0, 20);
        if (batch.length) startStudy(batch);
      } }, `Study ${studyCount} unfamiliar words`), passage);
  } else {
    const timingHelp = data.cues ? el('p', { class: 'hint' },
      title.step === 1
        ? 'Times appear where the transcript matches the video captions. Speaker names are unavailable.'
        : 'Times come from the subtitle track. Speaker names are unavailable.') : null;
    root.replaceChildren(heading, readingCoverage, progress, instructions, ...(timingHelp ? [timingHelp] : []),
      top, passage, bottom, definition, movieLink(title.transcriptSource, 'Transcript source'));
  }
  show(page);
  return () => {
    const updated = movieCoverage(words);
    readingCoverage.textContent = `${moviePercent(updated)} known`;
    progress.value = updated;
    progress.classList.toggle('ready', updated >= MOVIE_READY);
    if (isSong) {
      const studyButton = root.querySelector('.song-study');
      const count = Math.min(20, words.filter(word => !word.known && word.card).length);
      studyButton.hidden = !count;
      studyButton.textContent = `Study ${count} unfamiliar words`;
    }
    show(page);
  };
}

for (const button of document.querySelectorAll('#mainTabs button')) {
  button.addEventListener('click', () => {
    if (app.cur().view === button.dataset.view) return;
    app.stack = [{ view: button.dataset.view }];
    renderDestination();
  });
}
