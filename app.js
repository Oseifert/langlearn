/* 语卡 — Mandarin Flashcards PWA
 * Offline-first. IndexedDB storage. SM-2 scheduling.
 * Two mastery dimensions per card: meaning + tone.
 */
'use strict';

// Shared pure logic (scheduler, tone derivation, mastery predicates) lives in
// core.js — single source of truth, also imported by the test suite.
const GERMAN_EDITION = document.documentElement.dataset.edition === 'de';
const STUDY_LANGUAGE = GERMAN_EDITION ? 'German' : 'Pinyin';
const DEFAULT_CHAPTER = GERMAN_EDITION ? 'de_starter' : 'hw_20261229_everyday';
const THIRD_MODE = GERMAN_EDITION ? 'Articles' : 'Tone drills';

const YC = self.YukaCore;

// ---------- tiny helpers ----------
const $ = (sel, el = document) => el.querySelector(sel);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) n.setAttribute(k, v);
  }
  for (const kid of kids) if (kid != null) n.append(kid.nodeType ? kid : document.createTextNode(kid));
  return n;
};
const now = () => Date.now();
const DAY = 86400000;
const fmtDue = (ts) => {
  if (!ts || ts <= now()) return 'due';
  const d = Math.round((ts - now()) / DAY);
  return d <= 0 ? 'due' : d === 1 ? '1d' : d + 'd';
};
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), 2200);
}

const TONE_NAMES = YC.TONE_NAMES;
function stripToneMarks(s) { return YC.stripToneMarks(s); }

// ---------- IndexedDB ----------
const DB = (() => {
  let dbp;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(GERMAN_EDITION ? 'olingo-de-db' : 'yuka-db', 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('decks')) db.createObjectStore('decks', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('cards')) {
          const cs = db.createObjectStore('cards', { keyPath: 'id' });
          cs.createIndex('deckId', 'deckId', { unique: false });
        }
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  const tx = async (stores, mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(stores, mode);
      const out = fn(t);
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  const reqP = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
  return {
    async getAllDecks() { return tx('decks', 'readonly', t => { const o = []; t.objectStore('decks').openCursor().onsuccess = e => { const c = e.target.result; if (c) { o.push(c.value); c.continue(); } }; return o; }); },
    async getDeck(id) { let v; await tx('decks', 'readonly', t => { t.objectStore('decks').get(id).onsuccess = e => (v = e.target.result); }); return v; },
    async putDeck(d) { return tx('decks', 'readwrite', t => t.objectStore('decks').put(d)); },
    async cardsFor(deckId) { const o = []; await tx('cards', 'readonly', t => { const idx = t.objectStore('cards').index('deckId'); idx.openCursor(IDBKeyRange.only(deckId)).onsuccess = e => { const c = e.target.result; if (c) { o.push(c.value); c.continue(); } }; }); return o; },
    async allCards() { const o = []; await tx('cards', 'readonly', t => { t.objectStore('cards').openCursor().onsuccess = e => { const c = e.target.result; if (c) { o.push(c.value); c.continue(); } }; }); return o; },
    async putCards(cards) { return tx('cards', 'readwrite', t => { const s = t.objectStore('cards'); cards.forEach(c => s.put(c)); }); },
    async addMissingCards(cards) {
      return tx('cards', 'readwrite', t => {
        const store = t.objectStore('cards');
        for (const card of cards) {
          const request = store.getKey(card.id);
          request.onsuccess = () => { if (request.result === undefined) store.add(card); };
        }
      });
    },
    async putCard(c) { return tx('cards', 'readwrite', t => t.objectStore('cards').put(c)); },
    async putReview(card, mode, date, wasCorrect) {
      return tx(['cards', 'meta'], 'readwrite', t => {
        t.objectStore('cards').put(card);
        const meta = t.objectStore('meta');
        const k = 'reviewDay:' + date;
        const goal = meta.get('dailyGoal');
        const changed = meta.get('dailyGoalUpdated');
        const day = meta.get(k);
        day.onsuccess = () => {
          const correct = new Set(day.result?.v.correct || []);
          const missed = new Set(day.result?.v.missed || []);
          const key = reviewKey(card, mode);
          missed.delete(key);
          if (wasCorrect) correct.add(key);
          else if (!correct.has(key)) missed.add(key);
          meta.put({ k, v: { correct: [...correct], missed: [...missed], goal: goal.result?.v ?? DEFAULT_DAILY_GOAL, goalUpdatedAt: changed.result?.v || 0 } });
        };
      });
    },
    async dailyBackup() {
      const days = {};
      let preference;
      const focusVideos = {};
      await tx('meta', 'readonly', t => {
        const meta = t.objectStore('meta');
        const goal = meta.get('dailyGoal');
        const changed = meta.get('dailyGoalUpdated');
        for (const step of Object.keys(FOCUS_LESSONS)) {
          const request = meta.get(focusKey(step));
          request.onsuccess = () => { if (request.result) focusVideos[step] = request.result.v; };
        }
        changed.onsuccess = () => {
          if (goal.result) preference = { value: goal.result.v, updatedAt: changed.result?.v || 0 };
        };
        meta.openCursor(IDBKeyRange.bound('reviewDay:', 'reviewDay:~')).onsuccess = event => {
          const cursor = event.target.result;
          if (!cursor) return;
          days[cursor.key.slice('reviewDay:'.length)] = cursor.value.v;
          cursor.continue();
        };
      });
      return { days, preference, focusVideos };
    },
    async mergeDailyBackup(backup) {
      if (!backup) return;
      return tx('meta', 'readwrite', t => {
        const meta = t.objectStore('meta');
        if (backup.preference) {
          const localGoal = meta.get('dailyGoal');
          const localChanged = meta.get('dailyGoalUpdated');
          localChanged.onsuccess = () => {
            const { value, updatedAt } = backup.preference;
            if (Number.isInteger(value) && value >= 1 && value <= 500
                && (!localGoal.result || updatedAt > (localChanged.result?.v || 0))) {
              meta.put({ k: 'dailyGoal', v: value });
              meta.put({ k: 'dailyGoalUpdated', v: updatedAt });
            }
          };
        }
        const focusVideos = { 103: backup.focus, ...backup.focusVideos };
        for (const [step, segments] of Object.entries(FOCUS_LESSONS)) {
          const remoteProgress = focusVideos[step];
          if (!remoteProgress) continue;
          const key = focusKey(step);
          const request = meta.get(key);
          request.onsuccess = () => {
            const merged = { ...request.result?.v };
            for (const segment of segments) {
              const key = segment.start;
              const remote = remoteProgress[key];
              if (!remote || !Number.isFinite(remote.updatedAt)) continue;
              const local = merged[key];
              if (!local) {
                merged[key] = remote;
                continue;
              }
              const latest = remote.updatedAt > local.updatedAt ? remote : local;
              merged[key] = {
                ...latest,
                first: local.first ?? remote.first,
                best: Math.max(local.best ?? 0, remote.best ?? 0),
                attempts: Math.max(local.attempts ?? 0, remote.attempts ?? 0),
                watches: Math.max(local.watches ?? 0, remote.watches ?? 0),
                reads: Math.max(local.reads ?? 0, remote.reads ?? 0),
              };
            }
            meta.put({ k: key, v: merged });
          };
        }
        for (const [date, remote] of Object.entries(backup.days || {})) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !remote) continue;
          const k = 'reviewDay:' + date;
          const request = meta.get(k);
          request.onsuccess = () => {
            const local = request.result?.v;
            meta.put({ k, v: mergeReviewDay(local, remote) });
          };
        }
      });
    },
    async setDailyGoal(goal, date) {
      return tx('meta', 'readwrite', t => {
        const meta = t.objectStore('meta');
        meta.put({ k: 'dailyGoal', v: goal });
        const goalUpdatedAt = now();
        meta.put({ k: 'dailyGoalUpdated', v: goalUpdatedAt });
        const k = 'reviewDay:' + date;
        const request = meta.get(k);
        request.onsuccess = () => {
          if (request.result) meta.put({ k, v: { ...request.result.v, goal, goalUpdatedAt } });
        };
      });
    },
    async deleteCards(ids) { return tx('cards', 'readwrite', t => { const s = t.objectStore('cards'); ids.forEach(id => s.delete(id)); }); },
    async getMeta(k) { let v; await tx('meta', 'readonly', t => { t.objectStore('meta').get(k).onsuccess = e => (v = e.target.result); }); return v ? v.v : undefined; },
    async saveFocusSegment(step, start, update) {
      let progress;
      await tx('meta', 'readwrite', t => {
        const meta = t.objectStore('meta');
        const request = meta.get(focusKey(step));
        request.onsuccess = () => {
          progress = { ...request.result?.v };
          progress[start] = { ...progress[start], ...update, updatedAt: now() };
          meta.put({ k: focusKey(step), v: progress });
        };
      });
      return progress;
    },
    async setMeta(k, v) { return tx('meta', 'readwrite', t => t.objectStore('meta').put({ k, v })); },
  };
})();

// ---------- deck archiving ----------
// Archived decks stay fully intact (progress preserved) but drop out of the
// "Review Everything" aggregate + mixed queue and collapse to an "Archived"
// section at the bottom of home. Stored as a set of deck ids in meta so it
// survives seed rebuilds and is trivial to toggle. (Parked HSK3 etc.)
async function getArchived() {
  const v = await DB.getMeta('archivedDecks');
  return new Set(Array.isArray(v) ? v : []);
}
async function setArchived(set) { await DB.setMeta('archivedDecks', [...set]); }
async function isArchivedDeck(id) { return (await getArchived()).has(id); }
// Cards belonging to non-archived decks only (feeds Review Everything / totals).
async function activeCards() {
  const arch = await getArchived();
  const all = await DB.allCards();
  return all.filter(c => c.deckId !== MOVIE_DECK_ID && !arch.has(c.deckId) && !c.retirement?.retired);
}

// ---------- SM-2 scheduler (per mastery dimension) ----------
// state: { ease, interval(days), reps, due(ts), lapses }
function newState() { return YC.newState(now); }
// grade: 0 again, 1 hard, 2 good, 3 easy
function schedule(s, grade) { return YC.schedule(s, grade, now); }
const isMastered = (s) => YC.isMastered(s);
const isProgressed = (s) => YC.isProgressed(s, now);
const hasThirdMode = (c) => YC.hasThirdMode(c);

// ---------- import / seed ----------
function makeCardRecord(raw, deckId) {
  return {
    id: raw.id || ('c_' + Math.random().toString(36).slice(2, 12)),
    deckId,
    front: raw.front || raw.pinyin || raw.meaning || '?',
    ...(GERMAN_EDITION && ['der', 'die', 'das'].includes(raw.article) ? { article: raw.article } : {}),
    pinyin: raw.pinyin || '',
    meaning: raw.meaning || '',
    hanzi: raw.hanzi || '',
    emoji: raw.emoji || '',
    pos: raw.pos || YC.derivePos(raw.meaning || ''),
    example: raw.example || '',
    examplePinyin: raw.examplePinyin || '',
    promptZh: raw.promptZh || '',
    promptPinyin: raw.promptPinyin || '',
    promptEn: raw.promptEn || '',
    promptStyle: raw.promptStyle || '',
    notes: raw.notes || '',
    tones: Array.isArray(raw.tones) ? raw.tones : deriveTones(raw.pinyin || ''),
    syllables: Array.isArray(raw.syllables) && raw.syllables.length ? raw.syllables : deriveSyllables(raw.pinyin || ''),
    zhEnState: newState(),
    enZhState: newState(),
    toneState: newState(),
    createdAt: now(),
  };
}
// derive tones/syllables client-side (for in-app text uploads) — delegates to core.js
function deriveTones(pinyin) { return YC.deriveTones(pinyin); }
function deriveSyllables(pinyin) { return YC.deriveSyllables(pinyin); }

