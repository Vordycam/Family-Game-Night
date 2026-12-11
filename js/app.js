/* Family Game Night — app core.
   Plain JS, no build step. Games register themselves with FGN.register(id, { title, render, destroy }). */
(function () {
  'use strict';
  const FGN = (window.FGN = {});
  const routes = {};
  let current = null;
  let currentId = null;

  /* ---------- Small DOM helper ---------- */
  FGN.el = function (tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k === 'dataset') Object.assign(node.dataset, v);
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return node;
  };
  const el = FGN.el;

  /* ---------- Storage ---------- */
  FGN.store = {
    get(key, fallback) {
      try { const v = localStorage.getItem('fgn:' + key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem('fgn:' + key, JSON.stringify(value)); } catch (e) { /* private mode: ignore */ } },
    remove(key) { try { localStorage.removeItem('fgn:' + key); } catch (e) { /* ignore */ } }
  };

  /* ---------- Settings ---------- */
  const defaults = { sound: true, snow: true, theme: 'auto' };
  FGN.settings = Object.assign({}, defaults, FGN.store.get('settings', {}));
  FGN.saveSettings = function () {
    FGN.store.set('settings', FGN.settings);
    applyTheme();
    snow.update();
  };
  function applyTheme() {
    const t = FGN.settings.theme;
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }

  /* ---------- Random helpers ---------- */
  FGN.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  FGN.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  FGN.sample = (arr, n) => FGN.shuffle(arr).slice(0, n);

  /* ---------- Teams (shared by scoreboard, trivia, charades, draw) ---------- */
  const TEAM_COLORS = ['#cf4540', '#2e6cb4', '#1e6f4b', '#e9b949', '#7a4fb3', '#e2792b', '#13a3a3', '#d6499a'];
  FGN.teamColors = TEAM_COLORS;
  FGN.teams = {
    get() { return FGN.store.get('teams', []); },
    set(list) { FGN.store.set('teams', list); },
    add(name) {
      const list = this.get();
      list.push({ name: name || 'Team ' + (list.length + 1), score: 0, color: TEAM_COLORS[list.length % TEAM_COLORS.length] });
      this.set(list); return list;
    },
    award(index, points) {
      const list = this.get();
      if (list[index]) { list[index].score = Math.max(0, (list[index].score || 0) + points); this.set(list); }
      return list;
    },
    resetScores() { const list = this.get().map((t) => Object.assign({}, t, { score: 0 })); this.set(list); return list; }
  };

  /* "Give N points to…" modal. Resolves with team index or null. */
  FGN.awardPoints = function (points, label) {
    return new Promise((resolve) => {
      const teams = FGN.teams.get();
      const body = el('div');
      if (!teams.length) {
        body.append(
          el('p', { text: 'No teams yet. Make teams first and the scores will show on the scoreboard.' }),
          el('div', { class: 'btn-row stack' },
            el('button', { class: 'btn primary', text: 'Make teams', onClick: () => { dlg.close(); resolve(null); FGN.go('teams'); } }),
            el('button', { class: 'btn ghost', text: 'Skip', onClick: () => { dlg.close(); resolve(null); } })
          )
        );
      } else {
        body.append(el('div', { class: 'btn-row stack' },
          teams.map((t, i) => el('button', {
            class: 'btn', style: { background: t.color, color: '#fff' }, text: t.name,
            onClick: () => { FGN.teams.award(i, points); FGN.toast(`+${points} for ${t.name}`); dlg.close(); resolve(i); }
          })),
          el('button', { class: 'btn ghost', text: 'Skip', onClick: () => { dlg.close(); resolve(null); } })
        ));
      }
      const dlg = FGN.modal({ title: label || `Give ${points} point${points === 1 ? '' : 's'} to…`, body });
      dlg.addEventListener('close', () => resolve(null));
    });
  };

  /* ---------- Modal & toast ---------- */
  FGN.modal = function ({ title, body, actions }) {
    const dlg = el('dialog', { class: 'modal' });
    const inner = el('div', { class: 'inner' }, title ? el('h2', { text: title }) : null, body);
    if (actions) inner.append(el('div', { class: 'btn-row' }, actions.map((a) => el('button', {
      class: 'btn ' + (a.kind || ''), text: a.label, onClick: () => { dlg.close(); if (a.onClick) a.onClick(); }
    }))));
    dlg.append(inner);
    dlg.addEventListener('close', () => dlg.remove());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    document.body.append(dlg);
    dlg.showModal();
    return dlg;
  };
  FGN.confirm = (title, text) => new Promise((resolve) => {
    const dlg = FGN.modal({ title, body: el('p', { text }), actions: [
      { label: 'Cancel', kind: 'ghost', onClick: () => resolve(false) },
      { label: 'Yes', kind: 'danger', onClick: () => resolve(true) }
    ] });
    dlg.addEventListener('close', () => resolve(false));
  });
  let toastTimer = null;
  FGN.toast = function (msg, action) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = action
      ? el('button', { class: 'toast action', type: 'button', text: msg, onClick: () => { t.remove(); action(); } })
      : el('div', { class: 'toast', role: 'status', text: msg });
    document.body.append(t);
    clearTimeout(toastTimer);
    if (!action) toastTimer = setTimeout(() => t.remove(), 2200);
  };

  /* ---------- Sound (synthesized, no files needed) ---------- */
  let audioCtx = null;
  function ctx() {
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }
  function tone(freq, dur, type, when, gain) {
    const ac = ctx(); if (!ac) return;
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    const t0 = ac.currentTime + (when || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.25, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  FGN.sound = {
    unlock() { ctx(); },
    play(name) {
      if (!FGN.settings.sound) return;
      switch (name) {
        case 'click': tone(600, 0.06, 'square', 0, 0.08); break;
        case 'tick': tone(900, 0.05, 'square', 0, 0.1); break;
        case 'correct': tone(660, 0.12, 'sine'); tone(880, 0.18, 'sine', 0.1); break;
        case 'pass': tone(300, 0.18, 'triangle'); break;
        case 'wrong': tone(220, 0.25, 'sawtooth', 0, 0.15); break;
        case 'buzzer': tone(180, 0.5, 'sawtooth', 0, 0.3); tone(170, 0.5, 'square', 0.05, 0.2); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'sine', i * 0.12)); break;
        case 'spin': tone(400 + Math.random() * 200, 0.04, 'square', 0, 0.06); break;
        case 'countdown': tone(500, 0.15, 'sine'); break;
        case 'go': tone(800, 0.3, 'sine'); break;
      }
    }
  };
  document.addEventListener('pointerdown', () => FGN.sound.unlock(), { once: true });

  /* ---------- Countdown helper ---------- */
  FGN.countdown = function (seconds, { onTick, onDone }) {
    let left = seconds; let id = null; let paused = false;
    onTick && onTick(left);
    function step() {
      if (paused) return;
      left -= 1;
      onTick && onTick(left);
      if (left <= 0) { stop(); onDone && onDone(); }
    }
    id = setInterval(step, 1000);
    function stop() { clearInterval(id); id = null; }
    return {
      stop,
      pause() { paused = true; },
      resume() { paused = false; },
      get left() { return left; },
      add(n) { left += n; onTick && onTick(left); }
    };
  };
  FGN.fmtTime = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60); const r = s % 60; return m ? `${m}:${String(r).padStart(2, '0')}` : String(r); };

  /* ---------- Keep the screen awake during a round ---------- */
  let lock = null;
  FGN.keepAwake = async function (on) {
    try {
      if (on && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
      else if (!on && lock) { await lock.release(); lock = null; }
    } catch (e) { /* not supported or denied */ }
  };

  /* ---------- Confetti ---------- */
  const confetti = (() => {
    const canvas = document.getElementById('confetti');
    const cx = canvas.getContext('2d');
    let pieces = []; let raf = null;
    function resize() { canvas.width = innerWidth * devicePixelRatio; canvas.height = innerHeight * devicePixelRatio; }
    addEventListener('resize', resize); resize();
    function frame() {
      cx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.12 * devicePixelRatio; p.rot += p.vr; p.life -= 1;
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.color; cx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
        cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
      });
      pieces = pieces.filter((p) => p.life > 0 && p.y < canvas.height + 50);
      if (pieces.length) raf = requestAnimationFrame(frame); else { raf = null; cx.clearRect(0, 0, canvas.width, canvas.height); }
    }
    return {
      burst(n) {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const colors = ['#cf4540', '#2e6cb4', '#1e6f4b', '#e9b949', '#7a4fb3', '#e2792b'];
        const dpr = devicePixelRatio;
        for (let i = 0; i < (n || 120); i++) {
          pieces.push({ x: canvas.width / 2 + (Math.random() - 0.5) * 100 * dpr, y: canvas.height * 0.35,
            vx: (Math.random() - 0.5) * 14 * dpr, vy: (-6 - Math.random() * 8) * dpr, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
            w: (6 + Math.random() * 6) * dpr, h: (8 + Math.random() * 8) * dpr, color: colors[i % colors.length], life: 120 + Math.random() * 60 });
        }
        if (!raf) raf = requestAnimationFrame(frame);
      }
    };
  })();
  FGN.celebrate = function (n) { confetti.burst(n); FGN.sound.play('win'); };

  /* ---------- Snow (festive, optional) ---------- */
  const snow = (() => {
    const canvas = document.getElementById('snow');
    const cx = canvas.getContext('2d');
    let flakes = []; let raf = null;
    function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
    addEventListener('resize', resize); resize();
    function seed() {
      flakes = Array.from({ length: Math.min(80, Math.floor(innerWidth / 10)) }, () => ({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 1 + Math.random() * 2.5, s: 0.3 + Math.random() * 0.7, d: Math.random() * 6.28
      }));
    }
    function frame() {
      cx.clearRect(0, 0, canvas.width, canvas.height);
      const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (FGN.settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
      cx.fillStyle = dark ? 'rgba(255,255,255,0.55)' : 'rgba(120,160,200,0.35)';
      flakes.forEach((f) => {
        f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.3;
        if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
        cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.28); cx.fill();
      });
      raf = requestAnimationFrame(frame);
    }
    return {
      update() {
        const on = FGN.settings.snow && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('no-snow');
        if (on && !raf) { seed(); raf = requestAnimationFrame(frame); canvas.style.display = ''; }
        if (!on && raf) { cancelAnimationFrame(raf); raf = null; cx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.display = 'none'; }
        if (!on) canvas.style.display = 'none';
      }
    };
  })();
  FGN.snowOff = function (off) { document.body.classList.toggle('no-snow', !!off); snow.update(); };

  /* ---------- Settings sheet ---------- */
  function openSettings() {
    const s = FGN.settings;
    function toggle(key, label, help) {
      const sw = el('button', { class: 'switch', role: 'switch', 'aria-checked': String(!!s[key]), 'aria-label': label,
        onClick: () => { s[key] = !s[key]; sw.setAttribute('aria-checked', String(s[key])); FGN.saveSettings(); FGN.sound.play('click'); } });
      return el('div', { class: 'setting' }, el('div', null, el('strong', { text: label }), help ? el('div', { class: 'help', text: help }) : null), sw);
    }
    const themeChips = el('div', { class: 'chips', style: { margin: '0' } },
      ['auto', 'light', 'dark'].map((t) => el('button', { class: 'chip', 'aria-pressed': String(s.theme === t), text: t[0].toUpperCase() + t.slice(1),
        onClick: (e) => { s.theme = t; FGN.saveSettings(); themeChips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget))); } })));
    const body = el('div', null,
      toggle('sound', 'Sounds', 'Beeps, buzzers and cheers'),
      toggle('snow', 'Snow', 'Gentle snowfall in the background'),
      el('div', { class: 'setting' }, el('div', null, el('strong', { text: 'Look' })), themeChips),
      el('div', { class: 'setting' }, el('div', null, el('strong', { text: 'Teams & scores' }), el('div', { class: 'help', text: 'Shared by all games' })),
        el('button', { class: 'btn small', text: 'Scoreboard', onClick: () => { dlg.close(); FGN.go('scoreboard'); } })),
      el('div', { class: 'setting' }, el('div', null, el('strong', { text: 'Start fresh' }), el('div', { class: 'help', text: 'Clears teams, names and scores' })),
        el('button', { class: 'btn small danger', text: 'Reset', onClick: async () => {
          if (await FGN.confirm('Reset everything?', 'This clears all teams, saved names and scores on this device.')) {
            ['teams', 'names', 'bingo'].forEach((k) => FGN.store.remove(k)); FGN.toast('Reset done'); dlg.close(); FGN.go('home');
          } } })),
      el('p', { class: 'help', style: { marginTop: '14px', marginBottom: '0' }, text: 'Family Game Night works with no internet. Add it to your home screen to play like an app.' })
    );
    const dlg = FGN.modal({ title: 'Settings', body, actions: [{ label: 'Done', kind: 'primary' }] });
  }

  /* ---------- Header ---------- */
  const header = document.getElementById('header');
  function setHeader(title, showBack) {
    header.innerHTML = '';
    header.append(
      showBack ? el('button', { class: 'icon-btn', 'aria-label': 'Back to all games', text: '←', onClick: () => FGN.go('home') })
        : el('button', { class: 'icon-btn spacer', 'aria-hidden': 'true', tabindex: '-1' }),
      el('h1', { text: title }),
      el('button', { class: 'icon-btn', 'aria-label': 'Settings', text: '⚙️', onClick: openSettings })
    );
  }

  /* ---------- Router ---------- */
  FGN.register = function (id, def) { routes[id] = def; };
  FGN.go = function (id) { if (('#/' + id) === location.hash) render(id); else location.hash = '#/' + id; };
  const view = document.getElementById('view');
  function render(id) {
    if (current && current.destroy) { try { current.destroy(); } catch (e) { /* ignore */ } }
    document.querySelectorAll('.play').forEach((p) => p.remove());
    document.querySelectorAll('dialog.modal').forEach((d) => d.close());
    FGN.keepAwake(false);
    FGN.snowOff(false);
    const def = routes[id] || routes.home;
    current = def; currentId = id;
    view.innerHTML = '';
    const screen = el('section', { class: 'screen' });
    view.append(screen);
    setHeader(def.title || 'Family Game Night', def !== routes.home);
    document.title = (def.title && def !== routes.home ? def.title + ' · ' : '') + 'Family Game Night';
    window.scrollTo(0, 0);
    def.render(screen);
  }
  function route() { render((location.hash || '#/home').replace(/^#\//, '') || 'home'); }

  FGN.start = function () {
    applyTheme();
    snow.update();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => snow.update());
    addEventListener('hashchange', route);
    route();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline install not available here */ });
      if (hadController) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          FGN.toast('New version ready · tap to refresh', () => location.reload());
        });
      }
    }
  };

  /* Shared setup widgets */
  FGN.chipGroup = function (items, { multi, selected, onChange }) {
    const sel = new Set(selected || []);
    const wrap = el('div', { class: 'chips', role: multi ? 'group' : 'radiogroup' });
    items.forEach((it) => {
      const chip = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(sel.has(it.id)) },
        it.emoji ? it.emoji + ' ' : '', it.name, it.hint ? el('span', { class: 'sub', text: it.hint }) : null);
      chip.addEventListener('click', () => {
        if (multi) { if (sel.has(it.id)) { if (sel.size > 1) sel.delete(it.id); } else sel.add(it.id); }
        else { sel.clear(); sel.add(it.id); }
        wrap.querySelectorAll('.chip').forEach((c, i) => c.setAttribute('aria-pressed', String(sel.has(items[i].id))));
        FGN.sound.play('click');
        onChange && onChange([...sel]);
      });
      wrap.append(chip);
    });
    wrap.value = () => [...sel];
    return wrap;
  };
  FGN.stepper = function (value, min, max, onChange, step) {
    step = step || 1;
    const val = el('span', { class: 'val', text: value });
    const wrap = el('div', { class: 'stepper' },
      el('button', { class: 'btn', 'aria-label': 'Less', text: '−', onClick: () => { value = Math.max(min, value - step); val.textContent = value; onChange(value); } }),
      val,
      el('button', { class: 'btn', 'aria-label': 'More', text: '+', onClick: () => { value = Math.min(max, value + step); val.textContent = value; onChange(value); } }));
    return wrap;
  };
  FGN.teamsSummary = function () {
    const teams = FGN.teams.get();
    if (!teams.length) return el('p', { class: 'help' }, 'Playing without teams. ', el('a', { href: '#/teams', text: 'Make teams' }), ' to keep score.');
    return el('div', { class: 'btn-row', style: { margin: '4px 0 12px' } }, teams.map((t) => el('span', { class: 'score-pill' },
      el('span', { class: 'team-dot', style: { background: t.color } }), t.name, el('strong', { text: t.score }))));
  };
})();
