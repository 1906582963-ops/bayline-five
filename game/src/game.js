(() => {
  'use strict';
  const { Controls, Match, Stadium, StadiumSound, TEAMS } = window.Bayline;
  const PHASES = { title: 'PRE-MATCH', kickoff: 'KICKOFF', live: 'LIVE', goal: 'GOAL', full: 'FULL TIME' };
  const byId = id => document.getElementById(id);
  const canvas = byId('pitch');
  const stage = byId('stadium');
  const stadium = new Stadium(canvas);
  const sound = new StadiumSound();
  const match = new Match(event => sound.event(event));
  const controls = new Controls(canvas, stadium, {
    start,
    charge: () => match.beginShot(),
    shoot: aim => match.fireShot(aim),
    pass: aim => match.playPass(aim),
    switchPlayer: () => match.switchPlayer(),
    cancel: () => { match.charging = false; match.charge = 0; },
  });
  const elements = Object.fromEntries([
    'clock', 'phase', 'home-score', 'away-score', 'intro', 'kickoff-notice', 'goal-banner', 'goal-club', 'scorer',
    'result', 'outcome', 'final-score', 'home-shots', 'away-shots', 'home-possession', 'away-possession',
    'possession', 'commentary', 'player-number', 'player-name', 'stamina',
  ].map(id => [id, byId(id)]));

  function start() {
    if (match.phase !== 'title' && match.phase !== 'full') return;
    sound.unlock();
    if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    controls.clear();
    match.start();
  }

  const text = (key, value) => {
    const string = String(value);
    if (elements[key].textContent !== string) elements[key].textContent = string;
  };

  function renderPhase(phase) {
    stage.dataset.phase = phase;
    elements.intro.hidden = phase !== 'title';
    elements['kickoff-notice'].hidden = phase !== 'kickoff';
    elements['goal-banner'].hidden = phase !== 'goal';
    elements.result.hidden = phase !== 'full';
    text('phase', PHASES[phase]);
    if (phase === 'goal') {
      const { side, scorer, ownGoal } = match.celebration;
      elements['goal-banner'].dataset.side = side;
      text('goal-club', TEAMS[side].name);
      text('scorer', `${scorer} · ${Math.max(1, Math.ceil(match.elapsed))}′${ownGoal ? ' · OWN GOAL' : ''}`);
    }
    if (phase === 'full') {
      const [home, away] = match.score;
      const [homeStats, awayStats] = match.stats;
      const secs = homeStats.possession + awayStats.possession;
      const possession = secs ? Math.round(100 * homeStats.possession / secs) : 50;
      text('outcome', match.winner === null ? 'Match drawn' : `${TEAMS[match.winner].name} win`);
      const colon = document.createElement('span');
      colon.textContent = ':';
      const awayTotal = document.createElement('b');
      awayTotal.textContent = away;
      elements['final-score'].replaceChildren(`${home} `, colon, ' ', awayTotal);
      text('home-shots', homeStats.shots);
      text('away-shots', awayStats.shots);
      text('home-possession', `${possession}%`);
      text('away-possession', `${100 - possession}%`);
    }
  }

  function renderHud() {
    if (stage.dataset.phase !== match.phase) renderPhase(match.phase);
    text('clock', match.clock);
    text('home-score', match.score[0]);
    text('away-score', match.score[1]);
    const holder = match.ball.holder;
    const side = holder?.side ?? 'loose';
    elements.possession.dataset.side = match.phase === 'title' ? 0 : side;
    let ballStatus = holder ? `${TEAMS[side].name.toUpperCase()} ON BALL` : 'LOOSE BALL';
    if (match.phase === 'title') ballStatus = 'BREAKWATER · YOU';
    if (match.phase === 'goal') {
      elements.possession.dataset.side = match.celebration.side;
      ballStatus = `${TEAMS[match.celebration.side].short} GOAL`;
    }
    if (match.phase === 'full') ballStatus = 'FINAL SCORE';
    text('possession', ballStatus);
    const event = match.recent[0];
    if (event) text('commentary', event.detail);
    text('player-number', match.selected.number);
    text('player-name', match.selected.name.toUpperCase());
    elements.stamina.style.transform = `scaleX(${match.selected.stamina.toFixed(3)})`;
    elements.stamina.parentElement.setAttribute('aria-valuenow', String(Math.round(match.selected.stamina * 100)));
  }

  byId('kickoff').addEventListener('click', start);
  byId('rematch').addEventListener('click', start);
  byId('sound').addEventListener('click', event => {
    sound.enabled = !sound.enabled;
    if (sound.enabled) sound.unlock();
    else sound.context?.suspend().catch(() => {});
    event.currentTarget.textContent = sound.enabled ? 'Sound on' : 'Sound off';
    event.currentTarget.setAttribute('aria-pressed', String(!sound.enabled));
    event.currentTarget.blur();
  });
  byId('mouse').addEventListener('click', event => {
    controls.pointerMode = !controls.pointerMode;
    controls.pointer = null;
    event.currentTarget.textContent = `Pointer move ${controls.pointerMode ? 'on' : 'off'}`;
    event.currentTarget.setAttribute('aria-pressed', String(controls.pointerMode));
    event.currentTarget.blur();
  });

  let last = performance.now();
  let bank = 0;
  const step = 1 / 100;
  function frame(now) {
    bank += Math.min(.08, (now - last) / 1000);
    last = now;
    while (bank >= step) {
      match.tick(step, controls.sample(match.selected));
      bank -= step;
    }
    stadium.draw(match, controls.pointerShot ? controls.pointer : null);
    renderHud();
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) controls.clear();
    last = performance.now();
    bank = 0;
  });

  requestAnimationFrame(frame);
})();