async function ensureSeeded() {
  const decks = await DB.getAllDecks();
  try {
    const res = await fetch('seed.json', { cache: 'no-store' });
    if (res.ok) {
      const seed = await res.json();
      const lastGen = await DB.getMeta('seedGen');
      // Re-import when first run OR seed.json is newer (updates card content like
      // corrected pinyin), merging while preserving per-mode SR progress.
      if (!decks.length || seed.generatedAt !== lastGen) {
        for (const d of seed.decks || []) await importDeck(d, false);
        await DB.setMeta('seedGen', seed.generatedAt || String(now()));
        await DB.setMeta('seeded', true);
      }
    }
  } catch (e) { /* offline: keep whatever is stored */ }
}

// One-time migration of already-stored cards to the 3-mode schema + refreshed tones.
async function migrateCards() {
  const done = await DB.getMeta('migv5');
  const cards = await DB.allCards();
  if (!cards.length) { await DB.setMeta('migv5', true); return; }
  // Build a pinyin->hanzi lookup from the current seed so already-installed
  // cards (created before hanzi existed) get the hidden hanzi backfilled.
  let seedHanzi = null;
  try {
    const seed = await (await fetch('./seed.json', { cache: 'no-store' })).json();
    seedHanzi = new Map();
    for (const d of (seed.decks || [])) for (const c of (d.cards || [])) {
      if (c.id && c.hanzi) seedHanzi.set(c.id, c.hanzi);
    }
  } catch (e) { /* offline: skip hanzi backfill this run */ }
  let changed = 0;
  for (const c of cards) {
    let dirty = false;
    if (!c.zhEnState) { c.zhEnState = c.meaningState || newState(); dirty = true; }
    if (!c.enZhState) { c.enZhState = c.meaningState ? { ...c.meaningState } : newState(); dirty = true; }
    if (!c.toneState) { c.toneState = newState(); dirty = true; }
    if (!c.hanzi && seedHanzi && seedHanzi.has(c.id)) { c.hanzi = seedHanzi.get(c.id); dirty = true; }
    const nt = deriveTones(c.pinyin || '');
    const ns = deriveSyllables(c.pinyin || '');
    if (JSON.stringify(nt) !== JSON.stringify(c.tones)) { c.tones = nt; dirty = true; }
    if (JSON.stringify(ns) !== JSON.stringify(c.syllables)) { c.syllables = ns; dirty = true; }
    if (dirty) { await DB.putCard(c); changed++; }
  }
  await DB.setMeta('migv5', true);
  if (changed && !done) console.log('migrated', changed, 'cards');
}

// One-time (idempotent) orphan sweep: delete locally-stored cards that no longer
// exist in the current seed, for decks that ARE in the seed. Needed because
// ensureSeeded only re-imports (and prunes) when seed.generatedAt changes; if a
// word was removed from a deck WITHOUT a generatedAt bump reaching this client,
// the orphan lingered. Safe: only touches seed-backed decks, never user uploads.
async function sweepOrphans() {
  let seed;
  try { seed = await (await fetch('seed.json', { cache: 'no-store' })).json(); }
  catch (e) { return; } // offline: keep whatever is stored
  const seedDeckIds = new Set((seed.decks || []).map(d => d.id));
  const seedCardIds = new Set();
  for (const d of (seed.decks || [])) for (const c of (d.cards || [])) seedCardIds.add(c.id);
  const all = await DB.allCards();
  const orphans = all
    .filter(c => seedDeckIds.has(c.deckId) && !seedCardIds.has(c.id))
    .map(c => c.id);
  if (orphans.length) { await DB.deleteCards(orphans); console.log('swept', orphans.length, 'orphan cards'); }
}

async function importDeck(deckRaw, notify = true) {
  const deckId = deckRaw.id || ('d_' + Math.random().toString(36).slice(2, 10));
  const existing = await DB.getDeck(deckId);
  const deck = {
    id: deckId,
    title: deckRaw.title || deckRaw.source || 'Untitled',
    source: deckRaw.source || '',
    summary: deckRaw.summary || '',
    createdAt: deckRaw.createdAt || new Date().toISOString(),
  };
  await DB.putDeck(deck);
  // merge cards: keep SR state for cards that already exist
  const existingCards = existing ? await DB.cardsFor(deckId) : [];
  const byId = new Map(existingCards.map(c => [c.id, c]));
  const recs = (deckRaw.cards || []).map(raw => {
    const rec = makeCardRecord(raw, deckId);
    if (deck.source === 'Class vocabulary') rec.recallFirst = true;
    const prev = byId.get(rec.id);
    if (prev) {
      // migrate: old schema had single meaningState -> seed both directions from it
      rec.zhEnState = prev.zhEnState || prev.meaningState || rec.zhEnState;
      rec.enZhState = prev.enZhState || prev.meaningState || rec.enZhState;
      rec.toneState = prev.toneState || rec.toneState;
      // Preserve the "met" flag across seed rebuilds. Without this, every seed
      // update (each word drop bumps generatedAt -> re-import) wiped `introduced`,
      // so met-but-not-yet-graded cards reverted to "new" and had to be
      // rediscovered in a Learn batch. This was the recurring reset.
      if (prev.introduced) rec.introduced = prev.introduced;
      if (prev.retirement) rec.retirement = prev.retirement;
      if (prev.updatedAt) rec.updatedAt = prev.updatedAt;
    }
    return rec;
  });
  await DB.putCards(recs);
  // Prune orphans: cards previously stored for this deck that are no longer in
  // the seed (e.g. a word was removed/deduped from the source). Without this,
  // removed words linger in local IndexedDB forever since import only upserts.
  const keep = new Set(recs.map(r => r.id));
  const orphans = existingCards.filter(c => !keep.has(c.id)).map(c => c.id);
  if (orphans.length) await DB.deleteCards(orphans);
  if (notify) toast(`Imported “${deck.title}” · ${recs.length} cards`);
  return deck;
}

// Parse an uploaded plain-text/markdown homework into cards (best-effort).
// Accepts lines like:  pinyin - meaning   |   pinyin: meaning   |   pinyin, meaning
function parseTextUpload(text, name) {
  const lines = text.split(/\r?\n/);
  const cards = [];
  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const m = line.split(/\s*[-–—:|\t]\s*|\s{2,}/);
    if (m.length >= 2) {
      const pinyin = m[0].trim();
      const meaning = m.slice(1).join(' ').trim();
      if (pinyin && meaning) cards.push({ front: pinyin, pinyin, meaning, tones: deriveTones(pinyin), syllables: deriveSyllables(pinyin) });
    }
  }
  return { title: name.replace(/\.[^.]+$/, ''), source: name, createdAt: new Date().toISOString(), cards };
}

// ---------- mastery helpers (3 modes) ----------
function ensureStates(c) {
  if (!c.zhEnState) c.zhEnState = c.meaningState || newState();
  if (!c.enZhState) c.enZhState = c.meaningState ? { ...c.meaningState } : newState();
  if (!c.toneState) c.toneState = newState();
  return c;
}
function stateForMode(c, mode) { return YC.stateForMode(c, mode); }
// A word is truly mastered only when all applicable modes are mastered.
function modesFor(c) { return YC.modesFor(c); }
function fullyMastered(c) { return YC.fullyMastered(c); }
// Batched new-card introduction (peek-first Learn).
function isMet(c) { return YC.isMet(c); }
function nextUnseen(cards, size) { return YC.nextUnseen(cards, size); }
function introduce(c) { return YC.introduce(c, now); }
function metStats(cards) { return YC.metStats(cards); }
// Co-schedule the reverse (easier) direction when the harder one passes.
// A passing EN→中 grade also credits 中→EN with the same grade, but only if
// 中→EN is currently due (don't pull a not-yet-due card forward). Returns true
// if any reverse state changed.
function applyReverseCredit(c, gradedMode, g) {
  let changed = false;
  for (const m of YC.reverseCreditedModes(gradedMode, g)) {
    const s = stateForMode(c, m);
    if (s && s.due <= now()) {
      if (m === 'zh2en') c.zhEnState = schedule(c.zhEnState, g);
      else if (m === 'en2zh') c.enZhState = schedule(c.enZhState, g);
      changed = true;
    }
  }
  return changed;
}
const LEARN_BATCH = 20; // new cards introduced per Learn session

// ---------- deck stats ----------
// Mode-aware: total/due/mastered count each card once per applicable mode
// (中→EN, EN→中, and tone when the card has tones). A 30-card deck with all
// modes outstanding shows 90; clearing one mode drops due to 60. This matches
// how Review-Everything enumerates (card, mode) pairs.
function deckStats(cards) {
  for (const c of cards) ensureStates(c);
  const s = YC.deckStatsModes(cards, now);
  s.cards = cards.length; // real word count (mode-total lives in s.total)
  // Fully-mastered WORD count (all applicable modes done). This is the honest
  // "N mastered" figure for the pills; s.mastered stays per-mode for the bar.
  s.wordsMastered = cards.filter(fullyMastered).length;
  return s;
}
// per-mode progress count for a set of cards (delegates to core.js).
function modeMastery(cards, mode) { return YC.modeMastery(cards, mode, now); }
// how many cards are due RIGHT NOW in a specific mode (matches what a
// single-mode session will actually quiz). Skips cards where the mode does
// not apply (e.g. tone mode on a toneless card) so the count matches the
// drill's own cardHasTones filter.
function modeDue(cards, mode) {
  let n = 0;
  for (const c of cards) {
    ensureStates(c);
    if (mode === 'tone' && !YC.hasThirdMode(c)) continue;
    if (stateForMode(c, mode).due <= now()) n++;
  }
  return n;
}

// ---------- Router / views ----------
const app = {
  stack: [],
  async go(view, params) {
    this.cur().scroll = window.scrollY;
    this.stack.push({ view, params });
    await renderDestination();
  },
  // Navigate to a view that logically lives ABOVE the current one in the nav
  // hierarchy (e.g. a "Back to deck" / "Back to home" button). Instead of
  // PUSHING another frame (which bloats the stack with duplicates and makes the
  // hardware/▹ back button bounce between stale copies), unwind the stack to the
  // nearest existing matching frame. Match by view + deckId so re-entering the
  // same deck collapses rather than stacks. Falls back to a normal push when no
  // matching ancestor exists.
  async goBackTo(view, params = {}) {
    const want = params.deckId;
    for (let k = this.stack.length - 2; k >= 0; k--) {
      const f = this.stack[k];
      if (f.view === view && (want === undefined || (f.params && f.params.deckId) === want)) {
        this.stack.length = k + 1;        // truncate everything above the match
        await renderDestination(this.cur().scroll);
        return;
      }
    }
    // No ancestor to return to — replace the current frame rather than push,
    // so transient screens (learn/done) don't linger in history.
    this.stack[this.stack.length - 1] = { view, params };
    await renderDestination();
  },
  async back() {
    this.stack.pop();
    if (!this.stack.length) this.stack.push({ view: 'home' });
    await renderDestination(this.cur().scroll);
  },
  // Swap the current frame in place (no depth change). Used when a transient
  // screen hands off to another transient screen at the same level (e.g. the
  // Learn done-screen starting the next Learn batch) so history stays flat.
  async replace(view, params = {}) {
    this.stack[this.stack.length - 1] = { view, params };
    await renderDestination();
  },
  cur() { return this.stack[this.stack.length - 1] || { view: 'home' }; },
};

async function renderDestination(scroll = 0) {
  const frame = app.cur();
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  await render();
  if (app.cur() !== frame) return;
  $('#title').focus({ preventScroll: true });
  window.scrollTo({ top: scroll, left: 0, behavior: 'instant' });
}

let renderGeneration = 0;

