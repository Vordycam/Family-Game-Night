/* Timer — big digits and a buzzer. Handy for any game at the table. */
(function () {
  const el = FGN.el;
  let timer = null;
  FGN.register('timer', {
    title: 'Timer',
    destroy() { if (timer) timer.stop(); timer = null; FGN.keepAwake(false); },
    render(root) {
      let total = FGN.store.get('timerSecs', 60), left = total, running = false;
      const disp = el('div', { class: 'timer-display', 'aria-live': 'off', text: FGN.fmtTime(left) });
      const startBtn = el('button', { class: 'btn primary big', text: 'Start', onClick: toggle });
      function render() { disp.textContent = FGN.fmtTime(left); disp.classList.toggle('urgent', running && left <= 5 && left > 0); disp.classList.toggle('done', left === 0); startBtn.textContent = running ? 'Pause' : (left === 0 ? 'Restart' : (left === total ? 'Start' : 'Resume')); }
      function toggle() {
        FGN.sound.unlock();
        if (running) { timer.stop(); timer = null; running = false; FGN.keepAwake(false); return render(); }
        if (left === 0) left = total;
        running = true; FGN.keepAwake(true);
        timer = FGN.countdown(left, {
          onTick: (s) => { left = s; render(); if (s <= 5 && s > 0) FGN.sound.play('tick'); },
          onDone: () => { running = false; timer = null; FGN.keepAwake(false); FGN.sound.play('buzzer'); setTimeout(() => FGN.sound.play('buzzer'), 600); render(); }
        });
        render();
      }
      function setTotal(s) { if (timer) { timer.stop(); timer = null; } running = false; total = s; left = s; FGN.store.set('timerSecs', s); render(); }
      root.append(disp,
        el('div', { class: 'btn-row center' }, startBtn, el('button', { class: 'btn ghost big', text: 'Reset', onClick: () => setTotal(total) })),
        el('div', { class: 'panel' }, el('h3', { text: 'Quick set' }),
          FGN.chipGroup([{ id: 30, name: '30 s' }, { id: 60, name: '1 min' }, { id: 90, name: '90 s' }, { id: 120, name: '2 min' }, { id: 300, name: '5 min' }, { id: 600, name: '10 min' }], { selected: [total], onChange: (v) => setTotal(v[0]) }),
          el('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' } }, el('strong', { text: 'Adjust' }),
            el('button', { class: 'btn small', text: '−10 s', onClick: () => setTotal(Math.max(5, total - 10)) }),
            el('button', { class: 'btn small', text: '+10 s', onClick: () => setTotal(total + 10) }),
            el('button', { class: 'btn small', text: '+1 min', onClick: () => setTotal(total + 60) }))));
      render();
    }
  });
})();
