(() => {
  'use strict';
  const { PITCH, clamp } = window.Bayline;

  function launchLoftedShot(players, player, charge, aim) {
    const target = selectShotTarget(players, player, aim);
    const span = Math.hypot(target.x - player.x, target.y - player.y);
    const speed = 43 + charge * 29;
    const lift = clamp(span / speed * 8.6, 2.7, 6.5) + charge * 5.5;
    return { x: target.x + (player.side ? -3 : 3), y: target.y, speed, lift };
  }

  function selectShotTarget(players, player, aim) {
    const keeper = players[player.side ? 0 : 5];
    const farPost = keeper.y > 32 ? 25.1 : 38.9;
    const y = aim && Math.abs(aim.x - player.x) > 15 ? clamp(aim.y, 24.2, 39.8) : farPost;
    return { x: player.side ? 0 : PITCH.width, y };
  }

  Object.assign(window.Bayline, { launchLoftedShot, selectShotTarget });
})();