async function render() {
  renderGeneration++;
  const { view, params } = app.cur();
  const root = $('#view');
  root.querySelector('.reading-definition:popover-open')?.hidePopover();
  root.innerHTML = '';
  renderMainTabs(view);
  root.dataset.view = view;
  const isRoot = ['home', 'movies', 'songs'].includes(view);
  document.body.classList.toggle('has-tabs', isRoot);
  document.body.classList.toggle('study-home', view === 'home');
  $('#settingsBtn').hidden = !isRoot;
  $('#addDeckBtn').hidden = view !== 'decks';
  const cardMenu = $('#cardMenuBtn');
  cardMenu.hidden = true;
  cardMenu.onclick = null;
  $('#backBtn').hidden = app.stack.length <= 1;
  updateAutoplayBtn(params?.movie ? 'movie' : view);
  if (view === 'songs' || view === 'song') return renderSongs(root, params?.id);
  if (['movies', 'movie', 'focus', 'browse'].includes(view)) return renderMovies(root, params?.step, view === 'focus', params?.segmentStart, view === 'browse', params?.reading, params?.fullTranscript);
  if (view === 'home' || view === 'decks') return renderHome(root, view === 'decks');
  if (view === 'chapter-import') return renderChapterImport(root);
  if (view === 'deck') return renderDeck(root, params.deckId);
  if (view === 'practice') return renderPractice(root, params);
  if (view === 'learn') return renderLearn(root, params);
  if (view === 'mixed') return renderMixedReview(root, params);
  if (view === 'tones') return renderToneDrill(root, params);
  if (view === 'settings') return renderSettings(root);
}

// ---- Settings / Backup ----
async function renderSettings(root) {
  $('#title').textContent = 'Settings';
  if (GERMAN_EDITION) {
    const { target } = await dailySummary();
    root.append(el('section', { class: 'settings settings-goal' }, el('h2', {}, 'Study goal'), reviewGoalForm(target)),
      el('section', { class: 'settings' }, el('h2', {}, 'German progress'),
        el('p', { class: 'hint' }, 'Your German decks and progress are saved on this device.')));
    return;
  }
  const hasTok = await YukaSync.hasToken();
  const last = await YukaSync.lastBackup();
  const lastStr = last ? new Date(last).toLocaleString() : 'never';

  const wrap = el('div', { class: 'settings' }, el('h2', {}, 'Backup'));
  wrap.append(el('p', { class: 'hint' },
    'GitHub backup restores synced progress on a new device.'));

  const syncMode = await YukaSync.syncMode();
  const status = el('div', { class: 'sync-status' },
    hasTok ? `${syncMode === 'private' ? 'Private sync' : 'Flashcard backup'} · last: ${lastStr}` : 'Set up GitHub sync with a token.');
  wrap.append(el('p', { class: 'hint' },
    'To sync daily correct answers and streaks, use a token with Contents read and write access to the private langlearn-progress repository.'));
  wrap.append(status);

  const input = el('input', { type: 'password', id: 'tokenInput', placeholder: 'GitHub token (ghp_… or github_pat_…)', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  input.value = hasTok ? '••••••••••••' : '';
  wrap.append(el('label', { class: 'hint', for: 'tokenInput' }, 'Token (stored only on this device, never in the repo):'), input);

  const saveBtn = el('button', { class: 'btn primary', onclick: async () => {
    const v = input.value.trim();
    if (!v || v.startsWith('•')) { toast('Paste a token first'); return; }
    saveBtn.disabled = true; saveBtn.textContent = 'Checking…';
    const ok = await YukaSync.testToken(v);
    if (!ok) { toast('Token rejected by GitHub'); saveBtn.disabled = false; saveBtn.textContent = 'Save token'; return; }
    await YukaSync.setToken(v, ok);
    toast('Token saved — backing up…');
    const result = await YukaSync.backupNow();
    toast(result.ok ? 'Synced' : 'Sync failed. Check token permissions.');
    render();
  } }, 'Save token');
  wrap.append(saveBtn);

  if (hasTok) {
    const row = el('div', { class: 'settings-actions' });
    row.append(el('button', { class: 'btn', onclick: async () => { toast('Backing up…'); const r = await YukaSync.backupNow(); toast(r.ok ? 'Backed up ✅' : 'Backup failed'); render(); } }, 'Back up now'));
    row.append(el('button', { class: 'btn', onclick: async () => { toast('Restoring…'); const r = await YukaSync.restoreNow(); toast(r.ok ? `Restored (${r.merged||0} updated)` : 'Restore failed'); render(); } }, 'Restore now'));
    wrap.append(row);
    const clr = el('button', { class: 'btn ghost', onclick: async () => { await YukaSync.setToken(''); toast('Token removed from this device'); render(); } }, 'Remove token from this device');
    wrap.append(clr);
  }
  wrap.append(el('p', { class: 'hint', style: 'opacity:.5;margin-top:1rem' },
    'Progress is merged newest-first across devices, so backing up never erases newer progress made elsewhere.'));
  const { target } = await dailySummary();
  root.append(el('section', { class: 'settings settings-goal' }, el('h2', {}, 'Study goal'), reviewGoalForm(target)), wrap);
}

// ---- Home: deck list ----
const BUILD = 'v137 · Olingo identity';

// Sort key for home-screen deck ordering. Prefer an explicit createdAt; for
// weekly decks (id wk_YYYY_NN) with a missing/odd createdAt, derive an ISO date
// from the week number so they always land in the right chronological slot.
function sortKey(d) {
  const created = String(d && d.createdAt || '').trim();
  if (created) return created;
  const m = /^wk_(\d{4})_(\d{1,2})$/.exec(d && d.id || '');
  if (m) {
    const year = +m[1], week = +m[2];
    // Monday of the given ISO week (approx; good enough for ordering).
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const dayOfWeek = (jan4.getUTCDay() + 6) % 7; // Mon=0
    const monday = new Date(jan4);
    monday.setUTCDate(jan4.getUTCDate() - dayOfWeek + (week - 1) * 7);
    return monday.toISOString();
  }
  return '';
}

async function renderHome(root, catalogOnly) {
  const generation = renderGeneration;
  if (catalogOnly) $('#title').textContent = 'Your decks';
  else $('#title').replaceChildren(el('span', { class: 'olingo-wordmark' },
    el('img', { src: document.querySelector('link[rel="apple-touch-icon"]').href, alt: '', width: '29', height: '29' }),
    el('span', {}, el('strong', {}, 'Oli'), el('span', { class: 'wordmark-tail' }, 'ngo'))));

  const decks = (await DB.getAllDecks()).filter(deck => deck.id !== MOVIE_DECK_ID);
  // Most recently uploaded deck first. Weekly decks (id wk_YYYY_NN) fall back to
  // an ISO-week-derived date so they always sort correctly even if createdAt is
  // missing or malformed at the source.
  decks.sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  const arch = await getArchived();
  const [all, daily] = await Promise.all([DB.allCards(), dailySummary()]);
  if (generation !== renderGeneration) return;
  const activeAll = all.filter(c => c.deckId !== MOVIE_DECK_ID && !arch.has(c.deckId));
  const byDeck = new Map();
  for (const c of all) { if (!byDeck.has(c.deckId)) byDeck.set(c.deckId, []); byDeck.get(c.deckId).push(c); }

  const vocabulary = all.filter(card => card.deckId !== MOVIE_DECK_ID || card.retirement?.retired || card.updatedAt);
  const wordKey = card => card.hanzi?.trim()
    || (card.pinyin || card.front).normalize('NFC').toLowerCase().replace(/\s+/g, '');
  const known = new Set(vocabulary.filter(card => card.retirement?.retired
    || isMastered(card.zhEnState || card.meaningState) || isMastered(card.enZhState || card.meaningState)).map(wordKey));
  const mastered = new Set(vocabulary.filter(fullyMastered).map(wordKey));

  if (!catalogOnly) {
    const media = renderToday(root, daily, decks.filter(deck => !arch.has(deck.id)), {
      known: known.size, mastered: mastered.size,
    });
    if (GERMAN_EDITION) return;
    loadStudyMediaStats(all).then(stats => {
      if (generation === renderGeneration) renderStudyMediaStats(media, stats);
    }).catch(() => {
      if (generation === renderGeneration) media.textContent = 'Media progress unavailable offline.';
    });
    return;
  }
  if (!decks.length) {
    root.append(el('p', { class: 'empty' }, 'No decks yet.'), el('button', { class: 'btn primary',
      onclick: () => app.go('chapter-import') }, 'Add vocabulary'));
    return;
  }

  // Review everything card — EXCLUDES archived decks.
  const totals = deckStats(activeAll);
  const metAll = activeAll.filter(c => isMet(c) && !c.retirement?.retired);
  const totalsMet = deckStats(metAll);
  const metWords = metAll.length;
  const reviewStats = el('div', { class: 'stats' },
    el('span', { class: 'pill due' }, `${totalsMet.due} due`),
    el('span', { class: 'pill mastered' }, `${mastered.size.toLocaleString()} ${mastered.size === 1 ? 'word' : 'words'} mastered`));
  // Only show the aggregate "met" count while there are still words left to meet.
  if (metWords < totals.cards) {
    reviewStats.insertBefore(el('span', { class: 'pill' }, `${metWords} / ${totals.cards} met`), reviewStats.firstChild);
  }
  const reviewCard = el('button', { class: 'deck review-all library-row', type: 'button', onclick: () => app.go('mixed', {}) },
    el('strong', {}, 'Review all decks'),
    el('div', { class: 'bar' }, el('i', { style: `width:${totals.total ? Math.round(100 * totals.mastered / totals.total) : 0}%` })),
    reviewStats);
  const catalog = el('section', { class: 'deck-catalog', 'aria-label': 'Deck catalog' });
  root.append(catalog);
  catalog.append(reviewCard);

  const activeDecks = decks.filter(d => !arch.has(d.id));
  const archivedDecks = decks.filter(d => arch.has(d.id));

  const renderDeckCard = (d) => {
    const cards = byDeck.get(d.id) || [];
    const s = deckStats(cards);
    const metCards = cards.filter(c => isMet(c) && !c.retirement?.retired);
    const sMet = deckStats(metCards);
    const ms = metStats(cards.filter(c => !c.retirement?.retired));
    const pct = s.total ? Math.round(100 * s.mastered / s.total) : 0;
    const pills = el('div', { class: 'stats' },
      el('span', { class: 'pill' }, `${s.cards} words`),
      el('span', { class: 'pill due' }, `${sMet.due} due`),
      el('span', { class: 'pill mastered' }, `${s.wordsMastered} mastered`));
    if (ms.unseen > 0) pills.append(el('span', { class: 'pill', style: 'background:var(--accent);color:#fff' }, `${ms.unseen} new`));
    catalog.append(el('button', { class: 'deck library-row', type: 'button', onclick: () => app.go('deck', { deckId: d.id }) },
      el('strong', {}, d.title),
      el('div', { class: 'sub' }, d.source || ''),
      el('div', { class: 'bar' }, el('i', { style: `width:${pct}%` })),
      pills));
  };

  for (const d of activeDecks) renderDeckCard(d);

  if (archivedDecks.length) {
    catalog.append(el('div', { class: 'hint', style: 'margin-top:1.2rem;opacity:.7' },
      `📦 Archived (${archivedDecks.length}) — hidden from Review Everything, progress kept`));
    for (const d of archivedDecks) {
      const cards = byDeck.get(d.id) || [];
      const s = deckStats(cards);
      root.append(el('button', { class: 'deck archived library-row', type: 'button', onclick: () => app.go('deck', { deckId: d.id }) },
        el('strong', {}, d.title),
        el('div', { class: 'sub' }, `${s.cards} words · ${s.wordsMastered} mastered · tap to open / unarchive`)));
    }
  }
  const retiredWords = all.filter(c => c.retirement?.retired);
  if (retiredWords.length) {
    const retiredList = el('dialog', { class: 'deck-dialog', 'aria-label': 'Retired words' },
      el('h2', {}, 'Retired words'));
    for (const c of retiredWords) {
      retiredList.append(el('button', { class: 'btn ghost', type: 'button', onclick: async event => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
          await setCardRetired(c, false);
          retiredList.close();
          toast('Word returned to review');
          await render();
        } catch {
          button.disabled = false;
          toast('Could not update review status');
        }
      } }, `Return ${c.front} to review`));
    }
    retiredList.append(el('button', { class: 'btn ghost', type: 'button', onclick: () => retiredList.close() }, 'Done'));
    root.append(retiredList, el('button', { class: 'btn list-action', type: 'button',
      onclick: () => retiredList.showModal() }, `Retired words (${retiredWords.length})`));
  }
  root.append(el('div', { class: 'hint', style: 'text-align:center;opacity:.5;margin-top:1.5rem' }, `build ${BUILD}`));
}

