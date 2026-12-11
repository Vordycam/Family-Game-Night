/* Spin the Wheel — who goes first, who does the dishes, which game is next. */
(function () {
  const el = FGN.el;
  let raf = null;
  FGN.register('spinner', {
    title: 'Spin the Wheel',
    destroy() { cancelAnimationFrame(raf); },
    render(root) {
      const saved = FGN.store.get('names', []);
      const teams = FGN.teams.get().map((t) => t.name);
      let names = saved.length ? saved : (teams.length ? teams : ['Mom', 'Dad', 'Grandma', 'Grandpa', 'Kids']);
      const canvas = el('canvas', { width: 600, height: 600, 'aria-label': 'Spinning wheel' });
      const result = el('div', { class: 'wheel-result', 'aria-live': 'polite' });
      const input = el('textarea', { class: 'input', 'aria-label': 'Names, one per line' });
      input.value = names.join('\n');
      const colors = ['#cf4540', '#2e6cb4', '#1e6f4b', '#e9b949', '#7a4fb3', '#e2792b', '#13a3a3', '#d6499a'];
      let angle = 0, spinning = false;
      function draw() {
        const cx = canvas.getContext('2d'); const n = names.length; const r = 290;
        cx.clearRect(0, 0, 600, 600); cx.save(); cx.translate(300, 300); cx.rotate(angle);
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
          cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, r, a0, a1); cx.closePath(); cx.fillStyle = colors[i % colors.length]; cx.fill();
          cx.strokeStyle = 'rgba(255,255,255,0.6)'; cx.lineWidth = 3; cx.stroke();
          cx.save(); cx.rotate((a0 + a1) / 2); cx.textAlign = 'right'; cx.fillStyle = '#fff'; cx.font = `bold ${n > 8 ? 22 : 30}px -apple-system, Segoe UI, Roboto, sans-serif`;
          cx.shadowColor = 'rgba(0,0,0,0.3)'; cx.shadowBlur = 4;
          let label = names[i]; while (cx.measureText(label).width > r - 70 && label.length > 2) label = label.slice(0, -2) + '…';
          cx.fillText(label, r - 24, 10); cx.restore();
        }
        cx.restore();
        cx.beginPath(); cx.arc(300, 300, 34, 0, Math.PI * 2); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = '#333'; cx.lineWidth = 3; cx.stroke();
      }
      function spin() {
        if (spinning) return;
        if (names.length < 2) return FGN.toast('Add at least two names to the wheel');
        spinning = true; result.textContent = ''; FGN.sound.unlock();
        const start = angle, total = Math.PI * 2 * (4 + Math.random() * 3) + Math.random() * Math.PI * 2, dur = 4200 + Math.random() * 800, t0 = performance.now();
        let lastIdx = -1;
        function frame(now) {
          const t = Math.min(1, (now - t0) / dur); const ease = 1 - Math.pow(1 - t, 3);
          angle = start + total * ease; draw();
          const idx = current(); if (idx !== lastIdx) { FGN.sound.play('spin'); lastIdx = idx; }
          if (t < 1) raf = requestAnimationFrame(frame); else { spinning = false; result.textContent = names[current()]; FGN.celebrate(60); }
        }
        raf = requestAnimationFrame(frame);
      }
      function current() {
        // Pointer sits at the top (angle -90°). Find which slice is under it.
        const n = names.length; const a = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        return Math.floor(a / (Math.PI * 2 / n));
      }
      input.addEventListener('input', () => { names = input.value.split('\n').map((s) => s.trim()).filter(Boolean); if (names.length) { FGN.store.set('names', names); angle = 0; draw(); } });
      root.append(
        el('div', { class: 'wheel-wrap' }, el('div', { class: 'pointer', 'aria-hidden': 'true' }), canvas),
        result,
        el('div', { class: 'btn-row center' }, el('button', { class: 'btn primary big', text: 'Spin!', onClick: spin })),
        el('div', { class: 'panel' }, el('label', { class: 'field', for: 'spin-names', text: 'Names on the wheel (one per line)' }), input,
          el('p', { class: 'help', style: { marginTop: '8px' }, text: 'Tip: put game names on the wheel to decide what to play next.' })));
      input.id = 'spin-names';
      draw();
    }
  });
})();
