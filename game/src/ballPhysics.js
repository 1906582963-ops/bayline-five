(() => {
  'use strict';
  const { PITCH, clamp, distance } = window.Bayline;

  function advanceBall(match, dt) {
    const { ball } = match;
    if (ball.holder) {
      carryBall(match, ball, dt);
      return;
    }
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 24) {
      ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
      ball.trail.length = Math.min(ball.trail.length, 40);
    } else if (ball.trail.length) ball.trail.pop();

    const before = { x: ball.x, y: ball.y, z: ball.z };
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z = Math.max(0, ball.z + ball.vz * dt);
    ball.vz -= dt * 19;
    if (ball.z === 0 && ball.vz < 0) ball.vz = Math.abs(ball.vz) > 2.4 ? -ball.vz * .37 : 0;
    const drag = Math.exp(-dt * (ball.z > 0 ? .17 : .77));
    ball.vx *= drag;
    ball.vy *= drag;
    ball.roll += speed * dt * .22;

    if (ball.y < 0 || ball.y > PITCH.depth) {
      ball.y = clamp(ball.y, 0, PITCH.depth);
      ball.vy *= -.66;
      match.onEvent?.('BOARD');
    }
    if (ball.x < 0 || ball.x > PITCH.width) {
      const goal = crossGoalLine(match, ball, before);
      if (goal) return;
    }
    if (match.claimLock > 0) return;
    claimLooseBall(match, ball, speed);
  }

  function carryBall(match, ball, dt) {
    const player = ball.holder;
    match.stats[player.side].possession += dt;
    ball.x = clamp(player.x + player.facing.x * 1.9, .5, 103.5);
    ball.y = clamp(player.y + player.facing.y * 1.9, .5, 63.5);
    ball.roll += Math.hypot(player.vx, player.vy) * dt * .2;
    ball.trail.length = 0;
  }

  function crossGoalLine(match, ball, before) {
    const line = ball.x < 0 ? 0 : PITCH.width;
    const cross = (line - before.x) / (ball.x - before.x);
    const y = before.y + (ball.y - before.y) * cross;
    const z = before.z + (ball.z - before.z) * cross;
    if (y > PITCH.goalTop + .5 && y < PITCH.goalBottom - .5 && z < PITCH.bar - .5) {
      ball.x = line;
      ball.y = y;
      ball.z = z;
      match.goal(line ? 0 : 1, ball.last);
      return true;
    }
    ball.x = line;
    ball.vx *= -.61;
    match.onEvent?.('BOARD');
    return false;
  }

  function claimLooseBall(match, ball, speed) {
    for (const player of match.players) {
      if (player === ball.last && player.cooldown > 0) continue;
      const reach = player.index === 0 ? 3.45 : 2.25;
      const height = player.index === 0 ? 3.08 - Math.min(.87, Math.abs(player.vy) * .061) : speed > 36 ? 1.05 : 1.65;
      if (ball.z < height && distance(player, ball) < reach) {
        match.claim(player);
        break;
      }
    }
  }

  window.Bayline.advanceBall = advanceBall;
})();