// ---- Deck detail ----
async function renderDeck(root, deckId) {
  const deck = await DB.getDeck(deckId);
  const cards = await DB.cardsFor(deckId);
  $('#title').textContent = deck ? deck.title : 'Deck';
  const s = deckStats(cards);
  const toneCards = cards.filter(c => !c.retirement?.retired && hasThirdMode(c));
  // Cards you've actually met (introduced via Learn) — only these are quizzed.
  const metCards = cards.filter(c => isMet(c) && !c.retirement?.retired);
  const ms = metStats(cards.filter(c => !c.retirement?.retired));

  if (deck.summary) root.append(el('div', { class: 'hint' }, deck.summary));
  const deckStatsRow = el('div', { class: 'stats', style: 'margin:.4rem 0 0' },
    el('span', { class: 'pill' }, `${s.cards} words`));
  // "met" pill only while there are still unseen words — once fully met it's noise.
  if (ms.unseen > 0) deckStatsRow.append(el('span', { class: 'pill' }, `${ms.met} / ${ms.total} met`));
  deckStatsRow.append(el('span', { class: 'pill due' }, `${deckStats(metCards).due} due`));
  deckStatsRow.append(el('span', { class: 'pill mastered' }, `${s.wordsMastered} mastered`));
  root.append(deckStatsRow);
  // Granular progress bar: fills per-mode (out of words×modes), so it climbs
  // as you master each direction/tone even before a word is fully mastered.
  const barPct = s.total ? Math.round(100 * s.mastered / s.total) : 0;
  root.append(el('div', { class: 'bar', style: 'margin:.5rem 0 .2rem',
    title: `${s.mastered} of ${s.total} mode-goals complete` },
    el('i', { style: `width:${barPct}%` })));

  // Learn (introduce new words) — prominent when there are unseen cards, since
  // meeting words in small batches is the intended first step for big decks.
  if (ms.unseen > 0) {
    root.append(el('button', { class: 'btn primary', style: 'width:100%;margin:.5rem 0 .2rem',
      onclick: () => app.go('learn', { deckId }) },
      `👀 Learn next ${Math.min(LEARN_BATCH, ms.unseen)} new word${Math.min(LEARN_BATCH, ms.unseen) > 1 ? 's' : ''} · ${ms.unseen} left`));
  }

  const actions = el('div', { class: 'actions' });
  const mZhEn = modeMastery(cards, 'zh2en');
  const mEnZh = modeMastery(cards, 'en2zh');
  const mTone = modeMastery(cards, 'tone');
  // Simple, honest per-mode label: how many are due (what a session quizzes,
  // among MET cards), ✓ when the whole mode is mastered, "caught up" otherwise.
  const label = (base, mode, m) => {
    if (m.applicable && m.mastered >= m.applicable) return `${base} · ✓ mastered`;
    const d = modeDue(metCards, mode);
    return d ? `${base} · ${d} due` : `${base} · caught up`;
  };
  // A mode with something due gets a highlighted border (call to action);
  // modes with nothing due stay as plain secondary buttons. No always-primary.
  const modeClass = 'btn mode-action';
  actions.append(el('button', { class: modeClass, onclick: () => app.go('practice', { mode: 'deck', deckId, dir: 'zh2en' }) }, label(`${STUDY_LANGUAGE} → English`, 'zh2en', mZhEn)));
  actions.append(el('button', { class: modeClass, onclick: () => app.go('practice', { mode: 'deck', deckId, dir: 'en2zh' }) }, label(`English → ${GERMAN_EDITION ? 'German' : 'pinyin'}`, 'en2zh', mEnZh)));
  const toneBtn = el('button', { class: toneCards.length ? modeClass : 'btn', onclick: () => app.go('tones', { deckId }) }, mTone.applicable ? label(THIRD_MODE, 'tone', mTone) : `${THIRD_MODE} · unavailable`);
  if (!toneCards.length) toneBtn.disabled = true;
  actions.append(toneBtn);
  // Review everything due in this deck across all modes (中→EN, EN→中, tone),
  // mixed + interleaved — respects SRS scheduling. Only among MET cards.
  const dueAll = metCards.reduce((n, c) => {
    ensureStates(c);
    return n + modesFor(c).filter(m => stateForMode(c, m).due <= now()).length;
  }, 0);
  actions.prepend(el('button', { class: 'btn primary', onclick: () => app.go('mixed', { deckId }) },
    dueAll ? `Review deck · ${dueAll} due` : 'Review deck'));
  for (const mode of Array.from(actions.children).slice(1)) mode.append(el('span', { 'aria-hidden': 'true' }, '›'));
  root.append(actions);
  const options = el('dialog', { class: 'deck-dialog', 'aria-labelledby': 'deck-options-title' });
  options.append(el('h2', { id: 'deck-options-title' }, 'Deck options'));
  // Archive / unarchive: archived decks keep all progress but drop out of
  // "Review Everything" and collapse to the bottom of home. Toggle here.
  {
    const archived = await isArchivedDeck(deckId);
    const archBtn = el('button', { class: 'btn ghost deck-management',
      onclick: async () => {
        const set = await getArchived();
        if (set.has(deckId)) set.delete(deckId); else set.add(deckId);
        await setArchived(set);
        toast(set.has(deckId) ? `Archived “${deck.title}”` : `Unarchived “${deck.title}”`);
        options.close();
        app.back();
      } },
      archived ? 'Unarchive deck' : 'Archive deck');
    options.append(archBtn);
  }
  // Small, low-emphasis entry point for the peek-first Learn pass — mainly
  // useful the first time you meet a new deck.
  // Low-emphasis link to re-peek any words you've already met (no grading).
  options.append(el('button', { class: 'btn ghost', type: 'button',
    onclick: () => { options.close(); app.go('learn', { deckId }); } }, 'Preview words'),
    el('button', { class: 'btn ghost', type: 'button', onclick: () => options.close() }, 'Done'));
  root.append(options, el('button', { class: 'btn ghost deck-management', type: 'button',
    onclick: () => options.showModal() }, 'Deck options'));

  // card list preview
  root.append(el('h2', { class: 'deck-words-title' }, 'Vocabulary'));
  for (const c of cards) {
    ensureStates(c);
    const full = fullyMastered(c);
    const done = modesMasteredCount(c);
    const tot = modesTotal(c);
    // Status marker: green SVG check when fully mastered; otherwise a subtle
    // "n/N modes" badge once at least one mode is mastered so progress shows.
    let marker;
    if (full) marker = checkSvg('mastered-check');
    else if (done > 0) marker = el('span', { class: 'mode-badge' }, `${done}/${tot}`);
    else marker = null;
    const frontRow = el('div', { style: 'display:flex;align-items:center;gap:.45rem' });
    if (marker) frontRow.append(marker);
    frontRow.append(el('strong', {}, c.front));
    root.append(el('div', { class: 'deck-word-row' }, frontRow,
      el('span', { class: 'sub' }, c.retirement?.retired ? `${c.meaning} · Retired` : c.meaning)));
  }
}

async function setCardRetired(card, retired) {
  const retirement = {
    retired, updatedAt: Math.max(now(), (card.retirement?.updatedAt || 0) + 1),
  };
  await DB.putCard({ ...card, retirement });
  window.YukaSync?.scheduleBackup();
}

function setPracticeCardMenu(card, removeFromSession) {
  const menu = $('#cardMenuBtn');
  menu.hidden = !card;
  menu.onclick = card ? () => {
    const dialog = el('dialog', { class: 'deck-dialog', 'aria-label': 'Flashcard options' });
    const retire = el('button', { class: 'btn primary', type: 'button', onclick: async () => {
      retire.disabled = true;
      try {
        await setCardRetired(card, true);
        dialog.close();
        removeFromSession();
        toast('Word retired from review');
      } catch {
        retire.disabled = false;
        toast('Could not update review status');
      }
    } }, 'Retire from review');
    dialog.append(el('h2', {}, 'Flashcard options'),
      el('p', {}, 'Keep this word in your vocabulary and skip it in future reviews.'),
      retire, el('button', { class: 'btn ghost', type: 'button', onclick: () => dialog.close() }, 'Cancel'));
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    $('#view').append(dialog);
    dialog.showModal();
  } : null;
}

function removeQueuedCard(queue, index, cardId, getCard = card => card) {
  let removed = 0;
  for (let k = queue.length - 1; k >= index; k--) {
    if (getCard(queue[k]).id === cardId) {
      if (!queue[k].retry && queue[k].mode !== 'preview') removed++;
      queue.splice(k, 1);
    }
  }
  return removed;
}

// ---- Build a practice queue ----
// Returns { queue, dueCount, aheadUsed } so the UI can tell the difference
// between "reviewing due cards" and "getting ahead (nothing was due)".
async function buildQueue({ mode, deckId, cram, dir }) {
  const smode = dir === 'en2zh' ? 'en2zh' : 'zh2en';
  let cards = mode === 'all' ? await activeCards() : await DB.cardsFor(deckId);
  cards.forEach(ensureStates);
  // Only cards you've actually MET (introduced via Learn) enter practice. Unseen
  // cards sit out until you meet them, so a 467-card deck never floods a session.
  cards = cards.filter(c => isMet(c) && !c.retirement?.retired);
  if (cram) return { queue: shuffle(cards), dueCount: cards.length, aheadUsed: false };
  const due = cards.filter(c => stateForMode(c, smode).due <= now());
  // If cards are due in this mode, practice EXACTLY those — never pad the
  // session with not-due cards (that was the "click 2 due, get all 27" bug).
  if (due.length) return { queue: shuffle(due), dueCount: due.length, aheadUsed: false };
  // Nothing due in this mode. Do NOT dump the whole deck. Offer a small
  // "get ahead" batch of the least-solid not-yet-mastered cards, capped low.
  const ahead = cards.filter(c => !isMastered(stateForMode(c, smode)))
    .sort((a, b) => stateForMode(a, smode).ease - stateForMode(b, smode).ease)
    .slice(0, 10);
  return { queue: shuffle(ahead), dueCount: 0, aheadUsed: true };
}
// Persist a just-graded card: stamp updatedAt (for cross-device merge) and
// trigger a debounced GitHub backup if a token is configured.
async function saveGraded(c, mode, wasCorrect) {
  c.updatedAt = now();
  await DB.putReview(c, mode, reviewDay(new Date(c.updatedAt)), wasCorrect);
  if (window.YukaSync) YukaSync.scheduleBackup();
}

