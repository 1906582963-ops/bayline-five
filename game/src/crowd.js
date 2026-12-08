(() => {
  'use strict';
  const { TEAMS, pitchArt: { WIDTH, HEIGHT, TAU, project, polygon, line, ellipse, seeded } } = window.Bayline;

  class Crowd {
    constructor() {
      this.crowd = this.buildCrowd();
    }

    buildCrowd() {
      const random = seeded(3997);
      const colors = ['#b8cbd1', '#dfcc91', '#81c6bf', '#ce915d', '#506f86', '#c3a081', '#a57d84'];
      return Array.from({ length: 445 }, (_, index) => {
        const near = index >= 243;
        const row = near ? index % 3 : index % 4;
        const x = random() * (near ? 1200 : 850) + (near ? 0 : 175);
        const y = near ? 536 + row * 13 + random() * 3 : 143 + row * 6.5 + random() * 2.4;
        const scale = near ? 1.65 + random() * 1.05 : .61 + random() * .42;
        return { x, y, scale, color: colors[index % colors.length], phase: random() * TAU };
      }).sort((a, b) => a.y - b.y);
    }

    drawSpectators(ctx, match) {
      const raised = match.phase === 'goal' || (match.phase === 'full' && match.winner !== null);
      const cheer = raised ? 2.6 : 0.23;
      for (const person of this.crowd) {
        const { x, scale, color } = person;
        const bounce = Math.max(0, Math.sin(match.time * 7 + person.phase)) * scale * cheer;
        const y = person.y - bounce;
        ellipse(ctx, x, y + 1.2 * scale, 2.06 * scale, 1.7 * scale, color);
        ellipse(ctx, x, y - 1.0 * scale, 1.06 * scale, 1.05 * scale, y > 470 ? '#d7a78b' : '#deb990');
        if (cheer > 1 && person.phase > 3.8) {
          line(ctx, [{ x: x - 2 * scale, y: y - 1.6 * scale }, { x, y: y + scale }, { x: x + 2 * scale, y: y - 2 * scale }], color, scale * .75);
          if (person.phase > 5.35) {
            line(ctx, [{ x: x - 2.4 * scale, y: y - 2.9 * scale }, { x: x + 2.4 * scale, y: y - 3.2 * scale }], color, scale * 1.4);
            if (Math.sin(match.time * 12 + x) > .92) ellipse(ctx, x, y - 5, 2.8, 2.8, '#fffce9');
          }
        }
      }
      if (raised) {
        const color = TEAMS[match.phase === 'goal' ? match.celebration.side : match.winner].accent;
        for (let i = 0; i < 11; i++) {
          const x = 207 + i * 77;
          const y = 149 + (i % 3) * 6;
          const flap = Math.sin(match.time * 10 + i) * 5;
          line(ctx, [{ x, y }, { x, y: y - 22 }], '#e6efcc', 1.8);
          polygon(ctx, [{ x, y: y - 22 }, { x: x + 25, y: y - 25 + flap }, { x: x + 20, y: y - 12 + flap }, { x, y: y - 10 }], color);
        }
      }
    }


    drawGoalCelebration(ctx, match, age) {
      const event = match.celebration;
      const color = TEAMS[event.side].accent;
      const center = project(event.side ? 0 : 104, match.ball.y);
      const random = seeded(277);
      const flash = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, 224);
      flash.addColorStop(0, `${color}a0`);
      flash.addColorStop(1, `${color}00`);
      ctx.globalAlpha = .65 + Math.sin(age * 9) * .17;
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.globalAlpha = 1;
      const spread = Math.min(2.2, age + .3);
      for (let i = 0; i < 145; i++) {
        const x = center.x + (random() - .5) * 340 * spread;
        const y = center.y - (105 + random() * 185) * spread + 36 * spread * spread;
        const angle = random() * TAU;
        const size = 1.1 + random() * 2.2;
        line(ctx, [{ x, y }, { x: x + Math.cos(angle) * size * 2, y: y + Math.sin(angle) * size * 2 }], i % 3 ? color : '#fff1ab', size);
      }
      if (age < .8) {
        ctx.strokeStyle = `${color}c5`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, 12 + age * 105, 5 + age * 51, 0, 0, TAU);
        ctx.stroke();
      }
    }

    drawFullTimeConfetti(ctx, match) {
      const age = match.time - match.finishedAt;
      if (match.winner === null || age > 4) return;
      const random = seeded(6005);
      const color = TEAMS[match.winner].accent;
      const sideX = match.winner ? 232 : 967;
      for (let i = 0; i < 67; i++) {
        const x = sideX + (random() - .5) * 362 + Math.sin(age * 3 + i) * 7;
        const y = 75 + random() * 315 + age * (18 + random() * 48);
        const direction = age * 3 + random() * TAU;
        const size = 2.2 + random() * 3.3;
        line(ctx, [{ x, y }, { x: x + Math.cos(direction) * size, y: y + Math.sin(direction) * size }], i % 4 ? color : '#fff2b7', 1.9);
      }
    }

  }

  window.Bayline.Crowd = Crowd;
})();
