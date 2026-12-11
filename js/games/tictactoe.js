/* Tic-Tac-Toe — two players, or play the phone (it never loses, but little ones can still tie!). */
(function () {
  const el = FGN.el;
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  let vsPhone = false, easy = true;
  function winner(b) { for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return l; return null; }
  function minimax(b, player, me) {
    const w = winner(b); if (w) return { score: b[w[0]] === me ? 10 : -10 };
    if (b.every(Boolean)) return { score: 0 };
    let best = null;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = player; const r = minimax(b, player === 'X' ? 'O' : 'X', me); b[i] = null;
      const s = r.score + (r.score > 0 ? -1 : r.score < 0 ? 1 : 0);
      if (!best || (player === me ? s > best.score : s < best.score)) best = { score: s, move: i };
    }
    return best;
  }
  FGN.register('tictactoe', {
    title: 'Tic-Tac-Toe',
    render(root) {
      let board, turn, over, thinking = false, wins = { X: 0, O: 0, tie: 0 };
      const status = el('div', { class: 'status' });
      const grid = el('div', { class: 'board ttt', role: 'grid' });
      const tally = el('div', { class: 'btn-row center' });
      root.append(
        FGN.chipGroup([{ id: '2p', name: '2 players' }, { id: 'phone', name: 'Play the phone' }], { selected: [vsPhone ? 'phone' : '2p'], onChange: (v) => { vsPhone = v[0] === 'phone'; diff.style.display = vsPhone ? '' : 'none'; reset(); } }));
      const diff = FGN.chipGroup([{ id: 'easy', name: 'Easy phone' }, { id: 'hard', name: 'Clever phone' }], { selected: [easy ? 'easy' : 'hard'], onChange: (v) => { easy = v[0] === 'easy'; reset(); } });
      diff.style.display = vsPhone ? '' : 'none';
      root.append(diff, status, grid, tally, el('div', { class: 'btn-row center' }, el('button', { class: 'btn primary', text: 'New game', onClick: reset })));
      function reset() { board = Array(9).fill(null); turn = 'X'; over = false; thinking = false; draw(); }
      function draw(line) {
        grid.innerHTML = '';
        board.forEach((v, i) => grid.append(el('button', { class: 'cell ' + (v ? v.toLowerCase() : '') + (line && line.includes(i) ? ' win' : ''), role: 'gridcell', 'aria-label': v || 'empty', text: v || '', onClick: () => move(i) })));
        if (!over) status.innerHTML = `<span class="turn-dot" style="background:${turn === 'X' ? 'var(--blue)' : 'var(--red)'}"></span>${turn}'s turn`;
        tally.innerHTML = ''; tally.append(el('span', { class: 'score-pill', text: `X ${wins.X}` }), el('span', { class: 'score-pill', text: `Ties ${wins.tie}` }), el('span', { class: 'score-pill', text: `O ${wins.O}` }));
      }
      function move(i, fromPhone) {
        if (over || board[i] || (thinking && !fromPhone)) return;
        thinking = false;
        board[i] = turn; FGN.sound.play('click');
        const w = winner(board);
        if (w) { over = true; wins[turn] += 1; status.textContent = `${turn} wins! 🎉`; FGN.celebrate(90); return draw(w); }
        if (board.every(Boolean)) { over = true; wins.tie += 1; status.textContent = "It's a tie!"; return draw(); }
        turn = turn === 'X' ? 'O' : 'X'; draw();
        if (vsPhone && turn === 'O') { thinking = true; setTimeout(phoneMove, 450); }
      }
      function phoneMove() {
        if (over || !thinking) return;
        const empties = board.map((v, i) => (v ? null : i)).filter((i) => i !== null);
        let m;
        if (easy && Math.random() < 0.6) m = FGN.pick(empties); else m = minimax(board.slice(), 'O', 'O').move;
        move(m, true);
      }
      reset();
    }
  });
})();