function modeScore(c, mode) { const s = stateForMode(c, mode); return s.reps * s.ease; }
function shuffle(a) { return YC.shuffle(a); }
// Chinese/pinyin front, with a trailing emoji when the word has an obvious
// concrete fit (memory aid). Emoji comes from the seed (build_seed.py).
function frontText(c) { return c.emoji ? `${c.front} ${c.emoji}` : c.front; }
// Compact POS badge for the picture-prompt face, e.g. (N) (V) (Adj) (Adv).
// Shown on the EN→中 picture prompt so e.g. the 🍬 card reads as (Adj) "sweet",
// not misread as the noun "candy". A card that HAS a picture but no explicit
// pos defaults to (N) — emoji'd words are overwhelmingly concrete nouns.
const POS_LABEL = { verb: 'V', adj: 'Adj', adv: 'Adv', noun: 'N' };
function posTag(c, { defaultNoun = false } = {}) {
  const p = (c && c.pos) || (defaultNoun ? 'noun' : '');
  return POS_LABEL[p] ? `(${POS_LABEL[p]})` : '';
}
// Build the en2zh ("produce the Chinese") PROMPT face.
//   - When the card has an emoji/emoji-chain: show the picture big + a POS badge,
//     plus a small "reveal English" button for when the picture is ambiguous.
//     This forces direct meaning->Chinese mapping instead of translating English.
//   - When there is NO usable visual (grammar words, abstract adverbs, etc.):
//     fall back to the English meaning text exactly as before.
// `mount` is the card element to append into. Returns nothing.
function appendPracticePrompt(stage, card, reveal) {
  stage.append(card);
  const hint = card.querySelector('.reveal-en-btn');
  if (hint) stage.append(hint);
  stage.append(el('button', { class: 'btn primary reveal-action', type: 'button', onclick: reveal }, 'Reveal answer'));
}

function appendEn2zhPrompt(mount, c) {
  // Immersive prompt (Chinese cloze/question) takes priority when present.
  // Oliver learns PINYIN ONLY (no hanzi), so the prompt face shows the PINYIN
  // sentence as the big primary line and never renders hanzi. A "reveal English"
  // button reveals the English gloss only when stuck — default stays immersive.
  if (c.promptPinyin || c.promptZh) {
    const primary = c.promptPinyin || c.promptZh; // pinyin preferred; zh only as last resort
    mount.append(el('div', { class: 'prompt-pinyin-main' }, primary));
    if (c.promptZh?.includes('____')) mount.append(audioBtn(c, true));
    if (c.promptEn) {
      const eng = el('div', { class: 'reveal-en', hidden: true }, c.promptEn);
      const btn = el('button', {
        class: 'reveal-en-btn',
        onclick: (ev) => { ev.stopPropagation(); eng.hidden = false; btn.hidden = true; },
      }, 'Show English hint');
      mount.append(btn, eng);
    }
    return;
  }
  if (!c.emoji) {
    // No visual: plain English prompt (grammar/abstract words).
    mount.append(el('div', { class: 'meaning', style: 'font-size:1.7rem' }, c.meaning));
    return;
  }
  mount.append(el('div', { class: 'pic-prompt' }, c.emoji));
  // Always show a badge on the picture prompt (default to noun when unclassified).
  const tag = posTag(c, { defaultNoun: true });
  if (tag) mount.append(el('div', { class: 'pos-tag' }, tag));
  // Reveal-English affordance: hidden until tapped; stops propagation so it
  // doesn't flip the whole card to the answer.
  const eng = el('div', { class: 'reveal-en', hidden: true }, c.meaning);
  const btn = el('button', {
    class: 'reveal-en-btn',
    onclick: (ev) => { ev.stopPropagation(); eng.hidden = false; btn.hidden = true; },
  }, 'Show English hint');
  mount.append(btn, eng);
}
// Show the target word in context without revealing the answer on a prompt face.
function appendExample(card, c) {
  const clozeExample = c.promptPinyin?.includes('____')
    ? c.promptPinyin.replaceAll('____', c.pinyin || c.front) : '';
  const line = [c.examplePinyin, clozeExample, c.example]
    .find(value => value?.trim() && !/\p{Script=Han}/u.test(value));
  if (!line) return;
  card.append(el('div', { class: 'card-example' },
    el('span', { class: 'card-example-label' }, 'In a sentence'),
    el('p', { lang: GERMAN_EDITION ? 'de' : 'zh-Latn' }, line)));
}

// Oliver learns PINYIN ONLY — strip any hanzi (CJK) from free-text notes before
// display. Removes CJK chars and tidies now-dangling punctuation/quotes; returns
// '' if nothing meaningful remains.
function cleanNotes(t) {
  if (!t) return '';
  let s = String(t).replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, '');
  // collapse empty quotes/brackets left behind, tidy spaces/punctuation
  s = s.replace(/[‘’'“”"]\s*[‘’'“”"]/g, '');
  s = s.replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ');
  s = s.replace(/\s+([,.;:)])/g, '$1');
  s = s.replace(/[=＝]\s*(?=[,.;]|$)/g, '');
  s = s.replace(/^[\s—\-:=,.;]+|[\s—\-:=,.;]+$/g, '').trim();
  // if what's left is just a label with no content (e.g. 'lit.'), drop it
  if (/^(lit\.?|e\.g\.?|also|also just)$/i.test(s)) return '';
  return s;
}

// Append a notes line only if there's non-hanzi content worth showing.
function appendNotes(card, c) {
  const n = cleanNotes(c.notes);
  if (n) card.append(el('div', { class: 'notes' }, n));
}

// ---- Audio playback ----
// Pre-generated Mandarin clips live at ./audio/<cardId>.mp3 (committed to the
// repo, cached by the service worker → works offline once loaded).
let _audioEl = null;
function speakMandarin(text, onError) {
  if (!text || !('speechSynthesis' in window)) {
    onError?.();
    return;
  }
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = GERMAN_EDITION ? 'de-DE' : 'zh-CN';
  speech.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) onError?.();
  };
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(speech);
}

function playCardAudio(c, ev, sentence = false) {
  ev?.stopPropagation();
  if (!c?.id) return;
  if (GERMAN_EDITION) {
    speakMandarin(sentence ? c.promptPinyin?.replaceAll('____', '…') : c.front, ev ? () => toast('German audio is unavailable.') : undefined);
    return;
  }
  const text = sentence ? c.promptZh?.replaceAll('____', '空白') : c.hanzi;
  const showError = ev ? () => toast('Mandarin audio is unavailable.') : undefined;
  try {
    window.speechSynthesis?.cancel();
    if (!_audioEl) _audioEl = new Audio();
    _audioEl.src = `./audio/${c.id}${sentence ? '-sentence' : ''}.mp3`;
    _audioEl.play().catch(error => {
      if (error.name !== 'AbortError') speakMandarin(text, showError);
    });
  } catch (error) {
    speakMandarin(text, showError);
  }
}

// Clean inline speaker SVG (replaces the dated 🔊 emoji glyph).
function speakerSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('aria-hidden', 'true');
  // speaker body
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M4 9v6h4l5 5V4L8 9H4z');
  p.setAttribute('fill', 'currentColor');
  svg.append(p);
  // two sound waves
  const w1 = document.createElementNS(NS, 'path');
  w1.setAttribute('d', 'M16 8.5a4 4 0 0 1 0 7');
  w1.setAttribute('fill', 'none');
  w1.setAttribute('stroke', 'currentColor');
  w1.setAttribute('stroke-width', '1.8');
  w1.setAttribute('stroke-linecap', 'round');
  const w2 = document.createElementNS(NS, 'path');
  w2.setAttribute('d', 'M18.5 6a7.5 7.5 0 0 1 0 12');
  w2.setAttribute('fill', 'none');
  w2.setAttribute('stroke', 'currentColor');
  w2.setAttribute('stroke-width', '1.8');
  w2.setAttribute('stroke-linecap', 'round');
  svg.append(w1, w2);
  return svg;
}

// A round speaker button; stops click-propagation so it won't trigger card reveal.
function audioBtn(c, sentence = false) {
  return el('button', { class: 'audio-btn', type: 'button',
    'aria-label': sentence ? 'Play sentence' : 'Play pronunciation',
    onclick: event => playCardAudio(c, event, sentence) }, speakerSvg());
}

// Clean inline checkmark SVG (replaces the ✅ emoji in the vocab list).
function checkSvg(cls) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);
  const circle = document.createElementNS(NS, 'circle');
  circle.setAttribute('cx', '12'); circle.setAttribute('cy', '12'); circle.setAttribute('r', '11');
  circle.setAttribute('fill', 'currentColor');
  const tick = document.createElementNS(NS, 'path');
  tick.setAttribute('d', 'M7 12.5l3.2 3.2L17 8.5');
  tick.setAttribute('fill', 'none');
  tick.setAttribute('stroke', '#0b1220');
  tick.setAttribute('stroke-width', '2.2');
  tick.setAttribute('stroke-linecap', 'round');
  tick.setAttribute('stroke-linejoin', 'round');
  svg.append(circle, tick);
  return svg;
}

// How many applicable modes of a card are fully mastered (0..3).
function modesMasteredCount(c) {
  return modesFor(c).filter(m => isMastered(stateForMode(c, m))).length;
}
function modesTotal(c) { return modesFor(c).length; }

// ---- Auto-play setting ----
// When on, the Mandarin clip plays automatically whenever a Chinese card face
// is shown (meaning practice + mixed review), and after answering a tone drill.
let _autoplay = false;
let _currentAudioCard = null; // the card whose Chinese face is currently shown (for autoplay-on-toggle)
async function loadAutoplay() { _autoplay = !!(await DB.getMeta('autoplay')); }
async function setAutoplay(v) { _autoplay = !!v; await DB.setMeta('autoplay', _autoplay); }
function autoplayOn() { return _autoplay; }
function maybeAutoplay(c) { if (_autoplay) playCardAudio(c); }

// Header toggle shown only on practice/drill/mixed screens.
function updateAutoplayBtn(view) {
  const btn = $('#autoplayBtn');
  if (!btn) return;
  const show = (view === 'practice' || view === 'tones' || view === 'mixed' || view === 'learn');
  btn.hidden = !show;
  btn.classList.toggle('on', _autoplay);
  btn.title = _autoplay ? 'Auto-play sound: ON' : 'Auto-play sound: OFF';
  btn.setAttribute('aria-label', btn.title);
}

