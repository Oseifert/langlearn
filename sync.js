/* sync.js — GitHub-backed progress backup/restore for 语卡.
 *
 * Progress (per-card SR states) is synced to progress.json in the langlearn
 * repo via the GitHub Contents API. The token is entered ONCE per device and
 * stored in this device's IndexedDB `meta` store — it is NEVER committed to the
 * repo, so GitHub secret-scanning never sees or revokes it.
 *
 * Depends on globals from app.js: DB (IndexedDB helper), YukaCore (optional).
 * Exposes window.YukaSync.
 */
(function () {
  'use strict';

  // --- repo config (public, non-secret) ---
  const OWNER = 'Oseifert';
  const REPO = 'langlearn';
  const BRANCH = 'main';
  const PATH = 'progress.json';
  const PRIVATE_REPO = 'langlearn-progress';
  const repoUrl = repo => `https://api.github.com/repos/${OWNER}/${repo}`;
  const contentsUrl = repo => `${repoUrl(repo)}/contents/${PATH}`;
  const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${PATH}`;

  const META_TOKEN = 'gh_token';
  const META_LASTBACKUP = 'sync_last_backup';
  const META_LASTSHA = 'sync_last_sha';

  const enc = (s) => btoa(unescape(encodeURIComponent(s)));
  const dec = (b64) => decodeURIComponent(escape(atob(b64)));

  let backupTimer = null;
  const listeners = new Set();
  function emit(status) { listeners.forEach((fn) => { try { fn(status); } catch (_) {} }); }

  async function getToken() { return (await DB.getMeta(META_TOKEN)) || ''; }
  async function syncMode() { return (await DB.getMeta('syncMode')) || 'legacy'; }
  async function setToken(t, mode = 'legacy') {
    await DB.setMeta(META_TOKEN, (t || '').trim());
    await DB.setMeta('syncMode', mode);
  }
  async function hasToken() { return !!(await getToken()); }

  async function lastBackup() { return await DB.getMeta(META_LASTBACKUP); }

  // Collect all card progress into a compact, portable payload.
  async function collectProgress(includeDaily = false) {
    const cards = await DB.allCards();
    const out = {};
    for (const c of cards) {
      if (c.deckId === MOVIE_DECK_ID && !c.updatedAt && !c.movieKnowledge && !c.retirement) continue;
      out[c.id] = {
        zhEnState: c.zhEnState,
        enZhState: c.enZhState,
        toneState: c.toneState,
        introduced: c.introduced || 0,
        updatedAt: c.updatedAt || 0,
        ...(c.movieKnowledge && { movieKnowledge: c.movieKnowledge }),
        ...(c.retirement && { retirement: c.retirement }),
      };
    }
    return {
      schema: 'yuka.progress.v1',
      device: (navigator.userAgent || '').slice(0, 60),
      savedAt: Date.now(),
      cards: out,
      ...(includeDaily && { daily: await DB.dailyBackup() }),
    };
  }

  // Merge a remote payload into local cards. Newest-per-card-per-mode wins,
  // compared by that card's updatedAt. A missing/older remote never clobbers
  // newer local progress, and vice versa.
  async function mergeIntoLocal(remote, includeDaily = false) {
    if (!remote || !remote.cards) return { merged: 0 };
    const cards = await DB.allCards();
    const byId = new Map(cards.map((c) => [c.id, c]));
    const toWrite = [];
    for (const [id, r] of Object.entries(remote.cards)) {
      const local = byId.get(id);
      if (!local) continue; // card not present locally (deck not imported) — skip
      const rt = r.updatedAt || 0;
      const lt = local.updatedAt || 0;
      if (rt > lt) {
        if (r.zhEnState) local.zhEnState = r.zhEnState;
        if (r.enZhState) local.enZhState = r.enZhState;
        if (r.toneState) local.toneState = r.toneState;
        local.updatedAt = rt;
        toWrite.push(local);
      }
      if (local.deckId === MOVIE_DECK_ID && r.movieKnowledge?.updatedAt > (local.movieKnowledge?.updatedAt || 0)) {
        local.movieKnowledge = r.movieKnowledge;
        if (!toWrite.includes(local)) toWrite.push(local);
      }
      if (r.retirement?.updatedAt > (local.retirement?.updatedAt || 0) && typeof r.retirement.retired === 'boolean') {
        local.retirement = r.retirement;
        if (!toWrite.includes(local)) toWrite.push(local);
      }
      // "met" is sticky: once a card was introduced on ANY device it should never
      // revert to "new". Restore it independent of the updatedAt race so a stale
      // merge direction can't un-meet a card. (Only ever sets, never clears.)
      if (r.introduced && !local.introduced) {
        local.introduced = r.introduced;
        if (!toWrite.includes(local)) toWrite.push(local);
      }
    }
    if (toWrite.length) await DB.putCards(toWrite);
    if (includeDaily) await DB.mergeDailyBackup(remote.daily);
    return { merged: toWrite.length };
  }

  async function ghGet(token, repo) {
    const res = await fetch(`${contentsUrl(repo)}?ref=${BRANCH}&_=${Date.now()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (res.status === 404) return { exists: false, sha: null, json: null };
    if (!res.ok) throw new Error(`GitHub GET ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const json = JSON.parse(dec(data.content.replace(/\n/g, '')));
    return { exists: true, sha: data.sha, json };
  }

  async function ghPut(token, repo, contentObj, sha) {
    const body = {
      message: `progress sync ${new Date().toISOString()}`,
      content: enc(JSON.stringify(contentObj, null, 0)),
      branch: BRANCH,
    };
    if (sha) body.sha = sha;
    const res = await fetch(contentsUrl(repo), {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GitHub PUT ${res.status}: ${await res.text()}`);
    const data = await res.json();
    return data.content && data.content.sha;
  }

  async function privateTarget(token) {
    const response = await fetch(repoUrl(PRIVATE_REPO), {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) return false;
    const repo = await response.json();
    return repo.private === true && repo.default_branch === BRANCH;
  }

  async function selectTarget(token) {
    if (await syncMode() !== 'private') return REPO;
    if (!await privateTarget(token)) throw new Error('Private sync repository unavailable');
    return PRIVATE_REPO;
  }

  async function importLegacyBackup() {
    if (await DB.getMeta('privateLegacyImported')) return;
    const response = await fetch(RAW, { cache: 'no-store' });
    if (!response.ok && response.status !== 404) throw new Error('Could not read existing backup');
    if (response.ok) {
      const { cards } = await response.json();
      await mergeIntoLocal({ cards });
    }
    await DB.setMeta('privateLegacyImported', true);
  }

  // Full backup: merge remote first (so we don't lose other-device progress),
  // then push the merged result. Retries once on SHA conflict (409/422).
  async function backupNow() {
    const token = await getToken();
    if (!token) { emit({ state: 'no-token' }); return { ok: false, reason: 'no-token' }; }
    emit({ state: 'backing-up' });
    try {
      const repo = await selectTarget(token);
      const includeDaily = repo === PRIVATE_REPO;
      if (includeDaily) await importLegacyBackup();
      let remote = await ghGet(token, repo);
      if (remote.json) await mergeIntoLocal(remote.json, includeDaily);
      const payload = await collectProgress(includeDaily);
      payload.cards = { ...remote.json?.cards, ...payload.cards };
      let newSha;
      try {
        newSha = await ghPut(token, repo, payload, remote.sha);
      } catch (e) {
        if (/\b(409|422)\b/.test(String(e))) {
          remote = await ghGet(token, repo);
          if (remote.json) await mergeIntoLocal(remote.json, includeDaily);
          const payload2 = await collectProgress(includeDaily);
          payload2.cards = { ...remote.json?.cards, ...payload2.cards };
          newSha = await ghPut(token, repo, payload2, remote.sha);
        } else throw e;
      }
      const ts = Date.now();
      await DB.setMeta(META_LASTBACKUP, ts);
      if (newSha) await DB.setMeta(META_LASTSHA, newSha);
      emit({ state: 'ok', lastBackup: ts });
      return { ok: true, at: ts };
    } catch (e) {
      emit({ state: 'error', error: String(e) });
      return { ok: false, reason: String(e) };
    }
  }

  // Restore: pull remote and merge into local (newest-per-card wins).
  async function restoreNow() {
    const token = await getToken();
    if (!token) { emit({ state: 'no-token' }); return { ok: false, reason: 'no-token' }; }
    emit({ state: 'restoring' });
    try {
      const repo = await selectTarget(token);
      if (repo === PRIVATE_REPO) await importLegacyBackup();
      const remote = await ghGet(token, repo);
      if (!remote.exists || !remote.json) { emit({ state: 'ok' }); return { ok: true, merged: 0, empty: true }; }
      const r = await mergeIntoLocal(remote.json, repo === PRIVATE_REPO);
      emit({ state: 'ok' });
      return { ok: true, merged: r.merged };
    } catch (e) {
      emit({ state: 'error', error: String(e) });
      return { ok: false, reason: String(e) };
    }
  }

  // Debounced auto-backup — call after each graded card.
  function scheduleBackup(delayMs = 4000) {
    if (backupTimer) clearTimeout(backupTimer);
    backupTimer = setTimeout(() => { backupTimer = null; backupNow(); }, delayMs);
  }

  // Validate a token against the repo (used by settings UI).
  async function testToken(token) {
    try {
      if (await privateTarget(token)) return 'private';
      if (await syncMode() === 'private') return false;
      const res = await fetch(repoUrl(REPO), {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
      });
      return res.ok ? 'legacy' : false;
    } catch (_) { return false; }
  }

  window.YukaSync = {
    getToken, setToken, hasToken, lastBackup, syncMode,
    backupNow, restoreNow, scheduleBackup, testToken,
    onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    _collectProgress: collectProgress, _mergeIntoLocal: mergeIntoLocal,
    REPO_URL: `https://github.com/${OWNER}/${REPO}`,
  };
})();
