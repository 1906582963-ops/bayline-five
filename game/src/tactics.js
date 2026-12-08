(() => {
  'use strict';
  const { PITCH, clamp, distance, vector } = window.Bayline;

  function choosePass(players, passer, aim) {
    const teammates = players.filter(player => player.side === passer.side && player !== passer && player.index > 0);
    const forward = passer.side ? -1 : 1;
    const keeper = passer.index === 0;
    const outlets = keeper ? teammates.filter(player => forward * (player.x - passer.x) > 8) : teammates;
    const receivers = outlets.length ? outlets : teammates;
    let receiver = receivers[0];
    let best = Infinity;
    for (const mate of receivers) {
      const direction = vector(mate.x - passer.x, mate.y - passer.y);
      const facing = direction.x * passer.facing.x + direction.y * passer.facing.y;
      const room = Math.min(...players.filter(other => other.side !== passer.side).map(other => distance(other, mate)));
      const advance = direction.x * forward;
      const cost = aim ? distance(mate, aim) : distance(passer, mate) * .37 - facing * 5 - advance * 11 - Math.min(room, 14);
      if (cost < best) { best = cost; receiver = mate; }
    }
    const travel = clamp(distance(passer, receiver) / 44, .22, .68);
    const leadX = aim ? clamp(aim.x - receiver.x, -9, 9) : 0;
    const leadY = aim ? clamp(aim.y - receiver.y, -6, 6) : 0;
    const predictedX = receiver.x + receiver.vx * travel + leadX;
    const outletX = keeper ? passer.x + forward * Math.max(8, forward * (predictedX - passer.x)) : predictedX;
    const x = clamp(outletX, 3, 101);
    const y = clamp(receiver.y + receiver.vy * travel + leadY, 3, 61);
    const through = (x - passer.x) * forward > 7;
    return { receiver, x, y, through, speed: 34 + travel * 18 };
  }

  function selectShotTarget(players, player, aim) {
    const keeper = players[player.side ? 0 : 5];
    const farPost = keeper.y > 32 ? 25.1 : 38.9;
    const y = aim && Math.abs(aim.x - player.x) > 15 ? clamp(aim.y, 24.2, 39.8) : farPost;
    return { x: player.side ? 0 : PITCH.width, y };
  }

  function launchLoftedShot(players, player, charge, aim) {
    const target = selectShotTarget(players, player, aim);
    const span = Math.hypot(target.x - player.x, target.y - player.y);
    const speed = 43 + charge * 29;
    const lift = clamp(span / speed * 8.6, 2.7, 6.5) + charge * 5.5;
    return { x: target.x + (player.side ? -3 : 3), y: target.y, speed, lift };
  }

  function chooseTeamAction(holder, challenger, chainPasses) {
    if (holder.index === 0) return 'pass';
    const goalDistance = holder.side ? holder.x : PITCH.width - holder.x;
    const angle = Math.abs(holder.y - 32);
    const pressure = distance(holder, challenger);
    if (goalDistance < 23 && angle < 17) return 'shoot';
    if (chainPasses < 1 && (goalDistance < 49 || pressure < 10.5)) return 'pass';
    if (goalDistance < 44 && angle < 22) return 'shoot';
    if (pressure < 10 || (angle > 19 && goalDistance < 49)) return 'pass';
    return 'carry';
  }

  function positionForPlayer(player, lead, ball, players, receiving) {
    const { holder } = ball;
    const attacks = holder?.side === player.side;
    const sign = player.side ? -1 : 1;
    const end = player.side ? 104 : 0;
    if (player.index === 0) {
      const distanceToEnd = Math.abs(ball.x - end);
      const close = distanceToEnd < 17;
      const incoming = !holder && ball.vx * sign < -30 && distanceToEnd < 34;
      const clearance = holder === player ? 9 : incoming ? 3.9 : close ? 5.2 : 3.5;
      const travel = Math.max(0, distanceToEnd - clearance) / Math.max(1, Math.abs(ball.vx));
      const line = incoming ? ball.y + ball.vy * Math.min(.55, travel) : 32 + (ball.y - 32) * .54;
      return { x: end + sign * clearance, y: clamp(line, 25, 39), speed: incoming ? 22 : close ? 19 : 13 };
    }
    if (holder === player) {
      const marker = players.find(other => other.side !== player.side && distance(player, other) < 6);
      const lane = marker ? player.y + (marker.y >= player.y ? -12 : 12) : clamp(player.y, 16, 48);
      return { x: player.x + sign * 13, y: clamp(lane, 6, 58), speed: 15.6 };
    }
    if (receiving) {
      const x = clamp(ball.x + ball.vx * .15, 2, 102);
      const y = clamp(ball.y + ball.vy * .15, 2, 62);
      return { x, y, speed: 18.2 };
    }
    if (lead === player && !attacks) {
      const moving = holder ? Math.hypot(holder.vx, holder.vy) : 0;
      const predictX = holder ? holder.x + holder.vx * .13 : ball.x + ball.vx * .12;
      const predictY = holder ? holder.y + holder.vy * .13 : ball.y + ball.vy * .12;
      const pressing = holder && player.stamina > .16 && (moving > 6 || distance(player, holder) > 6);
      return { x: clamp(predictX, 2, 102), y: clamp(predictY, 2, 62), speed: pressing ? 19.2 : 16.6, pressing };
    }
    const drift = (ball.x - 52) * (attacks ? .64 : .46);
    const push = attacks ? sign * (player.index === 1 ? 7 : 16) : 0;
    return {
      x: clamp(player.homeX + drift + push, 8, 96),
      y: clamp(player.homeY + (ball.y - 32) * .26, 5, 59),
      speed: attacks ? 15.5 : 14,
    };
  }

  function updatePlayerStamina(player, dt, sprinting) {
    player.stamina = clamp(player.stamina + dt * (sprinting ? -.29 : .17), 0, 1);
  }

  function canWinChallenge(holder, challenger, gap, closing) {
    if (holder.cooldown > 0 || challenger.cooldown > 0 || challenger.stamina < .13) return false;
    const standing = Math.hypot(holder.vx, holder.vy) < 3.2;
    return standing ? gap < 3.65 : gap < 2.85 && closing > 3.1;
  }

  Object.assign(window.Bayline, { choosePass, selectShotTarget, launchLoftedShot, chooseTeamAction, positionForPlayer, updatePlayerStamina, canWinChallenge });
})();