// ---- Practice (meaning flashcards) ----
// ---- Learn (peek-first, no grading) — BATCHED ----
// A gentle first-exposure pass. Instead of walking the WHOLE deck at once
// (overwhelming for 400+ card decks), it introduces the next batch of
// NOT-YET-MET cards (default 20) in deck order: shows everything (hanzi/pinyin
// front, meaning, audio, example/notes) so a memory trace forms before any
// recall testing. No SRS grading here. On finishing the batch, each card is
// "introduced" — stamped met + made due now — so it enters your Practice /
// Review rotation. The rest of the deck waits until you tap for the next batch.
async function renderLearn(root, params) {
  const deck = await DB.getDeck(params.deckId);
  const all = (await DB.cardsFor(params.deckId)).filter(c => !c.retirement?.retired);
  all.forEach(ensureStates);
  $('#title').textContent = (deck ? deck.title : 'Deck') + ' · learn';
  if (!all.length) { root.append(doneScreen('Empty deck', {})); return; }

  const ms = metStats(all);
  // Nothing left to meet: celebrate and route to practice.
  if (!ms.unseen) {
    const wrap = el('div', { class: 'done-screen' },
      el('div', { class: 'big' }, '🎉'),
      el('h2', {}, 'You’ve met every word in this deck!'),
      el('div', { class: 'hint', style: 'margin:.4rem 0 1rem' }, `All ${ms.total} words are in your review rotation. Keep them fresh with Practice.`),
      el('button', { class: 'btn primary', onclick: () => app.goBackTo('deck', { deckId: params.deckId }) }, 'Back to deck'));
    root.append(wrap); return;
  }

  // This session's batch: next N unseen cards, in deck order.
  const cards = nextUnseen(all, LEARN_BATCH);

  root.append(el('div', { class: 'hint', style: 'text-align:center' },
    `First look — meeting ${cards.length} new word${cards.length > 1 ? 's' : ''}. ` +
    `${ms.met} / ${ms.total} met so far · ${ms.unseen} left. No grading here.`));
  let i = 0;
  const stage = el('div', { class: 'stage' });
  root.append(stage);
  draw();

  async function graduateBatch() {
    // Introduce every card in this batch: met + due now, entering SRS rotation.
    for (const c of cards) { introduce(c); c.updatedAt = now(); await DB.putCard(c); }
    if (window.YukaSync) YukaSync.scheduleBackup();
  }

  async function finish() {
    await graduateBatch();
    const fresh = await DB.cardsFor(params.deckId);
    fresh.forEach(ensureStates);
    const after = metStats(fresh);
    stage.innerHTML = '';
    const wrap = el('div', { class: 'done-screen' },
      el('div', { class: 'big' }, '👋'),
      el('h2', {}, `Met ${cards.length} new word${cards.length > 1 ? 's' : ''}!`),
      el('div', { class: 'hint', style: 'margin:.4rem 0 1rem' },
        `${after.met} / ${after.total} met · ${after.unseen} left. These are now in your review rotation — practice them to lock them in.`));
    if (after.unseen > 0) {
      wrap.append(el('button', { class: 'btn primary', onclick: () => app.replace('learn', { deckId: params.deckId }) },
        `Learn next ${Math.min(LEARN_BATCH, after.unseen)} →`));
    }
    wrap.append(el('button', { class: 'btn', onclick: () => app.go('practice', { mode: 'deck', deckId: params.deckId, dir: 'zh2en' }) }, 'Practice these now'));
    wrap.append(el('button', { class: 'btn', onclick: () => app.goBackTo('deck', { deckId: params.deckId }) }, 'Back to deck'));
    stage.replaceWith(wrap);
  }

  function draw() {
    if (i >= cards.length) { finish(); return; }
    const c = cards[i];
    stage.innerHTML = '';
    stage.append(el('div', { class: 'progress-row' },
      el('span', {}, `${i + 1} / ${cards.length}`),
      el('span', {}, 'peek-first')));
    const card = el('div', { class: 'card' });
    card.append(el('div', { class: 'front' }, frontText(c)));
    card.append(audioBtn(c));
    card.append(el('div', { class: 'divider' }));
    card.append(el('div', { class: 'meaning' }, c.meaning));
    appendExample(card, c);
    appendNotes(card, c);
    stage.append(card);
    _currentAudioCard = c;
    maybeAutoplay(c);
    const nav = el('div', { class: 'grade grade2' });
    const prev = gradeBtnPlain('again', '← Back', () => { if (i > 0) { i--; draw(); } });
    if (i === 0) prev.disabled = true;
    nav.append(prev);
    nav.append(gradeBtnPlain('easy', i + 1 >= cards.length ? 'Finish batch' : 'Next →', () => { i++; draw(); }));
    stage.append(nav);
  }
  function gradeBtnPlain(cls, label, fn) {
    return el('button', { class: cls, onclick: fn }, el('span', {}, label));
  }
}

async function renderPractice(root, params) {
  const dir = params.dir === 'en2zh' ? 'en2zh' : 'zh2en';
  const dirLabel = dir === 'en2zh' ? `English → ${GERMAN_EDITION ? 'German' : 'pinyin'}` : `${STUDY_LANGUAGE} → English`;
  $('#title').textContent = (params.mode === 'all' ? 'Review All' : 'Practice') + ' · ' + dirLabel;
  const { queue, aheadUsed } = params.movie ? { queue: [...params.queue] } : await buildQueue(params);
  if (!queue.length) { root.append(doneScreen('Nothing to practice', {})); return; }
  // If nothing was due and we're in "get ahead" mode, tell the user up front so
  // they know these cards weren't actually due yet.
  if (aheadUsed) {
    root.append(el('div', { class: 'hint', style: 'text-align:center;color:var(--accent)' },
      `Nothing due right now — practicing ${queue.length} card${queue.length > 1 ? 's' : ''} to get ahead.`));
  }
  let i = 0, revealed = false, correct = 0, again = 0, saving = false;
  let sessionSize = queue.length;

  const stage = el('div', { class: 'stage' });
  root.append(stage);
  draw();

  function draw() {
    if (i >= queue.length) { setPracticeCardMenu(null); stage.replaceWith(doneScreen('Session complete!', { Reviewed: params.movie ? sessionSize : queue.length, Good: correct, Again: again })); return; }
    const c = queue[i];
    setPracticeCardMenu(c, () => {
      sessionSize -= removeQueuedCard(queue, i, c.id);
      draw();
    });
    revealed = false;
    stage.innerHTML = '';
    stage.append(el('div', { class: 'progress-row' },
      el('span', {}, `${i + 1} / ${queue.length}`),
      el('span', {}, `${dirLabel} · next ${fmtDue(stateForMode(c, dir).due)}`)));
    const card = el('div', { class: 'card', onclick: reveal });
    if (dir === 'en2zh') {
      appendEn2zhPrompt(card, c);
      _currentAudioCard = null; // Chinese not shown yet on this face
    } else {
      // Face-down 中→EN prompt: NO emoji — it would give away the English answer.
      card.append(el('div', { class: 'front' }, params.studyWords?.get(c.id)?.pinyin || c.front));
      // Audio is safe here — hearing the Mandarin is the point of the prompt.
      if (!params.movie) {
        card.append(audioBtn(c));
        _currentAudioCard = c;
        maybeAutoplay(c);
      }
    }
    appendPracticePrompt(stage, card, reveal);
  }
  function reveal() {
    if (revealed) return; revealed = true;
    const c = queue[i];
    stage.innerHTML = '';
    stage.append(el('div', { class: 'progress-row' }, el('span', {}, `${i + 1} / ${queue.length}`), el('span', {}, dirLabel)));
    const card = el('div', { class: 'card' });
    if (dir === 'en2zh') {
      card.append(el('div', { class: 'meaning', style: 'font-size:1.35rem' }, params.studyWords?.get(c.id)?.meaning || c.meaning));
      card.append(el('div', { class: 'divider' }));
      card.append(el('div', { class: 'front' }, params.studyWords?.get(c.id)?.pinyin || frontText(c)));
      card.append(audioBtn(c));
      // EN→中: Chinese revealed now — auto-play the answer if enabled.
      _currentAudioCard = c;
      maybeAutoplay(c);
    } else {
      card.append(el('div', { class: 'front' }, params.studyWords?.get(c.id)?.pinyin || frontText(c)));
      if (!params.movie) card.append(audioBtn(c));
      card.append(el('div', { class: 'divider' }));
      card.append(el('div', { class: 'meaning' }, params.studyWords?.get(c.id)?.meaning || c.meaning));
      // 中→EN: Chinese already played on the front face; don't replay.
      _currentAudioCard = c;
    }
    appendExample(card, c);
    appendNotes(card, c);
    stage.append(card);
    const grade = el('div', { class: 'grade grade2' });
    grade.append(gradeBtn('again', '✗ Didn’t know', '', 0));
    grade.append(gradeBtn('easy', '✓ Knew it', '', 3));
    stage.append(grade);
  }
  function gradeBtn(cls, label, sub, g) {
    return el('button', { class: cls, onclick: () => grade(g) }, el('span', {}, label), sub ? el('small', {}, sub) : null);
  }
  async function grade(g) {
    if (saving) return;
    saving = true;
    const c = queue[i];
    if (dir === 'en2zh') c.enZhState = schedule(c.enZhState, g);
    else c.zhEnState = schedule(c.zhEnState, g);
    // Passing the harder EN→中 direction also credits the easier 中→EN (if due),
    // so you don't have to redundantly drill the reverse of a word you can produce.
    applyReverseCredit(c, dir, g);
    if (params.movie && c.movieKnowledge?.known === false && isMastered(c.zhEnState)) {
      c.movieKnowledge = { known: null, updatedAt: Math.max(now(), c.movieKnowledge.updatedAt + 1) };
    }
    try {
      await saveGraded(c, dir, g > 0);
    } finally {
      saving = false;
    }
    if (g === 0) {
      again++;
      if (!params.movie) queue.push(c);
    } else correct++;
    i++; draw();
  }
}

// ---- Tone drill ----
async function renderToneDrill(root, params) {
  if (GERMAN_EDITION) {
    const cards = params.deckId ? await DB.cardsFor(params.deckId) : await activeCards();
    const eligible = cards.filter(c => c.article && isMet(c) && !c.retirement?.retired);
    eligible.forEach(ensureStates);
    const due = eligible.filter(c => c.toneState.due <= now());
    const queue = (due.length ? due : eligible.slice(0, 10)).map(c => ({ c, mode: 'tone' }));
    return renderMixedReview(root, { queue, staged: true, retryAtEnd: true, sessionTitle: 'Articles' });
  }
  $('#title').textContent = 'Tone Drills';
  let cards = params.deckId ? await DB.cardsFor(params.deckId) : await activeCards();
  cards.forEach(ensureStates);

  cards = cards.filter(hasThirdMode);
  // Only drill words you've MET — unseen cards wait for a Learn batch.
  cards = cards.filter(c => isMet(c) && !c.retirement?.retired);
  // Consistent with meaning practice: if tone cards are due, drill EXACTLY
  // those. If none are due, do NOT dump the deck — offer a small "get ahead"
  // batch of the least-solid cards, capped low, and flag it for the UI.
  const dueTone = cards.filter(c => stateForMode(c, 'tone').due <= now());
  // If nothing is due, show a "caught up" screen with an opt-in button to
  // practice ahead — don't force a grind. (Unless ?ahead=1 was requested.)
  if (!dueTone.length && !params.ahead) {
    if (!cards.length) { root.append(doneScreen('No tone cards here', {})); return; }
    const wrap = el('div', { class: 'done-screen' },
      el('div', { class: 'big' }, '✅'),
      el('h2', {}, 'All caught up on tones!'),
      el('div', { class: 'hint', style: 'margin:.4rem 0 1rem' }, 'Nothing due right now. New reviews will surface here when they’re due.'),
      el('button', { class: 'btn', onclick: () => app.go('tones', { deckId: params.deckId, ahead: 1 }) }, 'Practice ahead anyway'),
      el('button', { class: 'btn primary', onclick: () => app.back() }, 'Done'));
    root.append(wrap); return;
  }
  let pool;
  if (dueTone.length) {
    pool = dueTone;
  } else {
    cards.sort((a, b) => (a.toneState.reps * a.toneState.ease) - (b.toneState.reps * b.toneState.ease));
    pool = cards.slice(0, 10);
  }
  const queue = shuffle(pool);
  if (!queue.length) { root.append(doneScreen('No tone cards here', {})); return; }
  if (!dueTone.length) {
    root.append(el('div', { class: 'hint', style: 'text-align:center;color:var(--accent)' },
      `Nothing due right now — practicing ${queue.length} tone card${queue.length > 1 ? 's' : ''} to get ahead.`));
  }
  let i = 0, hits = 0, misses = 0;
  const stage = el('div', { class: 'stage' });
  root.append(stage);
  draw();

  function draw() {
    if (i >= queue.length) { setPracticeCardMenu(null); stage.replaceWith(doneScreen('Tone drill complete', { Words: queue.length, Correct: hits, Missed: misses })); return; }
    const c = queue[i];
    setPracticeCardMenu(c, () => {
      removeQueuedCard(queue, i, c.id);
      draw();
    });
    const syls = (c.syllables && c.syllables.length ? c.syllables : (c.pinyin.includes(' ') ? c.pinyin.split(/\s+/) : [c.pinyin]));
    const answers = c.tones.slice();
    // toneless display: strip the diacritics so the answer isn't given away
    const bare = syls.map(stripToneMarks);
    const picks = new Array(syls.length).fill(null); // user's tone choice per syllable
    let activeSyl = 0; // which syllable we're currently assigning
    let locked = false;

    function render() {
      stage.innerHTML = '';
      stage.append(el('div', { class: 'progress-row' }, el('span', {}, `${i + 1} / ${queue.length}`), el('span', {}, c.meaning)));
      const wrap = el('div', { class: 'card', style: 'min-height:26vh' });
      // toneless word
      wrap.append(el('div', { class: 'drill-word' }, bare.join('')));
      // per-syllable slots showing chosen tone (or blank), highlight the active one.
      // Tap any slot to jump back and re-answer it.
      wrap.append(el('div', { class: 'syllable-tones' }, ...bare.map((s, k) => {
        const chosen = picks[k];
        const cls = 'syl' + (k === activeSyl && !locked ? ' target' : '');
        const style = k === activeSyl && !locked ? 'outline:2px solid var(--accent)' : '';
        const label = chosen ? `${s}${'₁₂₃₄₅'[chosen-1]||''}` : s;
        const node = el('span', { class: cls, style }, label);
        if (locked) node.classList.add(picks[k] === answers[k] ? 'ok' : 'bad');
        else { node.style.cursor = 'pointer'; node.onclick = () => { activeSyl = k; render(); }; }
        return node;
      })));
      wrap.append(el('div', { class: 'drill-q' }, locked ? '' : `Tone for syllable ${activeSyl + 1} of ${syls.length}: “${bare[activeSyl]}”`));
      stage.append(wrap);
      if (!locked) {
        const choices = el('div', { class: 'tone-choices' });
        for (let t = 1; t <= 5; t++) {
          choices.append(el('button', { 'data-t': t, onclick: () => choose(t) },
            el('span', {}, t === 5 ? '·' : String(t)), el('span', { class: 'lbl' }, TONE_NAMES[t].split(' ')[1] || 'neutral')));
        }
        stage.append(choices);
      }
    }

    function choose(t) {
      picks[activeSyl] = t;
      // advance to the next UNANSWERED syllable (so returning to fix one earlier
      // pick doesn't force you to re-do the rest). Only finish once all are set.
      const nextUnanswered = picks.findIndex((p) => p == null);
      if (nextUnanswered !== -1) { activeSyl = nextUnanswered; render(); }
      else finish();
    }

    async function finish() {
      locked = true;
      const allCorrect = picks.every((p, k) => p === answers[k]);
      if (allCorrect) hits++; else misses++;
      c.toneState = schedule(c.toneState, allCorrect ? 2 : 0);
      await saveGraded(c, 'tone', allCorrect);
      if (!allCorrect) queue.push(c);
      render();
      // show the correct answer and wait for the user to tap Next so they have
      // time to internalize it (no auto-advance).
      const q = stage.querySelector('.drill-q');
      if (q) q.textContent = allCorrect ? '✓ correct' : 'answer: ' + syls.join(' ');
      // Now that the answer is shown, offer the pronunciation (button always;
      // auto-play if the setting is on) so they hear the correct tones.
      const audioRow = el('div', { style: 'display:flex;justify-content:center;margin:.4rem 0' }, audioBtn(c));
      stage.append(audioRow);
      _currentAudioCard = c;
      maybeAutoplay(c);
      const next = el('div', { class: 'grade grade1' },
        el('button', { class: 'easy', onclick: () => { i++; draw(); } },
          el('span', {}, i + 1 >= queue.length ? 'Finish' : 'Next →')));
      stage.append(next);
    }

    render();
  }
}

