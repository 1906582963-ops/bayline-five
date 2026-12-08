(() => {
  'use strict';
  const { Pitch, Crowd, clamp, drawPlayer, drawBall, drawTactics, drawCharge,
    pitchArt: { WIDTH, HEIGHT, project } } = window.Bayline;

  class Stadium {
    constructor(canvas) {
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.pitch = new Pitch(canvas);
      this.crowd = new Crowd();
    }

    toField(x, y) {
      return this.pitch.toField(x, y);
    }

    draw(match, aim) {
      const ctx = this.ctx;
      ctx.save();
      const event = match.celebration;
      const impact = match.phase === 'goal' ? { age: match.time - event.start, y: match.ball.y } : null;
      if (impact) {
        const goal = project(event.side ? 0 : 104, match.ball.y);
        const zoom = 1 + .14 * Math.min(1, impact.age * 4);
        ctx.translate(goal.x * (1 - zoom), goal.y * (1 - zoom));
        ctx.scale(zoom, zoom);
      }
      this.pitch.draw(ctx);
      this.crowd.drawSpectators(ctx, match);
      this.pitch.drawGoal(ctx, 0, event?.side === 1 ? impact : null);
      this.pitch.drawGoal(ctx, 104, event?.side === 0 ? impact : null);
      if (match.charging) drawCharge(ctx, match, aim);
      if (match.phase === 'live') drawTactics(ctx, match);
      const closed = match.phase === 'full';
      const players = closed && match.winner !== null ? match.players.map(player => celebratePlayer(player, match)) : match.players;
      const ordering = [...players, match.ball].sort((first, second) => first.y - second.y);
      for (const actor of ordering) {
        if (actor === match.ball) {
          if (!impact) drawBall(ctx, actor);
        } else {
          const diving = impact && actor.index === 0 && actor.side !== event.side;
          const dive = diving ? (match.ball.y > actor.y ? 1 : -1) * Math.sin(clamp(impact.age * 3.1, 0, Math.PI)) : 0;
          drawPlayer(ctx, actor, closed ? null : match.selected, match.time, dive, closed && actor.side === match.winner);
        }
      }
      if (impact) {
        this.crowd.drawGoalCelebration(ctx, match, impact.age);
        drawBall(ctx, match.ball);
      }
      if (closed) {
        ctx.fillStyle = '#1121323a';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        this.crowd.drawFullTimeConfetti(ctx, match);
      }
      ctx.restore();
    }
  }

  function celebratePlayer(player, match) {
    if (player.side !== match.winner) return player;
    const progress = 1 - Math.exp(-Math.max(0, match.time - match.finishedAt) * 4.2);
    const formation = [[1, 8], [0, -6], [8, 0], [-5, 3], [3, 2]];
    const [dx, dy] = formation[player.index];
    const destinationX = (player.side ? 13 : 91) + dx;
    const destinationY = 49 + dy;
    return { ...player, x: player.x + (destinationX - player.x) * progress, y: player.y + (destinationY - player.y) * progress, vx: 0, vy: 0 };
  }

  window.Bayline.Stadium = Stadium;
})();
