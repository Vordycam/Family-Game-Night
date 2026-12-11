/* Trivia — tap-to-answer or host-reads mode, with optional team turns. */
(function () {
  const el = FGN.el;
  const packs = FGN_TRIVIA;
  const prefs = Object.assign({ packs: ['general', 'holiday'], count: 10, mode: 'tap' }, FGN.store.get('trivia', {}));
  function save() { FGN.store.set('trivia', prefs); }

  function setup(root) {
    root.innerHTML = '';
    root.append(
      el('div', { class: 'panel' }, el('h2', { text: 'How to play' }),
        el('p', { class: 'help', text: 'Tap mode: pass the phone around and tap your answer. Host mode: one person reads the question aloud and reveals the answer. With teams, turns rotate automatically.' }),
        FGN.teamsSummary()),
      el('div', { class: 'panel' },
        el('h3', { text: 'Question packs' }),
        FGN.chipGroup(packs, { multi: true, selected: prefs.packs, onChange: (v) => { prefs.packs = v; save(); } }),
        el('h3', { text: 'How many questions' }),
        FGN.chipGroup([{ id: 10, name: '10' }, { id: 15, name: '15' }, { id: 20, name: '20' }, { id: 30, name: '30' }], { selected: [prefs.count], onChange: (v) => { prefs.count = v[0]; save(); } }),
        el('h3', { text: 'Mode' }),
        FGN.chipGroup([{ id: 'tap', name: 'Tap to answer' }, { id: 'host', name: 'Host reads aloud' }], { selected: [prefs.mode], onChange: (v) => { prefs.mode = v[0]; save(); } })),
      el('div', { class: 'btn-row stack' }, el('button', { class: 'btn primary big', text: 'Start quiz', onClick: () => game(root) }))
    );
  }

  function game(root) {
    const pool = packs.filter((p) => prefs.packs.includes(p.id)).flatMap((p) => p.qs);
    if (!pool.length) return FGN.toast('Pick at least one pack');
    const qs = FGN.sample(pool, Math.min(prefs.count, pool.length)).map((q) => ({ q: q.q, correct: q.a[0], answers: FGN.shuffle(q.a) }));
    const teams = FGN.teams.get();
    let i = 0, score = 0;
    const teamScores = teams.map(() => 0);
    root.innerHTML = '';
    const bar = el('div', { class: 'progress' }, el('div'));
    const header = el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } });
    const qEl = el('div', { class: 'question' });
    const answers = el('div', { class: 'answers' });
    const foot = el('div', { class: 'btn-row stack' });
    root.append(header, bar, el('div', { class: 'panel' }, qEl, answers), foot);
    show();

    function teamIdx() { return teams.length ? i % teams.length : -1; }
    function show() {
      const q = qs[i]; const t = teamIdx();
      bar.firstChild.style.width = (i / qs.length * 100) + '%';
      header.innerHTML = '';
      header.append(el('span', { class: 'help', text: `Question ${i + 1} of ${qs.length}` }),
        t >= 0 ? el('span', { class: 'score-pill' }, el('span', { class: 'team-dot', style: { background: teams[t].color } }), teams[t].name + "'s turn")
          : el('span', { class: 'score-pill', text: score + ' ✓' }));
      qEl.textContent = q.q;
      answers.innerHTML = ''; foot.innerHTML = '';
      if (prefs.mode === 'tap') {
        q.answers.forEach((a) => answers.append(el('button', { class: 'btn', text: a, onClick: (e) => pickAnswer(e.currentTarget, a === q.correct) })));
      } else {
        q.answers.forEach((a) => answers.append(el('div', { class: 'btn', text: a })));
        foot.append(el('button', { class: 'btn blue big', text: 'Reveal answer', onClick: () => {
          answers.querySelectorAll('.btn').forEach((b) => b.classList.toggle('correct', b.textContent === q.correct));
          foot.innerHTML = '';
          foot.append(
            el('button', { class: 'btn primary big', text: t >= 0 ? `${teams[t].name} got it ✓` : 'Got it ✓', onClick: () => { record(true); next(); } }),
            el('button', { class: 'btn ghost', text: 'Missed it', onClick: () => { record(false); next(); } }));
        } }));
      }
    }
    function pickAnswer(btn, ok) {
      const q = qs[i];
      answers.querySelectorAll('.btn').forEach((b) => { b.disabled = true; if (b.textContent === q.correct) b.classList.add('correct'); else if (b === btn) b.classList.add('wrong'); else b.classList.add('dim'); });
      FGN.sound.play(ok ? 'correct' : 'wrong');
      record(ok);
      foot.append(el('button', { class: 'btn primary big', text: i + 1 < qs.length ? 'Next question' : 'See results', onClick: next }));
    }
    function record(ok) { if (!ok) return; score += 1; const t = teamIdx(); if (t >= 0) { teamScores[t] += 1; FGN.teams.award(t, 1); } }
    function next() { i += 1; if (i >= qs.length) results(); else show(); }
    function results() {
      root.innerHTML = '';
      const pct = score / qs.length;
      if (pct >= 0.7) FGN.celebrate(140);
      const body = el('div', { class: 'panel', style: { textAlign: 'center' } },
        el('h2', { text: 'Quiz complete!' }),
        el('div', { class: 'big-word', text: `${score} / ${qs.length}` }),
        el('p', { class: 'help', text: pct === 1 ? 'Perfect score! 🏆' : pct >= 0.7 ? 'Great job!' : pct >= 0.4 ? 'Nice try!' : 'Tough questions! Try an easier pack.' }));
      if (teams.length) {
        body.append(el('h3', { text: 'This quiz' }), el('div', null, teams.map((t, k) => el('div', { class: 'team-row' },
          el('span', { class: 'team-dot', style: { background: t.color } }), el('span', { class: 'name', text: t.name }), el('span', { class: 'score', text: teamScores[k] })))),
          el('p', { class: 'help', text: 'Points were added to the scoreboard.' }));
      }
      root.append(body, el('div', { class: 'btn-row stack' },
        el('button', { class: 'btn primary big', text: 'Play again', onClick: () => game(root) }),
        el('button', { class: 'btn ghost', text: 'Change packs', onClick: () => setup(root) })));
    }
  }

  FGN.register('trivia', { title: 'Trivia', render: setup });
})();