// ---- Mixed review: every due (card, mode) across ALL decks, interleaved ----
async function renderMixedReview(root, params) {
  // Deck-scoped when params.deckId is set (per-deck "review due, all modes"),
  // otherwise the global cross-deck Review Everything.
  const scoped = !!params.deckId;
  const deck = scoped ? await DB.getDeck(params.deckId) : null;
  $('#title').textContent = params.sessionTitle || (scoped ? `${deck ? deck.title : 'Deck'} · due (all modes)` : 'Review All · mixed');
  const cards = params.queue ? [] : scoped ? await DB.cardsFor(params.deckId) : await activeCards();
  cards.forEach(ensureStates);
  // Only review words you've MET — unseen cards wait for a Learn batch, so a
  // huge deck's un-introduced words never flood Review All.
  const metCards = cards.filter(c => isMet(c) && !c.retirement?.retired);
  // Build one queue entry per DUE (card, mode) pair. modesFor() returns the
  // modes applicable to a card (tone only when it has tone data).
  // In global Review All we SKIP 中→EN (zh2en): passing EN→中 already credits
  // 中→EN (see applyReverseCredit), so testing the easier reverse direction is
  // redundant. Deck-scoped review keeps all modes. Tone mode always stays.
  const modesForReview = (c) => scoped ? modesFor(c) : modesFor(c).filter(m => m !== 'zh2en');
  let items = [];
  for (const c of metCards) {
    for (const mode of modesForReview(c)) {
      if (stateForMode(c, mode).due <= now()) items.push({ c, mode });
    }
  }
  // Nothing due: fall back to the least-solid unmastered items so the user can
  // keep practicing, still mixed across modes. Cap it so it isn't overwhelming.
  if (!items.length) {
    const pool = [];
    for (const c of metCards) for (const mode of modesForReview(c)) {
      if (!isMastered(stateForMode(c, mode))) pool.push({ c, mode });
    }
    pool.sort((a, b) => (stateForMode(a.c, a.mode).ease) - (stateForMode(b.c, b.mode).ease));
    items = pool.slice(0, 30);
  }
  const gradedQueue = params.queue || shuffle(items);
  const previews = params.staged ? gradedQueue.filter(item => item.mode === 'zh2en' && (item.firstLook ?? !isMet(item.c)))
    .map(item => ({ ...item, mode: 'preview' })) : [];
  const queue = [...previews, ...gradedQueue];
  if (!queue.length) { root.append(doneScreen('Nothing to review', {})); return; }

  let sessionSize = gradedQueue.length;
  const progressLabel = () => params.queue ? `${good} / ${sessionSize} correct` : `${i + 1} / ${queue.length}`;
  let i = 0, good = 0, again = 0;
  const stage = el('div', { class: 'stage' });
  root.append(stage);
  draw();

  function advance(wasGood, requeueItem) {
    if (wasGood) good++;
    else {
      again++;
      if (requeueItem) {
        const nextBlock = params.staged && !params.retryAtEnd ? queue.findIndex((item, index) =>
          index > i && item.mode !== requeueItem.mode) : -1;
        queue.splice(nextBlock < 0 ? queue.length : nextBlock, 0,
          params.retryAtEnd ? { ...requeueItem, retry: true } : requeueItem);
      }
    }
    i++; draw();
  }

  function draw() {
    if (i >= queue.length) { setPracticeCardMenu(null);
      stage.replaceWith(doneScreen('Review complete', { Reviewed: params.staged ? good + again : queue.length, Good: good, Again: again }));
      return;
    }
    const item = queue[i];
    setPracticeCardMenu(item.mode === 'preview' ? null : item.c, () => {
      sessionSize -= removeQueuedCard(queue, i, item.c.id, entry => entry.c);
      draw();
    });
    stage.innerHTML = '';
    if (item.mode === 'preview') drawPreview(item.c);
    else if (item.mode === 'tone' && GERMAN_EDITION) drawArticleItem(item);
    else if (item.mode === 'tone') drawToneItem(item);
    else drawMeaningItem(item);
  }

  function drawPreview(c) {
    const card = el('div', { class: 'card' }, el('div', { class: 'front' }, c.front), audioBtn(c));
    const reveal = el('button', { class: 'btn primary', type: 'button', onclick: () => {
      card.append(el('div', { class: 'divider' }), el('div', { class: 'meaning' }, c.meaning));
      appendExample(card, c);
      reveal.replaceWith(el('button', { class: 'btn primary', type: 'button', onclick: () => { i++; draw(); } }, 'Continue'));
    } }, 'Reveal meaning');
    _currentAudioCard = c;
    maybeAutoplay(c);
    stage.append(el('div', { class: 'progress-row' }, el('span', {}, 'First look'),
      el('span', {}, `${i + 1} / ${previews.length}`)), card, reveal);
  }

  // ---- meaning card (zh2en / en2zh) ----
  function drawMeaningItem(item) {
    const { c, mode } = item;
    const dir = mode; // 'zh2en' | 'en2zh'
    const cloze = dir === 'en2zh' && c.promptPinyin?.includes('____');
    const dirLabel = params.staged ? (cloze ? 'Fill in the blank' : dir === 'en2zh' ? `English → ${GERMAN_EDITION ? 'German' : 'pinyin'}` : `${STUDY_LANGUAGE} → English`)
      : dir === 'en2zh' ? `English → ${GERMAN_EDITION ? 'German' : 'pinyin'}` : `${STUDY_LANGUAGE} → English`;
    let revealed = false, saving = false;
    render();
    function render() {
      stage.innerHTML = '';
      stage.append(el('div', { class: 'progress-row' },
        el('span', {}, progressLabel()),
        el('span', {}, `${dirLabel} · next ${fmtDue(stateForMode(c, dir).due)}`)));
      const card = el('div', { class: 'card', onclick: reveal });
      if (!revealed) {
        if (dir === 'en2zh') {
          if (params.staged && !cloze) card.append(el('div', { class: 'meaning' }, c.meaning));
          else appendEn2zhPrompt(card, c);
          _currentAudioCard = null;
        }
        else {
          card.append(el('div', { class: 'front' }, c.front)); // face-down 中→EN: no emoji (would spoil answer)
          card.append(audioBtn(c)); _currentAudioCard = c; maybeAutoplay(c);
        }
        appendPracticePrompt(stage, card, reveal);
      } else {
        if (dir === 'en2zh') {
          card.append(el('div', { class: 'meaning', style: 'font-size:1.35rem' }, c.meaning));
          card.append(el('div', { class: 'divider' }));
          card.append(el('div', { class: 'front' }, frontText(c)));
          card.append(audioBtn(c));
          _currentAudioCard = c; maybeAutoplay(c); // Chinese revealed now
        } else {
          card.append(el('div', { class: 'front' }, frontText(c)));
          card.append(audioBtn(c));
          card.append(el('div', { class: 'divider' }));
          card.append(el('div', { class: 'meaning' }, c.meaning));
          _currentAudioCard = c; // already played on front; don't replay
        }
        appendExample(card, c);
        appendNotes(card, c);
        stage.append(card);
        const grade = el('div', { class: 'grade grade2' });
        grade.append(el('button', { class: 'again', onclick: () => grade0(0) }, el('span', {}, '✗ Didn’t know')));
        grade.append(el('button', { class: 'easy', onclick: () => grade0(3) }, el('span', {}, '✓ Knew it')));
        stage.append(grade);
      }
    }
    function reveal() { if (!revealed) { revealed = true; render(); } }
    async function grade0(g) {
      if (saving) return;
      saving = true;
      if (params.queue && !isMet(c)) introduce(c);
      if (dir === 'en2zh') c.enZhState = schedule(c.enZhState, g);
      else c.zhEnState = schedule(c.zhEnState, g);
      // Passing EN→中 also credits 中→EN for the same card. Beyond scheduling,
      // drop any still-pending 中→EN item for this card from the rest of the
      // queue so you don't get asked the easier reverse right after nailing it.
      if (applyReverseCredit(c, dir, g)) {
        for (let k = i + 1; k < queue.length; k++) {
          const it = queue[k];
          if (it && it.c && it.c.id === c.id && it.mode === 'zh2en' && !(params.retryAtEnd && it.retry)) { queue.splice(k, 1); k--; }
        }
      }
      await saveGraded(c, dir, g > 0);
      advance(g > 0, g === 0 ? item : null);
    }
  }

  function drawArticleItem(item) {
    const { c } = item;
    const noun = c.front.replace(/^(der|die|das)\s+/i, '');
    const prompt = el('div', { class: 'card' },
      el('p', { class: 'hint' }, 'Choose the article'),
      el('div', { class: 'front', lang: 'de' }, noun),
      el('div', { class: 'meaning' }, c.meaning));
    const choices = el('div', { class: 'grade grade3' });
    stage.append(el('div', { class: 'progress-row' }, progressLabel(), 'Articles'), prompt, choices);
    for (const article of ['der', 'die', 'das']) {
      choices.append(el('button', { class: 'btn', type: 'button', lang: 'de', onclick: async () => {
        for (const choice of choices.children) choice.disabled = true;
        const correct = article === c.article;
        c.toneState = schedule(c.toneState, correct ? 2 : 0);
        await saveGraded(c, 'tone', correct);
        const feedback = el('p', { class: correct ? 'article-correct' : 'article-missed', role: 'status' },
          correct ? '✓ Correct' : 'Correct article', el('strong', { lang: 'de' }, c.front));
        prompt.append(feedback, audioBtn(c));
        choices.replaceWith(el('button', { class: 'btn primary', type: 'button',
          onclick: () => advance(correct, correct ? null : item) }, 'Continue'));
      } }, article));
    }
  }

  // ---- tone item (reuses the tone-drill interaction) ----
  function drawToneItem(item) {
    const { c } = item;
    const syls = (c.syllables && c.syllables.length ? c.syllables : (c.pinyin.includes(' ') ? c.pinyin.split(/\s+/) : [c.pinyin]));
    const answers = c.tones.slice();
    const bare = syls.map(stripToneMarks);
    const picks = new Array(syls.length).fill(null);
    let activeSyl = 0, locked = false;
    render();
    function render() {
      stage.innerHTML = '';
      stage.append(el('div', { class: 'progress-row' }, el('span', {}, progressLabel()), el('span', {}, `Tones · ${c.meaning}`)));
      const wrap = el('div', { class: 'card', style: 'min-height:26vh' });
      wrap.append(el('div', { class: 'drill-word' }, bare.join('')));
      wrap.append(el('div', { class: 'syllable-tones' }, ...bare.map((s, k) => {
        const chosen = picks[k];
        const cls = 'syl' + (k === activeSyl && !locked ? ' target' : '');
        const style = k === activeSyl && !locked ? 'outline:2px solid var(--accent)' : '';
        const label = chosen ? `${s}${'₁₂₃₄₅'[chosen-1]||''}` : s;
        const node = el('span', { class: cls, style }, label);
        if (locked) node.classList.add(picks[k] === answers[k] ? 'ok' : 'bad');
        else { node.style.cursor = 'pointer'; node.onclick = () => { activeSyl = k; render(); }; }
        return node;
      })));
      wrap.append(el('div', { class: 'drill-q' }, locked ? '' : `Tone for syllable ${activeSyl + 1} of ${syls.length}: “${bare[activeSyl]}”`));
      stage.append(wrap);
      if (!locked) {
        const choices = el('div', { class: 'tone-choices' });
        for (let t = 1; t <= 5; t++) {
          choices.append(el('button', { 'data-t': t, onclick: () => choose(t) },
            el('span', {}, t === 5 ? '·' : String(t)), el('span', { class: 'lbl' }, TONE_NAMES[t].split(' ')[1] || 'neutral')));
        }
        stage.append(choices);
      }
    }
    function choose(t) {
      picks[activeSyl] = t;
      const nextUnanswered = picks.findIndex((p) => p == null);
      if (nextUnanswered !== -1) { activeSyl = nextUnanswered; render(); }
      else finish();
    }
    async function finish() {
      locked = true;
      const allCorrect = picks.every((p, k) => p === answers[k]);
      c.toneState = schedule(c.toneState, allCorrect ? 2 : 0);
      await saveGraded(c, 'tone', allCorrect);
      render();
      const q = stage.querySelector('.drill-q');
      if (q) q.textContent = allCorrect ? '✓ correct' : 'answer: ' + syls.join(' ');
      const audioRow = el('div', { style: 'display:flex;justify-content:center;margin:.4rem 0' }, audioBtn(c));
      stage.append(audioRow);
      _currentAudioCard = c;
      maybeAutoplay(c);
      const next = el('div', { class: 'grade grade1' },
        el('button', { class: 'easy', onclick: () => advance(allCorrect, allCorrect ? null : item) },
          el('span', {}, allCorrect && i + 1 >= queue.length ? 'Finish' : 'Next →')));
      stage.append(next);
    }
  }
}

