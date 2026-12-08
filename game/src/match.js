(() => {
  'use strict';
  const Bayline = window.Bayline = window.Bayline || {};
  const PITCH = { width: 104, depth: 64, goalTop: 23, goalBottom: 41, bar: 5.8 };
  const TEAMS = [
    { name: 'Breakwater', short: 'BRK', color: '#e54d3b', light: '#fff0cb', dark: '#8f2c42', accent: '#ff8a72', numbers: [1, 3, 6, 8, 11], names: ['Vale', 'Rios', 'Quay', 'Reed', 'Cove'] },
    { name: 'Lantern Athletic', short: 'LNT', color: '#3470de', light: '#ffe075', dark: '#223f81', accent: '#84adff', numbers: [1, 4, 5, 9, 10], names: ['Ember', 'Lumen', 'Wick', 'Flint', 'Halo'] },
  ];
  const SHAPE = [[5, 32], [21, 32], [33, 14], [35, 49], [43, 32]];
  const LIMIT = 90;
  const clamp = (n, a, b) => Math.min(Math.max(n, a), b);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const vector = (x, y) => {
    const length = Math.hypot(x, y);
    return length > 0.001 ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  };

  class Match {
    constructor(onEvent) {
      this.onEvent = onEvent;
      this.players = TEAMS.flatMap((team, side) => SHAPE.map(([x, y], index) => ({
        side, index, number: team.numbers[index], name: team.names[index],
        homeX: side ? PITCH.width - x : x, homeY: side ? PITCH.depth - y : y,
        x, y, vx: 0, vy: 0, facing: { x: side ? -1 : 1, y: 0 }, stamina: 1, gait: index * 1.3,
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
      for (const player of this.players) {
        player.x = player.homeX;
        player.y = player.homeY;
        player.vx = 0;
        player.vy = 0;
        player.facing = { x: player.side ? -1 : 1, y: 0 };
        player.cooldown = 0;
      }
      const taker = this.players[side * 5 + 4];
      taker.x = 52 - taker.facing.x * 2.1;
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
      const teammates = this.players.filter(other => other.side === player.side && other !== player && other.index > 0);
      const target = teammates.reduce((best, mate) => {
        const next = aim ? distance(mate, aim) : this.passCost(player, mate);
        return next < best.cost ? { mate, cost: next } : best;
      }, { mate: null, cost: Infinity }).mate;
      const travel = clamp(distance(player, target) / 44, 0.22, 0.68);
      const leadX = clamp(target.x + target.vx * travel + (aim ? clamp(aim.x - target.x, -9, 9) : 0), 3, 101);
      const leadY = clamp(target.y + target.vy * travel + (aim ? clamp(aim.y - target.y, -6, 6) : 0), 3, 61);
      const through = (leadX - player.x) * (player.side ? -1 : 1) > 7;
      const start = { x: this.ball.x, y: this.ball.y };
      this.kick(player, leadX, leadY, 34 + travel * 18, through ? 3.1 : 1.7);
      this.stats[player.side].passes++;
      if (player.side === 0) this.selected = target;
      this.tactic = { name: through ? 'THROUGH BALL' : 'PASS', player, target, start, end: { x: leadX, y: leadY }, until: this.time + 0.95 };
      this.onEvent?.('PASS', player.side);
    }

    passCost(player, target) {
      const direction = vector(target.x - player.x, target.y - player.y);
      const forward = player.side ? -1 : 1;
      const facing = direction.x * player.facing.x + direction.y * player.facing.y;
      const room = Math.min(...this.players.filter(other => other.side !== player.side).map(other => distance(other, target)));
      return distance(player, target) * 0.42 - facing * 8 - direction.x * forward * 5 - Math.min(room, 12) * 0.8;
    }

    shoot(player, charge, aim) {
      const target = this.shotTarget(player, aim);
      const span = Math.hypot(target.x - player.x, target.y - player.y);
      const launch = 45 + charge * 30;
      const loft = clamp(span / launch * 8, 2.5, 7.6) + charge * 2.3;
      this.kick(player, target.x + (player.side ? -1 : 1) * 3, target.y, launch, loft);
      this.stats[player.side].shots++;
      this.tactic = { name: charge > 0.55 ? 'LIFTED SHOT' : 'SHOT', player, until: this.time + 0.88 };
      this.record('SHOT', `${player.name} goes for goal.`, player.side);
    }

    shotTarget(player, aim) {
      const keeper = this.players[player.side ? 0 : 5];
      const farPost = keeper.y > 32 ? 25.8 : 38.2;
      const accurateAim = aim && Math.abs(aim.x - player.x) > 15;
      return { x: player.side ? 0 : PITCH.width, y: accurateAim ? clamp(aim.y, 24.2, 39.8) : farPost };
    }

    kick(player, x, y, speed, lift) {
      const direction = vector(x - this.ball.x, y - this.ball.y);
      Object.assign(this.ball, { holder: null, last: player, vx: direction.x * speed, vy: direction.y * speed, vz: lift, z: 0.3 });
      this.claimLock = 0.17;
      player.cooldown = 0.38;
    }

    claim(player) {
      const changed = this.ball.last?.side !== player.side;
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
      this.moveBall(dt);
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
          player.stamina = clamp(player.stamina + dt * (sprint ? -0.31 : 0.18), 0, 1);
          this.move(player, direction, speed + (sprint ? 9 : 0), dt);
        } else {
          const target = this.positionFor(player, lead[player.side]);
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

    positionFor(player, lead) {
      const ball = this.ball;
      const holder = ball.holder;
      const attacks = holder?.side === player.side;
      const sign = player.side ? -1 : 1;
      const end = player.side ? 104 : 0;
      if (player.index === 0) {
        const close = Math.abs(ball.x - end) < 17;
        const clearance = holder === player ? 10 : close ? 5.5 : 3.5;
        const line = ball.y + ball.vy * Math.min(0.28, Math.abs(ball.x - end) / Math.max(1, Math.abs(ball.vx)));
        return { x: end + sign * clearance, y: clamp(line, 25, 39), speed: close ? 20 : 13 };
      }
      if (holder === player) {
        const marker = this.players.find(other => other.side !== player.side && distance(player, other) < 5.6);
        const lane = marker ? player.y + (marker.y >= player.y ? -10 : 10) : clamp(player.y, 20, 44);
        return { x: player.x + sign * 12, y: clamp(lane, 9, 55), speed: 14 };
      }
      if (lead === player && !attacks) {
        return { x: clamp(ball.x + ball.vx * 0.12, 2, 102), y: clamp(ball.y + ball.vy * 0.12, 2, 62), speed: 17 };
      }
      const drift = (ball.x - 52) * (attacks ? 0.61 : 0.46);
      const push = attacks ? sign * (player.index === 1 ? 5 : 16) : 0;
      return {
        x: clamp(player.homeX + drift + push, 9, 95),
        y: clamp(player.homeY + (ball.y - 32) * 0.31, 6, 58),
        speed: attacks ? 15 : 14,
      };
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
      const approach = vector(holder.x - challenger.x, holder.y - challenger.y);
      const closing = approach.x * challenger.vx + approach.y * challenger.vy;
      const gap = distance(holder, challenger);
      if (closing > 3 && gap < 11) this.pressing = { challenger, until: this.time + 0.55 };
      if (holder.cooldown <= 0 && challenger.cooldown <= 0 && gap < 2.78 && closing > 3) {
        this.claim(challenger);
        this.onEvent?.('TACKLE', challenger.side);
        return;
      }
      if (holder === this.selected || this.brainTimer > 0) return;
      this.brainTimer = 0.4;
      if (holder.index === 0) this.pass(holder);
      else if ((holder.side ? holder.x : 104 - holder.x) < 33 && Math.abs(holder.y - 32) < 20) this.shoot(holder, 0.55);
      else if (distance(holder, challenger) < 6) this.pass(holder);
    }

    moveBall(dt) {
      const ball = this.ball;
      if (ball.holder) {
        const p = ball.holder;
        this.stats[p.side].possession += dt;
        ball.x = clamp(p.x + p.facing.x * 1.9, 0.5, 103.5);
        ball.y = clamp(p.y + p.facing.y * 1.9, 0.5, 63.5);
        ball.roll += Math.hypot(p.vx, p.vy) * dt * 0.2;
        ball.trail.length = 0;
        return;
      }
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > 27) {
        ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
        ball.trail.length = Math.min(ball.trail.length, 13);
      } else if (ball.trail.length) ball.trail.pop();
      const before = { x: ball.x, y: ball.y, z: ball.z };
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z = Math.max(0, ball.z + ball.vz * dt);
      ball.vz -= dt * 19;
      if (ball.z === 0 && ball.vz < 0) ball.vz = Math.abs(ball.vz) > 2.4 ? -ball.vz * 0.37 : 0;
      const drag = Math.exp(-dt * (ball.z > 0 ? 0.17 : 0.77));
      ball.vx *= drag;
      ball.vy *= drag;
      ball.roll += speed * dt * 0.22;
      if (ball.y < 0 || ball.y > PITCH.depth) {
        ball.y = clamp(ball.y, 0, PITCH.depth);
        ball.vy *= -0.66;
        this.onEvent?.('BOARD');
      }
      if (ball.x < 0 || ball.x > PITCH.width) {
        const line = ball.x < 0 ? 0 : PITCH.width;
        const cross = (line - before.x) / (ball.x - before.x);
        const y = before.y + (ball.y - before.y) * cross;
        const z = before.z + (ball.z - before.z) * cross;
        if (y > PITCH.goalTop + 0.5 && y < PITCH.goalBottom - 0.5 && z < PITCH.bar - 0.5) {
          this.goal(line ? 0 : 1, ball.last);
          return;
        }
        ball.x = line;
        ball.vx *= -0.61;
        this.onEvent?.('BOARD');
      }
      if (this.claimLock > 0) return;
      for (const p of this.players) {
        if (p === ball.last && p.cooldown > 0) continue;
        const reach = p.index === 0 ? 2.7 : 2.15;
        const height = p.index === 0 ? 3.9 : speed > 36 ? 0.95 : 1.65;
        if (ball.z < height && distance(p, ball) < reach) {
          this.claim(p);
          break;
        }
      }
    }

    goal(side, scorer) {
      this.score[side]++;
      this.phase = 'goal';
      this.phaseTime = 4.3;
      this.celebration = { side, scorer: scorer?.name ?? 'The ball', ownGoal: scorer?.side !== side };
      this.goals.push({ ...this.celebration, minute: Math.max(1, Math.ceil(this.elapsed)) });
      this.record('GOAL', `${this.celebration.scorer} • ${this.celebration.ownGoal ? 'Own goal' : TEAMS[side].name}`, side);
    }

    finish() {
      this.phase = 'full';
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

  Object.assign(Bayline, { Match, PITCH, TEAMS, clamp, vector, distance });
})();
