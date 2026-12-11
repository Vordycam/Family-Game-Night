(function () {
  const el = FGN.el;
  const groups = [
    { title: 'Party games · everyone plays', items: [
      { id: 'actout', emoji: '🎭', name: 'Act It Out', sub: 'Charades · 3+ players', tint: 'red' },
      { id: 'draw', emoji: '🎨', name: 'Draw & Guess', sub: 'Sketch it · 3+ players', tint: 'blue' },
      { id: 'trivia', emoji: '🧠', name: 'Trivia', sub: 'Quiz · any size', tint: 'purple' },
      { id: 'wyr', emoji: '🤔', name: 'Would You Rather', sub: 'Pick a side · any size', tint: 'gold' },
      { id: 'bingo', emoji: '🎱', name: 'Bingo', sub: 'Caller + printable cards', tint: 'green' }
    ] },
    { title: 'Two-player classics', items: [
      { id: 'tictactoe', emoji: '❌', name: 'Tic-Tac-Toe', sub: '2 players or vs phone', tint: 'orange' },
      { id: 'connect4', emoji: '🔴', name: 'Four in a Row', sub: '2 players or vs phone', tint: 'blue' },
      { id: 'memory', emoji: '🃏', name: 'Memory Match', sub: '1 to 4 players', tint: 'green' }
    ] },
    { title: 'Party tools', items: [
      { id: 'spinner', emoji: '🎡', name: 'Spin the Wheel', sub: 'Who goes first?', tint: 'gold' },
      { id: 'teams', emoji: '👨‍👩‍👧‍👦', name: 'Team Maker', sub: 'Shuffle into teams', tint: 'purple' },
      { id: 'scoreboard', emoji: '🏆', name: 'Scoreboard', sub: 'Keep score all night', tint: 'red' },
      { id: 'timer', emoji: '⏱️', name: 'Timer', sub: 'With a buzzer', tint: 'orange' },
      { id: 'dice', emoji: '🎲', name: 'Dice & Coin', sub: 'Roll or flip', tint: 'green' }
    ] }
  ];
  FGN.register('home', {
    title: 'Family Game Night',
    render(root) {
      root.append(el('div', { class: 'hero' },
        el('span', { class: 'emoji', 'aria-hidden': 'true', text: '🎉' }),
        el('h1', { text: 'Family Game Night' }),
        el('p', { text: 'Pass-the-phone games for every age. No internet needed.' })));
      groups.forEach((g) => {
        root.append(el('h2', { class: 'section-title', text: g.title }));
        root.append(el('div', { class: 'card-grid' }, g.items.map((it) => el('button', {
          class: 'game-card tint-' + it.tint, onClick: () => { FGN.sound.play('click'); FGN.go(it.id); } },
          el('span', { class: 'emoji', 'aria-hidden': 'true', text: it.emoji }), el('strong', { text: it.name }), el('small', { text: it.sub })))));
      });
      const teams = FGN.teams.get();
      if (teams.length) {
        root.append(el('h2', { class: 'section-title', text: 'Tonight\'s teams' }), FGN.teamsSummary());
      }
    }
  });
})();
