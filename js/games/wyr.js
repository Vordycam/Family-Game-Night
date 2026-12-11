/* Would You Rather — show of hands, tap to tally, discuss, next. */
(function () {
  const el = FGN.el;
  FGN.register('wyr', {
    title: 'Would You Rather',
    render(root) {
      const deck = FGN.shuffle(FGN_WYR);
      let i = 0;
      root.append(el('p', { class: 'help', style: { textAlign: 'center' }, text: 'Read it out loud. Everyone taps their pick (or raises a hand), then tap Next.' }));
      const prog = el('p', { class: 'help', style: { textAlign: 'center', margin: '0' } });
      const grid = el('div', { class: 'wyr' });
      const title = el('h2', { style: { textAlign: 'center', marginTop: '10px' }, text: 'Would you rather…' });
      root.append(prog, title, grid, el('div', { class: 'btn-row center' },
        el('button', { class: 'btn primary big', text: 'Next →', onClick: () => { i = (i + 1) % deck.length; FGN.sound.play('click'); show(); } })));
      function show() {
        const [a, b] = deck[i]; let ca = 0, cb = 0;
        prog.textContent = `${i + 1} of ${deck.length}`;
        grid.innerHTML = '';
        const countA = el('span', { class: 'count', text: '0' }); const countB = el('span', { class: 'count', text: '0' });
        grid.append(
          el('button', { class: 'opt a', onClick: () => { ca += 1; countA.textContent = ca; FGN.sound.play('tick'); } }, el('span', { text: a }), countA),
          el('button', { class: 'opt b', onClick: () => { cb += 1; countB.textContent = cb; FGN.sound.play('tick'); } }, el('span', { text: b }), countB));
      }
      show();
    }
  });
})();
