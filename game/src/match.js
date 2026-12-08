(() => {
  'use strict';
  const { TEAMS, PITCH, clamp, vector, distance, choosePass, launchLoftedShot, chooseTeamAction,
    positionForPlayer, updatePlayerStamina, canWinChallenge, advanceBall } = window.Bayline;
  const SHAPE = [[5, 32], [21, 32], [33, 14], [35, 49], [43, 32]];
  const LIMIT = 90;

  class Match {
    constructor(onEvent) {
      this.onEvent = onEvent;
      this.players = TEAMS.flatMap((team, side) => SHAPE.map(([x, y], index) => ({
        side, index, number: team.numbers[index], name: team.names[index],
        homeX: side ? PITCH.width - x : x, homeY: side ? PITCH.depth - y : y,
        x, y, vx: 0, vy: 0, facing: { x: side ? -1 : 1, y: 0 }, stamina: 1, gait: index * 1.3, kickAt: -1,
      })));
      this.preview();
    }

    preview() {
      this.score = [0, 0];
      this.stats = [{ shots: 0, passes: 0, possession: 0 }, { shots: 0, passes: 0, possession: 0 }];
      for (const player of this.players) player.stamina = 1;
      this.elapsed = 0;
      this.time = 0;
      this.recent = [];
      this.goals = [];
      this.selected = this.players[4];
      this.kickoff(0);
      this.phase = 'title';
      this.selected.x = 49;
      this.selected.y = 28;
      this.ball.x = 52;
      this.ball.y = 29;
      this.ball.holder = null;
    }

    start() {
      this.preview();
      this.kickoff(0);
      this.record('KICKOFF', 'Breakwater open the match.');
    }

    kickoff(side) {
      this.phase = 'kickoff';
      this.phaseTime = 1.55;
      this.charge = 0;
      this.charging = false;
      this.actionLock = 0;
      this.claimLock = 0;
      this.brainTimer = 0;
      this.celebration = null;
      this.tactic = null;
      this.pressing = null;
      this.sequenceSide = side;
      this.sequencePasses = 0;
      for (const player of this.players) {
        player.x = player.homeX;
        player.y = player.homeY;
        player.vx = 0;
        player.vy = 0;
        player.facing = { x: player.side ? -1 : 1, y: 0 };
        player.cooldown = 0;
        player.kickAt = -1;
      }
      const taker = this.players[side * 5 + 4];
      taker.x = 52 - taker.facing.x * 2.1;
      taker.cooldown = .82;
      this.selected = this.players[4];
      this.ball = { x: 52, y: 32, z: 0, vx: 0, vy: 0, vz: 0, holder: taker, last: taker, trail: [], roll: 0 };
    }

    record(label, detail, side) {
      this.recent.unshift({ label, detail, side, minute: Math.floor(this.elapsed) });
      this.recent.length = Math.min(this.recent.length, 3);
      this.onEvent?.(label, side);
    }

    switchPlayer() {
      if (this.phase !== 'live') return;
      const { holder } = this.ball;
      if (holder?.side === 0) {
        this.selected = holder;
        return;
      }
      const closest = this.players.filter(player => player.side === 0 && player.index > 0 && player !== this.selected);
      this.selected = closest.sort((a, b) => distance(a, this.ball) - distance(b, this.ball))[0];
    }

    beginShot() {
      if (this.phase === 'live' && this.ball.holder === this.selected) this.charging = true;
    }

    fireShot(aim) {
      if (this.phase !== 'live') return;
      if (this.ball.holder !== this.selected) {
        this.press();
        return;
      }
      this.shoot(this.selected, this.charge, aim);
      this.charging = false;
      this.charge = 0;
    }

    playPass(aim) {
      if (this.phase !== 'live') return;
      if (this.ball.holder !== this.selected) {
        this.press();
        return;
      }
      this.pass(this.selected, aim);
    }

    press() {
      if (this.actionLock > 0) return;
      const player = this.selected;
      const holder = this.ball.holder;
      this.actionLock = 0.44;
      player.stamina = Math.max(0, player.stamina - 0.075);
      this.tactic = { name: 'PRESS', player, until: this.time + 0.72 };
      if (holder && holder.side !== player.side && distance(player, holder) < 4.5 && holder.cooldown <= 0) {
        this.claim(player);
        this.record('TACKLE', `${player.name} wins the ball.`, 0);
      } else {
        player.vx += player.facing.x * 13;
        player.vy += player.facing.y * 13;
      }
    }

    pass(player, aim) {
      const { receiver, x, y, through, speed } = choosePass(this.players, player, aim);
      const start = { x: this.ball.x, y: this.ball.y };
      this.kick(player, x, y, speed, through ? 3.6 : 2.3);
      this.stats[player.side].passes++;
      this.sequencePasses++;
      if (player.side === 0) this.selected = receiver;
      this.tactic = { name: through ? 'THROUGH BALL' : 'PASS', player, target: receiver, start, end: { x, y }, until: this.time + 1.12 };
      this.onEvent?.('PASS', player.side);
    }

    shoot(player, charge, aim) {
      const flight = launchLoftedShot(this.players, player, charge, aim);
      this.kick(player, flight.x, flight.y, flight.speed, flight.lift);
      this.stats[player.side].shots++;
      this.tactic = { name: charge > 0.55 ? 'LIFTED SHOT' : 'SHOT', player, power: charge, until: this.time + 0.88 };
      this.record('SHOT', `${player.name} goes for goal.`, player.side);
    }

    kick(player, x, y, speed, lift) {
      const direction = vector(x - this.ball.x, y - this.ball.y);
      Object.assign(this.ball, { holder: null, last: player, vx: direction.x * speed, vy: direction.y * speed, vz: lift, z: 0.3 });
      this.ball.trail = [{ x: this.ball.x, y: this.ball.y, z: 0.3 }];
      this.claimLock = 0.17;
      player.cooldown = 0.38;
      player.kickAt = this.time;
      player.kickDirection = direction;
    }

    claim(player) {
      const changed = this.ball.last?.side !== player.side;
      if (player.side !== this.sequenceSide) {
        this.sequenceSide = player.side;
        this.sequencePasses = 0;
      }
      Object.assign(this.ball, { holder: player, last: player, vx: 0, vy: 0, z: 0, vz: 0 });
      player.cooldown = 0.5;
      this.brainTimer = 0.54;
      if (player.side === 0 && player.index !== 0) this.selected = player;
      if (changed && player.index === 0) this.record('SAVE', `${player.name} gathers the ball.`, player.side);
    }

    tick(dt, controls) {
      this.time += dt;
      if (this.phase === 'title' || this.phase === 'full') return;
      if (this.phase !== 'live') {
        this.phaseTime -= dt;
        if (this.phaseTime > 0) return;
        if (this.phase === 'kickoff') {
          this.phase = 'live';
          this.onEvent?.('WHISTLE');
        } else if (this.elapsed >= LIMIT) this.finish();
        else this.kickoff(1 - this.celebration.side);
        return;
      }
      this.elapsed = Math.min(LIMIT, this.elapsed + dt);
      this.actionLock -= dt;
      this.claimLock -= dt;
      this.brainTimer -= dt;
      if (this.charging && this.ball.holder !== this.selected) {
        this.charging = false;
        this.charge = 0;
      }
      if (this.charging) this.charge = Math.min(1, this.charge + dt * 1.8);
      this.moveTeams(dt, controls);
      advanceBall(this, dt);
      if (this.elapsed >= LIMIT && this.phase === 'live') this.finish();
    }

    moveTeams(dt, controls) {
      const lead = [0, 1].map(side => this.players.filter(p => p.side === side && p.index > 0 && p !== this.selected)
        .reduce((best, player) => distance(player, this.ball) < distance(best, this.ball) ? player : best));
      for (const player of this.players) {
        player.cooldown -= dt;
        if (player === this.selected) {
          const direction = controls.direction;
          const sprint = controls.sprint && player.stamina > 0.05 && Math.hypot(direction.x, direction.y) > 0;
          const speed = this.ball.holder === player ? 15.5 : 18;
          updatePlayerStamina(player, dt, sprint);
          this.move(player, direction, speed + (sprint ? 9 : 0), dt);
        } else {
          const receiving = !this.ball.holder && this.tactic?.until > this.time && this.tactic.target === player;
          const target = positionForPlayer(player, lead[player.side], this.ball, this.players, receiving);
          updatePlayerStamina(player, dt, target.pressing);
          const direction = vector(target.x - player.x, target.y - player.y);
          const speed = Math.min(target.speed, distance(player, target) * 4.3);
          this.move(player, direction, speed, dt);
        }
      }
      this.resolvePlayers();
      this.coach(lead);
    }

    move(player, direction, speed, dt) {
      const response = Math.min(1, dt * 10);
      player.vx += (direction.x * speed - player.vx) * response;
      player.vy += (direction.y * speed - player.vy) * response;
      player.x = clamp(player.x + player.vx * dt, 1.8, 102.2);
      player.y = clamp(player.y + player.vy * dt, 1.5, 62.5);
      if (speed > 2 && (direction.x || direction.y)) player.facing = direction;
      player.gait += Math.hypot(player.vx, player.vy) * dt * 0.8;
    }

    resolvePlayers() {
      for (let i = 0; i < this.players.length; i++) {
        const first = this.players[i];
        for (const second of this.players.slice(i + 1)) {
          const gap = distance(first, second);
          if (gap >= 2.45 || gap < 0.01) continue;
          const shift = (2.45 - gap) / (2 * gap);
          const dx = (first.x - second.x) * shift;
          const dy = (first.y - second.y) * shift;
          first.x += dx;
          first.y += dy;
          second.x -= dx;
          second.y -= dy;
        }
      }
    }

    coach(lead) {
      const holder = this.ball.holder;
      if (!holder) return;
      const challenger = lead[1 - holder.side];
      if (this.applyPress(holder, challenger)) return;
      if (holder === this.selected || this.brainTimer > 0) return;
      this.brainTimer = .32;
      const action = chooseTeamAction(holder, challenger, this.sequencePasses);
      if (action === 'pass') this.pass(holder);
      if (action === 'shoot') this.shoot(holder, .54 + (holder.index % 3) * .095);
    }

    applyPress(holder, challenger) {
      const approach = vector(holder.x - challenger.x, holder.y - challenger.y);
      const closing = approach.x * challenger.vx + approach.y * challenger.vy;
      const gap = distance(holder, challenger);
      if (closing > 3 && gap < 11) this.pressing = { challenger, until: this.time + 0.55 };
      if (canWinChallenge(holder, challenger, gap, closing)) {
        challenger.stamina = Math.max(0, challenger.stamina - 0.075);
        this.claim(challenger);
        this.onEvent?.('TACKLE', challenger.side);
        return true;
      }
      return false;
    }

    goal(side, scorer) {
      this.score[side]++;
      this.phase = 'goal';
      this.phaseTime = 3.45;
      this.celebration = { side, scorer: scorer?.name ?? 'The ball', ownGoal: scorer?.side !== side, start: this.time };
      this.goals.push({ side, scorer: this.celebration.scorer, ownGoal: this.celebration.ownGoal, minute: Math.max(1, Math.ceil(this.elapsed)) });
      this.record('GOAL', `${this.celebration.scorer} • ${this.celebration.ownGoal ? 'Own goal' : TEAMS[side].name}`, side);
    }

    finish() {
      this.phase = 'full';
      this.finishedAt = this.time;
      this.charging = false;
      this.charge = 0;
      this.record('FULL TIME', 'The final whistle at Tideglass Park.');
    }

    get winner() {
      return this.score[0] === this.score[1] ? null : Number(this.score[1] > this.score[0]);
    }

    get clock() {
      const seconds = Math.floor(this.elapsed * 60 + 0.0001);
      return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    }
  }

  window.Bayline.Match = Match;
})();
