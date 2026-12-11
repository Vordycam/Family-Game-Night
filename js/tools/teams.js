/* Team Maker — type names, pick how many teams, shuffle. Saves to the shared scoreboard. */
(function () {
  const el = FGN.el;
  const TEAM_NAMES = ['Reindeer', 'Snowflakes', 'Elves', 'Gingerbreads', 'Penguins', 'Snowmen', 'Candy Canes', 'Jingle Bells'];
  FGN.register('teams', {
    title: 'Team Maker',
    render(root) {
      let count = 2;
      const input = el('textarea', { class: 'input', id: 'team-names', 'aria-label': 'Player names, one per line', placeholder: 'One name per line\nMom\nDad\nLola\n…' });
      input.value = FGN.store.get('names', []).join('\n');
      const out = el('div');
      let made = null;
      function shuffleTeams() {
        const names = input.value.split('\n').map((s) => s.trim()).filter(Boolean);
        if (names.length < 2) return FGN.toast('Add at least two names');
        FGN.store.set('names', names);
        const shuffled = FGN.shuffle(names); const k = Math.min(count, names.length);
        made = Array.from({ length: k }, (_, i) => ({ name: TEAM_NAMES[i], members: shuffled.filter((_, j) => j % k === i) }));
        FGN.sound.play('correct');
        out.innerHTML = '';
        out.append(el('div', { class: 'panel' }, el('h2', { text: 'Your teams' }),
          made.map((t, i) => el('div', { class: 'team-row', style: { flexDirection: 'column', alignItems: 'flex-start' } },
            el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, el('span', { class: 'team-dot', style: { background: FGN.teamColors[i] } }), el('strong', { text: t.name })),
            el('div', { class: 'help', text: t.members.join(', ') }))),
          el('div', { class: 'btn-row stack' },
            el('button', { class: 'btn primary big', text: 'Use these teams for scoring', onClick: () => {
              FGN.teams.set(made.map((t, i) => ({ name: t.name, score: 0, color: FGN.teamColors[i % FGN.teamColors.length], members: t.members })));
              FGN.toast('Teams saved'); FGN.go('scoreboard');
            } }),
            el('button', { class: 'btn ghost', text: 'Shuffle again', onClick: shuffleTeams }))));
        out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      root.append(
        el('div', { class: 'panel' },
          el('label', { class: 'field', for: 'team-names', text: 'Who is playing?' }), input,
          el('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', marginTop: '14px', flexWrap: 'wrap' } },
            el('strong', { text: 'Number of teams' }), FGN.stepper(count, 2, 8, (v) => { count = v; })),
          el('div', { class: 'btn-row stack' }, el('button', { class: 'btn primary big', text: 'Make teams', onClick: shuffleTeams })),
          el('p', { class: 'help', text: 'Prefer to pick your own teams? Go to the Scoreboard and add them by name.' })),
        out);
    }
  });
})();
