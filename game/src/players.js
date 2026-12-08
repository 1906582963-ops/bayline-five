(() => {
  'use strict';
  const { TEAMS, selectShotTarget, pitchArt: { TAU, project, polygon, line, ellipse } } = window.Bayline;

  function drawPlayer(ctx, player, selected, time, dive = 0, celebrating = false) {
    const team = TEAMS[player.side];
    const p = project(player.x, player.y);
    const moving = Math.min(1, Math.hypot(player.vx, player.vy) / 13);
    const foot = Math.sin(player.gait) * 6.1 * moving;
    const kickAge = time - player.kickAt;
    const kick = player.kickAt >= 0 && kickAge < .36 ? Math.sin(Math.PI * kickAge / .36) : 0;
    const direction = (kick ? player.kickDirection.x : player.facing.x) < 0 ? -1 : 1;
    const scale = (p.scale * .47 + .75) * 1.22;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(scale, scale);
    ellipse(ctx, 2, 1.1, 9.7, 3.15, '#172f26a9', .06);
    if (player === selected) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 5.5, 0, 0, TAU);
      ctx.strokeStyle = '#ebff7b';
      ctx.lineWidth = 1.75;
      ctx.stroke();
    }
    if (dive) {
      ctx.translate(dive * 12, Math.abs(dive) * -4);
      ctx.rotate(dive * 1.05);
    }
    const jump = celebrating ? Math.max(0, Math.sin(time * 6.2 + player.index * 1.4)) * 4.1 : 0;
    ctx.translate(0, -Math.abs(Math.cos(player.gait)) * moving * 1.7 - jump);
    if (!dive) ctx.rotate(direction * (moving * .09 - kick * .14));
    ctx.lineCap = 'round';
    for (const sign of [-1, 1]) {
      const strike = kick * (sign === direction ? 12 : -3) * direction;
      const swing = foot * sign * direction * (1 - kick) + strike;
      const footY = sign === direction ? -1 - kick * 7.5 : -1;
      const leg = sign * 3;
      line(ctx, [{ x: leg, y: -12 }, { x: leg + swing * .48, y: -6 }, { x: leg + swing, y: footY }], team.dark, 4.4);
      line(ctx, [{ x: leg + swing * .56, y: -5.1 }, { x: leg + swing, y: footY - .4 }], team.light, 2.9);
      ellipse(ctx, leg + swing + direction * 1.15, footY, 2.7, 1.5, '#172333');
    }
    const skin = ['#d6a174', '#99604e', '#e7b388', '#8d5440', '#c68765'][(player.index + player.side * 2) % 5];
    for (const sign of [-1, 1]) {
      const arm = celebrating ? [{ x: sign * 9, y: -25.5 }, { x: sign * 11, y: -31 - jump * .3 }]
        : [{ x: sign * 7.4 - foot * .26, y: -16.4 - kick * 3 }, { x: sign * 8.2 - foot * .58 - direction * kick * 4, y: -14.1 - kick * 5 }];
      line(ctx, [{ x: sign * 5, y: -21 }, ...arm], skin, 3.5);
    }
    const jersey = player.index === 0 ? (player.side ? '#ffbc51' : '#dd9af2') : team.color;
    polygon(ctx, [{ x: -6.4, y: -23 }, { x: -2.4, y: -24.1 }, { x: 4, y: -24.1 }, { x: 6.4, y: -21.5 }, { x: 4.8, y: -12.9 }, { x: -4.7, y: -12.9 }], jersey);
    ctx.strokeStyle = '#192031';
    ctx.lineWidth = 1.05;
    ctx.stroke();
    if (player.side === 0) polygon(ctx, [{ x: -5.7, y: -22.5 }, { x: -2.8, y: -23.4 }, { x: 5, y: -16.5 }, { x: 4.7, y: -13.4 }], team.light);
    else line(ctx, [{ x: -5.3, y: -22.2 }, { x: -.9, y: -23.4 }, { x: 5, y: -22.3 }], team.light, 1.75);
    ctx.textAlign = 'center';
    ctx.font = '900 7.1px Bahnschrift, Arial';
    ctx.fillStyle = player.side ? '#fff4ca' : '#2c2030';
    ctx.fillText(String(player.number), 1.2, -16);
    ellipse(ctx, direction * 1.2, -26.7, 3.35, 4.1, skin);
    ellipse(ctx, direction * .65, -29, 3.35, 2.7, player.index % 3 === 0 ? '#624738' : '#272937');
    ellipse(ctx, direction * 3.9, -26.7, .9, 1.15, skin);
    if (player === selected) {
      const lift = Math.sin(time * 5.1) * 1.6;
      polygon(ctx, [{ x: -5.8, y: -41 + lift }, { x: 5.8, y: -41 + lift }, { x: 0, y: -33.9 + lift }], '#ecff85');
    }
    if (!celebrating && (player === selected || player.stamina < .84)) {
      ctx.fillStyle = '#112427';
      ctx.fillRect(-13, 5, 26, 4.7);
      ctx.fillStyle = player.stamina > .65 ? '#dcff7d' : player.stamina > .34 ? '#ffd065' : '#ff7762';
      ctx.fillRect(-12, 6.1, 24 * player.stamina, 2.5);
    }
    ctx.restore();
  }

  function drawBall(ctx, ball) {
    const floor = project(ball.x, ball.y);
    const point = project(ball.x, ball.y, ball.z * 2.35);
    if (ball.trail.length > 2) {
      const path = [...ball.trail].reverse().map(p => project(p.x, p.y, p.z * 2.35));
      path.push(point);
      const start = path[0];
      const gleam = ctx.createLinearGradient(start.x, start.y, point.x, point.y);
      gleam.addColorStop(0, '#eeb44d29');
      gleam.addColorStop(.45, '#f8d273b3');
      gleam.addColorStop(1, '#fff8d6');
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceFlight(ctx, path, '#c98b444b', 8.7);
      traceFlight(ctx, path, gleam, 2.3);
      traceFlight(ctx, path.slice(Math.floor(path.length * .28)), gleam, 4.3);
      traceFlight(ctx, path.slice(Math.floor(path.length * .52)), gleam, ball.z > .15 ? 6.8 : 5.1);
      ctx.restore();
    }
    const shrink = 1 - Math.min(.42, ball.z * .085);
    ellipse(ctx, floor.x + 3, floor.y + 4.5, 11 * shrink * floor.scale, 4.8 * shrink * floor.scale, '#142824e5');
    const radius = 7.2 + 4.4 * point.scale;
    ellipse(ctx, point.x, point.y, radius + 2.1, radius + 2.1, '#15242c');
    ellipse(ctx, point.x, point.y, radius, radius, '#f6f3d8');
    ellipse(ctx, point.x + .5, point.y + .3, radius * .36, radius * .34, '#173141', ball.roll);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + ball.roll;
      ellipse(ctx, point.x + Math.cos(a) * radius * .76, point.y + Math.sin(a) * radius * .76, radius * .21, radius * .19, '#29424a', a);
    }
  }

  function traceFlight(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const current = points[i];
      const next = points[i + 1];
      ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function drawTactics(ctx, match) {
    const { tactic, pressing, time } = match;
    if (tactic?.target && tactic.until > time) {
      const { start, end } = tactic;
      const from = project(start.x, start.y);
      const to = project(end.x, end.y);
      ctx.save();
      ctx.setLineDash([9, 7]);
      line(ctx, [from, to], '#fff3bd', 3.7);
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(to.x, to.y, 14, 7, 0, 0, TAU);
      ctx.moveTo(to.x + 20, to.y);
      ctx.ellipse(to.x, to.y, 20, 10, 0, 0, TAU);
      ctx.strokeStyle = '#fff3bd';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const challenger = tactic?.name === 'PRESS' && tactic.until > time ? tactic.player : pressing?.until > time ? pressing.challenger : null;
    if (!challenger) return;
    const point = project(challenger.x, challenger.y);
    const color = TEAMS[challenger.side].accent;
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, 16, 7.3, 0, .1, Math.PI - .1);
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();
    const anchors = match.players.map(({ x, y }) => project(x, y));
    const choices = [[0, -69], [-36, -62], [36, -62], [0, 27], [-45, -30], [45, -30]];
    const badge = choices.map(([dx, dy]) => ({ x: point.x + dx, y: point.y + dy })).find(({ x, y }) =>
      x > 35 && x < 1165 && y > 18 && y < 551 && anchors.every(head => Math.abs(head.x - x) > 40 || y < head.y - 55 || y > head.y + 12));
    if (!badge) return;
    ctx.fillStyle = '#19212f';
    ctx.fillRect(badge.x - 26, badge.y - 9, 52, 18);
    ctx.fillStyle = color;
    ctx.font = '800 14px Bahnschrift, Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS', badge.x, badge.y + 5);
  }

  function drawCharge(ctx, match, aim) {
    const player = match.selected;
    const p = project(player.x, player.y);
    const target = selectShotTarget(match.players, player, aim);
    const g = project(target.x, target.y);
    ctx.save();
    ctx.setLineDash([4, 6]);
    line(ctx, [p, g], '#f6ff9dca', 1.45);
    ctx.restore();
    ctx.fillStyle = '#173128';
    ctx.fillRect(p.x - 16, p.y + 9, 32, 5);
    ctx.fillStyle = match.charge === 1 ? '#ffbd74' : '#ebf878';
    ctx.fillRect(p.x - 15, p.y + 10, 30 * match.charge, 3);
  }

  Object.assign(window.Bayline, { drawPlayer, drawBall, drawTactics, drawCharge });
})();
