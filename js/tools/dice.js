/* Dice & Coin — roll up to four dice, or flip a coin. */
(function () {
  const el = FGN.el;
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  let rolling = null;
  FGN.register('dice', {
    title: 'Dice & Coin',
    destroy() { clearInterval(rolling); rolling = null; },
    render(root) {
      let count = FGN.store.get('diceCount', 2);
      let values = Array(count).fill(1);
      const row = el('div', { class: 'dice-row' });
      const total = el('div', { class: 'total', 'aria-live': 'polite' });
      function dieEl(v) { return el('div', { class: 'die', role: 'img', 'aria-label': 'Die showing ' + v }, Array.from({ length: 9 }, (_, k) => el('i', { class: PIPS[v].includes(k) ? 'on' : '' }))); }
      function draw(animating) { row.innerHTML = ''; values.forEach((v) => { const d = dieEl(v); if (animating) d.classList.add('rolling'); row.append(d); }); total.textContent = animating ? '…' : (count > 1 ? 'Total: ' + values.reduce((a, b) => a + b, 0) : ''); }
      function roll() {
        if (rolling) return;
        FGN.sound.unlock(); let n = 0;
        rolling = setInterval(() => {
          values = values.map(() => 1 + Math.floor(Math.random() * 6)); draw(true); FGN.sound.play('spin');
          if (++n >= 10) { clearInterval(rolling); rolling = null; draw(false); FGN.sound.play('correct'); }
        }, 80);
      }
      const coin = el('button', { class: 'coin', 'aria-live': 'polite', text: 'Flip me', onClick: () => {
        coin.classList.remove('flip'); void coin.offsetWidth; coin.classList.add('flip'); coin.textContent = '';
        FGN.sound.play('spin');
        setTimeout(() => { coin.textContent = Math.random() < 0.5 ? 'HEADS' : 'TAILS'; FGN.sound.play('correct'); }, 850);
      } });
      root.append(
        el('div', { class: 'panel' }, el('h2', { text: 'Dice' }),
          el('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', justifyContent: 'center' } }, el('strong', { text: 'How many' }),
            FGN.stepper(count, 1, 4, (v) => { count = v; values = Array(count).fill(1); FGN.store.set('diceCount', v); draw(false); })),
          row, total,
          el('div', { class: 'btn-row center' }, el('button', { class: 'btn primary big', text: 'Roll', onClick: roll }))),
        el('div', { class: 'panel', style: { textAlign: 'center' } }, el('h2', { text: 'Coin' }), coin, el('p', { class: 'help', text: 'Tap the coin to flip it.' })));
      draw(false);
    }
  });
})();