function doneScreen(title, stats) {
  const wrap = el('div', { class: 'done-screen' }, el('h2', {}, title));
  const keys = Object.keys(stats);
  if (keys.length) {
    const grid = el('div', { class: 'stat-grid' });
    for (const k of keys) grid.append(el('div', { class: 'stat-box' }, el('div', { class: 'n' }, String(stats[k])), el('div', { class: 'l' }, k)));
    wrap.append(grid);
  }
  wrap.append(el('button', { class: 'btn primary', onclick: () => app.back() }, 'Done'));
  return wrap;
}

// ---------- upload handling ----------
$('#addDeckBtn').addEventListener('click', () => app.go('chapter-import'));
$('#settingsBtn').addEventListener('click', () => app.go('settings', {}));
$('#autoplayBtn').addEventListener('click', async () => {
  await setAutoplay(!autoplayOn());
  updateAutoplayBtn(app.cur().view);
  toast(autoplayOn() ? 'Auto-play on' : 'Auto-play off');
  // If turning on mid-card, play the current Chinese face immediately.
  if (autoplayOn() && _currentAudioCard) playCardAudio(_currentAudioCard);
});
$('#autoplayBtn').innerHTML = '';
$('#autoplayBtn').append(speakerSvg());
$('#fileInput').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (GERMAN_EDITION) {
    if (files[0]) {
      const target = document.getElementById('german-vocab-input');
      if (target) {
        target.value = await files[0].text();
        target.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    return;
  }
  let imported = false;
  for (const f of files) {
    try {
      const text = await f.text();
      if (f.name.endsWith('.json')) {
        const data = JSON.parse(text);
        const decks = Array.isArray(data) ? data : data.decks ? data.decks : [data];
        for (const d of decks) { await importDeck(d, true); imported = true; }
      } else {
        const deck = parseTextUpload(text, f.name);
        if (!deck.cards.length) { toast(`No cards found in ${f.name}`); continue; }
        await importDeck(deck, true);
        imported = true;
      }
    } catch (err) { toast(`Failed: ${f.name}`); console.error(err); }
  }
  if (app.cur().view === 'chapter-import' && imported) await app.back();
  else if (['home', 'deck', 'decks'].includes(app.cur().view)) await render();
});

$('#backBtn').addEventListener('click', () => app.back());

// One-time (idempotent) card-id remap: the Oct 19-25 words were mistakenly added
// to deck wk_2026_42 (Oct 12-18) and later split into their own deck wk_2026_43.
// Splitting changes each card id (id = sha1(deckId|front)), which would orphan
// the locally-stored SR progress. This rewrites the 42 affected cards in place
// (new id + new deckId) BEFORE ensureSeeded re-imports and BEFORE sweepOrphans
// runs, so review history is preserved on-device.
async function remapOct19Split() {
  if (await DB.getMeta('remapOct19Split')) return;
  const MAP = {'c_b431c35e70ec':'c_98ae1a27cf91','c_5e06f749df98':'c_33466d256bc6','c_e1fe7bac691c':'c_6ee873017ecd','c_3887722b8350':'c_6be47f908166','c_cd894538c83c':'c_5032cf9aa9bf','c_114d3028a057':'c_0d11896ae966','c_16cb9f838018':'c_9233e2df04b7','c_311eb59508c7':'c_2d94d9241de9','c_72b465276c07':'c_d4ef976cef70','c_0f89b487bd73':'c_4f061a05e6b4','c_14851c16f515':'c_98841f0f22d5','c_1ac7eca78481':'c_c81b6d1ec97e','c_130b9cdc0ae5':'c_ed950594c727','c_6f9f85f6390d':'c_e8d09f9c118f','c_aaf26cb8c066':'c_55e36544b762','c_75a7a811ceae':'c_4d2143a0d81d','c_aeb07d0ecf91':'c_e571d68d0fb0','c_2f9fb955ccdf':'c_195d12939275','c_d4b8e49d5b9a':'c_d9f600f0e5bb','c_97f23832a7a2':'c_0c3df5725208','c_824d706e29f8':'c_d801d94f05ee','c_e56bc6a39a4a':'c_fd9c320560e7','c_dc705a017fc3':'c_c26fdc4231d5','c_badd6c579386':'c_ca8d72f86f97','c_8b0fc2f2fdfa':'c_3933a252c9e9','c_bad2e3e20ced':'c_336f7740fe98','c_2d72145833b1':'c_7d3825aadd02','c_76f8711f2f2f':'c_0f1cce87941f','c_3dde3b14b0fb':'c_77c1c6bc949f','c_4f7536126a82':'c_413da9067a0c','c_005bc6b89bbe':'c_520754733f57','c_d1db3979bc8e':'c_a5bbdb480fbd','c_dcb322c451de':'c_fbc17b2266a3','c_e66adb6b5842':'c_cca008375a6c','c_dab5338f6eaf':'c_a6f8c1bc9ae1','c_f1273d890c04':'c_728fbdee81a3','c_734214f6cf5e':'c_b66c89d8a77a','c_0c9187a2804b':'c_c8bc0645e1b6','c_d764eb4501f5':'c_0eb6de187a41','c_da966f66e64b':'c_0a126fdb735f','c_05f1dcaffa4b':'c_5276d6fe3a0c','c_e7b541a35fd2':'c_bac62797ede4'};
  try {
    const all = await DB.allCards();
    const byId = new Map(all.map(c => [c.id, c]));
    const toPut = [];
    const toDelete = [];
    for (const [oldId, newId] of Object.entries(MAP)) {
      const c = byId.get(oldId);
      if (!c) continue;            // never practiced on this device -> nothing to carry
      if (byId.has(newId)) continue; // already remapped / seed already created it
      const moved = { ...c, id: newId, deckId: 'wk_2026_43' };
      toPut.push(moved);
      toDelete.push(oldId);
    }
    if (toPut.length) { await DB.putCards(toPut); await DB.deleteCards(toDelete); console.log('remapped', toPut.length, 'cards to wk_2026_43'); }
  } catch (e) { console.error('remapOct19Split failed', e); return; } // don't set flag -> retry next load
  await DB.setMeta('remapOct19Split', true);
}

// ---------- boot ----------
(async function boot() {
  try { if (!GERMAN_EDITION) await remapOct19Split(); } catch (e) { console.error(e); }
  try { await ensureSeeded(); } catch (e) { console.error(e); }
  try { await migrateCards(); } catch (e) { console.error(e); }
  try { await sweepOrphans(); } catch (e) { console.error('orphan sweep failed', e); }
  try { if (!GERMAN_EDITION) await seedMovieCards(); } catch (e) { console.error('movie vocabulary setup failed', e); }
  try { await loadAutoplay(); } catch (e) { console.error(e); }
  // Pull latest progress from GitHub (if this device has a token) before render,
  // so a fresh install / new device restores prior progress automatically.
  try {
    if (window.YukaSync && await YukaSync.hasToken()) await YukaSync.restoreNow();
  } catch (e) { console.error('restore on boot failed', e); }
  app.stack = [{ view: 'home' }];
  await render();
  if ('serviceWorker' in navigator) {
    try {
      const wasControlled = !!navigator.serviceWorker.controller;
      const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      let refreshed = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!wasControlled || refreshed) return;
        refreshed = true;
        location.reload();
      });
      // Activate an already-waiting SW immediately.
      if (reg.waiting) reg.waiting.postMessage('skipWaiting');
      // And any SW that finishes installing after this load.
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener('statechange', () => {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) {
            sw.postMessage('skipWaiting');
          }
        });
      });
      const checkForUpdate = () => { reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate();
      });
      checkForUpdate();
    } catch (e) { /* ok offline */ }
  }
})();
