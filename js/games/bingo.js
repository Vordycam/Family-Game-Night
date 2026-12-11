/* Bingo — number caller (75-ball) or picture bingo for little ones, plus printable cards. */
(function () {
  const el = FGN.el;
  const PICS = FGN_WORDS.bingoPics;
  const LETTERS = ['B', 'I', 'N', 'G', 'O'];
  const DEFAULTS = { mode: 'numbers', called: [], speak: false, tab: 'caller', cardCount: 4 };
  let state = null;
  function load() { state = Object.assign({}, DEFAULTS, FGN.store.get('bingo', {})); }
  function save() { FGN.store.set('bingo', state); }
  const letterFor = (n) => LETTERS[Math.floor((n - 1) / 15)];
  const total = () => (state.mode === 'numbers' ? 75 : PICS.length);

  function render(root) {
    load(); // always start from what is saved, so "Reset everything" takes effect
    root.innerHTML = '';
    const tabs = el('div', { class: 'tabs', role: 'tablist' },
      [['caller', 'Caller'], ['cards', 'Print cards']].map(([id, name]) => el('button', { role: 'tab', 'aria-selected': String(state.tab === id), text: name, onClick: () => { state.tab = id; save(); render(root); } })));
    root.append(tabs);
    (state.tab === 'caller' ? caller : cards)(root);
  }

  function caller(root) {
    const ball = el('div', { class: 'ball' });
    const label = el('p', { style: { fontWeight: 800, fontSize: '1.3rem', margin: '10px 0 0' } });
    const board = el('div', { class: 'bingo-board' });
    const count = el('p', { class: 'help', style: { textAlign: 'center' } });
    const callBtn = el('button', { class: 'btn primary big', onClick: callNext });
    const speakSw = el('button', { class: 'switch', role: 'switch', 'aria-checked': String(state.speak), 'aria-label': 'Read calls aloud',
      onClick: () => { state.speak = !state.speak; speakSw.setAttribute('aria-checked', String(state.speak)); save(); } });
    let cells = [];

    function buildBoard() {
      board.className = 'bingo-board' + (state.mode === 'pics' ? ' pics' : '');
      board.innerHTML = ''; cells = [];
      if (state.mode === 'numbers') for (let n = 1; n <= 75; n++) { const c = el('span', { text: n }); cells.push(c); board.append(c); }
      else PICS.forEach((p) => { const c = el('span', { text: p[0], title: p[1] }); cells.push(c); board.append(c); });
    }
    function update() {
      const last = state.called[state.called.length - 1];
      const n = state.called.length, max = total();
      ball.className = 'ball' + (state.mode === 'pics' ? ' pic' : '');
      ball.innerHTML = '';
      if (last == null) ball.append(el('small', { text: 'Ready' }));
      else if (state.mode === 'numbers') ball.append(el('small', { text: letterFor(last) }), String(last));
      else ball.append(PICS[last][0]);
      label.textContent = last == null ? ' ' : (state.mode === 'numbers' ? `${letterFor(last)} ${last}` : PICS[last][1]);
      cells.forEach((c, k) => c.classList.toggle('called', state.called.includes(state.mode === 'numbers' ? k + 1 : k)));
      count.textContent = `${n} of ${max} called`;
      callBtn.textContent = n >= max ? 'All called!' : (n ? 'Call next' : 'Call first');
      callBtn.disabled = n >= max;
    }
    function callNext() {
      const pool = state.mode === 'numbers' ? Array.from({ length: 75 }, (_, k) => k + 1) : PICS.map((_, k) => k);
      const left = pool.filter((n) => !state.called.includes(n));
      if (!left.length) return;
      const pickd = FGN.pick(left); state.called.push(pickd); save(); FGN.sound.play('correct');
      if (state.speak && 'speechSynthesis' in window) {
        const text = state.mode === 'numbers' ? `${letterFor(pickd)}, ${pickd}` : PICS[pickd][1];
        speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      }
      update();
    }
    async function reset(title, text) {
      if (!(await FGN.confirm(title, text))) return false;
      state.called = []; save(); update(); return true;
    }

    const modeChips = FGN.chipGroup([{ id: 'numbers', name: 'Numbers', emoji: '🔢', hint: 'Classic 1 to 75' }, { id: 'pics', name: 'Pictures', emoji: '🎄', hint: 'Great for kids' }],
      { selected: [state.mode], onChange: async (v) => {
        if (v[0] === state.mode) return;
        if (state.called.length && !(await FGN.confirm('Switch game?', 'This starts a new bingo game and clears the calls.'))) {
          modeChips.querySelectorAll('.chip').forEach((c, k) => c.setAttribute('aria-pressed', String((k === 0 ? 'numbers' : 'pics') === state.mode)));
          return;
        }
        state.mode = v[0]; state.called = []; save(); buildBoard(); update();
      } });

    root.append(
      el('div', { class: 'panel' },
        modeChips,
        el('div', { class: 'bingo-call' }, ball, label),
        el('div', { class: 'btn-row stack' }, callBtn,
          el('button', { class: 'btn ghost', text: 'Someone got BINGO!', onClick: () => FGN.celebrate(160) })),
        count, board,
        el('div', { class: 'setting' }, el('div', null, el('strong', { text: 'Read calls aloud' })), speakSw),
        el('div', { class: 'setting' }, el('div', null, el('strong', { text: 'New game' }), el('div', { class: 'help', text: 'Clear all calls' })),
          el('button', { class: 'btn small danger', text: 'Reset', onClick: () => reset('New game?', 'This clears every call.') })))
    );
    buildBoard(); update();
  }

  function makeNumberCard() {
    const cols = LETTERS.map((_, c) => FGN.sample(Array.from({ length: 15 }, (_, k) => c * 15 + k + 1), 5));
    const cells = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) cells.push(r === 2 && c === 2 ? 'FREE' : cols[c][r]);
    return cells;
  }
  function makePicCard() {
    const picks = FGN.sample(PICS, 24).map((p) => p[0]);
    picks.splice(12, 0, 'FREE');
    return picks;
  }

  function cards(root) {
    const wrap = el('div', { class: 'cards' });
    function gen() {
      wrap.innerHTML = '';
      for (let k = 0; k < state.cardCount; k++) {
        const cells = state.mode === 'numbers' ? makeNumberCard() : makePicCard();
        wrap.append(el('div', { class: 'bcard' }, el('h3', { text: 'BINGO' }),
          el('div', { class: 'grid' }, cells.map((c) => el('span', { class: c === 'FREE' ? 'free' : (state.mode === 'pics' ? 'pic' : ''), text: c }))),
          el('small', { text: `Card ${k + 1} · Family Game Night` })));
      }
    }
    root.append(
      el('div', { class: 'panel no-print' },
        el('p', { class: 'help', text: `Make a different card for each player, then print or screenshot them. These are ${state.mode === 'numbers' ? 'number' : 'picture'} cards, matching the caller.` }),
        el('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' } },
          el('strong', { text: 'How many cards' }),
          FGN.stepper(state.cardCount, 1, 12, (v) => { state.cardCount = v; save(); gen(); })),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn primary', text: 'Shuffle cards', onClick: () => { FGN.sound.play('click'); gen(); } }),
          el('button', { class: 'btn blue', text: 'Print', onClick: () => window.print() }))),
      wrap);
    gen();
  }

  FGN.register('bingo', { title: 'Bingo', render });
})();
