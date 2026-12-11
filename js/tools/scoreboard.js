/* Scoreboard — shared team scores for the whole evening. */
(function () {
  const el = FGN.el;
  FGN.register('scoreboard', {
    title: 'Scoreboard',
    render(root) {
      const list = el('div');
      const addInput = el('input', { class: 'input', type: 'text', placeholder: 'Team name', 'aria-label': 'New team name', style: { flex: '1' } });
      function draw() {
        const teams = FGN.teams.get();
        list.innerHTML = '';
        if (!teams.length) list.append(el('p', { class: 'help', text: 'No teams yet. Add a team below, or use Team Maker to shuffle players.' }));
        const top = Math.max(0, ...teams.map((t) => t.score));
        teams.forEach((t, i) => list.append(el('div', { class: 'team-row' },
          el('span', { class: 'team-dot', style: { background: t.color } }),
          el('span', { class: 'name', text: (t.score === top && top > 0 ? '👑 ' : '') + t.name, onClick: () => rename(i) }),
          el('button', { class: 'btn small', 'aria-label': 'Minus one', text: '−', onClick: () => { FGN.teams.award(i, -1); FGN.sound.play('pass'); draw(); } }),
          el('span', { class: 'score', text: t.score }),
          el('button', { class: 'btn small primary', 'aria-label': 'Plus one', text: '+1', onClick: () => { FGN.teams.award(i, 1); FGN.sound.play('tick'); draw(); } }),
          el('button', { class: 'btn small gold', 'aria-label': 'Plus five', text: '+5', onClick: () => { FGN.teams.award(i, 5); FGN.sound.play('correct'); draw(); } }))));
      }
      function rename(i) {
        const teams = FGN.teams.get();
        const field = el('input', { class: 'input', type: 'text', value: teams[i].name, 'aria-label': 'Team name' });
        const saveName = () => { teams[i].name = field.value.trim() || teams[i].name; FGN.teams.set(teams); draw(); };
        const dlg = FGN.modal({ title: 'Team name', body: field, actions: [
          { label: 'Remove team', kind: 'danger', onClick: () => { teams.splice(i, 1); FGN.teams.set(teams); draw(); } },
          { label: 'Save', kind: 'primary', onClick: saveName }] });
        field.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveName(); dlg.close(); } });
        setTimeout(() => field.select(), 50);
      }
      function add() { const n = addInput.value.trim(); if (!n) return; FGN.teams.add(n); addInput.value = ''; FGN.sound.play('click'); draw(); }
      addInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
      root.append(
        el('div', { class: 'panel' }, list,
          el('div', { style: { display: 'flex', gap: '8px', marginTop: '12px' } }, addInput, el('button', { class: 'btn primary', text: 'Add', onClick: add })),
          el('p', { class: 'help', style: { marginTop: '10px' }, text: 'Tap a team name to rename or remove it. Games add points here automatically.' })),
        el('div', { class: 'btn-row' },
          el('button', { class: 'btn gold', text: '🏆 Crown the winner', onClick: () => {
            const teams = FGN.teams.get(); if (!teams.length) return;
            const top = Math.max(...teams.map((t) => t.score)); const w = teams.filter((t) => t.score === top);
            FGN.celebrate(200);
            FGN.modal({ title: w.length > 1 ? "It's a tie!" : 'And the winner is…', body: el('div', { class: 'big-word', style: { textAlign: 'center' }, text: w.map((t) => t.name).join(' & ') }), actions: [{ label: 'Hooray!', kind: 'primary' }] });
          } }),
          el('button', { class: 'btn ghost', text: 'Reset scores', onClick: async () => { if (await FGN.confirm('Reset scores?', 'All teams go back to zero.')) { FGN.teams.resetScores(); draw(); } } }),
          el('button', { class: 'btn ghost', text: 'Team Maker', onClick: () => FGN.go('teams') })));
      draw();
    }
  });
})();
