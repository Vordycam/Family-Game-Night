/* Four in a Row — drop discs, connect four. Two players or vs the phone. */
(function () {
  const el = FGN.el;
  const R = 6, C = 7;
  let vsPhone = false;
  function winLine(b, r, c) {
    const p = b[r][c]; if (!p) return null;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const cells = [[r, c]];
      for (const s of [1, -1]) { let rr = r + dr * s, cc = c + dc * s; while (rr >= 0 && rr < R && cc >= 0 && cc < C && b[rr][cc] === p) { cells.push([rr, cc]); rr += dr * s; cc += dc * s; } }
      if (cells.length >= 4) return cells;
    }
    return null;
  }
  function dropRow(b, c) { for (let r = R - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; }
  function phonePick(b) {
    const tryWin = (p) => { for (let c = 0; c < C; c++) { const r = dropRow(b, c); if (r < 0) continue; b[r][c] = p; const w = winLine(b, r, c); b[r][c] = null; if (w) return c; } return -1; };
    let c = tryWin(2); if (c >= 0) return c;
    c = tryWin(1); if (c >= 0) return c;
    const order = [3, 2, 4, 1, 5, 0, 6].filter((k) => dropRow(b, k) >= 0);
    // avoid handing the opponent a win right above our move
    const safe = order.filter((k) => { const r = dropRow(b, k); if (r <= 0) return true; b[r][k] = 2; b[r - 1][k] = 1; const w = winLine(b, r - 1, k); b[r][k] = null; b[r - 1][k] = null; return !w; });
    const pool = safe.length ? safe : order;
    return Math.random() < 0.7 ? pool[0] : FGN.pick(pool);
  }
  FGN.register('connect4', {
    title: 'Four in a Row',
    render(root) {
      let b, turn, over, thinking = false;
      const status = el('div', { class: 'status' });
      const cols = el('div', { class: 'c4-cols' });
      const grid = el('div', { class: 'c4', role: 'grid' });
      root.append(
        FGN.chipGroup([{ id: '2p', name: '2 players' }, { id: 'phone', name: 'Play the phone' }], { selected: [vsPhone ? 'phone' : '2p'], onChange: (v) => { vsPhone = v[0] === 'phone'; reset(); } }),
        status, cols, grid, el('div', { class: 'btn-row center' }, el('button', { class: 'btn primary', text: 'New game', onClick: reset })));
      for (let c = 0; c < C; c++) cols.append(el('button', { class: 'btn', 'aria-label': 'Drop in column ' + (c + 1), text: '▼', onClick: () => play(c) }));
      function reset() { b = Array.from({ length: R }, () => Array(C).fill(null)); turn = 1; over = false; thinking = false; draw(); }
      function draw(win) {
        grid.innerHTML = '';
        for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) grid.append(el('button', { class: 'slot' + (b[r][c] ? ' p' + b[r][c] : '') + (win && win.some(([wr, wc]) => wr === r && wc === c) ? ' win' : ''), 'aria-label': b[r][c] ? (b[r][c] === 1 ? 'Red' : 'Yellow') : 'Empty', onClick: () => play(c) }));
        if (!over) status.innerHTML = `<span class="turn-dot" style="background:${turn === 1 ? 'var(--red)' : 'var(--gold)'}"></span>${turn === 1 ? 'Red' : 'Yellow'}'s turn`;
      }
      function play(c, fromPhone) {
        if (over || (thinking && !fromPhone)) return;
        const r = dropRow(b, c); if (r < 0) return;
        thinking = false;
        b[r][c] = turn; FGN.sound.play('click');
        const w = winLine(b, r, c);
        if (w) { over = true; status.textContent = `${turn === 1 ? 'Red' : 'Yellow'} wins! 🎉`; FGN.celebrate(100); return draw(w); }
        if (b.every((row) => row.every(Boolean))) { over = true; status.textContent = 'Board full. Tie!'; return draw(); }
        turn = turn === 1 ? 2 : 1; draw();
        if (vsPhone && turn === 2) { thinking = true; setTimeout(() => { if (thinking && !over) play(phonePick(b), true); }, 500); }
      }
      reset();
    }
  });
})();
