/* Act It Out — charades. Hold the phone to your forehead (others give clues)
   or act the word out yourself. Tap or tilt to score. */
(function () {
  const el = FGN.el;
  const packs = FGN_WORDS.actout;
  const prefs = Object.assign({ packs: ['actions'], seconds: 60, mode: 'forehead', tilt: false }, FGN.store.get('actout', {}));
  let timer = null, play = null, tiltHandler = null, pending = null;

  function save() { FGN.store.set('actout', prefs); }
  function cleanup() {
    if (timer) { timer.stop(); timer = null; }
    if (play) { play.remove(); play = null; }
    if (tiltHandler) { removeEventListener('deviceorientation', tiltHandler); tiltHandler = null; }
    clearInterval(pending); pending = null;
    FGN.keepAwake(false); FGN.snowOff(false);
  }

  function setup(root) {
    root.innerHTML = '';
    const chips = FGN.chipGroup(packs, { multi: true, selected: prefs.packs, onChange: (v) => { prefs.packs = v; save(); } });
    const secs = FGN.chipGroup([{ id: 30, name: '30 sec' }, { id: 60, name: '60 sec' }, { id: 90, name: '90 sec' }, { id: 120, name: '2 min' }],
      { selected: [prefs.seconds], onChange: (v) => { prefs.seconds = v[0]; save(); } });
    const mode = FGN.chipGroup([
      { id: 'forehead', name: 'Forehead', hint: 'Others give clues' },
      { id: 'classic', name: 'Classic charades', hint: 'You act, they guess' }
    ], { selected: [prefs.mode], onChange: (v) => { prefs.mode = v[0]; save(); } });
    const tiltAvailable = 'DeviceOrientationEvent' in window;
    const tilt = el('button', { class: 'switch', role: 'switch', 'aria-checked': String(prefs.tilt), 'aria-label': 'Tilt to score',
      onClick: () => { prefs.tilt = !prefs.tilt; tilt.setAttribute('aria-checked', String(prefs.tilt)); save(); } });

    root.append(
      el('div', { class: 'panel' },
        el('h2', { text: 'How to play' }),
        el('p', { class: 'help', text: 'One person holds the phone. A word appears. Tap the green side when the team gets it, the orange side to pass. Beat the clock!' }),
        FGN.teamsSummary()),
      el('div', { class: 'panel' },
        el('h2', { text: 'Pick your packs' }), el('p', { class: 'help', text: 'Choose one or more.' }), chips,
        el('h3', { text: 'Round length' }), secs,
        el('h3', { text: 'Style' }), mode,
        tiltAvailable ? el('div', { class: 'setting' }, el('div', null, el('strong', { text: 'Tilt to score' }), el('div', { class: 'help', text: 'Forehead mode: tilt down = got it, tilt up = pass' })), tilt) : null),
      el('div', { class: 'btn-row stack' }, el('button', { class: 'btn primary big', text: 'Start round', onClick: startRound }))
    );
  }

  async function startRound() {
    if (play) return;
    const words = FGN.shuffle([...new Set(packs.filter((p) => prefs.packs.includes(p.id)).flatMap((p) => p.words))]);
    if (!words.length) return FGN.toast('Pick at least one pack');
    let tiltOk = false;
    if (prefs.tilt && 'DeviceOrientationEvent' in window) {
      try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') tiltOk = (await DeviceOrientationEvent.requestPermission()) === 'granted';
        else tiltOk = true;
      } catch (e) { tiltOk = false; }
    }
    FGN.keepAwake(true); FGN.snowOff(true);
    play = el('div', { class: 'play' });
    document.body.append(play);
    runCountdown(() => runRound(words, tiltOk));
  }

  function runCountdown(done) {
    const big = el('div', { class: 'countdown', text: '3' });
    play.innerHTML = '';
    play.append(el('div', { class: 'play-top' }, el('button', { class: 'btn small ghost', text: 'Cancel', onClick: () => { cleanup(); } })),
      el('div', { class: 'play-main' },
        el('p', { class: 'help', style: { fontSize: '1.2rem' }, text: prefs.mode === 'forehead' ? 'Hold the phone up to your forehead, screen facing out!' : 'Get ready to act!' }), big));
    let n = 3;
    FGN.sound.play('countdown');
    const id = setInterval(() => {
      n -= 1;
      if (n <= 0) { clearInterval(id); FGN.sound.play('go'); done(); }
      else { big.textContent = n; FGN.sound.play('countdown'); }
    }, 1000);
    pending = id;
  }

  function runRound(words, tiltOk) {
    let idx = 0; const results = []; let locked = false;
    const timeEl = el('div', { class: 'timer', 'aria-live': 'off', text: FGN.fmtTime(prefs.seconds) });
    const word = el('div', { class: 'big-word', text: words[idx] });
    const scoreEl = el('div', { class: 'score-pill', text: '0 ✓' });
    play.innerHTML = '';
    play.append(
      el('div', { class: 'play-top' }, scoreEl, timeEl, el('button', { class: 'btn small ghost', text: 'End', onClick: finish })),
      el('div', { class: 'play-main' }, word, tiltOk ? el('p', { class: 'help', text: 'Tilt down = got it · Tilt up = pass' }) : null),
      el('div', { class: 'split' },
        el('button', { class: 'btn orange', text: 'Pass', onClick: () => mark(false) }),
        el('button', { class: 'btn primary', text: 'Got it!', onClick: () => mark(true) }))
    );
    function mark(hit) {
      if (locked) return;
      results.push({ word: words[idx], hit });
      FGN.sound.play(hit ? 'correct' : 'pass');
      const screen = play;
      screen.style.background = hit ? 'var(--green-soft)' : 'var(--orange-soft)';
      setTimeout(() => { screen.style.background = ''; }, 250);
      scoreEl.textContent = results.filter((r) => r.hit).length + ' ✓';
      idx += 1;
      if (idx >= words.length) return finish();
      word.textContent = words[idx];
    }
    timer = FGN.countdown(prefs.seconds, {
      onTick: (s) => { timeEl.textContent = FGN.fmtTime(s); if (s <= 5 && s > 0) { timeEl.classList.add('urgent'); FGN.sound.play('tick'); } },
      onDone: () => { FGN.sound.play('buzzer'); finish(); }
    });
    if (tiltOk) {
      let neutral = true;
      tiltHandler = (e) => {
        const b = e.beta; if (b == null) return;
        if (neutral && b > 140) { neutral = false; mark(true); }
        else if (neutral && b < 40) { neutral = false; mark(false); }
        else if (!neutral && b > 60 && b < 120) neutral = true;
      };
      addEventListener('deviceorientation', tiltHandler);
    }
    function finish() {
      if (locked) return; locked = true;
      if (timer) { timer.stop(); timer = null; }
      if (tiltHandler) { removeEventListener('deviceorientation', tiltHandler); tiltHandler = null; }
      if (idx < words.length && !results.find((r) => r.word === words[idx])) results.push({ word: words[idx], hit: false, skipped: true });
      showResults(results);
    }
  }

  function showResults(results) {
    const hits = results.filter((r) => r.hit).length;
    if (hits >= 5) FGN.celebrate(100);
    play.innerHTML = '';
    play.append(
      el('div', { class: 'play-top' }, el('h2', { text: "Time's up!" }), el('button', { class: 'btn small ghost', text: 'Close', onClick: () => { cleanup(); } })),
      el('div', { style: { flex: '1', overflow: 'auto', padding: '0 16px' } },
        el('div', { class: 'big-word', style: { textAlign: 'center', margin: '6px 0 14px' }, text: hits + (hits === 1 ? ' word' : ' words') }),
        el('ul', { class: 'results' }, results.map((r) => el('li', { class: r.hit ? 'hit' : 'miss' }, el('span', { text: r.word }), el('span', { text: r.hit ? '✓' : (r.skipped ? '—' : 'pass') })))),
        el('div', { class: 'btn-row stack' },
          hits ? el('button', { class: 'btn gold big', text: `Give ${hits} point${hits === 1 ? '' : 's'} to a team`, onClick: async (e) => { e.currentTarget.disabled = true; await FGN.awardPoints(hits); } }) : null,
          el('button', { class: 'btn primary', text: 'Next player, same packs', onClick: () => { cleanup(); startRound(); } }),
          el('button', { class: 'btn ghost', text: 'Change packs', onClick: () => cleanup() })))
    );
  }

  FGN.register('actout', { title: 'Act It Out', render: setup, destroy: cleanup });
})();
