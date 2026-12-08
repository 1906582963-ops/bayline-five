(() => {
  'use strict';
  const { PITCH, clamp, distance, vector } = window.Bayline;

  function choosePass(players, passer, aim) {
    const teammates = players.filter(player => player.side === passer.side && player !== passer && player.index > 0);
    let receiver = teammates[0];
    let best = Infinity;
    for (const mate of teammates) {
      const direction = vector(mate.x - passer.x, mate.y - passer.y);
      const facing = direction.x * passer.facing.x + direction.y * passer.facing.y;
      const room = Math.min(...players.filter(other => other.side !== passer.side).map(other => distance(other, mate)));
      const advance = direction.x * (passer.side ? -1 : 1);
      const cost = aim ? distance(mate, aim) : distance(passer, mate) * 0.42 - facing * 6 - advance * 7 - Math.min(room, 13);
      if (cost < best) { best = cost; receiver = mate; }
    }
    const travel = clamp(distance(passer, receiver) / 44, .22, .68);
    const leadX = aim ? clamp(aim.x - receiver.x, -9, 9) : 0;
    const leadY = aim ? clamp(aim.y - receiver.y, -6, 6) : 0;
    const x = clamp(receiver.x + receiver.vx * travel + leadX, 3, 101);
    const y = clamp(receiver.y + receiver.vy * travel + leadY, 3, 61);
    const through = (x - passer.x) * (passer.side ? -1 : 1) > 7;
    return { receiver, x, y, through, speed: 34 + travel * 18 };
  }

  function selectShotTarget(players, player, aim) {
    const keeper = players[player.side ? 0 : 5];
    const farPost = keeper.y > 32 ? 25.8 : 38.2;
    const y = aim && Math.abs(aim.x - player.x) > 15 ? clamp(aim.y, 24.2, 39.8) : farPost;
    return { x: player.side ? 0 : PITCH.width, y };
  }

  function positionForPlayer(player, lead, ball, players) {
    const { holder } = ball;
    const attacks = holder?.side === player.side;
    const sign = player.side ? -1 : 1;
    const end = player.side ? 104 : 0;
    if (player.index === 0) {
      const distanceToEnd = Math.abs(ball.x - end);
      const close = distanceToEnd < 17;
      const clearance = holder === player ? 9 : close ? 5.5 : 3.5;
      const travel = Math.min(.37, distanceToEnd / Math.max(1, Math.abs(ball.vx)));
      const anticipation = distanceToEnd < 37 ? ball.vy * travel : 0;
      return { x: end + sign * clearance, y: clamp(ball.y + anticipation, 25, 39), speed: close ? 22 : 13 };
    }
    if (holder === player) {
      const marker = players.find(other => other.side !== player.side && distance(player, other) < 6);
      const lane = marker ? player.y + (marker.y >= player.y ? -12 : 12) : clamp(player.y, 16, 48);
      return { x: player.x + sign * 13, y: clamp(lane, 6, 58), speed: 15.6 };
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

  Object.assign(window.Bayline, { choosePass, selectShotTarget, positionForPlayer, updatePlayerStamina, canWinChallenge });
})();
