/* Draw & Guess — one person draws, everyone else shouts guesses. */
(function () {
  const el = FGN.el;
  const D = FGN_WORDS.draw;
  const prefs = Object.assign({ seconds: 90, pack: 'mixed' }, FGN.store.get('draw', {}));
  let timer = null, play = null, onResize = null;
  function save() { FGN.store.set('draw', prefs); }
  function cleanup() {
    if (timer) { timer.stop(); timer = null; }
    if (onResize) { removeEventListener('resize', onResize); onResize = null; }
    if (play) { play.remove(); play = null; }
    FGN.keepAwake(false); FGN.snowOff(false);
  }

  function setup(root) {
    root.innerHTML = '';
    root.append(
      el('div', { class: 'panel' }, el('h2', { text: 'How to play' }),
        el('p', { class: 'help', text: 'The artist secretly picks a word and draws it on the phone (or a tablet). No letters or numbers! Everyone else guesses out loud. Harder words earn more points.' }),
        FGN.teamsSummary()),
      el('div', { class: 'panel' },
        el('h3', { text: 'Words' }),
        FGN.chipGroup([{ id: 'mixed', name: 'Everyday', emoji: '✏️', hint: 'Easy, medium, hard' }, { id: 'holiday', name: 'Holiday', emoji: '🎄', hint: 'Festive words' }],
          { selected: [prefs.pack], onChange: (v) => { prefs.pack = v[0]; save(); } }),
        el('h3', { text: 'Drawing time' }),
        FGN.chipGroup([{ id: 60, name: '60 sec' }, { id: 90, name: '90 sec' }, { id: 120, name: '2 min' }], { selected: [prefs.seconds], onChange: (v) => { prefs.seconds = v[0]; save(); } })),
      el('div', { class: 'btn-row stack' }, el('button', { class: 'btn primary big', text: 'Start', onClick: pickWord }))
    );
  }

  function pickWord() {
    if (play) return;
    FGN.keepAwake(true); FGN.snowOff(true);
    play = el('div', { class: 'play' }); document.body.append(play);
    const options = prefs.pack === 'holiday'
      ? FGN.sample(D.holiday, 3).map((w, i) => ({ word: w, pts: 2, label: ['Option A', 'Option B', 'Option C'][i], cls: ['blue', 'purple', 'orange'][i] }))
      : [{ word: FGN.pick(D.easy), pts: 1, label: 'Easy', cls: 'primary' }, { word: FGN.pick(D.medium), pts: 2, label: 'Medium', cls: 'blue' }, { word: FGN.pick(D.hard), pts: 3, label: 'Hard', cls: 'purple' }];
    play.append(
      el('div', { class: 'play-top' }, el('h2', { text: 'Pass the phone to the artist' }), el('button', { class: 'btn small ghost', text: 'Cancel', onClick: cleanup })),
      el('div', { class: 'play-main' },
        el('p', { class: 'help', style: { fontSize: '1.15rem' }, text: 'Artist: make sure nobody can see the screen, then pick a word.' }),
        el('div', { class: 'btn-row stack', style: { width: '100%', maxWidth: '420px' } },
          options.map((o) => el('button', { class: 'btn big ' + o.cls, onClick: () => reveal(o) }, `${o.label} · ${o.pts} pt${o.pts === 1 ? '' : 's'}`)))));
  }

  function reveal(o) {
    play.innerHTML = '';
    play.append(
      el('div', { class: 'play-top' }, el('h2', { text: 'Your secret word' }), el('button', { class: 'btn small ghost', text: 'Cancel', onClick: cleanup })),
      el('div', { class: 'play-main' },
        el('div', { class: 'big-word', text: o.word }),
        el('p', { class: 'help', style: { fontSize: '1.1rem' }, text: `Worth ${o.pts} point${o.pts === 1 ? '' : 's'}. Don't say it, don't write it. Just draw it!` }),
        el('button', { class: 'btn primary big', text: 'Start drawing', onClick: () => drawScreen(o) })));
  }

  function drawScreen(o) {
    play.innerHTML = '';
    const timeEl = el('div', { class: 'timer', text: FGN.fmtTime(prefs.seconds) });
    const canvas = el('canvas', { 'aria-label': 'Drawing area' });
    const wrap = el('div', { class: 'draw-wrap' }, canvas);
    const colors = ['#111111', '#cf4540', '#e2792b', '#e9b949', '#1e6f4b', '#2e6cb4', '#7a4fb3', '#8b5a2b'];
    const sizes = [4, 9, 18];
    let color = colors[0], size = sizes[1], eraser = false;
    const strokes = []; let cur = null;
    const cx = canvas.getContext('2d');
    function fit() {
      const r = canvas.getBoundingClientRect(); const dpr = devicePixelRatio || 1;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); redraw();
    }
    function redraw() {
      cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#fff'; cx.fillRect(0, 0, canvas.width, canvas.height); cx.restore();
      strokes.forEach(paint);
    }
    function paint(s) {
      cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = s.color; cx.lineWidth = s.size;
      cx.beginPath();
      s.pts.forEach((p, i) => (i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])));
      if (s.pts.length === 1) cx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      cx.stroke();
    }
    function pos(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); cur = { color: eraser ? '#fff' : color, size: eraser ? size * 3 : size, pts: [pos(e)] }; strokes.push(cur); paint(cur); });
    canvas.addEventListener('pointermove', (e) => { if (!cur) return; cur.pts.push(pos(e)); const n = cur.pts.length; cx.lineCap = 'round'; cx.strokeStyle = cur.color; cx.lineWidth = cur.size; cx.beginPath(); cx.moveTo(...cur.pts[n - 2]); cx.lineTo(...cur.pts[n - 1]); cx.stroke(); });
    const up = () => { cur = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

    const swatches = colors.map((c) => el('button', { class: 'swatch', 'aria-label': 'Color', 'aria-pressed': String(c === color), style: { background: c },
      onClick: (e) => { color = c; eraser = false; tools.querySelectorAll('.swatch').forEach((s) => s.setAttribute('aria-pressed', String(s === e.currentTarget))); eraseBtn.setAttribute('aria-pressed', 'false'); } }));
    const sizeBtns = sizes.map((s) => el('button', { class: 'size-btn', 'aria-label': 'Brush size', 'aria-pressed': String(s === size),
      onClick: (e) => { size = s; tools.querySelectorAll('.size-btn').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, el('i', { style: { width: s + 4 + 'px', height: s + 4 + 'px' } })));
    const eraseBtn = el('button', { class: 'chip', 'aria-pressed': 'false', text: 'Eraser', onClick: () => { eraser = !eraser; eraseBtn.setAttribute('aria-pressed', String(eraser)); } });
    const tools = el('div', { class: 'draw-tools' }, swatches, sizeBtns, eraseBtn,
      el('button', { class: 'chip', text: 'Undo', onClick: () => { strokes.pop(); redraw(); } }),
      el('button', { class: 'chip', text: 'Clear', onClick: () => { strokes.length = 0; redraw(); } }));

    play.append(
      el('div', { class: 'play-top' },
        el('button', { class: 'btn small ghost', text: 'Give up', onClick: () => end(false) }),
        timeEl,
        el('button', { class: 'btn small primary', text: 'They got it!', onClick: () => end(true) })),
      wrap, tools);
    requestAnimationFrame(fit);
    onResize = fit; addEventListener('resize', fit);
    timer = FGN.countdown(prefs.seconds, {
      onTick: (s) => { timeEl.textContent = FGN.fmtTime(s); if (s <= 5 && s > 0) { timeEl.classList.add('urgent'); FGN.sound.play('tick'); } },
      onDone: () => { FGN.sound.play('buzzer'); end(false); }
    });
    function end(hit) {
      if (onResize) { removeEventListener('resize', onResize); onResize = null; }
      if (timer) { timer.stop(); timer = null; }
      const snap = canvas.toDataURL();
      if (hit) FGN.celebrate(120);
      play.innerHTML = '';
      play.append(
        el('div', { class: 'play-top' }, el('h2', { text: hit ? 'Got it!' : "Time's up!" }), el('button', { class: 'btn small ghost', text: 'Close', onClick: cleanup })),
        el('div', { style: { flex: '1', overflow: 'auto', padding: '0 16px', textAlign: 'center' } },
          el('p', { class: 'help', text: 'The word was' }), el('div', { class: 'big-word small', text: o.word }),
          el('img', { src: snap, alt: 'The drawing', style: { maxWidth: '100%', maxHeight: '36vh', border: '1px solid var(--line)', borderRadius: '12px', margin: '10px 0' } }),
          el('div', { class: 'btn-row stack' },
            hit ? el('button', { class: 'btn gold big', text: `Give ${o.pts} point${o.pts === 1 ? '' : 's'} to a team`, onClick: async (e) => { e.currentTarget.disabled = true; await FGN.awardPoints(o.pts); } }) : null,
            el('button', { class: 'btn primary', text: 'Next artist', onClick: () => { cleanup(); pickWord(); } }),
            el('button', { class: 'btn ghost', text: 'Done', onClick: cleanup }))));
    }
  }

  FGN.register('draw', { title: 'Draw & Guess', render: setup, destroy: cleanup });
})();
