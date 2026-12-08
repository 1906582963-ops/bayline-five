(() => {
  'use strict';
  const { TEAMS, PITCH } = window.Bayline;
  const PHASES = { title: 'PRE-MATCH', kickoff: 'KICKOFF', live: 'LIVE', goal: 'GOAL', full: 'FULL TIME' };

  class Scoreboard {
    constructor() {
      this.stage = document.getElementById('stadium');
      this.radar = document.getElementById('radar').getContext('2d');
      this.elements = Object.fromEntries([
        'clock', 'phase', 'home-score', 'away-score', 'intro', 'kickoff-notice', 'goal-banner', 'goal-club', 'scorer',
        'result', 'outcome', 'final-score', 'home-shots', 'away-shots', 'home-passes', 'away-passes',
        'home-possession', 'away-possession', 'possession-share', 'goal-log', 'possession', 'commentary', 'player-number', 'player-name', 'stamina', 'power', 'power-value', 'control-dock',
      ].map(id => [id, document.getElementById(id)]));
    }

    text(key, value) {
      const string = String(value);
      if (this.elements[key].textContent !== string) this.elements[key].textContent = string;
    }

    renderPhase(match) {
      const { phase, celebration } = match;
      const el = this.elements;
      this.stage.dataset.phase = phase;
      el.intro.hidden = phase !== 'title';
      el['kickoff-notice'].hidden = phase !== 'kickoff';
      el['goal-banner'].hidden = phase !== 'goal';
      el.result.hidden = phase !== 'full';
      el['control-dock'].dataset.phase = phase;
      this.text('phase', PHASES[phase]);
      if (phase === 'goal') {
        el['goal-banner'].dataset.side = celebration.side;
        this.text('goal-club', TEAMS[celebration.side].name);
        const minute = Math.max(1, Math.ceil(match.elapsed));
        this.text('scorer', `${celebration.scorer} · ${minute}′${celebration.ownGoal ? ' · OWN GOAL' : ''}`);
      }
      if (phase === 'full') this.renderResult(match);
    }

    renderResult(match) {
      const [home, away] = match.score;
      const [homeStats, awayStats] = match.stats;
      const secs = homeStats.possession + awayStats.possession;
      const possession = secs ? Math.round(100 * homeStats.possession / secs) : 50;
      this.text('outcome', match.winner === null ? 'Match drawn' : `${TEAMS[match.winner].name} win`);
      const colon = document.createElement('span');
      colon.textContent = ':';
      const awayTotal = document.createElement('b');
      awayTotal.textContent = away;
      this.elements['final-score'].replaceChildren(`${home} `, colon, ' ', awayTotal);
      this.text('home-shots', homeStats.shots);
      this.text('away-shots', awayStats.shots);
      this.text('home-passes', homeStats.passes);
      this.text('away-passes', awayStats.passes);
      this.text('home-possession', `${possession}%`);
      this.text('away-possession', `${100 - possession}%`);
      this.elements['possession-share'].style.width = `${possession}%`;
      this.elements['goal-log'].hidden = match.goals.length === 0;
      this.text('goal-log', match.goals.slice(-4).map(goal => `${goal.scorer} ${goal.minute}′`).join(' · '));
    }

    renderAction(match) {
      const { phase, tactic, ball: { holder } } = match;
      let side = holder?.side ?? 'loose';
      let title = holder ? `${TEAMS[side].short} ON BALL` : 'LOOSE BALL';
      let detail = match.recent[0]?.detail ?? '90-second match · Play rebounds off the touchlines.';
      if (phase === 'title') { title = 'BREAKWATER · YOU'; side = 0; }
      if (phase === 'goal') { side = match.celebration.side; title = `${TEAMS[side].short} GOAL`; }
      if (phase === 'full') title = 'FINAL SCORE';
      if (phase === 'live' && tactic?.until > match.time) {
        side = tactic.player.side;
        title = tactic.name;
        if (tactic.target) detail = `${tactic.player.name} → ${tactic.target.name}`;
        else if (tactic.name === 'PRESS') detail = `${tactic.player.name} closes down the ball.`;
      } else if (phase === 'live' && match.charging) {
        title = 'CHARGING SHOT';
        detail = 'Release to shoot.';
      }
      this.elements.possession.dataset.side = side;
      this.text('possession', title);
      this.text('commentary', detail);
    }

    renderRadar(match) {
      const ctx = this.radar;
      const { width, height } = ctx.canvas;
      const cx = width / 2;
      const cy = height / 2;
      ctx.fillStyle = '#172e35';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#6f9190';
      ctx.strokeRect(4.5, 4.5, width - 9, height - 9);
      ctx.beginPath();
      ctx.moveTo(cx, 4);
      ctx.lineTo(cx, height - 4);
      ctx.moveTo(cx + 7, cy);
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.stroke();
      const mark = (point, radius, color) => {
        ctx.beginPath();
        ctx.arc(5 + point.x * (width - 10) / PITCH.width, 5 + point.y * (height - 10) / PITCH.depth, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      };
      mark(match.selected, 4.3, '#edfc7b');
      for (const player of match.players) mark(player, 2.3, TEAMS[player.side].accent);
      mark(match.ball, 1.9, '#fff5e1');
    }

    render(match) {
      if (this.stage.dataset.phase !== match.phase) this.renderPhase(match);
      this.text('clock', match.clock);
      this.text('home-score', match.score[0]);
      this.text('away-score', match.score[1]);
      this.renderAction(match);
      this.text('player-number', match.selected.number);
      this.text('player-name', match.selected.name.toUpperCase());
      const stamina = match.selected.stamina;
      this.elements.stamina.style.transform = `scaleX(${stamina.toFixed(3)})`;
      this.elements.stamina.style.backgroundColor = stamina > .65 ? '#dcff7d' : stamina > .34 ? '#ffd065' : '#ff7762';
      this.elements.stamina.parentElement.setAttribute('aria-valuenow', String(Math.round(stamina * 100)));
      const lastPower = match.tactic?.until > match.time ? match.tactic.power : 0;
      const power = match.charging ? match.charge : lastPower ?? 0;
      this.elements.power.style.transform = `scaleX(${power.toFixed(3)})`;
      this.text('power-value', `${Math.round(power * 100)}%`);
      this.renderRadar(match);
    }
  }

  window.Bayline.Scoreboard = Scoreboard;
})();
