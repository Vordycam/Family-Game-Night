/* Memory Match — flip two tiles, find the pairs. 1 to 4 players take turns. */
(function () {
  const el = FGN.el;
  const THEMES = [{ id: 'animals', name: 'Animals', emoji: '🐶' }, { id: 'holiday', name: 'Holiday', emoji: '🎄' }, { id: 'food', name: 'Food', emoji: '🍕' }, { id: 'travel', name: 'Travel', emoji: '🚀' }];
  const SIZES = [{ id: 6, name: 'Small', hint: '12 tiles' }, { id: 8, name: 'Medium', hint: '16 tiles' }, { id: 12, name: 'Large', hint: '24 tiles' }];
  const prefs = Object.assign({ theme: 'animals', pairs: 8, players: 2 }, FGN.store.get('memory', {}));
  function save() { FGN.store.set('memory', prefs); }
  let unlockTimer = null;
  FGN.register('memory', {
    title: 'Memory Match',
    destroy() { clearTimeout(unlockTimer); unlockTimer = null; },
    render(root) {
      const status = el('div', { class: 'status' });
      const grid = el('div', { class: 'mem', role: 'grid' });
      const scores = el('div', { class: 'btn-row center' });
      root.append(
        el('div', { class: 'panel' },
          FGN.chipGroup(THEMES, { selected: [prefs.theme], onChange: (v) => { prefs.theme = v[0]; save(); start(); } }),
          FGN.chipGroup(SIZES, { selected: [prefs.pairs], onChange: (v) => { prefs.pairs = v[0]; save(); start(); } }),
          el('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, el('strong', { text: 'Players' }), FGN.stepper(prefs.players, 1, 4, (v) => { prefs.players = v; save(); start(); }))),
        status, scores, grid, el('div', { class: 'btn-row center' }, el('button', { class: 'btn primary', text: 'Shuffle & restart', onClick: start })));
      let tiles, open, lock, found, turn, pts, moves;

      function start() {
        clearTimeout(unlockTimer); unlockTimer = null;
        const pool = FGN.sample(FGN_WORDS.memory[prefs.theme], prefs.pairs);
        tiles = FGN.shuffle(pool.concat(pool)).map((face) => ({ face, done: false, open: false, node: null }));
        open = []; lock = false; found = 0; turn = 0; pts = Array(prefs.players).fill(0); moves = 0;
        grid.style.gridTemplateColumns = `repeat(${prefs.pairs === 12 ? 6 : 4}, 1fr)`;
        // Build the tiles once; later updates only toggle classes so the flip animates.
        grid.innerHTML = '';
        tiles.forEach((t, i) => {
          t.node = el('button', { class: 'tile', 'aria-label': 'Hidden tile', onClick: () => flip(i) },
            el('div', { class: 'inner' }, el('div', { class: 'face back', text: '?' }), el('div', { class: 'face front', text: t.face })));
          grid.append(t.node);
        });
        update();
      }

      function update() {
        tiles.forEach((t) => {
          t.node.classList.toggle('open', t.open);
          t.node.classList.toggle('done', t.done);
          t.node.setAttribute('aria-label', t.open || t.done ? t.face : 'Hidden tile');
        });
        scores.innerHTML = '';
        if (prefs.players > 1) pts.forEach((p, k) => scores.append(el('span', { class: 'score-pill', style: k === turn ? { background: FGN.teamColors[k], color: '#fff' } : null, text: `Player ${k + 1}: ${p}` })));
        else scores.append(el('span', { class: 'score-pill', text: `Moves: ${moves}` }));
        if (found === prefs.pairs) {
          const best = Math.max(...pts); const winners = pts.map((p, k) => (p === best ? k + 1 : null)).filter(Boolean);
          status.textContent = prefs.players === 1 ? `All found in ${moves} moves! 🎉` : winners.length > 1 ? `It's a tie between players ${winners.join(' & ')}!` : `Player ${winners[0]} wins! 🎉`;
        } else status.textContent = prefs.players > 1 ? `Player ${turn + 1}'s turn` : 'Find all the pairs';
      }

      function flip(i) {
        const t = tiles[i];
        if (lock || t.open || t.done) return;
        t.open = true; open.push(i); FGN.sound.play('click');
        if (open.length < 2) return update();
        lock = true; moves += 1;
        const [a, b] = open.map((k) => tiles[k]);
        if (a.face === b.face) {
          a.done = b.done = true; a.open = b.open = false; found += 1; pts[turn] += 1; open = []; lock = false;
          FGN.sound.play('correct');
          if (found === prefs.pairs) FGN.celebrate(120);
          update();
        } else {
          update();
          unlockTimer = setTimeout(() => {
            a.open = b.open = false; open = []; lock = false;
            if (prefs.players > 1) turn = (turn + 1) % prefs.players;
            update();
          }, 900);
        }
      }
      start();
    }
  });
})();
